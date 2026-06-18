/**
 * Unit tests for utils/srs.js (SM-2 Spaced Repetition Algorithm)
 *
 * These tests establish the service/util-layer testing paradigm:
 * - Pure functions, no DB / network → fast & deterministic
 * - One describe block per public method
 * - Cover algorithm invariants, boundary values, and regressions
 */
var SRS = require('../utils/srs');

describe('SRS (SM-2)', function() {
  describe('getInitialState', function() {
    it('returns sane defaults for a brand-new item', function() {
      var s = SRS.getInitialState();
      expect(s.interval).toBe(0);
      expect(s.repetition).toBe(0);
      expect(s.easinessFactor).toBe(2.5);
      expect(s.totalReviews).toBe(0);
      expect(s.lastQuality).toBeNull();
    });
  });

  describe('calculateNextReview', function() {
    it('schedules 1-day review on first correct answer (quality 4, n=0)', function() {
      var result = SRS.calculateNextReview(4, SRS.getInitialState());
      expect(result.repetition).toBe(1);
      expect(result.interval).toBe(1);
      expect(result.isFailure).toBe(false);
    });

    it('schedules 6-day review on second correct answer (n=1)', function() {
      var state = SRS.getInitialState();
      state = SRS.calculateNextReview(4, state);
      var result = SRS.calculateNextReview(4, state);
      expect(result.repetition).toBe(2);
      expect(result.interval).toBe(6);
    });

    it('multiplies previous interval by the updated easiness factor on subsequent correct answers', function() {
      // Force a known starting point: interval=6, repetition=2, EF=2.5, quality=5 (perfect)
      // SM-2 updates EF first: EF' = 2.5 + (0.1 - (5-5)*(...)) = 2.6
      // Then I(n) = I(n-1) * EF' = 6 * 2.6 = 15.6 → rounded to 16
      var state = { interval: 6, repetition: 2, easinessFactor: 2.5 };
      var result = SRS.calculateNextReview(5, state);
      expect(result.easinessFactor).toBe(2.6);
      expect(result.interval).toBe(16);
      expect(result.repetition).toBe(3);
    });

    it('resets repetition to 0 and sets 1-day interval on failure (quality < 3)', function() {
      var state = { interval: 30, repetition: 5, easinessFactor: 2.5 };
      var result = SRS.calculateNextReview(2, state);
      expect(result.repetition).toBe(0);
      expect(result.interval).toBe(1);
      expect(result.isFailure).toBe(true);
    });

    it('clamps quality outside [0,5] into range', function() {
      var high = SRS.calculateNextReview(99, SRS.getInitialState());
      var low = SRS.calculateNextReview(-5, SRS.getInitialState());
      expect(high.quality).toBe(5);
      expect(low.quality).toBe(0);
    });

    it('never lets easiness factor drop below 1.3', function() {
      // Repeated failures drive EF down; clamp at MIN_EASINESS
      var state = SRS.getInitialState();
      for (var i = 0; i < 10; i++) {
        state = SRS.calculateNextReview(0, state);
      }
      expect(state.easinessFactor).toBeGreaterThanOrEqual(1.3);
    });

    it('never lets easiness factor exceed 3.0', function() {
      var state = SRS.getInitialState();
      for (var j = 0; j < 10; j++) {
        state = SRS.calculateNextReview(5, state);
      }
      expect(state.easinessFactor).toBeLessThanOrEqual(3.0);
    });

    it('always returns a non-empty nextReviewDate and minimum interval of 1', function() {
      var result = SRS.calculateNextReview(3, SRS.getInitialState());
      expect(result.nextReviewDate).toBeTruthy();
      expect(result.interval).toBeGreaterThanOrEqual(1);
    });
  });

  describe('getMasteryLevel', function() {
    it('returns level 1 for new items', function() {
      expect(SRS.getMasteryLevel(0, 2.5)).toBe(1);
    });
    it('returns level 5 only with 8+ reps AND high EF', function() {
      expect(SRS.getMasteryLevel(8, 2.5)).toBe(5);
      expect(SRS.getMasteryLevel(8, 2.4)).toBe(4); // high reps but low EF
    });
  });

  describe('simulateSession', function() {
    it('produces one state entry per quality grade', function() {
      var history = SRS.simulateSession([5, 5, 4, 5]);
      expect(history).toHaveLength(4);
      // Each step's repetition should be non-decreasing for all-correct
      expect(history[3].repetition).toBeGreaterThanOrEqual(history[0].repetition);
    });
  });
});
