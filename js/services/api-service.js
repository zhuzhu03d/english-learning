/**
 * ApiService - HTTP Communication Layer
 *
 * A robust HTTP client for the English Learning application.
 * Provides request/response interceptors, automatic retry on failure,
 * response caching, request queuing, and error handling.
 *
 * Features:
 *   - GET/POST/PUT/DELETE/PATCH methods with JSON support
 *   - Request and response interceptor chains
 *   - Automatic retry with exponential backoff
 *   - Response caching with configurable TTL
 *   - Request timeout handling
 *   - Abort controller support for cancellable requests
 *   - Automatic auth token injection
 *   - Progress callbacks for uploads/downloads
 *
 * Usage:
 *   ApiService.get('/vocabulary', { level: 'beginner' })
 *     .then(function(data) { ... })
 *     .catch(ApiService.handleError);
 *
 * @version 1.0.0
 */

var ApiService = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var DEFAULT_BASE_URL = '';
  var DEFAULT_TIMEOUT = 30000;       // 30 seconds
  var DEFAULT_RETRIES = 2;           // Number of retries on failure
  var RETRY_DELAY_BASE = 1000;       // Initial retry delay (ms)
  var CACHE_ENABLED = true;
  var DEFAULT_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  var _baseUrl = DEFAULT_BASE_URL;
  var _timeout = DEFAULT_TIMEOUT;
  var _maxRetries = DEFAULT_RETRIES;
  var _defaultHeaders = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };

  // ---------------------------------------------------------------------------
  // Interceptor Chains
  // ---------------------------------------------------------------------------

  var _requestInterceptors = [];    // Array of { fulfilled, rejected }
  var _responseInterceptors = [];   // Array of { fulfilled, rejected }

  /**
   * Add a default auth token header if available.
   */
  function addAuthHeader(config) {
    try {
      var token = null;

      // Try to get token from AppState
      if (typeof AppState !== 'undefined' && AppState.get) {
        token = AppState.get('authToken');
      }

      // Try localStorage as fallback
      if (!token && typeof localStorage !== 'undefined') {
        token = localStorage.getItem('el_auth_token');
      }

      if (token) {
        config.headers = config.headers || {};
        config.headers['Authorization'] = 'Bearer ' + token;
      }
    } catch (e) {
      // Ignore auth errors
    }
    return config;
  }

  // Register default request interceptor for auth
  _requestInterceptors.push({
    fulfilled: addAuthHeader,
    rejected: null
  });

  // ---------------------------------------------------------------------------
  // Cache System
  // ---------------------------------------------------------------------------

  var _cache = {};              // url+params -> { data, timestamp, ttl }
  var _cacheSizeLimit = 100;    // Max cache entries

  function getCacheKey(url, params) {
    return url + (params ? '?' + JSON.stringify(params) : '');
  }

  function getFromCache(key) {
    if (!CACHE_ENABLED) return null;

    var entry = _cache[key];
    if (!entry) return null;

    var now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      delete _cache[key]; // Expired
      return null;
    }

    return entry.data;
  }

  function setCache(key, data, ttl) {
    if (!CACHE_ENABLED) return;

    // Enforce cache size limit
    var keys = Object.keys(_cache);
    if (keys.length >= _cacheSizeLimit) {
      // Remove oldest entry
      var oldestKey = keys[0];
      var oldestTime = _cache[oldestKey].timestamp;
      for (var i = 1; i < keys.length; i++) {
        if (_cache[keys[i]].timestamp < oldestTime) {
          oldestKey = keys[i];
          oldestTime = _cache[keys[i]].timestamp;
        }
      }
      delete _cache[oldestKey];
    }

    _cache[key] = {
      data: data,
      timestamp: Date.now(),
      ttl: ttl || DEFAULT_CACHE_TTL
    };
  }

  function clearCache() {
    _cache = {};
  }

  function clearCachePattern(pattern) {
    if (!pattern) {
      clearCache();
      return;
    }
    var keys = Object.keys(_cache);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf(pattern) !== -1) {
        delete _cache[keys[i]];
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Core Request Method
  // ---------------------------------------------------------------------------

  /**
   * Execute an HTTP request with full interceptor chain support.
   *
   * @param {Object} config - Request configuration
   * @returns {Promise} Resolves with response data or rejects with error
   */
  function executeRequest(config) {
    var self = this;

    return new Promise(function (resolve, reject) {
      // Apply request interceptors
      var chainConfig = JSON.parse(JSON.stringify(config));

      var processRequestInterceptor = function (index) {
        if (index >= _requestInterceptors.length) {
          // All request interceptors done, make the actual request
          doFetch(chainConfig).then(resolve).catch(reject);
          return;
        }

        var interceptor = _requestInterceptors[index];

        try {
          if (interceptor.fulfilled) {
            var result = interceptor.fulfilled(chainConfig);

            // Support async interceptors (returning Promise)
            if (result && typeof result.then === 'function') {
              result.then(function (updatedConfig) {
                chainConfig = updatedConfig || chainConfig;
                processRequestInterceptor(index + 1);
              }).catch(function (err) {
                if (interceptor.rejected) {
                  interceptor.rejected(err);
                }
                reject(err);
              });
            } else {
              chainConfig = result || chainConfig;
              processRequestInterceptor(index + 1);
            }
          } else {
            processRequestInterceptor(index + 1);
          }
        } catch (e) {
          reject(e);
        }
      };

      processRequestInterceptor(0);
    });
  }

  /**
   * Perform the actual fetch call.
   */
  function doFetch(config) {
    var self = this;
    var retriesLeft = config.retries !== undefined ? config.retries : _maxRetries;

    function attempt(attemptNum) {
      return new Promise(function (resolve, reject) {
        var controller = null;
        var timeoutId = null;

        // Setup abort controller for timeout
        try {
          controller = new AbortController();
          config.signal = controller.signal;
        } catch (e) {
          // AbortController not supported
        }

        // Setup timeout
        var timeoutMs = config.timeout || _timeout;
        if (timeoutMs > 0 && controller) {
          timeoutId = setTimeout(function () {
            controller.abort();
            timeoutId = null;
          }, timeoutMs);
        }

        // Build URL with query parameters
        var url = buildURL(config.url, config.params);

        // Build fetch options
        var fetchOptions = {
          method: (config.method || 'GET').toUpperCase(),
          headers: config.headers || {},
          signal: config.signal
        };

        // Add body for non-GET/HEAD requests
        if (fetchOptions.method !== 'GET' && fetchOptions.method !== 'HEAD') {
          if (config.data !== undefined && config.data !== null) {
            if (typeof config.data === 'object' && !(config.data instanceof FormData)) {
              fetchOptions.body = JSON.stringify(config.data);
              if (!fetchOptions.headers['Content-Type']) {
                fetchOptions.headers['Content-Type'] = 'application/json';
              }
            } else {
              fetchOptions.body = config.data;
            }
          }
        }

        fetch(url, fetchOptions).then(function (response) {
          // Clear timeout
          if (timeoutId) {
            clearTimeout(timeoutId);
            timeoutId = null;
          }

          // Parse response based on content type
          return parseResponse(response, config).then(function (result) {
            // Apply response interceptors
            applyResponseInterceptors(result, resolve, reject, config);
          });

        }).catch(function (err) {
          if (timeoutId) {
            clearTimeout(timeoutId);
            timeoutId = null;
          }

          var shouldRetry = attemptNum < retriesLeft &&
            !config._isRetry &&
            err.name !== 'AbortError' &&
            (err.type === 'network-error' || !navigator.onLine);

          if (shouldRetry) {
            var delay = RETRY_DELAY_BASE * Math.pow(2, attemptNum);
            console.warn('[ApiService] Retrying (' + (attemptNum + 1) + '/' + retriesLeft + ') ' + config.method + ' ' + url + ' in ' + delay + 'ms');

            config._isRetry = true;
            setTimeout(function () {
              attempt(attemptNum + 1).then(resolve).catch(reject);
            }, delay);
          } else {
            reject(createError(err, config));
          }
        });
      });
    }

    return attempt(0);
  }

  /**
   * Build full URL with query string from params object.
   */
  function buildURL(url, params) {
    var fullUrl = url;

    // Prepend base URL if the URL is relative
    if (_baseUrl && url.indexOf('http') !== 0 && url.indexOf('//') !== 0) {
      fullUrl = _baseUrl.replace(/\/+$/, '') + '/' + url.replace(/^\/+/, '');
    }

    // Append query parameters
    if (params && typeof params === 'object' && Object.keys(params).length > 0) {
      var separator = fullUrl.indexOf('?') === -1 ? '?' : '&';
      var pairs = [];
      var keys = Object.keys(params);

      for (var i = 0; i < keys.length; i++) {
        var key = encodeURIComponent(keys[i]);
        var value = params[keys[i]];

        if (Array.isArray(value)) {
          for (var j = 0; j < value.length; j++) {
            pairs.push(key + '=' + encodeURIComponent(value[j]));
          }
        } else if (value !== undefined && value !== null) {
          pairs.push(key + '=' + encodeURIComponent(String(value)));
        }
      }

      if (pairs.length > 0) {
        fullUrl += separator + pairs.join('&');
      }
    }

    return fullUrl;
  }

  /**
   * Parse the fetch response into structured data.
   */
  function parseResponse(response, config) {
    return new Promise(function (resolve, reject) {
      var contentType = response.headers.get('Content-Type') || '';

      // Handle non-JSON responses
      if (contentType.indexOf('json') === -1 && !config.forceJson) {
        if (response.status >= 200 && response.status < 300) {
          if (contentType.indexOf('text') !== -1) {
            return response.text().then(function (text) {
              resolve({ status: response.status, ok: response.ok, data: text, headers: response.headers });
            }).catch(reject);
          }
          return resolve({ status: response.status, ok: response.ok, data: null, headers: response.headers });
        }
        return response.text().then(function (text) {
          reject({ status: response.status, message: text || 'HTTP Error ' + response.status, isHttpError: true });
        }).catch(reject);
      }

      // Default: parse as JSON
      return response.json().then(function (json) {
        if (response.ok) {
          resolve({
            status: response.status,
            ok: true,
            data: json,
            headers: response.headers,
            meta: json.meta || null
          });
        } else {
          // Server returned an error status code
          reject({
            status: response.status,
            message: json.message || json.error || 'Request failed',
            errors: json.errors || null,
            data: json,
            isHttpError: true
          });
        }
      }).catch(function (parseErr) {
        reject({
          status: response.status,
          message: 'Failed to parse response',
          isParseError: true,
          originalError: parseErr.message
        });
      });
    });
  }

  /**
   * Apply response interceptor chain.
   */
  function applyResponseInterceptors(result, resolve, reject, config) {
    var index = 0;

    function next() {
      if (index >= _responseInterceptors.length) {
        resolve(result);
        return;
      }

      var interceptor = _responseInterceptors[index++];

      try {
        if (interceptor.fulfilled) {
          var newResult = interceptor.fulfilled(result);
          if (newResult && typeof newResult.then === 'function') {
            newResult.then(function (r) {
              result = r || result;
              next();
            }).catch(function (err) {
              if (interceptor.rejected) {
                interceptor.rejected(err);
              }
              reject(err);
            });
          } else {
            result = newResult || result;
            next();
          }
        } else {
          next();
        }
      } catch (e) {
        reject(e);
      }
    }

    next();
  }

  /**
   * Create a standardized error object.
   */
  function createError(originalError, config) {
    if (originalError && originalError.isHttpError) return originalError;

    var error = {
      message: 'Network request failed',
      isNetworkError: true,
      originalError: null,
      config: null
    };

    if (originalError) {
      if (originalError.name === 'AbortError') {
        error.message = 'Request was aborted (timeout or cancelled)';
        error.isTimeout = true;
      } else {
        error.message = originalError.message || error.message;
        error.originalError = originalError.message || String(originalError);
      }
    }

    error.config = { method: config.method, url: config.url };
    return error;
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    /**
     * Configure the API service.
     *
     * @param {Object} options
     * @param {string} [options.baseUrl] - Base URL for all requests
     * @param {number} [options.timeout] - Default timeout in ms
     * @param {number} [options.retries] - Default retry count
     * @param {Object} [options.headers] - Default headers
     * @param {boolean} [options.cacheEnabled] - Enable response caching
     */
    configure: function (options) {
      if (!options || typeof options !== 'object') return this;

      if (options.baseUrl) _baseUrl = options.baseUrl;
      if (typeof options.timeout === 'number') _timeout = options.timeout;
      if (typeof options.retries === 'number') _maxRetries = options.retries;
      if (options.headers) {
        var hKeys = Object.keys(options.headers);
        for (var i = 0; i < hKeys.length; i++) {
          _defaultHeaders[hKeys[i]] = options.headers[hKeys[i]];
        }
      }
      if (typeof options.cacheEnabled === 'boolean') {
        CACHE_ENABLED = options.cacheEnabled;
      }

      return this;
    },

    /**
     * Perform a GET request.
     *
     * @param {string} url - Endpoint URL (relative or absolute)
     * @param {Object} [params] - Query parameters
     * @param {Object} [options] - Additional options (headers, cache, timeout, etc.)
     * @returns {Promise} Resolves with response data
     */
    get: function (url, params, options) {
      options = options || {};
      var config = {
        method: 'GET',
        url: url,
        params: params,
        headers: Object.assign({}, _defaultHeaders, options.headers || {}),
        timeout: options.timeout,
        retries: options.retries,
        cache: options.cache !== false, // Cache GET by default
        cacheTTL: options.cacheTTL
      };

      // Check cache first for GET requests
      if (config.cache) {
        var cacheKey = getCacheKey(url, params);
        var cached = getFromCache(cacheKey);
        if (cached) {
          return Promise.resolve(cached);
        }

        // Proceed with network request and cache result
        return executeRequest.call(this, config).then(function (result) {
          setCache(cacheKey, result, config.cacheTTL);
          return result;
        });
      }

      return executeRequest.call(this, config);
    },

    /**
     * Perform a POST request.
     * @param {string} url
     * @param {Object} [data] - Request body
     * @param {Object} [options]
     * @returns {Promise}
     */
    post: function (url, data, options) {
      options = options || {};
      var config = {
        method: 'POST',
        url: url,
        data: data,
        params: options.params,
        headers: Object.assign({}, _defaultHeaders, options.headers || {}),
        timeout: options.timeout,
        retries: options.retries
      };
      return executeRequest.call(this, config);
    },

    /**
     * Perform a PUT request.
     * @param {string} url
     * @param {Object} [data]
     * @param {Object} [options]
     * @returns {Promise}
     */
    put: function (url, data, options) {
      options = options || {};
      var config = {
        method: 'PUT',
        url: url,
        data: data,
        params: options.params,
        headers: Object.assign({}, _defaultHeaders, options.headers || {}),
        timeout: options.timeout,
        retries: options.retries
      };
      return executeRequest.call(this, config);
    },

    /**
     * Perform a PATCH request.
     * @param {string} url
     * @param {Object} [data]
     * @param {Object} [options]
     * @returns {Promise}
     */
    patch: function (url, data, options) {
      options = options || {};
      var config = {
        method: 'PATCH',
        url: url,
        data: data,
        params: options.params,
        headers: Object.assign({}, _defaultHeaders, options.headers || {}),
        timeout: options.timeout,
        retries: options.retries
      };
      return executeRequest.call(this, config);
    },

    /**
     * Perform a DELETE request.
     * @param {string} url
     * @param {Object} [options]
     * @returns {Promise}
     */
    delete: function (url, options) {
      options = options || {};
      var config = {
        method: 'DELETE',
        url: url,
        params: options.params,
        headers: Object.assign({}, _defaultHeaders, options.headers || {}),
        timeout: options.timeout,
        retries: options.retries
      };
      return executeRequest.call(this, config);
    },

    /**
     * Upload a file with progress tracking.
     * @param {string} url
     * @param {File|Blob} file
     * @param {Object} [options]
     * @param {Function} [options.onProgress] - Progress callback (percent)
     * @returns {Promise}
     */
    upload: function (url, file, options) {
      var self = this;
      options = options || {};

      return new Promise(function (resolve, reject) {
        var formData = new FormData();
        formData.append('file', file);

        if (options.fields) {
          var fKeys = Object.keys(options.fields);
          for (var i = 0; i < fKeys.length; i++) {
            formData.append(fKeys[i], options.fields[fKeys[i]]);
          }
        }

        var xhr = new XMLHttpRequest();
        xhr.open('POST', buildURL(url, options.params), true);

        // Set headers (but not Content-Type - let browser set it for FormData)
        var headers = Object.assign({}, _defaultHeaders, options.headers || {});
        delete headers['Content-Type'];
        var hKeys = Object.keys(headers);
        for (var j = 0; j < hKeys.length; j++) {
          xhr.setRequestHeader(hKeys[j], headers[hKeys[j]);
        }

        xhr.timeout = options.timeout || _timeout;

        if (options.onProgress && xhr.upload) {
          xhr.upload.addEventListener('progress', function (e) {
            if (e.lengthComputable) {
              options.onProgress(Math.round((e.loaded / e.total) * 100));
            }
          });
        }

        xhr.addEventListener('load', function () {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              var data = JSON.parse(xhr.responseText);
              resolve({ status: xhr.status, data: data });
            } catch (e) {
              resolve({ status: xhr.status, data: xhr.responseText });
            }
          } else {
            reject({ status: xhr.status, message: xhr.responseText, isHttpError: true });
          }
        });

        xhr.addEventListener('error', function () {
          reject({ message: 'Upload failed', isNetworkError: true });
        });

        xhr.addEventListener('abort', function () {
          reject({ message: 'Upload cancelled', isTimeout: true });
        });

        xhr.addEventListener('timeout', function () {
          reject({ message: 'Upload timed out', isTimeout: true });
        });

        xhr.send(formData);
      });
    },

    // =======================================================================
    // Interceptor Management
    // =======================================================================

    /**
     * Add a request interceptor.
     * @param {Function} fulfilled - Called before request: (config) => config|Promise<config>
     * @param {Function} [rejected] - Called on error: (error) => void
     */
    useRequest: function (fulfilled, rejected) {
      _requestInterceptors.push({ fulfilled: fulfilled, rejected: rejected });
    },

    /**
     * Add a response interceptor.
     * @param {Function} fulfilled - Called on success: (response) => response|Promise<response>
     * @param {Function} [rejected] - Called on error: (error) => void
     */
    useResponse: function (fulfilled, rejected) {
      _responseInterceptors.push({ fulfilled: fulfilled, rejected: rejected });
    },

    /**
     * Remove all registered interceptors of a given type.
     * @param {'request'|'response'} type
     */
    clearInterceptors: function (type) {
      if (type === 'request') {
        _requestInterceptors = [];
      } else if (type === 'response') {
        _responseInterceptors = [];
      } else {
        _requestInterceptors = [];
        _responseInterceptors = [];
      }
    },

    // =======================================================================
    // Cache Management
    // =======================================================================

    /**
     * Clear specific cached responses or entire cache.
     * @param {string} [pattern] - URL pattern to match (clears all if omitted)
     */
    clearCache: function (pattern) {
      if (pattern) {
        clearCachePattern(pattern);
      } else {
        clearCache();
      }
    },

    /**
     * Get current cache statistics.
     * @returns {{ size: number, entries: number }}
     */
    getCacheStats: function () {
      var keys = Object.keys(_cache);
      return {
        size: keys.length,
        limit: _cacheSizeLimit,
        entries: keys.map(function (k) {
          var e = _cache[k];
          return { key: k, age: Date.now() - e.timestamp };
        })
      };
    },

    /**
     * Enable or disable response caching.
     * @param {boolean} enabled
     */
    setCacheEnabled: function (enabled) {
      CACHE_ENABLED = !!enabled;
      if (!enabled) clearCache();
    },

    // =======================================================================
    // Utility Methods
    // =======================================================================

    /**
     * Standard error handler that can be used in .catch() chains.
     * Displays user-friendly error messages and logs details.
     *
     * @param {Object} error - Error from rejected promise
     * @returns {void}
     */
    handleError: function (error) {
      if (!error) return;

      console.error('[ApiService] Request failed:', error);

      var message = '\u8BF7\u6C42\u5931\u8D25';

      if (error.isHttpError) {
        switch (Math.floor(error.status / 100)) {
          case 4:
            message = '\u8BF7\u6C42\u53C2\u6570\u9519\u8BEF';
            break;
          case 5:
            message = '\u670D\u52A1\u5668\u9519\u8BEF';
            break;
          default:
            message = error.message || message;
        }
      } else if (error.isNetworkError) {
        message = '\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25';
      } else if (error.isTimeout) {
        message = '\u8BF7\u6C42\u8D85\u65F6';
      } else if (error.isParseError) {
        message = '\u6570\u636E\u683C\u5F0F\u9519\u8BEF';
      }

      // Try to show toast notification
      if (typeof window !== 'undefined' && window.showToast) {
        window.showToast(message, 'error');
      }

      // Emit error event via EventBus
      if (typeof EventBus !== 'undefined' && EventBus.emit) {
        EventBus.emit(EventBus.EVENTS.NETWORK_ERROR, { error: error, message: message });
      }
    },

    /**
     * Create a batch of concurrent requests.
     * Returns when ALL requests complete (or any fails if failFast=true).
     *
     * @param {Array} requests - Array of { method, url, params?, data? }
     * @param {Object} [options]
     * @param {boolean} [options.failFast=false] - Reject immediately on first error
     * @returns {Promise<Array>} Array of results
     */
    batch: function (requests, options) {
      options = options || {};

      if (!requests || !Array.isArray(requests) || requests.length === 0) {
        return Promise.resolve([]);
      }

      var promises = requests.map(function (req) {
        switch ((req.method || 'get').toLowerCase()) {
          case 'post': return self.post(req.url, req.data, req.options);
          case 'put': return self.put(req.url, req.data, req.options);
          case 'delete': return self.delete(req.url, req.options);
          default: return self.get(req.url, req.params, req.options);
        }
      }.bind(this));

      if (options.failFast) {
        return Promise.all(promises);
      }

      return Promise.allSettled(promises).then(function (results) {
        return results.map(function (r, idx) {
          if (r.status === 'fulfilled') {
            return r.value;
          }
          return { error: r.reason, index: idx };
        });
      });
    },

    /**
     * Get the current base URL configuration.
     * @returns {string}
     */
    getBaseUrl: function () {
      return _baseUrl;
    },

    /**
     * Set the authentication token for subsequent requests.
     * @param {string|null} token
     */
    setAuthToken: function (token) {
      if (token) {
        _defaultHeaders['Authorization'] = 'Bearer ' + token;
      } else {
        delete _defaultHeaders['Authorization'];
      }
    }
  };
})();
