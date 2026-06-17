/**
 * Accordion Component
 * Collapsible accordion sections with smooth animation.
 *
 * @param {Object} options - Configuration options
 * @param {Array} [options.items=[]] - Accordion items [{id, title, content, disabled?, icon?, open?}]
 * @param {boolean} [options.multiple=false] - Allow multiple items open at once
 * @param {string} [options.variant='default'] - default, bordered, separated
 * @param {Function} [options.onChange] - Callback when item opens/closes (itemId, isOpen)
 * @param {string} [options.className] - Additional CSS classes
 */
function Accordion(options) {
  this.items = options.items || [];
  this.multiple = options.multiple || false;
  this.variant = options.variant || 'default';
  this.onChange = options.onChange || function () {};
  this.className = options.className || '';

  this.element = null;
  this._itemEls = {};
  this._bodyEls = {};
  this._openItems = [];

  this._init();
}

Accordion.prototype = {
  _init: function () {
    // Track initially open items
    for (var i = 0; i < this.items.length; i++) {
      if (this.items[i].open) {
        this._openItems.push(this.items[i].id);
      }
    }
    this._render();
    this._bindEvents();
  },

  _render: function () {
    var self = this;

    var wrapper = document.createElement('div');
    wrapper.className = 'accordion accordion-' + this.variant;
    if (this.className) {
      wrapper.className += ' ' + this.className;
    }

    for (var i = 0; i < this.items.length; i++) {
      var item = this.items[i];
      var isInitiallyOpen = item.open || false;

      // Item container
      var itemEl = document.createElement('div');
      itemEl.className = 'accordion-item';
      if (isInitiallyOpen) {
        itemEl.classList.add('accordion-item-open');
      }
      if (item.disabled) {
        itemEl.classList.add('accordion-item-disabled');
      }
      itemEl.setAttribute('data-accordion-id', item.id);

      // Header / trigger
      var headerEl = document.createElement('button');
      headerEl.type = 'button';
      headerEl.className = 'accordion-header';
      headerEl.setAttribute('aria-expanded', isInitiallyOpen ? 'true' : 'false');
      headerEl.setAttribute('aria-controls', 'accordion-body-' + item.id);
      headerEl.setAttribute('data-accordion-id', item.id);

      if (item.disabled) {
        headerEl.disabled = true;
        headerEl.setAttribute('aria-disabled', 'true');
      }

      // Icon area (left)
      if (item.icon) {
        var iconSpan = document.createElement('span');
        iconSpan.className = 'accordion-icon';
        iconSpan.innerHTML = item.icon;
        headerEl.appendChild(iconSpan);
      }

      // Title text
      var titleSpan = document.createElement('span');
      titleSpan.className = 'accordion-title';
      titleSpan.textContent = item.title;
      headerEl.appendChild(titleSpan);

      // Expand/collapse arrow indicator
      var arrowSpan = document.createElement('span');
      arrowSpan.className = 'accordion-arrow';
      arrowSpan.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">' +
        '<path d="M4 6l4 4 4-4"/>' +
        '</svg>';
      headerEl.appendChild(arrowSpan);

      itemEl.appendChild(headerEl);

      // Body / content panel
      var bodyEl = document.createElement('div');
      bodyEl.className = 'accordion-body';
      bodyEl.id = 'accordion-body-' + item.id;
      bodyEl.setAttribute('role', 'region');
      bodyEl.setAttribute('aria-labelledby', 'accordion-header-' + item.id);

      if (!isInitiallyOpen) {
        bodyEl.style.maxHeight = '0px';
        bodyEl.style.overflow = 'hidden';
      } else {
        bodyEl.style.maxHeight = 'none';
        bodyEl.style.overflow = '';
      }

      var contentInner = document.createElement('div');
      contentInner.className = 'accordion-content';

      if (typeof item.content === 'string') {
        contentInner.innerHTML = item.content;
      } else if (item.content instanceof HTMLElement) {
        contentInner.appendChild(item.content);
      }

      bodyEl.appendChild(contentInner);
      itemEl.appendChild(bodyEl);

      wrapper.appendChild(itemEl);
      this._itemEls[item.id] = itemEl;
      this._bodyEls[item.id] = bodyEl;
    }

    this.element = wrapper;
  },

  _bindEvents: function () {
    var self = this;

    // Click delegation on headers
    this.element.addEventListener('click', function (e) {
      var headerBtn = e.target.closest('.accordion-header');
      if (!headerBtn || headerBtn.disabled) return;

      var itemId = headerBtn.getAttribute('data-accordion-id');
      self.toggleItem(itemId);
    });

    // Keyboard support
    this.element.addEventListener('keydown', function (e) {
      var headerBtn = e.target.closest('.accordion-header');
      if (!headerBtn) return;

      var headers = Array.prototype.slice.call(
        self.element.querySelectorAll('.accordion-header:not([disabled])')
      );
      var currentIdx = headers.indexOf(headerBtn);

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        var nextIdx = (currentIdx + 1) % headers.length;
        headers[nextIdx].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        var prevIdx = (currentIdx - 1 + headers.length) % headers.length;
        headers[prevIdx].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        headers[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        headers[headers.length - 1].focus();
      }
    });
  },

  /**
   * Toggle an accordion item open/closed.
   * @param {string} itemId - The item ID to toggle
   */
  toggleItem: function (itemId) {
    var isOpen = this._openItems.indexOf(itemId) !== -1;

    if (isOpen) {
      this.closeItem(itemId);
    } else {
      this.openItem(itemId);
    }
  },

  /**
   * Open an accordion item.
   * @param {string} itemId - The item ID to open
   */
  openItem: function (itemId) {
    var itemEl = this._itemEls[itemId];
    var bodyEl = this._bodyEls[itemId];
    if (!itemEl || !bodyEl) return;

    // Check if disabled
    var itemData = null;
    for (var i = 0; i < this.items.length; i++) {
      if (this.items[i].id === itemId) {
        itemData = this.items[i];
        break;
      }
    }
    if (itemData && itemData.disabled) return;

    // If not multiple mode, close other open items first
    if (!this.multiple) {
      for (var j = 0; j < this._openItems.length; j++) {
        if (this._openItems[j] !== itemId) {
          this.closeItem(this._openItems[j]);
        }
      }
    }

    // Already open, skip
    if (this._openItems.indexOf(itemId) !== -1) return;

    // Open animation
    var contentInner = bodyEl.querySelector('.accordion-content');
    if (contentInner) {
      bodyEl.style.maxHeight = '0px';
      bodyEl.style.overflow = 'hidden';
      bodyEl.style.display = '';

      requestAnimationFrame(function () {
        bodyEl.style.transition = 'max-height 0.3s ease-out';
        bodyEl.style.maxHeight = contentInner.scrollHeight + 'px';

        setTimeout(function () {
          bodyEl.style.maxHeight = 'none';
          bodyEl.style.overflow = '';
          bodyEl.style.transition = '';
        }, 310);
      });
    }

    itemEl.classList.add('accordion-item-open');

    // Update aria attributes
    var headerEl = itemEl.querySelector('.accordion-header');
    if (headerEl) {
      headerEl.setAttribute('aria-expanded', 'true');
    }

    this._openItems.push(itemId);
    this.onChange.call(this, itemId, true);
  },

  /**
   * Close an accordion item.
   * @param {string} itemId - The item ID to close
   */
  closeItem: function (itemId) {
    var itemEl = this._itemEls[itemId];
    var bodyEl = this._bodyEls[itemId];
    if (!itemEl || !bodyEl) return;

    var idx = this._openItems.indexOf(itemId);
    if (idx === -1) return;

    // Close animation
    var contentInner = bodyEl.querySelector('.accordion-content');
    if (contentInner) {
      bodyEl.style.maxHeight = contentInner.scrollHeight + 'px';
      bodyEl.style.overflow = 'hidden';

      requestAnimationFrame(function () {
        bodyEl.style.transition = 'max-height 0.25s ease-in';
        bodyEl.style.maxHeight = '0px';

        setTimeout(function () {
          bodyEl.style.display = 'none';
          bodyEl.style.overflow = '';
          bodyEl.style.transition = '';
        }, 260);
      });
    }

    itemEl.classList.remove('accordion-item-open');

    // Update aria attributes
    var headerEl = itemEl.querySelector('.accordion-header');
    if (headerEl) {
      headerEl.setAttribute('aria-expanded', 'false');
    }

    this._openItems.splice(idx, 1);
    this.onChange.call(this, itemId, false);
  },

  /**
   * Get list of currently open item IDs.
   * @returns {Array}
   */
  getOpenItems: function () {
    return this._openItems.slice();
  },

  /**
   * Open all items (only works in multiple mode).
   */
  openAll: function () {
    for (var i = 0; i < this.items.length; i++) {
      if (!this.items[i].disabled) {
        this.openItem(this.items[i].id);
      }
    }
  },

  /**
   * Close all items.
   */
  closeAll: function () {
    var openCopy = this._openItems.slice();
    for (var i = 0; i < openCopy.length; i++) {
      this.closeItem(openCopy[i]);
    }
  },

  /**
   * Mount into container.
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
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
    this._itemEls = {};
    this._bodyEls = {};
    this._openItems = [];
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Accordion;
}
