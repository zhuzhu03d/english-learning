/**
 * Animations - CSS Animation Utility Library
 *
 * Provides a collection of animation helper functions for the
 * English Learning application. Uses CSS transitions and the Web
 * Animations API for smooth, performant animations without
 * requiring external libraries.
 *
 * Features:
 *   - Fade in/out/slide animations
 *   - Bounce, shake, pulse effects
 *   - Progress bar animation
 *   - Counter/ticker animation (counting up numbers)
 *   - Typewriter text effect
 *   - Staggered list reveal
 *   - Page transition helpers
 *
 * Usage:
 *   Animations.fadeIn(element);
 *   Animations.bounce(element);
 *   Animations.countUp(counterEl, 0, 100);
 *
 * @version 1.0.0
 */

var Animations = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var DEFAULT_DURATION = 300;       // Default animation duration (ms)
  var DEFAULT_EASING = 'ease-out';  // Default easing function

  /**
   * Predefined easing functions.
   */
  var EASING = {
    linear: 'linear',
    ease: 'ease',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
    bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    elastic: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
    spring: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)'
  };

  // ---------------------------------------------------------------------------
  // Core Animation Helpers
  // ---------------------------------------------------------------------------

  /**
   * Apply a CSS transition to an element and return a promise.
   *
   * @param {Element} el
   * @param {Object} toStyles - Target styles
   * @param {number} [duration=300]
   * @param {string} [easing='ease-out']
   * @returns {Promise} Resolves when transition completes
   */
  function transition(el, toStyles, duration, easing) {
    return new Promise(function (resolve) {
      if (!el) { resolve(); return; }

      duration = duration || DEFAULT_DURATION;
      easing = easing || DEFAULT_EASING;

      // Set transition properties
      el.style.transitionDuration = duration + 'ms';
      el.style.transitionTimingFunction = easing;
      el.style.transitionProperty = 'all';

      // Apply target styles on next frame
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          var keys = Object.keys(toStyles);
          for (var i = 0; i < keys.length; i++) {
            el.style[keys[i]] = toStyles[keys[i]];
          }
        });
      });

      // Listen for transition end
      var onEnd = function () {
        el.removeEventListener('transitionend', onEnd);
        el.style.transitionProperty = '';
        el.style.transitionDuration = '';
        el.style.transitionTimingFunction = '';
        resolve();
      };

      el.addEventListener('transitionend', onEnd);

      // Fallback timeout
      setTimeout(function () {
        el.removeEventListener('transitionend', onEnd);
        resolve();
      }, duration + 100);
    });
  }

  /**
   * Animate using the Web Animations API with fallback to transitions.
   *
   * @param {Element} el
   * @param {Array<Object>|Object} keyframes
   * @param {Object} [options={}]
   * @returns {Promise}
   */
  function animate(el, keyframes, options) {
    if (!el) return Promise.resolve();

    options = options || {};

    if (el.animate && typeof el.animate === 'function') {
      try {
        var anim = el.animate(keyframes, {
          duration: options.duration || DEFAULT_DURATION,
          easing: options.easing || DEFAULT_EASING,
          fill: options.fill || 'forwards',
          delay: options.delay || 0,
          iterations: options.iterations || 1
        });

        return anim.finished.catch(function () {
          // Animation was cancelled or interrupted
        });
      } catch (e) {
        // Fall through to transition-based approach
      }
    }

    // Fallback: use first keyframe as initial, last as target
    if (Array.isArray(keyframes) && keyframes.length >= 2) {
      var from = keyframes[0];
      var to = keyframes[keyframes.length - 1];

      // Set initial state
      var fKeys = Object.keys(from);
      for (var i = 0; i < fKeys.length; i++) {
        el.style[fKeys[i]] = from[fKeys[i]];
      }

      return transition(el, to, options.duration, options.easing);
    }

    return Promise.resolve();
  }

  /**
   * Wait for a frame then execute callback.
   */
  function nextFrame() {
    return new Promise(function (resolve) {
      requestAnimationFrame(resolve);
    });
  }

  // ---------------------------------------------------------------------------
  // Fade Animations
  // ---------------------------------------------------------------------------

  /**
   * Fade an element in (opacity 0 -> 1).
   *
   * @param {Element} el
   * @param {number} [duration=300]
   * @returns {Promise}
   */
  function fadeIn(el, duration) {
    if (!el) return Promise.resolve();

    el.style.opacity = '0';
    el.style.display = '';

    return animate(el, [
      { opacity: 0 },
      { opacity: 1 }
    ], { duration: duration || DEFAULT_DURATION, fill: 'forwards' });
  }

  /**
   * Fade an element out (opacity 1 -> 0).
   * Optionally removes from DOM or hides after completion.
   *
   * @param {Element} el
   * @param {number} [duration=300]
   * @param {boolean} [remove=false] - Remove from DOM after fade out
   * @returns {Promise}
   */
  function fadeOut(el, duration, remove) {
    if (!el) return Promise.resolve();

    return animate(el, [
      { opacity: 1 },
      { opacity: 0 }
    ], { duration: duration || DEFAULT_DURATION, fill: 'forwards' }).then(function () {
      if (remove && el.parentNode) {
        el.remove();
      } else {
        el.style.display = 'none';
      }
    });
  }

  /**
   * Toggle fade state of an element.
   *
   * @param {Element} el
   * @param {number} [duration=300]
   * @returns {Promise<boolean>} True if now visible
   */
  function fadeToggle(el, duration) {
    if (!el) return Promise.resolve(false);

    var isVisible = el.style.opacity !== '0' &&
                     el.style.display !== 'none' &&
                     getComputedStyle(el).display !== 'none';

    if (isVisible) {
      return fadeOut(el, duration).then(function () { return false; });
    } else {
      return fadeIn(el, duration).then(function () { return true; });
    }
  }

  // ---------------------------------------------------------------------------
  // Slide Animations
  // ---------------------------------------------------------------------------

  /**
   * Slide an element in from a direction.
   *
   * @param {Element} el
   * @param {string} [direction='up'] - 'up', 'down', 'left', 'right'
   * @param {number} [duration=300]
   * @returns {Promise}
   */
  function slideIn(el, direction, duration) {
    if (!el) return Promise.resolve();

    direction = direction || 'up';
    duration = duration || DEFAULT_DURATION;

    var transforms = {
      up: { start: 'translateY(20px)', end: 'translateY(0)' },
      down: { start: 'translateY(-20px)', end: 'translateY(0)' },
      left: { start: 'translateX(20px)', end: 'translateX(0)' },
      right: { start: 'translateX(-20px)', end: 'translateX(0)' }
    };

    var t = transforms[direction] || transforms.up;

    el.style.transform = t.start;
    el.style.opacity = '0';
    el.style.display = '';

    return animate(el, [
      { transform: t.start, opacity: 0 },
      { transform: t.end, opacity: 1 }
    ], { duration: duration, fill: 'forwards' });
  }

  /**
   * Slide an element out towards a direction.
   *
   * @param {Element} el
   * @param {string} [direction='up']
   * @param {number} [duration=300]
   * @param {boolean} [remove=false]
   * @returns {Promise}
   */
  function slideOut(el, direction, duration, remove) {
    if (!el) return Promise.resolve();

    direction = direction || 'up';
    duration = duration || DEFAULT_DURATION;

    var transforms = {
      up: { start: 'translateY(0)', end: 'translateY(-20px)' },
      down: { start: 'translateY(0)', end: 'translateY(20px)' },
      left: { start: 'translateX(0)', end: 'translateX(-20px)' },
      right: { start: 'translateX(0)', end: 'translateX(20px)' }
    };

    var t = transforms[direction] || transforms.up;

    return animate(el, [
      { transform: t.start, opacity: 1 },
      { transform: t.end, opacity: 0 }
    ], { duration: duration, fill: 'forwards' }).then(function () {
      if (remove && el.parentNode) el.remove();
      else el.style.display = 'none';
    });
  }

  // ---------------------------------------------------------------------------
  // Effect Animations
  // ---------------------------------------------------------------------------

  /**
   * Bounce effect (scale up and down).
   *
   * @param {Element} el
   * @param {number} [intensity=1.2] - Scale factor at peak
   * @param {number} [duration=400]
   * @returns {Promise}
   */
  function bounce(el, intensity, duration) {
    if (!el) return Promise.resolve();

    intensity = intensity || 1.2;
    duration = duration || 400;

    return animate(el, [
      { transform: 'scale(1)' },
      { transform: 'scale(' + intensity + ')', offset: 0.3 },
      { transform: 'scale(0.95)', offset: 0.6 },
      { transform: 'scale(1)' }
    ], { duration: duration, easing: EASING.easeOut, fill: 'forwards' });
  }

  /**
   * Shake effect (horizontal oscillation). Useful for error feedback.
   *
   * @param {Element} el
   * @param {number} [intensity=10] - Pixel displacement
   * @param {number} [duration=400]
   * @returns {Promise}
   */
  function shake(el, intensity, duration) {
    if (!el) return Promise.resolve();

    intensity = intensity || 10;
    duration = duration || 400;

    return animate(el, [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-' + intensity + 'px)', offset: 0.15 },
      { transform: 'translateX(' + intensity + 'px)', offset: 0.3 },
      { transform: 'translateX(-' + intensity + 'px)', offset: 0.45 },
      { transform: 'translateX(' + Math.round(intensity * 0.5) + 'px)', offset: 0.6 },
      { transform: 'translateX(0)' }
    ], { duration: duration, fill: 'forwards' });
  }

  /**
   * Pulse effect (opacity pulse).
   *
   * @param {Element} el
   * @param {number} [duration=600]
   * @param {number} [iterations=3]
   * @returns {Promise}
   */
  function pulse(el, duration, iterations) {
    if (!el) return Promise.resolve();

    duration = duration || 600;
    iterations = iterations || 3;

    var keyframes = [];
    for (var i = 0; i < iterations; i++) {
      keyframes.push({ opacity: 1, offset: i / iterations });
      keyframes.push({ opacity: 0.5, offset: (i + 0.5) / iterations });
    }
    keyframes.push({ opacity: 1 });

    return animate(el, keyframes, {
      duration: duration,
      fill: 'forwards'
    });
  }

  /**
   * Highlight flash effect (background flashes briefly).
   *
   * @param {Element} el
   * @param {string} [color='#ffeb3b']
   * @param {number} [duration=800]
   * @returns {Promise}
   */
  function highlightFlash(el, color, duration) {
    if (!el) return Promise.resolve();

    color = color || '#ffeb3b';
    duration = duration || 800;
    var originalBg = el.style.backgroundColor || '';

    return animate(el, [
      { backgroundColor: originalBg || 'transparent' },
      { backgroundColor: color, offset: 0.2 },
      { backgroundColor: originalBg || 'transparent' }
    ], { duration: duration, fill: 'forwards' });
  }

  // ---------------------------------------------------------------------------
  // Specialized Animations
  // ---------------------------------------------------------------------------

  /**
   * Animate a counter/ticker counting from one number to another.
   *
   * @param {Element|Function} target - Element or setter function (el.textContent = value)
   * @param {number} from - Start value
   * @param {number} to - End value
   * @param {Object} [options={}]
   * @param {number} [options.duration=1000]
   * @param {number} [options.decimals=0]
   * @param {string} [options.prefix='']
   * @param {string} [options.suffix='']
   * @param {Function} [options.formatter] - Custom formatter function
   * @returns {Promise}
   */
  function countUp(target, from, to, options) {
    options = options || {};
    var duration = options.duration || 1000;
    var decimals = options.decimals !== undefined ? options.decimals : 0;
    var prefix = options.prefix || '';
    var suffix = options.suffix || '';
    var formatter = options.formatter || null;

    var startTime = null;

    function setValue(val) {
      var formatted = formatter ? formatter(val) : val.toFixed(decimals);

      if (typeof target === 'function') {
        target(prefix + formatted + suffix);
      } else if (target) {
        target.textContent = prefix + formatted + suffix;
      }
    }

    return new Promise(function (resolve) {
      function step(timestamp) {
        if (!startTime) startTime = timestamp;
        var progress = Math.min((timestamp - startTime) / duration, 1);

        // Ease out cubic
        var eased = 1 - Math.pow(1 - progress, 3);
        var current = from + (to - from) * eased;

        setValue(current);

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          setValue(to);
          resolve();
        }
      }

      requestAnimationFrame(step);
    });
  }

  /**
   * Typewriter effect: reveal text character by character.
   *
   * @param {Element} el - Target element
   * @param {string} text - Text to type out
   * @param {Object} [options={}]
   * @param {number} [options.speed=50] - ms per character
   * @param {number} [options.startDelay=0] - Delay before starting
   * @param {boolean} [options.blinkCursor=true] - Show blinking cursor at end
   * @param {Function} [options.onComplete] - Callback when done
   * @returns {Promise}
   */
  function typewriter(el, text, options) {
    if (!el || !text) return Promise.resolve();

    options = options || {};
    var speed = options.speed || 50;
    var startDelay = options.startDelay || 0;
    var blinkCursor = options.blinkCursor !== false;

    el.textContent = '';

    return new Promise(function (resolve) {
      setTimeout(function () {
        var index = 0;

        function typeChar() {
          if (index < text.length) {
            el.textContent += text.charAt(index);
            index++;
            setTimeout(typeChar, speed);
          } else {
            if (blinkCursor) {
              var cursor = document.createElement('span');
              cursor.textContent = '|';
              cursor.style.cssText = 'animation: blink 1s infinite;';
              el.appendChild(cursor);
            }
            if (options.onComplete) options.onComplete();
            resolve();
          }
        }

        typeChar();
      }, startDelay);
    });
  }

  /**
   * Staggered list reveal: animate children appearing one after another.
   *
   * @param {Element} container - Parent element containing child items
   * @param {Object} [options={}]
   * @param {string} [options.animation='fadeIn'] - Animation name per item
   * @param {number} [options.staggerDelay=80] - Delay between items (ms)
   * @param {number} [options.duration=300] - Duration per item
   * @param {string} [options.direction='up'] - For slideIn items
   * @returns {Promise}
   */
  function staggerReveal(container, options) {
    if (!container) return Promise.resolve();

    options = options || {};
    var staggerDelay = options.staggerDelay || 80;
    var duration = options.duration || DEFAULT_DURATION;
    var animationType = options.animation || 'fadeIn';

    var children = Array.from(container.children);
    if (children.length === 0) return Promise.resolve();

    var promises = children.map(function (child, index) {
      child.style.opacity = '0';

      return new Promise(function (resolve) {
        setTimeout(function () {
          switch (animationType) {
            case 'slideIn':
              slideIn(child, options.direction || 'up', duration).then(resolve);
              break;
            case 'bounce':
              bounce(child, 1.1, duration).then(resolve);
              break;
            case 'fadeIn':
            default:
              fadeIn(child, duration).then(resolve);
              break;
          }
        }, index * staggerDelay);
      });
    });

    return Promise.all(promises);
  }

  /**
   * Animate a progress bar from current width to target width.
   *
   * @param {Element} progressBar - The .progress-bar element
   * @param {number} targetPercent - Target percentage (0-100)
   * @param {number} [duration=500]
   * @returns {Promise}
   */
  function progressTo(progressBar, targetPercent, duration) {
    if (!progressBar) return Promise.resolve();

    duration = duration || 500;
    targetPercent = Math.max(0, Math.min(100, targetPercent));

    var currentWidth = parseFloat(progressBar.style.width) || 0;

    return animate(progressBar, [
      { width: currentWidth + '%' },
      { width: targetPercent + '%' }
    ], { duration: duration, easing: 'ease-out', fill: 'forwards' });
  }

  /**
   * Page transition: slide old content out, new content in.
   *
   * @param {Element} oldContent
   * @param {Element} newContent
   * @param {string} [direction='left'] - 'left', 'right', 'up', 'down'
   * @param {number} [duration=250]
   * @returns {Promise}
   */
  function pageTransition(oldContent, newContent, direction, duration) {
    duration = duration || 250;
    direction = direction || 'left';

    var slideDir = direction === 'left' || direction === 'right'
      ? direction : 'up';

    return slideOut(oldContent, slideDir, duration, true).then(function () {
      return slideIn(newContent, direction === 'left' ? 'right' : direction === 'right' ? 'left' : 'down', duration);
    });
  }

  // ==========================================================================
  // Public API
  // ==========================================================================

  return {
    // Core
    transition: transition,
    animate: animate,

    // Fade
    fadeIn: fadeIn,
    fadeOut: fadeOut,
    fadeToggle: fadeToggle,

    // Slide
    slideIn: slideIn,
    slideOut: slideOut,

    // Effects
    bounce: bounce,
    shake: shake,
    pulse: pulse,
    highlightFlash: highlightFlash,

    // Specialized
    countUp: countUp,
    typewriter: typewriter,
    staggerReveal: staggerReveal,
    progressTo: progressTo,
    pageTransition: pageTransition,

    // Configuration
    EASING: EASING,
    DEFAULT_DURATION: DEFAULT_DURATION
  };
})();
