/**
 * Popover Component
 * Rich popover with title, content, HTML support, and click/hover trigger.
 *
 * @param {Object} options - Configuration options
 * @param {HTMLElement} [options.target] - Target element to attach popover to
 * @param {string} [options.title=''] - Popover title
 * @param {string|HTMLElement} [options.content=''] - Popover body content (HTML string or element)
 * @param {string} [options.placement='top'] - top, bottom, left, right
 * @param {string} [options.trigger='click'] - click, hover, focus, manual
 * @param {number} [options.offset=10] - Offset from target in pixels
 * @param {boolean} [options.arrow=true] - Show arrow indicator
 * @param {boolean} [options.closeButton=false] - Show close button
 * @param {number} [options.maxWidth=320] - Max width of popover
 * @param {Function} [options.onOpen] - Open callback
 * @param {Function} [options.onClose] - Close callback
 */
function Popover(options) {
  this.target = options.target || null;
  this.title = options.title || '';
  this.content = options.content || '';
  this.placement = options.placement || 'top';
  this.trigger = options.trigger || 'click';
  this.offset = typeof options.offset === 'number' ? options.offset : 10;
  this.arrow = options.arrow !== false;
  this.closeButton = options.closeButton || false;
  this.maxWidth = options.maxWidth || 320;
  this.onOpen = options.onOpen || function () {};
  this.onClose = options.onClose || function () {};

  this.element = null;
  this._isVisible = false;
  this._showTimeout = null;
  this._hideTimeout = null;
  this._id = 'popover-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);

  if (this.target) {
    this._init();
  }
}

Popover.prototype = {
  _init: function () {
    this._render();
    this._bindEvents();
  },

  _render: function () {
    var self = this;

    // Create popover element
    this.element = document.createElement('div');
    this.element.className = 'popover';
    this.element.id = this._id;
    this.element.setAttribute('role', 'dialog');
    this.element.style.position = 'absolute';
    this.element.style.maxWidth = this.maxWidth + 'px';
    this.element.style.zIndex = '9998';
    this.element.style.opacity = '0';
    this.element.style.visibility = 'hidden';
    this.element.style.transition = 'opacity 0.2s ease, transform 0.2s ease, visibility 0.2s ease';

    // Arrow
    if (this.arrow) {
      var arrowEl = document.createElement('div');
      arrowEl.className = 'popover-arrow';
      arrowEl.innerHTML =
        '<svg width="16" height="8" viewBox="0 0 16 8" fill="currentColor">' +
        '<path d="M0 8L8 0L16 8"/>' +
        '</svg>';
      this.element.appendChild(arrowEl);
    }

    // Inner container
    var innerEl = document.createElement('div');
    innerEl.className = 'popover-inner';

    // Header with title and optional close button
    if (this.title || this.closeButton) {
      var headerEl = document.createElement('div');
      headerEl.className = 'popover-header';

      if (this.title) {
        var titleEl = document.createElement('h4');
        titleEl.className = 'popover-title';
        titleEl.textContent = this.title;
        headerEl.appendChild(titleEl);
      }

      if (this.closeButton) {
        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'popover-close-btn';
        closeBtn.setAttribute('aria-label', 'Close');
        closeBtn.innerHTML = '&times;';
        headerEl.appendChild(closeBtn);
      }

      innerEl.appendChild(headerEl);
    }

    // Body content
    var bodyEl = document.createElement('div');
    bodyEl.className = 'popover-body';

    if (typeof this.content === 'string') {
      bodyEl.innerHTML = this.content;
    } else if (this.content instanceof HTMLElement) {
      bodyEl.appendChild(this.content);
    }

    innerEl.appendChild(bodyEl);
    this.element.appendChild(innerEl);

    // Add to DOM but hidden
    document.body.appendChild(this.element);
  },

  _bindEvents: function () {
    var self = this;

    if (!this.target) return;

    switch (this.trigger) {
      case 'hover':
        this.target.addEventListener('mouseenter', function () { self._scheduleShow(); });
        this.target.addEventListener('mouseleave', function () { self._scheduleHide(); });
        this.element.addEventListener('mouseenter', function () {
          clearTimeout(self._hideTimeout);
          self._showPopover();
        });
        this.element.addEventListener('mouseleave', function () { self._scheduleHide(); });
        break;

      case 'click':
        this.target.addEventListener('click', function (e) {
          e.stopPropagation();
          if (self._isVisible) {
            self.hide();
          } else {
            self.show();
            // Close other popovers on same page
            document.dispatchEvent(new CustomEvent('popover-open', { detail: self }));
          }
        });
        break;

      case 'focus':
        this.target.addEventListener('focus', function () { self.show(); });
        this.target.addEventListener('blur', function (e) {
          // Don't hide if focus moved into the popover
          setTimeout(function () {
            if (!self.element.contains(document.activeElement)) {
              self.hide();
            }
          }, 100);
        });
        break;

      case 'manual':
        break;
    }

    // Close button inside popover
    if (this.closeButton) {
      var closeBtn = this.element.querySelector('.popover-close-btn');
      if (closeBtn) {
        closeBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          self.hide();
        });
      }
    }

    // Close on outside click for click-triggered popovers
    if (this.trigger === 'click') {
      document.addEventListener('click', function (e) {
        if (self._isVisible && !self.element.contains(e.target) && !self.target.contains(e.target)) {
          self.hide();
        }
      });

      // Close when another popover opens
      document.addEventListener('popover-open', function (e) {
        if (e.detail !== self && self._isVisible) {
          self.hide();
        }
      });
    }

    // ESC key closes
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && self._isVisible) {
        self.hide();
        if (self.target && self.trigger === 'focus') {
          self.target.focus();
        }
      }
    });
  },

  _scheduleShow: function () {
    var self = this;
    clearTimeout(this._hideTimeout);
    this._showTimeout = setTimeout(function () {
      self.show();
    }, 150);
  },

  _scheduleHide: function () {
    var self = this;
    clearTimeout(this._showTimeout);
    this._hideTimeout = setTimeout(function () {
      self.hide();
    }, 150);
  },

  _showPopover: function () {
    // Internal method that doesn't trigger callbacks
    if (this._isVisible) return;
    this._isVisible = true;

    this._position();

    this.element.style.visibility = 'visible';
    requestAnimationFrame(function () {
      self.element.style.opacity = '1';
      self.element.style.transform = 'scale(1)';
    });

    if (this.target) {
      this.target.setAttribute('aria-describedby', this._id);
    }
    var self = this;
  },

  /**
   * Calculate and set position.
   */
  _position: function () {
    if (!this.target || !this.element) return;

    var targetRect = this.target.getBoundingClientRect();
    var popoverRect = this.element.getBoundingClientRect();
    var viewportWidth = window.innerWidth;
    var viewportHeight = window.innerHeight;

    var top = 0;
    var left = 0;

    switch (this.placement) {
      case 'top':
        top = targetRect.top - popoverRect.height - this.offset;
        left = targetRect.left + (targetRect.width - popoverRect.width) / 2;
        break;
      case 'bottom':
        top = targetRect.bottom + this.offset;
        left = targetRect.left + (targetRect.width - popoverRect.width) / 2;
        break;
      case 'left':
        top = targetRect.top + (targetRect.height - popoverRect.height) / 2;
        left = targetRect.left - popoverRect.width - this.offset;
        break;
      case 'right':
        top = targetRect.top + (targetRect.height - popoverRect.height) / 2;
        left = targetRect.right + this.offset;
        break;
    }

    // Keep within viewport
    if (left < 8) left = 8;
    if (left + popoverRect.width > viewportWidth - 8) {
      left = viewportWidth - popoverRect.width - 8;
    }
    if (top < 8) {
      top = targetRect.bottom + this.offset; // Flip to bottom
    }
    if (top + popoverRect.height > viewportHeight - 8) {
      top = targetRect.top - popoverRect.height - this.offset; // Flip to top
    }

    top = Math.max(8, Math.min(top, viewportHeight - popoverRect.height - 8));
    left = Math.max(8, Math.min(left, viewportWidth - popoverRect.width - 8));

    this.element.style.top = top + 'px';
    this.element.style.left = left + 'px';

    // Position arrow
    if (this.arrow) {
      this._positionArrow(targetRect, popoverRect);
    }
  },

  _positionArrow: function (targetRect, popoverRect) {
    var arrowEl = this.element.querySelector('.popover-arrow');
    if (!arrowEl) return;

    var arrowSize = 8;

    switch (this.placement) {
      case 'top':
        arrowEl.style.bottom = '-' + arrowSize + 'px';
        arrowEl.style.left = '50%';
        arrowEl.style.transform = 'translateX(-50%) rotate(180deg)';
        break;
      case 'bottom':
        arrowEl.style.top = '-' + arrowSize + 'px';
        arrowEl.style.left = '50%';
        arrowEl.style.transform = 'translateX(-50%)';
        break;
      case 'left':
        arrowEl.style.right = '-' + arrowSize + 'px';
        arrowEl.style.top = '50%';
        arrowEl.style.transform = 'translateY(-50%) rotate(90deg)';
        break;
      case 'right':
        arrowEl.style.left = '-' + arrowSize + 'px';
        arrowEl.style.top = '50%';
        arrowEl.style.transform = 'translateY(-50%) rotate(-90deg)';
        break;
    }
  },

  /**
   * Show the popover.
   */
  show: function () {
    if (this._isVisible) return;
    this._showPopover();
    this.onOpen.call(this);
  },

  /**
   * Hide the popover.
   */
  hide: function () {
    if (!this._isVisible) return;
    this._isVisible = false;

    this.element.style.opacity = '0';
    this.element.style.transform = 'scale(0.95)';

    var self = this;
    setTimeout(function () {
      if (!self._isVisible) {
        self.element.style.visibility = 'hidden';
      }
    }, 200);

    if (this.target) {
      this.target.removeAttribute('aria-describedby');
    }

    this.onClose.call(this);
  },

  /**
   * Toggle show/hide.
   */
  toggle: function () {
    if (this._isVisible) {
      this.hide();
    } else {
      this.show();
    }
  },

  /**
   * Update popover title.
   * @param {string} title
   */
  setTitle: function (title) {
    this.title = title;
    var titleEl = this.element.querySelector('.popover-title');
    if (titleEl) {
      titleEl.textContent = title;
    }
    // Show/hide header based on whether we have a title or close button
    var headerEl = this.element.querySelector('.popover-header');
    if (headerEl) {
      headerEl.style.display = (this.title || this.closeButton) ? '' : 'none';
    }
    if (this._isVisible) {
      this._position();
    }
  },

  /**
   * Update popover content.
   * @param {string|HTMLElement} content
   */
  setContent: function (content) {
    this.content = content;
    var bodyEl = this.element.querySelector('.popover-body');
    if (bodyEl) {
      bodyEl.innerHTML = '';
      if (typeof content === 'string') {
        bodyEl.innerHTML = content;
      } else if (content instanceof HTMLElement) {
        bodyEl.appendChild(content);
      }
    }
    if (this._isVisible) {
      this._position();
    }
  },

  /**
   * Check if visible.
   * @returns {boolean}
   */
  isVisible: function () {
    return this._isVisible;
  },

  /**
   * Destroy and cleanup.
   */
  destroy: function () {
    clearTimeout(this._showTimeout);
    clearTimeout(this._hideTimeout);
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
    this.target = null;
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Popover;
}
