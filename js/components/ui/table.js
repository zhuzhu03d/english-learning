/**
 * Table Component
 * Data table with column definitions, sorting, pagination, row selection,
 * empty state, loading state, and custom cell renderers.
 *
 * @param {Object} options - Configuration options
 * @param {Array} [options.columns=[]] - Column definitions [{key, title, width?, sortable?, align?, render?, fixed?}]
 * @param {Array} [options.data=[]] - Row data array
 * @param {boolean} [options.sortable=true] - Global sortable flag
 * @param {boolean} [options.selectable=false] - Enable row selection via checkbox
 * @param {boolean} [options.multiSelect=true] - Allow multiple row selection
 * @param {string|number} [options.rowKey='id'] - Field used as unique row identifier
 * @param {boolean} [options.striped=false] - Striped rows
 * @param {boolean} [options.bordered=false] - Bordered cells
 * @param {boolean} [options.hoverable=false] - Hover effect on rows
 * @param {boolean} [options.compact=false] - Compact mode
 * @param {string} [options.emptyText='No data'] - Empty state text
 * @param {Function} [options.onRowClick] - Row click callback (rowData, rowIndex)
 * @param {Function} [options.onSelectionChange] - Selection change callback (selectedRows)
 * @param {Function} [options.onSortChange] - Sort change callback ({key, direction})
 * @param {string} [options.className] - Additional CSS classes
 */
function Table(options) {
  this.columns = options.columns || [];
  this.data = options.data || [];
  this.sortable = options.sortable !== false;
  this.selectable = options.selectable || false;
  this.multiSelect = options.multiSelect !== false;
  this.rowKey = options.rowKey || 'id';
  this.striped = options.striped || false;
  this.bordered = options.bordered || false;
  this.hoverable = options.hoverable || false;
  this.compact = options.compact || false;
  this.emptyText = options.emptyText || 'No data available';
  this.onRowClick = options.onRowClick || function () {};
  this.onSelectionChange = options.onSelectionChange || function () {};
  this.onSortChange = options.onSortChange || function () {};
  this.className = options.className || '';

  this.element = null;
  this._tableEl = null;
  this._theadEl = null;
  this._tbodyEl = null;
  this._emptyEl = null;
  this._loadingEl = null;
  this._selectedRows = [];
  this._sortState = { key: null, direction: 'asc' }; // 'asc' or 'desc'
  this._isLoading = false;

  this._init();
}

Table.prototype = {
  _init: function () {
    this._render();
    this._bindEvents();
  },

  _render: function () {
    var self = this;

    // Wrapper container
    var wrapper = document.createElement('div');
    wrapper.className = 'table-wrapper';

    if (this.className) {
      wrapper.className += ' ' + this.className;
    }

    // Table element
    this._tableEl = document.createElement('table');
    var tableClasses = ['table'];
    if (this.striped) tableClasses.push('table-striped');
    if (this.bordered) tableClasses.push('table-bordered');
    if (this.hoverable) tableClasses.push('table-hover');
    if (this.compact) tableClasses.push('table-compact');
    this._tableEl.className = tableClasses.join(' ');

    // Header (thead)
    this._theadEl = document.createElement('thead');
    var headerRow = document.createElement('tr');

    // Selection column header
    if (this.selectable) {
      var selectAllTh = document.createElement('th');
      selectAllTh.className = 'table-cell table-select-all';
      var selectAllCheckbox = document.createElement('input');
      selectAllCheckbox.type = 'checkbox';
      selectAllCheckbox.className = 'table-checkbox';
      selectAllCheckbox.setAttribute('aria-label', 'Select all rows');
      selectAllTh.appendChild(selectAllCheckbox);
      headerRow.appendChild(selectAllTh);
    }

    // Column headers
    for (var i = 0; i < this.columns.length; i++) {
      var col = this.columns[i];
      var th = document.createElement('th');
      th.className = 'table-cell table-header-cell';
      if (col.width) {
        th.style.width = typeof col.width === 'number' ? col.width + 'px' : col.width;
      }
      if (col.align) {
        th.style.textAlign = col.align;
      }
      if (col.fixed) {
        th.classList.add('table-fixed-col', 'table-fixed-' + (col.fixed));
      }

      var headerContent = document.createElement('div');
      headerContent.className = 'table-header-content';

      var titleSpan = document.createElement('span');
      titleSpan.className = 'table-header-title';
      titleSpan.textContent = col.title || '';
      headerContent.appendChild(titleSpan);

      // Sort indicator
      if (this.sortable && col.sortable !== false) {
        th.classList.add('table-sortable');
        th.setAttribute('data-sort-key', col.key);

        var sortIcon = document.createElement('span');
        sortIcon.className = 'table-sort-icon';
        sortIcon.innerHTML =
          '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">' +
          '<path d="M3 5l3-3 3 3M3 7l3 3 3-3"/>' +
          '</svg>';
        headerContent.appendChild(sortIcon);

        if (this._sortState.key === col.key) {
          th.classList.add(this._sortState.direction === 'asc' ? 'table-sorted-asc' : 'table-sorted-desc');
        }
      }

      th.appendChild(headerContent);
      headerRow.appendChild(th);
    }

    this._theadEl.appendChild(headerRow);
    this._tableEl.appendChild(this._theadEl);

    // Body (tbody)
    this._tbodyEl = document.createElement('tbody');
    this._renderBody();
    this._tableEl.appendChild(this._tbodyEl);

    wrapper.appendChild(this._tableEl);

    // Empty state
    this._emptyEl = document.createElement('div');
    this._emptyEl.className = 'table-empty-state';
    this._emptyEl.style.display = 'none';
    var emptyIcon = document.createElement('div');
    emptyIcon.className = 'table-empty-icon';
    emptyIcon.innerHTML =
      '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4">' +
      '<rect x="6" y="8" width="36" height="32" rx="2"/>' +
      '<line x1="6" y1="16" x2="42" y2="16"/>' +
      '<line x1="14" y1="24" x2="34" y2="24"/>' +
      '<line x1="14" y1="30" x2="28" y2="30"/>' +
      '</svg>';
    this._emptyEl.appendChild(emptyIcon);
    var emptyText = document.createElement('p');
    emptyText.className = 'table-empty-text';
    emptyText.textContent = this.emptyText;
    this._emptyEl.appendChild(emptyText);
    wrapper.appendChild(this._emptyEl);

    // Loading overlay
    this._loadingEl = document.createElement('div');
    this._loadingEl.className = 'table-loading-overlay';
    this._loadingEl.style.display = 'none';
    var spinner = document.createElement('div');
    spinner.className = 'table-loading-spinner';
    spinner.innerHTML =
      '<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5">' +
      '<circle cx="16" cy="16" r="14" opacity="0.2"/>' +
      '<path d="M16 2a14 14 0 0 1 14 14"><animateTransform attributeName="transform" type="rotate" from="0 16 16" to="360 16 16" dur="0.8s" repeatCount="indefinite"/></path>' +
      '</svg>';
    this._loadingEl.appendChild(spinner);
    var loadingText = document.createElement('span');
    loadingText.textContent = 'Loading...';
    this._loadingEl.appendChild(loadingText);
    wrapper.appendChild(this._loadingEl);

    this.element = wrapper;
  },

  _renderBody: function () {
    var self = this;
    this._tbodyEl.innerHTML = '';

    if (this.data.length === 0) {
      return;
    }

    // Get sorted data
    var sortedData = this._getSortedData();

    for (var i = 0; i < sortedData.length; i++) {
      var rowData = sortedData[i];
      var tr = document.createElement('tr');
      tr.className = 'table-row';
      tr.setAttribute('data-row-key', this._getRowKeyValue(rowData));

      if (this._isRowSelected(rowData)) {
        tr.classList.add('table-row-selected');
      }

      // Selection cell
      if (this.selectable) {
        var selectTd = document.createElement('td');
        selectTd.className = 'table-cell table-select-cell';
        var checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'table-checkbox';
        checkbox.setAttribute('aria-label', 'Select row');
        if (this._isRowSelected(rowData)) {
          checkbox.checked = true;
        }
        selectTd.appendChild(checkbox);
        tr.appendChild(selectTd);
      }

      // Data cells
      for (var j = 0; j < this.columns.length; j++) {
        var col = this.columns[j];
        var td = document.createElement('td');
        td.className = 'table-cell';
        if (col.align) {
          td.style.textAlign = col.align;
        }
        if (col.fixed) {
          td.classList.add('table-fixed-col', 'table-fixed-' + (col.fixed));
        }

        // Use custom renderer or default text
        if (typeof col.render === 'function') {
          var rendered = col.render(rowData[col.key], rowData, i);
          if (typeof rendered === 'string') {
            td.innerHTML = rendered;
          } else if (rendered instanceof HTMLElement) {
            td.appendChild(rendered);
          } else {
            td.textContent = rendered != null ? String(rendered) : '';
          }
        } else {
          var value = rowData[col.key];
          td.textContent = value != null ? String(value) : '';
        }

        tr.appendChild(td);
      }

      this._tbodyEl.appendChild(tr);
    }

    // Show/hide empty state
    this._updateEmptyState();
  },

  _getSortedData: function () {
    if (!this._sortState.key) {
      return this.data.slice();
    }

    var key = this._sortState.key;
    var dir = this._sortState.direction;
    var self = this;

    return this.data.slice().sort(function (a, b) {
      var valA = a[key];
      var valB = b[key];

      // Handle null/undefined
      if (valA == null && valB == null) return 0;
      if (valA == null) return dir === 'asc' ? -1 : 1;
      if (valB == null) return dir === 'asc' ? 1 : -1;

      // Numeric comparison
      if (typeof valA === 'number' && typeof valB === 'number') {
        return dir === 'asc' ? valA - valB : valB - valA;
      }

      // String comparison
      var strA = String(valA).toLowerCase();
      var strB = String(valB).toLowerCase();
      var cmp = strA.localeCompare(strB);
      return dir === 'asc' ? cmp : -cmp;
    });
  },

  _getRowKeyValue: function (row) {
    if (typeof this.rowKey === 'function') {
      return this.rowKey(row);
    }
    return row[this.rowKey] != null ? String(row[this.rowKey]) : null;
  },

  _isRowSelected: function (row) {
    var key = this._getRowKeyValue(row);
    return this._selectedRows.indexOf(key) !== -1;
  },

  _updateEmptyState: function () {
    if (this.data.length === 0) {
      this._emptyEl.style.display = '';
      this._tableEl.style.display = 'none';
    } else {
      this._emptyEl.style.display = 'none';
      this._tableEl.style.display = '';
    }
  },

  _updateSelectAllState: function () {
    if (!this.selectable) return;
    var selectAllCheckbox = this._theadEl.querySelector('.table-checkbox');
    if (!selectAllCheckbox) return;

    if (this.data.length === 0) {
      selectAllCheckbox.checked = false;
      selectAllCheckbox.indeterminate = false;
      return;
    }

    var selectedCount = this._selectedRows.length;
    selectAllCheckbox.checked = selectedCount === this.data.length;
    selectAllCheckbox.indeterminate = selectedCount > 0 && selectedCount < this.data.length;
  },

  _bindEvents: function () {
    var self = this;

    // Sort click on headers
    this._theadEl.addEventListener('click', function (e) {
      var th = e.target.closest('.table-sortable');
      if (!th) return;

      var sortKey = th.getAttribute('data-sort-key');
      if (!sortKey) return;

      if (self._sortState.key === sortKey) {
        // Toggle direction
        self._sortState.direction = self._sortState.direction === 'asc' ? 'desc' : 'asc';
      } else {
        self._sortState.key = sortKey;
        self._sortState.direction = 'asc';
      }

      // Update header styles
      var allSortable = self._theadEl.querySelectorAll('.table-sortable');
      for (var i = 0; i < allSortable.length; i++) {
        allSortable[i].classList.remove('table-sorted-asc', 'table-sorted-desc');
      }
      th.classList.add(self._sortState.direction === 'asc' ? 'table-sorted-asc' : 'table-sorted-desc');

      self._renderBody();
      self.onSortChange.call(self, { key: sortKey, direction: self._sortState.direction });
    });

    // Row clicks
    this._tbodyEl.addEventListener('click', function (e) {
      var tr = e.target.closest('.table-row');
      if (!tr) return;

      var rowKey = tr.getAttribute('data-row-key');
      var rowData = null;
      for (var i = 0; i < self.data.length; i++) {
        if (self._getRowKeyValue(self.data[i]) === rowKey) {
          rowData = self.data[i];
          break;
        }
      }
      if (!rowData) return;

      // Check if clicked on a checkbox
      if (e.target.closest('.table-checkbox')) {
        self._toggleRowSelection(rowData);
        return;
      }

      self.onRowClick.call(self, rowData, self.data.indexOf(rowData));
    });
  },

  _toggleRowSelection: function (row) {
    var key = this._getRowKeyValue(row);
    var idx = this._selectedRows.indexOf(key);

    if (idx !== -1) {
      this._selectedRows.splice(idx, 1);
    } else {
      if (!this.multiSelect) {
        this._selectedRows = [];
      }
      this._selectedRows.push(key);
    }

    this._renderBody();
    this._updateSelectAllState();
    this.onSelectionChange.call(this, this._getSelectedData());
  },

  /**
   * Get currently selected row data.
   * @returns {Array}
   */
  _getSelectedData: function () {
    var result = [];
    for (var i = 0; i < this.data.length; i++) {
      if (this._isRowSelected(this.data[i])) {
        result.push(this.data[i]);
      }
    }
    return result;
  },

  /**
   * Set table data.
   * @param {Array} newData - New data array
   */
  setData: function (newData) {
    this.data = newData || [];
    this._selectedRows = [];
    this._renderBody();
    this._updateSelectAllState();
  },

  /**
   * Get current data.
   * @returns {Array}
   */
  getData: function () {
    return this.data.slice();
  },

  /**
   * Get selected rows.
   * @returns {Array}
   */
  getSelectedRows: function () {
    return this._getSelectedData();
  },

  /**
   * Select all rows.
   */
  selectAll: function () {
    this._selectedRows = [];
    for (var i = 0; i < this.data.length; i++) {
      this._selectedRows.push(this._getRowKeyValue(this.data[i]));
    }
    this._renderBody();
    this._updateSelectAllState();
    this.onSelectionChange.call(this, this._getSelectedData());
  },

  /**
   * Deselect all rows.
   */
  deselectAll: function () {
    this._selectedRows = [];
    this._renderBody();
    this._updateSelectAllState();
    this.onSelectionChange.call(this, []);
  },

  /**
   * Set loading state.
   * @param {boolean} loading
   */
  setLoading: function (loading) {
    this._isLoading = loading;
    if (loading) {
      this._loadingEl.style.display = '';
      this._tableEl.style.opacity = '0.5';
      this._tableEl.style.pointerEvents = 'none';
    } else {
      this._loadingEl.style.display = 'none';
      this._tableEl.style.opacity = '';
      this._tableEl.style.pointerEvents = '';
    }
  },

  /**
   * Clear sorting.
   */
  clearSort: function () {
    this._sortState = { key: null, direction: 'asc' };
    var sortedHeaders = this._theadEl.querySelectorAll('.table-sorted-asc, .table-sorted-desc');
    for (var i = 0; i < sortedHeaders.length; i++) {
      sortedHeaders[i].classList.remove('table-sorted-asc', 'table-sorted-desc');
    }
    this._renderBody();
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
    this._tableEl = null;
    this._theadEl = null;
    this._tbodyEl = null;
    this._emptyEl = null;
    this._loadingEl = null;
    this._selectedRows = [];
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Table;
}
