/**
 * EventBus - Cross-Module Event Communication System
 *
 * A lightweight publish/subscribe event bus that enables decoupled
 * communication between modules in the English Learning application.
 * Any module can emit events and any other module can listen for them,
 * without requiring direct references between components.
 *
 * Features:
 *   - Named events with arbitrary data payloads
 *   - One-time listeners (once)
 *   - Context binding for callbacks
 *   - Listener removal by reference or event name
 *   - Predefined application-wide event constants
 *   - Event history / replay capability
 *   - Debug logging support
 *
 * Usage:
 *   EventBus.on(EventBus.EVENTS.XP_GAINED, function(data) { ... });
 *   EventBus.emit(EventBus.EVENTS.XP_GAINED, { amount: 10 });
 *   var unsub = EventBus.once('custom:event', handler);
 *
 * @version 1.0.0
 */

var EventBus = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var _events = {};              // eventName -> [{ callback, context, once }, ...]
  var _eventHistory = [];        // Recent emitted events for debugging/replay
  var _maxHistorySize = 100;     // Cap on history entries
  var _debugMode = false;        // Enable console logging of all events
  var _isMuted = false;          // Global mute switch to suppress all emits

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Validate that an event name is a non-empty string.
   * @param {*} name
   * @returns {boolean}
   */
  function isValidEventName(name) {
    return typeof name === 'string' && name.length > 0;
  }

  /**
   * Get or create the listener array for an event.
   * @param {string} eventName
   * @returns {Array}
   */
  function getListenerArray(eventName) {
    if (!_events[eventName]) {
      _events[eventName] = [];
    }
    return _events[eventName];
  }

  /**
   * Record an event emission into the history log.
   * @param {string} eventName
   * @param {*} data
   */
  function recordHistory(eventName, data) {
    _eventHistory.push({
      event: eventName,
      data: typeof data !== 'undefined' ? JSON.parse(JSON.stringify(data)) : undefined,
      timestamp: Date.now()
    });

    if (_eventHistory.length > _maxHistorySize) {
      _eventHistory.shift();
    }
  }

  /**
   * Log a debug message if debug mode is enabled.
   */
  function debugLog() {
    if (!_debugMode) return;
    var args = Array.prototype.slice.call(arguments);
    args.unshift('[EventBus]');
    console.log.apply(console, args);
  }

  /**
   * Execute a single listener with error handling.
   * Returns true if the listener should be removed (once listeners).
   *
   * @param {Object} listener - { callback, context, once }
   * @param {string} eventName
   * @param {*} data
   * @returns {boolean}
   */
  function executeListener(listener, eventName, data) {
    try {
      if (listener.context) {
        listener.callback.call(listener.context, data, eventName);
      } else {
        listener.callback(data, eventName);
      }
    } catch (e) {
      console.error(
        '[EventBus] Error in listener for "' + eventName + '":',
        e.message || e
      );
    }
    return !!listener.once;
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    // =======================================================================
    // Predefined Application Events
    // =======================================================================

    /**
     * Central registry of all known event names used across the app.
     * Modules should reference these constants rather than hardcoding strings
     * to prevent typos and enable easy discovery of the event system.
     */
    EVENTS: {
      // --- User Authentication ---
      USER_LOGIN:       'user:login',
      USER_LOGOUT:      'user:logout',
      USER_REGISTERED:  'user:registered',
      USER_PROFILE_UPDATED: 'user:profile-updated',

      // --- Progress & Gamification ---
      XP_GAINED:        'xp:gained',
      XP_LOST:          'xp:lost',
      LEVEL_UP:         'level:up',
      STREAK_UPDATED:   'streak:updated',
      STREAK_LOST:      'streak:lost',

      // --- Learning Activities ---
      WORD_LEARNED:           'word:learned',
      WORD_FORGOTTEN:         'word:forgotten',
      WORD_MASTERED:          'word:mastered',
      EXERCISE_STARTED:       'exercise:started',
      EXERCISE_COMPLETED:     'exercise:completed',
      EXERCISE_SKIPPED:       'exercise:skipped',
      EXERCISE_FAILED:        'exercise:failed',
      LESSON_COMPLETED:       'lesson:completed',
      TEST_STARTED:           'test:started',
      TEST_COMPLETED:         'test:completed',

      // --- Games ---
      GAME_STARTED:      'game:started',
      GAME_FINISHED:     'game:finished',
      GAME_PAUSED:       'game:paused',
      GAME_RESUMED:      'game:resumed',
      HIGH_SCORE:        'game:high-score',

      // --- Achievements ---
      ACHIEVEMENT_UNLOCKED:   'achievement:unlocked',
      ACHIEVEMENT_PROGRESS:   'achievement:progress',
      BADGE_EARNED:           'badge:earned',

      // --- UI & Navigation ---
      NAVIGATION:             'navigation:change',
      PAGE_LOADED:            'page:loaded',
      MODAL_OPENED:           'modal:opened',
      MODAL_CLOSED:           'modal:closed',
      SIDEBAR_TOGGLED:        'sidebar:toggled',
      DRAWER_OPENED:          'drawer:opened',
      DRAWER_CLOSED:          'drawer:closed',

      // --- Theme & Appearance ---
      THEME_CHANGED:          'theme:changed',
      DARK_MODE_TOGGLED:      'dark-mode:toggled',
      FONT_SIZE_CHANGED:      'font-size:changed',

      // --- Notifications ---
      NOTIFICATION:           'notification:new',
      NOTIFICATION_DISMISSED: 'notification:dismissed',
      TOAST_SHOWN:            'toast:shown',
      TOAST_HIDDEN:           'toast:hidden',

      // --- Data Sync ---
      SYNC_STATUS:            'sync:status',
      SYNC_COMPLETE:          'sync:complete',
      SYNC_ERROR:             'sync:error',
      OFFLINE_DETECTED:       'offline:detected',
      ONLINE_RESTORED:        'online:restored',
      DATA_IMPORTED:          'data:imported',
      DATA_EXPORTED:          'data:exported',

      // --- Audio ---
      AUDIO_PLAYING:          'audio:playing',
      AUDIO_STOPPED:          'audio:stopped',
      SPEECH_START:           'speech:start',
      SPEECH_END:             'speech:end',
      RECORDING_START:        'recording:start',
      RECORDING_END:          'recording:end',

      // --- Errors ---
      ERROR_OCCURRED:         'error:occurred',
      NETWORK_ERROR:          'error:network',

      // --- App Lifecycle ---
      APP_READY:              'app:ready',
      APP_RESUME:             'app:resume',
      APP_BACKGROUND:         'app:background'
    },

    // =======================================================================
    // Core Methods
    // =======================================================================

    /**
     * Subscribe a callback to an event.
     * The callback will be invoked each time the event is emitted.
     *
     * @param {string} event - Event name (use EVENTS constants)
     * @param {Function} callback - Function(data, eventName) called on emit
     * @param {Object} [context=null] - `this` binding for the callback
     * @returns {Function} Unsubscribe function for convenience
     */
    on: function (event, callback, context) {
      if (!isValidEventName(event)) {
        throw new Error('[EventBus] Event name must be a non-empty string');
      }
      if (typeof callback !== 'function') {
        throw new Error('[EventBus] Callback must be a function');
      }

      var listeners = getListenerArray(event);
      var listenerObj = {
        callback: callback,
        context: context || null,
        once: false
      };
      listeners.push(listenerObj);

      debugLog('Subscribed to "' + event + '"', '(total listeners:', listeners.length + ')');

      // Return unsubscribe closure
      var self = this;
      return function () {
        self.off(event, callback);
      };
    },

    /**
     * Subscribe a callback that fires only once, then auto-removes itself.
     *
     * @param {string} event - Event name
     * @param {Function} callback - Function(data, eventName) called once
     * @param {Object} [context=null] - `this` binding for the callback
     * @returns {Function} Unsubscribe function (in case you want to cancel before it fires)
     */
    once: function (event, callback, context) {
      if (!isValidEventName(event)) {
        throw new Error('[EventBus] Event name must be a non-empty string');
      }
      if (typeof callback !== 'function') {
        throw new Error('[EventBus] Callback must be a function');
      }

      var listeners = getListenerArray(event);
      var listenerObj = {
        callback: callback,
        context: context || null,
        once: true
      };
      listeners.push(listenerObj);

      debugLog('Once-subscribed to "' + event + '"');

      var self = this;
      return function () {
        self.off(event, callback);
      };
    },

    /**
     * Unsubscribe a specific callback from an event.
     * If no callback is provided, removes ALL listeners for that event.
     *
     * @param {string} event - Event name
     * @param {Function} [callback] - The exact function reference to remove
     * @returns {number} Number of listeners removed
     */
    off: function (event, callback) {
      if (!isValidEventName(event)) return 0;

      if (!_events[event]) return 0;

      // If no callback specified, remove all listeners for this event
      if (!callback) {
        var count = _events[event].length;
        delete _events[event];
        debugLog('Removed all listeners from "' + event + '" (' + count + ')');
        return count;
      }

      // Remove only matching callbacks
      var originalLength = _events[event].length;
      var filtered = [];

      for (var i = 0; i < _events[event].length; i++) {
        if (_events[event][i].callback !== callback) {
          filtered.push(_events[event][i]);
        }
      }

      _events[event] = filtered;
      var removed = originalLength - filtered.length;

      if (removed > 0) {
        debugLog('Unsubscribed from "' + event + '" (' + removed + ' listener(s)');
      }

      // Clean up empty arrays
      if (_events[event].length === 0) {
        delete _events[event];
      }

      return removed;
    },

    /**
     * Emit an event, invoking all subscribed listeners with the given data.
     * Listeners are executed synchronously in registration order.
     * Once-listeners are automatically removed after firing.
     *
     * @param {string} event - Event name
     * @param {*} [data=undefined] - Arbitrary data payload passed to listeners
     * @returns {number} Number of listeners that were notified
     */
    emit: function (event, data) {
      if (!isValidEventName(event)) {
        console.warn('[EventBus] Cannot emit invalid event name:', event);
        return 0;
      }

      if (_isMuted) {
        debugLog('Muted - skipping emit of "' + event + '"');
        return 0;
      }

      recordHistory(event, data);
      debugLog('Emitting "' + event + '"', data);

      var listeners = _events[event];
      if (!listeners || listeners.length === 0) {
        return 0;
      }

      // Snapshot the list so modifications during iteration are safe
      var snapshot = listeners.slice();
      var notifyCount = 0;
      var toRemove = [];

      for (var i = 0; i < snapshot.length; i++) {
        var shouldRemove = executeListener(snapshot[i], event, data);
        notifyCount++;
        if (shouldRemove) {
          toRemove.push(snapshot[i].callback);
        }
      }

      // Remove once-listeners that have fired
      if (toRemove.length > 0 && _events[event]) {
        for (var j = 0; j < toRemove.length; j++) {
          var idx = -1;
          for (var k = 0; k < _events[event].length; k++) {
            if (_events[event][k].callback === toRemove[j]) {
              idx = k;
              break;
            }
          }
          if (idx !== -1) {
            _events[event].splice(idx, 1);
          }
        }
        if (_events[event].length === 0) {
          delete _events[event];
        }
      }

      return notifyCount;
    },

    // =======================================================================
    // Utility Methods
    // =======================================================================

    /**
     * Check whether any listeners are registered for an event.
     * @param {string} event
     * @returns {boolean}
     */
    hasListeners: function (event) {
      if (!isValidEventName(event)) return false;
      return !!(_events[event] && _events[event].length > 0);
    },

    /**
     * Get the number of listeners for a specific event.
     * If no event provided, returns total listener count across all events.
     *
     * @param {string} [event]
     * @returns {number}
     */
    listenerCount: function (event) {
      if (event) {
        if (!isValidEventName(event)) return 0;
        return (_events[event] && _events[event].length) || 0;
      }

      var total = 0;
      var keys = Object.keys(_events);
      for (var i = 0; i < keys.length; i++) {
        total += _events[keys[i]].length;
      }
      return total;
    },

    /**
     * Get a list of all event names that currently have listeners.
     * @returns {string[]}
     */
    getRegisteredEvents: function () {
      return Object.keys(_events);
    },

    /**
     * Remove ALL listeners from ALL events.
     * Use during teardown or testing cleanup.
     */
    removeAllListeners: function () {
      var count = this.listenerCount();
      _events = {};
      debugLog('Cleared all listeners (' + count + ' total)');
    },

    /**
     * Get recent event emission history for debugging.
     * @param {number} [limit=20]
     * @returns {Array}
     */
    getHistory: function (limit) {
      limit = limit || 20;
      return _eventHistory.slice(-limit);
    },

    /**
     * Clear the event history log.
     */
    clearHistory: function () {
      _eventHistory = [];
    },

    /**
     * Replay the last N emissions of a specific event.
     * Useful when a component subscribes after an event has already fired
     * and needs to catch up on missed state changes.
     *
     * @param {string} event - Event name to replay
     * @param {Function} callback - Handler to call for each historical emission
     * @param {number} [limit=5] - Max number of past emissions to replay
     * @returns {number} Number of replays performed
     */
    replay: function (event, callback, limit) {
      if (!isValidEventName(event) || typeof callback !== 'function') return 0;

      limit = limit || 5;
      var matches = [];

      // Walk backwards through history to find matching events
      for (var i = _eventHistory.length - 1; i >= 0 && matches.length < limit; i--) {
        if (_eventHistory[i].event === event) {
          matches.unshift(_eventHistory[i]);
        }
      }

      for (var j = 0; j < matches.length; j++) {
        try {
          callback(matches[j].data, event);
        } catch (e) {
          console.error('[EventBus] Replay error:', e);
        }
      }

      debugLog('Replayed ' + matches.length + ' emissions of "' + event + '"');
      return matches.length;
    },

    /**
     * Enable or disable debug mode (console logging).
     * @param {boolean} enabled
     */
    setDebugMode: function (enabled) {
      _debugMode = !!enabled;
    },

    /**
     * Globally mute or unmute all event emissions.
     * When muted, emit() calls are silently ignored.
     * @param {boolean} muted
     */
    setMuted: function (muted) {
      _isMuted = !!muted;
      debugLog(_isMuted ? 'EventBus MUTED' : 'EventBus UNMUTED');
    },

    /**
     * Check if the bus is currently muted.
     * @returns {boolean}
     */
    isMuted: function () {
      return _isMuted;
    },

    /**
     * Set the maximum number of history entries retained.
     * @param {number} size
     */
    setMaxHistorySize: function (size) {
      _maxHistorySize = Math.max(0, parseInt(size, 10) || 100);

      // Trim existing history if needed
      while (_eventHistory.length > _maxHistorySize) {
        _eventHistory.shift();
      }
    },

    /**
     * Create a scoped event emitter bound to a namespace prefix.
     * All events emitted through the scope are prefixed with "namespace:".
     * This prevents naming collisions between modules.
     *
     * Example:
     *   var gameBus = EventBus.createScope('game');
     *   gameBus.emit('start', data);  // Emits "game:start"
     *   gameBus.on('start', fn);      // Listens for "game:start"
     *
     * @param {string} namespace - Prefix for all events in this scope
     * @returns {Object} Scoped emitter with on/off/emit/once methods
     */
    createScope: function (namespace) {
      if (!namespace || typeof namespace !== 'string') {
        throw new Error('[EventBus] Scope namespace must be a non-empty string');
      }

      var self = this;
      var prefix = namespace + ':';

      return {
        on: function (event, callback, context) {
          return self.on(prefix + event, callback, context);
        },
        once: function (event, callback, context) {
          return self.once(prefix + event, callback, context);
        },
        off: function (event, callback) {
          return self.off(prefix + event, callback);
        },
        emit: function (event, data) {
          return self.emit(prefix + event, data);
        },
        hasListeners: function (event) {
          return self.hasListeners(prefix + event);
        },
        listenerCount: function (event) {
          return self.listenerCount(prefix + event);
        },
        getNamespace: function () {
          return namespace;
        }
      };
    }
  };
})();
