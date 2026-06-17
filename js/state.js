/**
 * AppState - Global State Management with Event System
 *
 * A centralized state store for the English Learning application.
 * Provides reactive state updates via a subscriber pattern, automatic
 * persistence to localStorage, optional server synchronization, and
 * data export/import capabilities.
 *
 * Design principles:
 *   - Single source of truth for all application-level data
 *   - Immutable-style updates (set/replace, not mutate)
 *   - Event-driven notifications on every change
 *   - Selective persistence (only whitelisted keys saved)
 *   - No external dependencies
 *
 * Usage:
 *   AppState.set('user.name', 'Alice');
 *   var name = AppState.get('user.name');
 *   AppState.subscribe('user', function(key, value, oldValue) { ... });
 *   AppState.update({ xp: 150, level: 3 });
 *
 * @version 1.0.0
 */

var AppState = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Internal State Storage
  // ---------------------------------------------------------------------------

  var _state = {};              // The actual state object (nested allowed)
  var _listeners = {};          // Key -> [callback, ...] subscriber map
  var _wildcardListeners = [];  // Listeners for ANY key change
  var _changeLog = [];          // Recent changes for debugging/replay
  var _isInitialized = false;
  var _syncInProgress = false;
  var _syncTimer = null;
  var _syncDebounceMs = 1000;   // Debounce server sync calls

  // Keys that should be persisted to localStorage automatically
  var _persistKeys = [
    'xp',
    'level',
    'streak',
    'theme',
    'darkMode',
    'language',
    'dailyGoal',
    'speechRate',
    'speechAccent',
    'soundEnabled',
    'notificationsEnabled',
    'userId',
    'userName',
    'userAvatar',
    'totalWordsLearned',
    'totalExercisesCompleted',
    'totalGamesPlayed',
    'totalTestsTaken',
    'achievements',
    'preferences',
    'lastSyncTime',
    'lastActiveDate',
    'onboardingComplete'
  ];

  // Prefix used in localStorage to avoid collisions with other apps
  var STORAGE_PREFIX = 'englearn_';

  // Maximum size of the change log before it starts discarding old entries
  var CHANGE_LOG_MAX_SIZE = 200;

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Get a nested value from an object using dot-notation path.
   * @param {Object} obj - Source object
   * @param {string} path - Dot-separated path (e.g., "user.profile.name")
   * @returns {*} Value at path, or undefined if not found
   */
  function getNestedValue(obj, path) {
    if (!obj || typeof obj !== 'object') return undefined;
    if (!path || typeof path !== 'string') return undefined;

    var parts = path.split('.');
    var current = obj;

    for (var i = 0; i < parts.length; i++) {
      if (current === null || current === undefined) return undefined;
      if (!current.hasOwnProperty(parts[i])) return undefined;
      current = current[parts[i]];
    }

    return current;
  }

  /**
   * Set a nested value in an object using dot-notation path.
   * Creates intermediate objects as needed.
   *
   * @param {Object} obj - Target object (mutated in place)
   * @param {string} path - Dot-separated path
   * @param {*} value - Value to set
   */
  function setNestedValue(obj, path, value) {
    if (!obj || typeof obj !== 'object') return;
    if (!path || typeof path !== 'string') return;

    var parts = path.split('.');
    var current = obj;

    for (var i = 0; i < parts.length - 1; i++) {
      var part = parts[i];
      if (!current.hasOwnProperty(part) || current[part] === null || typeof current[part] !== 'object') {
        current[part] = {};
      }
      current = current[part];
    }

    var lastPart = parts[parts.length - 1];
    current[lastPart] = value;
  }

  /**
   * Delete a nested property using dot-notation path.
   * @param {Object} obj
   * @param {string} path
   */
  function deleteNestedValue(obj, path) {
    if (!obj || typeof obj !== 'object') return false;
    if (!path || typeof path !== 'string') return false;

    var parts = path.split('.');
    var current = obj;

    for (var i = 0; i < parts.length - 1; i++) {
      if (!current || !current.hasOwnProperty(parts[i])) return false;
      current = current[parts[i]];
    }

    if (current && current.hasOwnProperty(parts[parts.length - 1])) {
      delete current[parts[parts.length - 1]];
      return true;
    }
    return false;
  }

  /**
   * Deep clone a plain object (JSON-safe values only).
   * @param {*} value
   * @returns {*}
   */
  function deepClone(value) {
    if (value === null || typeof value !== 'object') return value;
    try {
      return JSON.parse(JSON.stringify(value));
    } catch (e) {
      return value;
    }
  }

  /**
   * Check if two values are deeply equal (for change detection).
   * @param {*} a
   * @param {*} b
   * @returns {boolean}
   */
  function deepEqual(a, b) {
    if (a === b) return true;
    if (a === null || b === null) return false;
    if (typeof a !== typeof b) return false;
    if (typeof a !== 'object') return false;

    var keysA = Object.keys(a);
    var keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;

    for (var i = 0; i < keysA.length; i++) {
      var key = keysA[i];
      if (!deepEqual(a[key], b[key])) return false;
    }
    return true;
  }

  /**
   * Get the top-level key from a dot-path.
   * "user.name" => "user", "xp" => "xp"
   * @param {string} path
   * @returns {string}
   */
  function getTopLevelKey(path) {
    if (!path) return '';
    var idx = path.indexOf('.');
    return idx === -1 ? path : path.substring(0, idx);
  }

  /**
   * Record a change into the internal log.
   * @param {string} key
   * @param {*} newValue
   * @param {*} oldValue
   */
  function logChange(key, newValue, oldValue) {
    _changeLog.push({
      key: key,
      newValue: deepClone(newValue),
      oldValue: deepClone(oldValue),
      timestamp: Date.now()
    });

    if (_changeLog.length > CHANGE_LOG_MAX_SIZE) {
      _changeLog.shift();
    }
  }

  /**
   * Check whether a given key should be persisted to storage.
   * Supports both exact matches and prefix matching (e.g., "user" matches "user.name").
   * @param {string} key
   * @returns {boolean}
   */
  function shouldPersist(key) {
    var topLevel = getTopLevelKey(key);

    // Exact match
    if (_persistKeys.indexOf(key) !== -1) return true;

    // Top-level match (e.g., persisting "user" also persists "user.name")
    if (_persistKeys.indexOf(topLevel) !== -1) return true;

    return false;
  }

  /**
   * Persist eligible state keys to localStorage.
   * Called after any mutation that touches a persistent key.
   */
  function persistToStorage() {
    try {
      if (typeof localStorage === 'undefined' || localStorage === null) return;

      var toSave = {};
      var keys = Object.keys(_state);

      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (_persistKeys.indexOf(k) !== -1) {
          toSave[k] = _state[k];
        }
      }

      localStorage.setItem(STORAGE_PREFIX + 'state', JSON.stringify(toSave));
    } catch (e) {
      console.warn('[AppState] Failed to persist state:', e.message);
    }
  }

  /**
   * Load previously persisted state from localStorage.
   * Merges with defaults without overwriting already-set values.
   */
  function loadFromStorageInternal() {
    try {
      if (typeof localStorage === 'undefined' || localStorage === null) return;

      var raw = localStorage.getItem(STORAGE_PREFIX + 'state');
      if (!raw) return;

      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;

      var keys = Object.keys(saved);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        // Only restore if not already set (allow code defaults to take priority)
        if (!_state.hasOwnProperty(k)) {
          _state[k] = saved[k];
        }
      }
    } catch (e) {
      console.warn('[AppState] Failed to load state from storage:', e.message);
    }
  }

  /**
   * Notify subscribers of a state change.
   * @param {string} key - The full key that changed
   * @param {*} value - New value
   * @param {*} oldValue - Previous value
   */
  function notifySubscribers(key, value, oldValue) {
    var topLevel = getTopLevelKey(key);

    // Notify specific key listeners
    if (_listeners[topLevel] && _listeners[topLevel].length > 0) {
      var listenersCopy = _listeners[topLevel].slice(); // snapshot to allow unsubscribe during iteration
      for (var i = 0; i < listenersCopy.length; i++) {
        try {
          listenersCopy[i](key, deepClone(value), deepClone(oldValue));
        } catch (e) {
          console.error('[AppState] Listener error for key "' + key + '":', e);
        }
      }
    }

    // Notify wildcard listeners
    if (_wildcardListeners.length > 0) {
      var wildCopy = _wildcardListeners.slice();
      for (var j = 0; j < wildCopy.length; j++) {
        try {
          wildCopy[j](key, deepClone(value), deepClone(oldValue));
        } catch (e) {
          console.error('[AppState] Wildcard listener error:', e);
        }
      }
    }
  }

  /**
   * Schedule a debounced sync to the server.
   */
  function scheduleServerSync() {
    if (_syncTimer) {
      clearTimeout(_syncTimer);
    }
    _syncTimer = setTimeout(function () {
      _syncTimer = null;
      syncWithServerInternal();
    }, _syncDebounceMs);
  }

  /**
   * Internal: attempt to synchronize state with the server via API.
   */
  function syncWithServerInternal() {
    if (_syncInProgress) return;
    if (!_state.userId) return; // Only sync when logged in

    _syncInProgress = true;

    // Collect dirty/persistable data
    var payload = {};
    var keys = Object.keys(_state);
    for (var i = 0; i < keys.length; i++) {
      if (_persistKeys.indexOf(keys[i]) !== -1) {
        payload[keys[i]] = _state[keys[i]];
      }
    }

    // Attempt API call (graceful failure - app works offline too)
    try {
      var apiUrl = (typeof AppConfig !== 'undefined' ? AppConfig.API_BASE : '/api') + '/user/sync';

      var xhr = new XMLHttpRequest();
      xhr.open('POST', apiUrl, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.timeout = 10000; // 10 second timeout

      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
          _syncInProgress = false;
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              var response = JSON.parse(xhr.responseText);
              if (response.data && typeof response.data === 'object') {
                // Merge server-side updates back into local state
                var serverKeys = Object.keys(response.data);
                for (var k = 0; k < serverKeys.length; k++) {
                  var sk = serverKeys[k];
                  if (_persistKeys.indexOf(sk) !== -1) {
                    _state[sk] = response.data[sk];
                  }
                }
                _state.lastSyncTime = new Date().toISOString();
                persistToStorage();
              }
            } catch (parseErr) {
              // Ignore parse errors from server
            }
          }
        }
      };

      xhr.onerror = function () {
        _syncInProgress = false;
      };

      xhr.ontimeout = function () {
        _syncInProgress = false;
      };

      xhr.send(JSON.stringify(payload));

    } catch (e) {
      _syncInProgress = false;
      // Network or other error - continue offline
    }
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {
    /**
     * Get a value from state by key (supports dot notation).
     *
     * @param {string} key - State key path (e.g., "user.name", "xp")
     * @param {*} [defaultValue=undefined] - Returned if key not found
     * @returns {*}
     */
    get: function (key, defaultValue) {
      if (!key || typeof key !== 'string') return defaultValue;
      var value = getNestedValue(_state, key);
      return value !== undefined ? value : defaultValue;
    },

    /**
     * Set a single value in state by key (supports dot notation).
     * Triggers subscriber notification and auto-persistence.
     *
     * @param {string} key - State key path
     * @param {*} value - Value to set
     * @returns {boolean} True if value actually changed
     */
    set: function (key, value) {
      if (!key || typeof key !== 'string') return false;

      var oldValue = getNestedValue(_state, key);

      // Skip if value hasn't changed (deep comparison)
      if (deepEqual(oldValue, value)) return false;

      setNestedValue(_state, key, value);

      logChange(key, value, oldValue);
      notifySubscribers(key, value, oldValue);

      // Auto-persist and sync
      if (shouldPersist(key)) {
        persistToStorage();
        scheduleServerSync();
      }

      return true;
    },

    /**
     * Batch-update multiple state properties at once.
     * Each key-value pair is applied individually so each triggers its own
     * subscribers. However, persistence is done once at the end.
     *
     * @param {Object} updates - Map of key -> value pairs
     * @returns {number} Count of keys that actually changed
     */
    update: function (updates) {
      if (!updates || typeof updates !== 'object') return 0;

      var changedCount = 0;
      var needsPersist = false;
      var keys = Object.keys(updates);

      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var oldValue = getNestedValue(_state, k);

        if (!deepEqual(oldValue, updates[k])) {
          setNestedValue(_state, k, updates[k]);
          logChange(k, updates[k], oldValue);
          notifySubscribers(k, updates[k], oldValue);
          changedCount++;

          if (shouldPersist(k)) {
            needsPersist = true;
          }
        }
      }

      if (needsPersist) {
        persistToStorage();
        scheduleServerSync();
      }

      return changedCount;
    },

    /**
     * Remove a key (or nested key) from state entirely.
     *
     * @param {string} key - Key path to remove
     * @returns {boolean} True if something was removed
     */
    remove: function (key) {
      if (!key || typeof key !== 'string') return false;

      var oldValue = getNestedValue(_state, key);
      var removed = deleteNestedValue(_state, key);

      if (removed) {
        logChange(key, undefined, oldValue);
        notifySubscribers(key, undefined, oldValue);

        if (shouldPersist(key)) {
          persistToStorage();
          scheduleServerSync();
        }
      }

      return removed;
    },

    /**
     * Subscribe to changes on a specific top-level key.
     * Callback receives (fullKey, newValue, oldValue).
     * For example, subscribing to "user" fires for both "user" and "user.name".
     *
     * @param {string} key - Top-level key to watch
     * @param {Function} callback - (key, value, oldValue) => void
     * @returns {Function} Unsubscribe function
     */
    subscribe: function (key, callback) {
      if (!key || typeof key !== 'string') key = '*';
      if (typeof callback !== 'function') {
        throw new Error('[AppState] subscribe() requires a callback function');
      }

      var topLevel = getTopLevelKey(key);

      if (topLevel === '' || key === '*') {
        // Wildcard subscription
        _wildcardListeners.push(callback);
      } else {
        if (!_listeners[topLevel]) {
          _listeners[topLevel] = [];
        }
        _listeners[topLevel].push(callback);
      }

      // Return convenience unsubscribe function
      var self = this;
      return function () {
        self.unsubscribe(key, callback);
      };
    },

    /**
     * Unsubscribe a previously registered listener.
     *
     * @param {string} key - The key that was subscribed to
     * @param {Function} callback - The same function reference
     */
    unsubscribe: function (key, callback) {
      if (!callback || typeof callback !== 'function') return;

      var topLevel = getTopLevelKey(key);

      if (topLevel === '' || key === '*') {
        var wIdx = _wildcardListeners.indexOf(callback);
        if (wIdx !== -1) {
          _wildcardListeners.splice(wIdx, 1);
        }
      } else if (_listeners[topLevel]) {
        var idx = _listeners[topLevel].indexOf(callback);
        if (idx !== -1) {
          _listeners[topLevel].splice(idx, 1);
        }
        // Clean up empty arrays
        if (_listeners[topLevel].length === 0) {
          delete _listeners[topLevel];
        }
      }
    },

    /**
     * Manually trigger notification for a key (use sparingly).
     * @param {string} key
     */
    _notify: function (key) {
      var value = getNestedValue(_state, key);
      notifySubscribers(key, value, undefined);
    },

    /**
     * Initialize state with default values and load from storage.
     * Should be called once during app bootstrap.
     *
     * @param {Object} [defaults={}] - Initial default state values
     */
    init: function (defaults) {
      if (_isInitialized) {
        console.warn('[AppState] Already initialized');
        return this;
      }

      // Apply provided defaults
      if (defaults && typeof defaults === 'object') {
        var keys = Object.keys(defaults);
        for (var i = 0; i < keys.length; i++) {
          _state[keys[i]] = defaults[keys[i]];
        }
      }

      // Load persisted state (does not overwrite existing values)
      loadFromStorageInternal();

      _isInitialized = true;
      return this;
    },

    /**
     * Force reload state from localStorage.
     * Useful after external modifications or tab sync.
     */
    loadFromStorage: function () {
      loadFromStorageInternal();
    },

    /**
     * Force save current persistable state to localStorage.
     */
    saveToStorage: function () {
      persistToStorage();
    },

    /**
     * Trigger a sync with the server immediately (bypasses debounce).
     * Returns a promise-like indication of completion.
     *
     * @returns {boolean} True if sync was initiated
     */
    syncWithServer: function () {
      if (!_state.userId) return false;
      if (_syncTimer) {
        clearTimeout(_syncTimer);
        _syncTimer = null;
      }
      syncWithServerInternal();
      return true;
    },

    /**
     * Reset state back to initial defaults, clearing everything.
     * Optionally preserves certain keys.
     *
     * @param {string[]} [preserveKeys=[]] - Keys to keep during reset
     */
    reset: function (preserveKeys) {
      preserveKeys = preserveKeys || [];

      var preserved = {};
      for (var i = 0; i < preserveKeys.length; i++) {
        if (_state.hasOwnProperty(preserveKeys[i])) {
          preserved[preserveKeys[i]] = _state[preserveKeys[i]];
        }
      }

      _state = {};
      var pKeys = Object.keys(preserved);
      for (var j = 0; j < pKeys.length; j++) {
        _state[pKeys[j]] = preserved[pKeys[j]];
      }

      _changeLog = [];
      persistToStorage();

      // Notify that state was reset
      notifySubscribers('__reset__', null, null);
    },

    /**
     * Export the entire state as a JSON string for backup/migration.
     * Includes metadata like export timestamp and version.
     *
     * @returns {string} JSON string of exported state
     */
    export: function () {
      var exportData = {
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        state: deepClone(_state),
        changeLog: _changeLog.slice()
      };
      return JSON.stringify(exportData, null, 2);
    },

    /**
     * Import state from a previously exported JSON string.
     * Merges imported data into current state (import wins on conflicts).
     *
     * @param {string} jsonString - JSON output from export()
     * @param {boolean} [merge=true] - If false, replace entire state
     * @returns {boolean} True if import succeeded
     */
    import: function (jsonString, merge) {
      if (typeof merge === 'undefined') merge = true;

      try {
        var data = JSON.parse(jsonString);
        if (!data || !data.state || typeof data.state !== 'object') {
          throw new Error('Invalid export format');
        }

        var importedState = data.state;

        if (!merge) {
          _state = deepClone(importedState);
        } else {
          var keys = Object.keys(importedState);
          for (var i = 0; i < keys.length; i++) {
            _state[keys[i]] = importedState[keys[i]];
          }
        }

        persistToStorage();

        // Notify all subscribers about imported changes
        var allKeys = Object.keys(_state);
        for (var j = 0; j < allKeys.length; j++) {
          notifySubscribers(allKeys[j], _state[allKeys[j]], undefined);
        }

        return true;
      } catch (e) {
        console.error('[AppState] Import failed:', e.message);
        return false;
      }
    },

    /**
     * Get a shallow copy of the entire state object.
     * @returns {Object}
     */
    getAll: function () {
      return deepClone(_state);
    },

    /**
     * Get only the keys that are marked for persistence.
     * @returns {Object}
     */
    getPersistableState: function () {
      var result = {};
      for (var i = 0; i < _persistKeys.length; i++) {
        if (_state.hasOwnProperty(_persistKeys[i])) {
          result[_persistKeys[i]] = _state[_persistKeys[i]];
        }
      }
      return result;
    },

    /**
     * Check whether a key exists in state.
     * @param {string} key
     * @returns {boolean}
     */
    has: function (key) {
      return getNestedValue(_state, key) !== undefined;
    },

    /**
     * Get the recent change log for debugging.
     * @param {number} [limit=50] - Max entries to return
     * @returns {Array}
     */
    getChangeLog: function (limit) {
      limit = limit || 50;
      return _changeLog.slice(-limit);
    },

    /**
     * Clear the change log.
     */
    clearChangeLog: function () {
      _changeLog = [];
    },

    /**
     * Add a key to the persistence whitelist.
     * @param {string} key
     */
    addPersistKey: function (key) {
      if (typeof key === 'string' && key && _persistKeys.indexOf(key) === -1) {
        _persistKeys.push(key);
      }
    },

    /**
     * Remove a key from the persistence whitelist.
     * @param {string} key
     */
    removePersistKey: function (key) {
      var idx = _persistKeys.indexOf(key);
      if (idx !== -1) {
        _persistKeys.splice(idx, 1);
      }
    },

    /**
     * Get the list of all persistable keys.
     * @returns {string[]}
     */
    getPersistKeys: function () {
      return _persistKeys.slice();
    },

    /**
     * Check if state has been initialized.
     * @returns {boolean}
     */
    isInitialized: function () {
      return _isInitialized;
    },

    /**
     * Get the count of active listeners.
     * @returns {{ specific: number, wildcard: number }}
     */
    getListenerCount: function () {
      var specificCount = 0;
      var keys = Object.keys(_listeners);
      for (var i = 0; i < keys.length; i++) {
        specificCount += _listeners[keys[i]].length;
      }
      return {
        specific: specificCount,
        wildcard: _wildcardListeners.length
      };
    },

    /**
     * Remove all listeners (useful during teardown/testing).
     */
    removeAllListeners: function () {
      _listeners = {};
      _wildcardListeners = [];
    }
  };
})();
