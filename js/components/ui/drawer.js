/**
 * Drawer Component
 * Slide-in drawer from left/right/bottom, with header, content area, and close button.
 *
 * @param {Object} options - Configuration options
 * @param {string|HTMLElement} [options.content] - Drawer body content
 * @param {string} [options.title] - Drawer header title
 * @param {string} [options.position='right'] - left, right, bottom
 * @param {string} [options.size='md'] - sm, md, lg (width for side drawers, height for bottom)
 * @param {boolean} [options.closeOnBackdrop=true] - Close on backdrop click
 * @param {boolean} [options.closeOnEsc=true] - Close on ESC key
 * @param {boolean} [options.showCloseButton=true] - Show close button
 * @param {Function} [options.onOpen] - Open callback
 * @param {Function} [options.onClose] - Close callback
 * @param {string} [options.className] - Additional CSS classes
 */
function Drawer(options) {
  this.content = options.content || '';
  this.title = options.title || '';
  this.position = options.position || 'right';
  this.size = options.size || 'md';
  this.closeOnBackdrop = options.closeOnBackdrop !== false;
  this.closeOnEsc = options.closeOnEsc !== false;
  this.showCloseButton = options.showCloseButton !== false;
  this.onOpen = options.onOpen || function () {};
  this.onClose = options.onClose || function () {};
  this.className = options.className || '';

  this.element = null;
  this._backdropEl = null;
  this._panelEl = null;
  this._headerEl = null;
  this._bodyEl = null;
  this._isOpen = false;
  this._id = 'drawer-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
  this._previousActiveElement = null;

  // Static stack management
  if (!Drawer._stack) {
    Drawer._stack = [];
    Drawer._boundKeyHandler = null;
  }

  this._init();
}

Drawer.prototype = {
  _init: function () {
    this._render();
    this._bindEvents();
  },

  _getSizeValue: function () {
    var sizes = {
      right: { sm: '300px', md: '400px', lg: '520px', xl: '640px' },
      left: { sm: '300px', md: '400px', lg: '520px', xl: '640px' },
      bottom: { sm: '30vh', md: '50vh', lg: '70vh', xl: '85vh' },
    };
    var posSizes = sizes[this.position] || sizes.right;
    return posSizes[this.size] || posSizes.md;
  },

  _render: function () {
    var self = this;

    // Backdrop overlay
    this._backdropEl = document.createElement('div');
    this._backdropEl.className = 'drawer-backdrop';

    // Panel container
    this._panelEl = document.createElement('div');
    var panelClasses = ['drawer-panel', 'drawer-' + this.position, 'drawer-' + this.size];
    if (this.className) panelClasses.push(this.className);
    this._panelEl.className = panelClasses.join(' ');
    this._panelEl.setAttribute('role', 'dialog');
    this._panelEl.setAttribute('aria-modal', 'true');
    this._panelEl.setAttribute('aria-labelledby', this._id + '-title');

    // Set size via inline style
    if (this.position === 'bottom') {
      this._panelEl.style.height = this._getSizeValue();
      this._panelEl.style.maxHeight = '90vh';
      this._panelEl.style.width = '100%';
    } else {
      this._panelEl.style.width = this._getSizeValue();
      this._panelEl.style.maxWidth = '90vw';
      this._panelEl.style.height = '100%';
    }

    // Header
    this._headerEl = document.createElement('div');
    this._headerEl.className = 'drawer-header';

    if (this.title) {
      var titleEl = document.createElement('h3');
      titleEl.id = this._id + '-title';
      titleEl.className = 'drawer-title';
      titleEl.textContent = this.title;
      this._headerEl.appendChild(titleEl);
    }

    // Close button
    if (this.showCloseButton) {
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'drawer-close-btn';
      closeBtn.setAttribute('aria-label', 'Close drawer');
      closeBtn.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">' +
        '<path d="M15 5L5 15M5 5l10 10"/>' +
        '</svg>';
      this._headerEl.appendChild(closeBtn);
    }

    this._panelEl.appendChild(this._headerEl);

    // Body / Content area
    this._bodyEl = document.createElement('div');
    this._bodyEl.className = 'drawer-body';
    if (typeof this.content === 'string') {
      this._bodyEl.innerHTML = this.content;
    } else if (this.content instanceof HTMLElement) {
      this._bodyEl.appendChild(this.content);
    }
    this._panelEl.appendChild(this._bodyEl);

    this._backdropEl.appendChild(this._panelEl);
    this.element = this._backdropEl;
  },

  _bindEvents: function () {
    var self = this;

    // Close button
    var closeBtn = this._headerEl.querySelector('.drawer-close-btn');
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

    // Prevent clicks inside panel from closing
    this._panelEl.addEventListener('click', function (e) {
      e.stopPropagation();
    });
  },

  _setupGlobalEscapeHandler: function () {
    var self = this;
    if (!Drawer._boundKeyHandler) {
      Drawer._boundKeyHandler = function (e) {
        if (e.key === 'Escape' && Drawer._stack.length > 0) {
          var topDrawer = Drawer._stack[Drawer._stack.length - 1];
          if (topDrawer && topDrawer.closeOnEsc) {
            e.preventDefault();
            topDrawer.close();
          }
        }
      };
      document.addEventListener('keydown', Drawer._boundKeyHandler);
    }
  },

  _teardownGlobalEscapeHandler: function () {
    if (Drawer._boundKeyHandler && Drawer._stack.length === 0) {
      document.removeEventListener('keydown', Drawer._boundKeyHandler);
      Drawer._boundKeyHandler = null;
    }
  },

  /**
   * Open the drawer with slide animation.
   */
  open: function () {
    if (this._isOpen) return;

    this._isOpen = true;
    this._previousActiveElement = document.activeElement;

    // Add to DOM
    document.body.appendChild(this.element);
    document.body.classList.add('drawer-open');

    // Manage z-index based on stack depth
    var zIndexBase = 1040;
    this._backdropEl.style.zIndex = zIndexBase + (Drawer._stack.length * 10);
    this._panelEl.style.zIndex = zIndexBase + (Drawer._stack.length * 10) + 1;

    // Push onto stack
    Drawer._stack.push(this);
    this._setupGlobalEscapeHandler();

    // Trigger animation after paint
    var self = this;
    requestAnimationFrame(function () {
      self._backdropEl.classList.add('drawer-backdrop-visible');
      self._panelEl.classList.add('drawer-panel-visible');
    });

    // Focus first focusable element
    setTimeout(function () {
      self._focusFirstFocusable();
    }, 150);

    this.onOpen.call(this);
  },

  /**
   * Close the drawer with slide animation.
   */
  close: function () {
    if (!this._isOpen) return;

    this._isOpen = false;

    // Remove from stack
    var idx = Drawer._stack.indexOf(this);
    if (idx !== -1) {
      Drawer._stack.splice(idx, 1);
    }

    // Animate out
    var self = this;
    this._backdropEl.classList.remove('drawer-backdrop-visible');
    this._panelEl.classList.remove('drawer-panel-visible');

    setTimeout(function () {
      if (self.element && self.element.parentNode) {
        self.element.parentNode.removeChild(self.element);
      }
      document.body.classList.remove('drawer-open');
      self._teardownGlobalEscapeHandler();
    }, 300);

    // Restore focus
    if (this._previousActiveElement && typeof this._previousActiveElement.focus === 'function') {
      try {
        this._previousActiveElement.focus();
      } catch (e) {
        // Ignore focus restore errors
      }
    }

    this.onClose.call(this);
  },

  _focusFirstFocusable: function () {
    if (!this._panelEl) return;
    var focusable = this._panelEl.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length > 0) {
      focusable[0].focus();
    } else {
      this._panelEl.focus();
    }
  },

  /**
   * Update drawer content.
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
   * Update drawer title.
   * @param {string} title - New title
   */
  setTitle: function (title) {
    this.title = title;
    var titleEl = this._headerEl.querySelector('.drawer-title');
    if (titleEl) {
      titleEl.textContent = title;
    }
  },

  /**
   * Check if drawer is open.
   * @returns {boolean}
   */
  isOpen: function () {
    return this._isOpen;
  },

  /**
   * Get the drawer element.
   * @returns {HTMLElement}
   */
  getElement: function () {
    return this.element;
  },

  /**
   * Mount into a container.
   * @param {HTMLElement} container
   */
  mount: function (container) {
    if (container && this.element) {
      container.appendChild(this.element);
    }
  },

  /**
   * Destroy and cleanup.
   */
  destroy: function () {
    if (this._isOpen) {
      this.close();
    }
    var idx = Drawer._stack.indexOf(this);
    if (idx !== -1) {
      Drawer._stack.splice(idx, 1);
    }
    this._teardownGlobalEscapeHandler();
    this.element = null;
    this._backdropEl = null;
    this._panelEl = null;
    this._headerEl = null;
    this._bodyEl = null;
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Drawer;
}
