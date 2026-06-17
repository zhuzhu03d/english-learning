/**
 * Input Component
 * Text input with label, placeholder, validation, error messages, and prefix/suffix icons.
 *
 * @param {Object} options - Configuration options
 * @param {string} [options.label] - Input label text
 * @param {string} [options.placeholder] - Placeholder text
 * @param {string} [options.type='text'] - Input type (text, email, password, number, etc.)
 * @param {string} [options.value=''] - Initial value
 * @param {string} [options.name] - Input name attribute
 * @param {string} [options.id] - Input id attribute
 * @param {boolean} [options.required=false] - Required field indicator
 * @param {boolean} [options.disabled=false] - Disabled state
 * @param {boolean} [options.readonly=false] - Read-only state
 * @param {string} [options.prefixIcon] - Prefix icon HTML string
 * @param {string} [options.suffixIcon] - Suffix icon HTML string
 * @param {string} [options.helperText] - Helper text below input
 * @param {number} [options.maxLength] - Maximum character length
 * @param {number} [options.minLength] - Minimum character length
 * @param {Function} [options.onChange] - Value change callback
 * @param {Function} [options.onFocus] - Focus callback
 * @param {Function} [options.onBlur] - Blur callback
 * @param {Function} [options.onEnter] - Enter key press callback
 * @param {Object} [options.validation] - Validation rules
 */
function Input(options) {
  this.label = options.label || '';
  this.placeholder = options.placeholder || '';
  this.type = options.type || 'text';
  this.value = options.value || '';
  this.name = options.name || '';
  this.id = options.id || 'input-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
  this.required = options.required || false;
  this.disabled = options.disabled || false;
  this.readonly = options.readonly || false;
  this.prefixIcon = options.prefixIcon || '';
  this.suffixIcon = options.suffixIcon || '';
  this.helperText = options.helperText || '';
  this.maxLength = options.maxLength;
  this.minLength = options.minLength;
  this.onChange = options.onChange || function () {};
  this.onFocus = options.onFocus || function () {};
  this.onBlur = options.onBlur || function () {};
  this.onEnter = options.onEnter || function () {};
  this.validation = options.validation || null;

  this.element = null; // Wrapper element
  this._inputEl = null;
  this._labelEl = null;
  this._errorEl = null;
  this._helperEl = null;
  this._prefixEl = null;
  this._suffixEl = null;
  this._countEl = null;
  this._errors = [];
  this._touched = false;
  this._init();
}

Input.prototype = {
  _init: function () {
    this._render();
    this._bindEvents();
  },

  _render: function () {
    var self = this;
    var wrapper = document.createElement('div');
    wrapper.className = 'input-wrapper';

    // Label
    if (this.label) {
      this._labelEl = document.createElement('label');
      this._labelEl.className = 'input-label';
      this._labelEl.setAttribute('for', this.id);
      this._labelEl.innerHTML = this.label;
      if (this.required) {
        var reqMark = document.createElement('span');
        reqMark.className = 'input-required-mark';
        reqMark.textContent = '*';
        reqMark.setAttribute('aria-hidden', 'true');
        this._labelEl.appendChild(reqMark);
      }
      wrapper.appendChild(this._labelEl);
    }

    // Input container (holds input + icons)
    var inputContainer = document.createElement('div');
    inputContainer.className = 'input-container';

    // Prefix icon
    if (this.prefixIcon) {
      this._prefixEl = document.createElement('span');
      this._prefixEl.className = 'input-prefix-icon';
      this._prefixEl.innerHTML = this.prefixIcon;
      inputContainer.appendChild(this._prefixEl);
    }

    // Actual input element
    this._inputEl = document.createElement('input');
    this._inputEl.type = this.type;
    this._inputEl.id = this.id;
    this._inputEl.name = this.name;
    this._inputEl.value = this.value;
    this._inputEl.placeholder = this.placeholder;
    this._inputEl.className = 'input-field';
    this._inputEl.setAttribute('aria-invalid', 'false');

    if (this.required) {
      this._inputEl.setAttribute('aria-required', 'true');
    }
    if (this.disabled) {
      this._inputEl.disabled = true;
    }
    if (this.readonly) {
      this._inputEl.readOnly = true;
    }
    if (this.maxLength !== undefined && this.maxLength !== null) {
      this._inputEl.maxLength = this.maxLength;
    }
    if (this.minLength !== undefined && this.minLength !== null) {
      this._inputEl.minLength = this.minLength;
    }

    inputContainer.appendChild(this._inputEl);

    // Suffix icon
    if (this.suffixIcon) {
      this._suffixEl = document.createElement('span');
      this._suffixEl.className = 'input-suffix-icon';
      this._suffixEl.innerHTML = this.suffixIcon;
      inputContainer.appendChild(this._suffixEl);
    }

    wrapper.appendChild(inputContainer);

    // Character count (if maxLength set)
    if (this.maxLength) {
      var countWrapper = document.createElement('div');
      countWrapper.className = 'input-char-count';
      this._countEl = document.createElement('span');
      this._countEl.textContent = '0 / ' + this.maxLength;
      countWrapper.appendChild(this._countEl);
      wrapper.appendChild(countWrapper);
    }

    // Error message area
    this._errorEl = document.createElement('div');
    this._errorEl.className = 'input-error-message';
    this._errorEl.style.display = 'none';
    this._errorEl.setAttribute('role', 'alert');
    wrapper.appendChild(this._errorEl);

    // Helper text
    if (this.helperText) {
      this._helperEl = document.createElement('div');
      this._helperEl.className = 'input-helper-text';
      this._helperEl.textContent = this.helperText;
      wrapper.appendChild(this._helperEl);
    }

    this.element = wrapper;
  },

  _bindEvents: function () {
    var self = this;

    this._inputEl.addEventListener('input', function (e) {
      self.value = e.target.value;
      self._updateCharCount();
      if (self._touched) {
        self.validate();
      }
      self.onChange.call(self, self.value, e);
    });

    this._inputEl.addEventListener('focus', function (e) {
      self.element.classList.add('input-focused');
      self.onFocus.call(self, e);
    });

    this._inputEl.addEventListener('blur', function (e) {
      self.element.classList.remove('input-focused');
      self._touched = true;
      self.validate();
      self.onBlur.call(self, e);
    });

    this._inputEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        self.onEnter.call(self, self.value, e);
      }
    });
  },

  _updateCharCount: function () {
    if (this._countEl && this.maxLength) {
      var len = (this.value || '').length;
      this._countEl.textContent = len + ' / ' + this.maxLength;
      if (len > this.maxLength * 0.9) {
        this._countEl.parentElement.classList.add('input-count-warning');
      } else {
        this._countEl.parentElement.classList.remove('input-count-warning');
      }
    }
  },

  /**
   * Validate the input against configured rules.
   * @returns {boolean} Whether the input is valid
   */
  validate: function () {
    this._errors = [];
    var val = this.value;

    // Required check
    if (this.required && (!val || val.trim() === '')) {
      this._errors.push((this.label || 'This field') + ' is required.');
    }

    // Min length
    if (this.minLength && val.length < this.minLength) {
      this._errors.push(
        'Must be at least ' + this.minLength + ' characters long.'
      );
    }

    // Max length
    if (this.maxLength && val.length > this.maxLength) {
      this._errors.push(
        'Must be no more than ' + this.maxLength + ' characters long.'
      );
    }

    // Custom validation object
    if (this.validation) {
      var v = this.validation;

      // Pattern/regex
      if (v.pattern && val) {
        var regex = typeof v.pattern === 'string' ? new RegExp(v.pattern) : v.pattern;
        if (!regex.test(val)) {
          this._errors.push(v.patternMessage || 'Invalid format.');
        }
      }

      // Email type validation
      if (v.email && val) {
        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(val)) {
          this._errors.push(v.emailMessage || 'Please enter a valid email address.');
        }
      }

      // URL type validation
      if (v.url && val) {
        try {
          new URL(val);
        } catch (e) {
          this._errors.push(v.urlMessage || 'Please enter a valid URL.');
        }
      }

      // Min/max for numbers
      if (v.min !== undefined && Number(val) < v.min) {
        this._errors.push(v.minMessage || ('Value must be at least ' + v.min));
      }
      if (v.max !== undefined && Number(val) > v.max) {
        this._errors.push(v.maxMessage || ('Value must be no more than ' + v.max));
      }

      // Custom validator function
      if (typeof v.custom === 'function') {
        var customResult = v.custom(val);
        if (customResult !== true) {
          this._errors.push(typeof customResult === 'string' ? customResult : 'Validation failed.');
        }
      }
    }

    this._showErrors();
    return this._errors.length === 0;
  },

  _showErrors: function () {
    if (this._errors.length > 0) {
      this._errorEl.textContent = this._errors[0];
      this._errorEl.style.display = 'block';
      this._inputEl.setAttribute('aria-invalid', 'true');
      this.element.classList.add('input-error');
    } else {
      this._errorEl.textContent = '';
      this._errorEl.style.display = 'none';
      this._inputEl.setAttribute('aria-invalid', 'false');
      this.element.classList.remove('input-error');
    }
  },

  /**
   * Set the input value programmatically.
   * @param {string} value - New value
   */
  setValue: function (value) {
    this.value = value;
    if (this._inputEl) {
      this._inputEl.value = value;
    }
    this._updateCharCount();
  },

  /**
   * Get the current input value.
   * @returns {string}
   */
  getValue: function () {
    return this.value;
  },

  /**
   * Set disabled state.
   * @param {boolean} disabled
   */
  setDisabled: function (disabled) {
    this.disabled = disabled;
    if (this._inputEl) {
      this._inputEl.disabled = disabled;
    }
  },

  /**
   * Clear the input value and errors.
   */
  clear: function () {
    this.setValue('');
    this._errors = [];
    this._touched = false;
    this._showErrors();
  },

  /**
   * Focus the input.
   */
  focus: function () {
    if (this._inputEl) {
      this._inputEl.focus();
    }
  },

  /**
   * Blur the input.
   */
  blur: function () {
    if (this._inputEl) {
      this._inputEl.blur();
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
    this._inputEl = null;
    this._labelEl = null;
    this._errorEl = null;
    this._helperEl = null;
    this._prefixEl = null;
    this._suffixEl = null;
    this._countEl = null;
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Input;
}
