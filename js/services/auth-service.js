/**
 * AuthService - Authentication Service
 *
 * Handles user authentication including login, registration,
 * token management, session persistence, and password operations.
 * Integrates with the backend API and manages auth state in
 * both memory and persistent storage.
 *
 * Features:
 *   - Login / Register / Logout
 *   - JWT token management with auto-refresh
 *   - Session timeout detection
 *   - Remember-me functionality
 *   - Password change / reset flows
 *   - Auth state observation via EventBus/AppState
 *
 * Usage:
 *   AuthService.login('user@example.com', 'password123')
 *     .then(function(user) { ... })
 *     .catch(AuthService.handleError);
 *
 * @version 1.0.0
 */

var AuthService = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var TOKEN_KEY = 'auth_token';
  var REFRESH_TOKEN_KEY = 'refresh_token';
  var USER_KEY = 'auth_user';
  var SESSION_EXPIRY_KEY = 'session_expiry';

  var TOKEN_REFRESH_BUFFER = 5 * 60 * 1000;    // Refresh 5 min before expiry
  var SESSION_CHECK_INTERVAL = 60 * 1000;       // Check every minute
  var MAX_SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // Max 7 days

  var _token = null;
  var _refreshToken = null;
  var _currentUser = null;
  var _sessionExpiry = null;
  var _sessionCheckTimer = null;
  var _listeners = {};
  var _isInitialized = false;

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Get API base URL from AppConfig or fallback.
   */
  function getApiBase() {
    if (typeof AppConfig !== 'undefined' && AppConfig.API_BASE) {
      return AppConfig.API_BASE;
    }
    return '/api';
  }

  /**
   * Save authentication data to storage.
   */
  function saveAuthData(token, refreshToken, user, expiryMs) {
    _token = token;
    _refreshToken = refreshToken;
    _currentUser = user;

    if (expiryMs) {
      _sessionExpiry = Date.now() + expiryMs;
    } else {
      _sessionExpiry = Date.now() + MAX_SESSION_DURATION;
    }

    try {
      if (typeof Storage !== 'undefined') {
        Storage.set(TOKEN_KEY, token);
        Storage.set(REFRESH_TOKEN_KEY, refreshToken);
        Storage.set(USER_KEY, user);
        Storage.set(SESSION_EXPIRY_KEY, _sessionExpiry);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem('el_' + TOKEN_KEY, token);
        localStorage.setItem('el_' + REFRESH_TOKEN_KEY, refreshToken);
        localStorage.setItem('el_' + USER_KEY, JSON.stringify(user));
        localStorage.setItem('el_' + SESSION_EXPIRY_KEY, String(_sessionExpiry));
      }
    } catch (e) {
      console.warn('[AuthService] Failed to save auth data:', e.message);
    }

    // Update AppState
    if (typeof AppState !== 'undefined' && AppState.set) {
      AppState.set('userId', user ? user.id : null);
      AppState.set('userName', user ? user.name || user.username : null);
      AppState.set('userAvatar', user ? user.avatar : null);
      AppState.set('authToken', token);
    }

    // Update ApiService token
    if (typeof ApiService !== 'undefined' && ApiService.setAuthToken) {
      ApiService.setAuthToken(token);
    }
  }

  /**
   * Clear all authentication data from memory and storage.
   */
  function clearAuthData() {
    _token = null;
    _refreshToken = null;
    _currentUser = null;
    _sessionExpiry = null;

    try {
      if (typeof Storage !== 'undefined') {
        Storage.remove(TOKEN_KEY);
        Storage.remove(REFRESH_TOKEN_KEY);
        Storage.remove(USER_KEY);
        Storage.remove(SESSION_EXPIRY_KEY);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('el_' + TOKEN_KEY);
        localStorage.removeItem('el_' + REFRESH_TOKEN_KEY);
        localStorage.removeItem('el_' + USER_KEY);
        localStorage.removeItem('el_' + SESSION_EXPIRY_KEY);
      }
    } catch (e) {}

    if (typeof AppState !== 'undefined') {
      AppState.remove('userId');
      AppState.remove('userName');
      AppState.remove('userAvatar');
      AppState.remove('authToken');
    }

    if (typeof ApiService !== 'undefined') {
      ApiService.setAuthToken(null);
    }
  }

  /**
   * Load saved auth data from storage.
   */
  function loadAuthData() {
    try {
      var token, refreshToken, userRaw, expiry;

      if (typeof Storage !== 'undefined') {
        token = Storage.get(TOKEN_KEY);
        refreshToken = Storage.get(REFRESH_TOKEN_KEY);
        userRaw = Storage.get(USER_KEY);
        expiry = Storage.get(SESSION_EXPIRY_KEY);
      } else if (typeof localStorage !== 'undefined') {
        token = localStorage.getItem('el_' + TOKEN_KEY);
        refreshToken = localStorage.getItem('el_' + REFRESH_TOKEN_KEY);
        userRaw = localStorage.getItem('el_' + USER_KEY);
        expiry = localStorage.getItem('el_' + SESSION_EXPIRY_KEY);
      }

      if (token) {
        _token = token;
        _refreshToken = refreshToken;

        if (typeof userRaw === 'string') {
          try { _currentUser = JSON.parse(userRaw); } catch (e) {}
        } else {
          _currentUser = userRaw;
        }

        if (expiry) {
          _sessionExpiry = Number(expiry) || null;
        }

        return true;
      }
    } catch (e) {
      console.warn('[AuthService] Failed to load auth data:', e.message);
    }

    return false;
  }

  /**
   * Notify listeners of an auth state change.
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
        case 'login':
          EventBus.emit(EventBus.EVENTS.USER_LOGIN, data);
          break;
        case 'logout':
          EventBus.emit(EventBus.EVENTS.USER_LOGOUT, data);
          break;
      }
    }
  }

  /**
   * Start periodic session validity check timer.
   */
  function startSessionCheck() {
    stopSessionCheck();

    _sessionCheckTimer = setInterval(function () {
      checkSessionValidity();
    }, SESSION_CHECK_INTERVAL);
  }

  /**
   * Stop session check timer.
   */
  function stopSessionCheck() {
    if (_sessionCheckTimer) {
      clearInterval(_sessionCheckTimer);
      _sessionCheckTimer = null;
    }
  }

  /**
   * Check if current session is still valid.
   * Auto-refreshes token if expiring soon, or logs out if expired.
   */
  function checkSessionValidity() {
    if (!_token || !_sessionExpiry) return;

    var now = Date.now();
    var timeUntilExpiry = _sessionExpiry - now;

    if (timeUntilExpiry <= 0) {
      // Session has expired
      console.log('[AuthService] Session expired, logging out');
      this.logout(false);
      emit('sessionExpired', {});
      return;
    }

    if (timeUntilExpiry <= TOKEN_REFRESH_BUFFER && _refreshToken) {
      // Token is about to expire, attempt refresh
      console.log('[AuthService] Token expiring soon, refreshing...');
      this.refreshToken().catch(function (err) {
        console.warn('[AuthService] Token refresh failed:', err.message);
      });
    }
  }.bind(this);

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    /**
     * Initialize the auth service.
     * Loads any existing session from storage.
     *
     * @returns {Object} This instance for chaining
     */
    init: function () {
      if (_isInitialized) return this;

      loadAuthData();

      if (_token && _currentUser) {
        startSessionCheck();

        // Set token on API service immediately
        if (typeof ApiService !== 'undefined' && ApiService.setAuthToken) {
          ApiService.setAuthToken(_token);
        }
      }

      _isInitialized = true;
      return this;
    },

    /**
     * Log in a user with email/username and password.
     *
     * @param {string} identifier - Email address or username
     * @param {string} password - User's password
     * @param {Object} [options={}]
     * @param {boolean} [options.rememberMe=false] - Extend session duration
     * @returns {Promise<Object>} Resolves with user object on success
     */
    login: function (identifier, password, options) {
      var self = this;
      options = options || {};

      if (!identifier || !password) {
        return Promise.reject({ message: '\u8BF7\u586B\u5199\u7528\u6237\u540D\u548C\u5BC6\u7801', isValidationError: true });
      }

      var apiBase = getApiBase();

      return fetch(apiBase + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier,
          password: password,
          rememberMe: !!options.rememberMe
        })
      }).then(function (response) {
        if (!response.ok) {
          return response.json().then(function (errData) {
            throw errData;
          }).catch(function () {
            throw { message: '\u767B\u5F55\u5931\u8D25', status: response.status };
          });
        }
        return response.json();
      }).then(function (result) {
        var data = result.data || result;
        var user = data.user || {
          id: data.userId || data.id,
          name: data.name || data.username || identifier,
          username: data.username || identifier,
          email: data.email || identifier,
          avatar: data.avatar || null,
          level: data.level || 1,
          xp: data.xp || 0
        };

        var token = data.token || data.accessToken;
        var refreshTok = data.refreshToken || data.refresh_token;
        var expiresIn = data.expiresIn || data.expires_in ||
          (options.rememberMe ? MAX_SESSION_DURATION : 24 * 60 * 60 * 1000);

        saveAuthData(token, refreshTok, user, expiresIn);
        startSessionCheck();

        emit('login', { user: user });

        return user;
      }).catch(function (error) {
        if (!error.isHttpError && !error.isNetworkError) {
          error.message = error.message || '\u767B\u5F55\u5931\u8D25';
        }
        throw error;
      });
    },

    /**
     * Register a new user account.
     *
     * @param {Object} userData
     * @param {string} userData.username
     * @param {string} userData.email
     * @param {string} userData.password
     * @param {string} [userData.nickname]
     * @returns {Promise<Object>} Resolves with new user object
     */
    register: function (userData) {
      var self = this;

      if (!userData || !userData.email || !userData.password) {
        return Promise.reject({ message: '\u8BF7\u586B\u5199\u5FC5\u586B\u4FE1\u606F', isValidationError: true });
      }

      var apiBase = getApiBase();

      return fetch(apiBase + '/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: userData.username,
          email: userData.email,
          password: userData.password,
          nickname: userData.nickname || userData.username
        })
      }).then(function (response) {
        if (!response.ok) {
          return response.json().then(function (errData) {
            throw errData;
          }).catch(function () {
            throw { message: '\u6CE8\u518C\u5931\u8D25', status: response.status };
          });
        }
        return response.json();
      }).then(function (result) {
        var data = result.data || result;
        var user = data.user || {
          id: data.userId || data.id,
          name: data.name || data.nickname || userData.username,
          username: data.username || userData.username,
          email: data.email || userData.email,
          avatar: data.avatar || null,
          level: 1,
          xp: 0
        };

        var token = data.token || data.accessToken;
        var refreshTok = data.refreshToken || data.refresh_token;

        if (token) {
          saveAuthData(token, refreshTok, user, MAX_SESSION_DURATION);
          startSessionCheck();
          emit('login', { user: user });
        }

        emit('registered', { user: user });

        return user;
      });
    },

    /**
     * Log out the current user.
     *
     * @param {boolean} [notifyServer=true] - Call logout endpoint
     * @returns {Promise}
     */
    logout: function (notifyServer) {
      var self = this;
      notifyServer = notifyServer !== false;

      var logoutPromise = Promise.resolve();

      if (notifyServer && _token) {
        var apiBase = getApiBase();
        logoutPromise = fetch(apiBase + '/auth/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + _token
          }
        }).catch(function () {
          // Ignore server errors during logout
        });
      }

      return logoutPromise.then(function () {
        var previousUser = _currentUser;
        clearAuthData();
        stopSessionCheck();

        emit('logout', { previousUser: previousUser });

        return true;
      });
    },

    /**
     * Refresh the access token using the refresh token.
     * Called automatically when the token is about to expire.
     *
     * @returns {Promise<Object>} Resolves with new token info
     */
    refreshToken: function () {
      var self = this;

      if (!_refreshToken) {
        return Promise.reject({ message: 'No refresh token available' });
      }

      var apiBase = getApiBase();

      return fetch(apiBase + '/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refreshToken: _refreshToken
        })
      }).then(function (response) {
        if (!response.ok) {
          // Refresh token invalid - force logout
          self.logout(false);
          emit('sessionExpired', {});
          throw { message: 'Refresh token expired', status: response.status };
        }
        return response.json();
      }).then(function (result) {
        var data = result.data || result;
        var newToken = data.token || data.accessToken;
        var newRefresh = data.refreshToken || data.refresh_token || _refreshToken;

        _token = newToken;
        _refreshToken = newRefresh;

        if (data.expiresIn || data.expires_in) {
          _sessionExpiry = Date.now() + (data.expiresIn || data.expires_in);
        }

        // Persist updated tokens
        try {
          if (typeof Storage !== 'undefined') {
            Storage.set(TOKEN_KEY, newToken);
            Storage.set(REFRESH_TOKEN_KEY, newRefresh);
            if (_sessionExpiry) {
              Storage.set(SESSION_EXPIRY_KEY, _sessionExpiry);
            }
          }
        } catch (e) {}

        if (typeof ApiService !== 'undefined' && ApiService.setAuthToken) {
          ApiService.setAuthToken(newToken);
        }

        emit('tokenRefreshed', { token: newToken });

        return { token: newToken, refreshToken: newRefresh };
      });
    },

    /**
     * Request a password reset email.
     * @param {string} email
     * @returns {Promise}
     */
    requestPasswordReset: function (email) {
      if (!email) {
        return Promise.reject({ message: '\u8BF7\u8F93\u5165\u7535\u5B50\u90AE\u7BB1' });
      }

      var apiBase = getApiBase();

      return fetch(apiBase + '/auth/password/reset-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email })
      }).then(function (response) {
        if (!response.ok) {
          return response.json().then(function (d) { throw d; });
        }
        return response.json();
      }).then(function (result) {
        emit('passwordResetRequested', { email: email });
        return result.data || result;
      });
    },

    /**
     * Reset password using a reset token.
     * @param {string} token - Reset token from email
     * @param {string} newPassword - New password
     * @returns {Promise}
     */
    resetPassword: function (token, newPassword) {
      if (!token || !newPassword) {
        return Promise.reject({ message: '\u53C2\u6570\u4E0D\u5B8C\u6574' });
      }

      var apiBase = getApiBase();

      return fetch(apiBase + '/auth/password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: token,
          password: newPassword
        })
      }).then(function (response) {
        if (!response.ok) {
          return response.json().then(function (d) { throw d; });
        }
        return response.json();
      }).then(function (result) {
        emit('passwordChanged', {});
        return result.data || result;
      });
    },

    /**
     * Change the current user's password.
     * Requires being logged in.
     *
     * @param {string} currentPassword
     * @param {string} newPassword
     * @returns {Promise}
     */
    changePassword: function (currentPassword, newPassword) {
      if (!_token) {
        return Promise.reject({ message: '\u8BF7\u5148\u767B\u5F55', requiresLogin: true });
      }

      var apiBase = getApiBase();

      return fetch(apiBase + '/auth/password/change', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + _token
        },
        body: JSON.stringify({
          currentPassword: currentPassword,
          newPassword: newPassword
        })
      }).then(function (response) {
        if (!response.ok) {
          return response.json().then(function (d) { throw d; });
        }
        return response.json();
      }).then(function (result) {
        emit('passwordChanged', {});
        return result.data || result;
      });
    },

    // =======================================================================
    // State Query Methods
    // =======================================================================

    /**
     * Check if a user is currently logged in.
     * @returns {boolean}
     */
    isLoggedIn: function () {
      if (!_token || !_currentUser) return false;

      // Also check session hasn't expired
      if (_sessionExpiry && Date.now() > _sessionExpiry) {
        return false;
      }

      return true;
    },

    /**
     * Get the currently authenticated user's data.
     * @returns {Object|null}
     */
    getCurrentUser: function () {
      if (!_currentUser) return null;

      // Return a shallow copy to prevent mutation
      var copy = {};
      var keys = Object.keys(_currentUser);
      for (var i = 0; i < keys.length; i++) {
        copy[keys[i]] = _currentUser[keys[i]];
      }
      return copy;
    },

    /**
     * Get the current auth token.
     * @returns {string|null}
     */
    getToken: function () {
      return _token;
    },

    /**
     * Get the remaining session time in milliseconds.
     * @returns {number} Milliseconds until expiry, or 0 if no session
     */
    getSessionTimeRemaining: function () {
      if (!_sessionExpiry) return 0;
      var remaining = _sessionExpiry - Date.now();
      return Math.max(0, remaining);
    },

    /**
     * Check if the session is about to expire (within buffer).
     * @returns {boolean}
     */
    isSessionExpiringSoon: function () {
      return this.getSessionTimeRemaining() <= TOKEN_REFRESH_BUFFER;
    },

    /**
     * Get the user's display name.
     * @returns {string}
     */
    getDisplayName: function () {
      if (!_currentUser) return '';
      return _currentUser.nickname || _currentUser.name || _currentUser.username || _currentUser.email || '';
    },

    /**
     * Get the user's avatar URL.
     * @returns {string|null}
     */
    getAvatarUrl: function () {
      return (_currentUser && _currentUser.avatar) || null;
    },

    // =======================================================================
    // Event Listeners
    // =======================================================================

    /**
     * Subscribe to auth events.
     * Types: login, logout, registered, sessionExpired, tokenRefreshed,
     *        passwordChanged, passwordResetRequested
     *
     * @param {string} eventType
     * @param {Function} callback
     * @returns {Function} Unsubscribe function
     */
    on: function (eventType, callback) {
      if (typeof callback !== 'function') {
        throw new Error('[AuthService] on() requires a callback function');
      }
      if (!_listeners[eventType]) {
        _listeners[eventType] = [];
      }
      _listeners[eventType].push(callback);

      var self = this;
      return function () {
        self.off(eventType, callback);
      };
    },

    /**
     * Remove an event listener.
     * @param {string} eventType
     * @param {Function} callback
     */
    off: function (eventType, callback) {
      if (_listeners[eventType]) {
        var idx = _listeners[eventType].indexOf(callback);
        if (idx !== -1) {
          _listeners[eventType].splice(idx, 1);
        }
      }
    },

    /**
     * Destroy the auth service and clean up resources.
     */
    destroy: function () {
      stopSessionCheck();
      clearAuthData();
      _listeners = {};
      _isInitialized = false;
    }
  };
})();
