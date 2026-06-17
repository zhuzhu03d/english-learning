/**
 * Tabs Component
 * Tab component with tab headers, tab panels, lazy loading, and URL hash sync.
 *
 * @param {Object} options - Configuration options
 * @param {Array} [options.tabs=[]] - Tab definitions [{id, label, content, disabled?, icon?}]
 * @param {string} [options.activeTab] - ID of the initially active tab
 * @param {string} [options.variant='default'] - default, pills, bordered
 * @param {boolean} [options.lazy=false] - Lazy load panel content
 * @param {boolean} [options.hashSync=false] - Sync active tab with URL hash
 * @param {Function} [options.onChange] - Tab change callback (tabId)
 * @param {string} [options.className] - Additional CSS classes
 */
function Tabs(options) {
  this.tabs = options.tabs || [];
  this.activeTab = options.activeTab || (this.tabs.length > 0 ? this.tabs[0].id : '');
  this.variant = options.variant || 'default';
  this.lazy = options.lazy || false;
  this.hashSync = options.hashSync || false;
  this.onChange = options.onChange || function () {};
  this.className = options.className || '';

  this.element = null;
  this._headerEl = null;
  this._listEl = null;
  this._panelsContainer = null;
  this._panelEls = {};
  this._loadedPanels = {};

  this._init();
}

Tabs.prototype = {
  _init: function () {
    // Set initial active tab if not specified
    if (!this.activeTab && this.tabs.length > 0) {
      this.activeTab = this.tabs[0].id;
    }

    // Check URL hash for initial tab
    if (this.hashSync && window.location.hash) {
      var hash = window.location.hash.replace('#', '');
      for (var i = 0; i < this.tabs.length; i++) {
        if (this.tabs[i].id === hash) {
          this.activeTab = hash;
          break;
        }
      }
    }

    this._render();
    this._bindEvents();
  },

  _render: function () {
    var self = this;

    var wrapper = document.createElement('div');
    wrapper.className = 'tabs-wrapper tabs-' + this.variant;
    if (this.className) {
      wrapper.className += ' ' + this.className;
    }

    // Tab header / navigation
    this._headerEl = document.createElement('div');
    this._headerEl.className = 'tabs-header';
    this._headerEl.setAttribute('role', 'tablist');

    this._listEl = document.createElement('div');
    this._listEl.className = 'tabs-list';
    this._listEl.setAttribute('role', 'tablist');

    for (var i = 0; i < this.tabs.length; i++) {
      var tab = this.tabs[i];
      var tabBtn = document.createElement('button');
      tabBtn.type = 'button';
      tabBtn.className = 'tabs-tab';
      tabBtn.id = 'tab-' + tab.id;
      tabBtn.setAttribute('role', 'tab');
      tabBtn.setAttribute('aria-selected', tab.id === self.activeTab ? 'true' : 'false');
      tabBtn.setAttribute('aria-controls', 'panel-' + tab.id);
      tabBtn.setAttribute('data-tab-id', tab.id);

      if (tab.disabled) {
        tabBtn.disabled = true;
        tabBtn.classList.add('tabs-tab-disabled');
        tabBtn.setAttribute('aria-disabled', 'true');
      }
      if (tab.id === self.activeTab) {
        tabBtn.classList.add('tabs-tab-active');
      }

      // Icon
      if (tab.icon) {
        var iconSpan = document.createElement('span');
        iconSpan.className = 'tabs-tab-icon';
        iconSpan.innerHTML = tab.icon;
        tabBtn.appendChild(iconSpan);
      }

      // Label
      var labelSpan = document.createElement('span');
      labelSpan.className = 'tabs-tab-label';
      labelSpan.textContent = tab.label;
      tabBtn.appendChild(labelSpan);

      this._listEl.appendChild(tabBtn);
    }

    this._headerEl.appendChild(this._listEl);
    wrapper.appendChild(this._headerEl);

    // Panels container
    this._panelsContainer = document.createElement('div');
    this._panelsContainer.className = 'tabs-panels';

    for (var j = 0; j < this.tabs.length; j++) {
      var t = this.tabs[j];
      var panel = document.createElement('div');
      panel.className = 'tabs-panel';
      panel.id = 'panel-' + t.id;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', 'tab-' + t.id);
      panel.setAttribute('data-tab-id', t.id);

      if (t.id === this.activeTab) {
        panel.classList.add('tabs-panel-active');
      } else if (this.lazy) {
        // Don't render content for inactive lazy tabs
        panel.style.display = 'none';
      } else {
        panel.style.display = 'none';
      }

      // Render content for active or non-lazy tabs
      if (t.id === this.activeTab || !this.lazy) {
        if (typeof t.content === 'string') {
          panel.innerHTML = t.content;
        } else if (t.content instanceof HTMLElement) {
          panel.appendChild(t.content);
        }
        this._loadedPanels[t.id] = true;
      }

      this._panelEls[t.id] = panel;
      this._panelsContainer.appendChild(panel);
    }

    wrapper.appendChild(this._panelsContainer);
    this.element = wrapper;
  },

  _bindEvents: function () {
    var self = this;

    // Tab click via delegation
    this._listEl.addEventListener('click', function (e) {
      var tabBtn = e.target.closest('.tabs-tab');
      if (!tabBtn || tabBtn.disabled) return;

      var tabId = tabBtn.getAttribute('data-tab-id');
      self.activateTab(tabId);
    });

    // Keyboard navigation
    this._listEl.addEventListener('keydown', function (e) {
      var tabBtns = Array.prototype.slice.call(self._listEl.querySelectorAll('.tabs-tab:not([disabled])'));
      var currentIdx = tabBtns.indexOf(document.activeElement);

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        var nextIdx = (currentIdx + 1) % tabBtns.length;
        tabBtns[nextIdx].focus();
        self.activateTab(tabBtns[nextIdx].getAttribute('data-tab-id'));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        var prevIdx = (currentIdx - 1 + tabBtns.length) % tabBtns.length;
        tabBtns[prevIdx].focus();
        self.activateTab(tabBtns[prevIdx].getAttribute('data-tab-id'));
      } else if (e.key === 'Home') {
        e.preventDefault();
        tabBtns[0].focus();
        self.activateTab(tabBtns[0].getAttribute('data-tab-id'));
      } else if (e.key === 'End') {
        e.preventDefault();
        tabBtns[tabBtns.length - 1].focus();
        self.activateTab(tabBtns[tabBtns.length - 1].getAttribute('data-tab-id'));
      }
    });

    // Hash change listener
    if (this.hashSync) {
      window.addEventListener('hashchange', function () {
        var hash = window.location.hash.replace('#', '');
        if (hash && hash !== self.activeTab) {
          self.activateTab(hash);
        }
      });
    }
  },

  /**
   * Activate a specific tab by ID.
   * @param {string} tabId - The tab ID to activate
   */
  activateTab: function (tabId) {
    if (!tabId || tabId === this.activeTab) return;

    // Check if tab exists and is not disabled
    var targetTab = null;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === tabId) {
        targetTab = this.tabs[i];
        break;
      }
    }
    if (!targetTab || targetTab.disabled) return;

    var previousTabId = this.activeTab;
    this.activeTab = tabId;

    // Update tab button states
    var allTabBtns = this._listEl.querySelectorAll('.tabs-tab');
    for (var j = 0; j < allTabBtns.length; j++) {
      var btn = allTabBtns[j];
      var btnId = btn.getAttribute('data-tab-id');
      if (btnId === tabId) {
        btn.classList.add('tabs-tab-active');
        btn.setAttribute('aria-selected', 'true');
      } else {
        btn.classList.remove('tabs-tab-active');
        btn.setAttribute('aria-selected', 'false');
      }
    }

    // Update panel visibility
    for (var k = 0; k < this.tabs.length; k++) {
      var tid = this.tabs[k].id;
      var panel = this._panelEls[tid];
      if (!panel) continue;

      if (tid === tabId) {
        panel.classList.add('tabs-panel-active');
        panel.style.display = '';
        panel.setAttribute('tabindex', '0');

        // Lazy load content if needed
        if (this.lazy && !this._loadedPanels[tid]) {
          var tabData = null;
          for (var m = 0; m < this.tabs.length; m++) {
            if (this.tabs[m].id === tid) {
              tabData = this.tabs[m];
              break;
            }
          }
          if (tabData) {
            if (typeof tabData.content === 'string') {
              panel.innerHTML = tabData.content;
            } else if (tabData.content instanceof HTMLElement) {
              panel.appendChild(tabData.content);
            }
            this._loadedPanels[tid] = true;
          }
        }
      } else {
        panel.classList.remove('tabs-panel-active');
        panel.style.display = 'none';
        panel.removeAttribute('tabindex');
      }
    }

    // Update URL hash
    if (this.hashSync) {
      if (window.history && window.history.pushState) {
        history.pushState(null, '', '#' + tabId);
      } else {
        window.location.hash = tabId;
      }
    }

    this.onChange.call(this, tabId, previousTabId);
  },

  /**
   * Get currently active tab ID.
   * @returns {string}
   */
  getActiveTab: function () {
    return this.activeTab;
  },

  /**
   * Add a new tab dynamically.
   * @param {Object} tabDef - {id, label, content, disabled?, icon?}
   */
  addTab: function (tabDef) {
    if (!tabDef || !tabDef.id) return;

    this.tabs.push(tabDef);

    // Create tab button
    var tabBtn = document.createElement('button');
    tabBtn.type = 'button';
    tabBtn.className = 'tabs-tab';
    tabBtn.id = 'tab-' + tabDef.id;
    tabBtn.setAttribute('role', 'tab');
    tabBtn.setAttribute('aria-selected', 'false');
    tabBtn.setAttribute('aria-controls', 'panel-' + tabDef.id);
    tabBtn.setAttribute('data-tab-id', tabDef.id);

    if (tabDef.disabled) {
      tabBtn.disabled = true;
      tabBtn.classList.add('tabs-tab-disabled');
    }

    if (tabDef.icon) {
      var iconSpan = document.createElement('span');
      iconSpan.className = 'tabs-tab-icon';
      iconSpan.innerHTML = tabDef.icon;
      tabBtn.appendChild(iconSpan);
    }

    var labelSpan = document.createElement('span');
    labelSpan.className = 'tabs-tab-label';
    labelSpan.textContent = tabDef.label;
    tabBtn.appendChild(labelSpan);

    this._listEl.appendChild(tabBtn);

    // Create panel
    var panel = document.createElement('div');
    panel.className = 'tabs-panel';
    panel.id = 'panel-' + tabDef.id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'tab-' + tabDef.id);
    panel.setAttribute('data-tab-id', tabDef.id);
    panel.style.display = 'none';

    if (!this.lazy) {
      if (typeof tabDef.content === 'string') {
        panel.innerHTML = tabDef.content;
      } else if (tabDef.content instanceof HTMLElement) {
        panel.appendChild(tabDef.content);
      }
      this._loadedPanels[tabDef.id] = true;
    }

    this._panelEls[tabDef.id] = panel;
    this._panelsContainer.appendChild(panel);
  },

  /**
   * Remove a tab by ID.
   * @param {string} tabId
   */
  removeTab: function (tabId) {
    var idx = -1;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === tabId) {
        idx = i;
        break;
      }
    }
    if (idx === -1) return;

    this.tabs.splice(idx, 1);

    // Remove tab button
    var tabBtn = this._listEl.querySelector('[data-tab-id="' + tabId + '"]');
    if (tabBtn) tabBtn.parentNode.removeChild(tabBtn);

    // Remove panel
    var panel = this._panelEls[tabId];
    if (panel) {
      panel.parentNode.removeChild(panel);
      delete this._panelEls[tabId];
    }
    delete this._loadedPanels[tabId];

    // If removed tab was active, switch to first available
    if (this.activeTab === tabId && this.tabs.length > 0) {
      this.activateTab(this.tabs[0].id);
    }
  },

  /**
   * Get a panel element by tab ID.
   * @param {string} tabId
   * @returns {HTMLElement|null}
   */
  getPanel: function (tabId) {
    return this._panelEls[tabId] || null;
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
    this._headerEl = null;
    this._listEl = null;
    this._panelsContainer = null;
    this._panelEls = {};
    this._loadedPanels = {};
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Tabs;
}
