/**
 * Helpers - General Utility Functions
 *
 * A collection of commonly used utility functions for the English
 * Learning application. Provides debounce, throttle, deep cloning,
 * date formatting, DOM manipulation helpers, and more.
 *
 * All functions are pure (no side effects) unless noted.
 *
 * Usage:
 *   var debounced = Helpers.debounce(function() { ... }, 300);
 *   var cloned = Helpers.deepCopy(obj);
 *   var id = Helpers.generateId('word_');
 *
 * @version 1.0.0
 */

var Helpers = (function () {
  'use strict';

  // ==========================================================================
  // Function Utilities: Debounce & Throttle
  // ==========================================================================

  /**
   * Create a debounced version of a function that delays invocation
   * until after `wait` milliseconds have elapsed since the last call.
   * Useful for search inputs, window resize handlers, etc.
   *
   * @param {Function} func - The function to debounce
   * @param {number} wait - Delay in milliseconds
   * @param {boolean} [immediate=false] - Trigger on leading edge instead of trailing
   * @returns {Function} Debounced function with .cancel() method
   */
  function debounce(func, wait, immediate) {
    if (typeof func !== 'function') throw new Error('debounce requires a function');
    wait = Math.max(0, Number(wait) || 0);

    var timeoutId = null;
    var lastArgs = null;
    var lastThis = null;

    var debounced = function () {
      lastArgs = arguments;
      lastThis = this;

      var later = function () {
        timeoutId = null;
        if (!immediate) {
          func.apply(lastThis, lastArgs);
        }
      };

      var callNow = immediate && !timeoutId;

      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(later, wait);

      if (callNow) {
        func.apply(lastThis, lastArgs);
      }
    };

    /**
     * Cancel any pending execution.
     */
    debounced.cancel = function () {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    return debounced;
  }

  /**
   * Create a throttled version of a function that invokes at most once
   * per `limit` milliseconds. The first call executes immediately,
   * subsequent calls within the limit are ignored.
   *
   * @param {Function} func - The function to throttle
   * @param {number} limit - Minimum interval between calls in ms
   * @returns {Function} Throttled function
   */
  function throttle(func, limit) {
    if (typeof func !== 'function') throw new Error('throttle requires a function');
    limit = Math.max(0, Number(limit) || 0);

    var lastCallTime = 0;
    var lastArgs = null;
    var lastThis = null;
    var timeoutId = null;

    return function () {
      var now = Date.now();
      var remaining = limit - (now - lastCallTime);

      lastArgs = arguments;
      lastThis = this;

      if (remaining <= 0) {
        // Enough time has passed, execute immediately
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        lastCallTime = now;
        func.apply(lastThis, lastArgs);
      } else if (!timeoutId) {
        // Schedule execution for when the limit expires
        timeoutId = setTimeout(function () {
          lastCallTime = Date.now();
          timeoutId = null;
          func.apply(lastThis, lastArgs);
        }, remaining);
      }
    };
  }

  // ==========================================================================
  // Object/Array Utilities
  // ==========================================================================

  /**
   * Deep clone a value using JSON serialization.
   * Handles plain objects, arrays, primitives. Does NOT handle:
   * functions, Dates, RegExps, Maps, Sets, circular references.
   *
   * @param {*} value - Value to clone
   * @returns {*} Cloned value
   */
  function deepClone(value) {
    if (value === null || typeof value !== 'object') return value;

    try {
      return JSON.parse(JSON.stringify(value));
    } catch (e) {
      console.warn('[Helpers] deepClone failed:', e.message);
      return value; // Return original on failure
    }
  }

  /**
   * Shallow merge of multiple objects into a target.
   * Later objects overwrite earlier ones for same keys.
   *
   * @param {Object} target - Target object (mutated)
   * @param {...Object} sources - Source objects
   * @returns {Object} The target object
   */
  function merge(target) {
    for (var i = 1; i < arguments.length; i++) {
      var source = arguments[i];
      if (source && typeof source === 'object') {
        var keys = Object.keys(source);
        for (var j = 0; j < keys.length; j++) {
          target[keys[j]] = source[keys[j]];
        }
      }
    }
    return target;
  }

  /**
   * Pick specific properties from an object.
   *
   * @param {Object} obj - Source object
   * @param {string[]} keys - Keys to pick
   * @returns {Object} New object with only picked keys
   */
  function pick(obj, keys) {
    if (!obj || typeof obj !== 'object') return {};
    var result = {};
    for (var i = 0; i < keys.length; i++) {
      if (obj.hasOwnProperty(keys[i])) {
        result[keys[i]] = obj[keys[i]];
      }
    }
    return result;
  }

  /**
   * Omit specific properties from an object.
   *
   * @param {Object} obj - Source object
   * @param {string[]} keys - Keys to omit
   * @returns {Object} New object without omitted keys
   */
  function omit(obj, keys) {
    if (!obj || typeof obj !== 'object') return {};
    var result = {};
    var omitSet = {};
    for (var i = 0; i < keys.length; i++) omitSet[keys[i]] = true;

    var allKeys = Object.keys(obj);
    for (var j = 0; j < allKeys.length; j++) {
      if (!omitSet[allKeys[j]]) {
        result[allKeys[j]] = obj[allKeys[j]];
      }
    }
    return result;
  }

  /**
   * Check if two values are deeply equal.
   * @param {*} a
   * @param {*} b
   * @returns {boolean}
   */
  function deepEqual(a, b) {
    if (a === b) return true;
    if (a === null || b === null || typeof a !== typeof b) return false;
    if (typeof a !== 'object') return false;

    var keysA = Object.keys(a);
    var keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;

    for (var i = 0; i < keysA.length; i++) {
      if (!deepEqual(a[keysA[i]], b[keysA[i]])) return false;
    }
    return true;
  }

  /**
   * Group array items by a key or key function.
   *
   * @param {Array} arr
   * @param {string|Function} key
   * @returns {Object} Key -> Array mapping
   */
  function groupBy(arr, key) {
    if (!Array.isArray(arr)) return {};

    var result = {};
    var getKey = typeof key === 'function' ? key : function (item) { return item[key]; };

    for (var i = 0; i < arr.length; i++) {
      var k = getKey(arr[i]);
      if (!result[k]) result[k] = [];
      result[k].push(arr[i]);
    }

    return result;
  }

  /**
   * Shuffle an array in place (Fisher-Yates).
   * @param {Array} arr
   * @returns {Array} The same array, shuffled
   */
  function shuffle(arr) {
    if (!Array.isArray(arr)) return arr;

    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }

    return arr;
  }

  /**
   * Sample N random items from an array without replacement.
   * @param {Array} arr
   * @param {number} count
   * @returns {Array}
   */
  function sample(arr, count) {
    if (!Array.isArray(arr)) return [];
    count = Math.min(count || 1, arr.length);

    var copy = arr.slice();
    var result = [];

    for (var i = 0; i < count; i++) {
      var idx = Math.floor(Math.random() * copy.length);
      result.push(copy.splice(idx, 1)[0]);
    }

    return result;
  }

  // ==========================================================================
  // String Utilities
  // ==========================================================================

  /**
   * Generate a unique ID string with optional prefix.
   *
   * @param {string} [prefix='id'] - ID prefix
   * @returns {string}
   */
  function generateId(prefix) {
    prefix = prefix || 'id';
    return prefix + '_' + Date.now().toString(36) + '_' +
           Math.random().toString(36).substr(2, 8);
  }

  /**
   * Capitalize the first letter of a string.
   * @param {string} str
   * @returns {string}
   */
  function capitalize(str) {
    if (!str || typeof str !== 'string') return '';
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  /**
   * Convert camelCase to kebab-case.
   * @param {string} str
   * @returns {string}
   */
  function camelToKebab(str) {
    return str.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  }

  /**
   * Convert kebab-case to camelCase.
   * @param {string} str
   * @returns {string}
   */
  function kebabToCamel(str) {
    return str.replace(/-([a-z])/g, function (g) { return g[1].toUpperCase(); });
  }

  /**
   * Truncate a string to max length, adding ellipsis if needed.
   * @param {string} str
   * @param {number} maxLength
   * @returns {string}
   */
  function truncate(str, maxLength) {
    if (!str || str.length <= maxLength) return str || '';
    return str.substring(0, maxLength - 3) + '...';
  }

  /**
   * Simple pluralization helper.
   * @param {number} count
   * @param {string} singular
   * @param {string} [plural]
   * @returns {string}
   */
  function pluralize(count, singular, plural) {
    if (count === 1) return singular;
    return plural || (singular + 's');
  }

  /**
   * Escape HTML special characters to prevent XSS.
   * @param {string} str
   * @returns {string}
   */
  function escapeHTML(str) {
    if (!str) return '';
    var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return str.replace(/[&<>"']/g, function (c) { return map[c]; });
  }

  /**
   * Fuzzy match a query against a text string.
   * Returns true if all characters from query appear in order in text.
   *
   * @param {string} text - Text to search within
   * @param {string} query - Query characters to find
   * @returns {boolean}
   */
  function fuzzyMatch(text, query) {
    if (!text || !query) return false;
    text = text.toLowerCase();
    query = query.toLowerCase();

    var qi = 0;
    for (var ti = 0; ti < text.length && qi < query.length; ti++) {
      if (text[ti] === query[qi]) qi++;
    }

    return qi === query.length;
  }

  // ==========================================================================
  // Date/Time Utilities
  // ==========================================================================

  /**
   * Format a date into a human-readable relative string.
   * e.g., "just now", "5 minutes ago", "2 days ago"
   *
   * @param {Date|string|number} date
   * @returns {string}
   */
  function timeAgo(date) {
    if (!(date instanceof Date)) date = new Date(date);
    if (isNaN(date.getTime())) return '';

    var seconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (seconds < 5) return '\u521A\u521A';
    if (seconds < 60) return seconds + ' \u79D2\u524D';
    if (seconds < 3600) return Math.floor(seconds / 60) + ' \u5206\u949F\u524D';
    if (seconds < 86400) return Math.floor(seconds / 3600) + ' \u5C0F\u65F6\u524D';
    if (seconds < 2592000) return Math.floor(seconds / 86400) + ' \u5929\u524D';
    if (seconds < 31536000) return Math.floor(seconds / 2592000) + '\u4E2A\u6708\u524D';

    return Math.floor(seconds / 31536000) + ' \u5E74\u524D';
  }

  /**
   * Format a duration in milliseconds to readable format.
   * @param {number} ms
   * @param {boolean} [showMs=false]
   * @returns {string}
   */
  function formatDuration(ms, showMs) {
    ms = Math.abs(Number(ms) || 0);

    if (ms < 1000) return showMs ? ms + 'ms' : '< 1s';

    var totalSeconds = Math.floor(ms / 1000);
    var hours = Math.floor(totalSeconds / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;

    var parts = [];
    if (hours > 0) parts.push(hours + 'h');
    if (minutes > 0) parts.push(minutes + 'm');
    parts.push(seconds + 's');

    return parts.join(' ');
  }

  /**
   * Get today's date as YYYY-MM-DD string.
   * @returns {string}
   */
  function getTodayString() {
    var d = new Date();
    return d.getFullYear() + '-' +
           String(d.getMonth() + 1).padStart(2, '0') + '-' +
           String(d.getDate()).padStart(2, '0');
  }

  // ==========================================================================
  // DOM Utilities
  // ==========================================================================

  /**
   * Query selector shorthand. Returns first matching element.
   * @param {string} selector
   * @param {Element} [context=document]
   * @returns {Element|null}
   */
  function $(selector, context) {
    return (context || document).querySelector(selector);
  }

  /**
   * Query selector all shorthand. Returns array of elements.
   * @param {string} selector
   * @param {Element} [context=document]
   * @returns {Element[]}
   */
  function $$(selector, context) {
    var nodes = (context || document).querySelectorAll(selector);
    return Array.prototype.slice.call(nodes);
  }

  /**
   * Create a DOM element with attributes and children.
   *
   * @param {string} tag - HTML tag name
   * @param {Object} [attrs={}] - Attributes to set
   * @param {...(string|Element)} children - Child nodes or text content
   * @returns {Element}
   */
  function createElement(tag, attrs) {
    var el = document.createElement(tag);

    if (attrs && typeof attrs === 'object') {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];

        if (k === 'style' && typeof attrs[k] === 'object') {
          var styleKeys = Object.keys(attrs[k]);
          for (var s = 0; s < styleKeys.length; s++) {
            el.style[styleKeys[s]] = attrs[k][styleKeys[s]];
          }
        } else if (k === 'className' || k === 'class') {
          el.className = attrs[k];
        } else if (k === 'dataset' && typeof attrs[k] === 'object') {
          var dataKeys = Object.keys(attrs[k]);
          for (var d = 0; d < dataKeys.length; d++) {
            el.dataset[dataKeys[d]] = attrs[k][dataKeys[d]];
          }
        } else if (k.indexOf('on') === 0 && typeof attrs[k] === 'function') {
          el.addEventListener(k.substring(2).toLowerCase(), attrs[k]);
        } else {
          el.setAttribute(k, attrs[k]);
        }
      }
    }

    // Append children (arguments after attrs)
    for (var c = 2; c < arguments.length; c++) {
      var child = arguments[c];
      if (child == null) continue;

      if (typeof child === 'string' || typeof child === 'number') {
        el.appendChild(document.createTextNode(String(child)));
      } else if (child instanceof Element || child instanceof Node) {
        el.appendChild(child);
      } else if (Array.isArray(child)) {
        for (var j = 0; j < child.length; j++) {
          if (typeof child[j] === 'string') {
            el.appendChild(document.createTextNode(child[j]));
          } else if (child[j] instanceof Element) {
            el.appendChild(child[j]);
          }
        }
      }
    }

    return el;
  }

  /**
   * Add one or more CSS classes to an element.
   * @param {Element} el
   * @param {...string} classNames
   */
  function addClass(el) {
    if (!el) return;
    for (var i = 1; i < arguments.length; i++) {
      if (arguments[i]) el.classList.add(arguments[i]);
    }
  }

  /**
   * Remove one or more CSS classes from an element.
   * @param {Element} el
   * @param {...string} classNames
   */
  function removeClass(el) {
    if (!el) return;
    for (var i = 1; i < arguments.length; i++) {
      if (arguments[i]) el.classList.remove(arguments[i]);
    }
  }

  /**
   * Toggle a CSS class on an element.
   * @param {Element} el
   * @param {string} className
   * @param {boolean} [force]
   * @returns {boolean}
   */
  function toggleClass(el, className, force) {
    if (!el) return false;
    if (force !== undefined) {
      el.classList.toggle(className, force);
    } else {
      el.classList.toggle(className);
    }
    return el.classList.contains(className);
  }

  /**
   * Check if element has a class.
   * @param {Element} el
   * @param {string} className
   * @returns {boolean}
   */
  function hasClass(el, className) {
    return el ? el.classList.contains(className) : false;
  }

  /**
   * Smooth scroll an element into view.
   * @param {Element|string} target - Element or selector
   * @param {Object} [options]
   */
  function scrollTo(target, options) {
    options = options || {};
    var el = typeof target === 'string' ? $(target) : target;
    if (!el) return;

    el.scrollIntoView({
      behavior: options.behavior || 'smooth',
      block: options.block || 'start',
      inline: options.inline || 'nearest'
    });
  }

  // ==========================================================================
  // Number Utilities
  // ==========================================================================

  /**
   * Clamp a number between min and max bounds.
   * @param {number} value
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function clamp(value, min, max) {
    value = Number(value);
    if (isNaN(value)) return min;
    return Math.min(max, Math.max(min, value));
  }

  /**
   * Round a number to specified decimal places.
   * @param {number} num
   * @param {number} [decimals=2]
   * @returns {number}
   */
  function roundTo(num, decimals) {
    decimals = decimals || 2;
    var factor = Math.pow(10, decimals);
    return Math.round(num * factor) / factor;
  }

  /**
   * Generate a random integer between min and max (inclusive).
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function randomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Linear interpolation between two values.
   * @param {number} a - Start value
   * @param {number} b - End value
   * @param {number} t - Interpolation factor (0-1)
   * @returns {number}
   */
  function lerp(a, b, t) {
    t = clamp(t, 0, 1);
    return a + (b - a) * t;
  }

  /**
   * Map a value from one range to another.
   * @param {number} value
   * @param {number} inMin
   * @param {number} inMax
   * @param {number} outMin
   * @param {number} outMax
   * @returns {number}
   */
  function mapRange(value, inMin, inMax, outMin, outMax) {
    return ((value - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
  }

  // ==========================================================================
  // Async Utilities
  // ==========================================================================

  /**
   * Sleep/delay for a given number of milliseconds.
   * @param {number} ms
   * @returns {Promise<void>}
   */
  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  /**
   * Execute a promise with a timeout.
   * Rejects if the promise doesn't resolve within the time limit.
   *
   * @param {Promise} promise
   * @param {number} ms - Timeout in milliseconds
   * @returns {Promise}
   */
  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        setTimeout(function () {
          reject(new Error('Operation timed out after ' + ms + 'ms'));
        }, ms);
      })
    ]);
  }

  // ==========================================================================
  // Public API
  // ==========================================================================

  return {
    // Function utilities
    debounce: debounce,
    throttle: throttle,

    // Object/array utilities
    deepClone: deepClone,
    merge: merge,
    pick: pick,
    omit: omit,
    deepEqual: deepEqual,
    groupBy: groupBy,
    shuffle: shuffle,
    sample: sample,

    // String utilities
    generateId: generateId,
    capitalize: capitalize,
    camelToKebab: camelToKebab,
    kebabToCamel: kebabToCamel,
    truncate: truncate,
    pluralize: pluralize,
    escapeHTML: escapeHTML,
    fuzzyMatch: fuzzyMatch,

    // Date/time utilities
    timeAgo: timeAgo,
    formatDuration: formatDuration,
    getTodayString: getTodayString,

    // DOM utilities
    $: $,
    $$: $$,
    createElement: createElement,
    addClass: addClass,
    removeClass: removeClass,
    toggleClass: toggleClass,
    hasClass: hasClass,
    scrollTo: scrollTo,

    // Number utilities
    clamp: clamp,
    roundTo: roundTo,
    randomInt: randomInt,
    lerp: lerp,
    mapRange: mapRange,

    // Async utilities
    sleep: sleep,
    withTimeout: withTimeout
  };
})();
