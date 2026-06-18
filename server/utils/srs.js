/**
 * SM-2 Spaced Repetition Algorithm Implementation
 * Pure algorithm implementation (no database) for use by SRSService.
 *
 * The SM-2 algorithm was developed by Piotr Wozniak for SuperMemo.
 * It optimizes review scheduling based on user performance.
 */

var SRS = {
  // Default parameters
  DEFAULT_EASINESS: 2.5,
  MIN_EASINESS: 1.3,
  MAX_EASINESS: 3.0,

  /**
   * Calculate the next review interval and repetition number.
   *
   * @param {number} quality - Response quality grade (0-5):
   *   0 - Complete blackout, total failure to recall
   *   1 - Incorrect response; but the correct one seemed easy to recall
   *   2 - Incorrect response; the correct one remembered but hard to recall
   *   3 - Correct response with serious difficulty
   *   4 - Correct response after a hesitation
   *   5 - Perfect response, instant recall
   *
   * @param {Object} state - Current SRS state object:
   *   @param {number} state.interval - Current interval in days
   *   @param {number} state.repetition - Number of successful repetitions (n)
   *   @param {number} state.easinessFactor (EF) - How easy the item is (1.3-3.0)
   *
   * @returns {Object} New SRS state with calculated values
   */
  calculateNextReview: function(quality, state) {
    // Validate and clamp quality
    quality = Math.max(0, Math.min(5, parseInt(quality, 10)));

    // Initialize default state if not provided
    if (!state || typeof state !== 'object') {
      state = {
        interval: 0,
        repetition: 0,
        easinessFactor: this.DEFAULT_EASINESS
      };
    }

    var EF = state.easinessFactor || this.DEFAULT_EASINESS;
    var n = state.repetition || 0;
    var I = state.interval || 0;

    // Step 1: Update Easiness Factor (EF')
    // EF' = EF + (0.1 - (5-q)*(0.08+(5-q)*0.02))
    var qFactor = (5 - quality);
    var newEF = EF + (0.1 - qFactor * (0.08 + qFactor * 0.02));

    // Clamp EF between MIN and MAX
    newEF = Math.max(this.MIN_EASINESS, Math.min(this.MAX_EASINESS, newEF));
    newEF = Math.round(newEF * 100) / 100;

    // Step 2: Determine next interval and repetition based on quality
    var newI, newN;

    if (quality < 3) {
      // Failure: reset repetition count, set short interval
      newN = 0;
      newI = 1; // Review again tomorrow
    } else {
      switch (n) {
        case 0:
          // First correct answer: review in 1 day
          newN = 1;
          newI = 1;
          break;
        case 1:
          // Second correct answer: review in 6 days
          newN = 2;
          newI = 6;
          break;
        default:
          // Subsequent answers: I(n) = I(n-1) * EF
          newN = n + 1;
          newI = Math.round(I * newEF);
          break;
      }
    }

    // Ensure minimum interval of 1 day
    if (newI < 1) newI = 1;

    return {
      interval: newI,
      repetition: newN,
      easinessFactor: newEF,
      previousInterval: I,
      quality: quality,
      nextReviewDate: this._calculateNextReview(newI),
      isFailure: quality < 3,
      needsReview: true
    };
  },

  /**
   * Calculate when the next review should happen.
   * @private
   */
  _calculateNextReview: function(intervalDays) {
    var date = new Date();
    date.setDate(date.getDate() + intervalDays);
    return date.toISOString().slice(0, 19).replace('T', ' ');
  },

  /**
   * Get initial state for a brand-new item.
   * @returns {Object} Initial SRS state
   */
  getInitialState: function() {
    return {
      interval: 0,
      repetition: 0,
      easinessFactor: this.DEFAULT_EASINESS,
      totalReviews: 0,
      correctReviews: 0,
      lastQuality: null,
      firstReviewedAt: null,
      lastReviewedAt: null
    };
  },

  /**
   * Determine mastery level from SRS state.
   * Level 1: New / Just started
   * Level 2: Learning (1-2 reps)
   * Level 3: Familiar (3-4 reps)
   * Level 4: Known (5-7 reps)
   * Level 5: Mastered (8+ reps with high EF)
   *
   * @param {number} repetitions
   * @param {number} easinessFactor
   * @returns {number} Mastery level (1-5)
   */
  getMasteryLevel: function(repetitions, easinessFactor) {
    if (repetitions >= 8 && easinessFactor >= 2.5) return 5;
    if (repetitions >= 5) return 4;
    if (repetitions >= 3) return 3;
    if (repetitions >= 1) return 2;
    return 1;
  },

  /**
   * Calculate how overdue a review is (for prioritization).
   * Positive value means overdue, negative means not yet due.
   *
   * @param {string} nextReviewDate - ISO datetime string of scheduled review
   * @returns {number} Days overdue (negative if not due yet)
   */
  getOverdueDays: function(nextReviewDate) {
    if (!nextReviewDate) return Infinity;
    var now = new Date();
    var scheduled = new Date(nextReviewDate);
    var diffMs = now.getTime() - scheduled.getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  },

  /**
   * Calculate retention probability estimate based on elapsed time and interval.
   * Uses an exponential decay model.
   *
   * @param {number} daysSinceLastReview
   * @param {number} interval - Original scheduled interval
   * @param {number} easinessFactor
   * @returns {number} Estimated retention probability (0-1)
   */
  estimateRetention: function(daysSinceLastReview, interval, easinessFactor) {
    if (interval <= 0) return 0.5;
    var decayRate = 1 / (easinessFactor * interval);
    return Math.exp(-decayRate * daysSinceLastReview);
  },

  /**
   * Generate a batch of items that need review, sorted by priority.
   *
   * @param {Array} items - Array of { id, wordId, interval, repetition, easinessFactor, nextReviewDate }
   * @param {number} limit - Max items to return
   * @returns {Array} Sorted array of items needing review
   */
  prioritizeForReview: function(items, limit) {
    limit = limit || 20;

    var scored = [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var overdue = this.getOverdueDays(item.nextReviewDate);

      // Priority score: higher = more urgent
      // Overdue items get high priority, new items get medium priority
      var priority;
      if (item.interval === 0 || !item.nextReviewDate) {
        priority = 50 + (Math.random() * 10); // New item
      } else if (overdue > 0) {
        priority = 100 + overdue * 10; // Overdue
      } else {
        priority = Math.max(0, 50 - (-overdue)); // Not yet due
      }

      // Boost priority for low-easiness-factor items (harder items)
      if (item.easinessFactor < 2.0) {
        priority += 10;
      }

      scored.push({ item: item, priority: priority });
    }

    // Sort by priority descending
    scored.sort(function(a, b) { return b.priority - a.priority; });

    return scored.slice(0, limit).map(function(s) { return s.item; });
  },

  /**
   * Simulate a full learning session to predict future schedule.
   *
   * @param {Array} qualities - Array of quality grades (0-5) for each review attempt
   * @returns {Array} Array of states after each review
   */
  simulateSession: function(qualities) {
    var state = this.getInitialState();
    var history = [];

    for (var j = 0; j < qualities.length; j++) {
      state = this.calculateNextReview(qualities[j], state);
      history.push(state);
    }

    return history;
  }
};

module.exports = SRS;
