/**
 * SyncService - Data Synchronization Service
 *
 * Manages online/offline data synchronization between the client
 * and the server. Handles conflict resolution, queue management,
 * and automatic retry of failed sync operations.
 *
 * Features:
 *   - Online/offline detection with auto-sync on reconnection
 *   - Operation queue for offline actions
 *   - Conflict resolution strategies (server-wins, client-wins, merge)
 *   - Sync progress tracking and status reporting
 *   - Background sync with Service Worker support
 *   - Data versioning for optimistic updates
 *
 * Usage:
 *   SyncService.init();
 *   SyncService.queueOperation('updateWord', { id: 1, word: 'hello' });
 *   SyncService.syncNow();
 *
 * @version 1.0.0
 */

var SyncService = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var QUEUE_STORAGE_KEY = 'sync_queue';
  var STATUS_STORAGE_KEY = 'sync_status';
  var CONFLICTS_KEY = 'sync_conflicts';

  var SYNC_INTERVAL = 30000;        // Auto-sync every 30 seconds when online
  var MAX_QUEUE_SIZE = 200;         // Max pending operations in queue
  var MAX_RETRY_COUNT = 5;          // Max retries per operation
  var RETRY_DELAY_BASE = 5000;      // Base retry delay (ms), exponential backoff

  /**
   * Conflict resolution strategies.
   */
  var STRATEGIES = {
    SERVER_WINS: 'server_wins',     // Always accept server data
    CLIENT_WINS: 'client_wins',     // Always keep local data
    MERGE: 'merge',                 // Attempt to merge changes
    LATEST_WINS: 'latest_wins'      // Use whichever was modified last
  };

  var DEFAULT_STRATEGY = STRATEGIES.LATEST_WINS;

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var _queue = [];                  // Pending operations to sync
  var _conflicts = [];              // Unresolved conflicts
  var _isOnline = navigator.onLine || true;
  var _isSyncing = false;
  var _lastSyncTime = null;
  var _syncTimer = null;
  var _listeners = {};
  var _conflictStrategy = DEFAULT_STRATEGY;
  var _stats = {
    totalSynced: 0,
    totalFailed: 0,
    totalConflicts: 0,
    lastSyncDuration: 0
  };

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Save the current queue to persistent storage.
   */
  function saveQueue() {
    try {
      if (typeof Storage !== 'undefined') {
        Storage.set(QUEUE_STORAGE_KEY, _queue);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem('el_' + QUEUE_STORAGE_KEY, JSON.stringify(_queue));
      }
    } catch (e) {
      console.warn('[SyncService] Failed to save queue:', e.message);
    }
  }

  /**
   * Load the queue from storage.
   */
  function loadQueue() {
    try {
      var data = null;

      if (typeof Storage !== 'undefined') {
        data = Storage.get(QUEUE_STORAGE_KEY);
      } else if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem('el_' + QUEUE_STORAGE_KEY);
        if (raw) data = JSON.parse(raw);
      }

      if (Array.isArray(data)) {
        _queue = data.filter(function (op) {
          return op && op.type && op.payload;
        });
      }
    } catch (e) {
      console.warn('[SyncService] Failed to load queue:', e.message);
      _queue = [];
    }
  }

  /**
   * Save conflicts to storage.
   */
  function saveConflicts() {
    try {
      if (typeof Storage !== 'undefined') {
        Storage.set(CONFLICTS_KEY, _conflicts);
      }
    } catch (e) {}
  }

  /**
   * Load conflicts from storage.
   */
  function loadConflicts() {
    try {
      if (typeof Storage !== 'undefined') {
        _conflicts = Storage.get(CONFLICTS_KEY) || [];
      }
    } catch (e) {}
  }

  /**
   * Notify listeners of a sync event.
   */
  function emit(eventType, data) {
    if (_listeners[eventType]) {
      var copy = _listeners[eventType].slice();
      for (var i = 0; i < copy.length; i++) {
        try { copy[i](data); } catch (e) {}
      }
    }

    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      switch (eventType) {
        case 'syncComplete':
          EventBus.emit(EventBus.EVENTS.DATA_SYNCED, data);
          break;
        case 'offline':
          EventBus.emit(EventBus.EVENTS.OFFLINE_MODE, data);
          break;
        case 'online':
          EventBus.emit(EventBus.EVENTS.ONLINE_MODE, data);
          break;
      }
    }
  }

  /**
   * Start the periodic sync timer.
   */
  function startAutoSync() {
    stopAutoSync();

    _syncTimer = setInterval(function () {
      if (_isOnline && !_isSyncing && _queue.length > 0) {
        this.syncNow();
      }
    }.bind(this), SYNC_INTERVAL);
  }

  /**
   * Stop the auto-sync timer.
   */
  function stopAutoSync() {
    if (_syncTimer) {
      clearInterval(_syncTimer);
      _syncTimer = null;
    }
  }

  /**
   * Set up online/offline event listeners.
   */
  function setupNetworkListeners() {
    window.addEventListener('online', function () {
      _isOnline = true;
      console.log('[SyncService] Back online');
      emit('online', {});

      // Trigger immediate sync when coming back online
      if (_queue.length > 0) {
        setTimeout(function () {
          this.syncNow();
        }.bind(this), 1000);
      }
    }.bind(this));

    window.addEventListener('offline', function () {
      _isOnline = false;
      console.log('[SyncService] Went offline');
      emit('offline', {});
    }.bind(this));
  }

  /**
   * Resolve a conflict using the configured strategy.
   *
   * @param {Object} conflict - Conflict object with serverData and clientData
   * @returns {Object} Resolved data
   */
  function resolveConflict(conflict) {
    switch (_conflictStrategy) {
      case STRATEGIES.SERVER_WINS:
        return conflict.serverData;

      case STRATEGIES.CLIENT_WINS:
        return conflict.clientData;

      case STRATEGIES.MERGE:
        // Simple merge: combine properties, client wins on overlap
        var merged = {};
        var sKeys = Object.keys(conflict.serverData || {});
        for (var i = 0; i < sKeys.length; i++) {
          merged[sKeys[i]] = conflict.serverData[sKeys[i]];
        }
        var cKeys = Object.keys(conflict.clientData || {});
        for (var j = 0; j < cKeys.length; j++) {
          merged[cKeys[j]] = conflict.clientData[cKeys[j]];
        }
        return merged;

      case STRATEGIES.LATEST_WINS:
      default:
        var serverTime = new Date(conflict.serverModifiedAt || 0).getTime();
        var clientTime = new Date(conflict.clientModifiedAt || 0).getTime();
        return clientTime >= serverTime ? conflict.clientData : conflict.serverData;
    }
  }

  /**
   * Get API base URL.
   */
  function getApiBase() {
    return (typeof AppConfig !== 'undefined' && AppConfig.API_BASE) || '/api';
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    /**
     * Initialize the sync service.
     * Loads saved queue, sets up network listeners, starts auto-sync.
     *
     * @returns {Object} This instance for chaining
     */
    init: function () {
      loadQueue();
      loadConflicts();
      setupNetworkListeners.call(this);

      // Check initial online state
      _isOnline = navigator.onLine !== undefined ? navigator.onLine : true;

      startAutoSync.call(this);

      return this;
    },

    /**
     * Queue an operation for later synchronization.
     * Operations are processed in FIFO order during sync.
     *
     * @param {string} type - Operation type (e.g., 'updateWord', 'addProgress')
     * @param {Object} payload - Data to be sent to server
     * @param {Object} [options={}]
     * @param {string} [options.endpoint] - Specific API endpoint
     * @param {string} [options.method='POST'] - HTTP method
     * @param {number} [options.priority=0] - Higher priority = synced first
     * @returns {string} Operation ID
     */
    queueOperation: function (type, payload, options) {
      options = options || {};

      var operation = {
        id: 'op_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        type: type,
        payload: payload,
        endpoint: options.endpoint || '/sync',
        method: options.method || 'POST',
        priority: options.priority || 0,
        createdAt: Date.now(),
        retryCount: 0,
        status: 'pending'
      };

      // Enforce max queue size
      if (_queue.length >= MAX_QUEUE_SIZE) {
        // Remove oldest low-priority items
        _queue.sort(function (a, b) { return a.priority - b.priority; });
        _queue.shift();
      }

      _queue.push(operation);
      saveQueue();

      emit('operationQueued', { operation: operation, queueSize: _queue.length });

      // If online, trigger a quick sync
      if (_isOnline && !_isSyncing) {
        setTimeout(function () {
          this.syncNow();
        }.bind(this), 500);
      }

      return operation.id;
    },

    /**
     * Remove an operation from the queue by its ID.
     * @param {string} operationId
     * @returns {boolean}
     */
    cancelOperation: function (operationId) {
      var index = -1;
      for (var i = 0; i < _queue.length; i++) {
        if (_queue[i].id === operationId) {
          index = i;
          break;
        }
      }

      if (index !== -1) {
        var removed = _queue.splice(index, 1)[0];
        saveQueue();
        emit('operationCancelled', { operation: removed });
        return true;
      }

      return false;
    },

    /**
     * Synchronize all queued operations with the server now.
     *
     * @returns {Promise<Object>} Sync result with counts
     */
    syncNow: function () {
      var self = this;

      if (_isSyncing) {
        return Promise.resolve({ status: 'already_syncing', message: 'Sync already in progress' });
      }

      if (_queue.length === 0) {
        return Promise.resolve({ status: 'no_pending', message: 'No operations to sync' });
      }

      if (!_isOnline) {
        return Promise.resolve({ status: 'offline', message: 'Device is offline', pendingCount: _queue.length });
      }

      _isSyncing = true;
      var startTime = Date.now();
      var results = { success: 0, failed: 0, conflicts: 0, skipped: 0 };
      var failedOps = [];

      emit('syncStart', { queueSize: _queue.length });

      // Process operations sequentially
      var processNext = function (index) {
        if (index >= _queue.length) {
          // All done
          _queue = failedOps;
          saveQueue();

          _isSyncing = false;
          _lastSyncTime = Date.now();
          _stats.lastSyncDuration = Date.now() - startTime;
          _stats.totalSynced += results.success;
          _stats.totalFailed += results.failed;
          _stats.totalConflicts += results.conflicts;

          var summary = {
            status: 'complete',
            success: results.success,
            failed: results.failed,
            conflicts: results.conflicts,
            skipped: results.skipped,
            duration: _stats.lastSyncDuration,
            remaining: _queue.length
          };

          emit('syncComplete', summary);

          if (typeof AppState !== 'undefined') {
            AppState.set('lastSyncTime', new Date().toISOString());
          }

          return Promise.resolve(summary);
        }

        var operation = _queue[index];

        // Skip non-pending operations
        if (operation.status !== 'pending') {
          results.skipped++;
          return processNext(index + 1);
        }

        var apiBase = getApiBase();

        return fetch(apiBase + operation.endpoint, {
          method: operation.method,
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            type: operation.type,
            payload: operation.payload,
            clientId: operation.id,
            createdAt: operation.createdAt
          })
        }).then(function (response) {
          if (!response.ok) {
            throw { status: response.status, isHttpError: true };
          }
          return response.json();
        }).then(function (result) {
          operation.status = 'synced';
          operation.syncedAt = Date.now();
          results.success++;

          emit('operationSynced', { operation: operation, result: result });

          return processNext(index + 1);

        }).catch(function (error) {
          operation.retryCount++;

          if (error.status === 409) {
            // Conflict detected
            results.conflicts++;
            _stats.totalConflicts++;

            var conflict = {
              operationId: operation.id,
              type: operation.type,
              clientData: operation.payload,
              serverData: error.data || {},
              clientModifiedAt: operation.createdAt,
              serverModifiedAt: Date.now(),
              resolved: false
            };

            _conflicts.push(conflict);
            saveConflicts();

            emit('conflictDetected', { conflict: conflict });

            // Auto-resolve based on strategy
            var resolved = resolveConflict(conflict);
            operation.payload = resolved;
            operation.status = 'resolved';

            return processNext(index + 1);
          }

          // Retry or fail
          if (operation.retryCount < MAX_RETRY_COUNT) {
            failedOps.push(operation);

            // Exponential backoff delay for next retry attempt
            operation.nextRetry = Date.now() +
              RETRY_DELAY_BASE * Math.pow(2, operation.retryCount - 1);
          } else {
            operation.status = 'failed';
            operation.error = error.message || 'Max retries exceeded';
            results.failed++;
            _stats.totalFailed++;

            emit('operationFailed', { operation: operation, error: error });
          }

          return processNext(index + 1);
        });
      };

      return processNext(0);
    },

    /**
     * Force full sync including pulling latest server data.
     * Useful after being offline for extended periods.
     *
     * @returns {Promise}
     */
    fullSync: function () {
      var self = this;

      // First push all local changes, then pull server updates
      return this.syncNow().then(function (pushResult) {
        var apiBase = getApiBase();

        return fetch(apiBase + '/sync/pull', {
          method: 'GET',
          headers: { 'Accept': 'application/json' }
        }).then(function (response) {
          if (!response.ok) throw { status: response.status };
          return response.json();
        }).then(function (result) {
          var data = result.data || result;

          // Apply server updates to local state
          if (data.updates && typeof AppState !== 'undefined') {
            var keys = Object.keys(data.updates);
            for (var i = 0; i < keys.length; i++) {
              AppState.set(keys[i], data.updates[keys[i]]);
            }
          }

          pushResult.pulledUpdates = data.updateCount || 0;
          emit('fullSyncComplete', pushResult);

          return pushResult;
        }).catch(function (err) {
          pushResult.pullError = err.message;
          return pushResult;
        });
      });
    },

    // =======================================================================
    // Status & Info
    // =======================================================================

    /**
     * Check if currently online.
     * @returns {boolean}
     */
    isOnline: function () {
      return _isOnline;
    },

    /**
     * Check if a sync is currently in progress.
     * @returns {boolean}
     */
    isSyncing: function () {
      return _isSyncing;
    },

    /**
     * Get the number of pending operations in the queue.
     * @returns {number}
     */
    getPendingCount: function () {
      return _queue.filter(function (op) { return op.status === 'pending'; }).length;
    },

    /**
     * Get all pending operations.
     * @returns {Array}
     */
    getQueue: function () {
      return _queue.slice();
    },

    /**
     * Get unresolved conflicts.
     * @returns {Array}
     */
    getConflicts: function () {
      return _conflicts.slice();
    },

    /**
     * Manually resolve a specific conflict.
     * @param {string} conflictId
     * @param {'server'|'client'} winner - Which side's data to keep
     * @returns {boolean}
     */
    resolveConflict: function (conflictId, winner) {
      for (var i = 0; i < _conflicts.length; i++) {
        if (_conflicts[i].operationId === conflictId) {
          _conflicts[i].resolved = true;
          _conflicts[i].resolution = winner;
          saveConflicts();

          emit('conflictResolved', { conflict: _conflicts[i] });
          return true;
        }
      }
      return false;
    },

    /**
     * Clear all resolved conflicts from the list.
     */
    clearResolvedConflicts: function () {
      _conflicts = _conflicts.filter(function (c) { return !c.resolved; });
      saveConflicts();
    },

    /**
     * Get the last successful sync time.
     * @returns {Date|null}
     */
    getLastSyncTime: function () {
      return _lastSyncTime ? new Date(_lastSyncTime) : null;
    },

    /**
     * Get sync statistics.
     * @returns {Object}
     */
    getStats: function () {
      return Object.assign({}, _stats, {
        queueSize: _queue.length,
        pendingCount: this.getPendingCount(),
        conflictCount: _conflicts.filter(function (c) { return !c.resolved; }).length,
        isOnline: _isOnline,
        isSyncing: _isSyncing
      });
    },

    /**
     * Set the conflict resolution strategy.
     * @param {string} strategy - One of STRATEGIES values
     */
    setConflictStrategy: function (strategy) {
      if (Object.values(STRATEGIES).indexOf(strategy) !== -1) {
        _conflictStrategy = strategy;
      }
    },

    /**
     * Get the current conflict resolution strategy.
     * @returns {string}
     */
    getConflictStrategy: function () {
      return _conflictStrategy;
    },

    // =======================================================================
    // Event Listeners
    // =======================================================================

    /**
     * Subscribe to sync events.
     * Types: syncStart, syncComplete, operationQueued, operationSynced,
     *        operationFailed, operationCancelled, conflictDetected,
     *        conflictResolved, fullSyncComplete, online, offline
     *
     * @param {string} eventType
     * @param {Function} callback
     * @returns {Function} Unsubscribe function
     */
    on: function (eventType, callback) {
      if (typeof callback !== 'function') {
        throw new Error('[SyncService] on() requires a callback');
      }
      if (!_listeners[eventType]) _listeners[eventType] = [];
      _listeners[eventType].push(callback);

      var self = this;
      return function () { self.off(eventType, callback); };
    },

    /**
     * Remove an event listener.
     * @param {string} eventType
     * @param {Function} callback
     */
    off: function (eventType, callback) {
      if (_listeners[eventType]) {
        var idx = _listeners[eventType].indexOf(callback);
        if (idx !== -1) _listeners[eventType].splice(idx, 1);
      }
    },

    /**
     * Destroy the sync service.
     */
    destroy: function () {
      stopAutoSync();
      saveQueue();
      _listeners = {};
      _isSyncing = false;
    }
  };
})();
