/**
 * Unit tests for services/state.service.js (plan T4.1)
 *
 * Establishes the service-layer testing paradigm with a mocked pool:
 * - pool (config/database) is mocked so tests are fast, isolated and deterministic
 * - assembleState runs 10 read queries via Promise.all; we assert the assembled
 *   shape and that exactly the expected queries fire.
 */
jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn() };
});

var pool = require('../config/database');
var StateService = require('../services/state.service');

// Helper: build a single execute response ([rows, fields]).
function rows(values) {
  return [values];
}

function mockStateQueries() {
  // Order MUST match the Promise.all order in state.service.js#assembleState.
  pool.execute
    .mockResolvedValueOnce(rows([{ user_id: 1, xp: 250, level: 3, streak: 5, data_version: 2,
      nickname: 'Tom', avatar_emoji: '🦊', last_study_date: '2026-07-14', daily_xp_earned: 30,
      daily_goal: 40, daily_word_goal: 15, daily_date: '2026-07-15', dark_mode: 1,
      animation_enabled: 0, speech_rate: '1.5', speech_accent: 'en-US', challenge_best: 7,
      challenge_last_date: '2026-07-10', test_level: 'B1' }]))   // 1. profile
    .mockResolvedValueOnce(rows([{ study_date: '2026-07-14' }, { study_date: '2026-07-15' }])) // 2. studyDays
    .mockResolvedValueOnce(rows([{ word: 'apple' }, { word: 'banana' }]))                     // 3. learnedWords
    .mockResolvedValueOnce(rows([{ type: 'vocab', word: 'apple', question: null, topic: null,
      level: 'A1', correct: 1, xp: 5, score: null, total: null, similarity: '0.9',
      word_count: null, perfect: 0, user_answer: null, created_at: new Date('2026-07-15') }])) // 4. records
    .mockResolvedValueOnce(rows([{ game_type: 'hangman', played: 1 }]))                        // 5. games
    .mockResolvedValueOnce(rows([{ achievement_id: 'first_word' }]))                           // 6. achievements
    .mockResolvedValueOnce(rows([{ level: 'A1', count: 10 }, { level: 'A2', count: 5 }]))      // 7. vocabStats
    .mockResolvedValueOnce(rows([{ topic: 'tenses', correct: 3, total: 4 }]))                  // 8. grammarStats
    .mockResolvedValueOnce(rows([{ category: 'food', count: 8 }]))                             // 9. categoryStats
    .mockResolvedValueOnce(rows([{ section: 'reading', score: 80 }]));                         // 10. testScores
}

describe('StateService.assembleState', function () {
  beforeEach(function () {
    pool.execute.mockReset();
  });

  it('assembles the full state object from the 10 read queries', async function () {
    mockStateQueries();

    var state = await StateService.assembleState(1);

    // Top-level profile fields
    expect(state.xp).toBe(250);
    expect(state.level).toBe(3);
    expect(state.streak).toBe(5);
    expect(state.nickname).toBe('Tom');
    expect(state.avatarEmoji).toBe('🦊');
    expect(state._version).toBe(2);
    expect(state.testLevel).toBe('B1');

    // Date formatting helper
    expect(state.lastStudyDate).toBe('2026-07-14');
    expect(state.dailyDate).toBe('2026-07-15');
    expect(state.studyDays).toEqual(['2026-07-14', '2026-07-15']);

    // Derived collections
    expect(state.learnedWords).toEqual(['apple', 'banana']);
    expect(state.gamesPlayed).toEqual({ hangman: true });
    expect(state.achievementUnlocked).toEqual(['first_word']);
    expect(state.vocabStats).toEqual({ A1: 10, A2: 5 });
    expect(state.grammarStats).toEqual({ tenses: { correct: 3, total: 4 } });
    expect(state.categoryStats).toEqual({ food: 8 });
    expect(state.testScores).toEqual({ reading: 80 });

    // Question records are mapped with coercion
    expect(state.questionRecords.length).toBe(1);
    var rec = state.questionRecords[0];
    expect(rec.correct).toBe(true);
    expect(rec.similarity).toBe(0.9);
    expect(typeof rec.timestamp).toBe('number');

    // API key is never leaked
    expect(state.glmApiKey).toBe('');
  });

  it('fires exactly 10 read queries', async function () {
    mockStateQueries();
    await StateService.assembleState(1);
    expect(pool.execute).toHaveBeenCalledTimes(10);
  });

  it('returns defaults when the user has no profile row', async function () {
    pool.execute
      .mockResolvedValueOnce(rows([]))   // profile: none
      .mockResolvedValueOnce(rows([]))   // studyDays
      .mockResolvedValueOnce(rows([]))   // learnedWords
      .mockResolvedValueOnce(rows([]))   // records
      .mockResolvedValueOnce(rows([]))   // games
      .mockResolvedValueOnce(rows([]))   // achievements
      .mockResolvedValueOnce(rows([]))   // vocabStats
      .mockResolvedValueOnce(rows([]))   // grammarStats
      .mockResolvedValueOnce(rows([]))   // categoryStats
      .mockResolvedValueOnce(rows([]));  // testScores

    var state = await StateService.assembleState(999);

    expect(state.xp).toBe(0);
    expect(state.level).toBe(1);
    expect(state.dailyGoal).toBe(20);
    expect(state.dailyWordGoal).toBe(10);
    expect(state.speechAccent).toBe('en-US');
    expect(state.challengeBest).toBe(-1);
    expect(state.testScores).toBeNull();
    expect(state.learnedWords).toEqual([]);
    expect(state.vocabStats).toEqual({});
  });
});
