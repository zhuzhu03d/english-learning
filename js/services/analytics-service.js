/**
 * AnalyticsService - Learning Data Analytics
 *
 * Collects, processes, and analyzes learning activity data.
 * Provides insights into user progress, study patterns, weak areas,
 * and performance metrics. All data is processed locally with
 * optional server reporting.
 *
 * Features:
 *   - Event tracking (word learned, exercise completed, test taken)
 *   - Session tracking (start/end/duration)
 *   - Performance metrics (accuracy, speed, streaks)
 *   - Weak area identification
 *   - Study pattern analysis (best time of day, consistency)
 *   - Progress visualization data generation
 *
 * Usage:
 *   AnalyticsService.trackEvent('wordLearned', { word: 'hello' });
 *   var stats = AnalyticsService.getWeeklyStats();
 *
 * @version 1.0.0
 */

var AnalyticsService = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var STORAGE_KEY = 'analytics';
  var MAX_EVENTS = 5000;            // Max events to keep in local storage
  var SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes idle = new session
  var REPORT_INTERVAL = 24 * 60 * 60 * 1000; // Daily report

  /**
   * Event categories for organization.
   */
  var CATEGORIES = {
    VOCABULARY: 'vocabulary',
    GRAMMAR: 'grammar',
    READING: 'reading',
    LISTENING: 'listening',
    SPEAKING: 'speaking',
    WRITING: 'writing',
    GAME: 'game',
    TEST: 'test',
    SYSTEM: 'system',
    NAVIGATION: 'navigation'
  };

  /**
   * Event types within each category.
   */
  var EVENT_TYPES = {
    vocabulary: ['wordLearned', 'wordReviewed', 'spellingAttempt', 'flashcardViewed'],
    grammar: ['exerciseCompleted', 'quizTaken', 'ruleStudied'],
    reading: ['passageRead', 'questionAnswered', 'timedReadingCompleted'],
    listening: ['dictationAttempt', 'comprehensionQuestion', 'transcriptViewed'],
    speaking: ['recordingMade', 'pronunciationScored', 'scenarioCompleted'],
    writing: ['essayWritten', 'correctionReceived', 'templateUsed'],
    game: ['gamePlayed', 'gameWon', 'gameLost', 'highScoreAchieved'],
    test: ['testStarted', 'testCompleted', 'levelTestResult'],
    system: ['sessionStart', 'sessionEnd', 'appOpen', 'settingsChanged'],
    navigation: ['pageVisited', 'featureUsed']
  };

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var _events = [];                // Raw event log
  var _currentSession = null;       // Active session info
  var _sessionTimer = null;         // Idle detection timer
  var _lastActivityTime = null;
  var _isInitialized = false;

  // Cached computed stats (invalidated on new events)
  var _statsCache = null;
  var _cacheTimestamp = 0;
  var CACHE_TTL = 60000;           // Stats cache valid for 1 minute

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Load events from persistent storage.
   */
  function loadEvents() {
    try {
      if (typeof Storage !== 'undefined') {
        var data = Storage.get(STORAGE_KEY);
        if (Array.isArray(data)) {
          _events = data.filter(function (e) {
            return e && e.type && e.timestamp;
          });
        }
      } else if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem('el_' + STORAGE_KEY);
        if (raw) {
          _events = JSON.parse(raw);
        }
      }
    } catch (e) {
      console.warn('[AnalyticsService] Failed to load events:', e.message);
      _events = [];
    }
  }

  /**
   * Save events to persistent storage.
   */
  function saveEvents() {
    try {
      // Trim to max size (keep most recent)
      if (_events.length > MAX_EVENTS) {
        _events = _events.slice(-MAX_EVENTS);
      }

      if (typeof Storage !== 'undefined') {
        Storage.set(STORAGE_KEY, _events);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem('el_' + STORAGE_KEY, JSON.stringify(_events));
      }
    } catch (e) {
      console.warn('[AnalyticsService] Failed to save events:', e.message);
    }
  }

  /**
   * Record a raw event object.
   */
  function recordEvent(event) {
    event.timestamp = Date.now();
    event.id = 'evt_' + event.timestamp + '_' + Math.random().toString(36).substr(2, 6);

    // Attach session ID if active
    if (_currentSession) {
      event.sessionId = _currentSession.id;
    }

    // Attach date components for easier querying
    var d = new Date(event.timestamp);
    event.date = d.toISOString().split('T')[0];
    event.hour = d.getHours();
    event.dayOfWeek = d.getDay();

    _events.push(event);

    // Invalidate stats cache
    _statsCache = null;

    // Persist periodically (not every single event)
    if (_events.length % 10 === 0) {
      saveEvents();
    }

    return event;
  }

  /**
   * Start the idle detection timer.
   */
  function startIdleDetection() {
    stopIdleDetection();

    _sessionTimer = setInterval(function () {
      if (_lastActivityTime && Date.now() - _lastActivityTime > SESSION_TIMEOUT) {
        endCurrentSession();
      }
    }, 60000); // Check every minute
  }

  function stopIdleDetection() {
    if (_sessionTimer) {
      clearInterval(_sessionTimer);
      _sessionTimer = null;
    }
  }

  /**
   * End the current session and record it.
   */
  function endCurrentSession() {
    if (!_currentSession) return;

    _currentSession.endTime = Date.now();
    _currentSession.duration = _currentSession.endTime - _currentSession.startTime;

    recordEvent({
      type: 'sessionEnd',
      category: CATEGORIES.SYSTEM,
      data: {
        sessionId: _currentSession.id,
        duration: _currentSession.duration,
        eventsCount: _currentSession.eventCount || 0
      }
    });

    _currentSession = null;
    stopIdleDetection();
  }

  /**
   * Update last activity timestamp.
   */
  function updateActivity() {
    _lastActivityTime = Date.now();
    if (_currentSession) {
      _currentSession.eventCount = (_currentSession.eventCount || 0) + 1;
    }
  }

  /**
   * Filter events by criteria.
   */
  function filterEvents(criteria) {
    criteria = criteria || {};
    var result = _events.slice();

    if (criteria.category) {
      result = result.filter(function (e) { return e.category === criteria.category; });
    }
    if (criteria.type) {
      result = result.filter(function (e) { return e.type === criteria.type; });
    }
    if (criteria.since) {
      result = result.filter(function (e) { return e.timestamp >= criteria.since; });
    }
    if (criteria.until) {
      result = result.filter(function (e) { return e.timestamp <= criteria.until; });
    }
    if (criteria.date) {
      result = result.filter(function (e) { return e.date === criteria.date; });
    }

    return result;
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    /**
     * Initialize the analytics service.
     * Loads saved events and starts a new session.
     *
     * @returns {Object} This instance for chaining
     */
    init: function () {
      loadEvents();
      this.startSession();
      _isInitialized = true;

      // Track page visibility changes
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          endCurrentSession();
        } else {
          if (!_currentSession) {
            this.startSession();
          }
        }
      }.bind(this));

      // Track before unload
      window.addEventListener('beforeunload', function () {
        endCurrentSession();
        saveEvents();
      });

      return this;
    },

    // =======================================================================
    // Event Tracking
    // =======================================================================

    /**
     * Track a custom event.
     *
     * @param {string} type - Event type identifier
     * @param {Object} [data={}] - Additional event data
     * @param {string} [category] - Event category
     * @returns {Object} The recorded event
     */
    trackEvent: function (type, data, category) {
      updateActivity();

      var event = recordEvent({
        type: type,
        category: category || this.guessCategory(type),
        data: data || {}
      });

      return event;
    },

    /**
     * Track vocabulary-related events.
     * Convenience method that auto-sets category.
     */
    trackVocab: function (type, data) {
      return this.trackEvent(type, data, CATEGORIES.VOCABULARY);
    },

    /**
     * Track grammar-related events.
     */
    trackGrammar: function (type, data) {
      return this.trackEvent(type, data, CATEGORIES.GRAMMAR);
    },

    /**
     * Track reading-related events.
     */
    trackReading: function (type, data) {
      return this.trackEvent(type, data, CATEGORIES.READING);
    },

    /**
     * Track listening-related events.
     */
    trackListening: function (type, data) {
      return this.trackEvent(type, data, CATEGORIES.LISTENING);
    },

    /**
     * Track speaking-related events.
     */
    trackSpeaking: function (type, data) {
      return this.trackEvent(type, data, CATEGORIES.SPEAKING);
    },

    /**
     * Track writing-related events.
     */
    trackWriting: function (type, data) {
      return this.trackEvent(type, data, CATEGORIES.WRITING);
    },

    /**
     * Track game-related events.
     */
    trackGame: function (type, data) {
      return this.trackEvent(type, data, CATEGORIES.GAME);
    },

    /**
     * Track test-related events.
     */
    trackTest: function (type, data) {
      return this.trackEvent(type, data, CATEGORIES.TEST);
    },

    /**
     * Attempt to guess the category from an event type name.
     * @param {string} type
     * @returns {string}
     */
    guessCategory: function (type) {
      var catKeys = Object.keys(EVENT_TYPES);
      for (var i = 0; i < catKeys.length; i++) {
        if (EVENT_TYPES[catKeys[i]].indexOf(type) !== -1) {
          return catKeys[i];
        }
      }
      return CATEGORIES.SYSTEM;
    },

    // =======================================================================
    // Session Management
    // =======================================================================

    /**
     * Start a new learning session.
     * Automatically called on init().
     */
    startSession: function () {
      endCurrentSession(); // End any existing session first

      _currentSession = {
        id: 'sess_' + Date.now(),
        startTime: Date.now(),
        eventCount: 0
      };

      recordEvent({
        type: 'sessionStart',
        category: CATEGORIES.SYSTEM,
        data: { sessionId: _currentSession.id }
      });

      _lastActivityTime = Date.now();
      startIdleDetection();
    },

    /**
     * Get current session info.
     * @returns {Object|null}
     */
    getCurrentSession: function () {
      if (!_currentSession) return null;

      return {
        id: _currentSession.id,
        startTime: _currentSession.startTime,
        duration: Date.now() - _currentSession.startTime,
        eventCount: _currentSession.eventCount || 0
      };
    },

    // =======================================================================
    // Statistics & Analysis
    // =======================================================================

    /**
     * Get today's statistics summary.
     * @returns {Object}
     */
    getTodayStats: function () {
      var today = new Date().toISOString().split('T')[0];
      var todayEvents = filterEvents({ date: today });

      var totalDuration = 0;
      var wordsLearned = 0;
      var exercisesDone = 0;
      var gamesPlayed = 0;
      var testsTaken = 0;
      var correctAnswers = 0;
      var totalAnswers = 0;

      for (var i = 0; i < todayEvents.length; i++) {
        var ev = todayEvents[i];

        switch (ev.type) {
          case 'sessionEnd':
            if (ev.data && ev.data.duration) {
              totalDuration += ev.data.duration;
            }
            break;
          case 'wordLearned':
            wordsLearned++;
            break;
          case 'exerciseCompleted':
          case 'quizTaken':
          case 'questionAnswered':
            exercisesDone++;
            if (ev.data) {
              if (ev.data.correct !== undefined) totalAnswers++;
              if (ev.data.correct === true) correctAnswers++;
            }
            break;
          case 'gamePlayed':
            gamesPlayed++;
            break;
          case 'testCompleted':
            testsTaken++;
            break;
        }
      }

      // Add current session duration
      if (_currentSession) {
        totalDuration += Date.now() - _currentSession.startTime;
      }

      return {
        date: today,
        totalEvents: todayEvents.length,
        totalDuration: totalDuration,
        formattedDuration: this.formatDuration(totalDuration),
        wordsLearned: wordsLearned,
        exercisesDone: exercisesDone,
        gamesPlayed: gamesPlayed,
        testsTaken: testsTaken,
        accuracy: totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : null,
        sessions: todayEvents.filter(function (e) { return e.type === 'sessionStart'; }).length
      };
    },

    /**
     * Get statistics for the past N days.
     * @param {number} [days=7]
     * @returns {Array<Object>} Daily stats array
     */
    getWeeklyStats: function (days) {
      days = days || 7;
      var results = [];
      var now = new Date();

      for (var d = days - 1; d >= 0; d--) {
        var date = new Date(now);
        date.setDate(date.getDate() - d);
        var dateStr = date.toISOString().split('T')[0];
        var dayEvents = filterEvents({ date: dateStr });

        var dayDuration = 0;
        var dayWords = 0;
        var dayExercises = 0;

        for (var i = 0; i < dayEvents.length; i++) {
          switch (dayEvents[i].type) {
            case 'sessionEnd':
              if (dayEvents[i].data && dayEvents[i].data.duration) {
                dayDuration += dayEvents[i].data.duration;
              }
              break;
            case 'wordLearned':
              dayWords++;
              break;
            case 'exerciseCompleted':
            case 'questionAnswered':
              dayExercises++;
              break;
          }
        }

        results.push({
          date: dateStr,
          dayName: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()],
          duration: dayDuration,
          wordsLearned: dayWords,
          exercisesDone: dayExercises,
          eventCount: dayEvents.length
        });
      }

      return results;
    },

    /**
     * Identify weak areas based on error patterns.
     * Analyzes incorrect answers across all categories.
     *
     * @returns {Array<Object>} Sorted by frequency (most problematic first)
     */
    getWeakAreas: function () {
      var errorMap = {}; // category -> count

      var recentEvents = filterEvents({ since: Date.now() - 30 * 24 * 60 * 60 * 1000 }); // Last 30 days

      for (var i = 0; i < recentEvents.length; i++) {
        var ev = recentEvents[i];
        if (ev.data && ev.data.correct === false) {
          var key = ev.category || 'unknown';
          var subKey = ev.type || '';
          var fullKey = key + ':' + subKey;

          errorMap[fullKey] = (errorMap[fullKey] || 0) + 1;
        }
      }

      // Sort by count descending
      var sorted = Object.keys(errorMap).map(function (key) {
        var parts = key.split(':');
        return {
          category: parts[0],
          type: parts[1],
          errorCount: errorMap[key]
        };
      }).sort(function (a, b) { return b.errorCount - a.errorCount; });

      return sorted.slice(0, 10); // Top 10 weakest areas
    },

    /**
     * Get study time distribution by hour of day.
     * Useful for identifying optimal study times.
     *
     * @returns {Object} hour -> minute count map
     */
    getStudyPatternByHour: function () {
      var pattern = {};

      // Initialize all hours
      for (var h = 0; h < 24; h++) {
        pattern[h] = 0;
      }

      var sessions = filterEvents({ type: 'sessionEnd' });

      for (var i = 0; i < sessions.length; i++) {
        var sess = sessions[i];
        if (sess.data && sess.data.duration) {
          var startHour = sess.hour || 0;
          var minutes = Math.round(sess.data.duration / 60000);
          pattern[startHour] = (pattern[startHour] || 0) + minutes;
        }
      }

      return pattern;
    },

    /**
     * Calculate overall learning streak information.
     * @returns {Object}
     */
    getStreakInfo: function () {
      var dates = [];

      // Collect dates with any learning activity
      for (var i = 0; i < _events.length; i++) {
        var ev = _events[i];
        if (ev.date && ev.type !== 'sessionStart' && ev.type !== 'sessionEnd') {
          if (dates.indexOf(ev.date) === -1) {
            dates.push(ev.date);
          }
        }
      }

      dates.sort().reverse();

      if (dates.length === 0) {
        return { currentStreak: 0, longestStreak: 0, totalDays: 0 };
      }

      var today = new Date().toISOString().split('T')[0];
      var yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

      // Current streak (must include today or yesterday)
      var currentStreak = 0;
      if (dates[0] === today || dates[0] === yesterday) {
        currentStreak = 1;
        var checkDate = new Date(dates[0]);

        for (var d = 1; d < dates.length; d++) {
          var prevDate = new Date(checkDate);
          prevDate.setDate(prevDate.getDate() - 1);
          var prevStr = prevDate.toISOString().split('T')[0];

          if (dates[d] === prevStr) {
            currentStreak++;
            checkDate = new Date(dates[d]);
          } else {
            break;
          }
        }
      }

      // Longest streak
      var longestStreak = 1;
      var tempStreak = 1;

      for (var s = 1; s < dates.length; s++) {
        var curr = new Date(dates[s - 1]);
        curr.setDate(curr.getDate() - 1);
        if (curr.toISOString().split('T')[0] === dates[s]) {
          tempStreak++;
          longestStreak = Math.max(longestStreak, tempStreak);
        } else {
          tempStreak = 1;
        }
      }

      return {
        currentStreak: currentStreak,
        longestStreak: Math.max(longestStreak, currentStreak),
        totalDays: dates.length,
        lastActiveDate: dates[0]
      };
    },

    /**
     * Generate chart-ready data for a specific metric over time.
     *
     * @param {string} metric - 'wordsLearned', 'exercisesDone', 'duration'
     * @param {number} [days=30]
     * @returns {Array<{label: string, value: number}>}
     */
    getChartData: function (metric, days) {
      days = days || 30;
      var data = [];
      var now = new Date();

      for (var d = days - 1; d >= 0; d--) {
        var date = new Date(now);
        date.setDate(date.getDate() - d);
        var dateStr = date.toISOString().split('T')[0];
        var dayEvents = filterEvents({ date: dateStr });

        var value = 0;

        switch (metric) {
          case 'wordsLearned':
            value = dayEvents.filter(function (e) { return e.type === 'wordLearned'; }).length;
            break;
          case 'exercisesDone':
            value = dayEvents.filter(function (e) {
              return ['exerciseCompleted', 'quizTaken', 'questionAnswered'].indexOf(e.type) !== -1;
            }).length;
            break;
          case 'duration':
            for (var i = 0; i < dayEvents.length; i++) {
              if (dayEvents[i].type === 'sessionEnd' && dayEvents[i].data && dayEvents[i].data.duration) {
                value += dayEvents[i].data.duration;
              }
            }
            value = Math.round(value / 60000); // Convert to minutes
            break;
          default:
            value = dayEvents.length;
        }

        data.push({
          label: (date.getMonth() + 1) + '/' + date.getDate(),
          date: dateStr,
          value: value
        });
      }

      return data;
    },

    /**
     * Format milliseconds into human-readable duration string.
     * @param {number} ms
     * @returns {string}
     */
    formatDuration: function (ms) {
      ms = Number(ms) || 0;

      if (ms < 1000) return ms + 'ms';

      var seconds = Math.floor(ms / 1000);
      if (seconds < 60) return seconds + 's';

      var minutes = Math.floor(seconds / 60);
      seconds = seconds % 60;
      if (minutes < 60) return minutes + 'm ' + seconds + 's';

      var hours = Math.floor(minutes / 60);
      minutes = minutes % 60;
      return hours + 'h ' + minutes + 'm';
    },

    // =======================================================================
    // Data Management
    // =======================================================================

    /**
     * Get total number of recorded events.
     * @returns {number}
     */
    getTotalEventCount: function () {
      return _events.length;
    },

    /**
     * Get events matching filters.
     * @param {Object} [criteria]
     * @returns {Array}
     */
    getEvents: function (criteria) {
      return filterEvents(criteria);
    },

    /**
     * Export all analytics data as JSON.
     * @returns {string}
     */
    exportData: function () {
      return JSON.stringify({
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        eventCount: _events.length,
        events: _events
      }, null, 2);
    },

    /**
     * Clear all analytics data.
     */
    clearData: function () {
      _events = [];
      _statsCache = null;
      saveEvents();
    },

    /**
     * Force-save events to storage.
     */
    flush: function () {
      saveEvents();
    }
  };
})();
