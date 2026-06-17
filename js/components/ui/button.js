/**
 * Button Component
 * A versatile button with variants, sizes, loading state, and icon support.
 *
 * @param {Object} options - Configuration options
 * @param {string} [options.text=''] - Button text
 * @param {string} [options.icon=''] - Icon class or SVG string
 * @param {string} [options.variant='primary'] - primary, secondary, success, warning, danger, ghost, link
 * @param {string} [options.size='md'] - sm, md, lg
 * @param {boolean} [options.disabled=false] - Disabled state
 * @param {Function} [options.onClick] - Click handler
 * @param {string} [options.type='button'] - HTML button type
 * @param {string} [options.className=''] - Additional CSS classes
 * @param {boolean} [options.block=false] - Full width button
 */
function Button(options) {
  this.text = options.text || '';
  this.icon = options.icon || '';
  this.variant = options.variant || 'primary';
  this.size = options.size || 'md';
  this.loading = false;
  this.disabled = options.disabled || false;
  this.onClick = options.onClick || function () {};
  this.type = options.type || 'button';
  this.className = options.className || '';
  this.block = options.block || false;
  this.element = null;
  this._spinnerEl = null;
  this._textEl = null;
  this._iconEl = null;
  this._init();
}

Button.prototype = {
  _init: function () {
    this._render();
    this._bindEvents();
  },

  _render: function () {
    var btn = document.createElement('button');
    btn.type = this.type;
    btn.setAttribute('role', 'button');

    // Base classes
    var classes = ['btn', 'btn-' + this.variant, 'btn-' + this.size];
    if (this.className) {
      classes.push(this.className);
    }
    if (this.block) {
      classes.push('btn-block');
    }
    btn.className = classes.join(' ');

    // Icon element
    if (this.icon) {
      this._iconEl = document.createElement('span');
      this._iconEl.className = 'btn-icon';
      this._iconEl.innerHTML = this.icon;
      btn.appendChild(this._iconEl);
    }

    // Text element
    this._textEl = document.createElement('span');
    this._textEl.className = 'btn-text';
    this._textEl.textContent = this.text;
    btn.appendChild(this._textEl);

    // Spinner element (hidden by default)
    this._spinnerEl = document.createElement('span');
    this._spinnerEl.className = 'btn-spinner';
    this._spinnerEl.setAttribute('aria-hidden', 'true');
    this._spinnerEl.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">' +
      '<circle cx="12" cy="12" r="10" stroke-opacity="0.25"/>' +
      '<path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite"/></path>' +
      '</svg>';
    this._spinnerEl.style.display = 'none';
    btn.appendChild(this._spinnerEl);

    // Disabled state
    if (this.disabled) {
      btn.disabled = true;
      btn.classList.add('btn-disabled');
    }

    this.element = btn;
  },

  _bindEvents: function () {
    var self = this;
    this.element.addEventListener('click', function (e) {
      if (self.loading || self.disabled) return;
      e.preventDefault();
      self.onClick.call(self, e);
    });

    // Keyboard support
    this.element.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && !self.loading && !self.disabled) {
        e.preventDefault();
        self.onClick.call(self, e);
      }
    });
  },

  /**
   * Set loading state with spinner animation.
   * @param {boolean} loading - Whether to show loading state
   */
  setLoading: function (loading) {
    this.loading = loading;
    if (!this.element) return;

    if (loading) {
      this.element.classList.add('btn-loading');
      this.element.disabled = true;
      if (this._textEl) this._textEl.style.opacity = '0.5';
      if (this._iconEl) this._iconEl.style.opacity = '0.5';
      if (this._spinnerEl) this._spinnerEl.style.display = 'inline-block';
      this.element.setAttribute('aria-busy', 'true');
    } else {
      this.element.classList.remove('btn-loading');
      this.element.disabled = this.disabled;
      if (this._textEl) this._textEl.style.opacity = '';
      if (this._iconEl) this._iconEl.style.opacity = '';
      if (this._spinnerEl) this._spinnerEl.style.display = 'none';
      this.element.removeAttribute('aria-busy');
    }
  },

  /**
   * Set disabled state.
   * @param {boolean} disabled - Whether to disable the button
   */
  setDisabled: function (disabled) {
    this.disabled = disabled;
    if (!this.element) return;

    this.element.disabled = disabled;
    if (disabled) {
      this.element.classList.add('btn-disabled');
    } else {
      this.element.classList.remove('btn-disabled');
    }
  },

  /**
   * Update button text.
   * @param {string} text - New text content
   */
  setText: function (text) {
    this.text = text;
    if (this._textEl) {
      this._textEl.textContent = text;
    }
  },

  /**
   * Set button variant/style.
   * @param {string} variant - Variant name (primary, secondary, etc.)
   */
  setVariant: function (variant) {
    if (this.element && this.variant) {
      this.element.classList.remove('btn-' + this.variant);
    }
    this.variant = variant;
    if (this.element) {
      this.element.classList.add('btn-' + variant);
    }
  },

  /**
   * Focus the button programmatically.
   */
  focus: function () {
    if (this.element) {
      this.element.focus();
    }
  },

  /**
   * Blur the button.
   */
  blur: function () {
    if (this.element) {
      this.element.blur();
    }
  },

  /**
   * Mount the button into a container element.
   * @param {HTMLElement} container - Parent element to append to
   */
  mount: function (container) {
    if (container && this.element) {
      container.appendChild(this.element);
    }
  },

  /**
   * Remove the button from DOM and clean up event listeners.
   */
  destroy: function () {
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
    this._spinnerEl = null;
    this._textEl = null;
    this._iconEl = null;
    this.onClick = null;
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Button;
}
