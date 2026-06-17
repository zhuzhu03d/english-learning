/**
 * Tooltip Component
 * Tooltip that positions itself automatically (top/bottom/left/right).
 *
 * @param {Object} options - Configuration options
 * @param {HTMLElement} [options.target] - Target element to attach tooltip to
 * @param {string} [options.content=''] - Tooltip text content
 * @param {string} [options.placement='top'] - top, bottom, left, right
 * @param {string} [options.trigger='hover'] - hover, click, focus, manual
 * @param {number} [options.delay=200] - Show/hide delay in ms
 * @param {number} [options.offset=8] - Offset from target in pixels
 * @param {boolean} [options.arrow=true] - Show arrow indicator
 * @param {string} [options.variant='dark'] - dark, light
 * @param {number} [options.maxWidth=250] - Max width of tooltip
 */
function Tooltip(options) {
  this.target = options.target || null;
  this.content = options.content || '';
  this.placement = options.placement || 'top';
  this.trigger = options.trigger || 'hover';
  this.delay = typeof options.delay === 'number' ? options.delay : 200;
  this.offset = typeof options.offset === 'number' ? options.offset : 8;
  this.arrow = options.arrow !== false;
  this.variant = options.variant || 'dark';
  this.maxWidth = options.maxWidth || 250;

  this.element = null;
  this._isVisible = false;
  this._showTimeout = null;
  this._hideTimeout = null;
  this._id = 'tooltip-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);

  if (this.target) {
    this._init();
  }
}

Tooltip.prototype = {
  _init: function () {
    this._render();
    this._bindEvents();
  },

  _render: function () {
    var self = this;

    // Create tooltip element
    this.element = document.createElement('div');
    this.element.className = 'tooltip tooltip-' + this.variant;
    this.element.id = this._id;
    this.element.setAttribute('role', 'tooltip');
    this.element.style.position = 'absolute';
    this.element.style.maxWidth = this.maxWidth + 'px';
    this.element.style.pointerEvents = 'none';
    this.element.style.zIndex = '9999';
    this.element.style.opacity = '0';
    this.element.style.visibility = 'hidden';
    this.element.style.transition = 'opacity 0.15s ease, visibility 0.15s ease';

    // Content
    var contentEl = document.createElement('div');
    contentEl.className = 'tooltip-content';
    contentEl.textContent = this.content;
    this.element.appendChild(contentEl);

    // Arrow
    if (this.arrow) {
      var arrowEl = document.createElement('div');
      arrowEl.className = 'tooltip-arrow';
      arrowEl.innerHTML =
        '<svg width="12" height="6" viewBox="0 0 12 6" fill="currentColor">' +
        '<path d="M0 6L6 0L12 6"/>' +
        '</svg>';
      this.element.appendChild(arrowEl);
    }

    document.body.appendChild(this.element);
  },

  _bindEvents: function () {
    var self = this;

    if (!this.target) return;

    switch (this.trigger) {
      case 'hover':
        this.target.addEventListener('mouseenter', function () {
          self._scheduleShow();
        });
        this.target.addEventListener('mouseleave', function () {
          self._scheduleHide();
        });
        // Also handle mouse leave on the tooltip itself
        this.element.addEventListener('mouseenter', function () {
          clearTimeout(self._hideTimeout);
        });
        this.element.addEventListener('mouseleave', function () {
          self._scheduleHide();
        });
        break;

      case 'click':
        this.target.addEventListener('click', function (e) {
          e.stopPropagation();
          if (self._isVisible) {
            self.hide();
          } else {
            self.show();
          }
        });
        break;

      case 'focus':
        this.target.addEventListener('focus', function () {
          self.show();
        });
        this.target.addEventListener('blur', function () {
          self.hide();
        });
        break;

      case 'manual':
        // No automatic events; user calls show/hide manually
        break;
    }
  },

  _scheduleShow: function () {
    var self = this;
    clearTimeout(this._hideTimeout);
    this._showTimeout = setTimeout(function () {
      self.show();
    }, this.delay);
  },

  _scheduleHide: function () {
    var self = this;
    clearTimeout(this._showTimeout);
    this._hideTimeout = setTimeout(function () {
      self.hide();
    }, this.delay > 50 ? this.delay / 2 : 50);
  },

  /**
   * Calculate and set position of the tooltip.
   */
  _position: function () {
    if (!this.target || !this.element) return;

    var targetRect = this.target.getBoundingClientRect();
    var tooltipRect = this.element.getBoundingClientRect();
    var viewportWidth = window.innerWidth;
    var viewportHeight = window.innerHeight;

    var top = 0;
    var left = 0;

    // Base positioning based on placement
    switch (this.placement) {
      case 'top':
        top = targetRect.top - tooltipRect.height - this.offset;
        left = targetRect.left + (targetRect.width - tooltipRect.width) / 2;
        break;
      case 'bottom':
        top = targetRect.bottom + this.offset;
        left = targetRect.left + (targetRect.width - tooltipRect.width) / 2;
        break;
      case 'left':
        top = targetRect.top + (targetRect.height - tooltipRect.height) / 2;
        left = targetRect.left - tooltipRect.width - this.offset;
        break;
      case 'right':
        top = targetRect.top + (targetRect.height - tooltipRect.height) / 2;
        left = targetRect.right + this.offset;
        break;
    }

    // Flip if out of viewport bounds
    var placements = ['top', 'bottom', 'left', 'right'];
    var currentPlacementIndex = placements.indexOf(this.placement);

    // Check horizontal bounds
    if (left < 8) left = 8;
    if (left + tooltipRect.width > viewportWidth - 8) {
      left = viewportWidth - tooltipRect.width - 8;
    }

    // Check vertical bounds
    if (top < 8) {
      // Try flipping to bottom
      top = targetRect.bottom + this.offset;
    }
    if (top + tooltipRect.height > viewportHeight - 8) {
      // Try flipping to top
      top = targetRect.top - tooltipRect.height - this.offset;
    }

    // Final safety clamp
    top = Math.max(8, Math.min(top, viewportHeight - tooltipRect.height - 8));
    left = Math.max(8, Math.min(left, viewportWidth - tooltipRect.width - 8));

    this.element.style.top = top + 'px';
    this.element.style.left = left + 'px';

    // Position the arrow
    if (this.arrow) {
      this._positionArrow(targetRect, tooltipRect);
    }
  },

  _positionArrow: function (targetRect, tooltipRect) {
    var arrowEl = this.element.querySelector('.tooltip-arrow');
    if (!arrowEl) return;

    var arrowSize = 6; // Half the SVG size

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
   * Show the tooltip.
   */
  show: function () {
    if (this._isVisible || !this.content) return;
    this._isVisible = true;

    // Update content in case it changed
    var contentEl = this.element.querySelector('.tooltip-content');
    if (contentEl) {
      contentEl.textContent = this.content;
    }

    this._position();

    this.element.style.visibility = 'visible';
    requestAnimationFrame(function () {
      self.element.style.opacity = '1';
    });

    // Set aria attribute on target
    if (this.target) {
      this.target.setAttribute('aria-describedby', this._id);
    }
    var self = this;
  },

  /**
   * Hide the tooltip.
   */
  hide: function () {
    if (!this._isVisible) return;
    this._isVisible = false;

    this.element.style.opacity = '0';

    var self = this;
    setTimeout(function () {
      if (!self._isVisible) {
        self.element.style.visibility = 'hidden';
      }
    }, 150);

    if (this.target) {
      this.target.removeAttribute('aria-describedby');
    }
  },

  /**
   * Update tooltip content.
   * @param {string} content - New content text
   */
  setContent: function (content) {
    this.content = content;
    var contentEl = this.element.querySelector('.tooltip-content');
    if (contentEl) {
      contentEl.textContent = content;
    }
    if (this._isVisible) {
      this._position();
    }
  },

  /**
   * Change placement.
   * @param {string} placement - New placement (top/bottom/left/right)
   */
  setPlacement: function (placement) {
    this.placement = placement;
    if (this._isVisible) {
      this._position();
    }
  },

  /**
   * Set a new target element.
   * @param {HTMLElement} newTarget
   */
  setTarget: function (newTarget) {
    // Remove old event listeners by recreating
    if (this.target && this.trigger !== 'manual') {
      // Clone and replace to remove listeners (simple approach)
      // In production, would use proper event cleanup
    }
    this.target = newTarget;
    if (newTarget) {
      this._bindEvents();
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

// Static factory method for quick tooltips
Tooltip.attach = function (targetElement, content, placement) {
  return new Tooltip({
    target: targetElement,
    content: content,
    placement: placement || 'top',
  });
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Tooltip;
}
