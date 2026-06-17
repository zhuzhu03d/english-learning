/**
 * Formatters - Number, Date, and Text Formatting Utilities
 *
 * Provides locale-aware formatting functions for displaying data
 * in the English Learning application. Supports both Chinese
 * and English output formats.
 *
 * Usage:
 *   var formatted = Formatters.number(1234.567, { decimals: 2 });
 *   var dateStr = Formatters.date(new Date(), 'long');
 *
 * @version 1.0.0
 */

var Formatters = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Get current locale setting.
   */
  function getLocale() {
    if (typeof I18n !== 'undefined' && I18n.getLocale) {
      return I18n.getLocale();
    }
    return 'zh';
  }

  /**
   * Get Intl-compatible locale tag.
   */
  function getLocaleTag() {
    return getLocale() === 'zh' ? 'zh-CN' : 'en-US';
  }

  // ---------------------------------------------------------------------------
  // Number Formatting
  // ---------------------------------------------------------------------------

  /**
   * Format a number with locale-specific formatting.
   *
   * @param {number} num - The number to format
   * @param {Object} [options={}]
   * @param {number} [options.decimals=2] - Decimal places
   * @param {boolean} [options.useGrouping=true] - Use thousand separators
   * @param {string} [options.style='decimal'] - 'decimal', 'currency', 'percent'
   * @param {string} [options.currency] - Currency code for currency style
   * @returns {string}
   */
  function number(num, options) {
    options = options || {};

    if (typeof num !== 'number' || isNaN(num)) {
      return String(num === null ? '' : num);
    }

    var formatOptions = {};

    switch (options.style) {
      case 'currency':
        formatOptions.style = 'currency';
        formatOptions.currency = options.currency || (getLocale() === 'zh' ? 'CNY' : 'USD');
        break;
      case 'percent':
        formatOptions.style = 'percent';
        formatOptions.minimumFractionDigits = 0;
        break;
      default:
        formatOptions.style = 'decimal';
        formatOptions.minimumFractionDigits = options.decimals !== undefined ? options.decimals : 0;
        formatOptions.maximumFractionDigits = options.decimals !== undefined ? options.decimals : 2;
        formatOptions.useGrouping = options.useGrouping !== false;
    }

    try {
      var formatter = new Intl.NumberFormat(getLocaleTag(), formatOptions);
      return formatter.format(num);
    } catch (e) {
      // Fallback formatting
      return formatNumberFallback(num, options.decimals || 2);
    }
  }

  /**
   * Fallback number formatter when Intl is unavailable.
   */
  function formatNumberFallback(num, decimals) {
    var fixed = num.toFixed(decimals);

    // Add commas for thousands separator
    var parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    return parts.join('.');
  }

  /**
   * Format a number as a percentage string.
   *
   * @param {number} value - Value between 0-1 or 0-100
   * @param {Object} [options={}]
   * @param {number} [options.decimals=1]
   * @param {boolean} [options.asDecimal=false] - If true, input is 0-1; if false, 0-100
   * @returns {string}
   */
  function percent(value, options) {
    options = options || {};
    var decimals = options.decimals !== undefined ? options.decimals : 1;

    var displayValue = options.asDecimal ? value * 100 : value;

    try {
      var formatter = new Intl.NumberFormat(getLocaleTag(), {
        style: 'percent',
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals
      });

      return options.asDecimal ? formatter.format(value) : displayValue.toFixed(decimals) + '%';
    } catch (e) {
      return displayValue.toFixed(decimals) + '%';
    }
  }

  /**
   * Format file size in human-readable form.
   *
   * @param {number} bytes
   * @returns {string}
   */
  function fileSize(bytes) {
    bytes = Math.abs(Number(bytes) || 0);

    if (bytes === 0) return '0 B';

    var units = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = Math.floor(Math.log(bytes) / Math.log(1024));
    var size = bytes / Math.pow(1024, i);

    return size.toFixed(i > 0 ? 1 : 0) + ' ' + units[i];
  }

  /**
   * Format a number with ordinal suffix (1st, 2nd, 3rd, 4th...).
   *
   * @param {number} n
   * @returns {string}
   */
  function ordinal(n) {
    n = Math.abs(Math.round(n));

    var s = ['th', 'st', 'nd', 'rd'];
    var v = n % 100;

    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  /**
   * Abbreviate large numbers (e.g., 1500 -> 1.5K, 2500000 -> 2.5M).
   *
   * @param {number} num
   * @param {number} [decimals=1]
   * @returns {string}
   */
  function abbreviate(num, options) {
    options = options || {};
    var decimals = options.decimals !== undefined ? options.decimals : 1;

    num = Math.abs(Number(num) || 0);

    if (num < 1000) return String(Math.round(num));

    var suffixes = ['', 'K', 'M', 'B', 'T'];
    var tier = Math.floor(Math.log10(num) / 3);

    if (tier >= suffixes.length) tier = suffixes.length - 1;

    var scaled = num / Math.pow(1000, tier);
    return scaled.toFixed(decimals) + suffixes[tier];
  }

  // ---------------------------------------------------------------------------
  // Date Formatting
  // ---------------------------------------------------------------------------

  /**
   * Format a date according to specified style.
   *
   * @param {Date|string|number} date
   * @param {string} [style='short'] - 'short', 'medium', 'long', 'full', 'relative'
   * @param {Object} [options] - Additional Intl.DateTimeFormat options
   * @returns {string}
   */
  function date(date, style, options) {
    if (!(date instanceof Date)) {
      date = new Date(date);
    }
    if (isNaN(date.getTime())) return 'Invalid Date';

    style = style || 'short';

    // Special: relative time
    if (style === 'relative') {
      return relativeTime(date);
    }

    var styleMap = {
      short: { year: 'numeric', month: '2-digit', day: '2-digit' },
      medium: { year: 'numeric', month: 'short', day: 'numeric' },
      long: { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' },
      full: { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', hour: '2-digit', minute: '2-digit' }
    };

    var formatOpts = Object.assign({}, styleMap[style] || styleMap.short, options || {});

    try {
      var formatter = new Intl.DateTimeFormat(getLocaleTag(), formatOpts);
      return formatter.format(date);
    } catch (e) {
      return date.toISOString().split('T')[0];
    }
  }

  /**
   * Format time portion of a date.
   *
   * @param {Date|string|number} date
   * @param {string} [style='short'] - 'short' (HH:mm), 'long' (HH:mm:ss)
   * @returns {string}
   */
  function time(date, style) {
    if (!(date instanceof Date)) date = new Date(date);
    if (isNaN(date.getTime())) return '';

    style = style || 'short';

    var opts = style === 'long'
      ? { hour: '2-digit', minute: '2-digit', second: '2-digit' }
      : { hour: '2-digit', minute: '2-digit' };

    try {
      return new Intl.DateTimeFormat(getLocaleTag(), opts).format(date);
    } catch (e) {
      var h = date.getHours();
      var m = date.getMinutes();
      return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    }
  }

  /**
   * Format date and time together.
   *
   * @param {Date|string|number} date
   * @param {string} [dateFormat='short']
   * @param {string} [timeStyle='short']
   * @returns {string}
   */
  function dateTime(date, dateFormat, timeStyle) {
    return this.date(date, dateFormat) + ' ' + this.time(date, timeStyle);
  }

  /**
   * Format as relative time (e.g., "3 hours ago", "in 5 minutes").
   *
   * @param {Date|string|number} date
   * @returns {string}
   */
  function relativeTime(date) {
    if (!(date instanceof Date)) date = new Date(date);
    if (isNaN(date.getTime())) return '';

    var now = Date.now();
    var diffMs = now - date.getTime();
    var diffSec = Math.abs(diffMs) / 1000;
    var diffMin = diffSec / 60;
    var diffHour = diffMin / 60;
    var diffDay = diffHour / 24;
    var diffWeek = diffDay / 7;
    var diffMonth = diffDay / 30;
    var diffYear = diffDay / 365;

    var isFuture = diffMs < 0;
    var prefix = isFuture ? '\u5373\u5C06' : '';
    var suffix = isFuture ? '\u540E' : '\u524D';

    var rtf;
    try {
      rtf = new Intl.RelativeTimeFormat(getLocaleTag(), { numeric: 'auto' });
    } catch (e) {
      rtf = null;
    }

    if (rtf) {
      if (diffSec < 60) return rtf.format(-Math.round(diffSec), 'second');
      if (diffMin < 60) return rtf.format(-Math.round(diffMin), 'minute');
      if (diffHour < 24) return rtf.format(-Math.round(diffHour), 'hour');
      if (diffDay < 7) return rtf.format(-Math.round(diffDay), 'day');
      if (diffWeek < 4) return rtf.format(-Math.round(diffWeek), 'week');
      if (diffMonth < 12) return rtf.format(-Math.round(diffMonth), 'month');
      return rtf.format(-Math.round(diffYear), 'year');
    }

    // Fallback
    if (diffSec < 60) return prefix + Math.round(diffSec) + ' \u79D2' + suffix;
    if (diffMin < 60) return prefix + Math.round(diffMin) + ' \u5206\u949F' + suffix;
    if (diffHour < 24) return prefix + Math.round(diffHour) + ' \u5C0F\u65F6' + suffix;
    if (diffDay < 7) return prefix + Math.round(diffDay) + ' \u5929' + suffix;
    return this.date(date, 'short');
  }

  /**
   * Format duration in seconds to readable format.
   * e.g., 3665 -> "1h 1m 5s"
   *
   * @param {number} totalSeconds
   * @param {boolean} [compact=false]
   * @returns {string}
   */
  function duration(totalSeconds, compact) {
    totalSeconds = Math.abs(Math.round(totalSeconds));

    if (totalSeconds < 60) return totalSeconds + 's';

    var hours = Math.floor(totalSeconds / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;

    if (compact) {
      if (hours > 0) {
        return hours + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
      }
      return minutes + ':' + String(seconds).padStart(2, '0');
    }

    var parts = [];
    if (hours > 0) parts.push(hours + 'h');
    if (minutes > 0) parts.push(minutes + 'm');
    parts.push(seconds + 's');

    return parts.join(' ');
  }

  // ---------------------------------------------------------------------------
  // Text Formatting
  // ---------------------------------------------------------------------------

  /**
   * Capitalize first letter of each word (title case).
   *
   * @param {string} str
   * @returns {string}
   */
  function titleCase(str) {
    if (!str || typeof str !== 'string') return '';

    return str.replace(/\w\S*/g, function (txt) {
      return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
    });
  }

  /**
   * Convert text to sentence case (first letter capitalized).
   *
   * @param {string} str
   * @returns {string}
   */
  function sentenceCase(str) {
    if (!str || typeof str !== 'string') return '';
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  /**
   * Highlight matching text within a string by wrapping in <mark> tags.
   *
   * @param {string} text - Original text
   * @param {string} query - Text to highlight (case-insensitive)
   * @param {string} [tag='mark'] - HTML tag to use for highlighting
   * @returns {string} HTML string with highlighted portions
   */
  function highlight(text, query, tag) {
    if (!text || !query) return Helpers.escapeHTML(text || '');

    tag = tag || 'mark';
    var escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var regex = new RegExp('(' + escapedQuery + ')', 'gi');

    return Helpers.escapeHTML(text).replace(regex, '<' + tag + '>$1</' + tag + '>');
  }

  /**
   * Truncate text to max length, adding ellipsis if needed.
   * Tries to break at word boundaries when possible.
   *
   * @param {string} text
   * @param {number} maxLength
   * @param {boolean} [breakWord=true]
   * @returns {string}
   */
  function truncate(text, maxLength, breakWord) {
    if (!text || text.length <= maxLength) return text || '';

    if (breakWord !== false) {
      // Try to find last space before maxLength
      var lastSpace = text.lastIndexOf(' ', maxLength);
      if (lastSpace > maxLength * 0.8) {
        return text.substring(0, lastSpace) + '...';
      }
    }

    return text.substring(0, maxLength - 3) + '...';
  }

  /**
   * Pluralize English words based on count.
   *
   * @param {number} count
   * @param {string} singular
   * @param {string} plural
   * @param {boolean} [includeCount=true]
   * @returns {string}
   */
  function pluralize(count, singular, plural, includeCount) {
    includeCount = includeCount !== false;
    var word = count === 1 ? singular : (plural || singular + 's');

    return includeCount ? count + ' ' + word : word;
  }

  /**
   * Format a list of items into a natural language string.
   * e.g., ["A", "B", "C"] -> "A, B, and C"
   *
   * @param {Array<string>} items
   * @param {string} [conjunction='and']
   * @returns {string}
   */
  function list(items, conjunction) {
    if (!Array.isArray(items) || items.length === 0) return '';
    if (items.length === 1) return String(items[0]);
    if (items.length === 2) return items[0] + ' ' + (conjunction || 'and') + ' ' + items[1];

    var allButLast = items.slice(0, -1).join(', ');
    return allButLast + ', ' + (conjunction || 'and') + ' ' + items[items.length - 1];
  }

  /**
   * Mask sensitive information (e.g., email, phone number).
   *
   * @param {string} str - Value to mask
   * @param {string} [mode='email'] - 'email', 'phone', 'partial'
   * @param {number} [visibleChars=3] - Characters to show at start/end
   * @returns {string}
   */
  function mask(str, mode, visibleChars) {
    if (!str || typeof str !== 'string') return '';

    visibleChars = visibleChars || 3;
    mode = mode || 'email';

    switch (mode) {
      case 'email':
        var atIndex = str.indexOf('@');
        if (atIndex <= 0) return str;
        var namePart = str.substring(0, Math.max(visibleChars, atIndex));
        return namePart + '***' + str.substring(atIndex);

      case 'phone':
        if (str.length <= visibleChars * 2) return '***' + str.slice(-visibleChars);
        return str.slice(0, visibleChars) + '****' + str.slice(-visibleChars);

      case 'partial':
      default:
        if (str.length <= visibleChars * 2) return str;
        return str.slice(0, visibleChars) + '***' + str.slice(-visibleChars);
    }
  }

  // ==========================================================================
  // Public API
  // ==========================================================================

  return {
    // Number formatting
    number: number,
    percent: percent,
    fileSize: fileSize,
    ordinal: ordinal,
    abbreviate: abbreviate,

    // Date/time formatting
    date: date,
    time: time,
    dateTime: dateTime,
    relativeTime: relativeTime,
    duration: duration,

    // Text formatting
    titleCase: titleCase,
    sentenceCase: sentenceCase,
    highlight: highlight,
    truncate: truncate,
    pluralize: pluralize,
    list: list,
    mask: mask
  };
})();
