/**
 * Unit tests for services/notification.service.js (notifications 模块上线适配)
 *
 * Mocks the pool so the notification service logic can be exercised without a
 * database. Focus areas:
 *   - create() 对象形态（messages/achievements 路由的调用方式）与旧位置参数形态兼容
 *   - create() 的 INSERT 列与 017_notifications.sql 的列一一对应
 *   - list()（路由 GET / 用的名字）返回 { notifications, unreadCount, pagination }，
 *     支持 isRead='true'/'false' 过滤与 sortBy/sortOrder 白名单排序
 *   - list() 的关联用户列来自 user_profiles（nickname/avatar_emoji），不再引用
 *     users 表不存在的 nickname/avatar_url 列（001 schema）
 *   - markRead()（路由 PUT /:id/read 用的名字）affectedRows 语义
 *   - 旧名 getNotifications/markAsRead 为薄别名，行为一致
 */

jest.mock('../config/database', function () {
  return {
    execute: jest.fn(),
    query: jest.fn(),
    getConnection: jest.fn()
  };
});

var pool = require('../config/database');
var fs = require('fs');
var path = require('path');
var NotificationService = require('../services/notification.service');

function ok(result) {
  return Promise.resolve([result, []]);
}

/**
 * Route pool.query by SQL keywords so tests do not depend on call order.
 * Order of keys matters: check the more specific matcher first.
 */
function stubQueries(behaviors) {
  pool.query.mockImplementation(function (sql, params) {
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

/** 017 migration text, for column-parity assertions against the INSERT SQL. */
var migrationSql = fs.readFileSync(
  path.join(__dirname, '..', 'migrations', '017_notifications.sql'),
  'utf8'
);

describe('NotificationService', function () {
  beforeEach(function () {
    pool.query.mockReset();
    pool.execute.mockReset();
    pool.getConnection.mockReset();
  });

  describe('create (对象形态, achievements/messages 路由的调用方式)', function () {
    it('inserts and returns { success, notificationId, message }', async function () {
      stubQueries({
        'INSERT INTO notifications': { insertId: 42, affectedRows: 1 }
      });

      var result = await NotificationService.create(7, {
        type: 'achievement',
        title: '成就解锁！',
        message: '恭喜你解锁了成就：初来乍到',
        metadata: JSON.stringify({ achievementId: 3, code: 'first_login', points: 10 })
      });

      expect(result).toEqual({
        success: true,
        notificationId: 42,
        message: 'Notification created'
      });
      expect(pool.query).toHaveBeenCalledTimes(1);
    });

    it('binds [userId, type, title, message, metadata, related*, actionUrl] in order', async function () {
      stubQueries({
        'INSERT INTO notifications': function (sql, params) {
          expect(params).toEqual([
            7, 'follow', '新粉丝', 'bob 关注了你',
            '{"relatedUserId":2}', 2, 5, null, '/profile/7'
          ]);
          return ok({ insertId: 1, affectedRows: 1 });
        }
      });

      await NotificationService.create(7, {
        type: 'follow',
        title: '新粉丝',
        message: 'bob 关注了你',
        metadata: { relatedUserId: 2 },
        relatedUserId: 2,
        relatedPostId: 5,
        actionUrl: '/profile/7'
      });
    });

    it('INSERT columns match the 017 migration columns (SQL column parity)', async function () {
      stubQueries({ 'INSERT INTO notifications': { insertId: 1, affectedRows: 1 } });

      await NotificationService.create(7, { type: 'system', title: 't', message: 'm' });

      var sql = String(pool.query.mock.calls[0][0]);
      var columns = [
        'user_id', 'type', 'title', 'message', 'metadata',
        'related_user_id', 'related_post_id', 'related_achievement_id',
        'action_url', 'is_read', 'created_at'
      ];
      for (var i = 0; i < columns.length; i++) {
        expect(sql).toContain(columns[i]); // INSERT 里的每一列
        expect(migrationSql).toContain(columns[i]); // 且 017 migration 建了该列
      }
    });

    it('falls back to type=system for an invalid type and stringifies object metadata', async function () {
      stubQueries({
        'INSERT INTO notifications': function (sql, params) {
          expect(params[0]).toBe(7);
          expect(params[1]).toBe('system'); // invalid type coerced
          expect(params[4]).toBe('{"k":1}'); // object metadata stringified
          return ok({ insertId: 1, affectedRows: 1 });
        }
      });

      var result = await NotificationService.create(7, {
        type: 'bogus_type', title: 't', message: 'm', metadata: { k: 1 }
      });
      expect(result.success).toBe(true);
    });
  });

  describe('create (旧位置参数形态兼容)', function () {
    it('still supports create(userId, type, title, message, options)', async function () {
      stubQueries({
        'INSERT INTO notifications': function (sql, params) {
          expect(params).toEqual([
            7, 'like', '新赞', '有人赞了你的帖子',
            null, 2, 5, 9, '/posts/5'
          ]);
          return ok({ insertId: 1, affectedRows: 1 });
        }
      });

      var result = await NotificationService.create(7, 'like', '新赞', '有人赞了你的帖子', {
        relatedUserId: 2, relatedPostId: 5, relatedAchievementId: 9, actionUrl: '/posts/5'
      });
      expect(result.success).toBe(true);
    });
  });

  describe('list (路由 GET /api/notifications 入口)', function () {
    function stubList(rows, total, unread) {
      return {
        'COUNT(*) as total': [{ total: total }],
        'COUNT(*) as unread_count': [{ unread_count: unread }],
        'ORDER BY': rows
      };
    }

    it('returns { success, notifications, unreadCount, pagination } with pagination math', async function () {
      stubQueries(stubList([{ id: 1, title: 'a' }, { id: 2, title: 'b' }], 5, 3));

      var result = await NotificationService.list(7, { page: 2, limit: 2 });

      expect(result.success).toBe(true);
      expect(result.notifications).toEqual([{ id: 1, title: 'a' }, { id: 2, title: 'b' }]);
      expect(result.unreadCount).toBe(3);
      expect(result.pagination).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
    });

    it('binds userId first and limit/offset last on the data query', async function () {
      stubQueries({
        'COUNT(*) as total': [{ total: 1 }],
        'COUNT(*) as unread_count': [{ unread_count: 0 }],
        'ORDER BY': function (sql, params) {
          expect(params[0]).toBe(7);
          expect(params[params.length - 2]).toBe(20);
          expect(params[params.length - 1]).toBe(0);
          return [];
        }
      });

      await NotificationService.list(7, {});
    });

    it("filters by isRead='false' (unread only) and isRead='true' (read only)", async function () {
      var seen = {};
      stubQueries({
        'COUNT(*) as total': function (sql) {
          seen.total = sql;
          return ok([{ total: 0 }]);
        },
        'COUNT(*) as unread_count': [{ unread_count: 0 }],
        'ORDER BY': function (sql) {
          seen.data = sql;
          return [];
        }
      });

      await NotificationService.list(7, { isRead: 'false' });
      expect(seen.total).toContain('n.is_read = 0');
      expect(seen.data).toContain('n.is_read = 0');

      await NotificationService.list(7, { isRead: 'true' });
      expect(seen.total).toContain('n.is_read = 1');
    });

    it('filters by type when provided', async function () {
      stubQueries({
        'COUNT(*) as total': function (sql, params) {
          expect(params).toEqual([7, 'achievement']); // userId then type
          return ok([{ total: 0 }]);
        },
        'COUNT(*) as unread_count': [{ unread_count: 0 }],
        'ORDER BY': []
      });

      await NotificationService.list(7, { type: 'achievement' });
    });

    it('sorts via the whitelist and falls back to created_at DESC on garbage input', async function () {
      stubQueries({
        'COUNT(*) as total': [{ total: 0 }],
        'COUNT(*) as unread_count': [{ unread_count: 0 }],
        'ORDER BY': function (sql) { return []; }
      });

      await NotificationService.list(7, { sortBy: 'type', sortOrder: 'asc' });
      var sql = String(pool.query.mock.calls[1][0]); // data query is 2nd call
      expect(sql).toContain('ORDER BY n.type ASC');

      // sortOrder 单独白名单：sortBy 传注入串被拒、回落 created_at，asc 仍被保留
      await NotificationService.list(7, { sortBy: 'user_id; DROP TABLE users', sortOrder: 'asc' });
      sql = String(pool.query.mock.calls[4][0]);
      expect(sql).not.toContain('DROP TABLE');
      expect(sql).not.toContain('ORDER BY n.user_id');
      expect(sql).toContain('ORDER BY n.created_at ASC');
    });

    it('joins user_profiles for nickname/avatar_emoji, never nonexistent users columns', async function () {
      stubQueries({
        'COUNT(*) as total': [{ total: 0 }],
        'COUNT(*) as unread_count': [{ unread_count: 0 }],
        'ORDER BY': function (sql) {
          expect(sql).toContain('LEFT JOIN users u ON u.id = n.related_user_id');
          expect(sql).toContain('LEFT JOIN user_profiles p ON p.user_id = n.related_user_id');
          expect(sql).toContain('p.nickname');
          expect(sql).toContain('p.avatar_emoji');
          expect(sql).toContain('n.metadata'); // route JSON.parse()s this per row
          // 001 的 users 表没有这些列（nickname/avatar_emoji 在 user_profiles，005）
          expect(sql).not.toContain('u.nickname');
          expect(sql).not.toContain('u.avatar_url');
          expect(sql).not.toContain('u.display_name');
          return [];
        }
      });

      await NotificationService.list(7, {});
    });

    it('keeps the legacy unreadOnly boolean working', async function () {
      stubQueries({
        'COUNT(*) as total': function (sql) {
          expect(sql).toContain('n.is_read = 0');
          return ok([{ total: 0 }]);
        },
        'COUNT(*) as unread_count': [{ unread_count: 0 }],
        'ORDER BY': []
      });

      await NotificationService.list(7, { unreadOnly: true });
    });
  });

  describe('markRead (路由 PUT /:id/read 入口)', function () {
    it('updates is_read/read_at scoped to the user and reports success', async function () {
      stubQueries({
        'UPDATE notifications': { affectedRows: 1 }
      });

      var result = await NotificationService.markRead(7, 42);

      expect(result.success).toBe(true);
      var args = pool.query.mock.calls[0];
      expect(args[0]).toContain('SET is_read = 1, read_at = NOW()');
      expect(args[0]).toContain('WHERE id = ? AND user_id = ?');
      expect(args[1]).toEqual([42, 7]);
    });

    it('returns success=false when affectedRows is 0 (not found / not owner)', async function () {
      stubQueries({ 'UPDATE notifications': { affectedRows: 0 } });

      var result = await NotificationService.markRead(7, 999);
      expect(result.success).toBe(false);
    });
  });

  describe('薄别名（旧函数名保留）', function () {
    it('getNotifications delegates to list', async function () {
      stubQueries({
        'COUNT(*) as total': [{ total: 1 }],
        'COUNT(*) as unread_count': [{ unread_count: 1 }],
        'ORDER BY': [{ id: 9 }]
      });

      var result = await NotificationService.getNotifications(7, {});
      expect(result.success).toBe(true);
      expect(result.notifications).toEqual([{ id: 9 }]);
      expect(result.unreadCount).toBe(1);
    });

    it('markAsRead delegates to markRead', async function () {
      stubQueries({ 'UPDATE notifications': { affectedRows: 1 } });

      var result = await NotificationService.markAsRead(7, 42);
      expect(result.success).toBe(true);
    });
  });
});
