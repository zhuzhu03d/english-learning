/**
 * ThemeManager - Theme Management System
 *
 * Manages application themes including light, dark, blue, green,
 * and high-contrast modes. Handles theme switching, persistence,
 * CSS custom property updates, and system preference detection.
 *
 * Supported themes:
 *   - light:    Default light theme with clean whites and grays
 *   - dark:     Dark theme for low-light environments
 *   - blue:     Blue-tinted professional theme
 *   - green:    Green-tinted nature-inspired theme
 *   - high-contrast: WCAG AAA compliant high contrast mode
 *
 * Usage:
 *   ThemeManager.init();
 *   ThemeManager.setTheme('dark');
 *   var current = ThemeManager.getCurrentTheme();
 *
 * @version 1.0.0
 */

var ThemeManager = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var STORAGE_KEY = 'theme';
  var DEFAULT_THEME = 'light';
  var SYSTEM_PREFERENCE_MEDIA = '(prefers-color-scheme: dark)';

  /**
   * Theme definitions with their CSS variable overrides.
   * Each theme defines a set of CSS custom properties that get applied
   * to the document root element when activated.
   */
  var THEME_DEFINITIONS = {
    light: {
      name: 'Light',
      nameZh: '\u660E\u8272\u4E3B\u9898',
      icon: '\u2600\uFE0F',
      cssVars: {
        '--bg-primary': '#ffffff',
        '--bg-secondary': '#f8f9fa',
        '--bg-tertiary': '#e9ecef',
        '--text-primary': '#212529',
        '--text-secondary': '#495057',
        '--text-light': '#6c757d',
        '--border-color': '#dee2e6',
        '--primary': '#4f46e5',
        '--primary-hover': '#4338ca',
        '--primary-light': '#e0e7ff',
        '--success': '#22c55e',
        '--warning': '#f59e0b',
        '--danger': '#ef4444',
        '--info': '#3b82f6',
        '--shadow-sm': '0 1px 2px rgba(0,0,0,0.05)',
        --shadow-md: '0 4px 6px rgba(0,0,0,0.07)',
        '--shadow-lg': '0 10px 15px rgba(0,0,0,0.1)',
        '--card-bg': '#ffffff',
        '--input-bg': '#ffffff',
        '--navbar-bg': '#ffffff',
        '--sidebar-bg': '#f8f9fa',
        '--modal-overlay': 'rgba(0,0,0,0.5)'
      }
    },

    dark: {
      name: 'Dark',
      nameZh: '\u6697\u8272\u4E3B\u9898',
      icon: '\uD83C\uDF19',
      cssVars: {
        '--bg-primary': '#1a1a2e',
        '--bg-secondary': '#16213e',
        '--bg-tertiary': '#0f3460',
        '--text-primary': '#eaeaea',
        '--text-secondary': '#b0b0b0',
        '--text-light': '#808080',
        '--border-color': '#2a2a4a',
        '--primary': '#6366f1',
        '--primary-hover': '#818cf8',
        '--primary-light': '#312e81',
        '--success': '#34d399',
        '--warning': '#fbbf24',
        '--danger': '#f87171',
        '--info': '#60a5fa',
        '--shadow-sm': '0 1px 2px rgba(0,0,0,0.3)',
        '--shadow-md': '0 4px 6px rgba(0,0,0,0.4)',
        '--shadow-lg': '0 10px 15px rgba(0,0,0,0.5)',
        '--card-bg': '#16213e',
        '--input-bg': '#0f3460',
        '--navbar-bg': '#16213e',
        '--sidebar-bg': '#1a1a2e',
        '--modal-overlay': 'rgba(0,0,0,0.7)'
      }
    },

    blue: {
      name: 'Blue',
      nameZh: '\u84DD\u8272\u4E3B\u9898',
      icon: '\uD83D\uDD35',
      cssVars: {
        '--bg-primary': '#f0f4ff',
        '--bg-secondary': '#e0e7ff',
        '--bg-tertiary': '#c7d2fe',
        '--text-primary': '#1e3a5f',
        '--text-secondary': '#3730a3',
        '--text-light': '#4f46e5',
        '--border-color': '#a5b4fc',
        '--primary': '#2563eb',
        '--primary-hover': '#1d4ed8',
        '--primary-light': '#dbeafe',
        '--success': '#059669',
        '--warning': '#d97706',
        '--danger': '#dc2626',
        '--info': '#0284c7',
        '--shadow-sm': '0 1px 2px rgba(37,99,235,0.08)',
        '--shadow-md': '0 4px 6px rgba(37,99,235,0.12)',
        '--shadow-lg': '0 10px 15px rgba(37,99,235,0.15)',
        '--card-bg': '#ffffff',
        '--input-bg': '#ffffff',
        '--navbar-bg': '#1e40af',
        '--sidebar-bg': '#eff6ff',
        '--modal-overlay': 'rgba(30,58,95,0.5)'
      }
    },

    green: {
      name: 'Green',
      nameZh: '\u7EFF\u8272\u4E3B\u9898',
      icon: '\uD83C\uDF3F',
      cssVars: {
        '--bg-primary': '#f0fdf4',
        '--bg-secondary': '#dcfce7',
        '--bg-tertiary': '#bbf7d0',
        '--text-primary': '#14532d',
        '--text-secondary': '#166534',
        '--text-light': '#15803d',
        '--border-color': '#86efac',
        '--primary': '#16a34a',
        '--primary-hover': '#15803d',
        '--primary-light': '#dcfce7',
        '--success': '#22c55e',
        '--warning': '#ca8a04',
        '--danger': '#dc2626',
        '--info': '#0891b2',
        '--shadow-sm': '0 1px 2px rgba(22,163,74,0.08)',
        --shadow-md: '0 4px 6px rgba(22,163,74,0.12)',
        --shadow-lg': '0 10px 15px rgba(22,163,74,0.15)',
        '--card-bg': '#ffffff',
        '--input-bg': '#ffffff',
        '--navbar-bg': '#166534',
        '--sidebar-bg': '#f0fdf4',
        '--modal-overlay': 'rgba(20,83,45,0.5)'
      }
    },

    'high-contrast': {
      name: 'High Contrast',
      nameZh: '\u9AD8\u5BF9\u6BD4\u5EA6',
      icon: '\uD83D\uDDE1\uFE0F',
      cssVars: {
        '--bg-primary': '#000000',
        '--bg-secondary': '#000000',
        '--bg-tertiary': '#1a1a1a',
        '--text-primary': '#ffffff',
        '--text-secondary': '#ffff00',
        '--text-light': '#00ffff',
        '--border-color': '#ffffff',
        '--primary': '#00ff00',
        '--primary-hover': '#00cc00',
        --primary-light: '#003300',
        '--success': '#00ff00',
        '--warning': '#ffff00',
        '--danger': '#ff0000',
        '--info': '#00ffff',
        '--shadow-sm': '0 0 0 2px #ffffff',
        '--shadow-md': '0 0 0 3px #ffffff',
        '--shadow-lg': '0 0 0 4px #ffffff',
        '--card-bg': '#000000',
        '--input-bg': '#000000',
        '--navbar-bg': '#000000',
        '--sidebar-bg': '#000000',
        '--modal-overlay': 'rgba(0,0,0,0.9)'
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var _currentTheme = DEFAULT_THEME;
  var _listeners = [];
  var _systemDarkListener = null;
  var _followSystemPreference = false;

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Apply CSS custom properties from a theme definition to the document root.
   * @param {Object} cssVars - Map of CSS variable name -> value
   */
  function applyCSSVariables(cssVars) {
    if (!document || !document.documentElement) return;

    var root = document.documentElement;
    var keys = Object.keys(cssVars);

    for (var i = 0; i < keys.length; i++) {
      root.style.setProperty(keys[i], cssVars[keys[i]]);
    }
  }

  /**
   * Remove all known CSS custom properties from the document root.
   */
  function clearCSSVariables() {
    if (!document || !document.documentElement) return;

    var root = document.documentElement;

    // Get all property names from any theme definition
    var sampleTheme = THEME_DEFINITIONS.light;
    if (!sampleTheme || !sampleTheme.cssVars) return;

    var keys = Object.keys(sampleTheme.cssVars);
    for (var i = 0; i < keys.length; i++) {
      root.style.removeProperty(keys[i]);
    }
  }

  /**
   * Update the data-theme attribute on the HTML element.
   * @param {string} themeName
   */
  function updateDataAttribute(themeName) {
    if (document && document.documentElement) {
      document.documentElement.setAttribute('data-theme', themeName);
    }

    // Also update body class
    if (document && document.body) {
      document.body.className = document.body.className
        .replace(/theme-\w+/g, '')
        .trim() + ' theme-' + themeName;
    }
  }

  /**
   * Notify all theme change listeners.
   * @param {string} newTheme
   * @param {string} oldTheme
   */
  function notifyListeners(newTheme, oldTheme) {
    for (var i = 0; i < _listeners.length; i++) {
      try {
        _listeners[i](newTheme, oldTheme);
      } catch (e) {
        console.error('[ThemeManager] Listener error:', e.message);
      }
    }
  }

  /**
   * Save theme preference to storage.
   * @param {string} theme
   */
  function saveToStorage(theme) {
    try {
      if (typeof Storage !== 'undefined') {
        Storage.set(STORAGE_KEY, theme);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem('el_theme', theme);
      }
    } catch (e) {
      console.warn('[ThemeManager] Failed to save theme:', e.message);
    }
  }

  /**
   * Load saved theme preference from storage.
   * @returns {string|null}
   */
  function loadFromStorage() {
    try {
      if (typeof Storage !== 'undefined') {
        return Storage.get(STORAGE_KEY);
      } else if (typeof localStorage !== 'undefined') {
        return localStorage.getItem('el_theme');
      }
    } catch (e) {
      // Ignore
    }
    return null;
  }

  /**
   * Detect the operating system's color scheme preference.
   * @returns {'light'|'dark'}
   */
  function detectSystemPreference() {
    try {
      if (window.matchMedia && window.matchMedia(SYSTEM_PREFERENCE_MEDIA).matches) {
        return 'dark';
      }
    } catch (e) {
      // Ignore
    }
    return 'light';
  }

  /**
   * Set up a listener for system color scheme changes.
   * When the user's OS switches between light/dark mode, we can
   * optionally follow that preference automatically.
   */
  function setupSystemListener() {
    if (!window.matchMedia) return;

    try {
      _systemDarkListener = window.matchMedia(SYSTEM_PREFERENCE_MEDIA);

      var handler = function (e) {
        if (_followSystemPreference) {
          setThemeInternal(e.matches ? 'dark' : 'light', true);
        }
      };

      // Modern browsers
      if (_systemDarkListener.addEventListener) {
        _systemDarkListener.addEventListener('change', handler);
      } else if (_systemDarkListener.addListener) {
        // Legacy Safari
        _systemDarkListener.addListener(handler);
      }
    } catch (e) {
      console.warn('[ThemeManager] System listener setup failed:', e.message);
    }
  }

  /**
   * Internal method to actually change the theme without extra checks.
   * @param {string} themeName
   * @param {boolean} [isAutoSwitch=false]
   */
  function setThemeInternal(themeName, isAutoSwitch) {
    isAutoSwitch = !!isAutoSwitch;

    var definition = THEME_DEFINITIONS[themeName];
    if (!definition) {
      console.warn('[ThemeManager] Unknown theme:', themeName, '- falling back to default');
      themeName = DEFAULT_THEME;
      definition = THEME_DEFINITIONS[themeName];
    }

    var oldTheme = _currentTheme;
    _currentTheme = themeName;

    // Apply the theme
    clearCSSVariables();
    if (definition && definition.cssVars) {
      applyCSSVariables(definition.cssVars);
    }
    updateDataAttribute(themeName);

    // Persist unless this was an automatic system switch
    if (!isAutoSwitch) {
      saveToStorage(themeName);
    }

    // Emit event if EventBus available
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit(EventBus.EVENTS.THEME_CHANGED, {
        theme: themeName,
        oldTheme: oldTheme,
        autoSwitch: isAutoSwitch
      });
    }

    notifyListeners(themeName, oldTheme);
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    /**
     * Initialize the theme manager.
     * Loads saved preference or detects system preference.
     *
     * @param {Object} [options={}]
     * @param {string} [options.theme] - Force a specific theme on init
     * @param {boolean} [options.followSystem=false] - Auto-follow OS dark mode
     * @returns {Object} This instance for chaining
     */
    init: function (options) {
      options = options || {};

      _followSystemPreference = !!options.followSystem;

      // Determine initial theme:
      // 1. Explicit option
      // 2. Saved preference
      // 3. System preference (if followSystem)
      // 4. Default

      var initialTheme = options.theme;

      if (!initialTheme) {
        initialTheme = loadFromStorage();
      }

      if (!initialTheme && _followSystemPreference) {
        initialTheme = detectSystemPreference();
      }

      // Validate it exists
      if (!THEME_DEFINITIONS[initialTheme]) {
        initialTheme = DEFAULT_THEME;
      }

      setThemeInternal(initialTheme, false);
      setupSystemListener();

      return this;
    },

    /**
     * Switch to a different theme.
     *
     * @param {string} themeName - One of: 'light', 'dark', 'blue', 'green', 'high-contrast'
     * @returns {boolean} True if theme changed successfully
     */
    setTheme: function (themeName) {
      if (typeof themeName !== 'string' || !themeName) {
        console.warn('[ThemeManager] Invalid theme name');
        return false;
      }

      themeName = themeName.toLowerCase().trim();

      if (!THEME_DEFINITIONS[themeName]) {
        console.warn('[ThemeManager] Unknown theme:', themeName);
        console.warn('[ThemeManager] Available themes:', Object.keys(THEME_DEFINITIONS).join(', '));
        return false;
      }

      // Disable system-following when manually switching
      _followSystemPreference = false;

      setThemeInternal(themeName, false);
      return true;
    },

    /**
     * Toggle between light and dark themes.
     * Convenience shortcut for common use case.
     *
     * @returns {string} The newly active theme name
     */
    toggleDarkMode: function () {
      var newTheme = _currentTheme === 'dark' ? 'light' : 'dark';
      _followSystemPreference = false;
      setThemeInternal(newTheme, false);

      if (typeof EventBus !== 'undefined' && EventBus.emit) {
        EventBus.emit(EventBus.EVENTS.DARK_MODE_TOGGLED, {
          isDark: newTheme === 'dark'
        });
      }

      return newTheme;
    },

    /**
     * Get the currently active theme name.
     * @returns {string}
     */
    getCurrentTheme: function () {
      return _currentTheme;
    },

    /**
     * Get the full definition object for the current theme.
     * @returns {Object|null}
     */
    getCurrentDefinition: function () {
      return THEME_DEFINITIONS[_currentTheme] || null;
    },

    /**
     * Get the definition object for any theme by name.
     * @param {string} themeName
     * @returns {Object|null}
     */
    getThemeDefinition: function (themeName) {
      return THEME_DEFINITIONS[themeName] || null;
    },

    /**
     * Get a list of all available theme names.
     * @returns {string[]}
     */
    getAvailableThemes: function () {
      return Object.keys(THEME_DEFINITIONS);
    },

    /**
     * Check whether the current theme is a dark variant.
     * @returns {boolean}
     */
    isDarkMode: function () {
      return _currentTheme === 'dark' || _currentTheme === 'high-contrast';
    },

    /**
     * Check if we are currently following the system color scheme preference.
     * @returns {boolean}
     */
    isFollowingSystem: function () {
      return _followSystemPreference;
    },

    /**
     * Enable or disable automatic following of the OS color scheme.
     * When enabled, the theme will switch between light/dark as the OS setting changes.
     *
     * @param {boolean} follow
     */
    setFollowSystem: function (follow) {
      _followSystemPreference = !!follow;

      if (_followSystemPreference) {
        var systemPref = detectSystemPreference();
        setThemeInternal(systemPref, true);
      }
    },

    /**
     * Subscribe to theme change events.
     * Callback receives (newThemeName, oldThemeName).
     *
     * @param {Function} callback
     * @returns {Function} Unsubscribe function
     */
    onChange: function (callback) {
      if (typeof callback !== 'function') {
        throw new Error('[ThemeManager] onChange requires a function callback');
      }
      _listeners.push(callback);

      var self = this;
      return function () {
        var idx = _listeners.indexOf(callback);
        if (idx !== -1) {
          _listeners.splice(idx, 1);
        }
      };
    },

    /**
     * Remove a previously registered listener.
     * @param {Function} callback
     */
    offChange: function (callback) {
      var idx = _listeners.indexOf(callback);
      if (idx !== -1) {
        _listeners.splice(idx, 1);
      }
    },

    /**
     * Get a specific CSS variable value from the current theme.
     * Useful for programmatic access to theme colors.
     *
     * @param {string} varName - CSS variable name (e.g., '--primary')
     * @returns {string|null}
     */
    getCSSVar: function (varName) {
      if (!varName || typeof varName !== 'string') return null;

      var def = THEME_DEFINITIONS[_currentTheme];
      if (def && def.cssVars && def.cssVars.hasOwnProperty(varName)) {
        return def.cssVars[varName];
      }

      // Fall back to computed style from DOM
      if (document && document.documentElement) {
        var computed = getComputedStyle(document.documentElement);
        return computed.getPropertyValue(varName).trim() || null;
      }

      return null;
    },

    /**
     * Get all CSS variables for the current theme as an object.
     * @returns {Object}
     */
    getAllCSSVars: function () {
      var def = THEME_DEFINITIONS[_currentTheme];
      if (def && def.cssVars) {
        var copy = {};
        var keys = Object.keys(def.cssVars);
        for (var i = 0; i < keys.length; i++) {
          copy[keys[i]] = def.cssVars[keys[i]];
        }
        return copy;
      }
      return {};
    },

    /**
     * Register a custom theme definition at runtime.
     * Allows plugins or extensions to add new themes.
     *
     * @param {string} name - Unique theme identifier
     * @param {Object} definition - Theme definition object with name, icon, cssVars
     * @returns {boolean} True if registration succeeded
     */
    registerTheme: function (name, definition) {
      if (!name || typeof name !== 'string') {
        throw new Error('[ThemeManager] Theme name must be a non-empty string');
      }
      if (!definition || typeof definition !== 'object') {
        throw new Error('[ThemeManager] Theme definition must be an object');
      }
      if (THEME_DEFINITIONS[name]) {
        console.warn('[ThemeManager] Overwriting existing theme:', name);
      }

      THEME_DEFINITIONS[name] = {
        name: definition.name || name,
        nameZh: definition.nameZh || name,
        icon: definition.icon || '\u26A1',
        cssVars: definition.cssVars || {}
      };

      return true;
    },

    /**
     * Get the display name for a theme in the current locale.
     * @param {string} [themeName] - Defaults to current theme
     * @returns {string}
     */
    getDisplayName: function (themeName) {
      themeName = themeName || _currentTheme;
      var def = THEME_DEFINITIONS[themeName];

      if (!def) return themeName;

      // Return Chinese name if I18n locale is zh, otherwise English
      if (typeof I18n !== 'undefined' && I18n.getLocale && I18n.getLocale() === 'zh') {
        return def.nameZh || def.name;
      }

      return def.name;
    },

    /**
     * Get the icon/emoji for a theme.
     * @param {string} [themeName]
     * @returns {string}
     */
    getIcon: function (themeName) {
      themeName = themeName || _currentTheme;
      var def = THEME_DEFINITIONS[themeName];
      return (def && def.icon) || '\u26A1';
    },

    /**
     * Destroy the theme manager and clean up listeners.
     */
    destroy: function () {
      _listeners = [];
      _followSystemPreference = false;

      if (_systemDarkListener) {
        try {
          if (_systemDarkListener.removeEventListener) {
            // Cannot easily remove anonymous listener; just null out reference
          }
        } catch (e) {}
        _systemDarkListener = null;
      }

      clearCSSVariables();

      if (document && document.documentElement) {
        document.documentElement.removeAttribute('data-theme');
      }
    }
  };
})();
