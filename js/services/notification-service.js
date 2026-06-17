/**
 * NotificationService - Notification Management
 *
 * Handles in-app notifications, toast messages, system notifications,
 * and notification preferences. Provides a unified interface for all
 * user-facing alerts and announcements.
 *
 * Features:
 *   - Toast notifications (auto-dismissing, stacked)
 *   - Modal dialogs (confirm/alert/prompt)
 *   - System push notifications (with permission management)
 *   - Notification history
 *   - Priority levels (info, success, warning, error)
 *   - Customizable positioning and duration
 *
 * Usage:
 *   NotificationService.toast('Saved successfully', 'success');
 *   NotificationService.confirm('Delete this item?').then(function(ok) { ... });
 *
 * @version 1.0.0
 */

var NotificationService = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var DEFAULT_DURATION = 4000;       // ms before auto-dismiss
  var MAX_VISIBLE_TOASTS = 5;        // Max toasts shown simultaneously
  var ANIMATION_DURATION = 300;      // CSS transition duration (ms)
  var TOAST_POSITION = 'top-right';  // Default position

  var POSITIONS = ['top-left', 'top-center', 'top-right',
                   'bottom-left', 'bottom-center', 'bottom-right'];

  var TYPES = ['info', 'success', 'warning', 'error'];

  /**
   * Icon mappings for each notification type.
   */
  var TYPE_ICONS = {
    info: '\u2139\uFE0F',
    success: '\u2705',
    warning: '\u26A0\uFE0F',
    error: '\u274C'
  };

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var _container = null;            // DOM container for toasts
  var _activeToasts = [];           // Currently visible toast elements
  var _history = [];                // Dismissed notification history
  var _listeners = {};
  var _isInitialized = false;
  var _defaultDuration = DEFAULT_DURATION;
  var _defaultPosition = TOAST_POSITION;
  var _soundEnabled = true;

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Ensure the toast container element exists in the DOM.
   */
  function ensureContainer() {
    if (_container && document.body.contains(_container)) return;

    _container = document.getElementById('notification-container');

    if (!_container) {
      _container = document.createElement('div');
      _container.id = 'notification-container';
      _container.setAttribute('role', 'status');
      _container.setAttribute('aria-live', 'polite');
      _container.setAttribute('aria-atomic', 'false');

      Object.assign(_container.style, {
        position: 'fixed',
        zIndex: '10000',
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        maxWidth: '400px',
        width: '100%'
      });

      updateContainerPosition();
      document.body.appendChild(_container);
    }
  }

  /**
   * Update container position based on current setting.
   */
  function updateContainerPosition() {
    if (!_container) return;

    var pos = _defaultPosition;

    // Reset
    _container.style.top = '';
    _container.style.bottom = '';
    _container.style.left = '';
    _container.style.right = '';

    if (pos.indexOf('top') === 0) {
      _container.style.top = '20px';
    } else {
      _container.style.bottom = '20px';
    }

    if (pos.indexOf('left') !== -1) {
      _container.style.left = '20px';
    } else if (pos.indexOf('right') !== -1) {
      _container.style.right = '20px';
    } else {
      _container.style.left = '50%';
      _container.style.transform = 'translateX(-50%)';
    }
  }

  /**
   * Create a toast DOM element.
   */
  function createToastElement(message, type, options) {
    var toast = document.createElement('div');
    toast.className = 'notification-toast notification-' + type;
    toast.setAttribute('role', 'alert');

    var iconSpan = document.createElement('span');
    iconSpan.className = 'toast-icon';
    iconSpan.textContent = TYPE_ICONS[type] || '';
    iconSpan.setAttribute('aria-hidden', 'true');

    var msgSpan = document.createElement('span');
    msgSpan.className = 'toast-message';
    msgSpan.textContent = message;

    var closeBtn = document.createElement('button');
    closeBtn.className = 'toast-close';
    closeBtn.innerHTML = '&times;';
    closeBtn.setAttribute('aria-label', 'Close notification');
    closeBtn.onclick = function () { dismissToast(toast); };

    toast.appendChild(iconSpan);
    toast.appendChild(msgSpan);
    toast.appendChild(closeBtn);

    // Apply styles
    var bgColor, textColor, borderColor;

    switch (type) {
      case 'success':
        bgColor = '#f0fdf4'; textColor = '#166534'; borderColor = '#86efac';
        break;
      case 'warning':
        bgColor = '#fffbeb'; textColor = '#92400e'; borderColor = '#fcd34d';
        break;
      case 'error':
        bgColor = '#fef2f2'; textColor = '#991b1b'; borderColor = '#fca5a5';
        break;
      default:
        bgColor = '#eff6ff'; textColor = '#1e40af'; borderColor = '#93c5fd';
    }

    Object.assign(toast.style, {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      padding: '12px 16px',
      borderRadius: '8px',
      backgroundColor: bgColor,
      color: textColor,
      borderLeft: '4px solid ' + borderColor,
      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      fontSize: '14px',
      lineHeight: '1.4',
      pointerEvents: 'auto',
      opacity: '0',
      transform: 'translateX(100%)',
      transition: 'opacity ' + ANIMATION_DURATION + 'ms ease, transform ' + ANIMATION_DURATION + 'ms ease',
      maxWidth: '100%',
      boxSizing: 'border-box'
    });

    // Style icon
    Object.assign(iconSpan.style, { fontSize: '18px', flexShrink: '0' });

    // Style message
    Object.assign(msgSpan.style, { flex: '1', wordBreak: 'break-word' });

    // Style close button
    Object.assign(closeBtn.style, {
      background: 'none',
      border: 'none',
      fontSize: '18px',
      cursor: 'pointer',
      color: textColor,
      opacity: '0.6',
      padding: '0 4px',
      lineHeight: '1',
      flexShrink: '0'
    });

    return toast;
  }

  /**
   * Show a toast with animation.
   */
  function showToastAnimated(toast, duration) {
    ensureContainer();

    // Enforce max visible limit
    while (_activeToasts.length >= MAX_VISIBLE_TOASTS) {
      dismissToast(_activeToasts[0], true);
    }

    _container.appendChild(toast);
    _activeToasts.push(toast);

    // Trigger entrance animation
    requestAnimationFrame(function () {
      toast.style.opacity = '1';
      toast.style.transform = 'translateX(0)';
    });

    // Auto-dismiss after duration
    if (duration > 0) {
      setTimeout(function () {
        dismissToast(toast);
      }, duration);
    }

    // Play sound effect
    if (_soundEnabled && typeof AudioManager !== 'undefined' && AudioManager.playSound) {
      switch (toast._notifType) {
        case 'success': AudioManager.playSound('click'); break;
        case 'error': AudioManager.playSound('incorrect'); break;
        default: break;
      }
    }
  }

  /**
   * Dismiss a toast with exit animation.
   */
  function dismissToast(toast, immediate) {
    if (!toast || !toast.parentNode) return;

    var index = _activeToasts.indexOf(toast);
    if (index !== -1) {
      _activeToasts.splice(index, 1);
    }

    if (immediate) {
      toast.remove();
      return;
    }

    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';

    setTimeout(function () {
      if (toast.parentNode) toast.remove();
    }, ANIMATION_DURATION);
  }

  /**
   * Notify listeners.
   */
  function emit(eventType, data) {
    if (_listeners[eventType]) {
      var copy = _listeners[eventType].slice();
      for (var i = 0; i < copy.length; i++) {
        try { copy[i](data); } catch (e) {}
      }
    }
  }

  /**
   * Create an overlay modal backdrop.
   */
  function createBackdrop() {
    var backdrop = document.createElement('div');
    backdrop.className = 'notification-backdrop';
    Object.assign(backdrop.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      right: '0',
      bottom: '0',
      backgroundColor: 'rgba(0,0,0,0.5)',
      zIndex: '9999',
      opacity: '0',
      transition: 'opacity 200ms ease',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    });
    return backdrop;
  }

  /**
   * Create a modal dialog box.
   */
  function createModal(title, message, type, buttons) {
    var modal = document.createElement('div');
    modal.className = 'notification-modal modal-' + type;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    var titleEl = document.createElement('h3');
    titleEl.textContent = title || '';
    Object.assign(titleEl.style, {
      margin: '0 0 12px 0',
      fontSize: '18px',
      fontWeight: '600',
      color: '#212529'
    });

    var msgEl = document.createElement('p');
    msgEl.textContent = message || '';
    Object.assign(msgEl.style, {
      margin: '0 0 20px 0',
      fontSize: '14px',
      lineHeight: '1.5',
      color: '#495057'
    });

    var btnContainer = document.createElement('div');
    btnContainer.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';

    buttons.forEach(function (btn) {
      var b = document.createElement('button');
      b.textContent = btn.text;
      b.className = 'modal-btn btn-' + (btn.type || 'default');
      b.onclick = function () {
        if (btn.action) btn.action();
        closeModal(modal, backdrop);
      };
      Object.assign(b.style, {
        padding: '8px 16px',
        borderRadius: '6px',
        border: '1px solid #dee2e6',
        background: btn.type === 'primary' ? '#4f46e5' : '#fff',
        color: btn.type === 'primary' ? '#fff' : '#212529',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: '500'
      });
      btnContainer.appendChild(b);
    });

    modal.appendChild(titleEl);
    modal.appendChild(msgEl);
    modal.appendChild(btnContainer);

    Object.assign(modal.style, {
      background: '#fff',
      borderRadius: '12px',
      padding: '24px',
      maxWidth: '420px',
      width: '90%',
      boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      transform: 'scale(0.9)',
      opacity: '0',
      transition: 'transform 200ms ease, opacity 200ms ease'
    });

    return modal;
  }

  /**
   * Show and animate a modal dialog.
   */
  function showModal(backdrop, modal) {
    document.body.appendChild(backdrop);
    backdrop.appendChild(modal);

    requestAnimationFrame(function () {
      backdrop.style.opacity = '1';
      modal.style.transform = 'scale(1)';
      modal.style.opacity = '1';
    });

    // Close on backdrop click
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal(modal, backdrop);
    });

    // Close on Escape key
    var escHandler = function (e) {
      if (e.key === 'Escape') {
        closeModal(modal, backdrop);
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
  }

  /**
   * Close and remove a modal dialog.
   */
  function closeModal(modal, backdrop) {
    backdrop.style.opacity = '0';
    modal.style.transform = 'scale(0.9)';
    modal.style.opacity = '0';

    setTimeout(function () {
      if (backdrop.parentNode) backdrop.remove();
    }, 200);
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    /**
     * Initialize the notification service.
     * @returns {Object} This instance for chaining
     */
    init: function () {
      ensureContainer();
      _isInitialized = true;
      return this;
    },

    // =======================================================================
    // Toast Notifications
    // =======================================================================

    /**
     * Display a toast notification.
     *
     * @param {string} message - The notification text
     * @param {string} [type='info'] - Type: info, success, warning, error
     * @param {Object} [options={}]
     * @param {number} [options.duration] - Auto-dismiss time in ms (0 = sticky)
     * @param {string} [options.position] - Override default position
     * @returns {HTMLElement} The toast element (for programmatic dismissal)
     */
    toast: function (message, type, options) {
      if (!_isInitialized) this.init();

      options = options || {};
      type = TYPES.indexOf(type) !== -1 ? type : 'info';

      var duration = options.duration !== undefined ? options.duration : _defaultDuration;
      var pos = options.position || _defaultPosition;

      // Temporarily change position if needed
      if (pos !== _defaultPosition) {
        var oldPos = _defaultPosition;
        _defaultPosition = pos;
        updateContainerPosition();
        _defaultPosition = oldPos;
      }

      var toast = createToastElement(message, type, options);
      toast._notifType = type;
      toast._createdAt = Date.now();

      showToastAnimated(toast, duration);

      // Record in history
      _history.push({
        id: toast._id || Date.now(),
        type: type,
        message: message,
        timestamp: Date.now(),
        dismissed: false
      });

      emit('toastShown', { type: type, message: message });

      return toast;
    },

    /**
     * Convenience: show info toast.
     */
    info: function (message, options) {
      return this.toast(message, 'info', options);
    },

    /**
     * Convenience: show success toast.
     */
    success: function (message, options) {
      return this.toast(message, 'success', options);
    },

    /**
     * Convenience: show warning toast.
     */
    warning: function (message, options) {
      return this.toast(message, 'warning', options);
    },

    /**
     * Convenience: show error toast.
     */
    error: function (message, options) {
      return this.toast(message, 'error', options);
    },

    /**
     * Dismiss all active toasts immediately.
     */
    dismissAll: function () {
      var copy = _activeToasts.slice();
      for (var i = 0; i < copy.length; i++) {
        dismissToast(copy[i], true);
      }
    },

    /**
     * Set the default auto-dismiss duration.
     * @param {number} ms
     */
    setDefaultDuration: function (ms) {
      _defaultDuration = Math.max(0, Number(ms) || 0);
    },

    /**
     * Set the default toast position.
     * @param {string} position
     */
    setPosition: function (position) {
      if (POSITIONS.indexOf(position) !== -1) {
        _defaultPosition = position;
        updateContainerPosition();
      }
    },

    /**
     * Enable or disable sound effects for notifications.
     * @param {boolean} enabled
     */
    setSoundEnabled: function (enabled) {
      _soundEnabled = !!enabled;
    },

    // =======================================================================
    // Modal Dialogs
    // =======================================================================

    /**
     * Show an alert dialog with an OK button.
     *
     * @param {string} message
     * @param {string} [title]
     * @returns {Promise} Resolves when dismissed
     */
    alert: function (message, title) {
      return new Promise(function (resolve) {
        var backdrop = createBackdrop();
        var modal = createModal(
          title || (typeof I18n !== 'undefined' ? I18n.t('ui.info') : 'Info'),
          message,
          'info',
          [{ text: typeof I18n !== 'undefined' ? I18n.t('btn.ok') : 'OK', action: resolve }]
        );
        showModal(backdrop, modal);
      });
    },

    /**
     * Show a confirmation dialog with OK/Cancel buttons.
     *
     * @param {string} message
     * @param {string} [title]
     * @returns {Promise<boolean>} Resolves true if confirmed, false if cancelled
     */
    confirm: function (message, title) {
      return new Promise(function (resolve) {
        var backdrop = createBackdrop();
        var modal = createModal(
          title || (typeof I18n !== 'undefined' ? I18n.t('ui.confirmTitle') : 'Confirm'),
          message,
          'warning',
          [
            {
              text: typeof I18n !== 'undefined' ? I18n.t('btn.cancel') : 'Cancel',
              action: function () { resolve(false); }
            },
            {
              text: typeof I18n !== 'undefined' ? I18n.t('btn.confirm') : 'Confirm',
              type: 'primary',
              action: function () { resolve(true); }
            }
          ]
        );
        showModal(backdrop, modal);
      });
    },

    /**
     * Show a prompt dialog with text input.
     *
     * @param {string} message
     * @param {string} [title]
     * @param {string} [defaultValue='']
     * @returns {Promise<string|null>} Resolves with input value or null if cancelled
     */
    prompt: function (message, title, defaultValue) {
      defaultValue = defaultValue || '';

      return new Promise(function (resolve) {
        var backdrop = createBackdrop();
        var modal = createModal(
          title || '',
          message,
          'info',
          []
        );

        // Add input field
        var input = document.createElement('input');
        input.type = 'text';
        input.value = defaultValue;
        input.style.cssText = 'width:100%;padding:10px;border:1px solid #dee2e6;border-radius:6px;font-size:14px;margin-bottom:16px;box-sizing:border-box;';

        // Replace message area with input above it
        var p = modal.querySelector('p');
        if (p) {
          p.parentNode.insertBefore(input, p.nextSibling);
        }

        // Add buttons
        var btnContainer = modal.querySelector('div');
        if (btnContainer) {
          var cancelBtn = document.createElement('button');
          cancelBtn.textContent = typeof I18n !== 'undefined' ? I18n.t('btn.cancel') : 'Cancel';
          Object.assign(cancelBtn.style, {
            padding: '8px 16px', borderRadius: '6px', border: '1px solid #dee2e6',
            background: '#fff', cursor: 'pointer', fontSize: '14px'
          });
          cancelBtn.onclick = function () { resolve(null); closeModal(modal, backdrop); };

          var okBtn = document.createElement('button');
          okBtn.textContent = typeof I18n !== 'undefined' ? I18n.t('btn.ok') : 'OK';
          Object.assign(okBtn.style, {
            padding: '8px 16px', borderRadius: '6px', border: '1px solid #4f46e5',
            background: '#4f46e5', color: '#fff', cursor: 'pointer', fontSize: '14px', marginLeft: '8px'
          });
          okBtn.onclick = function () { resolve(input.value); closeModal(modal, backdrop); };

          btnContainer.appendChild(cancelBtn);
          btnContainer.appendChild(okBtn);
        }

        showModal(backdrop, modal);

        // Focus input
        setTimeout(function () { input.focus(); input.select(); }, 100);

        // Enter key submits
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { resolve(input.value); closeModal(modal, backdrop); }
        });
      });
    },

    // =======================================================================
    // System Notifications (Push)
    // =======================================================================

    /**
     * Request permission for browser push notifications.
     * @returns {Promise<string>} Permission result: 'granted', 'denied', 'default'
     */
    requestPermission: function () {
      if (!('Notification' in window)) {
        console.warn('[NotificationService] Push notifications not supported');
        return Promise.resolve('unsupported');
      }

      if (Notification.permission === 'granted') {
        return Promise.resolve('granted');
      }

      if (Notification.permission === 'denied') {
        return Promise.resolve('denied');
      }

      return Notification.requestPermission().then(function (permission) {
        emit('permissionChanged', { permission: permission });
        return permission;
      });
    },

    /**
     * Send a system push notification (if permitted).
     *
     * @param {string} title
     * @param {Object} [options={}]
     * @param {string} [options.body]
     * @param {string} [options.icon]
     * @param {string} [options.tag] - Prevents duplicate notifications
     * @returns {Notification|null}
     */
    push: function (title, options) {
      if (!('Notification' in window) || Notification.permission !== 'granted') {
        return null;
      }

      options = options || {};

      var notif = new Notification(title, {
        body: options.body || '',
        icon: options.icon || '',
        tag: options.tag || '',
        requireInteraction: options.sticky || false
      });

      notif.onclick = function () {
        window.focus();
        notif.close();
        if (options.onClick) options.onClick();
      };

      return notif;
    },

    /**
     * Check current push notification permission status.
     * @returns {string}
     */
    getPermissionStatus: function () {
      if (!('Notification' in window)) return 'unsupported';
      return Notification.permission;
    },

    // =======================================================================
    // History & Status
    // =======================================================================

    /**
     * Get notification history.
     * @param {number} [limit=20]
     * @returns {Array}
     */
    getHistory: function (limit) {
      limit = limit || 20;
      return _history.slice(-limit).reverse();
    },

    /**
     * Clear notification history.
     */
    clearHistory: function () {
      _history = [];
    },

    /**
     * Get count of currently visible toasts.
     * @returns {number}
     */
    getActiveCount: function () {
      return _activeToasts.length;
    },

    // =======================================================================
    // Event Listeners
    // =======================================================================

    /**
     * Subscribe to notification events.
     * Types: toastShown, permissionChanged
     *
     * @param {string} eventType
     * @param {Function} callback
     * @returns {Function} Unsubscribe function
     */
    on: function (eventType, callback) {
      if (typeof callback !== 'function') throw new Error('Callback required');
      if (!_listeners[eventType]) _listeners[eventType] = [];
      _listeners[eventType].push(callback);

      var self = this;
      return function () { self.off(eventType, callback); };
    },

    off: function (eventType, callback) {
      if (_listeners[eventType]) {
        var idx = _listeners[eventType].indexOf(callback);
        if (idx !== -1) _listeners[eventType].splice(idx, 1);
      }
    },

    destroy: function () {
      this.dismissAll();
      if (_container && _container.parentNode) _container.remove();
      _container = null;
      _activeToasts = [];
      _listeners = {};
    }
  };
})();

// Global convenience shortcut
if (typeof window !== 'undefined') {
  window.showToast = function (message, type, options) {
    return NotificationService.toast(message, type, options);
  };
}
