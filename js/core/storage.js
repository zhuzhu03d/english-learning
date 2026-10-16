/**
 * Storage - LocalStorage Wrapper with Expiry, Namespaces, and Quota Management
 *
 * A robust wrapper around the browser's localStorage API that adds:
 *   - TTL (time-to-live) / automatic expiry of entries
 *   - Namespace isolation to prevent key collisions
 *   - JSON serialization/deserialization for complex values
 *   - Storage quota monitoring and management
 *   - Graceful degradation when storage is unavailable or full
 *   - Size tracking for individual entries
 *   - Batch operations for efficiency
 *
 * All methods handle errors gracefully and never throw.
 *
 * Usage:
 *   Storage.set('user', { name: 'Alice' }, 3600000); // expires in 1 hour
 *   var user = Storage.get('user');
 *   var appStore = Storage.namespaced('myApp');
 *   appStore.set('token', 'abc123');
 *
 * @version 1.0.0
 */

var Storage = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var PREFIX = 'el_';              // Global key prefix for this application
  var EXPIRY_SUFFIX = '__exp';     // Suffix for expiry timestamp keys
  var SIZE_SUFFIX = '__size';      // Suffix for size tracking keys
  var DEFAULT_TTL = null;          // No expiry by default (null = permanent)
  var QUOTA_WARNING_THRESHOLD = 0.9; // Warn at 90% usage
  var MAX_RETRY_ATTEMPTS = 3;       // Retry on quota errors

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Check if localStorage is available in this browser/context.
   * Handles private browsing, disabled storage, security restrictions, etc.
   *
   * @returns {boolean}
   */
  function isAvailable() {
    try {
      if (typeof localStorage === 'undefined' || localStorage === null) {
        return false;
      }
      var testKey = '__storage_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Build the full storage key with prefix applied.
   * @param {string} key
   * @param {string} [namespace='']
   * @returns {string}
   */
  function buildKey(key, namespace) {
    var ns = namespace || '';
    return PREFIX + (ns ? ns + ':' : '') + key;
  }

  /**
   * Calculate the byte size of a string using Blob for accuracy,
   * falling back to a simple character count approximation.
   *
   * @param {string} str
   * @returns {number} Size in bytes
   */
  function getStringByteSize(str) {
    if (!str) return 0;
    try {
      if (typeof Blob !== 'undefined') {
        return new Blob([str]).size;
      }
    } catch (e) {
      // Fall through
    }

    // Fallback: approximate (UTF-8)
    var len = str.length;
    var bytes = 0;
    for (var i = 0; i < len; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes += 1;
      } else if (code < 0x800) {
        bytes += 2;
      } else if (code < 0xD800 || code >= 0xE000) {
        bytes += 3;
      } else {
        // Surrogate pair
        i++;
        bytes += 4;
      }
    }
    return bytes;
  }

  /**
   * Safely parse a JSON string, returning a default on failure.
   * @param {string} raw
   * @param {*} defaultValue
   * @returns {*}
   */
  function safeParse(raw, defaultValue) {
    if (raw === undefined || raw === null) return defaultValue;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return defaultValue;
    }
  }

  /**
   * Check whether a stored entry has expired based on its TTL metadata.
   * @param {string} fullKey - The main data key
   * @returns {boolean} True if expired or missing expiry info (treat as not expired)
   */
  function isExpired(fullKey) {
    try {
      var expiryRaw = localStorage.getItem(fullKey + EXPIRY_SUFFIX);
      if (!expiryRaw) return false; // No expiry set = permanent

      var expiryTime = parseInt(expiryRaw, 10);
      if (isNaN(expiryTime)) return false;

      return Date.now() > expiryTime;
    } catch (e) {
      return false;
    }
  }

  /**
   * Remove an entry and its associated metadata (expiry, size).
   * @param {string} fullKey
   */
  function removeEntryAndMeta(fullKey) {
    try {
      localStorage.removeItem(fullKey);
      localStorage.removeItem(fullKey + EXPIRY_SUFFIX);
      localStorage.removeItem(fullKey + SIZE_SUFFIX);
    } catch (e) {
      // Silently ignore removal errors
    }
  }

  /**
   * Attempt to free up space by removing expired entries first,
   * then oldest entries if still needed.
   *
   * @param {number} neededBytes - How many bytes we need to free
   * @returns {boolean} True if space was freed successfully
   */
  function freeSpace(neededBytes) {
    try {
      // Step 1: Remove all expired entries
      var keysToRemove = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0 && k.indexOf(EXPIRY_SUFFIX) === -1 && k.indexOf(SIZE_SUFFIX) === -1) {
          if (isExpired(k)) {
            keysToRemove.push(k);
          }
        }
      }

      for (var j = 0; j < keysToRemove.length; j++) {
        removeEntryAndMeta(keysToRemove[j]);
      }

      // Check if that was enough
      var testStr = '';
      try {
        testStr = new Array(Math.min(neededBytes, 1024) + 1).join('x');
        localStorage.setItem('__quota_test__', testStr);
        localStorage.removeItem('__quota_test__');
        return true;
      } catch (quotaErr) {
        // Still not enough space
      }

      // Step 2: Remove entries with smallest size (oldest first heuristic)
      var allEntries = [];
      for (var m = 0; m < localStorage.length; m++) {
        var mk = localStorage.key(m);
        if (mk && mk.indexOf(PREFIX) === 0 && mk.indexOf(EXPIRY_SUFFIX) === -1 && mk.indexOf(SIZE_SUFFIX) === -1) {
          var sizeRaw = localStorage.getItem(mk + SIZE_SUFFIX);
          allEntries.push({
            key: mk,
            size: sizeRaw ? parseInt(sizeRaw, 10) : 0
          });
        }
      }

      // Sort by size ascending (remove small items first)
      allEntries.sort(function (a, b) { return a.size - b.size; });

      var freedBytes = 0;
      for (var n = 0; n < allEntries.length; n++) {
        removeEntryAndMeta(allEntries[n].key);
        freedBytes += allEntries[n].size;

        // Try again after each removal
        try {
          localStorage.setItem('__quota_test__', testStr);
          localStorage.removeItem('__quota_test__');
          return true;
        } catch (retryErr) {
          continue;
        }
      }

      return false;
    } catch (e) {
      console.warn('[Storage] Error during space cleanup:', e.message);
      return false;
    }
  }

  /**
   * Attempt an operation with automatic retry on quota exceeded errors.
   * @param {Function} operation - Function that may throw QuotaExceededError
   * @param {number} [attempts=MAX_RETRY_ATTEMPTS]
   * @returns {*} Result of operation, or undefined on final failure
   */
  function attemptWithRetry(operation, attempts) {
    attempts = attempts || MAX_RETRY_ATTEMPTS;

    for (var i = 0; i < attempts; i++) {
      try {
        return operation();
      } catch (e) {
        if (e.name === 'QuotaExceededError' || e.code === 22) {
          // Estimate needed size and try to free space
          var estimatedSize = 1024; // rough estimate
          freeSpace(estimatedSize);

          if (i < attempts - 1) {
            continue; // Retry
          }
        }
        console.warn('[Storage] Operation failed:', e.message);
        return undefined;
      }
    }
    return undefined;
  }

  // ---------------------------------------------------------------------------
  // Public API - Core Methods
  // ---------------------------------------------------------------------------

  return {

    /**
     * Retrieve a value from localStorage.
     * Automatically checks TTL/expiry and returns undefined for expired items.
     *
     * @param {string} key - Storage key (without prefix)
     * @param {*} [defaultValue=undefined] - Returned if key not found or expired
     * @returns {*} The stored value, or defaultValue
     */
    get: function (key, defaultValue) {
      if (!isAvailable()) return defaultValue;

      try {
        var fullKey = buildKey(key);

        // Check expiry
        if (isExpired(fullKey)) {
          removeEntryAndMeta(fullKey);
          return defaultValue;
        }

        var raw = localStorage.getItem(fullKey);
        if (raw === null) return defaultValue;

        return safeParse(raw, defaultValue);
      } catch (e) {
        console.warn('[Storage] Get error for "' + key + '":', e.message);
        return defaultValue;
      }
    },

    /**
     * Store a value in localStorage with optional TTL.
     * Values are automatically JSON-serialized.
     *
     * @param {string} key - Storage key (without prefix)
     * @param {*} value - Value to store (must be JSON-serializable)
     * @param {number|null} [ttl=null] - Time-to-live in milliseconds. Null = no expiry.
     * @returns {boolean} True if storage succeeded
     */
    set: function (key, value, ttl) {
      if (!isAvailable()) {
        console.warn('[Storage] localStorage is not available');
        return false;
      }

      if (typeof key !== 'string' || !key) {
        console.warn('[Storage] Key must be a non-empty string');
        return false;
      }

      var fullKey = buildKey(key);
      var serialized;

      try {
        serialized = JSON.stringify(value);
      } catch (e) {
        console.warn('[Storage] Cannot serialize value for "' + key + '"');
        return false;
      }

      var result = attemptWithRetry(function () {
        localStorage.setItem(fullKey, serialized);

        // Store size metadata
        var byteSize = getStringByteSize(serialized);
        localStorage.setItem(fullKey + SIZE_SUFFIX, String(byteSize));

        // Store expiry metadata if TTL provided
        if (ttl && typeof ttl === 'number' && ttl > 0) {
          var expiryTime = Date.now() + ttl;
          localStorage.setItem(fullKey + EXPIRY_SUFFIX, String(expiryTime));
        } else {
          // Clear any existing expiry
          localStorage.removeItem(fullKey + EXPIRY_SUFFIX);
        }

        return true;
      });

      return result === true;
    },

    /**
     * Remove a specific key from storage along with its metadata.
     *
     * @param {string} key - Storage key (without prefix)
     * @returns {boolean} True if something was removed
     */
    remove: function (key) {
      if (!isAvailable()) return false;

      try {
        var fullKey = buildKey(key);
        var existed = localStorage.getItem(fullKey) !== null;
        removeEntryAndMeta(fullKey);
        return existed;
      } catch (e) {
        console.warn('[Storage] Remove error for "' + key + '":', e.message);
        return false;
      }
    },

    /**
     * Remove all keys belonging to this application (with the global prefix).
     * Does NOT touch other apps' data.
     *
     * @returns {number} Number of keys removed
     */
    clear: function () {
      if (!isAvailable()) return 0;

      var count = 0;
      var keysToRemove = [];

      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PREFIX) === 0) {
            keysToRemove.push(k);
          }
        }

        for (var j = 0; j < keysToRemove.length; j++) {
          localStorage.removeItem(keysToRemove[j]);
          count++;
        }
      } catch (e) {
        console.warn('[Storage] Clear error:', e.message);
      }

      return count;
    },

    /**
     * Check whether a key exists in storage and has not expired.
     *
     * @param {string} key
     * @returns {boolean}
     */
    has: function (key) {
      if (!isAvailable()) return false;

      try {
        var fullKey = buildKey(key);

        if (isExpired(fullKey)) {
          removeEntryAndMeta(fullKey);
          return false;
        }

        return localStorage.getItem(fullKey) !== null;
      } catch (e) {
        return false;
      }
    },

    /**
     * Get the approximate byte size of a single stored item.
     *
     * @param {string} key
     * @returns {number} Size in bytes, or 0 if not found
     */
    getSize: function (key) {
      if (!isAvailable()) return 0;

      try {
        var fullKey = buildKey(key);
        var sizeRaw = localStorage.getItem(fullKey + SIZE_SUFFIX);

        if (sizeRaw) {
          return parseInt(sizeRaw, 10) || 0;
        }

        // Fallback: calculate from actual content
        var raw = localStorage.getItem(fullKey);
        if (raw) {
          return getStringByteSize(raw);
        }

        return 0;
      } catch (e) {
        return 0;
      }
    },

    /**
     * Get overall localStorage quota usage information.
     * Returns an object with used/total bytes and percentage.
     *
     * Note: Browser APIs don't expose exact total quota reliably across browsers.
     * This uses heuristics to estimate total capacity (typically 5-10 MB).
     *
     * @returns {{ used: number, total: number, percentage: number, appUsed: number }}
     */
    getQuotaUsage: function () {
      var result = {
        used: 0,
        total: 5 * 1024 * 1024, // Default assumption: 5 MB
        percentage: 0,
        appUsed: 0
      };

      if (!isAvailable()) return result;

      try {
        // Calculate total used
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          var v = localStorage.getItem(k);
          if (v) {
            result.used += getStringByteSize(v);
          }

          // Track app-specific usage
          if (k && k.indexOf(PREFIX) === 0) {
            result.appUsed += getStringByteSize(v);
          }
        }

        // Try to detect actual quota via test writes
        var testSizes = [256, 1024, 4096, 16384, 65536, 262144, 1048576];
        var detectedTotal = 0;

        for (var t = 0; t < testSizes.length; t++) {
          try {
            var testData = new Array(testSizes[t] + 1).join('x');
            localStorage.setItem('__quota_detect__', testData);
            localStorage.removeItem('__quota_detect__');
            detectedTotal = testSizes[t];
          } catch (e) {
            break;
          }
        }

        if (detectedTotal > 0) {
          result.total = detectedTotal;
        }

        result.percentage = Math.min(100, (result.used / result.total) * 100);
        result.percentage = Math.round(result.percentage * 100) / 100;

      } catch (e) {
        // Return defaults on error
      }

      return result;
    },

    /**
     * Check if storage is approaching its quota limit.
     * @returns {boolean} True if usage exceeds warning threshold
     */
    isQuotaWarning: function () {
      var usage = this.getQuotaUsage();
      return (usage.percentage / 100) >= QUOTA_WARNING_THRESHOLD;
    },

    // =======================================================================
    // Namespace Support
    // =======================================================================

    /**
     * Create a namespaced storage instance.
     * All operations on the returned object are scoped under the given namespace,
     * preventing key collisions between different modules/features.
     *
     * Example:
     *   var userStore = Storage.namespaced('user');
     *   userStore.set('profile', { name: 'Alice' });
     *   // Stored as "el_user:profile" internally
     *
     * @param {string} namespace - Namespace identifier (e.g., 'user', 'cache')
     * @returns {Object} Storage-like interface scoped to the namespace
     */
    namespaced: function (namespace) {
      if (!namespace || typeof namespace !== 'string') {
        throw new Error('[Storage] Namespace must be a non-empty string');
      }

      var ns = namespace;
      var self = this;

      return {
        /**
         * Get a value within this namespace.
         * @param {string} key
         * @param {*} [defaultValue]
         * @returns {*}
         */
        get: function (key, defaultValue) {
          return self.get(ns + ':' + key, defaultValue);
        },

        /**
         * Set a value within this namespace.
         * @param {string} key
         * @param {*} value
         * @param {number|null} [ttl]
         * @returns {boolean}
         */
        set: function (key, value, ttl) {
          return self.set(ns + ':' + key, value, ttl);
        },

        /**
         * Remove a key within this namespace.
         * @param {string} key
         * @returns {boolean}
         */
        remove: function (key) {
          return self.remove(ns + ':' + key);
        },

        /**
         * Check existence within this namespace.
         * @param {string} key
         * @returns {boolean}
         */
        has: function (key) {
          return self.has(ns + ':' + key);
        },

        /**
         * Get size of an entry within this namespace.
         * @param {string} key
         * @returns {number}
         */
        getSize: function (key) {
          return self.getSize(ns + ':' + key);
        },

        /**
         * Remove ALL keys within this namespace only.
         * @returns {number} Count of removed keys
         */
        clear: function () {
          if (!isAvailable()) return 0;

          var count = 0;
          var prefix = buildKey('', ns);
          var keysToRemove = [];

          try {
            for (var i = 0; i < localStorage.length; i++) {
              var k = localStorage.key(i);
              if (k && k.indexOf(prefix) === 0) {
                keysToRemove.push(k);
              }
            }

            for (var j = 0; j < keysToRemove.length; j++) {
              localStorage.removeItem(keysToRemove[j]);
              count++;
            }
          } catch (e) {
            console.warn('[Storage] Namespace clear error:', e.message);
          }

          return count;
        },

        /**
         * List all keys within this namespace (without the namespace prefix).
         * @returns {string[]}
         */
        keys: function () {
          var result = [];
          if (!isAvailable()) return result;

          var prefix = buildKey('', ns);

          try {
            for (var i = 0; i < localStorage.length; i++) {
              var k = localStorage.key(i);
              if (k && k.indexOf(prefix) === 0) {
                // Strip the full prefix to return just the local key
                var localKey = k.substring(prefix.length);
                result.push(localKey);
              }
            }
          } catch (e) {
            // Return what we have
          }

          return result;
        },

        /**
         * Get the namespace name this instance is bound to.
         * @returns {string}
         */
        getNamespace: function () {
          return ns;
        }
      };
    },

    // =======================================================================
    // Batch Operations
    // =======================================================================

    /**
     * Retrieve multiple values at once.
     * @param {string[]} keys - Array of key names
     * @returns {Object} Map of key -> value (missing keys omitted)
     */
    getMany: function (keys) {
      var result = {};
      if (!Array.isArray(keys)) return result;

      for (var i = 0; i < keys.length; i++) {
        var val = this.get(keys[i]);
        if (val !== undefined) {
          result[keys[i]] = val;
        }
      }

      return result;
    },

    /**
     * Store multiple values at once.
     * @param {Object} items - Map of key -> value pairs
     * @param {number|null} [ttl=null] - Common TTL for all items
     * @returns {number} Count of successfully stored items
     */
    setMany: function (items, ttl) {
      if (!items || typeof items !== 'object') return 0;

      var count = 0;
      var keys = Object.keys(items);

      for (var i = 0; i < keys.length; i++) {
        if (this.set(keys[i], items[keys[i]], ttl)) {
          count++;
        }
      }

      return count;
    },

    /**
     * Remove multiple keys at once.
     * @param {string[]} keys
     * @returns {number} Count of removed keys
     */
    removeMany: function (keys) {
      if (!Array.isArray(keys)) return 0;

      var count = 0;
      for (var i = 0; i < keys.length; i++) {
        if (this.remove(keys[i])) {
          count++;
        }
      }

      return count;
    },

    // =======================================================================
    // Maintenance
    // =======================================================================

    /**
     * Remove all expired entries from storage.
     * Call periodically or on app startup to reclaim space.
     *
     * @returns {number} Number of entries cleaned up
     */
    cleanup: function () {
      if (!isAvailable()) return 0;

      var cleaned = 0;
      var keysToClean = [];

      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PREFIX) === 0 &&
              k.indexOf(EXPIRY_SUFFIX) === -1 &&
              k.indexOf(SIZE_SUFFIX) === -1) {
            if (isExpired(k)) {
              keysToClean.push(k);
            }
          }
        }

        for (var j = 0; j < keysToClean.length; j++) {
          removeEntryAndMeta(keysToClean[j]);
          cleaned++;
        }
      } catch (e) {
        console.warn('[Storage] Cleanup error:', e.message);
      }

      if (cleaned > 0) {
        console.log('[Storage] Cleaned up ' + cleaned + ' expired entries');
      }

      return cleaned;
    },

    /**
     * Get summary statistics about current storage contents.
     * Useful for debugging and admin displays.
     *
     * @returns {Object} Statistics object
     */
    getStats: function () {
      var stats = {
        totalKeys: 0,
        appKeys: 0,
        totalSize: 0,
        appSize: 0,
        namespaces: {},
        expiredCount: 0,
        largestKey: null,
        largestSize: 0
      };

      if (!isAvailable()) return stats;

      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          var v = localStorage.getItem(k);
          var size = v ? getStringByteSize(v) : 0;

          stats.totalKeys++;
          stats.totalSize += size;

          if (k && k.indexOf(PREFIX) === 0) {
            stats.appKeys++;
            stats.appSize += size;

            // Track largest entry
            if (size > stats.largestSize) {
              stats.largestSize = size;
              stats.largestKey = k;
            }

            // Detect namespace
            if (k.indexOf(PREFIX) === 0) {
              var afterPrefix = k.substring(PREFIX.length);
              var colonIdx = afterPrefix.indexOf(':');
              if (colonIdx !== -1) {
                var ns = afterPrefix.substring(0, colonIdx);
                if (!stats.namespaces[ns]) {
                  stats.namespaces[ns] = { keys: 0, size: 0 };
                }
                stats.namespaces[ns].keys++;
                stats.namespaces[ns].size += size;
              }
            }

            // Count expired
            if (k.indexOf(EXPIRY_SUFFIX) === -1 && k.indexOf(SIZE_SUFFIX) === -1) {
              if (isExpired(k)) {
                stats.expiredCount++;
              }
            }
          }
        }
      } catch (e) {
        // Return partial stats
      }

      return stats;
    },

    /**
     * Export all app data as a JSON string for backup.
     * Excludes metadata keys (expiry, size).
     *
     * @returns {string} JSON string
     */
    exportData: function () {
      var data = {};
      if (!isAvailable()) return JSON.stringify(data);

      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PREFIX) === 0 &&
              k.indexOf(EXPIRY_SUFFIX) === -1 &&
              k.indexOf(SIZE_SUFFIX) === -1) {
            var shortKey = k.substring(PREFIX.length);
            var raw = localStorage.getItem(k);
            if (raw) {
              data[shortKey] = safeParse(raw, raw);
            }
          }
        }
      } catch (e) {
        // Return what we have
      }

      return JSON.stringify(data, null, 2);
    },

    /**
     * Import data from a previously exported JSON string.
     * Merges with existing data (import overwrites on conflict).
     *
     * @param {string} jsonString
     * @returns {number} Number of keys imported
     */
    importData: function (jsonString) {
      if (!isAvailable()) return 0;

      try {
        var data = JSON.parse(jsonString);
        if (!data || typeof data !== 'object') return 0;

        var keys = Object.keys(data);
        var imported = 0;

        for (var i = 0; i < keys.length; i++) {
          if (this.set(keys[i], data[keys[i]])) {
            imported++;
          }
        }

        return imported;
      } catch (e) {
        console.error('[Storage] Import failed:', e.message);
        return 0;
      }
    }
  };
})();
