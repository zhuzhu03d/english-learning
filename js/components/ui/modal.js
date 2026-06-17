/**
 * Modal Component
 * Modal dialog with header, body, footer, close button, backdrop click to close,
 * ESC to close, stackable modals, and animations.
 *
 * @param {Object} options - Configuration options
 * @param {string} [options.title] - Modal title
 * @param {string|HTMLElement} [options.content] - Body content (HTML string or element)
 * @param {Array} [options.footerButtons] - Footer button configs [{text, variant, onClick}]
 * @param {string} [options.size='md'] - sm, md, lg, xl, full
 * @param {boolean} [options.closeOnBackdrop=true] - Close on backdrop click
 * @param {boolean} [options.closeOnEsc=true] - Close on ESC key
 * @param {boolean} [options.showCloseButton=true] - Show X close button
 * @param {Function} [options.onOpen] - Open callback
 * @param {Function} [options.onClose] - Close callback
 * @param {boolean} [options.centered=true] - Center the modal vertically
 * @param {string} [options.className] - Additional CSS classes
 */
function Modal(options) {
  this.title = options.title || '';
  this.content = options.content || '';
  this.footerButtons = options.footerButtons || [];
  this.size = options.size || 'md';
  this.closeOnBackdrop = options.closeOnBackdrop !== false;
  this.closeOnEsc = options.closeOnEsc !== false;
  this.showCloseButton = options.showCloseButton !== false;
  this.onOpen = options.onOpen || function () {};
  this.onClose = options.onClose || function () {};
  this.centered = options.centered !== false;
  this.className = options.className || '';

  this.element = null;
  this._backdropEl = null;
  this._dialogEl = null;
  this._headerEl = null;
  this._bodyEl = null;
  this._footerEl = null;
  this._isOpen = false;
  this._id = 'modal-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
  this._previousActiveElement = null;

  // Static stack for managing multiple open modals
  if (!Modal._stack) {
    Modal._stack = [];
    Modal._boundKeyHandler = null;
  }

  this._init();
}

Modal.prototype = {
  _init: function () {
    this._render();
    this._bindEvents();
  },

  _render: function () {
    var self = this;

    // Backdrop overlay
    this._backdropEl = document.createElement('div');
    this._backdropEl.className = 'modal-backdrop';
    this._backdropEl.setAttribute('data-modal-id', this._id);

    // Dialog container
    this._dialogEl = document.createElement('div');
    var dialogClasses = ['modal-dialog', 'modal-' + this.size];
    if (this.centered) dialogClasses.push('modal-centered');
    if (this.className) dialogClasses.push(this.className);
    this._dialogEl.className = dialogClasses.join(' ');
    this._dialogEl.setAttribute('role', 'dialog');
    this._dialogEl.setAttribute('aria-modal', 'true');
    this._dialogEl.setAttribute('aria-labelledby', this._id + '-title');

    // Header
    this._headerEl = document.createElement('div');
    this._headerEl.className = 'modal-header';

    if (this.title) {
      var titleEl = document.createElement('h2');
      titleEl.id = this._id + '-title';
      titleEl.className = 'modal-title';
      titleEl.textContent = this.title;
      this._headerEl.appendChild(titleEl);
    }

    // Close button in header
    if (this.showCloseButton) {
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'modal-close-btn';
      closeBtn.setAttribute('aria-label', 'Close');
      closeBtn.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">' +
        '<path d="M15 5L5 15M5 5l10 10"/>' +
        '</svg>';
      this._headerEl.appendChild(closeBtn);
    }

    this._dialogEl.appendChild(this._headerEl);

    // Body
    this._bodyEl = document.createElement('div');
    this._bodyEl.className = 'modal-body';
    if (typeof this.content === 'string') {
      this._bodyEl.innerHTML = this.content;
    } else if (this.content instanceof HTMLElement) {
      this._bodyEl.appendChild(this.content);
    }
    this._dialogEl.appendChild(this._bodyEl);

    // Footer
    if (this.footerButtons.length > 0) {
      this._footerEl = document.createElement('div');
      this._footerEl.className = 'modal-footer';
      for (var i = 0; i < this.footerButtons.length; i++) {
        var btnConfig = this.footerButtons[i];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-' + (btnConfig.variant || 'secondary') + ' btn-md';
        btn.textContent = btnConfig.text || 'Button';
        (function (config) {
          btn.addEventListener('click', function () {
            if (typeof config.onClick === 'function') {
              config.onClick.call(self);
            }
          });
        })(btnConfig);
        this._footerEl.appendChild(btn);
      }
      this._dialogEl.appendChild(this._footerEl);
    }

    this._backdropEl.appendChild(this._dialogEl);
    this.element = this._backdropEl;
  },

  _bindEvents: function () {
    var self = this;

    // Close button
    var closeBtn = this._headerEl.querySelector('.modal-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        self.close();
      });
    }

    // Backdrop click to close
    if (this.closeOnBackdrop) {
      this._backdropEl.addEventListener('click', function (e) {
        if (e.target === self._backdropEl) {
          self.close();
        }
      });
    }

    // Prevent clicks inside dialog from closing via backdrop
    this._dialogEl.addEventListener('click', function (e) {
      e.stopPropagation();
    });
  },

  _setupGlobalEscapeHandler: function () {
    var self = this;
    if (!Modal._boundKeyHandler) {
      Modal._boundKeyHandler = function (e) {
        if (e.key === 'Escape' && Modal._stack.length > 0) {
          var topModal = Modal._stack[Modal._stack.length - 1];
          if (topModal && topModal.closeOnEsc) {
            e.preventDefault();
            topModal.close();
          }
        }
      };
      document.addEventListener('keydown', Modal._boundKeyHandler);
    }
  },

  _teardownGlobalEscapeHandler: function () {
    if (Modal._boundKeyHandler && Modal._stack.length === 0) {
      document.removeEventListener('keydown', Modal._boundKeyHandler);
      Modal._boundKeyHandler = null;
    }
  },

  /**
   * Open the modal.
   */
  open: function () {
    if (this._isOpen) return;

    this._isOpen = true;
    this._previousActiveElement = document.activeElement;

    // Add to DOM
    document.body.appendChild(this.element);
    document.body.classList.add('modal-open');

    // Manage z-index based on stack depth
    var zIndexBase = 1050;
    this._backdropEl.style.zIndex = zIndexBase + (Modal._stack.length * 10);
    this._dialogEl.style.zIndex = zIndexBase + (Modal._stack.length * 10) + 1;

    // Push onto stack
    Modal._stack.push(this);
    this._setupGlobalEscapeHandler();

    // Trigger animation
    var self = this;
    requestAnimationFrame(function () {
      self._backdropEl.classList.add('modal-backdrop-visible');
      self._dialogEl.classList.add('modal-dialog-visible');
    });

    // Focus trap - focus first focusable element
    setTimeout(function () {
      self._focusFirstFocusable();
    }, 100);

    this.onOpen.call(this);
  },

  /**
   * Close the modal.
   */
  close: function () {
    if (!this._isOpen) return;

    this._isOpen = false;

    // Remove from stack
    var idx = Modal._stack.indexOf(this);
    if (idx !== -1) {
      Modal._stack.splice(idx, 1);
    }

    // Animate out
    var self = this;
    this._backdropEl.classList.remove('modal-backdrop-visible');
    this._dialogEl.classList.remove('modal-dialog-visible');

    setTimeout(function () {
      if (self.element && self.element.parentNode) {
        self.element.parentNode.removeChild(self.element);
      }
      document.body.classList.remove('modal-open');
      self._teardownGlobalEscapeHandler();
    }, 300); // Match CSS transition duration

    // Restore focus
    if (this._previousActiveElement && typeof this._previousActiveElement.focus === 'function') {
      try {
        this._previousActiveElement.focus();
      } catch (e) {
        // Focus restore may fail in some cases
      }
    }

    this.onClose.call(this);
  },

  _focusFirstFocusable: function () {
    if (!this._dialogEl) return;
    var focusable = this._dialogEl.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length > 0) {
      focusable[0].focus();
    } else {
      this._dialogEl.focus();
    }
  },

  /**
   * Update modal body content.
   * @param {string|HTMLElement} content - New content
   */
  setContent: function (content) {
    this.content = content;
    if (this._bodyEl) {
      this._bodyEl.innerHTML = '';
      if (typeof content === 'string') {
        this._bodyEl.innerHTML = content;
      } else if (content instanceof HTMLElement) {
        this._bodyEl.appendChild(content);
      }
    }
  },

  /**
   * Update modal title.
   * @param {string} title - New title
   */
  setTitle: function (title) {
    this.title = title;
    var titleEl = this._headerEl.querySelector('.modal-title');
    if (titleEl) {
      titleEl.textContent = title;
    }
  },

  /**
   * Check if modal is currently open.
   * @returns {boolean}
   */
  isOpen: function () {
    return this._isOpen;
  },

  /**
   * Get the modal element.
   * @returns {HTMLElement}
   */
  getElement: function () {
    return this.element;
  },

  /**
   * Destroy and cleanup.
   */
  destroy: function () {
    if (this._isOpen) {
      this.close();
    }
    var idx = Modal._stack.indexOf(this);
    if (idx !== -1) {
      Modal._stack.splice(idx, 1);
    }
    this._teardownGlobalEscapeHandler();
    this.element = null;
    this._backdropEl = null;
    this._dialogEl = null;
    this._headerEl = null;
    this._bodyEl = null;
    this._footerEl = null;
  },
};

// Static convenience methods
Modal.confirm = function (message, onConfirm, onCancel) {
  var modal = new Modal({
    title: 'Confirm',
    content: '<p style="margin:0;">' + message + '</p>',
    size: 'sm',
    footerButtons: [
      {
        text: 'Cancel',
        variant: 'ghost',
        onClick: function () {
          modal.close();
          if (onCancel) onCancel();
        },
      },
      {
        text: 'Confirm',
        variant: 'primary',
        onClick: function () {
          modal.close();
          if (onConfirm) onConfirm();
        },
      },
    ],
  });
  modal.open();
  return modal;
};

Modal.alert = function (message, onClose) {
  var modal = new Modal({
    title: 'Notice',
    content: '<p style="margin:0;">' + message + '</p>',
    size: 'sm',
    footerButtons: [
      {
        text: 'OK',
        variant: 'primary',
        onClick: function () {
          modal.close();
          if (onClose) onClose();
        },
      },
    ],
  });
  modal.open();
  return modal;
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Modal;
}
