/**
 * Bridge - Integration Layer between Modular Infrastructure and Legacy app.js
 *
 * This module initializes the new architecture (AppState, EventBus, I18n,
 * Router, Storage) and creates bridges to the legacy app.js global functions.
 *
 * Strategy:
 *   - New modules are loaded BEFORE app.js and initialized here
 *   - app.js continues to work with its own state/loadState/saveState
 *   - EventBus fires on key events (XP change, level up, navigation)
 *   - I18n is initialized for future use
 *   - All bridges use feature detection to be safe if a module is missing
 *
 * @version 1.0.0
 */

(function () {
  'use strict';

  var _initialized = false;

  // ---------------------------------------------------------------------------
  // Initialize Infrastructure Modules
  // ---------------------------------------------------------------------------

  /**
   * Initialize all available infrastructure modules.
   * Called once on DOMContentLoaded (before app.js initApp).
   */
  function initInfrastructure() {
    if (_initialized) return;

    // 1. Initialize Storage
    if (typeof Storage !== 'undefined' && Storage.cleanup) {
      try {
        Storage.cleanup(); // Remove expired entries on startup
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    // 2. Initialize I18n
    if (typeof I18n !== 'undefined' && I18n.init) {
      try {
        I18n.init({ locale: detectLocale() });
      } catch (e) {
        console.warn('[Bridge] I18n init failed:', e.message);
      }
    }

    // 3. Initialize AppState
    if (typeof AppState !== 'undefined' && AppState.init) {
      try {
        AppState.init({
          xp: 0,
          level: 1,
          streak: 0,
          darkMode: false,
          language: detectLocale()
        });
      } catch (e) {
        console.warn('[Bridge] AppState init failed:', e.message);
      }
    }

    // 4. Initialize Router (make global for future use)
    if (typeof AppRouter !== 'undefined' && AppRouter.init) {
      try {
        window.modularRouter = AppRouter;
      } catch (e) {
        // Ignore
      }
    }

    _initialized = true;
  }

  /**
   * Detect user's preferred locale from storage or browser.
   * @returns {string} 'zh' or 'en'
   */
  function detectLocale() {
    // Check saved preference
    try {
      if (typeof Storage !== 'undefined') {
        var saved = Storage.get('locale');
        if (saved === 'zh' || saved === 'en') return saved;
      }
    } catch (e) {
      // Ignore
    }

    // Check browser language
    try {
      var lang = (navigator.language || navigator.userLanguage || '').toLowerCase();
      if (lang.indexOf('zh') !== -1) return 'zh';
      if (lang.indexOf('en') !== -1) return 'en';
    } catch (e) {
      // Ignore
    }

    return 'zh'; // Default
  }

  // ---------------------------------------------------------------------------
  // Post-app.js Bridge Setup
  // ---------------------------------------------------------------------------

  /**
   * After app.js has loaded and initialized, set up event bridges.
   * This patches into app.js's global functions to emit EventBus events.
   */
  function setupEventBridges() {
    if (typeof EventBus === 'undefined') return;

    // Bridge: saveState -> sync to AppState
    var _origSaveState = window.saveState;
    if (typeof _origSaveState === 'function' && typeof AppState !== 'undefined') {
      window.saveState = function () {
        _origSaveState();
        // Sync key metrics to AppState for new modules to read
        try {
          if (typeof state !== 'undefined' && state) {
            AppState.update({
              xp: state.xp,
              level: state.level,
              streak: state.streak
            });
          }
        } catch (e) {
          // Don't break saveState on bridge errors
        }
      };
    }

    // Bridge: addXP -> emit XP_GAINED event
    var _origAddXP = window.addXP;
    if (typeof _origAddXP === 'function') {
      window.addXP = function (amount) {
        var oldLevel = (typeof state !== 'undefined' && state) ? state.level : 0;
        _origAddXP(amount);
        try {
          EventBus.emit(EventBus.EVENTS.XP_GAINED, { amount: amount });
          if (typeof state !== 'undefined' && state && state.level > oldLevel) {
            EventBus.emit(EventBus.EVENTS.LEVEL_UP, {
              level: state.level,
              oldLevel: oldLevel
            });
          }
        } catch (e) {
          // Don't break addXP on event errors
        }
      };
    }

    // Bridge: navigateTo -> emit NAVIGATION event
    var _origNavigate = window.navigateTo;
    if (typeof _origNavigate === 'function') {
      window.navigateTo = function (pageId) {
        _origNavigate(pageId);
        try {
          EventBus.emit(EventBus.EVENTS.NAVIGATION, { page: pageId });
        } catch (e) {
          // Don't break navigation on event errors
        }
      };
    }

    // Bridge: showToast -> emit TOAST_SHOWN event
    var _origShowToast = window.showToast;
    if (typeof _origShowToast === 'function') {
      window.showToast = function (message, type) {
        _origShowToast(message, type);
        try {
          EventBus.emit(EventBus.EVENTS.TOAST_SHOWN, { message: message, type: type });
        } catch (e) {
          // Ignore
        }
      };
    }
  }

  // ---------------------------------------------------------------------------
  // Global Helpers for New Modules
  // ---------------------------------------------------------------------------

  /**
   * Get the current app state (bridged from app.js's state variable).
   * Safe to call from new modules.
   * @returns {Object|null}
   */
  window.getAppState = function () {
    if (typeof state !== 'undefined' && state) {
      return state;
    }
    if (typeof AppState !== 'undefined' && AppState.isInitialized()) {
      return AppState.getAll();
    }
    return null;
  };

  /**
   * Get the current user's XP level (bridged).
   * @returns {number}
   */
  window.getAppLevel = function () {
    if (typeof state !== 'undefined' && state) return state.level || 1;
    if (typeof AppState !== 'undefined') return AppState.get('level', 1);
    return 1;
  };

  /**
   * Translate a key using the I18n system.
   * Falls back to the raw key if I18n is not available.
   * @param {string} key
   * @param {Object} [params]
   * @returns {string}
   */
  window.t = function (key, params) {
    if (typeof I18n !== 'undefined' && I18n.t) {
      return I18n.t(key, params);
    }
    return key;
  };

  /**
   * Check if a new infrastructure module is available.
   * @param {string} name - 'EventBus', 'AppState', 'I18n', 'Router', 'Storage'
   * @returns {boolean}
   */
  window.hasModule = function (name) {
    switch (name) {
      case 'EventBus': return typeof EventBus !== 'undefined';
      case 'AppState': return typeof AppState !== 'undefined' && AppState.isInitialized();
      case 'I18n': return typeof I18n !== 'undefined' && I18n.getLocale;
      case 'Router': return typeof AppRouter !== 'undefined';
      case 'Storage': return typeof Storage !== 'undefined';
      default: return false;
    }
  };

  // ---------------------------------------------------------------------------
  // Bootstrap
  // ---------------------------------------------------------------------------

  // Initialize infrastructure immediately (before app.js loads)
  initInfrastructure();

  // Set up bridges after app.js has finished loading
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      // Wait for app.js to finish its initApp
      setTimeout(setupEventBridges, 100);
    });
  } else {
    // DOM already ready (script loaded at end of body)
    setTimeout(setupEventBridges, 100);
  }

})();
