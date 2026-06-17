var pool = require('../config/database');

/**
 * CacheService - In-memory cache with TTL support and Redis interface
 */
var CacheService = {

  // In-memory cache store
  _cache: {},
  _timers: {},
  DEFAULT_TTL: 300, // 5 minutes default TTL
  MAX_SIZE: 5000,     // Max cached entries

  /**
   * Set a value in cache with optional TTL
   * @param {string} key - Namespaced key (e.g., 'user:123:stats')
   * @param {*} value - Value to cache (will be stored as-is)
   * @param {number} ttlSeconds - Time-to-live in seconds (default 300)
   * @returns {boolean} Success
   */
  set: function(key, value, ttlSeconds) {
    try {
      // Enforce max size
      var keys = Object.keys(this._cache);
      if (keys.length >= this.MAX_SIZE) {
        // Evict oldest entry
        var oldestKey = keys[0];
        this.delete(oldestKey);
      }

      this._cache[key] = {
        value: value,
        createdAt: Date.now(),
        ttl: (ttlSeconds || this.DEFAULT_TTL) * 1000
      };

      // Clear existing timer
      if (this._timers[key]) {
        clearTimeout(this._timers[key]);
      }

      // Set expiration timer
      var self = this;
      this._timers[key] = setTimeout(function() {
        self.delete(key);
      }, (ttlSeconds || this.DEFAULT_TTL) * 1000);

      return true;
    } catch (err) {
      console.error('Cache set error:', err);
      return false;
    }
  },

  /**
   * Get a value from cache
   * @param {string} key
   * @returns {*|null} Cached value or null if not found/expired
   */
  get: function(key) {
    var entry = this._cache[key];
    if (!entry) return null;

    // Check if expired
    if (Date.now() - entry.createdAt > entry.ttl) {
      this.delete(key);
      return null;
    }

    return entry.value;
  },

  /**
   * Check if a key exists and is not expired
   * @param {string} key
   * @returns {boolean}
   */
  has: function(key) {
    return this.get(key) !== null;
  },

  /**
   * Delete a key from cache
   * @param {string} key
   * @returns {boolean}
   */
  delete: function(key) {
    if (this._timers[key]) {
      clearTimeout(this._timers[key]);
      delete this._timers[key];
    }
    delete this._cache[key];
    return true;
  },

  /**
   * Clear all cache entries matching a pattern
   * @param {string} pattern - e.g., 'user:*' or 'leaderboard:*'
   * @returns {number} Number of entries deleted
   */
  clearPattern: function(pattern) {
    var regex = new RegExp('^' + pattern.replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    var keys = Object.keys(this._cache);
    var deleted = 0;

    for (var i = 0; i < keys.length; i++) {
      if (regex.test(keys[i])) {
        this.delete(keys[i]);
        deleted++;
      }
    }

    return deleted;
  },

  /**
   * Clear all cache entries
   * @returns {number} Number of entries cleared
   */
  clearAll: function() {
    var count = Object.keys(this._cache).length;
    this._cache = {};
    for (var key in this._timers) {
      clearTimeout(this._timers[key]);
    }
    this._timers = {};
    return count;
  },

  /**
   * Get cache statistics
   * @returns {Object} Stats about current cache state
   */
  getStats: function() {
    var keys = Object.keys(this._cache);
    var now = Date.now();
    var validCount = 0;
    var sizeEstimate = 0;

    for (var i = 0; i < keys.length; i++) {
      var entry = this._cache[keys[i]];
      if (now - entry.createdAt <= entry.ttl) {
        validCount++;
        try {
          sizeEstimate += JSON.stringify(entry.value).length;
        } catch(e) {
          sizeEstimate += 100; // Estimate for non-serializable values
        }
      }
    }

    return {
      totalEntries: keys.length,
      validEntries: validCount,
      estimatedSizeBytes: sizeEstimate,
      maxSize: this.MAX_SIZE,
      utilizationPercent: Math.round((validCount / this.MAX_SIZE) * 100)
    };
  },

  /**
   * Get or set pattern (get from cache if exists, otherwise compute and store)
   * @param {string} key
   * @param {Function} factory - Async function that produces the value
   * @param {number} ttlSeconds
   * @returns {*} Cached or newly computed value
   */
  async getOrSet(key, factory, ttlSeconds) {
    var cached = this.get(key);
    if (cached !== null) {
      return cached;
    }

    var value = await factory();
    this.set(key, value, ttlSeconds);
    return value;
  },

  /**
   * Invalidate cache entries related to a user
   * @param {number} userId
   * @returns {number} Entries invalidated
   */
  invalidateUser: function(userId) {
    return this.clearPattern('user:' + userId + ':*');
  },

  /**
   * Redis-compatible interface methods (stubs that use memory cache)
   * These allow easy migration to Redis later
   */

  /**
   * Increment a counter in cache
   * @param {string} key
   * @param {number} amount
   * @returns {number} New value
   */
  incr: function(key, amount) {
    amount = amount || 1;
    var current = this.get(key);
    var newValue = (parseInt(current) || 0) + amount;
    this.set(key, newValue);
    return newValue;
  },

  /**
   * Decrement a counter
   * @param {string} key
   * @param {number} amount
   * @returns {number} New value
   */
  decr: function(key, amount) {
    return this.incr(key, -(amount || 1));
  },

  /**
   * Push to a list (array) in cache
   * @param {string} key
   * @param {*} value
   * @returns {number} New length of list
   */
  push: function(key, value) {
    var arr = this.get(key) || [];
    arr.push(value);
    this.set(key, arr);
    return arr.length;
  },

  /**
   * Pop from a list
   * @param {string} key
   * @returns {*} Popped value or null
   */
  pop: function(key) {
    var arr = this.get(key) || [];
    if (arr.length === 0) return null;
    var val = arr.pop();
    this.set(key, arr);
    return val;
  }
};

module.exports = CacheService;
