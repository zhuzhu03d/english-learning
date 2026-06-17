/**
 * Select Component
 * Custom select dropdown with search, multi-select option, and option groups.
 *
 * @param {Object} options - Configuration options
 * @param {Array} [options.options=[]] - Array of option objects {value, label, disabled?, group?}
 * @param {string|Array} [options.value] - Selected value(s)
 * @param {string} [options.placeholder='Select...'] - Placeholder text
 * @param {string} [options.label] - Label text
 * @param {boolean} [options.multiple=false] - Enable multi-select
 * @param {boolean} [options.searchable=false] - Enable search/filter
 * @param {boolean} [options.clearable=false] - Show clear button
 * @param {boolean} [options.disabled=false] - Disabled state
 * @param {Function} [options.onChange] - Selection change callback
 * @param {string} [options.searchPlaceholder='Search...'] - Search input placeholder
 * @param {number} [options.maxVisibleItems=8] - Max items visible before scroll
 */
function Select(options) {
  this.options = options.options || [];
  this.value = options.value || (options.multiple ? [] : '');
  this.placeholder = options.placeholder || 'Select...';
  this.label = options.label || '';
  this.multiple = options.multiple || false;
  this.searchable = options.searchable || false;
  this.clearable = options.clearable || false;
  this.disabled = options.disabled || false;
  this.onChange = options.onChange || function () {};
  this.searchPlaceholder = options.searchPlaceholder || 'Search...';
  this.maxVisibleItems = options.maxVisibleItems || 8;

  this.element = null;
  this._triggerEl = null;
  this._dropdownEl = null;
  this._searchInput = null;
  this._optionList = null;
  this._isOpen = false;
  this._filteredOptions = [];
  this._highlightedIndex = -1;
  this._id = 'select-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
  this._init();
}

Select.prototype = {
  _init: function () {
    this._filteredOptions = this.options.slice();
    this._render();
    this._bindEvents();
  },

  _render: function () {
    var self = this;
    var wrapper = document.createElement('div');
    wrapper.className = 'select-wrapper';

    // Label
    if (this.label) {
      var label = document.createElement('label');
      label.className = 'select-label';
      label.setAttribute('for', this._id);
      label.textContent = this.label;
      wrapper.appendChild(label);
    }

    // Trigger element
    this._triggerEl = document.createElement('button');
    this._triggerEl.type = 'button';
    this._triggerEl.id = this._id;
    this._triggerEl.className = 'select-trigger';
    this._triggerEl.setAttribute('aria-haspopup', 'listbox');
    this._triggerEl.setAttribute('aria-expanded', 'false');

    // Selected values display
    var selectedDisplay = document.createElement('span');
    selectedDisplay.className = 'select-display';
    selectedDisplay.textContent = this._getDisplayText();
    this._triggerEl.appendChild(selectedDisplay);

    // Arrow icon
    var arrow = document.createElement('span');
    arrow.className = 'select-arrow';
    arrow.innerHTML =
      '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">' +
      '<path d="M2 4l4 4 4-4"/>' +
      '</svg>';
    this._triggerEl.appendChild(arrow);

    // Clear button
    if (this.clearable) {
      var clearBtn = document.createElement('span');
      clearBtn.className = 'select-clear';
      clearBtn.innerHTML = '&times;';
      clearBtn.style.display = 'none';
      this._clearBtn = clearBtn;
      this._triggerEl.appendChild(clearBtn);
    }

    if (this.disabled) {
      this._triggerEl.disabled = true;
      wrapper.classList.add('select-disabled');
    }

    wrapper.appendChild(this._triggerEl);

    // Dropdown panel
    this._dropdownEl = document.createElement('div');
    this._dropdownEl.className = 'select-dropdown';
    this._dropdownEl.setAttribute('role', 'listbox');
    this._dropdownEl.setAttribute('aria-label', this.label || 'Select options');

    if (this.multiple) {
      this._dropdownEl.setAttribute('aria-multiselectable', 'true');
    }

    // Search input
    if (this.searchable) {
      var searchWrapper = document.createElement('div');
      searchWrapper.className = 'select-search-wrapper';

      this._searchInput = document.createElement('input');
      this._searchInput.type = 'text';
      this._searchInput.className = 'select-search-input';
      this._searchInput.placeholder = this.searchPlaceholder;
      this._searchInput.setAttribute('role', 'searchbox');
      searchWrapper.appendChild(this._searchInput);
      this._dropdownEl.appendChild(searchWrapper);
    }

    // Options list container
    this._optionList = document.createElement('div');
    this._optionList.className = 'select-options';
    this._optionList.style.maxHeight = (this.maxVisibleItems * 36) + 'px';
    this._renderOptions();
    this._dropdownEl.appendChild(this._optionList);

    wrapper.appendChild(this._dropdownEl);
    this.element = wrapper;

    this._updateClearButton();
  },

  _renderOptions: function () {
    var self = this;
    this._optionList.innerHTML = '';

    if (this._filteredOptions.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'select-empty';
      empty.textContent = 'No options found';
      this._optionList.appendChild(empty);
      return;
    }

    // Group options by group property
    var groups = {};
    var ungrouped = [];
    for (var i = 0; i < this._filteredOptions.length; i++) {
      var opt = this._filteredOptions[i];
      if (opt.group) {
        if (!groups[opt.group]) groups[opt.group] = [];
        groups[opt.group].push(opt);
      } else {
        ungrouped.push(opt);
      }
    }

    // Render ungrouped options first
    this._renderOptionGroup(ungrouped, null);

    // Render grouped options
    var groupNames = Object.keys(groups);
    for (var g = 0; g < groupNames.length; g++) {
      var groupLabel = document.createElement('div');
      groupLabel.className = 'select-group-label';
      groupLabel.textContent = groupNames[g];
      this._optionList.appendChild(groupLabel);
      this._renderOptionGroup(groups[groupNames[g]], groupNames[g]);
    }
  },

  _renderOptionGroup: function (opts, groupName) {
    var self = this;
    for (var i = 0; i < opts.length; i++) {
      var opt = opts[i];
      var item = document.createElement('div');
      item.className = 'select-option';
      item.setAttribute('role', 'option');
      item.setAttribute('data-value', opt.value);
      item.setAttribute('data-index', i);

      if (this._isSelected(opt.value)) {
        item.classList.add('select-option-selected');
        item.setAttribute('aria-selected', 'true');
      } else {
        item.setAttribute('aria-selected', 'false');
      }
      if (opt.disabled) {
        item.classList.add('select-option-disabled');
        item.setAttribute('aria-disabled', 'true');
      }

      // Checkbox for multi-select
      if (this.multiple) {
        var checkbox = document.createElement('span');
        checkbox.className = 'select-option-checkbox';
        checkbox.innerHTML = this._isSelected(opt.value)
          ? '<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M11.5 3.5L5.5 10.5L2.5 7.5" stroke="white" stroke-width="1.5" fill="none"/></svg>'
          : '';
        item.appendChild(checkbox);
      }

      var labelSpan = document.createElement('span');
      labelSpan.className = 'select-option-label';
      labelSpan.textContent = opt.label;
      item.appendChild(labelSpan);

      this._optionList.appendChild(item);
    }
  },

  _isSelected: function (value) {
    if (this.multiple) {
      return Array.isArray(this.value) && this.value.indexOf(value) !== -1;
    }
    return this.value === value;
  },

  _getDisplayText: function () {
    if (this.multiple && Array.isArray(this.value) && this.value.length > 0) {
      var labels = [];
      for (var i = 0; i < this.options.length; i++) {
        if (this.value.indexOf(this.options[i].value) !== -1) {
          labels.push(this.options[i].label);
        }
      }
      return labels.join(', ');
    } else if (!this.multiple && this.value) {
      for (var j = 0; j < this.options.length; j++) {
        if (this.options[j].value === this.value) {
          return this.options[j].label;
        }
      }
    }
    return this.placeholder;
  },

  _bindEvents: function () {
    var self = this;

    // Toggle dropdown on trigger click
    this._triggerEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (self.disabled) return;

      // Check if clicking the clear button
      if (self.clearable && e.target.classList.contains('select-clear')) {
        self.clearSelection();
        return;
      }

      self.toggle();
    });

    // Option selection via delegation
    this._optionList.addEventListener('click', function (e) {
      var optionEl = e.target.closest('.select-option');
      if (!optionEl || optionEl.classList.contains('select-option-disabled')) return;

      var value = optionEl.getAttribute('data-value');
      self.selectValue(value);
    });

    // Search input
    if (this._searchInput) {
      this._searchInput.addEventListener('input', function (e) {
        self.filter(e.target.value);
      });
      this._searchInput.addEventListener('keydown', function (e) {
        e.stopPropagation();
        self._handleKeyNav(e);
      });
    }

    // Keyboard navigation on trigger
    this._triggerEl.addEventListener('keydown', function (e) {
      self._handleTriggerKey(e);
    });

    // Close on outside click
    document.addEventListener('click', function (e) {
      if (!self.element.contains(e.target)) {
        self.close();
      }
    });

    // Close on escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && self._isOpen) {
        self.close();
        self._triggerEl.focus();
      }
    });
  },

  _handleTriggerKey: function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      this.open();
      this._highlightedIndex = 0;
      this._updateHighlight();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.open();
      this._highlightedIndex = this._getVisibleOptions().length - 1;
      this._updateHighlight();
    }
  },

  _handleKeyNav: function (e) {
    var visibleOpts = this._getVisibleOptions();

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this._highlightedIndex = Math.min(this._highlightedIndex + 1, visibleOpts.length - 1);
      this._updateHighlight();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this._highlightedIndex = Math.max(this._highlightedIndex - 1, 0);
      this._updateHighlight();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visibleOpts[this._highlightedIndex]) {
        this.selectValue(visibleOpts[this._highlightedIndex].value);
      }
    }
  },

  _getVisibleOptions: function () {
    var items = this._optionList.querySelectorAll('.select-option:not(.select-option-disabled)');
    var result = [];
    for (var i = 0; i < items.length; i++) {
      var val = items[i].getAttribute('data-value');
      for (var j = 0; j < this._filteredOptions.length; j++) {
        if (this._filteredOptions[j].value === val) {
          result.push(this._filteredOptions[j]);
          break;
        }
      }
    }
    return result;
  },

  _updateHighlight: function () {
    var items = this._optionList.querySelectorAll('.select-option');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.remove('select-option-highlighted');
    }
    var visibleItems = this._optionList.querySelectorAll('.select-option:not(.select-option-disabled)');
    if (visibleItems[this._highlightedIndex]) {
      visibleItems[this._highlightedIndex].classList.add('select-option-highlighted');
      visibleItems[this._highlightedIndex].scrollIntoView({ block: 'nearest' });
    }
  },

  _updateClearButton: function () {
    if (this._clearBtn) {
      var hasValue = this.multiple
        ? (Array.isArray(this.value) && this.value.length > 0)
        : !!this.value;
      this._clearBtn.style.display = hasValue ? 'inline-block' : 'none';
    }
  },

  /**
   * Open the dropdown.
   */
  open: function () {
    if (this._isOpen || this.disabled) return;
    this._isOpen = true;
    this._triggerEl.setAttribute('aria-expanded', 'true');
    this._dropdownEl.classList.add('select-dropdown-open');
    this.element.classList.add('select-open');
    if (this._searchInput) {
      setTimeout(function () { self._searchInput.focus(); }, 50);
    }
    var self = this;
  },

  /**
   * Close the dropdown.
   */
  close: function () {
    if (!this._isOpen) return;
    this._isOpen = false;
    this._triggerEl.setAttribute('aria-expanded', 'false');
    this._dropdownEl.classList.remove('select-dropdown-open');
    this.element.classList.remove('select-open');
    this._highlightedIndex = -1;
    if (this._searchInput) {
      this._searchInput.value = '';
      this.filter('');
    }
  },

  /**
   * Toggle dropdown open/close.
   */
  toggle: function () {
    if (this._isOpen) {
      this.close();
    } else {
      this.open();
    }
  },

  /**
   * Filter options by search term.
   * @param {string} term - Search term
   */
  filter: function (term) {
    term = (term || '').toLowerCase();
    if (!term) {
      this._filteredOptions = this.options.slice();
    } else {
      this._filteredOptions = [];
      for (var i = 0; i < this.options.length; i++) {
        if (this.options[i].label.toLowerCase().indexOf(term) !== -1 ||
            String(this.options[i].value).toLowerCase().indexOf(term) !== -1) {
          this._filteredOptions.push(this.options[i]);
        }
      }
    }
    this._renderOptions();
    this._highlightedIndex = 0;
    this._updateHighlight();
  },

  /**
   * Select a value.
   * @param {string} value - Option value to select
   */
  selectValue: function (value) {
    if (this.multiple) {
      if (!Array.isArray(this.value)) this.value = [];
      var idx = this.value.indexOf(value);
      if (idx !== -1) {
        this.value.splice(idx, 1);
      } else {
        this.value.push(value);
      }
    } else {
      this.value = value;
      this.close();
    }

    this._updateDisplay();
    this._renderOptions();
    this._updateClearButton();
    this.onChange.call(this, this.value);
  },

  /**
   * Clear all selections.
   */
  clearSelection: function () {
    this.value = this.multiple ? [] : '';
    this._updateDisplay();
    this._renderOptions();
    this._updateClearButton();
    this.onChange.call(this, this.value);
  },

  _updateDisplay: function () {
    var display = this._triggerEl.querySelector('.select-display');
    if (display) {
      display.textContent = this._getDisplayText();
    }
  },

  /**
   * Set options array.
   * @param {Array} newOptions - New options array
   */
  setOptions: function (newOptions) {
    this.options = newOptions || [];
    this._filteredOptions = this.options.slice();
    this._renderOptions();
  },

  /**
   * Get current selected value(s).
   * @returns {string|Array}
   */
  getValue: function () {
    return this.value;
  },

  /**
   * Set selected value(s).
   * @param {string|Array} val
   */
  setValue: function (val) {
    this.value = val;
    this._updateDisplay();
    this._renderOptions();
    this._updateClearButton();
  },

  /**
   * Set disabled state.
   * @param {boolean} disabled
   */
  setDisabled: function (disabled) {
    this.disabled = disabled;
    if (this._triggerEl) {
      this._triggerEl.disabled = disabled;
    }
    if (this.element) {
      this.element.classList.toggle('select-disabled', disabled);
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
    this.close();
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
    this._triggerEl = null;
    this._dropdownEl = null;
    this._searchInput = null;
    this._optionList = null;
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Select;
}
