/**
 * Validators - Frontend Data Validation
 *
 * Provides validation functions for common data types used in the
 * English Learning application forms and inputs. Returns structured
 * error information suitable for display in UI.
 *
 * All validators return an object:
 *   { valid: boolean, message: string|null, value: * }
 *
 * Usage:
 *   var result = Validators.email('user@example.com');
 *   if (!result.valid) showError(result.message);
 *
 * @version 1.0.0
 */

var Validators = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Regex Patterns
  // ---------------------------------------------------------------------------

  var PATTERNS = {
    email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    username: /^[a-zA-Z0-9_]{3,20}$/,
    password: /^.{6,128}$/,
    url: /^https?:\/\/[^\s<>]+$/,
    phone: /^\+?[\d\s\-()]{7,20}$/,
    number: /^-?\d+(\.\d+)?$/,
    integer: /^-?\d+$/,
    alphanumeric: /^[a-zA-Z0-9]+$/,
    lettersOnly: /^[a-zA-Z\s\u4e00-\u9fa5]+$/,
    englishWord: /^[a-zA-Z\s'\-]+$/,
    sentence: /^[A-Za-z0-9\s.,!?'"()\-\u201C\u201D]+$/
  };

  // ---------------------------------------------------------------------------
  // Error Messages (bilingual)
  // ---------------------------------------------------------------------------

  function msg(key) {
    if (typeof I18n !== 'undefined' && I18n.t) {
      return I18n.t('validation.' + key);
    }

    var messages = {
      required: 'This field is required',
      emailInvalid: 'Please enter a valid email address',
      passwordMin: 'Password must be at least {min} characters',
      passwordMax: 'Password cannot exceed {max} characters',
      passwordMismatch: 'Passwords do not match',
      usernameMin: 'Username must be at least {min} characters',
      usernameMax: 'Username cannot exceed {max} characters',
      tooShort: 'Input is too short, minimum {min} characters required',
      tooLong: 'Input is too long, maximum {max} characters allowed',
      invalidFormat: 'Invalid format',
      numberOnly: 'Numbers only',
      fileTooLarge: 'File is too large, maximum size is {size}',
      invalidFileType: 'Unsupported file type'
    };

    return messages[key] || key;
  }

  // ---------------------------------------------------------------------------
  // Core Validation Functions
  // ---------------------------------------------------------------------------

  /**
   * Create a result object.
   */
  function result(valid, message, value) {
    return {
      valid: !!valid,
      message: message || null,
      value: value !== undefined ? value : null
    };
  }

  /**
   * Validate that a value is present (not empty/whitespace/null).
   *
   * @param {*} value
   * @param {string} [fieldName]
   * @returns {Object}
   */
  function required(value, fieldName) {
    if (value === null || value === undefined) {
      return result(false, msg('required'), value);
    }
    if (typeof value === 'string' && value.trim() === '') {
      return result(false, msg('required'), value);
    }
    if (Array.isArray(value) && value.length === 0) {
      return result(false, msg('required'), value);
    }
    return result(true, null, value);
  }

  /**
   * Validate email address format.
   *
   * @param {string} email
   * @returns {Object}
   */
  function email(email) {
    if (!email || typeof email !== 'string') {
      return result(false, msg('emailInvalid'), email);
    }
    var trimmed = email.trim();
    if (!PATTERNS.email.test(trimmed)) {
      return result(false, msg('emailInvalid'), trimmed);
    }
    return result(true, null, trimmed.toLowerCase());
  }

  /**
   * Validate username format.
   * Alphanumeric + underscore, 3-20 chars.
   *
   * @param {string} username
   * @param {Object} [options={}]
   * @param {number} [options.min=3]
   * @param {number} [options.max=20]
   * @returns {Object}
   */
  function username(username, options) {
    options = options || {};
    var minLen = options.min || 3;
    var maxLen = options.max || 20;

    if (!username || typeof username !== 'string') {
      return result(false, msg('usernameMin', { min: minLen }), username);
    }

    var trimmed = username.trim();

    if (trimmed.length < minLen) {
      return result(false, msg('usernameMin', { min: minLen }), trimmed);
    }
    if (trimmed.length > maxLen) {
      return result(false, msg('usernameMax', { max: maxLen }), trimmed);
    }
    if (!PATTERNS.username.test(trimmed)) {
      return result(false,
        '\u7528\u6237\u540D\u53EA\u80FD\u5305\u542B\u5B57\u6BCD\u3001\u6570\u5B57\u548C\u4E0B\u5212\u7EBF (' + minLen + '-' + maxLen + '\u4E2a\u5B57\u7B26)',
        trimmed);
    }

    return result(true, null, trimmed);
  }

  /**
   * Validate password strength.
   *
   * @param {string} password
   * @param {Object} [options={}]
   * @param {number} [options.min=6]
   * @param {number} [options.max=128]
   * @param {boolean} [options.requireUppercase=false]
   * @param {boolean} [options.requireNumber=false]
   * @param {boolean} [options.requireSpecial=false]
   * @returns {Object}
   */
  function password(password, options) {
    options = options || {};
    var minLen = options.min || 6;
    var maxLen = options.max || 128;

    if (!password || typeof password !== 'string') {
      return result(false, msg('passwordMin', { min: minLen }), password);
    }

    if (password.length < minLen) {
      return result(false, msg('passwordMin', { min: minLen }), password);
    }
    if (password.length > maxLen) {
      return result(false, msg('passwordMax', { max: maxLen }), password);
    }

    if (options.requireUppercase && !/[A-Z]/.test(password)) {
      return result(false, '\u5BC6\u7801\u5FC5\u987B\u5305\u542B\u81F3\u5C11\u4E00\u4E2a\u5927\u5199\u5B57\u6BCD', password);
    }
    if (options.requireNumber && !/\d/.test(password)) {
      return result(false, '\u5BC6\u7801\u5FC5\u987B\u5305\u542B\u81F3\u5C11\u4E00\u4E2a\u6570\u5B57', password);
    }
    if (options.requireSpecial && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      return result(false, '\u5BC6\u7801\u5FC5\u987B\u5305\u542B\u81F3\u5C11\u4E00\u4E2a\u7279\u6B8A\u5B57\u7B26', password);
    }

    return result(true, null, password);
  }

  /**
   * Validate that two values match (e.g., confirm password).
   *
   * @param {*} value1
   * @param {*} value2
   * @param {string} [fieldName]
   * @returns {Object}
   */
  function match(value1, value2, fieldName) {
    if (value1 !== value2) {
      return result(false, msg('passwordMismatch'), value1);
    }
    return result(true, null, value1);
  }

  /**
   * Validate string length constraints.
   *
   * @param {string} str
   * @param {number} [min=0]
   * @param {number} [max=Infinity]
   * @returns {Object}
   */
  function length(str, min, max) {
    if (str === null || str === undefined) {
      return result(true, null, str); // Don't validate presence here
    }

    var len = String(str).length;

    if (min !== undefined && len < min) {
      return result(false, msg('tooShort', { min: min }), str);
    }
    if (max !== undefined && len > max) {
      return result(false, msg('tooLong', { max: max }), str);
    }

    return result(true, null, str);
  }

  /**
   * Validate numeric value.
   *
   * @param {*} value
   * @param {Object} [options={}]
   * @param {number} [options.min]
   * @param {number} [options.max]
   * @param {boolean} [options.integerOnly=false]
   * @returns {Object}
   */
  function number(value, options) {
    options = options || {};

    if (value === '' || value === null || value === undefined) {
      return result(true, null, value); // Allow empty for optional fields
    }

    var num = Number(value);

    if (isNaN(num)) {
      return result(false, msg('invalidFormat'), value);
    }

    if (options.integerOnly && !Number.isInteger(num)) {
      return result(false, msg('numberOnly'), num);
    }

    if (options.min !== undefined && num < options.min) {
      return result(false, '\u503C\u4E0D\u80FD\u5C0F\u4E8E ' + options.min, num);
    }
    if (options.max !== undefined && num > options.max) {
      return result(false, '\u503C\u4E0D\u80FD\u5927\u4E8E ' + options.max, num);
    }

    return result(true, null, num);
  }

  /**
   * Validate URL format.
   *
   * @param {string} url
   * @returns {Object}
   */
  function url(url) {
    if (!url || typeof url !== 'string') {
      return result(true, null, url); // URL is optional
    }

    var trimmed = url.trim();
    if (!PATTERNS.url.test(trimmed)) {
      return result(false, msg('invalidFormat'), trimmed);
    }

    return result(true, null, trimmed);
  }

  /**
   * Validate that input contains only English words.
   * Useful for vocabulary word inputs.
   *
   * @param {string} text
   * @returns {Object}
   */
  function englishWord(text) {
    if (!text || typeof text !== 'string') {
      return result(true, null, text);
    }

    var trimmed = text.trim();
    if (trimmed === '') return result(true, null, '');

    if (!PATTERNS.englishWord.test(trimmed)) {
      return result(false, '\u53EA\u80FD\u8F93\u5165\u82F1\u6587\u5B57\u6BCD\u3001\u7A7A\u683C\u3001\u8FDE\u5B57\u7B26\u548C\u77ED\u6A2A\u7EBF', trimmed);
    }

    return result(true, null, trimmed);
  }

  /**
   * Validate a file against size and type constraints.
   *
   * @param {File} file - File object from input[type=file]
   * @param {Object} [options={}]
   * @param {number} [options.maxSize] - Max size in bytes
   * @param {string[]} [options.acceptTypes] - Allowed MIME types
   * @returns {Object}
   */
  function file(file, options) {
    options = options || {};

    if (!file) {
      return result(true, null, null); // File is optional
    }

    if (options.maxSize && file.size > options.maxSize) {
      var maxSizeStr = (options.maxSize / (1024 * 1024)).toFixed(1) + ' MB';
      return result(false, msg('fileTooLarge', { size: maxSizeStr }), file);
    }

    if (options.acceptTypes && options.acceptTypes.length > 0) {
      if (options.acceptTypes.indexOf(file.type) === -1) {
        return result(false, msg('invalidFileType') +
          ' (\u652F\u6301: ' + options.acceptTypes.join(', ') + ')', file);
      }
    }

    return result(true, null, file);
  }

  /**
   * Validate CEFR level code.
   * @param {string} level
   * @returns {Object}
   */
  function cefrLevel(level) {
    var validLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

    if (!level || typeof level !== 'string') {
      return result(true, null, level);
    }

    var upper = level.toUpperCase().trim();
    if (validLevels.indexOf(upper) === -1) {
      return result(false, '\u65E0\u6548\u7684CEFR\u7EA7\u522B (\u5FC5\u987B\u662F A1-A2-B1-B2-C1-C2 \u4E4B\u4E00)', upper);
    }

    return result(true, null, upper);
  }

  /**
   * Validate difficulty level.
   * @param {string} difficulty
   * @returns {Object}
   */
  function difficulty(difficulty) {
    var valid = ['easy', 'medium', 'hard', 'expert'];

    if (!difficulty || typeof difficulty !== 'string') {
      return result(true, null, difficulty);
    }

    var lower = difficulty.toLowerCase().trim();
    if (valid.indexOf(lower) === -1) {
      return result(false, '\u65E0\u6548\u7684\u96BE\u5EA6\u7EA7\u522B', lower);
    }

    return result(true, null, lower);
  }

  // ==========================================================================
  // Batch Validation
  // ==========================================================================

  /**
   * Validate multiple fields at once.
   * Each entry in rules array: { field: name, value, rules: [...] }
   *
   * @param {Array<Object>} fieldRules
   * @returns {{ valid: boolean, errors: Object, results: Object }}
   */
  function validateAll(fieldRules) {
    var errors = {};
    var results = {};
    var allValid = true;

    for (var i = 0; i < fieldRules.length; i++) {
      var rule = fieldRules[i];
      var fieldResult = this.validateField(rule.value, rule.rules);

      results[rule.field] = fieldResult;

      if (!fieldResult.valid) {
        allValid = false;
        errors[rule.field] = fieldResult.message;
      }
    }

    return {
      valid: allValid,
      errors: errors,
      results: results
    };
  }

  /**
   * Apply a list of validator functions to a single value.
   * Stops at first failure.
   *
   * @param {*} value
   * @param {Array<Function>} validators - Array of validator functions
   * @returns {Object} Result of last successful or first failed validation
   */
  function validateField(value, validators) {
    if (!validators || !Array.isArray(validators) || validators.length === 0) {
      return result(true, null, value);
    }

    var currentVal = value;

    for (var i = 0; i < validators.length; i++) {
      var fn = validators[i];
      if (typeof fn !== 'function') continue;

      var r = fn(currentVal);
      currentVal = r.value;

      if (!r.valid) {
        return r; // Stop on first failure
      }
    }

    return result(true, null, currentVal);
  }

  // ==========================================================================
  // Public API
  // ==========================================================================

  return {
    // Individual validators
    required: required,
    email: email,
    username: username,
    password: password,
    match: match,
    length: length,
    number: number,
    url: url,
    englishWord: englishWord,
    file: file,
    cefrLevel: cefrLevel,
    difficulty: difficulty,

    // Batch validation
    validateAll: validateAll,
    validateField: validateField,

    // Pattern access (for custom use)
    patterns: PATTERNS
  };
})();
