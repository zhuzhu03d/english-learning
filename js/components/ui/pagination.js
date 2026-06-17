/**
 * Pagination Component
 * Pagination with page numbers, prev/next, first/last, page size selector, and total display.
 *
 * @param {Object} options - Configuration options
 * @param {number} [options.total=0] - Total number of items
 * @param {number} [options.pageSize=10] - Items per page
 * @param {number} [options.current=1] - Current page (1-based)
 * @param {Array} [options.pageSizes=[10, 20, 50, 100]] - Available page size options
 * @param {boolean} [options.showSizeChanger=true] - Show page size dropdown
 * @param {boolean} [options.showQuickJumper=false] - Show "go to page" input
 * @param {boolean} [options.showTotal=true] - Show total count text
 * @param {Function} [options.onChange] - Page change callback (page, pageSize)
 * @param {string} [options.className] - Additional CSS classes
 */
function Pagination(options) {
  this.total = typeof options.total === 'number' ? options.total : 0;
  this.pageSize = options.pageSize || 10;
  this.current = options.current || 1;
  this.pageSizes = options.pageSizes || [10, 20, 50, 100];
  this.showSizeChanger = options.showSizeChanger !== false;
  this.showQuickJumper = options.showQuickJumper || false;
  this.showTotal = options.showTotal !== false;
  this.onChange = options.onChange || function () {};
  this.className = options.className || '';

  this.element = null;
  this._maxVisiblePages = 7; // Max page buttons to show

  this._init();
}

Pagination.prototype = {
  _init: function () {
    // Clamp current page
    var totalPages = this._getTotalPages();
    if (this.current < 1) this.current = 1;
    if (this.current > totalPages && totalPages > 0) this.current = totalPages;

    this._render();
    this._bindEvents();
  },

  _getTotalPages: function () {
    if (this.total <= 0) return 1;
    return Math.ceil(this.total / this.pageSize);
  },

  _render: function () {
    var self = this;

    var wrapper = document.createElement('div');
    wrapper.className = 'pagination';
    if (this.className) {
      wrapper.className += ' ' + this.className;
    }

    // Total items display
    if (this.showTotal) {
      var totalEl = document.createElement('span');
      totalEl.className = 'pagination-total';
      totalEl.textContent = 'Total ' + this.total + ' items';
      wrapper.appendChild(totalEl);
    }

    // Page size changer
    if (this.showSizeChanger) {
      var sizeWrapper = document.createElement('div');
      sizeWrapper.className = 'pagination-size-changer';

      var sizeLabel = document.createElement('span');
      sizeLabel.className = 'pagination-size-label';
      sizeLabel.textContent = 'Per page: ';
      sizeWrapper.appendChild(sizeLabel);

      var sizeSelect = document.createElement('select');
      sizeSelect.className = 'pagination-size-select';

      for (var i = 0; i < this.pageSizes.length; i++) {
        var opt = document.createElement('option');
        opt.value = this.pageSizes[i];
        opt.textContent = this.pageSizes[i];
        if (this.pageSizes[i] === this.pageSize) {
          opt.selected = true;
        }
        sizeSelect.appendChild(opt);
      }

      sizeWrapper.appendChild(sizeSelect);
      wrapper.appendChild(sizeWrapper);
      this._sizeSelect = sizeSelect;
    }

    // Pagination controls
    var controls = document.createElement('div');
    controls.className = 'pagination-controls';

    // First page button
    var firstBtn = this._createButton('first', '|<', 'First page', this.current <= 1);
    controls.appendChild(firstBtn);

    // Previous button
    var prevBtn = this._createButton('prev', '<', 'Previous page', this.current <= 1);
    controls.appendChild(prevBtn);

    // Page numbers
    var pagesContainer = document.createElement('div');
    pagesContainer.className = 'pagination-pages';
    this._renderPageNumbers(pagesContainer);
    controls.appendChild(pagesContainer);
    this._pagesContainer = pagesContainer;

    // Next button
    var nextBtn = this._createButton('next', '>', 'Next page', this.current >= this._getTotalPages());
    controls.appendChild(nextBtn);

    // Last page button
    var lastBtn = this._createButton('last', '>|', 'Last page', this.current >= this._getTotalPages());
    controls.appendChild(lastBtn);

    wrapper.appendChild(controls);

    // Quick jumper
    if (this.showQuickJumper) {
      var jumper = document.createElement('div');
      jumper.className = 'pagination-jumper';

      var jumperLabel = document.createElement('span');
      jumperLabel.textContent = 'Go to ';
      jumper.appendChild(jumperLabel);

      var jumperInput = document.createElement('input');
      jumperInput.type = 'text';
      jumperInput.className = 'pagination-jumper-input';
      jumperInput.setAttribute('aria-label', 'Go to page number');
      jumperInput.style.width = '48px';
      jumper.appendChild(jumperInput);

      var jumperSuffix = document.createElement('span');
      jumperSuffix.textContent = ' page';
      jumper.appendChild(jumperSuffix);

      var jumperGoBtn = document.createElement('button');
      jumperGoBtn.type = 'button';
      jumperGoBtn.className = 'btn btn-primary btn-sm pagination-jumper-btn';
      jumperGoBtn.textContent = 'Go';
      jumper.appendChild(jumperGoBtn);

      wrapper.appendChild(jumper);
      this._jumperInput = jumperInput;
      this._jumperGoBtn = jumperGoBtn;
    }

    this.element = wrapper;
  },

  _createButton: function (type, label, ariaLabel, disabled) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pagination-btn pagination-btn-' + type;
    btn.setAttribute('aria-label', ariaLabel);
    btn.setAttribute('data-pagination-type', type);
    btn.textContent = label;

    if (disabled) {
      btn.disabled = true;
      btn.classList.add('pagination-btn-disabled');
    }

    return btn;
  },

  _renderPageNumbers: function (container) {
    container.innerHTML = '';

    var totalPages = this._getTotalPages();
    if (totalPages <= 1) return;

    var current = this.current;
    var maxVisible = this._maxVisiblePages;
    var pages = [];

    if (totalPages <= maxVisible) {
      // Show all pages
      for (var i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);

      var start = Math.max(2, current - Math.floor((maxVisible - 4) / 2));
      var end = Math.min(totalPages - 1, start + maxVisible - 4);

      if (end - start < maxVisible - 4) {
        start = Math.max(2, end - (maxVisible - 4));
      }

      // Add ellipsis after first page
      if (start > 2) {
        pages.push('...');
      }

      for (var j = start; j <= end; j++) {
        pages.push(j);
      }

      // Add ellipsis before last page
      if (end < totalPages - 1) {
        pages.push('...');
      }

      // Always show last page
      pages.push(totalPages);
    }

    for (var k = 0; k < pages.length; k++) {
      var pageNum = pages[k];

      if (pageNum === '...') {
        var ellipsis = document.createElement('span');
        ellipsis.className = 'pagination-ellipsis';
        ellipsis.textContent = '\u2026';
        container.appendChild(ellipsis);
      } else {
        var pageBtn = document.createElement('button');
        pageBtn.type = 'button';
        pageBtn.className = 'pagination-page-btn';
        pageBtn.setAttribute('data-page', pageNum);
        pageBtn.textContent = pageNum;

        if (pageNum === current) {
          pageBtn.classList.add('pagination-page-active');
          pageBtn.setAttribute('aria-current', 'page');
        }

        container.appendChild(pageBtn);
      }
    }
  },

  _bindEvents: function () {
    var self = this;

    // Control button clicks (prev/next/first/last)
    this.element.addEventListener('click', function (e) {
      var target = e.target.closest('[data-pagination-type]');
      if (!target || target.disabled) return;

      var type = target.getAttribute('data-pagination-type');
      var newPage = self.current;

      switch (type) {
        case 'first':
          newPage = 1;
          break;
        case 'prev':
          newPage = Math.max(1, self.current - 1);
          break;
        case 'next':
          newPage = Math.min(self._getTotalPages(), self.current + 1);
          break;
        case 'last':
          newPage = self._getTotalPages();
          break;
      }

      if (newPage !== self.current) {
        self.goToPage(newPage);
      }
    });

    // Page number clicks
    if (this._pagesContainer) {
      this._pagesContainer.addEventListener('click', function (e) {
        var pageBtn = e.target.closest('.pagination-page-btn');
        if (!pageBtn || pageBtn.classList.contains('pagination-page-active')) return;

        var page = parseInt(pageBtn.getAttribute('data-page'), 10);
        if (page && !isNaN(page)) {
          self.goToPage(page);
        }
      });
    }

    // Page size change
    if (this._sizeSelect) {
      this._sizeSelect.addEventListener('change', function (e) {
        var newSize = parseInt(e.target.value, 10);
        if (newSize && newSize !== self.pageSize) {
          self.setPageSize(newSize);
        }
      });
    }

    // Quick jumper
    if (this._jumperGoBtn) {
      this._jumperGoBtn.addEventListener('click', function () {
        var val = parseInt(self._jumperInput.value, 10);
        if (val && !isNaN(val)) {
          self.goToPage(val);
        }
      });

      this._jumperInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var val = parseInt(e.target.value, 10);
          if (val && !isNaN(val)) {
            self.goToPage(val);
          }
        }
      });
    }
  },

  /**
   * Navigate to a specific page.
   * @param {number} page - Target page number (1-based)
   */
  goToPage: function (page) {
    var totalPages = this._getTotalPages();
    page = Math.max(1, Math.min(totalPages, page));

    if (page === this.current) return;

    this.current = page;
    this._refresh();
    this.onChange.call(this, this.current, this.pageSize);
  },

  /**
   * Set the page size.
   * @param {number} newSize - New page size
   */
  setPageSize: function (newSize) {
    this.pageSize = newSize;
    // Reset to first page when changing size
    this.current = 1;
    this._refresh();
    this.onChange.call(this, this.current, this.pageSize);
  },

  /**
   * Update total item count.
   * @param {number} total
   */
  setTotal: function (total) {
    this.total = total;
    // Adjust current page if needed
    var totalPages = this._getTotalPages();
    if (this.current > totalPages) {
      this.current = Math.max(1, totalPages);
    }
    this._refresh();
  },

  /**
   * Refresh the UI.
   */
  _refresh: function () {
    // Re-render everything
    var parent = this.element.parentNode;
    this.destroy();
    this._render();
    this._bindEvents();
    if (parent) {
      parent.appendChild(this.element);
    }
  },

  /**
   * Get current page info object.
   * @returns {Object} {current, pageSize, total, totalPages}
   */
  getState: function () {
    return {
      current: this.current,
      pageSize: this.pageSize,
      total: this.total,
      totalPages: this._getTotalPages(),
    };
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
    this._pagesContainer = null;
    this._sizeSelect = null;
    this._jumperInput = null;
    this._jumperGoBtn = null;
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Pagination;
}
