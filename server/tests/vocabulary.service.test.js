/**
 * Unit tests for services/vocabulary.service.js (plan T4.1 / T2.4)
 *
 * Mocks the pool so the canonical vocabulary service logic can be exercised
 * without a database. Covers the methods the route actually delegates to
 * (listWords, addToList, removeFromList, getMyList, getRandomWords, getCategories).
 */
jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn() };
});

var pool = require('../config/database');
var VocabularyService = require('../services/vocabulary.service');

function queryReturning(rows) {
  return Promise.resolve([rows, []]);
}

describe('VocabularyService', function () {
  beforeEach(function () {
    pool.query.mockReset();
    pool.execute.mockReset();
  });

  describe('listWords', function () {
    it('returns paginated words and a total derived from the count query', async function () {
      pool.query
        .mockImplementationOnce(function () { return queryReturning([{ total: 42 }]); }) // COUNT
        .mockImplementationOnce(function () { return queryReturning([{ id: 1, word: 'apple', level: 'A1' }]); }); // page

      var result = await VocabularyService.listWords(1, { page: 1, limit: 20 });

      expect(result.words.length).toBe(1);
      expect(result.pagination.total).toBe(42);
      expect(result.pagination.totalPages).toBe(3); // ceil(42/20)
      expect(result.pagination.page).toBe(1);
      expect(pool.query).toHaveBeenCalledTimes(2);
    });

    it('applies a level filter to the where clause', async function () {
      pool.query
        .mockImplementationOnce(function (sql) { expect(sql).toContain('v.level = ?'); return queryReturning([{ total: 0 }]); })
        .mockImplementationOnce(function () { return queryReturning([]); });

      await VocabularyService.listWords(1, { level: 'B2' });
      expect(pool.query).toHaveBeenCalledTimes(2);
    });

    it('clamps out-of-range pagination', async function () {
      pool.query
        .mockImplementationOnce(function () { return queryReturning([{ total: 5 }]); })
        .mockImplementationOnce(function (sql, params) {
          // limit pushed then offset pushed
          expect(params[params.length - 1]).toBe(0); // offset of page 1
          return queryReturning([]);
        });

      var result = await VocabularyService.listWords(1, { page: -3, limit: 9999 });
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(20);
    });

    it('审计 🟡-3: search 过滤的 LIKE 通配符被转义，SQL 带 ESCAPE 子句', async function () {
      pool.query
        .mockImplementationOnce(function (sql, params) {
          expect(sql).toContain("LIKE ? ESCAPE '\\\\'"); // SQL 文本 ESCAPE '\\'（单反斜杠转义符）
          expect(params).toEqual(['%a\\%b\\_c%', '%a\\%b\\_c%', '%a\\%b\\_c%']); // 三个搜索参数共用同一转义词
          return queryReturning([{ total: 0 }]);
        })
        .mockImplementationOnce(function (sql, params) {
          expect(params[0]).toBe('%a\\%b\\_c%');
          return queryReturning([]);
        });

      var result = await VocabularyService.listWords(1, { search: 'a%b_c' });

      expect(result.pagination.total).toBe(0);
    });
  });

  describe('addToList', function () {
    it('reports EXISTS when the word is already in the list', async function () {
      pool.query
        .mockImplementationOnce(function () { return queryReturning([{ id: 1 }]); }) // word exists
        .mockImplementationOnce(function () { return queryReturning([{ id: 7 }]); }); // already in list

      var result = await VocabularyService.addToList(1, 1);

      expect(result.success).toBe(false);
      expect(result.code).toBe('EXISTS');
    });

    it('reports NOT_FOUND when the word does not exist', async function () {
      pool.query.mockImplementationOnce(function () { return queryReturning([]); }); // word missing

      var result = await VocabularyService.addToList(1, 999);

      expect(result.success).toBe(false);
      expect(result.code).toBe('NOT_FOUND');
    });

    it('inserts the entry and ensures a profile row on success', async function () {
      pool.query
        .mockImplementationOnce(function () { return queryReturning([{ id: 1 }]); })   // word exists
        .mockImplementationOnce(function () { return queryReturning([]); })            // not in list
        .mockImplementationOnce(function () { return queryReturning([]); })            // INSERT IGNORE profile
        .mockImplementationOnce(function () { return queryReturning({ insertId: 123 }); }); // INSERT list

      var result = await VocabularyService.addToList(1, 1);

      expect(result.success).toBe(true);
      expect(result.data.listId).toBe(123);
      expect(result.message).toContain('词汇表');
    });
  });

  describe('removeFromList', function () {
    it('removes when affectedRows > 0', async function () {
      pool.query.mockImplementationOnce(function () { return queryReturning({ affectedRows: 1 }); });

      var result = await VocabularyService.removeFromList(1, 5);

      expect(result.success).toBe(true);
      expect(result.message).toContain('移除');
    });

    it('fails gracefully when the word is not in the list', async function () {
      pool.query.mockImplementationOnce(function () { return queryReturning({ affectedRows: 0 }); });

      var result = await VocabularyService.removeFromList(1, 5);

      expect(result.success).toBe(false);
    });
  });

  describe('getMyList', function () {
    it('returns the joined personal list with pagination', async function () {
      pool.query
        .mockImplementationOnce(function () { return queryReturning([{ total: 2 }]); }) // count
        .mockImplementationOnce(function () { return queryReturning([
          { list_id: 10, word: 'apple', mastery_level: 3, is_favorite: 1 }
        ]); }); // page

      var result = await VocabularyService.getMyList(1, { page: 1, limit: 20 });

      expect(result.words.length).toBe(1);
      expect(result.words[0].word).toBe('apple');
      expect(result.pagination.total).toBe(2);
    });

    it('filters by favoritesOnly', async function () {
      pool.query
        .mockImplementationOnce(function (sql) { expect(sql).toContain('is_favorite = 1'); return queryReturning([{ total: 0 }]); })
        .mockImplementationOnce(function () { return queryReturning([]); });

      await VocabularyService.getMyList(1, { favoritesOnly: true });
      expect(pool.query).toHaveBeenCalledTimes(2);
    });
  });

  describe('getRandomWords', function () {
    it('wraps the rows under data.words', async function () {
      pool.query.mockImplementationOnce(function () {
        return queryReturning([{ id: 1, word: 'cat' }, { id: 2, word: 'dog' }]);
      });

      var result = await VocabularyService.getRandomWords(1, { count: 2 });

      expect(result.success).toBe(true);
      expect(result.data.words.length).toBe(2);
    });

    it('clamps the count within 1..50', async function () {
      pool.query.mockImplementationOnce(function (sql, params) {
        expect(params[params.length - 1]).toBe(50);
        return queryReturning([]);
      });

      await VocabularyService.getRandomWords(1, { count: 9999 });
    });
  });

  describe('getCategories', function () {
    it('returns the grouped categories', async function () {
      pool.query.mockImplementationOnce(function () {
        return queryReturning([{ category: 'food', word_count: 10 }]);
      });

      var result = await VocabularyService.getCategories();
      expect(result.categories.length).toBe(1);
      expect(result.categories[0].category).toBe('food');
    });
  });
});
