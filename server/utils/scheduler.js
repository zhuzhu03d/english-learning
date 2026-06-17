/**
 * Scheduler Utility
 * Manages cron-like scheduled tasks for the application.
 * Includes daily resets, streak updates, report generation, cleanup tasks.
 */

var scheduler = {
  jobs: [],
  intervals: {},
  running: false,

  /**
   * Start the scheduler.
   */
  start: function() {
    if (this.running) return;
    this.running = true;
    console.log('[Scheduler] Starting task scheduler...');

    // Register built-in jobs
    this.registerJob('daily_reset', this.dailyReset.bind(this), 24 * 60 * 60 * 1000);     // Every 24 hours
    this.registerJob('streak_check', this.checkStreaks.bind(this), 3600000);           // Every hour
    this.registerJob('cleanup_temp', this.cleanupTempFiles.bind(this), 30 * 60 * 1000);  // Every 30 minutes
    this.registerJob('cache_cleanup', this.cleanupCache.bind(this), 10 * 60 * 1000);   // Every 10 minutes

    console.log('[Scheduler] Registered ' + this.jobs.length + ' scheduled jobs');
  },

  /**
   * Stop all scheduled jobs.
   */
  stop: function() {
    this.running = false;
    for (var key in this.intervals) {
      clearInterval(this.intervals[key]);
      delete this.intervals[key];
    }
    this.jobs = [];
    console.log('[Scheduler] Scheduler stopped.');
  },

  /**
   * Register a new scheduled job.
   * @param {string} name - Unique job name
   * @param {Function} fn - Job function to execute
   * @param {number} intervalMs - Execution interval in milliseconds
   */
  registerJob: function(name, fn, intervalMs) {
    // Prevent duplicates
    if (this.intervals[name]) {
      clearInterval(this.intervals[name]);
    }

    this.jobs.push({ name: name, fn: fn, interval: intervalMs, lastRun: null, runCount: 0 });

    var self = this;
    this.intervals[name] = setInterval(function() {
      self._runJob(name);
    }, intervalMs);

    console.log('[Scheduler] Registered job: ' + name + ' (every ' + (intervalMs / 1000) + 's)');
  },

  /**
   * Run a specific job immediately.
   */
  runJobNow: function(name) {
    this._runJob(name);
  },

  /**
   * Get status of all registered jobs.
   */
  getStatus: function() {
    return {
      running: this.running,
      jobs: this.jobs.map(function(j) {
        return {
          name: j.name,
          interval: j.interval,
          lastRun: j.lastRun,
          runCount: j.runCount,
          nextRun: j.lastRun ? new Date(j.lastRun.getTime() + j.interval).toISOString() : 'pending'
        };
      })
    };
  },

  // ---- Built-in Jobs ----

  /**
   * Daily reset: Reset daily XP counters, update streaks, generate notifications.
   */
  dailyReset: async function() {
    var pool = require('../config/database');
    try {
      console.log('[Scheduler] Running daily reset...');

      // Reset daily XP counters
      await pool.query('UPDATE user_profiles SET daily_xp_earned = 0');

      // Update streaks for users who studied today
      await pool.query(`
        UPDATE user_profiles up
        JOIN (
          SELECT user_id, COUNT(*) as today_count
          FROM exercise_results
          WHERE DATE(created_at) = CURDATE()
          GROUP BY user_id
        ) today ON up.user_id = today.user_id
        SET up.streak = CASE WHEN up.last_study_date = DATE_SUB(CURDATE(), INTERVAL 1 DAY)
                     THEN up.streak + 1 ELSE 1 END,
            up.last_study_date = CURDATE(),
            up.updated_at = NOW()
      `);

      // Check for streak milestones (3-day, 7-day, 30-day, 100-day)
      await pool.query(`
        INSERT INTO achievements_unlocked (user_id, achievement_id, unlocked_at)
        SELECT up.user_id, 'streak_7' as aid, NOW()
        FROM user_profiles up
        WHERE up.streak = 7 AND up.id NOT IN (
          SELECT user_id FROM achievements_unlocked WHERE achievement_id = 'streak_7'
        )
      `);

      await pool.query(`
        INSERT INTO achievements_unlocked (user_id, achievement_id, unlocked_at)
        SELECT up.user_id, 'streak_30' as aid, NOW()
        FROM user_profiles up
        WHERE up.streak >= 30 AND up.id NOT IN (
          SELECT user_id FROM achievements_unlocked WHERE achievement_id = 'streak_30'
        )
      `);

      console.log('[Scheduler] Daily reset completed successfully');
    } catch (err) {
      console.error('[Scheduler] Daily reset error:', err);
    }
  },

  /**
   * Check and update learning streaks.
   */
  checkStreaks: async function() {
    var pool = require('../config/database');
    try {
      // Users whose streak might have broken (no activity yesterday or today)
      var [rows] = await pool.query(`
        SELECT user_id, streak, last_study_date
        FROM user_profiles
        WHERE streak > 0 AND last_study_date IS NOT NULL
          AND last_study_date < DATE_SUB(CURDATE(), INTERVAL 1 DAY)
      `);

      for (var i = 0; i < rows.length; i++) {
        // Streak broken - notify user
        if (rows[i].streak >= 3) {
          await pool.query(
            'INSERT INTO notifications (user_id, type, title, message, created_at) VALUES (?, \'streak_broken\', \'Streak Broken\', ?, NOW())',
            [rows[i].user_id, 'Your ' + rows[i].streak + '-day streak ended. Start again today!']
          );
        }
      }
    } catch (err) {
      console.error('[Scheduler] Streak check error:', err);
    }
  },

  /**
   * Clean up temporary files older than 1 hour.
   */
  cleanupTempFiles: function() {
    var fs = require('fs');
    var path = require('path');
    var tempDir = path.join(__dirname, '..', 'uploads', 'temp');

    if (!fs.existsSync(tempDir)) return;

    var files = fs.readdirSync(tempDir);
    var now = Date.now();
    var oneHour = 60 * 60 * 1000;

    var removed = 0;
    for (var i = 0; i < files.length; i++) {
      var filePath = path.join(tempDir, files[i]);
      try {
        var stat = fs.statSync(filePath);
        if (now - stat.mtimeMs > oneHour) {
          fs.unlinkSync(filePath);
          removed++;
        }
      } catch (e) {}
    }

    if (removed > 0) {
      console.log('[Scheduler] Cleaned up ' + removed + ' temporary file(s)');
    }
  },

  /**
   * Clean up expired cache entries.
   */
  cleanupCache: function() {
    var CacheService = require('./cache.service');
    var stats = CacheService.getStats();
    var before = stats.validEntries;

    CacheService.clearAll();

    console.log('[Scheduler] Cache cleared: ' + before + ' -> ' + CacheService.getStats().validEntries + ' entries');
  },

  /**
   * Internal method to execute a job with error handling.
   * @private
   */
  _runJob: function(name) {
    var job = null;
    for (var i = 0; i < this.jobs.length; i++) {
      if (this.jobs[i].name === name) { job = this.jobs[i]; break; }
    }

    if (!job) {
      console.warn('[Scheduler] Job not found: ' + name);
      return;
    }

    job.lastRun = new Date();
    job.runCount++;

    try {
      var result = job.fn();
      if (result && typeof result.then === 'function') {
        result.catch(function(err) {
          console.error('[Scheduler] Job "' + name + '" error:', err.message || err);
        });
      }
    } catch (err) {
      console.error('[Scheduler] Job "' + name + '" error:', err.message || err);
    }
  }
};

// Auto-start if not in test environment
if (process.env.NODE_ENV !== 'test') {
  setTimeout(function() { scheduler.start(); }, 5000); // Start after 5 seconds
}

module.exports = scheduler;
