/**
 * AudioManager - Global Audio Management System
 *
 * Centralized audio playback for the English Learning application.
 * Manages TTS (text-to-speech), background music, sound effects,
 * playlist management, volume control, and playback progress tracking.
 *
 * Features:
 *   - Web Speech API integration for word/sentence pronunciation
 *   - HTML5 Audio for background music and sound effects
 *   - Playback queue with play-next/previous support
 *   - Volume persistence and per-audio-type volume controls
 *   - Playback speed control (0.5x to 2.0x)
 *   - Progress tracking with timeupdate events
 *   - Preloading for smooth audio transitions
 *
 * Usage:
 *   AudioManager.speak('hello');
 *   AudioManager.playSound('correct');
 *   AudioManager.setVolume(0.8);
 *
 * @version 1.0.0
 */

var AudioManager = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var STORAGE_PREFIX = 'audio_';
  var DEFAULT_VOLUME = 0.8;
  var DEFAULT_SPEECH_RATE = 1.0;
  var DEFAULT_SPEECH_PITCH = 1.0;
  var MIN_VOLUME = 0;
  var MAX_VOLUME = 1;
  var VOLUME_STEP = 0.05;

  /**
   * Sound effect definitions.
   * Each effect has a base64-encoded short audio or a URL reference.
   */
  var SOUND_EFFECTS = {
    correct: { description: '\u6B63\u786E\u7B54\u6848\u97F3\u6548', type: 'synth', frequency: 880, duration: 200 },
    incorrect: { description: '\u9519\u8BEF\u7B54\u6848\u97F3\u6548', type: 'synth', frequency: 220, duration: 300 },
    click: { description: '\u70B9\u51FB\u97F3\u6548', type: 'synth', frequency: 1000, duration: 50 },
    levelUp: { description: '\u5347\u7EA7\u97F3\u6548', type: 'synth', frequency: 1320, duration: 500 },
    complete: { description: '\u5B8C\u6210\u97F3\u6548', type: 'synth', sequence: [523, 659, 784, 1047], durationPerNote: 150 },
    countdown: { description: '\u5012\u8BA1\u65F6\u97F3\u6548', type: 'synth', frequency: 440, duration: 200 },
    notification: { description: '\u901A\u77E5\u97F3\u6548', type: 'synth', sequence: [784, 988], durationPerNote: 120 },
    typing: { description: '\u952E\u5165\u97F3\u6548', type: 'synth', frequency: 600, duration: 30 }
  };

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var _masterVolume = DEFAULT_VOLUME;
  var _speechVolume = DEFAULT_VOLUME;
  var _sfxVolume = DEFAULT_VOLUME;
  var _bgmVolume = 0.3;

  var _speechRate = DEFAULT_SPEECH_RATE;
  var _speechPitch = DEFAULT_SPEECH_PITCH;
  var _speechAccent = 'en-US';

  var _isMuted = false;
  var _isSpeechEnabled = true;
  var _isSFXEnabled = true;
  var _isBGMEnabled = false;

  var _currentAudio = null;       // HTMLAudioElement for BGM/current track
  var _playlist = [];             // Array of { src, title, artist } objects
  var _playlistIndex = -1;        // Current position in playlist
  var _isPlaying = false;         // Whether audio is currently playing
  var _playbackProgress = 0;      // Current position 0-1

  var _listeners = {};             // Event listeners by event type
  var _speechSynthesis = null;     // Cached SpeechSynthesis instance
  var _currentUtterance = null;    // Currently speaking utterance

  var _progressTimer = null;      // Timer for progress updates
  var _progressUpdateInterval = 250; // ms between progress updates

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Get or create the SpeechSynthesis instance.
   * @returns {SpeechSynthesis|null}
   */
  function getSpeechSynthesis() {
    if (_speechSynthesis) return _speechSynthesis;

    try {
      if ('speechSynthesis' in window) {
        _speechSynthesis = window.speechSynthesis;
        return _speechSynthesis;
      }
    } catch (e) {
      console.warn('[AudioManager] Speech synthesis not available');
    }

    return null;
  }

  /**
   * Check if speech synthesis is available and supported.
   * @returns {boolean}
   */
  function isSpeechAvailable() {
    var synth = getSpeechSynthesis();
    if (!synth) return false;

    // Some browsers report the API but have no voices
    try {
      var voices = synth.getVoices();
      return voices && voices.length > 0;
    } catch (e) {
      return false;
    }
  }

  /**
   * Find a voice matching the desired accent/language.
   * @param {string} accent - e.g., 'en-US', 'en-GB'
   * @returns {SpeechSynthesisVoice|null}
   */
  function findVoiceForAccent(accent) {
    var synth = getSpeechSynthesis();
    if (!synth) return null;

    var voices = synth.getVoices();

    // First try exact match
    for (var i = 0; i < voices.length; i++) {
      if (voices[i].lang === accent) {
        return voices[i];
      }
    }

    // Try language-only match (e.g., 'en' from 'en-US')
    var langPrefix = accent.split('-')[0];
    for (var j = 0; j < voices.length; j++) {
      if (voices[j].lang.indexOf(langPrefix) === 0) {
        return voices[j];
      }
    }

    // Fall back to any English voice
    for (var k = 0; k < voices.length; k++) {
      if (voices[k].lang.indexOf('en') === 0) {
        return voices[k];
      }
    }

    // Last resort: first available voice
    return voices[0] || null;
  }

  /**
   * Generate a simple tone using Web Audio API.
   * Used for UI sound effects without needing external audio files.
   *
   * @param {number} frequency - Frequency in Hz
   * @param {number} duration - Duration in milliseconds
   * @param {string} type - Oscillator type: 'sine', 'square', 'sawtooth', 'triangle'
   * @param {number} volume - Volume 0-1
   */
  function playTone(frequency, duration, type, volume) {
    try {
      if (!window.AudioContext && !window.webkitAudioContext) return;

      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      var ctx = new AudioCtx();

      var oscillator = ctx.createOscillator();
      var gainNode = ctx.createGain();

      oscillator.type = type || 'sine';
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

      var effectiveVolume = _isMuted ? 0 : (volume * _sfxVolume);
      gainNode.gain.setValueAtTime(effectiveVolume, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + duration / 1000);

      // Clean up context after sound finishes
      setTimeout(function () {
        try { ctx.close(); } catch (e) {}
      }, duration + 100);

    } catch (e) {
      // Silently fail on audio errors
    }
  }

  /**
   * Play a sequence of tones (for complex sounds like level-up).
   * @param {number[]} frequencies
   * @param {number} durationPerNote
   * @param {number} volume
   */
  function playToneSequence(frequencies, durationPerNote, volume) {
    if (!frequencies || frequencies.length === 0) return;

    frequencies.forEach(function (freq, index) {
      setTimeout(function () {
        playTone(freq, durationPerNote, 'sine', volume);
      }, index * durationPerNote);
    });
  }

  /**
   * Notify listeners of an event.
   * @param {string} eventType
   * @param {*} data
   */
  function emit(eventType, data) {
    if (_listeners[eventType]) {
      var listenersCopy = _listeners[eventType].slice();
      for (var i = 0; i < listenersCopy.length; i++) {
        try {
          listenersCopy[i](data);
        } catch (e) {
          console.error('[AudioManager] Listener error:', e.message);
        }
      }
    }

    // Also emit via EventBus if available
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      switch (eventType) {
        case 'play':
          EventBus.emit(EventBus.EVENTS.AUDIO_PLAYING, data);
          break;
        case 'stop':
        case 'pause':
          EventBus.emit(EventBus.EVENTS.AUDIO_STOPPED, data);
          break;
      }
    }
  }

  /**
   * Start the progress tracking timer.
   */
  function startProgressTracking() {
    stopProgressTracking();

    _progressTimer = setInterval(function () {
      if (_currentAudio && !_currentAudio.paused) {
        if (_currentAudio.duration > 0) {
          _playbackProgress = _currentAudio.currentTime / _currentAudio.duration;
          emit('progress', {
            currentTime: _currentAudio.currentTime,
            duration: _currentAudio.duration,
            progress: _playbackProgress
          });
        }
      }
    }, _progressUpdateInterval);
  }

  /**
   * Stop the progress tracking timer.
   */
  function stopProgressTracking() {
    if (_progressTimer) {
      clearInterval(_progressTimer);
      _progressTimer = null;
    }
  }

  /**
   * Load a setting from storage.
   * @param {string} key
   * @param {*} defaultValue
   * @returns {*}
   */
  function loadSetting(key, defaultValue) {
    try {
      if (typeof Storage !== 'undefined') {
        var val = Storage.get(STORAGE_PREFIX + key);
        return val !== undefined ? val : defaultValue;
      }
    } catch (e) {}
    return defaultValue;
  }

  /**
   * Save a setting to storage.
   * @param {string} key
   * @param {*} value
   */
  function saveSetting(key, value) {
    try {
      if (typeof Storage !== 'undefined') {
        Storage.set(STORAGE_PREFIX + key, value);
      }
    } catch (e) {}
  }

  // ---------------------------------------------------------------------------
  // Public API - Text-to-Speech
  // ---------------------------------------------------------------------------

  return {

    // =======================================================================
    // Text-to-Speech Methods
    // =======================================================================

    /**
     * Speak text aloud using Web Speech Synthesis API.
     *
     * @param {string} text - The text to speak
     * @param {Object} [options={}]
     * @param {string} [options.lang] - Override default accent
     * @param {number} [options.rate] - Override default rate (0.5-2.0)
     * @param {number} [options.pitch] - Override default pitch (0-2)
     * @param {number} [options.volume] - Override default volume (0-1)
     * @param {Function} [options.onEnd] - Callback when speech ends
     * @param {Function} [options.onStart] - Callback when speech starts
     * @param {Function} [options.onError] - Callback on error
     * @returns {boolean} True if speech was initiated successfully
     */
    speak: function (text, options) {
      if (!_isSpeechEnabled || _isMuted) return false;
      if (!text || typeof text !== 'text' && typeof text !== 'string') return false;

      options = options || {};
      var synth = getSpeechSynthesis();
      if (!synth) {
        console.warn('[AudioManager] Speech synthesis not available');
        return false;
      }

      // Cancel any current speech
      this.stopSpeaking();

      var utterance = new SpeechSynthesisUtterance(text);
      var voice = findVoiceForAccent(options.lang || _speechAccent);

      utterance.voice = voice;
      utterance.rate = options.rate || _speechRate;
      utterance.pitch = options.pitch || _speechPitch;
      utterance.volume = _isMuted ? 0 : (options.volume || _speechVolume);
      utterance.lang = options.lang || _speechAccent;

      if (options.onStart) {
        utterance.onstart = function () {
          options.onStart();
          emit('speechStart', { text: text });
        };
      } else {
        utterance.onstart = function () {
          emit('speechStart', { text: text });
        };
      }

      utterance.onend = function () {
        _currentUtterance = null;
        if (options.onEnd) options.onEnd();
        emit('speechEnd', { text: text });
      };

      utterance.onerror = function (event) {
        _currentUtterance = null;
        if (options.onError) options.onError(event.error);
        console.warn('[AudioManager] Speech error:', event.error);
        emit('speechError', { error: event.error });
      };

      _currentUtterance = utterance;
      synth.speak(utterance);

      return true;
    },

    /**
     * Stop any ongoing speech immediately.
     */
    stopSpeaking: function () {
      var synth = getSpeechSynthesis();
      if (synth) {
        synth.cancel();
        _currentUtterance = null;
      }
    },

    /**
     * Pause ongoing speech (can be resumed).
     */
    pauseSpeaking: function () {
      var synth = getSpeechSynthesis();
      if (synth) {
        synth.pause();
      }
    },

    /**
     * Resume paused speech.
     */
    resumeSpeaking: function () {
      var synth = getSpeechSynthesis();
      if (synth) {
        synth.resume();
      }
    },

    /**
     * Check if speech is currently active.
     * @returns {boolean}
     */
    isSpeaking: function () {
      var synth = getSpeechSynthesis();
      return synth ? synth.speaking : false;
    },

    // =======================================================================
    // Sound Effects
    // =======================================================================

    /**
     * Play a named sound effect.
     *
     * @param {string} name - Sound effect name (see SOUND_EFFECTS)
     * @param {Object} [options={}]
     * @param {number} [options.volume] - Override SFX volume
     * @returns {boolean} True if sound was played
     */
    playSound: function (name, options) {
      if (!_isSFXEnabled || _isMuted) return false;

      var effect = SOUND_EFFECTS[name];
      if (!effect) {
        console.warn('[AudioManager] Unknown sound effect:', name);
        return false;
      }

      options = options || {};
      var vol = (options.volume !== undefined ? options.volume : 1) * _sfxVolume;

      if (effect.sequence) {
        playToneSequence(effect.sequence, effect.durationPerNote, vol);
      } else {
        playTone(effect.frequency, effect.duration, 'sine', vol);
      }

      emit('soundPlayed', { name: name, effect: effect });
      return true;
    },

    /**
     * Play the "correct answer" chime.
     */
    playCorrect: function () {
      return this.playSound('correct');
    },

    /**
     * Play the "incorrect answer" buzz.
     */
    playIncorrect: function () {
      return this.playSound('incorrect');
    },

    /**
     * Play the level-up fanfare.
     */
    playLevelUp: function () {
      return this.playSound('levelUp');
    },

    /**
     * Play the completion jingle.
     */
    playComplete: function () {
      return this.playSound('complete');
    },

    /**
     * Play a click/tap sound.
     */
    playClick: function () {
      return this.playSound('click');
    },

    // =======================================================================
    // Audio Playback (BGM / Playlist)
    // =======================================================================

    /**
     * Load and optionally play an audio file.
     *
     * @param {string} src - URL or path to audio file
     * @param {Object} [options={}]
     * @param {boolean} [options.autoplay=false] - Start playing immediately
     * @param {boolean} [options.loop=false] - Loop the audio
     * @param {number} [options.startTime=0] - Start position in seconds
     * @returns {Promise<boolean>} Resolves true if loaded successfully
     */
    load: function (src, options) {
      var self = this;
      options = options || {};

      return new Promise(function (resolve) {
        // Stop and cleanup previous audio
        self.stop();

        try {
          var audio = new Audio(src);
          audio.preload = 'auto';

          audio.addEventListener('canplaythrough', function () {
            _currentAudio = audio;
            emit('loaded', { src: src, duration: audio.duration });

            if (options.autoplay) {
              self.play();
            }

            resolve(true);
          }, { once: true });

          audio.addEventListener('error', function (e) {
            console.warn('[AudioManager] Failed to load audio:', src, e);
            emit('error', { src: src, error: e });
            resolve(false);
          }, { once: true });

          audio.addEventListener('ended', function () {
            if (!audio.loop) {
              _isPlaying = false;
              stopProgressTracking();
              emit('ended', {});

              // Auto-advance in playlist
              if (_playlist.length > 0) {
                self.next();
              }
            }
          });

          audio.loop = !!options.loop;
          audio.volume = _isMuted ? 0 : _bgmVolume;

          if (options.startTime) {
            audio.currentTime = options.startTime;
          }

          // Force loading
          audio.load();

        } catch (e) {
          console.warn('[AudioManager] Error creating audio element:', e.message);
          resolve(false);
        }
      });
    },

    /**
     * Play or resume the current loaded audio.
     * @returns {boolean}
     */
    play: function () {
      if (!_currentAudio) return false;

      try {
        var effectiveVol = _isMuted ? 0 : _bgmVolume;
        _currentAudio.volume = effectiveVol;
        _currentAudio.play().then(function () {
          _isPlaying = true;
          startProgressTracking();
          emit('play', { src: _currentAudio.src });
        }).catch(function (err) {
          console.warn('[AudioManager] Play failed:', err.message);
        });
        return true;
      } catch (e) {
        return false;
      }
    },

    /**
     * Pause the current audio.
     */
    pause: function () {
      if (_currentAudio && _isPlaying) {
        _currentAudio.pause();
        _isPlaying = false;
        stopProgressTracking();
        emit('pause', {});
      }
    },

    /**
     * Stop playback and reset position.
     */
    stop: function () {
      if (_currentAudio) {
        _currentAudio.pause();
        _currentAudio.currentTime = 0;
        _isPlaying = false;
        stopProgressTracking();
        emit('stop', {});
      }
    },

    /**
     * Seek to a specific position.
     * @param {number} time - Position in seconds
     */
    seek: function (time) {
      if (_currentAudio && !isNaN(time)) {
        _currentAudio.currentTime = Math.max(0, Math.min(time, _currentAudio.duration || 0));
      }
    },

    /**
     * Seek to a percentage of total duration.
     * @param {number} percent - 0 to 1
     */
    seekPercent: function (percent) {
      if (_currentAudio && _currentAudio.duration) {
        this.seek(percent * _currentAudio.duration);
      }
    },

    /**
     * Load a playlist of audio tracks.
     * @param {Array} tracks - Array of { src, title?, artist? } objects
     */
    setPlaylist: function (tracks) {
      if (!Array.isArray(tracks)) return;

      _playlist = tracks.filter(function (t) {
        return t && t.src && typeof t.src === 'string';
      });
      _playlistIndex = _playlist.length > 0 ? 0 : -1;

      emit('playlistChanged', {
        tracks: _playlist,
        count: _playlist.length
      });
    },

    /**
     * Play the next track in the playlist.
     * @returns {boolean}
     */
    next: function () {
      if (_playlist.length === 0) return false;

      _playlistIndex++;
      if (_playlistIndex >= _playlist.length) {
        _playlistIndex = 0; // Loop back to start
      }

      var track = _playlist[_playlistIndex];
      if (track) {
        return this.load(track.src, { autoplay: true });
      }
      return false;
    },

    /**
     * Play the previous track in the playlist.
     * @returns {boolean}
     */
    previous: function () {
      if (_playlist.length === 0) return false;

      _playlistIndex--;
      if (_playlistIndex < 0) {
        _playlistIndex = _playlist.length - 1; // Loop to end
      }

      var track = _playlist[_playlistIndex];
      if (track) {
        return this.load(track.src, { autoplay: true });
      }
      return false;
    },

    /**
     * Go to a specific track in the playlist by index.
     * @param {number} index
     * @returns {boolean}
     */
    goToTrack: function (index) {
      if (index < 0 || index >= _playlist.length) return false;

      _playlistIndex = index;
      var track = _playlist[index];

      if (track) {
        return this.load(track.src, { autoplay: _isPlaying });
      }
      return false;
    },

    /**
     * Shuffle the current playlist randomly.
     */
    shufflePlaylist: function () {
      if (_playlist.length <= 1) return;

      // Fisher-Yates shuffle
      for (var i = _playlist.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = _playlist[i];
        _playlist[i] = _playlist[j];
        _playlist[j] = temp;
      }

      _playlistIndex = 0;
      emit('playlistChanged', { tracks: _playlist, count: _playlist.length, shuffled: true });
    },

    // =======================================================================
    // Volume & Settings
    // =======================================================================

    /**
     * Set the master volume (affects all audio types).
     * @param {number} vol - Value between 0 and 1
     */
    setVolume: function (vol) {
      vol = Math.max(MIN_VOLUME, Math.min(MAX_VOLUME, Number(vol) || 0));
      _masterVolume = vol;

      // Apply to current audio
      if (_currentAudio) {
        _currentAudio.volume = _isMuted ? 0 : (vol * _bgmVolume);
      }

      saveSetting('masterVolume', vol);
      emit('volumeChange', { type: 'master', volume: vol });
    },

    /**
     * Set the speech/TTS volume.
     * @param {number} vol
     */
    setSpeechVolume: function (vol) {
      _speechVolume = Math.max(MIN_VOLUME, Math.min(MAX_VOLUME, Number(vol) || 0));
      saveSetting('speechVolume', _speechVolume);
      emit('volumeChange', { type: 'speech', volume: _speechVolume });
    },

    /**
     * Set the sound effects volume.
     * @param {number} vol
     */
    setSFXVolume: function (vol) {
      _sfxVolume = Math.max(MIN_VOLUME, Math.min(MAX_VOLUME, Number(vol) || 0));
      saveSetting('sfxVolume', _sfxVolume);
      emit('volumeChange', { type: 'sfx', volume: _sfxVolume });
    },

    /**
     * Set the background music volume.
     * @param {number} vol
     */
    setBGMVolume: function (vol) {
      _bgmVolume = Math.max(MIN_VOLUME, Math.min(MAX_VOLUME, Number(vol) || 0));

      if (_currentAudio) {
        _currentAudio.volume = _isMuted ? 0 : _bgmVolume;
      }

      saveSetting('bgmVolume', _bgmVolume);
      emit('volumeChange', { type: 'bgm', volume: _bgmVolume });
    },

    /**
     * Increase master volume by one step.
     * @returns {number} New volume value
     */
    volumeUp: function () {
      var newVol = Math.min(MAX_VOLUME, _masterVolume + VOLUME_STEP);
      this.setVolume(newVol);
      return newVol;
    },

    /**
     * Decrease master volume by one step.
     * @returns {number} New volume value
     */
    volumeDown: function () {
      var newVol = Math.max(MIN_VOLUME, _masterVolume - VOLUME_STEP);
      this.setVolume(newVol);
      return newVol;
    },

    /**
     * Mute or unmute all audio output.
     * @param {boolean} [mute] - If omitted, toggles current state
     * @returns {boolean} New muted state
     */
    mute: function (mute) {
      if (typeof mute !== 'boolean') {
        mute = !_isMuted;
      }

      _isMuted = mute;

      if (_currentAudio) {
        _currentAudio.volume = mute ? 0 : _bgmVolume;
      }

      saveSetting('muted', mute);
      emit(mute ? 'muted' : 'unmuted', {});
      return _isMuted;
    },

    /**
     * Get the current master volume.
     * @returns {number}
     */
    getVolume: function () {
      return _masterVolume;
    },

    /**
     * Check if audio is currently muted.
     * @returns {boolean}
     */
    isMuted: function () {
      return _isMuted;
    },

    // =======================================================================
    // Speech Configuration
    // =======================================================================

    /**
     * Set the speech rate (speed).
     * @param {number} rate - Between 0.5 and 2.0
     */
    setSpeechRate: function (rate) {
      rate = Math.max(0.5, Math.min(2.0, Number(rate) || 1));
      _speechRate = rate;
      saveSetting('speechRate', rate);
    },

    /**
     * Get the current speech rate.
     * @returns {number}
     */
    getSpeechRate: function () {
      return _speechRate;
    },

    /**
     * Set the speech pitch.
     * @param {number} pitch - Between 0 and 2
     */
    setSpeechPitch: function (pitch) {
      pitch = Math.max(0, Math.min(2, Number(pitch) || 1));
      _speechPitch = pitch;
      saveSetting('speechPitch', pitch);
    },

    /**
     * Set the speech accent/language.
     * @param {string} accent - e.g., 'en-US', 'en-GB', 'en-AU'
     */
    setSpeechAccent: function (accent) {
      if (typeof accent !== 'string' || !accent) return;
      _speechAccent = accent;
      saveSetting('speechAccent', accent);
    },

    /**
     * Get the current speech accent.
     * @returns {string}
     */
    getSpeechAccent: function () {
      return _speechAccent;
    },

    /**
     * Enable or disable text-to-speech entirely.
     * @param {boolean} enabled
     */
    setSpeechEnabled: function (enabled) {
      _isSpeechEnabled = !!enabled;
      if (!enabled) {
        this.stopSpeaking();
      }
      saveSetting('speechEnabled', enabled);
    },

    /**
     * Enable or disable sound effects.
     * @param {boolean} enabled
     */
    setSFXEnabled: function (enabled) {
      _isSFXEnabled = !!enabled;
      saveSetting('sfxEnabled', enabled);
    },

    /**
     * Enable or disable background music.
     * @param {boolean} enabled
     */
    setBGMEnabled: function (enabled) {
      _isBGMEnabled = !!enabled;
      if (!enabled) {
        this.stop();
      }
      saveSetting('bgmEnabled', enabled);
    },

    // =======================================================================
    // Status & Info
    // =======================================================================

    /**
     * Check if audio is currently playing.
     * @returns {boolean}
     */
    isPlaying: function () {
      return _isPlaying;
    },

    /**
     * Get information about the currently loaded/playing audio.
     * @returns {Object|null}
     */
    getCurrentTrack: function () {
      if (!_currentAudio) return null;

      return {
        src: _currentAudio.src,
        duration: _currentAudio.duration || 0,
        currentTime: _currentAudio.currentTime || 0,
        paused: _currentAudio.paused,
        loop: _currentAudio.loop,
        progress: _playbackProgress
      };
    },

    /**
     * Get the current playlist info.
     * @returns {{ tracks: Array, index: number, count: number }}
     */
    getPlaylistInfo: function () {
      return {
        tracks: _playlist.slice(),
        index: _playlistIndex,
        count: _playlist.length
      };
    },

    /**
     * Get list of available sound effect names.
     * @returns {string[]}
     */
    getAvailableSounds: function () {
      return Object.keys(SOUND_EFFECTS);
    },

    /**
     * Get list of available speech synthesis voices.
     * @returns {SpeechSynthesisVoice[]}
     */
    getAvailableVoices: function () {
      var synth = getSpeechSynthesis();
      return synth ? synth.getVoices() : [];
    },

    /**
     * Subscribe to audio events.
     * Event types: play, pause, stop, ended, loaded, error, progress,
     *              speechStart, speechEnd, speechError, soundPlayed,
     *              volumeChange, muted, unmuted, playlistChanged
     *
     * @param {string} eventType
     * @param {Function} callback
     * @returns {Function} Unsubscribe function
     */
    on: function (eventType, callback) {
      if (typeof callback !== 'function') {
        throw new Error('[AudioManager] on() requires a callback function');
      }
      if (!_listeners[eventType]) {
        _listeners[eventType] = [];
      }
      _listeners[eventType].push(callback);

      var self = this;
      return function () {
        self.off(eventType, callback);
      };
    },

    /**
     * Remove an event listener.
     * @param {string} eventType
     * @param {Function} callback
     */
    off: function (eventType, callback) {
      if (_listeners[eventType]) {
        var idx = _listeners[eventType].indexOf(callback);
        if (idx !== -1) {
          _listeners[eventType].splice(idx, 1);
        }
      }
    },

    /**
     * Remove all listeners for a given event type, or all listeners.
     * @param {string} [eventType]
     */
    removeAllListeners: function (eventType) {
      if (eventType) {
        delete _listeners[eventType];
      } else {
        _listeners = {};
      }
    },

    // =======================================================================
    // Initialization
    // =======================================================================

    /**
     * Initialize the audio manager.
     * Loads saved settings from storage.
     *
     * @param {Object} [options={}]
     * @param {number} [options.volume]
     * @param {number} [options.speechRate]
     * @param {string} [options.accent]
     * @returns {Object} This instance for chaining
     */
    init: function (options) {
      options = options || {};

      // Load saved settings
      _masterVolume = loadSetting('masterVolume', options.volume || DEFAULT_VOLUME);
      _speechVolume = loadSetting('speechVolume', DEFAULT_VOLUME);
      _sfxVolume = loadSetting('sfxVolume', DEFAULT_VOLUME);
      _bgmVolume = loadSetting('bgmVolume', 0.3);
      _isMuted = loadSetting('muted', false);
      _speechRate = loadSetting('speechRate', options.speechRate || DEFAULT_SPEECH_RATE);
      _speechPitch = loadSetting('speechPitch', DEFAULT_SPEECH_PITCH);
      _speechAccent = loadSetting('speechAccent', options.accent || DEFAULT_SPEECH_ACCENT);
      _isSpeechEnabled = loadSetting('speechEnabled', true);
      _isSFXEnabled = loadSetting('sfxEnabled', true);
      _isBGMEnabled = loadSetting('bgmEnabled', false);

      // Pre-warm speech synthesis (loads voices)
      if (isSpeechAvailable()) {
        var synth = getSpeechSynthesis();
        if (synth && synth.getVoices().length === 0) {
          // Voices load asynchronously; register a listener
          synth.addEventListener('voiceschanged', function () {}, { once: true });
        }
      }

      return this;
    },

    /**
     * Destroy the audio manager and release resources.
     */
    destroy: function () {
      this.stop();
      this.stopSpeaking();
      stopProgressTracking();
      _currentAudio = null;
      _playlist = [];
      _listeners = {};
    }
  };
})();
