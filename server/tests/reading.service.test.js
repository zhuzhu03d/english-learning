/**
 * Unit tests for services/reading.service.js (reading 模块阻断性 bug 修复)
 *
 * Mocks the pool so the reading service logic can be exercised without a
 * database. Focus areas:
 *   - getPassages / getProgress return shapes
 *   - submitAnswers: every SQL statement must have as many bind parameters
 *     as '?' placeholders (bug: question_records INSERT had 9?/8 params)
 *   - submitAnswers: the reading_completions upsert must only reference
 *     columns that exist (attempt_count, not total_attempts)
 *   - getRecommendation: limit is passed through instead of hardcoded LIMIT 3
 */

jest.mock('../config/database', function () {
  return {
    execute: jest.fn(),
    query: jest.fn(),
    getConnection: jest.fn()
  };
});

var pool = require('../config/database');
var ReadingService = require('../services/reading.service');

function ok(rows) {
  return Promise.resolve([rows, []]);
}

function createMockConn() {
  return {
    query: jest.fn(),
    beginTransaction: jest.fn(function () { return Promise.resolve(); }),
    commit: jest.fn(function () { return Promise.resolve(); }),
    rollback: jest.fn(function () { return Promise.resolve(); }),
    release: jest.fn()
  };
}

function countPlaceholders(sql) {
  return (String(sql).match(/\?/g) || []).length;
}

/** Assert every recorded (sql, params) call binds exactly one param per '?'. */
function expectPlaceholderParity(calls) {
  for (var i = 0; i < calls.length; i++) {
    var sql = calls[i][0];
    var params = calls[i][1] || [];
    // the diff on failure will name the offending call index and both counts
    expect({ call: i, placeholders: countPlaceholders(sql), params: params.length })
      .toEqual({ call: i, placeholders: params.length, params: params.length });
  }
}

describe('ReadingService', function () {
  beforeEach(function () {
    pool.query.mockReset();
    pool.execute.mockReset();
    pool.getConnection.mockReset();
  });

  describe('getPassages', function () {
    it('returns the paginated passages structure', async function () {
      pool.query
        .mockImplementationOnce(function () { return ok([{ total: 4 }]); })                 // COUNT
        .mockImplementationOnce(function () { return ok([{ id: 1, title: 'Cats', level: 'A2' }]); }); // page

      var result = await ReadingService.getPassages(7, { page: 1, limit: 10 });

      expect(result.success).toBe(true);
      expect(result.passages.length).toBe(1);
      expect(result.passages[0].title).toBe('Cats');
      expect(result.pagination).toEqual({ page: 1, limit: 10, total: 4, totalPages: 1 });
      expect(pool.query).toHaveBeenCalledTimes(2);
    });

    it('runs the COUNT query with filter params only (no join userId)', async function () {
      pool.query
        .mockImplementationOnce(function (sql, params) {
          expect(sql).toContain('rp.level = ?');
          expect(params).toEqual(['A2']); // userId must not leak into the count
          return ok([{ total: 1 }]);
        })
        .mockImplementationOnce(function (sql, params) {
          expect(params[0]).toBe(7); // join condition binds the userId first
          return ok([]);
        });

      var result = await ReadingService.getPassages(7, { page: 1, limit: 10, level: 'A2' });
      expect(result.success).toBe(true);
      expect(result.pagination.total).toBe(1);
    });

    it('审计 🟡-3: search 过滤的 LIKE 通配符被转义，SQL 带 ESCAPE 子句', async function () {
      pool.query
        .mockImplementationOnce(function (sql, params) {
          expect(sql).toContain("rp.title LIKE ? ESCAPE '\\\\'"); // SQL 文本 ESCAPE '\\'
          expect(params).toEqual(['%a\\%b%', '%a\\%b%']); // COUNT 只带过滤参数（title+content 两个绑定）
          return ok([{ total: 0 }]);
        })
        .mockImplementationOnce(function (sql, params) {
          expect(params[0]).toBe(7);            // join userId 在前
          expect(params[1]).toBe('%a\\%b%');
          return ok([]);
        });

      var result = await ReadingService.getPassages(7, { page: 1, limit: 10, search: 'a%b' });

      expect(result.success).toBe(true);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe('getProgress', function () {
    it('returns the nested overview / byLevel / recent / streak structure', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      conn.query
        .mockImplementationOnce(function () { return ok([{ total_read: 3, excellent_count: 1, passing_count: 2, avg_score: 75, avg_accuracy: 80.5, total_time_spent: 600, active_days: 2 }]); })
        .mockImplementationOnce(function () { return ok([{ level: 'A2', count: 2, avg_score: 70, avg_accuracy: 75 }]); })
        .mockImplementationOnce(function () { return ok([{ score: 80, accuracy: 83.3, time_spent: 120, completed_at: new Date(), title: 'Cats', level: 'A2', word_count: 200 }]); })
        .mockImplementationOnce(function () { return ok([{ read_date: new Date() }]); });

      var result = await ReadingService.getProgress(7);

      expect(result.success).toBe(true);
      expect(result.data.overview.total_time_spent).toBe(600);
      expect(result.data.overview.avg_score).toBe(75);
      expect(result.data.byLevel.length).toBe(1);
      expect(result.data.byLevel[0].level).toBe('A2');
      expect(result.data.recentCompletions.length).toBe(1);
      expect(result.data.currentStreak).toBeGreaterThanOrEqual(1);
      expect(conn.release).toHaveBeenCalled();
    });
  });

  describe('submitAnswers', function () {
    function stubHappyPath(conn) {
      conn.query.mockImplementation(function (sql) {
        if (sql.indexOf('FROM reading_passages WHERE id') !== -1) {
          return ok([{ id: 1, title: 'Cats', level: 'A2', category: 'animals' }]);
        }
        if (sql.indexOf('FROM reading_questions WHERE id') !== -1) {
          return ok([{ correct_answer: 'A', explanation: 'because', points: 2 }]);
        }
        return ok([]);
      });
    }

    it('succeeds with placeholder/param parity on every statement (question_records had 9?/8 params)', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      stubHappyPath(conn);

      var result = await ReadingService.submitAnswers(7, 1, [{ questionId: 1, answer: 'A' }], 120);

      expect(result.success).toBe(true);
      expect(result.summary.score).toBe(100);
      expect(result.summary.correct).toBe(1);
      expect(result.summary.xpEarned).toBeGreaterThan(0);
      expect(conn.commit).toHaveBeenCalled();
      expect(conn.rollback).not.toHaveBeenCalled();

      // The core regression check: every SQL sent has #? == #params.
      expectPlaceholderParity(conn.query.mock.calls);

      // And specifically the question_records INSERT (9 ? placeholders).
      var logCalls = conn.query.mock.calls.filter(function (c) {
        return String(c[0]).indexOf('INSERT INTO question_records') !== -1;
      });
      expect(logCalls.length).toBe(1);
      expect(countPlaceholders(logCalls[0][0])).toBe(9);
      expect(logCalls[0][1].length).toBe(9);
      // params map: userId, title, 'reading_passage', topic(category), level, correct, xp, score, total
      expect(logCalls[0][1]).toEqual([7, 'Cats', 'reading_passage', 'animals', 'A2', 1, result.summary.xpEarned, 100, 100]);
    });

    it('upserts reading_completions with existing columns only (attempt_count, not total_attempts)', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      stubHappyPath(conn);

      var first = await ReadingService.submitAnswers(7, 1, [{ questionId: 1, answer: 'A' }], 100);
      expect(first.success).toBe(true);

      // Re-submitting the same passage goes through the same upsert path.
      var second = await ReadingService.submitAnswers(7, 1, [{ questionId: 1, answer: 'B' }], 90);
      expect(second.success).toBe(true);
      expect(second.summary.score).toBe(0);
      expect(conn.commit).toHaveBeenCalledTimes(2);

      var upsertCalls = conn.query.mock.calls.filter(function (c) {
        return String(c[0]).indexOf('INSERT INTO reading_completions') !== -1;
      });
      expect(upsertCalls.length).toBe(2);

      for (var i = 0; i < upsertCalls.length; i++) {
        var sql = String(upsertCalls[i][0]);
        expect(sql).toContain('ON DUPLICATE KEY UPDATE');
        expect(sql).not.toContain('total_attempts'); // column does not exist in 015 schema
        expect(sql).toContain('attempt_count = attempt_count + 1');
        expect(countPlaceholders(sql)).toBe(upsertCalls[i][1].length);
      }
    });

    it('fails without throwing when the passage does not exist', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      conn.query.mockImplementation(function () { return ok([]); });

      var result = await ReadingService.submitAnswers(7, 999, [{ questionId: 1, answer: 'A' }], 60);

      expect(result.success).toBe(false);
      expect(conn.rollback).not.toHaveBeenCalled(); // returned before any writes
      expect(conn.release).toHaveBeenCalled();
    });
  });

  describe('getRecommendation', function () {
    it('passes the requested limit through to SQL instead of a hardcoded 3', async function () {
      pool.query
        .mockImplementationOnce(function () { return ok([{ level: 'A2', cnt: 2 }]); })
        .mockImplementationOnce(function (sql, params) {
          expect(sql).toContain('LIMIT ?');
          expect(params[params.length - 1]).toBe(5); // limit forwarded
          return ok([{ id: 1, title: 'Cats', level: 'A2' }]);
        });

      var result = await ReadingService.getRecommendation(7, 5);

      expect(result.success).toBe(true);
      expect(result.recommendations.length).toBe(1);
    });

    it('clamps an out-of-range limit to at most 20', async function () {
      pool.query
        .mockImplementationOnce(function () { return ok([]); }) // no history → B1 default
        .mockImplementationOnce(function (sql, params) {
          expect(params[params.length - 1]).toBe(20); // 999 clamped to the cap
          return ok([]);
        })
        .mockImplementationOnce(function (sql, params) { // fallback query
          expect(params[params.length - 1]).toBe(20);
          return ok([]);
        });

      var result = await ReadingService.getRecommendation(7, 999);
      expect(result.success).toBe(true);
      expect(result.recommendations).toEqual([]);
    });

    it('defaults the limit to 3 when none is provided', async function () {
      pool.query
        .mockImplementationOnce(function () { return ok([]); })
        .mockImplementationOnce(function (sql, params) {
          expect(params[params.length - 1]).toBe(3);
          return ok([{ id: 2, title: 'Dogs', level: 'B1' }]);
        });

      var result = await ReadingService.getRecommendation(7);
      expect(result.success).toBe(true);
      expect(result.recommendations.length).toBe(1);
    });
  });
});
