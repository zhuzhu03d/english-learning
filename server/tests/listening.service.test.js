/**
 * Unit tests for services/listening.service.js（listening 模块 B 代实现）
 *
 * Mocks the pool so the service logic runs without a database. Focus areas:
 *   - listDialogues / listScripts: pagination shape + LIMIT/OFFSET 内联不绑定
 *     （mysql2 execute 数字绑定 LIMIT 报 ER_WRONG_ARGUMENTS 的防回归）
 *   - getDialogueDetail / getScriptDetail: 404 语义 + 正确答案 correct_index 不下发
 *   - submitAnswers: 判分、completions upsert（attempts 累加 / best_score GREATEST）、
 *     XP 口径 10 + floor(acc/10)*2 走 XpService、事务提交与回滚、占位符/参数数对齐
 *   - submitDictation: _compareTranscripts 统一打分口径 + XP max(2, round(acc/10))
 *   - getUserStats / getHistory: 聚合结构与双家族合并
 */

jest.mock('../config/database', function () {
  return {
    execute: jest.fn(),
    query: jest.fn(),
    getConnection: jest.fn()
  };
});

jest.mock('../services/xp.service', function () {
  return { award: jest.fn() };
});

var pool = require('../config/database');
var XpService = require('../services/xp.service');
var ListeningService = require('../services/listening.service');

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
    expect({ call: i, placeholders: countPlaceholders(sql), params: params.length })
      .toEqual({ call: i, placeholders: params.length, params: params.length });
  }
}

describe('ListeningService', function () {
  beforeEach(function () {
    pool.query.mockReset();
    pool.execute.mockReset();
    pool.getConnection.mockReset();
    XpService.award.mockReset();
  });

  describe('listDialogues', function () {
    it('returns the paginated structure and inlines LIMIT/OFFSET (not bound)', async function () {
      pool.query
        .mockImplementationOnce(function () { return ok([{ total: 11 }]); })
        .mockImplementationOnce(function (sql) {
          expect(sql).toContain('LIMIT 10 OFFSET 10');
          expect(sql).not.toContain('LIMIT ?');
          return ok([{ id: 1, title: 'At the Restaurant' }]);
        });

      var result = await ListeningService.listDialogues(7, { page: 2, limit: 10 });

      expect(result.dialogues.length).toBe(1);
      expect(result.pagination).toEqual({ page: 2, limit: 10, total: 11, totalPages: 2 });
    });

    it('applies whitelisted filters and keeps userId out of the COUNT query', async function () {
      pool.query
        .mockImplementationOnce(function (sql, params) {
          expect(sql).toContain('d.level = ?');
          expect(sql).toContain('d.difficulty = ?');
          expect(params).toEqual(['A1', 2]);
          return ok([{ total: 3 }]);
        })
        .mockImplementationOnce(function (sql, params) {
          expect(params[params.length - 1]).toBe(7);
          return ok([]);
        });

      var result = await ListeningService.listDialogues(7, { page: 1, limit: 10, level: 'A1', difficulty: 2 });

      expect(result.dialogues).toEqual([]);
      expect(result.pagination.total).toBe(3);
    });

    it('ignores an out-of-whitelist level and an out-of-range sortBy', async function () {
      pool.query
        .mockImplementationOnce(function (sql) {
          expect(sql).not.toContain('d.level = ?');
          return ok([{ total: 0 }]);
        })
        .mockImplementationOnce(function (sql) {
          expect(sql).toContain('ORDER BY d.created_at DESC');
          return ok([]);
        });

      await ListeningService.listDialogues(7, { level: 'Z9', sortBy: 'xp; DROP TABLE users' });

      expect(pool.query).toHaveBeenCalledTimes(2);
    });
  });

  describe('getDialogueDetail', function () {
    it('returns notFound for a missing dialogue', async function () {
      pool.query.mockImplementationOnce(function () { return ok([]); });

      var result = await ListeningService.getDialogueDetail(7, 999);

      expect(result.success).toBe(false);
      expect(result.notFound).toBe(true);
    });

    it('returns parsed lines/questions without leaking correct_index', async function () {
      pool.query
        .mockImplementationOnce(function () {
          return ok([{ id: 5, title: 'At the Restaurant', level: 'A1', dialogue_lines: '[{"speaker":"Waiter","text":"Good evening"}]', translation: '晚上好', key_phrases: '[{"phrase":"table for two","meaning":"两人桌"}]', user_status: null, user_best_score: null, user_attempts: null, user_last_practiced: null }]);
        })
        .mockImplementationOnce(function () {
          return ok([{ id: 11, question_text: 'How many?', options: '["One","Two"]', order_index: 0, correct_index: 1 }]);
        })
        .mockImplementationOnce(function () { return ok([]); });

      var result = await ListeningService.getDialogueDetail(7, 5);

      expect(result.success).toBe(true);
      expect(result.data.lines).toEqual([{ speaker: 'Waiter', text: 'Good evening' }]);
      expect(result.data.keyPhrases[0].meaning).toBe('两人桌');
      expect(result.data.questions[0].options).toEqual(['One', 'Two']);
      expect(result.data.questions[0].correctIndex).toBeUndefined();
      expect(JSON.stringify(result.data.questions[0])).not.toContain('correct_index');
    });
  });

  describe('getScriptDetail', function () {
    it('returns paragraphs and question list without answers', async function () {
      pool.query
        .mockImplementationOnce(function () {
          return ok([{ id: 9, title: 'My Day', level: 'A1', user_status: 'completed', user_best_score: 80, user_attempts: 2, user_last_practiced: new Date() }]);
        })
        .mockImplementationOnce(function () {
          return ok([{ id: 1, paragraph_order: 0, speaker: 'Narrator', english_text: 'My name is Tom.', cn_text: '我叫Tom。' }]);
        })
        .mockImplementationOnce(function () {
          return ok([{ id: 21, question_text: 'Q?', options: '["A","B"]', order_index: 0, correct_index: 0 }]);
        })
        .mockImplementationOnce(function () { return ok([]); });

      var result = await ListeningService.getScriptDetail(7, 9);

      expect(result.success).toBe(true);
      expect(result.data.paragraphs[0].english_text).toBe('My name is Tom.');
      expect(result.data.userProgress.attempts).toBe(2);
      expect(result.data.questions[0].correctIndex).toBeUndefined();
    });
  });

  describe('submitAnswers', function () {
    function stubDialogueSubmit(conn) {
      conn.query.mockImplementation(function (sql, params) {
        if (sql.indexOf('FROM listening_dialogues WHERE id') !== -1) {
          return ok([{ id: 5, title: 'T', level: 'A1' }]);
        }
        if (sql.indexOf('FROM listening_questions') !== -1) {
          return ok([
            { id: 11, correct_index: 1, options: '["A","B","C","D"]' },
            { id: 12, correct_index: 2, options: '["A","B","C","D"]' }
          ]);
        }
        return ok([{ insertId: 1 }]);
      });
    }

    it('judges answers, upserts the completion and awards XP via XpService', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      stubDialogueSubmit(conn);

      var result = await ListeningService.submitAnswers(7, 'dialogue', 5,
        [{ questionId: 11, answer: 1 }, { questionId: 12, answer: 0 }], 120);

      expect(result.success).toBe(true);
      expect(result.data.summary.correct).toBe(1);
      expect(result.data.summary.totalQuestions).toBe(2);
      expect(result.data.summary.accuracy).toBe(50);
      expect(result.data.summary.xpEarned).toBe(20); // 10 + floor(50/10)*2
      expect(result.data.results[0].correct).toBe(true);
      expect(result.data.results[1].correct).toBe(false);
      // 审计 🟡-2 防回归：响应剥离 correctIndex/correctAnswer，只留对错与用户答案
      expect(result.data.results[1].correctIndex).toBeUndefined();
      expect(result.data.results[1].correctAnswer).toBeUndefined();
      expect(JSON.stringify(result.data.results)).not.toContain('correctIndex');
      expect(JSON.stringify(result.data.results)).not.toContain('correctAnswer');

      var upsertCall = conn.query.mock.calls[3];
      expect(upsertCall[0]).toContain('listening_completions');
      expect(upsertCall[0]).toContain('attempts = attempts + 1');
      expect(upsertCall[0]).toContain('GREATEST(best_score, VALUES(score))');
      expect(upsertCall[1]).toEqual([7, 5, 50, 50, 50, 120]);

      expect(conn.commit).toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalled();
      expect(XpService.award).toHaveBeenCalledWith(7, 20);
    });

    it('maps itemType=script onto script_completions', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      conn.query.mockImplementation(function (sql) {
        if (sql.indexOf('FROM listening_scripts WHERE id') !== -1) { return ok([{ id: 9, title: 'S', level: 'B1' }]); }
        if (sql.indexOf('FROM listening_questions') !== -1) { return ok([{ id: 21, correct_index: 0, options: '["A","B"]' }]); }
        return ok([{ insertId: 1 }]);
      });

      var result = await ListeningService.submitAnswers(7, 'script', 9, [{ questionId: 21, answer: '0' }], 30);

      expect(result.success).toBe(true);
      expect(conn.query.mock.calls[3][0]).toContain('script_completions');
      // 数字字符串答案按索引判分
      expect(result.data.summary.correct).toBe(1);
    });

    it('returns notFound and rolls back for a missing item', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      conn.query.mockImplementation(function (sql) {
        if (sql.indexOf('FROM listening_dialogues WHERE id') !== -1) { return ok([]); }
        return ok([]);
      });

      var result = await ListeningService.submitAnswers(7, 'dialogue', 999, [{ questionId: 1, answer: 0 }], 0);

      expect(result.success).toBe(false);
      expect(result.notFound).toBe(true);
      expect(conn.rollback).toHaveBeenCalled();
      expect(conn.commit).not.toHaveBeenCalled();
      expect(XpService.award).not.toHaveBeenCalled();
    });

    it('binds exactly one param per placeholder in the transaction', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      stubDialogueSubmit(conn);

      await ListeningService.submitAnswers(7, 'dialogue', 5, [{ questionId: 11, answer: 1 }], 60);

      expectPlaceholderParity(conn.query.mock.calls);
    });

    it('审计 🟡-2: 当日第 21 次提交同一 item → 仍判分仍落库，但不发 XP（xpEarned 0）', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      conn.query.mockImplementation(function (sql) {
        if (sql.indexOf('FROM listening_dialogues WHERE id') !== -1) {
          return ok([{ id: 5, title: 'T', level: 'A1' }]);
        }
        if (sql.indexOf('COUNT(*)') !== -1 && sql.indexOf('learning_activities') !== -1) {
          return ok([{ cnt: 20 }]); // 当日已提交 20 次 → 本次为第 21 次
        }
        if (sql.indexOf('FROM listening_questions') !== -1) {
          return ok([{ id: 11, correct_index: 1, options: '["A","B"]' }]);
        }
        return ok([{ insertId: 1 }]);
      });

      var result = await ListeningService.submitAnswers(7, 'dialogue', 5, [{ questionId: 11, answer: 1 }], 60);

      expect(result.success).toBe(true);
      expect(result.data.summary.correct).toBe(1);
      expect(result.data.summary.xpEarned).toBe(0); // 全对也不发 XP
      expect(conn.commit).toHaveBeenCalled(); // 判分与落库照常
      expect(XpService.award).not.toHaveBeenCalled();
    });

    it('审计 🟡-2: 当日第 20 次以内（cnt=19）仍正常发 XP', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      conn.query.mockImplementation(function (sql) {
        if (sql.indexOf('FROM listening_dialogues WHERE id') !== -1) {
          return ok([{ id: 5, title: 'T', level: 'A1' }]);
        }
        if (sql.indexOf('COUNT(*)') !== -1 && sql.indexOf('learning_activities') !== -1) {
          return ok([{ cnt: 19 }]);
        }
        if (sql.indexOf('FROM listening_questions') !== -1) {
          return ok([{ id: 11, correct_index: 1, options: '["A","B"]' }]);
        }
        return ok([{ insertId: 1 }]);
      });

      var result = await ListeningService.submitAnswers(7, 'dialogue', 5, [{ questionId: 11, answer: 1 }], 60);

      expect(result.success).toBe(true);
      expect(result.data.summary.xpEarned).toBe(30); // 10 + floor(100/10)*2，全对口径
      expect(XpService.award).toHaveBeenCalledWith(7, 30);
    });
  });

  describe('submitDictation', function () {
    function stubParagraph(text) {
      pool.query.mockImplementationOnce(function () { return ok([{ english_text: text }]); })
        .mockImplementationOnce(function () { return ok([{ insertId: 1 }]); })
        .mockImplementationOnce(function () { return ok([{ insertId: 1 }]); });
    }

    it('returns notFound when the paragraph does not exist', async function () {
      pool.query.mockImplementationOnce(function () { return ok([]); });

      var result = await ListeningService.submitDictation(7, 9, 99, 'hello world', 10);

      expect(result.success).toBe(false);
      expect(result.notFound).toBe(true);
    });

    it('scores a perfect transcript at 100 and awards max(2, acc/10) XP', async function () {
      stubParagraph('The cat sat on the mat.');

      var result = await ListeningService.submitDictation(7, 9, 0, 'the cat sat on the mat', 60);

      expect(result.success).toBe(true);
      expect(result.data.accuracy).toBe(100);
      expect(result.data.totalWords).toBe(6);
      expect(result.data.xpEarned).toBe(10); // max(2, round(100/10))
      expect(XpService.award).toHaveBeenCalledWith(7, 10);
    });

    it('scores a partial transcript word-by-word with positions', async function () {
      stubParagraph('The cat sat on the mat.');

      var result = await ListeningService.submitDictation(7, 9, 0, 'the cat', 30);

      expect(result.data.correctCount).toBe(2);
      expect(result.data.totalWords).toBe(6);
      expect(result.data.accuracy).toBe(33);
      expect(result.data.xpEarned).toBe(3); // max(2, round(33/10))
      expect(result.data.wordResults.length).toBe(6);
      expect(result.data.wordResults[5]).toEqual({ index: 6, expected: 'mat.', spoken: '', isCorrect: false });
    });

    it('is case- and punctuation-insensitive', async function () {
      stubParagraph('The cat sat.');

      var result = await ListeningService.submitDictation(7, 9, 0, 'the cat sat', 10);

      expect(result.data.accuracy).toBe(100);
    });
  });

  describe('getUserStats', function () {
    it('aggregates the three families plus duration and best scores', async function () {
      pool.query
        .mockImplementationOnce(function () { return ok([{ completions: 3, attempts: 5, avg_score: 72.5, avg_accuracy: 70 }]); })
        .mockImplementationOnce(function () { return ok([{ completions: 2, attempts: 4, avg_score: 60, avg_accuracy: 61.5 }]); })
        .mockImplementationOnce(function () { return ok([{ completions: 8, avg_accuracy: 55.2 }]); })
        .mockImplementationOnce(function () { return ok([{ dialogue_duration: 900 }]); })
        .mockImplementationOnce(function () { return ok([{ script_duration: 300 }]); })
        .mockImplementationOnce(function (sql) {
          // 原 UNION 第二分支缺 SELECT 的防回归断言
          expect(sql.match(/SELECT/g).length).toBe(2);
          expect(sql).toContain('UNION ALL');
          expect(sql).toContain('MAX(lc.best_score)');
          expect(sql).toContain('MAX(sc.best_score)');
          return ok([{ type: 'dialogue', best_score: 100 }, { type: 'script', best_score: 80 }]);
        });

      var result = await ListeningService.getUserStats(7);

      expect(result.success).toBe(true);
      expect(result.data.dialoguesCompleted).toBe(3);
      expect(result.data.dialogueAttempts).toBe(5);
      expect(result.data.scriptsCompleted).toBe(2);
      expect(result.data.dictationsCompleted).toBe(8);
      expect(result.data.dictationsAvgAccuracy).toBe(55.2);
      expect(result.data.totalListeningMinutes).toBe(20);
      expect(result.data.bestScoresByType).toEqual([{ type: 'dialogue', best_score: 100 }, { type: 'script', best_score: 80 }]);
    });
  });

  describe('getHistory', function () {
    it('merges both families with a valid UNION and inlined pagination', async function () {
      pool.query
        .mockImplementationOnce(function (sql, params) {
          expect(sql.match(/SELECT/g).length).toBe(2);
          expect(sql).toContain('UNION ALL');
          expect(sql).toContain('ORDER BY date DESC LIMIT 15 OFFSET 0');
          expect(params).toEqual([7, 7]);
          return ok([{ type: 'dialogue', item_id: 1, title: 'A' }]);
        })
        .mockImplementationOnce(function () { return ok([{ cnt: 3 }]); })
        .mockImplementationOnce(function () { return ok([{ cnt: 2 }]); });

      var result = await ListeningService.getHistory(7, { page: 1, limit: 15 });

      expect(result.history.length).toBe(1);
      expect(result.pagination.total).toBe(5);
    });

    it('filters to a single family when type is given', async function () {
      pool.query
        .mockImplementationOnce(function (sql) {
          expect(sql.match(/SELECT/g).length).toBe(1);
          expect(sql).not.toContain('UNION ALL');
          expect(sql).toContain('FROM script_completions');
          return ok([]);
        })
        .mockImplementationOnce(function () { return ok([{ cnt: 2 }]); });

      var result = await ListeningService.getHistory(7, { page: 1, limit: 15, type: 'script' });

      expect(result.pagination.total).toBe(2);
      expect(pool.query).toHaveBeenCalledTimes(2);
    });
  });

  describe('_compareTranscripts', function () {
    it('aligns words positionally and reports per-word correctness', function () {
      var r = ListeningService._compareTranscripts('good morning teacher', 'good morning');

      expect(r.total).toBe(3);
      expect(r.match).toBe(2);
      expect(r.wordResults[2]).toEqual({ index: 3, expected: 'teacher', spoken: '', isCorrect: false });
    });
  });
});
