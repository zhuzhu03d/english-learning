/**
 * WebSocketService - Real-time Communication
 *
 * Manages WebSocket connections for real-time features like:
 *   - Live leaderboard updates
 *   - Real-time multiplayer game state
 *   - Instant notifications from server
 *   - Collaborative learning sessions
 *   - Live chat support
 *
 * Features:
 *   - Automatic reconnection with exponential backoff
 *   - Connection state management (connecting, open, closed, reconnecting)
 *   - Message type routing to handlers
 *   - Heartbeat/ping-pong for connection health
 *   - Queue messages while disconnected
 *   - Graceful degradation when WebSocket unavailable
 *
 * Usage:
 *   WebSocketService.connect('wss://api.example.com/ws');
 *   WebSocketService.on('leaderboardUpdate', function(data) { ... });
 *   WebSocketService.send({ type: 'joinRoom', room: 'game1' });
 *
 * @version 1.0.0
 */

var WebSocketService = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var RECONNECT_BASE_DELAY = 1000;    // Initial reconnect delay (ms)
  var RECONNECT_MAX_DELAY = 30000;    // Max reconnect delay (ms)
  var HEARTBEAT_INTERVAL = 30000;     // Ping every 30 seconds
  var HEARTBEAT_TIMEOUT = 10000;      // Wait 10s for pong response
  var MAX_QUEUED_MESSAGES = 100;      // Max messages to queue while disconnected

  /**
   * Connection states.
   */
  var STATES = {
    DISCONNECTED: 'disconnected',
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
    RECONNECTING: 'reconnecting',
    CLOSING: 'closing'
  };

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var _ws = null;                     // WebSocket instance
  var _url = null;                    // Current connection URL
  var _state = STATES.DISCONNECTED;
  var _reconnectAttempts = 0;
  var _reconnectTimer = null;
  var _heartbeatTimer = null;
  var _heartbeatTimeoutTimer = null;
  var _messageHandlers = {};           // type -> [handler, ...]
  var _stateListeners = [];            // State change callbacks
  var _messageQueue = [];              // Messages queued while disconnected
  var _autoReconnect = true;
  var _lastMessageTime = null;

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Get the WebSocket URL, falling back to derived URL from API base.
   */
  function resolveUrl(url) {
    if (url) return url;

    var apiBase = '';
    if (typeof AppConfig !== 'undefined' && AppConfig.API_BASE) {
      apiBase = AppConfig.API_BASE;
    }

    // Convert http:// -> ws:// and https:// -> wss://
    if (apiBase.indexOf('https') === 0) {
      return apiBase.replace('https', 'wss') + '/ws';
    } else if (apiBase.indexOf('http') === 0) {
      return apiBase.replace('http', 'ws') + '/ws';
    }

    return (location.protocol === 'https:' ? 'wss://' : 'ws://') +
           location.host + '/ws';
  }

  /**
   * Update connection state and notify listeners.
   */
  function setState(newState) {
    var oldState = _state;
    _state = newState;

    console.log('[WebSocket] State:', oldState, '->', newState);

    for (var i = 0; i < _stateListeners.length; i++) {
      try {
        _stateListeners[i](newState, oldState);
      } catch (e) {}
    }

    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      switch (newState) {
        case STATES.CONNECTED:
          EventBus.emit(EventBus.EVENTS.WS_CONNECTED, {});
          break;
        case STATES.DISCONNECTED:
          EventBus.emit(EventBus.EVENTS.WS_DISCONNECTED, { wasConnected: oldState === STATES.CONNECTED });
          break;
      }
    }
  }

  /**
   * Start heartbeat ping interval.
   */
  function startHeartbeat() {
    stopHeartbeat();

    _heartbeatTimer = setInterval(function () {
      if (_ws && _ws.readyState === WebSocket.OPEN) {
        sendRaw({ type: '__ping__', timestamp: Date.now() });

        // Set timeout waiting for __pong__ response
        _heartbeatTimeoutTimer = setTimeout(function () {
          console.warn('[WebSocket] Heartbeat timeout - closing connection');
          closeInternal(4001, 'Heartbeat timeout');
        }, HEARTBEAT_TIMEOUT);
      }
    }, HEARTBEAT_INTERVAL);
  }

  /**
   * Stop heartbeat.
   */
  function stopHeartbeat() {
    if (_heartbeatTimer) {
      clearInterval(_heartbeatTimer);
      _heartbeatTimer = null;
    }
    if (_heartbeatTimeoutTimer) {
      clearTimeout(_heartbeatTimeoutTimer);
      _heartbeatTimeoutTimer = null;
    }
  }

  /**
   * Send raw data through the WebSocket.
   */
  function sendRaw(data) {
    if (_ws && _ws.readyState === WebSocket.OPEN) {
      var payload = typeof data === 'string' ? data : JSON.stringify(data);
      _ws.send(payload);
      return true;
    }
    return false;
  }

  /**
   * Handle incoming message.
   */
  function handleMessage(event) {
    _lastMessageTime = Date.now();

    var data;
    try {
      data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
    } catch (e) {
      console.warn('[WebSocket] Failed to parse message:', e.message);
      return;
    }

    // Handle system messages
    if (data.type === '__pong__') {
      if (_heartbeatTimeoutTimer) {
        clearTimeout(_heartbeatTimeoutTimer);
        _heartbeatTimeoutTimer = null;
      }
      return;
    }

    // Route to handlers by message type
    var handlers = _messageHandlers[data.type] || [];
    for (var i = 0; i < handlers.length; i++) {
      try {
        handlers[i](data);
      } catch (e) {
        console.error('[WebSocket] Handler error for "' + data.type + '":', e.message);
      }
    }

    // Also route to wildcard handler
    var wildHandlers = _messageHandlers['*'] || [];
    for (var j = 0; j < wildHandlers.length; j++) {
      try {
        wildHandlers[j](data);
      } catch (e) {}
    }
  }

  /**
   * Schedule reconnection attempt.
   */
  function scheduleReconnect() {
    if (!_autoReconnect) {
      setState(STATES.DISCONNECTED);
      return;
    }

    setState(STATES.RECONNECTING);

    var delay = Math.min(
      RECONNECT_BASE_DELAY * Math.pow(2, _reconnectAttempts),
      RECONNECT_MAX_DELAY
    );

    // Add jitter (+/- 20%)
    delay = delay * (0.8 + Math.random() * 0.4);

    console.log('[WebSocket] Reconnecting in', Math.round(delay), 'ms (attempt #' + (_reconnectAttempts + 1) + ')');

    _reconnectTimer = setTimeout(function () {
      _reconnectAttempts++;
      doConnect();
    }, delay);
  }

  /**
   * Perform actual WebSocket connection.
   */
  function doConnect() {
    if (!('WebSocket' in window)) {
      console.warn('[WebSocket] Not supported in this browser');
      setState(STATES.DISCONNECTED);
      return;
    }

    setState(STATES.CONNECTING);

    try {
      _ws = new WebSocket(_url);

      _ws.onopen = function () {
        console.log('[WebSocket] Connected to', _url);
        _reconnectAttempts = 0;
        setState(STATES.CONNECTED);
        startHeartbeat();

        // Flush queued messages
        flushQueue();

        // Emit connected event
        var connHandlers = _messageHandlers['__connected__'] || [];
        for (var i = 0; i < connHandlers.length; i++) {
          try { connHandlers[i]({ url: _url }); } catch (e) {}
        }
      };

      _ws.onmessage = handleMessage.bind(this);

      _ws.onerror = function (event) {
        console.warn('[WebSocket] Error:', event);
        var errHandlers = _messageHandlers['__error__'] || [];
        for (var j = 0; j < errHandlers.length; j++) {
          try { errHandlers[j](event); } catch (e) {}
        }
      };

      _ws.onclose = function (event) {
        console.log('[WebSocket] Closed:', event.code, event.reason || '(no reason)');
        stopHeartbeat();

        var wasConnected = _state === STATES.CONNECTED || _state === STATES.CONNECTING;

        // Notify close handlers
        var closeHandlers = _messageHandlers['__closed__'] || [];
        for (var k = 0; k < closeHandlers.length; k++) {
          try { closeHandlers[k]({ code: event.code, reason: event.reason }); } catch (e) {}
        }

        scheduleReconnect();
      };

    } catch (e) {
      console.error('[WebSocket] Connection failed:', e.message);
      scheduleReconnect();
    }
  }

  /**
   * Close the internal connection without triggering reconnect logic.
   */
  function closeInternal(code, reason) {
    stopHeartbeat();

    if (_reconnectTimer) {
      clearTimeout(_reconnectTimer);
      _reconnectTimer = null;
    }

    if (_ws) {
      try {
        _ws.close(code || 1000, reason || '');
      } catch (e) {}
      _ws = null;
    }

    setState(STATES.DISCONNECTED);
  }

  /**
   * Send all queued messages that were buffered while disconnected.
   */
  function flushQueue() {
    if (_messageQueue.length === 0) return;

    var queue = _messageQueue.slice();
    _messageQueue = [];

    for (var i = 0; i < queue.length; i++) {
      sendRaw(queue[i]);
    }

    console.log('[WebSocket] Flushed', queue.length, 'queued messages');
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    /**
     * Connect to a WebSocket server.
     *
     * @param {string} [url] - WS URL (auto-derived if omitted)
     * @returns {Promise} Resolves when connected, rejects on failure
     */
    connect: function (url) {
      var self = this;

      return new Promise(function (resolve, reject) {
        // If already connected, resolve immediately
        if (_state === STATES.CONNECTED) {
          resolve({ url: _url });
          return;
        }

        _url = resolveUrl(url);
        _autoReconnect = true;
        _reconnectAttempts = 0;

        // Register one-time handler for successful connection
        var onConnected = function () {
          self.off('__connected__', onConnected);
          resolve({ url: _url });
        };
        this.on('__connected__', onConnected);

        // Set up error/timeout rejection
        var timeoutId = setTimeout(function () {
          self.off('__connected__', onConnected);
          reject(new Error('Connection timeout'));
        }, 15000);

        doConnect.call(self);
      }.bind(this));
    },

    /**
     * Disconnect from the server.
     * @param {number} [code=1000]
     * @param {string} [reason]
     */
    disconnect: function (code, reason) {
      _autoReconnect = false; // Prevent auto-reconnect
      closeInternal(code, reason);
    },

    /**
     * Send a message to the server.
     * If not connected, queues the message for later delivery.
     *
     * @param {Object|string} data - Message payload
     * @returns {boolean} True if sent immediately, false if queued
     */
    send: function (data) {
      var payload = typeof data === 'string' ? data : JSON.stringify(data);

      if (_state === STATES.CONNECTED && sendRaw(data)) {
        return true;
      }

      // Queue for later delivery
      if (_messageQueue.length < MAX_QUEUED_MESSAGES) {
        _messageQueue.push(data);
        return false;
      }

      console.warn('[WebSocket] Message queue full, dropping message');
      return false;
    },

    /**
     * Register a handler for a specific message type.
     * Use '*' as type to receive all messages.
     * Use special types: '__connected__', '__error__', '__closed__'
     *
     * @param {string} type - Message type to handle
     * @param {Function} handler - Callback receiving parsed message data
     * @returns {Function} Unsubscribe function
     */
    on: function (type, handler) {
      if (typeof handler !== 'function') {
        throw new Error('[WebSocketService] Handler must be a function');
      }
      if (!_messageHandlers[type]) {
        _messageHandlers[type] = [];
      }
      _messageHandlers[type].push(handler);

      var self = this;
      return function () {
        self.off(type, handler);
      };
    },

    /**
     * Remove a message handler.
     * @param {string} type
     * @param {Function} handler
     */
    off: function (type, handler) {
      if (_messageHandlers[type]) {
        var idx = _messageHandlers[type].indexOf(handler);
        if (idx !== -1) {
          _messageHandlers[type].splice(idx, 1);
        }
      }
    },

    /**
     * Register a callback for connection state changes.
     * @param {Function} callback - Called with (newState, oldState)
     * @returns {Function} Unsubscribe function
     */
    onStateChange: function (callback) {
      if (typeof callback !== 'function') throw new Error('Callback required');
      _stateListeners.push(callback);

      var self = this;
      return function () {
        var idx = _stateListeners.indexOf(callback);
        if (idx !== -1) _stateListeners.splice(idx, 1);
      };
    },

    // =======================================================================
    // Status & Info
    // =======================================================================

    /**
     * Get current connection state.
     * @returns {string}
     */
    getState: function () {
      return _state;
    },

    /**
     * Check if currently connected.
     * @returns {boolean}
     */
    isConnected: function () {
      return _state === STATES.CONNECTED;
    },

    /**
     * Check if WebSocket is supported in this browser.
     * @returns {boolean}
     */
    isSupported: function () {
      return typeof WebSocket !== 'undefined';
    },

    /**
     * Get the current connection URL.
     * @returns {string|null}
     */
    getUrl: function () {
      return _url;
    },

    /**
     * Get number of queued (unsent) messages.
     * @returns {number}
     */
    getQueuedCount: function () {
      return _messageQueue.length;
    },

    /**
     * Get time since last received message.
     * @returns {number|null} Milliseconds since last message
     */
    getTimeSinceLastMessage: function () {
      if (!_lastMessageTime) return null;
      return Date.now() - _lastMessageTime;
    },

    /**
     * Get number of registered handlers per type.
     * @returns {Object}
     */
    getHandlerCount: function () {
      var counts = {};
      var types = Object.keys(_messageHandlers);
      for (var i = 0; i < types.length; i++) {
        // Skip internal handlers
        if (types[i].indexOf('__') !== 0) {
          counts[types[i]] = _messageHandlers[types[i]].length;
        }
      }
      return counts;
    },

    /**
     * Enable or disable auto-reconnection.
     * @param {boolean} enabled
     */
    setAutoReconnect: function (enabled) {
      _autoReconnect = !!enabled;
    },

    /**
     * Clear all message handlers.
     */
    clearHandlers: function () {
      _messageHandlers = {};
    },

    destroy: function () {
      this.disconnect(1000, 'Service destroyed');
      _messageQueue = [];
      _messageHandlers = {};
      _stateListeners = [];
    }
  };
})();
