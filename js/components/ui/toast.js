/**
 * Toast Component
 * Toast notification system with types, stack management, auto-dismiss,
 * progress bar, and close button.
 *
 * Usage:
 *   Toast.success('Operation completed');
 *   Toast.error('Something went wrong', 5000);
 *   Toast.show('Custom message', 'info', 3000);
 */
var Toast = (function () {
  var _container = null;
  var _toasts = [];
  var _maxToasts = 5;
  var _defaultDuration = 4000;
  var _idCounter = 0;

  // Ensure container exists
  function _ensureContainer() {
    if (!_container) {
      _container = document.createElement('div');
      _container.className = 'toast-container';
      _container.setAttribute('role', 'status');
      _container.setAttribute('aria-live', 'polite');
      document.body.appendChild(_container);
    }
    return _container;
  }

  /**
   * Create and show a toast notification.
   * @param {string} message - The message to display
   * @param {string} type - success, error, warning, info
   * @param {number} duration - Auto-dismiss time in ms (0 for no auto-dismiss)
   * @returns {number} Toast ID
   */
  function show(message, type, duration) {
    if (!message) return -1;
    type = type || 'info';
    duration = typeof duration === 'number' ? duration : _defaultDuration;

    _ensureContainer();

    // Remove oldest toast if at max capacity
    while (_toasts.length >= _maxToasts) {
      remove(_toasts[0].id);
    }

    var toastId = ++_idCounter;
    var toastEl = document.createElement('div');
    toastEl.className = 'toast toast-' + type;
    toastEl.setAttribute('data-toast-id', toastId);
    toastEl.setAttribute('role', 'alert');

    // Icon based on type
    var iconMap = {
      success: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="8"/><path d="M6 10l3 3 5-6"/></svg>',
      error: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="8"/><path d="M7 7l6 6M13 7l-6 6"/></svg>',
      warning: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 2L2 17h16L10 2z"/><path d="M10 8v4M10 14v1"/></svg>',
      info: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="8"/><path d="M10 7v5M10 14v1"/></svg>',
    };

    // Inner content wrapper
    var inner = document.createElement('div');
    inner.className = 'toast-inner';

    // Icon
    var iconEl = document.createElement('span');
    iconEl.className = 'toast-icon';
    iconEl.innerHTML = iconMap[type] || iconMap.info;
    inner.appendChild(iconEl);

    // Message
    var msgEl = document.createElement('div');
    msgEl.className = 'toast-message';
    msgEl.textContent = message;
    inner.appendChild(msgEl);

    // Close button
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close-btn';
    closeBtn.setAttribute('aria-label', 'Close notification');
    closeBtn.innerHTML = '&times;';
    inner.appendChild(closeBtn);

    toastEl.appendChild(inner);

    // Progress bar (for auto-dismiss)
    var progressBar = null;
    if (duration > 0) {
      progressBar = document.createElement('div');
      progressBar.className = 'toast-progress-bar';
      var progressFill = document.createElement('div');
      progressFill.className = 'toast-progress-fill';
      progressFill.style.transition = 'width ' + duration + 'ms linear';
      progressBar.appendChild(progressFill);
      toastEl.appendChild(progressBar);

      // Start animation after a frame to trigger transition
      requestAnimationFrame(function () {
        progressFill.style.width = '100%';
        setTimeout(function () {
          progressFill.style.width = '0%';
        }, 10);
      });
    }

    // Add to DOM
    _container.appendChild(toastEl);

    // Trigger enter animation
    requestAnimationFrame(function () {
      toastEl.classList.add('toast-visible');
    });

    // Store reference
    var toastData = {
      id: toastId,
      element: toastEl,
      timer: null,
      progressFill: progressFill,
    };
    _toasts.push(toastData);

    // Close button handler
    closeBtn.addEventListener('click', function () {
      remove(toastId);
    });

    // Auto-dismiss timer
    if (duration > 0) {
      toastData.timer = setTimeout(function () {
        remove(toastId);
      }, duration);
    }

    return toastId;
  }

  /**
   * Remove a toast by ID.
   * @param {number} id - Toast ID to remove
   */
  function remove(id) {
    var idx = -1;
    for (var i = 0; i < _toasts.length; i++) {
      if (_toasts[i].id === id) {
        idx = i;
        break;
      }
    }
    if (idx === -1) return;

    var toastData = _toasts[idx];

    // Clear timer
    if (toastData.timer) {
      clearTimeout(toastData.timer);
    }

    // Animate out
    var el = toastData.element;
    el.classList.remove('toast-visible');
    el.classList.add('toast-hiding');

    var self = this;
    setTimeout(function () {
      if (el && el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }, 300); // Match CSS transition

    // Remove from array
    _toasts.splice(idx, 1);
  }

  /**
   * Show a success toast.
   * @param {string} message
   * @param {number} [duration]
   * @returns {number}
   */
  function success(message, duration) {
    return show(message, 'success', duration);
  }

  /**
   * Show an error toast.
   * @param {string} message
   * @param {number} [duration]
   * @returns {number}
   */
  function error(message, duration) {
    return show(message, 'error', duration || 6000);
  }

  /**
   * Show a warning toast.
   * @param {string} message
   * @param {number} [duration]
   * @returns {number}
   */
  function warning(message, duration) {
    return show(message, 'warning', duration);
  }

  /**
   * Show an info toast.
   * @param {string} message
   * @param {number} [duration]
   * @returns {number}
   */
  function info(message, duration) {
    return show(message, 'info', duration);
  }

  /**
   * Clear all active toasts.
   */
  function clearAll() {
    var ids = [];
    for (var i = 0; i < _toasts.length; i++) {
      ids.push(_toasts[i].id);
    }
    for (var j = 0; j < ids.length; j++) {
      remove(ids[j]);
    }
  }

  /**
   * Set the maximum number of visible toasts.
   * @param {number} max
   */
  function setMaxToasts(max) {
    _maxToasts = max || 5;
  }

  /**
   * Set the default display duration.
   * @param {number} ms
   */
  function setDefaultDuration(ms) {
    _defaultDuration = ms || 4000;
  }

  /**
   * Get count of active toasts.
   * @returns {number}
   */
  function getCount() {
    return _toasts.length;
  }

  // Public API
  return {
    show: show,
    success: success,
    error: error,
    warning: warning,
    info: info,
    remove: remove,
    clearAll: clearAll,
    setMaxToasts: setMaxToasts,
    setDefaultDuration: setDefaultDuration,
    getCount: getCount,
  };
})();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Toast;
}
