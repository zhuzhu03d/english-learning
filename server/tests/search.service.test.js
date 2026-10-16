/**
 * Unit tests for services/search.service.js (search 模块上线适配)
 *
 * Mocks the pool so the search service logic can be exercised without a
 * database. Focus areas:
 *   - the four route-facing adapters (globalSearch / searchGrammar /
 *     searchReading / autocomplete) return the structures routes expect
 *     and delegate to the existing search() / private helpers / getSuggestions()
 *   - route type names ('grammar' etc.) map to internal type keys ('grammar_topics')
 *   - writing_topics has no migration: a failing query degrades gracefully
 *   - searchVocabulary / searchUsers use the route parameter order
 *     (userId, query, opts) — previously (query, userId, ...) / (query, limit, ...)
 */

jest.mock('../config/database', function () {
  return {
    execute: jest.fn(),
    query: jest.fn(),
    getConnection: jest.fn()
  };
});

var pool = require('../config/database');
var SearchService = require('../services/search.service');

function ok(rows) {
  return Promise.resolve([rows, []]);
}

/** Route pool.query by table name so tests do not depend on call order. */
function stubTables(tables) {
  pool.query.mockImplementation(function (sql, params) {
    sql = String(sql);
    for (var table in tables) {
      if (sql.indexOf(table) !== -1) {
        var behavior = tables[table];
        if (typeof behavior === 'function') return behavior(sql, params);
        if (behavior && typeof behavior.then === 'function') return behavior; // rejected promise
        return ok(behavior);
      }
    }
    return ok([]);
  });
}

describe('SearchService', function () {
  beforeEach(function () {
    pool.query.mockReset();
    pool.execute.mockReset();
    pool.getConnection.mockReset();
  });

  describe('globalSearch (adapter over search + searchUsers)', function () {
    it('searches all types, maps route type names, merges users and sums totalResults', async function () {
      stubTables({
        'FROM vocabulary': [{ id: 1, word: 'apple' }],
        'FROM grammar_topics': [{ id: 1, title: 'Tense' }],
        'FROM reading_passages': [{ id: 1, title: 'Sleep' }],
        'FROM users u': [{ id: 2, username: 'bob' }]
      });

      var result = await SearchService.globalSearch(7, 'a', { limit: 10 });

      expect(result.success).toBe(true);
      expect(result.results.vocabulary.items).toEqual([{ id: 1, word: 'apple' }]);
      expect(result.results.grammarTopics.items).toEqual([{ id: 1, title: 'Tense' }]);
      expect(result.results.readingPassages.items).toEqual([{ id: 1, title: 'Sleep' }]);
      expect(result.results.users.items).toEqual([{ id: 2, username: 'bob' }]);
      expect(result.totalResults).toBe(4); // 3 content hits + 1 user hit
    });

    it('degrades gracefully when the writing_topics table is missing (no migration)', async function () {
      stubTables({
        'FROM vocabulary': [{ id: 1, word: 'apple' }],
        'FROM writing_topics': Promise.reject(new Error("Table 'english_learning.writing_topics' doesn't exist"))
      });

      var result = await SearchService.globalSearch(7, 'a', { limit: 10 });

      expect(result.success).toBe(true); // other slices unaffected
      expect(result.results.writingTopics).toEqual({ items: [], count: 0 });
      expect(result.results.vocabulary.items.length).toBe(1);
    });

    it('honors a types subset: only the requested slices are queried', async function () {
      stubTables({
        'FROM vocabulary': [{ id: 1, word: 'apple' }],
        'FROM grammar_topics': [{ id: 1, title: 'Tense' }],
        'FROM reading_passages': [{ id: 1, title: 'Sleep' }],
        'FROM writing_topics': [{ id: 1, title: 'Email' }],
        'FROM users u': [{ id: 2, username: 'bob' }]
      });

      var result = await SearchService.globalSearch(7, 'a', { limit: 10, types: ['vocabulary'] });

      expect(result.success).toBe(true);
      expect(result.results.vocabulary.items.length).toBe(1);
      expect(result.results.grammarTopics).toBeUndefined();
      expect(result.results.readingPassages).toBeUndefined();
      expect(result.results.writingTopics).toBeUndefined();
      expect(result.results.users).toBeUndefined();
      expect(pool.query).toHaveBeenCalledTimes(1);
    });

    it('supports types: ["users"] only', async function () {
      stubTables({ 'FROM users u': [{ id: 2, username: 'bob' }] });

      var result = await SearchService.globalSearch(7, 'bob', { limit: 10, types: ['users'] });

      expect(result.success).toBe(true);
      expect(result.results.users.items).toEqual([{ id: 2, username: 'bob' }]);
      expect(result.totalResults).toBe(1);
      expect(pool.query).toHaveBeenCalledTimes(1);
    });

    it('propagates the empty-query failure from search() without querying users', async function () {
      var result = await SearchService.globalSearch(7, '  ', {});

      expect(result.success).toBe(false);
      expect(pool.query).not.toHaveBeenCalled();
    });
  });

  describe('searchGrammar (adapter over _searchGrammarTopics)', function () {
    it('returns { items, count } with the LIKE-wrapped term and limit', async function () {
      stubTables({
        'FROM grammar_topics': function (sql, params) {
          expect(params).toEqual(['%tense%', '%tense%', 15]);
          return ok([{ id: 1, title: 'Tense', level: 'A2' }]);
        }
      });

      var result = await SearchService.searchGrammar(7, 'tense', { limit: 15 });

      expect(result).toEqual({ items: [{ id: 1, title: 'Tense', level: 'A2' }], count: 1 });
    });

    it('post-filters items by level when provided', async function () {
      stubTables({
        'FROM grammar_topics': [
          { id: 1, title: 'Present', level: 'A2' },
          { id: 2, title: 'Past', level: 'B1' }
        ]
      });

      var result = await SearchService.searchGrammar(7, 'tense', { limit: 15, level: 'A2' });

      expect(result.items.length).toBe(1);
      expect(result.items[0].title).toBe('Present');
      expect(result.count).toBe(1);
    });

    it('returns an empty result for an empty query', async function () {
      var result = await SearchService.searchGrammar(7, '', {});
      expect(result).toEqual({ items: [], count: 0 });
      expect(pool.query).not.toHaveBeenCalled();
    });
  });

  describe('searchReading (adapter over _searchReadingPassages)', function () {
    it('passes userId through to the join and returns { items, count }', async function () {
      stubTables({
        'FROM reading_passages': function (sql, params) {
          expect(params[0]).toBe(7); // userId bound first by the join
          expect(params[1]).toBe('%sleep%');
          expect(params[params.length - 1]).toBe(15);
          return ok([{ id: 1, title: 'Why We Sleep', level: 'B1', category: 'science' }]);
        }
      });

      var result = await SearchService.searchReading(7, 'sleep', { limit: 15 });

      expect(result).toEqual({
        items: [{ id: 1, title: 'Why We Sleep', level: 'B1', category: 'science' }],
        count: 1
      });
    });

    it('post-filters items by level and category when provided', async function () {
      stubTables({
        'FROM reading_passages': [
          { id: 1, title: 'Cats', level: 'A2', category: 'animals' },
          { id: 2, title: 'Dogs', level: 'A2', category: 'animals' },
          { id: 3, title: 'Stars', level: 'B1', category: 'science' }
        ]
      });

      var result = await SearchService.searchReading(7, 'a', { limit: 15, level: 'A2', category: 'animals' });

      expect(result.items.length).toBe(2);
      expect(result.count).toBe(2);
    });
  });

  describe('autocomplete (adapter over getSuggestions)', function () {
    it('returns suggestions with details from the vocabulary prefix query', async function () {
      stubTables({
        'FROM vocabulary': function (sql, params) {
          expect(params).toEqual(['app%', 10]); // prefix match, capped limit
          return ok([{ word: 'apple', translation: '苹果', part_of_speech: 'n.', level: 'A1' }]);
        }
      });

      var result = await SearchService.autocomplete(7, 'app');

      expect(result.success).toBe(true);
      expect(result.suggestions).toEqual(['apple']);
      expect(result.details.length).toBe(1);
    });

    it('returns an empty suggestions array for an empty query without querying', async function () {
      var result = await SearchService.autocomplete(7, '');

      expect(result).toEqual({ suggestions: [] });
      expect(pool.query).not.toHaveBeenCalled();
    });
  });

  describe('searchVocabulary (route parameter order: userId, query, opts)', function () {
    it('binds userId first for the per-user join when userId is present', async function () {
      stubTables({
        'FROM vocabulary': function (sql, params) {
          expect(sql).toContain('user_vocabulary_list'); // per-user join added
          expect(params[0]).toBe(7); // userId, NOT the search term
          expect(params[1]).toBe('%apple%');
          return ok([{ id: 1, word: 'apple' }]);
        }
      });

      var result = await SearchService.searchVocabulary(7, 'apple', { limit: 5 });

      expect(result).toEqual({ items: [{ id: 1, word: 'apple' }], count: 1 });
    });

    it('omits the join and binds the term first when userId is null', async function () {
      stubTables({
        'FROM vocabulary': function (sql, params) {
          expect(sql).not.toContain('user_vocabulary_list');
          expect(params[0]).toBe('%apple%'); // term bound first, no userId
          return ok([]);
        }
      });

      var result = await SearchService.searchVocabulary(null, 'apple', { limit: 5 });

      expect(result).toEqual({ items: [], count: 0 });
    });

    it('returns an empty result for an empty query', async function () {
      var result = await SearchService.searchVocabulary(7, '  ', {});
      expect(result).toEqual({ items: [], count: 0 });
      expect(pool.query).not.toHaveBeenCalled();
    });
  });

  describe('searchUsers (route parameter order: userId, query, opts)', function () {
    function countPlaceholders(sql) {
      return (String(sql).match(/\?/g) || []).length;
    }

    it('excludes the calling userId and wraps the query as a LIKE term', async function () {
      stubTables({
        'FROM users u': function (sql, params) {
          expect(params[0]).toBe(7); // excluded user = calling user, NOT the query
          expect(params[1]).toBe('%bob%');
          expect(params[2]).toBe('%bob%');
          expect(params[params.length - 1]).toBe(10);
          expect(countPlaceholders(sql)).toBe(params.length); // one bind per '?'
          // live schema: users has no status/nickname/avatar_url/avatar_emoji
          // columns — nickname and avatar_emoji live on user_profiles (005)
          expect(sql).not.toContain('u.status');
          expect(sql).not.toContain('u.nickname');
          expect(sql).not.toContain('u.avatar_url');
          expect(sql).not.toContain('u.avatar_emoji');
          return ok([{ id: 2, username: 'bobby' }]);
        }
      });

      var result = await SearchService.searchUsers(7, 'bob', { limit: 10 });

      expect(result.success).toBe(true);
      expect(result.users).toEqual([{ id: 2, username: 'bobby' }]);
      expect(result.count).toBe(1);
    });
  });

  describe('search / _searchVocabulary regression (global search vocabulary slice)', function () {
    it('orders vocabulary hits by relevance without referencing an undefined query', async function () {
      stubTables({
        'FROM vocabulary': function (sql, params) {
          // params: [searchTerm x3 (WHERE), exactTerm, prefixTerm, limit]
          expect(params[3]).toBe('apple'); // exact match bind derived from searchTerm
          expect(params[4]).toBe('apple%'); // prefix bind derived from searchTerm
          return ok([{ id: 1, word: 'apple' }]);
        }
      });

      var result = await SearchService.search('apple', { limit: 10, types: ['vocabulary'], userId: null });

      expect(result.success).toBe(true);
      expect(result.results.vocabulary.items.length).toBe(1);
    });
  });

  describe('LIKE 通配符转义（审计 🟡-3 防回归）', function () {
    it('searchVocabulary：含 % _ 的词被转义绑定，且 SQL 每个 LIKE 谓词带 ESCAPE 子句', async function () {
      stubTables({
        'FROM vocabulary': function (sql, params) {
          // userId 在前（join），随后三个 WHERE LIKE、精确命中、前缀排序、limit
          expect(params[1]).toBe('%50\\%\\_off%'); // 转义后包裹
          expect(params[2]).toBe('%50\\%\\_off%');
          expect(params[3]).toBe('%50\\%\\_off%');
          expect(params[4]).toBe('50%_off');      // 精确命中用原始词（= 比较不走转义）
          expect(params[5]).toBe('50\\%\\_off%'); // 前缀排序同样转义
          expect(sql).toContain("LIKE ? ESCAPE '\\\\'"); // SQL 文本 ESCAPE '\\'（MySQL 解析为单反斜杠）
          expect(sql.match(/ESCAPE/g).length).toBe(4);  // 三个 WHERE + 一个前缀排序
          return ok([{ id: 1, word: '50%_off' }]);
        }
      });

      var result = await SearchService.searchVocabulary(7, '50%_off', { limit: 5 });

      expect(result.count).toBe(1);
    });

    it('searchGrammar / searchReading / getSuggestions：转义 + ESCAPE 同口径', async function () {
      stubTables({
        'FROM grammar_topics': function (sql, params) {
          expect(params[0]).toBe('%a\\%b%');
          expect(sql).toContain("ESCAPE '\\\\'");
          return ok([]);
        },
        'FROM reading_passages': function (sql, params) {
          expect(params[1]).toBe('%a\\%b%');
          expect(sql).toContain("ESCAPE '\\\\'");
          return ok([]);
        },
        'FROM vocabulary': function (sql, params) {
          expect(params[0]).toBe('a\\_b%'); // autocomplete 前缀形态
          expect(sql).toContain("ESCAPE '\\\\'");
          return ok([]);
        }
      });

      await SearchService.searchGrammar(7, 'a%b', {});
      await SearchService.searchReading(7, 'a%b', {});
      await SearchService.autocomplete(7, 'a_b');
    });

    it('searchUsers：用户名/昵称搜索同样转义 + ESCAPE', async function () {
      stubTables({
        'FROM users u': function (sql, params) {
          expect(params[1]).toBe('%100\\%winner%');
          expect(params[2]).toBe('%100\\%winner%');
          expect(sql).toContain("ESCAPE '\\\\'");
          expect(sql.match(/ESCAPE/g).length).toBe(2);
          return ok([]);
        }
      });

      var result = await SearchService.searchUsers(7, '100%winner', { limit: 10 });

      expect(result.success).toBe(true);
    });
  });
});
