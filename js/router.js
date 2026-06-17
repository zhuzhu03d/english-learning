/**
 * Router - Single Page Application Hash-Based Router
 *
 * Provides client-side routing using the URL hash fragment.
 * Supports parameterized routes, before/after hooks, history tracking,
 * and query string parsing. Designed for vanilla JS with no framework
 * dependencies.
 *
 * Usage:
 *   Router.register('/home', function(params) { ... });
 *   Router.register('/word/:id', function(params) { ... });
 *   Router.init();
 *   Router.navigate('/word/42');
 *
 * @version 1.0.0
 */

var Router = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var routes = {};              // Registered route handlers keyed by path pattern
  var currentRoute = null;      // Currently active route info object
  var beforeHooks = [];         // Array of functions called before each navigation
  var afterHooks = [];          // Array of functions called after each navigation
  var historyStack = [];        // Navigation history for back() support
  var historyIndex = -1;        // Current position in history stack
  var isInitialized = false;    // Whether init() has been called
  var defaultRoute = '/';       // Fallback route when no match found
  var notFoundHandler = null;   // Custom 404 handler
  var rootPath = '';            // Optional base path prefix for all routes

  // ---------------------------------------------------------------------------
  // Route Parsing & Matching
  // ---------------------------------------------------------------------------

  /**
   * Convert a route path pattern into a regex and extract parameter names.
   * Supports:
   *   - Static segments: /home, /about
   *   - Named parameters: /word/:id, /user/:userId/posts/:postId
   *   - Wildcard (optional): /files/*path
   *   - Query strings are handled separately
   *
   * @param {string} path - Route pattern (e.g., "/word/:id")
   * @returns {Object} { regex: RegExp, paramNames: string[] }
   */
  function compileRoute(path) {
    // Normalize: strip leading/trailing slashes for processing, re-add later
    var normalized = path.replace(/^\/+|\/+$/g, '');

    // Escape special regex chars except : and *
    var escaped = normalized.replace(/[.+^${}()|[\]\\]/g, '\\$&');

    // Replace named parameters :paramName with capture groups
    var paramNames = [];
    var regexStr = escaped.replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, function (match, paramName) {
      paramNames.push(paramName);
      return '([^/]+)';
    });

    // Replace wildcard * with greedy capture
    regexStr = regexStr.replace(/\*/g, '(.*)');

    // Anchor the regex to full path match
    var regex = new RegExp('^' + (regexStr || '/') + '$');

    return {
      regex: regex,
      paramNames: paramNames,
      originalPattern: path
    };
  }

  /**
   * Parse the hash portion of the URL into path and query components.
   * Handles both "#/path?query=1" and "#/path" formats.
   *
   * @param {string} hash - The raw hash string (including leading #)
   * @returns {Object} { path: string, queryString: string, params: Object }
   */
  function parseHash(hash) {
    var result = {
      path: '/',
      queryString: '',
      params: {}
    };

    if (!hash || hash === '#') {
      return result;
    }

    // Strip the leading #
    var content = hash.charAt(0) === '#' ? hash.substring(1) : hash;

    // Split off query string
    var qIndex = content.indexOf('?');
    if (qIndex !== -1) {
      result.queryString = content.substring(qIndex + 1);
      content = content.substring(0, qIndex);
    }

    // Apply root path prefix stripping if configured
    if (rootPath && content.indexOf(rootPath) === 0) {
      content = content.substring(rootPath.length);
    }

    result.path = content || '/';

    // Parse query parameters
    if (result.queryString) {
      result.params = parseQueryString(result.queryString);
    }

    return result;
  }

  /**
   * Parse a query string into an object.
   * @param {string} qs - Raw query string (without leading ?)
   * @returns {Object}
   */
  function parseQueryString(qs) {
    var params = {};
    if (!qs) return params;

    var pairs = qs.split('&');
    for (var i = 0; i < pairs.length; i++) {
      var pair = pairs[i];
      var eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;

      var key = decodeURIComponent(pair.substring(0, eqIdx));
      var value = decodeURIComponent(pair.substring(eqIdx + 1));

      // Support multiple values for same key as array
      if (params.hasOwnProperty(key)) {
        if (Array.isArray(params[key])) {
          params[key].push(value);
        } else {
          params[key] = [params[key], value];
        }
      } else {
        params[key] = value;
      }
    }

    return params;
  }

  /**
   * Try to match a path against all registered routes.
   * Returns the first matching route's handler along with extracted params.
   *
   * @param {string} path - The actual path to match
   * @returns {Object|null} { handler: Function, params: Object, route: string } or null
   */
  function matchRoute(path) {
    var normalizedPath = path.replace(/^\/+|\/+$/g, '') || '/';
    var routeKeys = Object.keys(routes);

    for (var i = 0; i < routeKeys.length; i++) {
      var pattern = routeKeys[i];
      var compiled = compileRoute(pattern);

      var testPath = normalizedPath === '/' ? '' : normalizedPath;
      var matches = compiled.regex.exec(testPath);

      if (matches) {
        var params = {};
        for (var j = 0; j < compiled.paramNames.length; j++) {
          params[compiled.paramNames[j]] = decodeURIComponent(matches[j + 1]);
        }

        return {
          handler: routes[pattern],
          params: params,
          route: pattern,
          originalPath: path
        };
      }
    }

    return null;
  }

  // ---------------------------------------------------------------------------
  // Hook Execution
  // ---------------------------------------------------------------------------

  /**
   * Execute all registered 'before' hooks sequentially.
   * If any hook returns false, navigation is cancelled.
   *
   * @param {string} to - Target path being navigated to
   * @param {string} from - Current path being navigated from
   * @param {Object} params - Route parameters for target route
   * @returns {Promise<boolean>} Resolve true to proceed, false to cancel
   */
  function runBeforeHooks(to, from, params) {
    return new Promise(function (resolve) {
      var index = 0;

      function next() {
        if (index >= beforeHooks.length) {
          resolve(true);
          return;
        }

        var hook = beforeHooks[index++];
        try {
          var result = hook(to, from, params);

          // Support both sync (return false) and async (return Promise)
          if (result === false) {
            resolve(false);
          } else if (result && typeof result.then === 'function') {
            result.then(function (proceed) {
              if (proceed === false) {
                resolve(false);
              } else {
                next();
              }
            }).catch(function (err) {
              console.error('[Router] Before hook error:', err);
              resolve(false);
            });
          } else {
            next();
          }
        } catch (e) {
          console.error('[Router] Before hook error:', e);
          resolve(false);
        }
      }

      next();
    });
  }

  /**
   * Execute all registered 'after' hooks after successful navigation.
   *
   * @param {string} to - Path navigated to
   * @param {string} from - Path navigated from
   * @param {Object} params - Route parameters
   */
  function runAfterHooks(to, from, params) {
    for (var i = 0; i < afterHooks.length; i++) {
      try {
        afterHooks[i](to, from, params);
      } catch (e) {
        console.error('[Router] After hook error:', e);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Core Navigation Logic
  // ---------------------------------------------------------------------------

  /**
   * Internal handler invoked when the hash changes.
   * Matches the new path against registered routes and executes the handler.
   */
  function _handleRouteChange() {
    var hash = window.location.hash;
    var parsed = parseHash(hash);
    var fromPath = currentRoute ? currentRoute.path : null;

    var matched = matchRoute(parsed.path);

    if (!matched) {
      if (notFoundHandler) {
        currentRoute = {
          path: parsed.path,
          params: parsed.params,
          route: null,
          handler: notFoundHandler,
          queryString: parsed.queryString
        };
        runBeforeHooks(parsed.path, fromPath, parsed.params).then(function (allowed) {
          if (allowed) {
            notFoundHandler(parsed.path, parsed.params);
            runAfterHooks(parsed.path, fromPath, parsed.params);
          }
        });
      } else if (defaultRoute && parsed.path !== defaultRoute) {
        navigate(defaultRoute, {}, true); // redirect silently
      } else {
        console.warn('[Router] No route matched for:', parsed.path);
      }
      return;
    }

    // Merge path params with query params
    var allParams = {};
    var keys = Object.keys(matched.params);
    for (var k = 0; k < keys.length; k++) {
      allParams[keys[k]] = matched.params[keys[k]];
    }
    var qKeys = Object.keys(parsed.params);
    for (var q = 0; q < qKeys.length; q++) {
      allParams[qKeys[q]] = parsed.params[qKeys[q]];
    }

    currentRoute = {
      path: parsed.path,
      params: allParams,
      route: matched.route,
      handler: matched.handler,
      queryString: parsed.queryString
    };

    runBeforeHooks(parsed.path, fromPath, allParams).then(function (allowed) {
      if (!allowed) return;

      try {
        matched.handler(allParams);
      } catch (e) {
        console.error('[Router] Handler error for', parsed.path, ':', e);
      }

      runAfterHooks(parsed.path, fromPath, allParams);

      // Push to history (unless this was a back/forward popstate)
      pushHistory(parsed.path, allParams);
    });
  }

  /**
   * Push a navigation entry onto the history stack.
   * @param {string} path
   * @param {Object} params
   */
  function pushHistory(path, params) {
    // Discard any forward history when navigating to a new page
    if (historyIndex < historyStack.length - 1) {
      historyStack = historyStack.slice(0, historyIndex + 1);
    }

    historyStack.push({
      path: path,
      params: params ? JSON.parse(JSON.stringify(params)) : {},
      timestamp: Date.now()
    });

    historyIndex = historyStack.length - 1;

    // Cap history size to prevent memory leaks
    var MAX_HISTORY = 50;
    if (historyStack.length > MAX_HISTORY) {
      historyStack.shift();
      historyIndex--;
    }
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {
    /**
     * Register a route handler for a given path pattern.
     *
     * @param {string} path - Route pattern (e.g., "/", "/word/:id", "/search/*query")
     * @param {Function} handler - Callback receiving extracted params object
     */
    register: function (path, handler) {
      if (typeof path !== 'string' || !path) {
        throw new Error('[Router] Route path must be a non-empty string');
      }
      if (typeof handler !== 'function') {
        throw new Error('[Router] Route handler must be a function');
      }

      // Normalize path
      var normalized = path.charAt(0) === '/' ? path : '/' + path;
      routes[normalized] = handler;
      return this; // allow chaining
    },

    /**
     * Programmatically navigate to a route.
     * Updates the browser hash which triggers _handleRouteChange.
     *
     * @param {string} path - Target path (e.g., "/word/42")
     * @param {Object} [params={}] - Additional query parameters to append
     * @param {boolean} [replace=false] - If true, replace current history entry instead of pushing
     */
    navigate: function (path, params, replace) {
      if (typeof path !== 'string') return;

      var normalized = path.charAt(0) === '/' ? path : '/' + path;
      var hash = '#' + (rootPath ? rootPath : '') + normalized;

      // Append query string from params
      if (params && typeof params === 'object' && Object.keys(params).length > 0) {
        var pairs = [];
        var keys = Object.keys(params);
        for (var i = 0; i < keys.length; i++) {
          pairs.push(encodeURIComponent(keys[i]) + '=' + encodeURIComponent(params[keys[i]]));
        }
        hash += '?' + pairs.join('&');
      }

      if (replace) {
        window.location.replace(hash);
      } else {
        window.location.hash = hash;
      }
    },

    /**
     * Navigate back in the application history stack.
     * Falls back to browser history.back() if no app history available.
     */
    back: function () {
      if (historyIndex > 0) {
        historyIndex--;
        var entry = historyStack[historyIndex];
        if (entry) {
          this.navigate(entry.path, entry.params, true);
          return;
        }
      }
      window.history.back();
    },

    /**
     * Navigate forward in the application history stack.
     */
    forward: function () {
      if (historyIndex < historyStack.length - 1) {
        historyIndex++;
        var entry = historyStack[historyIndex];
        if (entry) {
          this.navigate(entry.path, entry.params, true);
          return;
        }
      }
      window.history.forward();
    },

    /**
     * Get information about the currently active route.
     * @returns {Object|null} Current route info or null if no route active
     */
    getCurrentRoute: function () {
      if (!currentRoute) return null;
      return {
        path: currentRoute.path,
        params: currentRoute.params ? JSON.parse(JSON.stringify(currentRoute.params)) : {},
        route: currentRoute.route,
        queryString: currentRoute.queryString
      };
    },

    /**
     * Get the parameters for the currently active route.
     * Convenience shorthand for getCurrentRoute().params.
     * @returns {Object}
     */
    getCurrentParams: function () {
      return currentRoute && currentRoute.params
        ? JSON.parse(JSON.stringify(currentRoute.params))
        : {};
    },

    /**
     * Register a hook that runs before every navigation.
     * Return false from the hook to cancel navigation.
     * Return a Promise that resolves to false for async cancellation.
     *
     * @param {Function} hook - Function(to, from, params) => boolean|Promise<boolean>
     */
    beforeEach: function (hook) {
      if (typeof hook === 'function') {
        beforeHooks.push(hook);
      }
      return this;
    },

    /**
     * Remove a previously registered before hook.
     * @param {Function} hook - The exact same function reference
     */
    removeBeforeEach: function (hook) {
      var idx = beforeHooks.indexOf(hook);
      if (idx !== -1) {
        beforeHooks.splice(idx, 1);
      }
      return this;
    },

    /**
     * Register a hook that runs after every successful navigation.
     *
     * @param {Function} hook - Function(to, from, params)
     */
    afterEach: function (hook) {
      if (typeof hook === 'function') {
        afterHooks.push(hook);
      }
      return this;
    },

    /**
     * Remove a previously registered after hook.
     * @param {Function} hook
     */
    removeAfterEach: function (hook) {
      var idx = afterHooks.indexOf(hook);
      if (idx !== -1) {
        afterHooks.splice(idx, 1);
      }
      return this;
    },

    /**
     * Set the default route used when no route matches.
     * @param {string} path - Default fallback path
     */
    setDefaultRoute: function (path) {
      defaultRoute = path.charAt(0) === '/' ? path : '/' + path;
      return this;
    },

    /**
     * Set a custom handler for unmatched routes (404).
     * @param {Function} handler - Called with (path, params)
     */
    setNotFoundHandler: function (handler) {
      if (typeof handler === 'function') {
        notFoundHandler = handler;
      }
      return this;
    },

    /**
     * Set a base path prefix that gets stripped during matching.
     * Useful when the app is served from a subdirectory.
     * @param {string} basePath - Prefix like "/app"
     */
    setRoot: function (basePath) {
      rootPath = basePath.replace(/^\/+|\/+$/g, '');
      return this;
    },

    /**
     * Get the current root path prefix.
     * @returns {string}
     */
    getRoot: function () {
      return rootPath;
    },

    /**
     * Parse a hash string into structured route data.
     * Public utility for external use.
     *
     * @param {string} hash - The hash string to parse
     * @returns {Object} { path, queryString, params }
     */
    parsePath: function (hash) {
      return parseHash(hash || window.location.hash);
    },

    /**
     * Build a URL path from a route pattern and parameter values.
     * Inverse of parameter extraction.
     *
     * @param {string} pattern - Route pattern like "/word/:id"
     * @param {Object} params - Parameter values to fill in
     * @returns {string} Resolved path
     */
    buildPath: function (pattern, params) {
      if (!params || typeof params !== 'object') return pattern;

      var path = pattern;
      var keys = Object.keys(params);

      // Replace :param placeholders
      for (var i = 0; i < keys.length; i++) {
        var placeholder = ':' + keys[i];
        if (path.indexOf(placeholder) !== -1) {
          path = path.replace(placeholder, encodeURIComponent(String(params[keys[i]])));
        }
      }

      return path;
    },

    /**
     * Check whether a specific route has been registered.
     * @param {string} path - Route pattern
     * @returns {boolean}
     */
    hasRoute: function (path) {
      var normalized = path.charAt(0) === '/' ? path : '/' + path;
      return routes.hasOwnProperty(normalized);
    },

    /**
     * Get a list of all registered route patterns.
     * @returns {string[]}
     */
    getRegisteredRoutes: function () {
      return Object.keys(routes);
    },

    /**
     * Get the navigation history stack (for debugging/UI display).
     * @returns {Array}
     */
    getHistory: function () {
      return historyStack.slice();
    },

    /**
     * Clear the navigation history.
     */
    clearHistory: function () {
      historyStack = [];
      historyIndex = -1;
    },

    /**
     * Initialize the router. Starts listening for hash changes
     * and processes the initial hash on page load.
     *
     * Call this once after all routes have been registered.
     */
    init: function () {
      if (isInitialized) {
        console.warn('[Router] Already initialized');
        return this;
      }

      // Listen for hash changes
      window.addEventListener('hashchange', function () {
        _handleRouteChange();
      }, false);

      // Handle initial load
      var initialHash = window.location.hash;
      if (!initialHash || initialHash === '#') {
        // No hash set - use default route or stay at root
        if (defaultRoute && defaultRoute !== '/') {
          this.navigate(defaultRoute, {}, true);
        } else {
          _handleRouteChange();
        }
      } else {
        _handleRouteChange();
      }

      isInitialized = true;
      return this;
    },

    /**
     * Destroy the router and clean up event listeners.
     */
    destroy: function () {
      window.removeEventListener('hashchange', _handleRouteChange);
      routes = {};
      currentRoute = null;
      beforeHooks = [];
      afterHooks = [];
      historyStack = [];
      historyIndex = -1;
      isInitialized = false;
    },

    /**
     * Check if the router has been initialized.
     * @returns {boolean}
     */
    isReady: function () {
      return isInitialized;
    }
  };
})();
