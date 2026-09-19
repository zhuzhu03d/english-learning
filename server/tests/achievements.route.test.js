/**
 * Unit tests for routes/achievements.js（achievements 模块上线适配）
 *
 * 路由直写 SQL（无 service 层），故参照 tests/admin.route.test.js 的路由层手法：
 * mock ../config/database + supertest + 透传鉴权中间件注入 req.userId。
 * NotificationService 为真实实例（走 mocked pool.query），可顺带断言解锁通知链路。
 *
 * 覆盖重点：
 *   - 主端点（GET /、GET /recent、POST /check、GET /stats）返回结构
 *   - SQL 已对齐实际 schema：不含幻影表名（user_grammar_progress/passage_reads/
 *     listening_completions/writing_essays）与幻影列名（name_cn/description_cn/
 *     difficulty/points/requirements/is_hidden）——防回归
 *   - listening/writing 降级分片不发 SQL、不抛错
 *   - INSERT IGNORE + affectedRows 门控（并发撞唯一键不通知、不 500）
 *   - GET /?category= 参数绑定修复（userId 与 category 都进参数表）
 */

jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn(), getConnection: jest.fn() };
});

// 路由内联 authenticateToken（区别于 admin.js 的挂载级鉴权）：透传 mock，注入 userId
jest.mock('../middleware/authMiddleware', function () {
  return {
    authenticateToken: function (req, res, next) { req.userId = 7; next(); }
  };
});

var pool = require('../config/database');
var express = require('express');
var request = require('supertest');
var fs = require('fs');
var path = require('path');
var achievementsRouter = require('../routes/achievements');

// 构造已通过鉴权的 app（authenticateToken 已透传 mock）
function buildApp() {
  var app = express();
  app.use(express.json());
  app.use('/api/achievements', achievementsRouter);
  return app;
}

function ok(rows) {
  return Promise.resolve([rows, []]);
}

/** Route pool.execute by SQL keywords; order of keys matters (specific first). */
function stubExecute(behaviors) {
  pool.execute.mockImplementation(function (sql, params) {
    sql = String(sql);
    for (var key in behaviors) {
      if (sql.indexOf(key) !== -1) {
        var behavior = behaviors[key];
        if (typeof behavior === 'function') return behavior(sql, params);
        return ok(behavior);
      }
    }
    return ok([]);
  });
}

/** All SQL strings captured from pool.execute in the current test. */
function allExecuteSql() {
  return pool.execute.mock.calls.map(function (c) { return String(c[0]); }).join('\n');
}

/** 幻影表/列名清单（表 014/015 未按旧名建、listening/writing 未上线、013 无这些列） */
var PHANTOM_TABLES = ['user_grammar_progress', 'passage_reads', 'listening_completions', 'writing_essays'];
var PHANTOM_COLUMNS = ['name_cn', 'description_cn', 'is_hidden', 'is_mastered', 'a.points', 'a.difficulty', 'a.requirements'];

function expectNoPhantom(sqlText) {
  for (var i = 0; i < PHANTOM_TABLES.length; i++) {
    expect(sqlText).not.toContain(PHANTOM_TABLES[i]);
  }
  for (var j = 0; j < PHANTOM_COLUMNS.length; j++) {
    expect(sqlText).not.toContain(PHANTOM_COLUMNS[j]);
  }
}

describe('routes/achievements（schema 对齐防回归）', function () {
  beforeEach(function () {
    pool.execute.mockReset();
    pool.query.mockReset();
    pool.getConnection.mockReset();
  });

  describe('GET /api/achievements（列表 + 解锁状态 + 汇总）', function () {
    it('返回 { achievements, grouped, summary }，is_unlocked 判定基于 user_achievements 关联', async function () {
      stubExecute({
        'AS is_unlocked': [
          { id: 1, code: 'first_game', name: '初次游戏', description: '完成第一局游戏', icon: '🎮', category: 'games', created_at: '2026-01-01', is_unlocked: 11, unlocked_at: '2026-09-01' },
          { id: 2, code: 'perfect_game', name: '满分通关', description: '一局游戏全部答对', icon: '💯', category: 'games', created_at: '2026-01-01', is_unlocked: null, unlocked_at: null }
        ]
      });

      var res = await request(buildApp()).get('/api/achievements');
      expect(res.status).toBe(200);
      expect(res.body.achievements).toHaveLength(2);
      expect(res.body.grouped.games).toHaveLength(2);
      expect(res.body.summary).toEqual({
        total: 2, unlocked: 1, progressPercent: 50, totalPoints: 0, earnedPoints: 0
      });
      expectNoPhantom(allExecuteSql());
    });

    it('?category= 过滤时 userId 与 category 两个占位符都绑定（参数拼接修复）', async function () {
      stubExecute({
        'AS is_unlocked': function (sql, params) {
          expect(params).toEqual([7, 'games']); // LEFT JOIN 的 ? 在前，WHERE 的 ? 在后
          return ok([]);
        }
      });

      var res = await request(buildApp()).get('/api/achievements?category=games');
      expect(res.status).toBe(200);
      expect(res.body.achievements).toEqual([]);
    });
  });

  describe('GET /api/achievements/recent（最近解锁）', function () {
    it('返回 { recent } 且 SQL 仅用实际列', async function () {
      stubExecute({
        'ORDER BY ua.unlocked_at DESC': [
          { unlock_id: 11, unlocked_at: '2026-09-01', id: 1, code: 'first_game', name: '初次游戏', icon: '🎮', category: 'games' }
        ]
      });

      var res = await request(buildApp()).get('/api/achievements/recent?limit=5');
      expect(res.status).toBe(200);
      expect(res.body.recent).toHaveLength(1);
      expect(res.body.recent[0].code).toBe('first_game');
      // LIMIT 占位符绑定：数字须转字符串（mysql2 预编译协议 ER_WRONG_ARGUMENTS 规避）
      expect(pool.execute.mock.calls[0][1]).toEqual([7, '5']);
      expectNoPhantom(allExecuteSql());
    });
  });

  describe('POST /api/achievements/check（检查并解锁）', function () {
    it('达标成就解锁 + 经 NotificationService 入库通知（对象形态 payload）', async function () {
      stubExecute({
        'SELECT a.*': [
          { id: 3, code: 'games_10', name: '游戏达人', description: '累计完成 10 局游戏', icon: '🏅', category: 'games' },
          { id: 9, code: 'listening_20', name: '听力达人', icon: '🎧', category: 'listening' }
        ],
        'COUNT(*) AS cnt FROM game_history': [{ cnt: 12 }],
        'INSERT IGNORE INTO user_achievements': { insertId: 1, affectedRows: 1 }
      });
      // NotificationService.create 的 INSERT 走 pool.query
      pool.query.mockResolvedValue([{ insertId: 99, affectedRows: 1 }, []]);

      var res = await request(buildApp()).post('/api/achievements/check');
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(1); // listening_20 降级不达标
      expect(res.body.newlyUnlocked[0]).toEqual({
        id: 3, code: 'games_10', name: '游戏达人', icon: '🏅', category: 'games'
      });

      // 解锁通知链路：INSERT INTO notifications，对象形态字段齐全
      expect(pool.query).toHaveBeenCalledTimes(1);
      var args = pool.query.mock.calls[0];
      expect(String(args[0])).toContain('INSERT INTO notifications');
      expect(args[1][0]).toBe(7);
      expect(args[1][1]).toBe('achievement');
      expect(args[1][2]).toBe('成就解锁！');
      expect(args[1][3]).toContain('游戏达人');
      expect(JSON.parse(args[1][4])).toEqual({ achievementId: 3, code: 'games_10' });
      expectNoPhantom(allExecuteSql());
    });

    it('listening/writing 降级分片：不发 SQL、不解锁、不 500', async function () {
      stubExecute({
        'SELECT a.*': [
          { id: 9, code: 'listening_20', name: '听力达人', icon: '🎧', category: 'listening' },
          { id: 10, code: 'writing_5', name: '写作新手', icon: '✍️', category: 'writing' }
        ]
      });

      var res = await request(buildApp()).post('/api/achievements/check');
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(0);
      expect(res.body.newlyUnlocked).toEqual([]);
      // 只有锁定成就清单一条 SQL：降级分片完全没有查询
      expect(pool.execute).toHaveBeenCalledTimes(1);
      expect(pool.query).not.toHaveBeenCalled();
      expectNoPhantom(allExecuteSql());
    });

    it('grammar_master 用 grammar_progress 的 exercises_completed/accuracy 表达掌握', async function () {
      stubExecute({
        'SELECT a.*': [
          { id: 5, code: 'grammar_master', name: '语法大师', icon: '📖', category: 'grammar' }
        ],
        'FROM grammar_progress': function (sql, params) {
          expect(sql).toContain('exercises_completed >= 10');
          expect(sql).toContain('accuracy >= 80');
          expect(params).toEqual([7]);
          return ok([{ cnt: 10 }]);
        },
        'INSERT IGNORE INTO user_achievements': { insertId: 1, affectedRows: 1 }
      });
      pool.query.mockResolvedValue([{ insertId: 1, affectedRows: 1 }, []]);

      var res = await request(buildApp()).post('/api/achievements/check');
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(1);
    });

    it('reading_10 用 reading_completions 计数（无 status 列）', async function () {
      stubExecute({
        'SELECT a.*': [
          { id: 6, code: 'reading_10', name: '阅读新星', icon: '📚', category: 'reading' }
        ],
        'FROM reading_completions': function (sql, params) {
          expect(sql).not.toContain('status');
          expect(params).toEqual([7]);
          return ok([{ cnt: 15 }]);
        },
        'INSERT IGNORE INTO user_achievements': { insertId: 1, affectedRows: 1 }
      });
      pool.query.mockResolvedValue([{ insertId: 1, affectedRows: 1 }, []]);

      var res = await request(buildApp()).post('/api/achievements/check');
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(1);
    });

    it('INSERT IGNORE 撞唯一键（affectedRows=0）时不通知不计数', async function () {
      stubExecute({
        'SELECT a.*': [
          { id: 1, code: 'first_login', name: '初来乍到', icon: '👋', category: 'general' }
        ],
        'INSERT IGNORE INTO user_achievements': { insertId: 0, affectedRows: 0 }
      });

      var res = await request(buildApp()).post('/api/achievements/check');
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(0); // 并发重复解锁被唯一键兜底
      expect(pool.query).not.toHaveBeenCalled();
    });

    it('streak 计算的 UNION 用 reading_completions.completed_at（无 passage_reads）', async function () {
      stubExecute({
        'SELECT a.*': [
          { id: 7, code: 'streak_7', name: '坚持一周', icon: '🔥', category: 'streak' }
        ],
        'UNION': function (sql) {
          expect(sql).toContain('FROM reading_completions');
          expect(sql).toContain('DATE(completed_at)');
          expect(sql).toContain('FROM learning_activities');
          expect(sql).toContain('FROM game_history');
          return ok([]); // 今天无活动 → streak 0
        }
      });

      var res = await request(buildApp()).post('/api/achievements/check');
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(0);
      expectNoPhantom(allExecuteSql());
    });

    it('无任何可解锁成就时返回空数组不报错', async function () {
      stubExecute({ 'SELECT a.*': [] });

      var res = await request(buildApp()).post('/api/achievements/check');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ message: '检查完成', newlyUnlocked: [], count: 0 });
    });
  });

  describe('GET /api/achievements/stats（统计）', function () {
    it('返回 overall/byCategory/byDifficulty/unlockTimeline/nextAchievable，难度与积分维度降级', async function () {
      stubExecute({
        'GROUP BY a.category': [
          { category: 'games', total: 4, unlocked: 1 }
        ],
        'total_achievements': [{ total_achievements: 4, unlocked_count: 1 }],
        'DATE_FORMAT': [{ month: '2026-09', unlocks: 1 }],
        'ua.id IS NULL ORDER BY a.id ASC': [
          { id: 2, code: 'perfect_game', name: '满分通关', description: '一局游戏全部答对', icon: '💯', category: 'games' }
        ]
      });

      var res = await request(buildApp()).get('/api/achievements/stats');
      expect(res.status).toBe(200);
      expect(res.body.overall).toEqual({
        total: 4, unlocked: 1, progressPercent: 25, totalPoints: 0, earnedPoints: 0
      });
      expect(res.body.byCategory).toEqual([{ category: 'games', total: 4, unlocked: 1 }]);
      expect(res.body.byDifficulty).toEqual([]); // achievements 无 difficulty 列
      expect(res.body.unlockTimeline).toEqual([{ month: '2026-09', unlocks: 1 }]);
      expect(res.body.nextAchievable[0].code).toBe('perfect_game');
      expectNoPhantom(allExecuteSql());
    });
  });

  describe('源码级防回归：路由代码不含幻影表名/列名', function () {
    it('routes/achievements.js 的代码（剔除注释）不引用幻影表/列', function () {
      // 注释里允许提及幻影名（说明降级原因），但可执行代码/SQL 字符串里绝不允许
      var source = fs.readFileSync(path.join(__dirname, '..', 'routes', 'achievements.js'), 'utf8');
      var codeOnly = source
        .replace(/\/\*[\s\S]*?\*\//g, '')  // block comments
        .replace(/\/\/.*$/gm, '');          // line comments
      for (var i = 0; i < PHANTOM_TABLES.length; i++) {
        expect(codeOnly).not.toContain(PHANTOM_TABLES[i]);
      }
      for (var j = 0; j < PHANTOM_COLUMNS.length; j++) {
        expect(codeOnly).not.toContain(PHANTOM_COLUMNS[j]);
      }
    });
  });
});
