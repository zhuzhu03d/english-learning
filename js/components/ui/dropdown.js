/**
 * Dropdown Component
 * Dropdown menu with items, dividers, icons, and keyboard navigation.
 *
 * @param {Object} options - Configuration options
 * @param {string} [options.trigger] - Trigger element text or HTML
 * @param {HTMLElement} [options.triggerElement] - Existing trigger element to use
 * @param {Array} [options.items=[]] - Menu items [{label, value, icon?, disabled?, divider?, danger?, onClick?}]
 * @param {string} [options.placement='bottom-start'] - top, bottom, left, right + -start/-end
 * @param {string} [options.triggerMode='click'] - click or hover
 * @param {number} [options.offset=4] - Offset from trigger in pixels
 * @param {Function} [options.onOpen] - Open callback
 * @param {Function} [options.onClose] - Close callback
 * @param {Function} [options.onSelect] - Item select callback (item)
 * @param {string} [options.className] - Additional CSS classes
 */
function Dropdown(options) {
  this.trigger = options.trigger || '';
  this.triggerElement = options.triggerElement || null;
  this.items = options.items || [];
  this.placement = options.placement || 'bottom-start';
  this.triggerMode = options.triggerMode || 'click';
  this.offset = typeof options.offset === 'number' ? options.offset : 4;
  this.onOpen = options.onOpen || function () {};
  this.onClose = options.onClose || function () {};
  this.onSelect = options.onSelect || function () {};
  this.className = options.className || '';

  this.element = null;
  this._triggerEl = null;
  this._menuEl = null;
  this._isOpen = false;
  this._highlightedIndex = -1;
  this._hoverTimeout = null;

  this._init();
}

Dropdown.prototype = {
  _init: function () {
    this._render();
    this._bindEvents();
  },

  _render: function () {
    var self = this;

    var wrapper = document.createElement('div');
    wrapper.className = 'dropdown-wrapper' + (this.className ? ' ' + this.className : '');

    // Trigger element
    if (this.triggerElement) {
      this._triggerEl = this.triggerElement;
      wrapper.appendChild(this._triggerEl);
    } else {
      this._triggerEl = document.createElement('button');
      this._triggerEl.type = 'button';
      this._triggerEl.className = 'dropdown-trigger';
      this._triggerEl.setAttribute('aria-haspopup', 'true');
      this._triggerEl.setAttribute('aria-expanded', 'false');

      if (typeof this.trigger === 'string') {
        // Check if it's HTML (contains tags)
        if (this.trigger.indexOf('<') !== -1) {
          this._triggerEl.innerHTML = this.trigger;
        } else {
          this._triggerEl.textContent = this.trigger;
        }
      }

      // Add dropdown arrow
      var arrow = document.createElement('span');
      arrow.className = 'dropdown-trigger-arrow';
      arrow.innerHTML =
        '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">' +
        '<path d="M3 5l3 3 3-3"/>' +
        '</svg>';
      this._triggerEl.appendChild(arrow);

      wrapper.appendChild(this._triggerEl);
    }

    // Menu panel
    this._menuEl = document.createElement('div');
    this._menuEl.className = 'dropdown-menu';
    this._menuEl.setAttribute('role', 'menu');
    this._menuEl.style.display = 'none';

    this._renderItems();

    wrapper.appendChild(this._menuEl);
    this.element = wrapper;
  },

  _renderItems: function () {
    var self = this;
    this._menuEl.innerHTML = '';

    for (var i = 0; i < this.items.length; i++) {
      var item = this.items[i];

      // Divider item
      if (item.divider) {
        var divider = document.createElement('div');
        divider.className = 'dropdown-divider';
        divider.setAttribute('role', 'separator');
        this._menuEl.appendChild(divider);
        continue;
      }

      // Regular menu item
      var menuItem = document.createElement('div');
      menuItem.className = 'dropdown-item';
      menuItem.setAttribute('role', 'menuitem');
      menuItem.setAttribute('data-index', i);
      menuItem.tabIndex = -1;

      if (item.disabled) {
        menuItem.classList.add('dropdown-item-disabled');
        menuItem.setAttribute('aria-disabled', 'true');
      }
      if (item.danger) {
        menuItem.classList.add('dropdown-item-danger');
      }
      if (item.active) {
        menuItem.classList.add('dropdown-item-active');
      }

      // Icon
      if (item.icon) {
        var iconSpan = document.createElement('span');
        iconSpan.className = 'dropdown-item-icon';
        iconSpan.innerHTML = item.icon;
        menuItem.appendChild(iconSpan);
      }

      // Label
      var labelSpan = document.createElement('span');
      labelSpan.className = 'dropdown-item-label';
      labelSpan.textContent = item.label || '';
      menuItem.appendChild(labelSpan);

      // Shortcut hint (optional)
      if (item.shortcut) {
        var shortcutSpan = document.createElement('span');
        shortcutSpan.className = 'dropdown-item-shortcut';
        shortcutSpan.textContent = item.shortcut;
        menuItem.appendChild(shortcutSpan);
      }

      this._menuEl.appendChild(menuItem);
    }
  },

  _bindEvents: function () {
    var self = this;

    // Click trigger mode
    if (this.triggerMode === 'click') {
      this._triggerEl.addEventListener('click', function (e) {
        e.stopPropagation();
        self.toggle();
      });
    }

    // Hover trigger mode
    if (this.triggerMode === 'hover') {
      this._triggerEl.addEventListener('mouseenter', function () {
        clearTimeout(self._hoverTimeout);
        self._hoverTimeout = setTimeout(function () {
          self.open();
        }, 150);
      });

      this.element.addEventListener('mouseleave', function () {
        clearTimeout(self._hoverTimeout);
        self._hoverTimeout = setTimeout(function () {
          self.close();
        }, 200);
      });

      this.element.addEventListener('mouseenter', function () {
        clearTimeout(self._hoverTimeout);
      });
    }

    // Item click via delegation
    this._menuEl.addEventListener('click', function (e) {
      var itemEl = e.target.closest('.dropdown-item');
      if (!itemEl || itemEl.classList.contains('dropdown-item-disabled')) return;

      var idx = parseInt(itemEl.getAttribute('data-index'), 10);
      var item = self.items[idx];
      if (item) {
        // Call item-specific onClick first
        if (typeof item.onClick === 'function') {
          item.onClick.call(self, item);
        }
        // Then call global onSelect
        self.onSelect.call(self, item);
        self.close();
      }
    });

    // Keyboard navigation on trigger
    this._triggerEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        self.open();
        self._highlightedIndex = self._getFirstEnabledIndex();
        self._updateHighlight();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        self.open();
        self._highlightedIndex = self._getLastEnabledIndex();
        self._updateHighlight();
      }
    });

    // Keyboard navigation in menu
    this._menuEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        self._moveHighlight(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        self._moveHighlight(-1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        self._selectHighlighted();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        self.close();
        self._triggerEl.focus();
      }
    });

    // Close on outside click
    document.addEventListener('click', function (e) {
      if (self._isOpen && !self.element.contains(e.target)) {
        self.close();
      }
    });

    // Highlight on hover
    this._menuEl.addEventListener('mousemove', function (e) {
      var itemEl = e.target.closest('.dropdown-item');
      if (itemEl && !itemEl.classList.contains('dropdown-item-disabled')) {
        var idx = parseInt(itemEl.getAttribute('data-index'), 10);
        self._highlightedIndex = idx;
        self._updateHighlight();
      }
    });
  },

  _getFirstEnabledIndex: function () {
    for (var i = 0; i < this.items.length; i++) {
      if (!this.items[i].divider && !this.items[i].disabled) return i;
    }
    return -1;
  },

  _getLastEnabledIndex: function () {
    for (var i = this.items.length - 1; i >= 0; i--) {
      if (!this.items[i].divider && !this.items[i].disabled) return i;
    }
    return -1;
  },

  _moveHighlight: function (direction) {
    var items = this._menuEl.querySelectorAll('.dropdown-item:not(.dropdown-item-disabled)');
    var enabledIndices = [];
    for (var i = 0; i < items.length; i++) {
      enabledIndices.push(parseInt(items[i].getAttribute('data-index'), 10));
    }

    if (enabledIndices.length === 0) return;

    var currentPos = enabledIndices.indexOf(this._highlightedIndex);
    if (currentPos === -1) currentPos = direction > 0 ? -1 : enabledIndices.length;

    var nextPos = currentPos + direction;
    if (nextPos < 0) nextPos = enabledIndices.length - 1;
    if (nextPos >= enabledIndices.length) nextPos = 0;

    this._highlightedIndex = enabledIndices[nextPos];
    this._updateHighlight();
  },

  _updateHighlight: function () {
    var items = this._menuEl.querySelectorAll('.dropdown-item');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.remove('dropdown-item-highlighted');
    }

    if (this._highlightedIndex >= 0) {
      var highlighted = this._menuEl.querySelector(
        '.dropdown-item[data-index="' + this._highlightedIndex + '"]'
      );
      if (highlighted) {
        highlighted.classList.add('dropdown-item-highlighted');
        highlighted.scrollIntoView({ block: 'nearest' });
        highlighted.focus();
      }
    }
  },

  _selectHighlighted: function () {
    if (this._highlightedIndex >= 0 && this.items[this._highlightedIndex]) {
      var item = this.items[this._highlightedIndex];
      if (!item.disabled && !item.divider) {
        if (typeof item.onClick === 'function') {
          item.onClick.call(this, item);
        }
        this.onSelect.call(this, item);
        this.close();
      }
    }
  },

  _positionMenu: function () {
    if (!this._triggerEl || !this._menuEl) return;

    var triggerRect = this._triggerEl.getBoundingClientRect();
    var menuRect = this._menuEl.getBoundingClientRect();
    var viewportWidth = window.innerWidth;
    var viewportHeight = window.innerHeight;

    // Reset position
    this._menuEl.style.position = 'absolute';

    var top = 0;
    var left = 0;

    // Determine base position based on placement
    if (this.placement.indexOf('bottom') !== -1) {
      top = triggerRect.bottom + this.offset;
    } else if (this.placement.indexOf('top') !== -1) {
      top = triggerRect.top - menuRect.height - this.offset;
    }

    if (this.placement.indexOf('left') !== -1 || this.placement.indexOf('start') !== -1) {
      left = triggerRect.left;
    } else if (this.placement.indexOf('right') !== -1 || this.placement.indexOf('end') !== -1) {
      left = triggerRect.right - menuRect.width;
    }

    // Adjust for side placements
    if (this.placement.indexOf('left') === 0 && this.placement.indexOf('start') === -1) {
      left = triggerRect.left - menuRect.width - this.offset;
      top = triggerRect.top;
    } else if (this.placement.indexOf('right') === 0 && this.placement.indexOf('end') === -1) {
      left = triggerRect.right + this.offset;
      top = triggerRect.top;
    }

    // Keep within viewport bounds
    if (left + menuRect.width > viewportWidth) {
      left = viewportWidth - menuRect.width - 8;
    }
    if (left < 0) left = 8;
    if (top + menuRect.height > viewportHeight) {
      top = viewportHeight - menuRect.height - 8;
    }
    if (top < 0) top = 8;

    this._menuEl.style.top = top + 'px';
    this._menuEl.style.left = left + 'px';
  },

  /**
   * Open the dropdown.
   */
  open: function () {
    if (this._isOpen) return;
    this._isOpen = true;

    this._menuEl.style.display = 'block';
    this._positionMenu();

    requestAnimationFrame(function () {
      self._menuEl.classList.add('dropdown-menu-visible');
    });

    this._triggerEl.setAttribute('aria-expanded', 'true');
    this.onOpen.call(this);
    var self = this;
  },

  /**
   * Close the dropdown.
   */
  close: function () {
    if (!this._isOpen) return;
    this._isOpen = false;

    this._menuEl.classList.remove('dropdown-menu-visible');

    var self = this;
    setTimeout(function () {
      if (!self._isOpen) {
        self._menuEl.style.display = 'none';
      }
    }, 200);

    this._triggerEl.setAttribute('aria-expanded', 'false');
    this._highlightedIndex = -1;
    this.onClose.call(this);
  },

  /**
   * Toggle open/close.
   */
  toggle: function () {
    if (this._isOpen) {
      this.close();
    } else {
      this.open();
    }
  },

  /**
   * Update dropdown items.
   * @param {Array} newItems - New items array
   */
  setItems: function (newItems) {
    this.items = newItems || [];
    this._renderItems();
  },

  /**
   * Check if dropdown is open.
   * @returns {boolean}
   */
  isOpen: function () {
    return this._isOpen;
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
    this.close();
    clearTimeout(this._hoverTimeout);
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
    this._triggerEl = null;
    this._menuEl = null;
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Dropdown;
}
