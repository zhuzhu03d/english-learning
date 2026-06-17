/**
 * Virtual Scroll Component
 * Virtual scrolling for large lists - only renders visible items.
 * Supports fixed or variable height items, smooth scrolling, dynamic item count,
 * and scroll position tracking.
 *
 * @param {Object} options - Configuration options
 * @param {Array} [options.items=[]] - Data items to render
 * @param {number} [options.itemHeight=48] - Fixed item height (or estimated for variable)
 * @param {boolean} [options.variableHeight=false] - Enable variable height support
 * @param {number} [options.overscan=5] - Extra items to render above/below viewport
 * @param {Function} [options.renderItem] - Render function (item, index) => HTMLElement | string
 * @param {Function} [options.itemKey] - Key function (item) => string/number
 * @param {string|number} [options.height='400px'] - Container height
 * @param {Function} [options.onScroll] - Scroll callback ({scrollTop, scrollDirection})
 * @param {Function} [options.onVisibleRangeChange] - Visible range change callback (startIndex, endIndex)
 */
function VirtualScroll(options) {
  this.items = options.items || [];
  this.itemHeight = typeof options.itemHeight === 'number' ? options.itemHeight : 48;
  this.variableHeight = options.variableHeight || false;
  this.overscan = typeof options.overscan === 'number' ? options.overscan : 5;
  this.renderItem = options.renderItem || null;
  this.itemKey = options.itemKey || function (item, index) { return index; };
  this.containerHeight = options.height || '400px';
  this.onScroll = options.onScroll || function () {};
  this.onVisibleRangeChange = options.onVisibleRangeChange || function () {};

  this.element = null;
  this._scrollContainer = null;
  this._contentEl = null;
  this._spacerBefore = null;
  this._itemsContainer = null;
  this._spacerAfter = null;

  // State
  this._scrollTop = 0;
  this._scrollDirection = 'down';
  this._lastScrollTop = 0;
  this._itemHeights = {}; // Cache of measured heights: {index: height}
  this._measuredTotalHeight = 0; // Total measured height for variable mode
  this._isScrolling = false;
  this._rafId = null;

  this._init();
}

VirtualScroll.prototype = {
  _init: function () {
    this._render();
    this._bindEvents();
    this._updateVisibleItems();
  },

  _render: function () {
    var self = this;

    // Outer container with fixed height and overflow
    var wrapper = document.createElement('div');
    wrapper.className = 'virtual-scroll-wrapper';

    this._scrollContainer = document.createElement('div');
    this._scrollContainer.className = 'virtual-scroll-container';
    this._scrollContainer.style.height = typeof this.containerHeight === 'number'
      ? this.containerHeight + 'px'
      : this.containerHeight;
    this._scrollContainer.style.overflowY = 'auto';
    this._scrollContainer.style.overflowX = 'hidden';
    this._scrollContainer.style.position = 'relative';

    // Content area that holds spacers and visible items
    this._contentEl = document.createElement('div');
    this._contentEl.className = 'virtual-scroll-content';
    this._contentEl.style.position = 'relative';

    // Spacer before visible items
    this._spacerBefore = document.createElement('div');
    this._spacerBefore.className = 'virtual-spacer virtual-spacer-before';
    this._spacerBefore.style.height = '0px';
    this._contentEl.appendChild(this._spacerBefore);

    // Container for rendered items
    this._itemsContainer = document.createElement('div');
    this._itemsContainer.className = 'virtual-items-container';
    this._contentEl.appendChild(this._itemsContainer);

    // Spacer after visible items
    this._spacerAfter = document.createElement('div');
    this._spacerAfter.className = 'virtual-spacer virtual-spacer-after';
    this._spacerAfter.style.height = '0px';
    this._contentEl.appendChild(this._spacerAfter);

    this._scrollContainer.appendChild(this._contentEl);
    wrapper.appendChild(this._scrollContainer);
    this.element = wrapper;
  },

  _bindEvents: function () {
    var self = this;

    this._scrollContainer.addEventListener('scroll', function () {
      self._handleScroll();
    });

    // Measure variable heights after rendering
    if (this.variableHeight) {
      // Use ResizeObserver if available for dynamic measurement
      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObserver = new ResizeObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            var entry = entries[i];
            var idxStr = entry.target.getAttribute('data-virtual-index');
            if (idxStr !== null) {
              var idx = parseInt(idxStr, 10);
              var newHeight = entry.contentRect.height;
              if (!isNaN(idx) && newHeight > 0 && self._itemHeights[idx] !== newHeight) {
                self._itemHeights[idx] = newHeight;
                self._recalculatePositions();
              }
            }
          }
        });
      }
    }
  },

  _handleScroll: function () {
    var newScrollTop = this._scrollContainer.scrollTop;

    // Determine direction
    this._scrollDirection = newScrollTop > this._lastScrollTop ? 'down' : 'up';
    this._lastScrollTop = newScrollTop;
    this._scrollTop = newScrollTop;

    // Throttle updates using rAF
    if (!this._isScrolling) {
      this._isScrolling = true;
      var self = this;
      this._rafId = requestAnimationFrame(function () {
        self._updateVisibleItems();
        self._isScrolling = false;
        self._rafId = null;
      });
    }

    this.onScroll.call(this, {
      scrollTop: newScrollTop,
      scrollDirection: this._scrollDirection,
    });
  },

  _getTotalHeight: function () {
    if (!this.variableHeight || this.items.length === 0) {
      return this.items.length * this.itemHeight;
    }

    // Calculate total from measured + estimated heights
    var totalMeasured = 0;
    var measuredCount = 0;
    var keys = Object.keys(this._itemHeights);
    for (var i = 0; i < keys.length; i++) {
      var idx = parseInt(keys[i], 10);
      if (!isNaN(idx)) {
        totalMeasured += this._itemHeights[idx];
        measuredCount++;
      }
    }

    if (measuredCount === 0) {
      return this.items.length * this.itemHeight;
    }

    var avgHeight = totalMeasured / measuredCount;
    return totalMeasured + (this.items.length - measuredCount) * avgHeight;
  },

  _getItemOffset: function (index) {
    if (!this.variableHeight) {
      return index * this.itemHeight;
    }

    var offset = 0;
    for (var i = 0; i < index; i++) {
      offset += this._itemHeights[i] != null ? this._itemHeights[i] : this.itemHeight;
    }
    return offset;
  },

  _findStartIndex: function (scrollTop) {
    if (!this.variableHeight) {
      return Math.max(0, Math.floor(scrollTop / this.itemHeight));
    }

    // Binary search for variable heights
    var low = 0;
    var high = this.items.length - 1;

    while (low < high) {
      var mid = Math.floor((low + high) / 2);
      var midOffset = this._getItemOffset(mid);
      if (midOffset < scrollTop) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }

    return Math.max(0, low - 1);
  },

  _findEndIndex: function (startIndex, containerHeight) {
    if (!this.variableHeight) {
      return Math.min(
        this.items.length - 1,
        startIndex + Math.ceil(containerHeight / this.itemHeight) + 1
      );
    }

    var endOffset = startIndex;
    var accumulatedHeight = 0;
    while (endOffset < this.items.length && accumulatedHeight < containerHeight) {
      accumulatedHeight += this._itemHeights[endOffset] != null
        ? this._itemHeights[endOffset]
        : this.itemHeight;
      endOffset++;
    }
    return Math.min(this.items.length - 1, endOffset);
  },

  _updateVisibleItems: function () {
    if (!this.renderItem) return;

    var containerHeight = this._scrollContainer.clientHeight;
    var scrollTop = this._scrollTop;

    var startIndex = this._findStartIndex(scrollTop);
    startIndex = Math.max(0, startIndex - this.overscan);
    var endIndex = this._findEndIndex(startIndex, containerHeight);
    endIndex = Math.min(this.items.length - 1, endIndex + this.overscan);

    // Update spacers
    var startOffset = this._getItemOffset(startIndex);
    var endOffset = this._getItemOffset(endIndex + 1);
    var totalHeight = this._getTotalHeight();

    this._spacerBefore.style.height = startOffset + 'px';
    this._spacerAfter.style.height = Math.max(0, totalHeight - endOffset) + 'px';

    // Re-render items in range
    this._itemsContainer.innerHTML = '';

    for (var i = startIndex; i <= endIndex; i++) {
      var item = this.items[i];
      if (item == null) continue;

      var rendered = this.renderItem(item, i);
      var itemEl;

      if (typeof rendered === 'string') {
        itemEl = document.createElement('div');
        itemEl.className = 'virtual-item';
        itemEl.innerHTML = rendered;
      } else if (rendered instanceof HTMLElement) {
        itemEl = document.createElement('div');
        itemEl.className = 'virtual-item';
        itemEl.appendChild(rendered);
      } else {
        continue;
      }

      itemEl.setAttribute('data-virtual-index', String(i));
      itemEl.setAttribute('data-virtual-key', String(this.itemKey(item, i)));

      // Set explicit position for variable height tracking
      if (this.variableHeight) {
        itemEl.style.position = 'absolute';
        itemEl.style.top = '0';
        itemEl.style.left = '0';
        itemEl.style.right = '0';
        itemEl.style.width = '100%';
        itemEl.style.boxSizing = 'border-box';

        // Observe size changes
        if (this._resizeObserver) {
          this._resizeObserver.observe(itemEl);
        }
      } else {
        itemEl.style.height = this.itemHeight + 'px';
        itemEl.style.boxSizing = 'border-box';
      }

      this._itemsContainer.appendChild(itemEl);
    }

    this.onVisibleRangeChange.call(this, startIndex, endIndex);
  },

  _recalculatePositions: function () {
    // Force re-render when item heights change
    this._updateVisibleItems();
  },

  /**
   * Scroll to a specific item by index.
   * @param {number} index - Item index
   * @param {string} alignment - 'start', 'center', 'end', 'auto'
   */
  scrollToIndex: function (index, alignment) {
    alignment = alignment || 'auto';
    index = Math.max(0, Math.min(index, this.items.length - 1));

    var offset = this._getItemOffset(index);
    var itemH = this.variableHeight
      ? (this._itemHeights[index] || this.itemHeight)
      : this.itemHeight;
    var containerHeight = this._scrollContainer.clientHeight;

    var targetScrollTop;
    switch (alignment) {
      case 'start':
        targetScrollTop = offset;
        break;
      case 'end':
        targetScrollTop = offset - containerHeight + itemH;
        break;
      case 'center':
        targetScrollTop = offset - (containerHeight / 2) + (itemH / 2);
        break;
      case 'auto':
      default:
        if (offset < this._scrollTop) {
          targetScrollTop = offset;
        } else if (offset + itemH > this._scrollTop + containerHeight) {
          targetScrollTop = offset - containerHeight + itemH;
        } else {
          return; // Already visible
        }
        break;
    }

    this._scrollContainer.scrollTop = Math.max(0, targetScrollTop);
  },

  /**
   * Scroll to top.
   */
  scrollToTop: function () {
    this._scrollContainer.scrollTop = 0;
  },

  /**
   * Scroll to bottom.
   */
  scrollToBottom: function () {
    this._scrollContainer.scrollTop = this._scrollContainer.scrollHeight;
  },

  /**
   * Get current scroll position info.
   * @returns {Object}
   */
  getScrollInfo: function () {
    return {
      scrollTop: this._scrollTop,
      scrollHeight: this._scrollContainer.scrollHeight,
      clientHeight: this._scrollContainer.clientHeight,
      direction: this._scrollDirection,
    };
  },

  /**
   * Set new data items.
   * @param {Array} newItems
   */
  setItems: function (newItems) {
    this.items = newItems || [];
    this._itemHeights = {};
    this._scrollTop = 0;
    if (this._scrollContainer) {
      this._scrollContainer.scrollTop = 0;
    }
    this._updateVisibleItems();
  },

  /**
   * Update a single item's data and re-render if visible.
   * @param {number} index - Item index
   * @param {*} newData - New item data
   */
  updateItem: function (index, newData) {
    if (index >= 0 && index < this.items.length) {
      this.items[index] = newData;
      this._updateVisibleItems();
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
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
    }
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
    this._scrollContainer = null;
    this._contentEl = null;
    this._spacerBefore = null;
    this._itemsContainer = null;
    this._spacerAfter = null;
    this._itemHeights = {};
  },
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = VirtualScroll;
}
