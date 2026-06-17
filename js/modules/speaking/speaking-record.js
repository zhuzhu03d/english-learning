/**
 * ============================================================================
 * SpeakingRecord - 口语录音功能模块 (Speaking Record Module)
 * ============================================================================
 *
 * 功能概述：
 * - 浏览器 MediaRecorder API 封装，实现音频录制
 * - 录音状态机：空闲 -> 录制中 -> 已暂停 -> 已停止
 * - 支持多种音频格式（webm/ogg/wav）
 * - 录音质量设置（低/中/高）
 * - 最大录音时长限制
 * - 录音文件播放功能
 * - 录音保存到 localStorage（base64编码，带大小限制）
 * - 录音列表管理（查看、删除、重命名）
 * - 录音时实时音量可视化数据输出
 * - 录音导出为可下载文件
 * - 录音计时器显示（已用时间、剩余时间）
 * - 基于RMS的简单噪音水平检测
 * - 播放速度控制（0.5x, 0.75x, 1x, 1.25x, 1.5x）
 * - 事件回调系统
 * - 浏览器兼容性检查
 * - 麦克风权限处理
 *
 * 依赖：Web Audio API, MediaRecorder API, localStorage
 * 兼容性：ES5，现代浏览器（Chrome 47+, Firefox 41+, Edge 79+）
 *
 * @module SpeakingRecord
 * @author English Learning Platform
 * @version 1.0.0
 * ============================================================================
 */
var SpeakingRecord = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 录音状态枚举 */
    var RECORD_STATES = {
        IDLE: 'idle',           // 空闲状态，未开始录制
        RECORDING: 'recording', // 正在录制中
        PAUSED: 'paused',       // 录制已暂停
        STOPPED: 'stopped'      // 录制已停止（有可用录音数据）
    };

    /** 当前录音状态 */
    var _state = RECORD_STATES.IDLE;

    /** 配置项 */
    var _config = {
        storagePrefix: 'speaking_record_',
        maxRecordingDuration: 600,       // 最大录音时长(秒)，默认10分钟
        maxStorageSize: 50 * 1024 * 1024, // localStorage最大存储限制(50MB)
        maxRecordingCount: 20,           // 最大保存录音数量
        defaultQuality: 'medium',        // 默认质量: low/medium/high
        defaultFormat: 'webm',           // 默认格式: webm/ogg/wav
        volumeUpdateInterval: 100,       // 音量更新间隔(ms)
        noiseThreshold: 0.02             // 噪音检测阈值(0-1)
    };

    /** 质量设置映射表 */
    var _qualitySettings = {
        low: {
            audioBitsPerSecond: 16000,
            label: '低质量 (16kbps)',
            sampleRate: 16000
        },
        medium: {
            audioBitsPerSecond: 64000,
            label: '中等质量 (64kbps)',
            sampleRate: 44100
        },
        high: {
            audioBitsPerSecond: 128000,
            label: '高质量 (128kbps)',
            sampleRate: 44100
        }
    };

    /** 音频格式MIME类型映射 */
    var _formatMimeTypes = {
        webm: 'audio/webm;codecs=opus',
        ogg: 'audio/ogg;codecs=opus',
        wav: 'audio/wav'
    };

    /** MediaRecorder 实例引用 */
    var _mediaRecorder = null;

    /** MediaStream 引用（来自麦克风） */
    var _mediaStream = null;

    /** Web Audio API AudioContext */
    var _audioContext = null;

    /** 分析器节点（用于音量检测） */
    var _analyserNode = null;

    /** 录音数据块数组 */
    var _recordedChunks = [];

    /** 当前录音的 Blob 数据 */
    var _currentBlob = null;

    /** 当前录音的 base64 字符串 */
    var _currentBase64 = null;

    /** 录音计时信息 */
    var _recordingTimer = {
        startTime: null,
        elapsed: 0,
        timerId: null,
        isRunning: false
    };

    /** 音量监测定时器 */
    var _volumeTimerId = null;

    /** 当前音量级别 (0-1) */
    var _currentVolume = 0;

    /** 播放相关状态 */
    var _playbackState = {
        audioElement: null,
        isPlaying: false,
        speed: 1.0,
        currentTime: 0,
        duration: 0
    };

    /** 录音列表 */
    var _recordings = [];

    /** 浏览器兼容性检测结果 */
    var _browserSupport = {
        mediaRecorder: false,
        audioContext: false,
        getUserMedia: false,
        checked: false
    };

    /* ======================== 事件系统 ======================== */

    /** 事件监听器注册表 */
    var _listeners = {};

    /**
     * 注册事件监听器
     * @param {string} event - 事件名称
     * @param {Function} handler - 处理函数
     */
    function on(event, handler) {
        if (!_listeners[event]) {
            _listeners[event] = [];
        }
        _listeners[event].push(handler);
    }

    /**
     * 移除事件监听器
     * @param {string} event - 事件名称
     * @param {Function} [handler] - 要移除的处理函数
     */
    function off(event, handler) {
        if (!_listeners[event]) return;
        if (!handler) {
            _listeners[event] = [];
        } else {
            var filtered = [];
            for (var i = 0; i < _listeners[event].length; i++) {
                if (_listeners[event][i] !== handler) {
                    filtered.push(_listeners[event][i]);
                }
            }
            _listeners[event] = filtered;
        }
    }

    /**
     * 触发事件
     * @private
     * @param {string} event - 事件名称
     * @param {*} data - 事件数据
     */
    function _emitEvent(event, data) {
        if (!_listeners[event]) return;
        for (var i = 0; i < _listeners[event].length; i++) {
            try {
                _listeners[event][i](data);
            } catch (e) {
                console.error('SpeakingRecord 事件错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== 工具函数 ======================== */

    /**
     * 生成唯一ID
     * @returns {string}
     * @private
     */
    function _generateId() {
        return 'rec_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 获取当前时间戳字符串
     * @returns {string}
     * @private
     */
    function _getTimestamp() {
        var now = new Date();
        var y = now.getFullYear();
        var m = _padZero(now.getMonth() + 1);
        var d = _padZero(now.getDate());
        var h = _padZero(now.getHours());
        var min = _padZero(now.getMinutes());
        var s = _padZero(now.getSeconds());
        return y + '-' + m + '-' + d + ' ' + h + ':' + min + ':' + s;
    }

    /**
     * 数字补零
     * @param {number} num
     * @returns {string}
     * @private
     */
    function _padZero(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    /**
     * 格式化时间显示 MM:SS
     * @param {number} seconds
     * @returns {string}
     * @private
     */
    function _formatTime(seconds) {
        if (!seconds || seconds < 0) seconds = 0;
        var m = Math.floor(seconds / 60);
        var s = Math.floor(seconds % 60);
        return _padZero(m) + ':' + _padZero(s);
    }

    /**
     * 格式化长时间显示 HH:MM:SS
     * @param {number} seconds
     * @returns {string}
     * @private
     */
    function _formatTimeLong(seconds) {
        if (!seconds || seconds < 0) seconds = 0;
        var h = Math.floor(seconds / 3600);
        var m = Math.floor((seconds % 3600) / 60);
        var s = seconds % 60;
        if (h > 0) {
            return _padZero(h) + ':' + _padZero(m) + ':' + _padZero(s);
        }
        return _padZero(m) + ':' + _padZero(s);
    }

    /**
     * 本地存储读写封装
     * @private
     * @param {string} key
     * @param {*} [value]
     * @returns {*}
     */
    function _storage(key, value) {
        var fullKey = _config.storagePrefix + key;
        if (value === undefined) {
            try {
                var data = localStorage.getItem(fullKey);
                return data ? JSON.parse(data) : null;
            } catch (e) {
                console.warn('SpeakingRecord: 存储读取失败 - ' + key, e);
                return null;
            }
        } else {
            try {
                localStorage.setItem(fullKey, JSON.stringify(value));
            } catch (e) {
                console.warn('SpeakingRecord: 存储写入失败 - ' + key, e);
                // 可能是存储空间不足
                _emitEvent('error', { type: 'storage_full', message: '本地存储空间不足' });
            }
        }
    }

    /**
     * 将 ArrayBuffer 转换为 Base64 字符串
     * @private
     * @param {ArrayBuffer} buffer
     * @returns {string}
     */
    function _arrayBufferToBase64(buffer) {
        var bytes = new Uint8Array(buffer);
        var binary = '';
        for (var i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary);
    }

    /**
     * 将 Base64 字符串转换为 Blob
     * @private
     * @param {string} base64
     * @param {string} mimeType
     * @returns {Blob}
     */
    function _base64ToBlob(base64, mimeType) {
        var byteCharacters = window.atob(base64);
        var byteArrays = [];
        var sliceSize = 512;

        for (var offset = 0; offset < byteCharacters.length; offset += sliceSize) {
            var slice = byteCharacters.slice(offset, offset + sliceSize);
            var byteNumbers = new Array(slice.length);
            for (var i = 0; i < slice.length; i++) {
                byteNumbers[i] = slice.charCodeAt(i);
            }
            var byteArray = new Uint8Array(byteNumbers);
            byteArrays.push(byteArray);
        }

        return new Blob(byteArrays, { type: mimeType });
    }

    /* ======================== 浏览器兼容性检查 ======================== */

    /**
     * 检查浏览器是否支持所需API
     * @returns {Object} 兼容性检测结果
     */
    function checkBrowserSupport() {
        _browserSupport.getUserMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        _browserSupport.mediaRecorder = typeof MediaRecorder !== 'undefined';
        _browserSupport.audioContext = !!(window.AudioContext || window.webkitAudioContext);
        _browserSupport.checked = true;

        // 输出详细的不支持项
        var unsupported = [];
        if (!_browserSupport.getUserMedia) unsupported.push('getUserMedia (麦克风访问)');
        if (!_browserSupport.mediaRecorder) unsupported.push('MediaRecorder (录音功能)');
        if (!_browserSupport.audioContext) unsupported.push('AudioContext (音频分析)');

        var result = {
            supported: unsupported.length === 0,
            details: {
                getUserMedia: _browserSupport.getUserMedia,
                mediaRecorder: _browserSupport.mediaRecorder,
                audioContext: _browserSupport.audioContext
            },
            unsupportedFeatures: unsupported
        };

        _emitEvent('supportCheckComplete', result);

        return result;
    }

    /**
     * 获取浏览器支持状态
     * @returns {Object}
     */
    function getBrowserSupport() {
        if (!_browserSupport.checked) {
            checkBrowserSupport();
        }
        return {
            supported: _browserSupport.getUserMedia && _browserSupport.mediaRecorder,
            details: _browserSupport
        };
    }

    /* ======================== 麦克风权限管理 ======================== */

    /**
     * 请求麦克风权限
     * @param {Function} callback - 回调函数 (error, stream)
     */
    function requestMicrophonePermission(callback) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            var err = new Error('浏览器不支持麦克风访问');
            if (typeof callback === 'function') callback(err, null);
            _emitEvent('error', { type: 'not_supported', message: '浏览器不支持麦克风访问' });
            return;
        }

        navigator.mediaDevices.getUserMedia({ audio: true })
            .then(function(stream) {
                // 获取权限后立即停止流（不占用资源）
                stream.getTracks().forEach(function(track) {
                    track.stop();
                });
                _emitEvent('permissionGranted');
                if (typeof callback === 'function') callback(null, stream);
            })
            .catch(function(err) {
                var errMsg = '';
                switch (err.name) {
                    case 'NotAllowedError':
                        errMsg = '用户拒绝了麦克风权限';
                        break;
                    case 'NotFoundError':
                        errMsg = '未找到可用的麦克风设备';
                        break;
                    case 'NotReadableError':
                        errMsg = '麦克风设备被其他应用占用';
                        break;
                    default:
                        errMsg = '麦克风访问失败: ' + err.message;
                }
                _emitEvent('error', { type: 'permission_denied', message: errMsg });
                if (typeof callback === 'function') callback(err, null);
            });
    }

    /* ======================== 核心录音功能 ======================== */

    /**
     * 初始化音频上下文和分析节点
     * @private
     * @param {MediaStream} stream - 麦克风媒体流
     */
    function _initAudioContext(stream) {
        try {
            var AudioContextClass = window.AudioContext || window.webkitAudioContext;
            _audioContext = new AudioContextClass();

            // 创建分析器节点用于音量检测
            _analyserNode = _audioContext.createAnalyser();
            _analyserNode.fftSize = 256;
            _analyserNode.smoothingTimeConstant = 0.8;

            // 连接：源 -> 分析器 -> 目的地
            var source = _audioContext.createMediaStreamSource(stream);
            source.connect(_analyserNode);
            // 不连接到 destination 以避免回声

        } catch (e) {
            console.warn('SpeakingRecord: AudioContext 初始化失败', e);
            _audioContext = null;
            _analyserNode = null;
        }
    }

    /**
     * 获取最佳支持的音频 MIME 类型
     * @private
     * @returns {string} MIME 类型字符串
     */
    function _getSupportedMimeType() {
        var preferredFormat = _config.defaultFormat;
        var preferredMime = _formatMimeTypes[preferredFormat];

        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(preferredMime)) {
            return preferredMime;
        }

        // 尝试其他格式
        var formats = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg'];
        for (var i = 0; i < formats.length; i++) {
            if (MediaRecorder.isTypeSupported(formats[i])) {
                return formats[i];
            }
        }

        // 返回空字符串让浏览器自行选择
        return '';
    }

    /**
     * 开始录音
     * @param {Object} [options] - 录音选项
     * @param {string} [options.quality] - 质量设置 (low/medium/high)
     * @param {string} [options.format] - 音频格式 (webm/ogg/wav)
     * @returns {boolean} 是否成功开始
     */
    function startRecording(options) {
        options = options || {};

        // 状态检查
        if (_state === RECORD_STATES.RECORDING) {
            console.warn('SpeakingRecord: 已经在录制中');
            return false;
        }

        // 清理之前的录音数据
        _cleanupCurrentRecording();

        // 应用选项配置
        var quality = options.quality || _config.defaultQuality;
        var format = options.format || _config.defaultFormat;
        var qualityConfig = _qualitySettings[quality] || _qualitySettings.medium;

        // 请求麦克风权限并获取媒体流
        return new Promise(function(resolve) {
            navigator.mediaDevices.getUserMedia({ audio: true })
                .then(function(stream) {
                    _mediaStream = stream;

                    // 初始化音频分析
                    _initAudioContext(stream);

                    // 获取支持的MIME类型
                    var mimeType = _getSupportedMimeType();

                    // 创建 MediaRecorder
                    var recorderOptions = {
                        mimeType: mimeType
                    };
                    if (qualityConfig.audioBitsPerSecond) {
                        recorderOptions.audioBitsPerSecond = qualityConfig.audioBitsPerSecond;
                    }

                    _mediaRecorder = new MediaRecorder(stream, recorderOptions);

                    // 准备数据收集数组
                    _recordedChunks = [];

                    // 注册数据处理回调
                    _mediaRecorder.ondataavailable = function(event) {
                        if (event.data && event.data.size > 0) {
                            _recordedChunks.push(event.data);
                        }
                    };

                    // 注册录音停止回调
                    _mediaRecorder.onstop = function() {
                        _onRecordingStopped();
                    };

                    // 注册错误回调
                    _mediaRecorder.onerror = function(event) {
                        console.error('SpeakingRecord: 录音错误', event.error);
                        _emitEvent('error', {
                            type: 'recording_error',
                            message: '录音过程中发生错误: ' + (event.error ? event.error.name : 'unknown')
                        });
                    };

                    // 开始录制
                    _mediaRecorder.start(100); // 每100ms收集一次数据

                    // 更新状态
                    _state = RECORD_STATES.RECORDING;

                    // 启动录音计时器
                    _startRecordingTimer();

                    // 启动音量监测
                    _startVolumeMonitoring();

                    // 触发事件
                    _emitEvent('recordingStarted', {
                        quality: quality,
                        format: format,
                        mimeType: mimeType
                    });

                    resolve(true);
                })
                .catch(function(err) {
                    var errMsg = '无法访问麦克风: ' + err.message;
                    console.error('SpeakingRecord:', errMsg);
                    _emitEvent('error', { type: 'microphone_access', message: errMsg });
                    resolve(false);
                });
        });
    }

    /**
     * 暂停录音
     * @returns {boolean} 是否成功暂停
     */
    function pauseRecording() {
        if (_state !== RECORD_STATES.RECORDING || !_mediaRecorder) {
            console.warn('SpeakingRecord: 当前不在录制状态');
            return false;
        }

        // 检查是否支持暂停功能
        if (_mediaRecorder.state !== 'recording') {
            return false;
        }

        _mediaRecorder.pause();
        _state = RECORD_STATES.PAUSED;

        // 暂停计时器和音量监测
        _pauseRecordingTimer();
        _stopVolumeMonitoring();

        _emitEvent('recordingPaused', getRecordingInfo());

        return true;
    }

    /**
     * 恢复录音
     * @returns {boolean} 是否成功恢复
     */
    function resumeRecording() {
        if (_state !== RECORD_STATES.PAUSED || !_mediaRecorder) {
            console.warn('SpeakingRecord: 当前不是暂停状态');
            return false;
        }

        _mediaRecorder.resume();
        _state = RECORD_STATES.RECORDING;

        // 恢复计时器和音量监测
        _resumeRecordingTimer();
        _startVolumeMonitoring();

        _emitEvent('recordingResumed', getRecordingInfo());

        return true;
    }

    /**
     * 停止录音
     * @returns {boolean} 是否成功停止
     */
    function stopRecording() {
        if (_state !== RECORD_STATES.RECORDING && _state !== RECORD_STATES.PAUSED) {
            console.warn('SpeakingRecord: 没有正在进行的录音');
            return false;
        }

        if (_mediaRecorder && _mediaRecorder.state !== 'inactive') {
            _mediaRecorder.stop();
        }

        // 停止计时器和音量监测
        _stopRecordingTimer();
        _stopVolumeMonitoring();

        // 更新状态（实际状态变更在 onstop 回调中完成）
        _state = RECORD_STATES.STOPPED;

        return true;
    }

    /**
     * 录音停止后的内部处理
     * @private
     */
    function _onRecordingStopped() {
        // 停止媒体流中的所有轨道
        if (_mediaStream) {
            _mediaStream.getTracks().forEach(function(track) {
                track.stop();
            });
            _mediaStream = null;
        }

        // 关闭音频上下文
        if (_audioContext) {
            _audioContext.close().catch(function() {});
            _audioContext = null;
            _analyserNode = null;
        }

        // 组合录音数据为 Blob
        if (_recordedChunks.length > 0) {
            _currentBlob = new Blob(_recordedChunks, { type: _mediaRecorder ? _mediaRecorder.mimeType : 'audio/webm' });

            // 转换为 base64 用于存储
            var reader = new FileReader();
            reader.onload = function() {
                _currentBase64 = reader.result.split(',')[1]; // 移除 data:xxx;base64, 前缀

                _emitEvent('recordingStopped', {
                    blob: _currentBlob,
                    base64: _currentBase64,
                    size: _currentBlob.size,
                    duration: _recordingTimer.elapsed,
                    formattedDuration: _formatTime(_recordingTimer.elapsed),
                    info: getRecordingInfo()
                });
            };
            reader.readAsDataURL(_currentBlob);
        } else {
            _emitEvent('recordingStopped', {
                blob: null,
                duration: _recordingTimer.elapsed,
                info: getRecordingInfo()
            });
        }

        _mediaRecorder = null;
    }

    /**
     * 清理当前录音资源
     * @private
     */
    function _cleanupCurrentRecording() {
        if (_mediaStream) {
            _mediaStream.getTracks().forEach(function(track) {
                track.stop();
            });
            _mediaStream = null;
        }
        if (_mediaRecorder && _mediaRecorder.state !== 'inactive') {
            try { _mediaRecorder.stop(); } catch (e) {}
        }
        _mediaRecorder = null;
        if (_audioContext) {
            _audioContext.close().catch(function() {});
            _audioContext = null;
            _analyserNode = null;
        }
        _recordedChunks = [];
        _currentBlob = null;
        _currentBase64 = null;
        _stopRecordingTimer();
        _stopVolumeMonitoring();
    }

    /**
     * 取消当前录音（不保留数据）
     */
    function cancelRecording() {
        _cleanupCurrentRecording();
        _state = RECORD_STATES.IDLE;
        _recordingTimer.elapsed = 0;
        _emitEvent('recordingCancelled');
    }

    /* ======================== 录音计时器 ======================== */

    /**
     * 启动录音计时器
     * @private
     */
    function _startRecordingTimer() {
        _stopRecordingTimer();

        _recordingTimer.startTime = Date.now();
        _recordingTimer.elapsed = 0;
        _recordingTimer.isRunning = true;

        _recordingTimer.timerId = setInterval(function() {
            _recordingTimer.elapsed++;
            var remaining = Math.max(0, _config.maxRecordingDuration - _recordingTimer.elapsed);

            _emitEvent('timerTick', {
                elapsed: _recordingTimer.elapsed,
                remaining: remaining,
                formattedElapsed: _formatTime(_recordingTimer.elapsed),
                formattedRemaining: _formatTime(remaining),
                progress: (_recordingTimer.elapsed / _config.maxRecordingDuration) * 100
            });

            // 检查是否达到最大时长
            if (_recordingTimer.elapsed >= _config.maxRecordingDuration) {
                _emitEvent('maxDurationReached', { elapsed: _recordingTimer.elapsed });
                stopRecording();
            }
        }, 1000);
    }

    /**
     * 暂停录音计时器
     * @private
     */
    function _pauseRecordingTimer() {
        if (_recordingTimer.timerId) {
            clearInterval(_recordingTimer.timerId);
            _recordingTimer.timerId = null;
        }
        if (_recordingTimer.isRunning && _recordingTimer.startTime) {
            _recordingTimer.elapsed += Math.floor((Date.now() - _recordingTimer.startTime) / 1000);
        }
        _recordingTimer.isRunning = false;
        _recordingTimer.startTime = null;
    }

    /**
     * 恢复录音计时器
     * @private
     */
    function _resumeRecordingTimer() {
        _recordingTimer.startTime = Date.now();
        _recordingTimer.isRunning = true;

        _recordingTimer.timerId = setInterval(function() {
            _recordingTimer.elapsed++;
            var remaining = Math.max(0, _config.maxRecordingDuration - _recordingTimer.elapsed);

            _emitEvent('timerTick', {
                elapsed: _recordingTimer.elapsed,
                remaining: remaining,
                formattedElapsed: _formatTime(_recordingTimer.elapsed),
                formattedRemaining: _formatTime(remaining),
                progress: (_recordingTimer.elapsed / _config.maxRecordingDuration) * 100
            });

            if (_recordingTimer.elapsed >= _config.maxRecordingDuration) {
                _emitEvent('maxDurationReached', { elapsed: _recordingTimer.elapsed });
                stopRecording();
            }
        }, 1000);
    }

    /**
     * 停止录音计时器
     * @private
     */
    function _stopRecordingTimer() {
        if (_recordingTimer.timerId) {
            clearInterval(_recordingTimer.timerId);
            _recordingTimer.timerId = null;
        }
        if (_recordingTimer.isRunning && _recordingTimer.startTime) {
            _recordingTimer.elapsed += Math.floor((Date.now() - _recordingTimer.startTime) / 1000);
        }
        _recordingTimer.isRunning = false;
        _recordingTimer.startTime = null;
    }

    /**
     * 获取录音计时信息
     * @returns {Object}
     */
    function getRecordingInfo() {
        var displayElapsed = _recordingTimer.elapsed;
        if (_recordingTimer.isRunning && _recordingTimer.startTime) {
            displayElapsed += Math.floor((Date.now() - _recordingTimer.startTime) / 1000);
        }

        return {
            state: _state,
            elapsed: displayElapsed,
            remaining: Math.max(0, _config.maxRecordingDuration - displayElapsed),
            formattedElapsed: _formatTime(displayElapsed),
            formattedRemaining: _formatTime(Math.max(0, _config.maxRecordingDuration - displayElapsed)),
            hasData: _currentBlob !== null,
            dataSize: _currentBlob ? _currentBlob.size : 0,
            maxDuration: _config.maxRecordingDuration
        };
    }

    /* ======================== 音量监测与可视化 ======================== */

    /**
     * 启动音量监测
     * @private
     */
    function _startVolumeMonitoring() {
        _stopVolumeMonitoring();

        if (!_analyserNode) return;

        _volumeTimerId = setInterval(function() {
            _updateVolumeLevel();
        }, _config.volumeUpdateInterval);
    }

    /**
     * 停止音量监测
     * @private
     */
    function _stopVolumeMonitoring() {
        if (_volumeTimerId) {
            clearInterval(_volumeTimerId);
            _volumeTimerId = null;
        }
        _currentVolume = 0;
    }

    /**
     * 更新当前音量级别（基于 RMS 算法）
     * @private
     */
    function _updateVolumeLevel() {
        if (!_analyserNode) return;

        var bufferLength = _analyserNode.frequencyBinCount;
        var dataArray = new Uint8Array(bufferLength);
        _analyserNode.getByteFrequencyData(dataArray);

        // 计算 RMS（均方根）值作为音量指标
        var sum = 0;
        for (var i = 0; i < bufferLength; i++) {
            var normalized = dataArray[i] / 255;
            sum += normalized * normalized;
        }
        var rms = Math.sqrt(sum / bufferLength);

        // 平滑处理
        _currentVolume = _currentVolume * 0.7 + rms * 0.3;

        // 触发音量变化事件（包含用于可视化的频率数据）
        _emitEvent('volumeChange', {
            volume: _currentVolume,
            volumePercent: Math.round(_currentVolume * 100),
            frequencyData: Array.prototype.slice.call(dataArray),
            isNoisy: _currentVolume > _config.noiseThreshold,
            level: _getVolumeLevel(_currentVolume)
        });
    }

    /**
     * 获取音量等级描述
     * @private
     * @param {number} volume - 音量值 (0-1)
     * @returns {string} 等级描述
     */
    function _getVolumeLevel(volume) {
        if (volume < 0.05) return 'silent';       // 静默
        if (volume < 0.15) return 'quiet';         // 安静
        if (volume < 0.35) return 'moderate';      // 中等
        if (value < 0.6) return 'loud';            // 响亮
        return 'very_loud';                         // 非常响
    }

    /**
     * 获取当前音量值
     * @returns {number} 音量值 (0-1)
     */
    function getCurrentVolume() {
        return _currentVolume;
    }

    /**
     * 设置噪音检测阈值
     * @param {number} threshold - 阈值 (0-1)
     */
    function setNoiseThreshold(threshold) {
        if (threshold >= 0 && threshold <= 1) {
            _config.noiseThreshold = threshold;
        }
    }

    /* ======================== 录音播放功能 ======================== */

    /**
     * 播放当前录音
     * @returns {boolean} 是否成功开始播放
     */
    function playRecording() {
        if (!_currentBlob) {
            console.warn('SpeakingRecord: 没有可播放的录音');
            return false;
        }

        // 如果已有播放实例，先停止
        if (_playbackState.audioElement) {
            _stopPlayback();
        }

        // 创建音频URL
        var url = URL.createObjectURL(_currentBlob);

        // 创建音频元素
        var audio = new Audio(url);
        audio.playbackRate = _playbackState.speed;

        // 绑定事件
        audio.addEventListener('loadedmetadata', function() {
            _playbackState.duration = audio.duration;
        });

        audio.addEventListener('timeupdate', function() {
            _playbackState.currentTime = audio.currentTime;
            _emitEvent('playbackProgress', {
                currentTime: audio.currentTime,
                duration: audio.duration || _playbackState.duration,
                progress: audio.duration > 0 ? (audio.currentTime / audio.duration) * 100 : 0,
                formattedCurrent: _formatTime(audio.currentTime),
                formattedDuration: _formatTime(audio.duration || _playbackState.duration)
            });
        });

        audio.addEventListener('ended', function() {
            _playbackState.isPlaying = false;
            URL.revokeObjectURL(url);
            _emitEvent('playbackEnded', { duration: _playbackState.duration });
        });

        audio.addEventListener('error', function(e) {
            _playbackState.isPlaying = false;
            _emitEvent('error', { type: 'playback_error', message: '播放出错' });
        });

        // 开始播放
        audio.play().then(function() {
            _playbackState.audioElement = audio;
            _playbackState.isPlaying = true;
            _playbackState.url = url;
            _emitEvent('playbackStarted', {
                duration: audio.duration,
                speed: _playbackState.speed
            });
        }).catch(function(err) {
            console.warn('SpeakingRecord: 播放失败', err);
            _emitEvent('error', { type: 'playback_failed', message: '自动播放被阻止或播放失败' });
        });

        return true;
    }

    /**
     * 停止播放
     */
    function stopPlayback() {
        _stopPlayback();
        _emitEvent('playbackStopped');
    }

    /**
     * 内部停止播放方法
     * @private
     */
    function _stopPlayback() {
        if (_playbackState.audioElement) {
            _playbackState.audioElement.pause();
            _playbackState.audioElement.currentTime = 0;
            if (_playbackState.url) {
                URL.revokeObjectURL(_playbackState.url);
            }
            _playbackState.audioElement = null;
            _playbackState.url = null;
        }
        _playbackState.isPlaying = false;
        _playbackState.currentTime = 0;
    }

    /**
     * 设置播放速度
     * @param {number} speed - 播放速度 (0.5, 0.75, 1, 1.25, 1.5)
     */
    function setPlaybackSpeed(speed) {
        var validSpeeds = [0.5, 0.75, 1, 1.25, 1.5];
        var validSpeed = validSpeeds[2]; // 默认1x

        // 找最接近的有效速度
        var minDiff = Infinity;
        for (var i = 0; i < validSpeeds.length; i++) {
            var diff = Math.abs(speed - validSpeeds[i]);
            if (diff < minDiff) {
                minDiff = diff;
                validSpeed = validSpeeds[i];
            }
        }

        _playbackState.speed = validSpeed;

        if (_playbackState.audioElement) {
            _playbackState.audioElement.playbackRate = validSpeed;
        }

        _emitEvent('speedChanged', { speed: validSpeed });
    }

    /**
     * 获取播放状态
     * @returns {Object}
     */
    function getPlaybackState() {
        return {
            isPlaying: _playbackState.isPlaying,
            speed: _playbackState.speed,
            currentTime: _playbackState.currentTime,
            duration: _playbackState.duration,
            hasRecording: _currentBlob !== null
        };
    }

    /* ======================== 录音列表管理 ======================== */

    /**
     * 保存当前录音到列表
     * @param {string} [name] - 自定义名称
     * @returns {Object|null} 保存的录音对象
     */
    function saveRecording(name) {
        if (!_currentBlob || !_currentBase64) {
            console.warn('SpeakingRecord: 没有可保存的录音数据');
            return null;
        }

        // 检查存储大小
        var estimatedSize = _currentBase64.length * 0.75; // base64大约比原始大33%
        if (estimatedSize > _config.maxStorageSize * 0.8) {
            _emitEvent('error', {
                type: 'file_too_large',
                message: '录音文件过大，建议缩短录音时间或降低质量'
            });
            return null;
        }

        var recording = {
            id: _generateId(),
            name: name || ('录音_' + _getTimestamp()),
            base64: _currentBase64,
            mimeType: _currentBlob.type || 'audio/webm',
            size: _currentBlob.size,
            duration: _recordingTimer.elapsed,
            createdAt: _getTimestamp(),
            playCount: 0
        };

        // 检查数量限制
        if (_recordings.length >= _config.maxRecordingCount) {
            // 移除最早的录音
            var removed = _recordings.shift();
            _emitEvent('recordingAutoRemoved', { id: removed.id });
        }

        _recordings.push(recording);

        // 持久化到存储
        _saveRecordingsToStorage();

        _emitEvent('recordingSaved', recording);

        return recording;
    }

    /**
     * 获取所有录音列表
     * @returns {Array} 录音列表（不含base64数据以节省内存）
     */
    function getAllRecordings() {
        var result = [];
        for (var i = 0; i < _recordings.length; i++) {
            result.push({
                id: _recordings[i].id,
                name: _recordings[i].name,
                mimeType: _recordings[i].mimeType,
                size: _recordings[i].size,
                duration: _recordings[i].duration,
                createdAt: _recordings[i].createdAt,
                playCount: _recordings[i].playCount
            });
        }
        return result;
    }

    /**
     * 根据ID获取录音详情（含base64数据）
     * @param {string} id - 录音ID
     * @returns {Object|null}
     */
    function getRecordingById(id) {
        for (var i = 0; i < _recordings.length; i++) {
            if (_recordings[i].id === id) {
                return _recordings[i];
            }
        }
        return null;
    }

    /**
     * 重命名录音
     * @param {string} id - 录音ID
     * @param {string} newName - 新名称
     * @returns {boolean} 是否成功
     */
    function renameRecording(id, newName) {
        var rec = getRecordingById(id);
        if (!rec) return false;

        rec.name = newName;
        _saveRecordingsToStorage();
        _emitEvent('recordingRenamed', { id: id, name: newName });
        return true;
    }

    /**
     * 删除录音
     * @param {string} id - 录音ID
     * @returns {boolean} 是否成功
     */
    function deleteRecording(id) {
        var index = -1;
        for (var i = 0; i < _recordings.length; i++) {
            if (_recordings[i].id === id) {
                index = i;
                break;
            }
        }

        if (index >= 0) {
            _recordings.splice(index, 1);
            _saveRecordingsToStorage();
            _emitEvent('recordingDeleted', { id: id });
            return true;
        }
        return false;
    }

    /**
     * 清空所有录音
     */
    function clearAllRecordings() {
        _recordings = [];
        _saveRecordingsToStorage();
        _emitEvent('recordingsCleared');
    }

    /**
     * 播放指定录音
     * @param {string} id - 录音ID
     * @returns {boolean} 是否成功
     */
    function playRecordingById(id) {
        var rec = getRecordingById(id);
        if (!rec || !rec.base64) {
            console.warn('SpeakingRecord: 未找到录音数据 - ' + id);
            return false;
        }

        // 先停止当前播放
        _stopPlayback();

        // 从base64重建Blob
        _currentBlob = _base64ToBlob(rec.base64, rec.mimeType);
        _currentBase64 = rec.base64;

        // 更新播放次数
        rec.playCount = (rec.playCount || 0) + 1;
        _saveRecordingsToStorage();

        return playRecording();
    }

    /**
     * 获取最新录音（供外部模块集成使用）
     * @returns {Object|null}
     */
    function getLatestRecording() {
        if (_recordings.length > 0) {
            return _recordings[_recordings.length - 1];
        }
        return null;
    }

    /**
     * 保存录音列表到localStorage
     * @private
     */
    function _saveRecordingsToStorage() {
        // 只保存元数据和base64数据
        var saveData = [];
        for (var i = 0; i < _recordings.length; i++) {
            saveData.push({
                id: _recordings[i].id,
                name: _recordings[i].name,
                base64: _recordings[i].base64,
                mimeType: _recordings[i].mimeType,
                size: _recordings[i].size,
                duration: _recordings[i].duration,
                createdAt: _recordings[i].createdAt,
                playCount: _recordings[i].playCount
            });
        }
        _storage('recordings', saveData);
    }

    /**
     * 从localStorage加载录音列表
     * @private
     */
    function _loadRecordingsFromStorage() {
        var saved = _storage('recordings');
        if (saved && Array.isArray(saved)) {
            _recordings = saved;
        }
    }

    /* ======================== 导出功能 ======================== */

    /**
     * 导出当前录音为可下载文件
     * @param {string} [filename] - 自定义文件名
     * @returns {boolean} 是否成功
     */
    function exportRecording(filename) {
        if (!_currentBlob) {
            console.warn('SpeakingRecord: 没有可导出的录音');
            return false;
        }

        var url = URL.createObjectURL(_currentBlob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename || ('recording_' + _getTimestamp().replace(/[: ]/g, '-') + '.webm');

        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        // 延迟释放URL对象
        setTimeout(function() {
            URL.revokeObjectURL(url);
        }, 1000);

        _emitEvent('recordingExported', { filename: a.download, size: _currentBlob.size });
        return true;
    }

    /**
     * 导出指定录音为文件
     * @param {string} id - 录音ID
     * @param {string} [filename] - 文件名
     * @returns {boolean}
     */
    function exportRecordingById(id, filename) {
        var rec = getRecordingById(id);
        if (!rec || !rec.base64) return false;

        // 临时设置当前blob用于导出
        var originalBlob = _currentBlob;
        _currentBlob = _base64ToBlob(rec.base64, rec.mimeType);

        var result = exportRecording(filename || rec.name + '.webm');

        _currentBlob = originalBlob;
        return result;
    }

    /* ======================== 状态查询 ======================== */

    /**
     * 获取当前录音状态
     * @returns {string} 状态字符串
     */
    function getState() {
        return _state;
    }

    /**
     * 检查是否有可用的录音数据
     * @returns {boolean}
     */
    function hasRecordingData() {
        return _currentBlob !== null;
    }

    /**
     * 获取当前录音的Blob数据
     * @returns {Blob|null}
     */
    function getCurrentBlob() {
        return _currentBlob;
    }

    /**
     * 获取当前录音的Base64数据
     * @returns {string|null}
     */
    function getCurrentBase64() {
        return _currentBase64;
    }

    /* ======================== 配置管理 ======================== */

    /**
     * 配置模块选项
     * @param {Object} options - 配置项
     */
    function configure(options) {
        if (!options) return;
        if (options.maxRecordingDuration !== undefined) {
            _config.maxRecordingDuration = Math.max(10, options.maxRecordingDuration);
        }
        if (options.maxStorageSize !== undefined) {
            _config.maxStorageSize = options.maxStorageSize;
        }
        if (options.maxRecordingCount !== undefined) {
            _config.maxRecordingCount = Math.max(1, options.maxRecordingCount);
        }
        if (options.defaultQuality !== undefined) {
            _config.defaultQuality = options.defaultQuality;
        }
        if (options.defaultFormat !== undefined) {
            _config.defaultFormat = options.defaultFormat;
        }
        if (options.storagePrefix !== undefined) {
            _config.storagePrefix = options.storagePrefix;
        }
        if (options.noiseThreshold !== undefined) {
            _config.noiseThreshold = options.noiseThreshold;
        }
        if (options.volumeUpdateInterval !== undefined) {
            _config.volumeUpdateInterval = options.volumeUpdateInterval;
        }
    }

    /**
     * 获取质量设置列表
     * @returns {Array}
     */
    function getQualityOptions() {
        var options = [];
        for (var key in _qualitySettings) {
            if (_qualitySettings.hasOwnProperty(key)) {
                options.push({
                    value: key,
                    label: _qualitySettings[key].label,
                    bitrate: _qualitySettings[key].audioBitsPerSecond
                });
            }
        }
        return options;
    }

    /**
     * 获取格式选项列表
     * @returns {Array}
     */
    function getFormatOptions() {
        var formats = [];
        for (var key in _formatMimeTypes) {
            if (_formatMimeTypes.hasOwnProperty(key)) {
                var supported = MediaRecorder.isTypeSupported ?
                    MediaRecorder.isTypeSupported(_formatMimeTypes[key]) : false;
                formats.push({
                    value: key,
                    mime: _formatMimeTypes[key],
                    supported: supported
                });
            }
        }
        return formats;
    }

    /* ======================== 生命周期方法 ======================== */

    /**
     * 初始化模块
     * @param {Object} [options] - 初始化配置
     * @returns {boolean}
     */
    function init(options) {
        if (options && typeof options === 'object') {
            configure(options);
        }

        // 加载已保存的录音列表
        _loadRecordingsFromStorage();

        // 检查浏览器兼容性
        checkBrowserSupport();

        console.log('SpeakingRecord: 模块初始化完成');
        _emitEvent('initialized');

        return _browserSupport.mediaRecorder && _browserSupport.getUserMedia;
    }

    /**
     * 销毁模块，释放所有资源
     */
    function destroy() {
        // 停止录音和播放
        _cleanupCurrentRecording();
        _stopPlayback();

        // 清除定时器
        _stopRecordingTimer();
        _stopVolumeMonitoring();

        // 清除事件监听
        _listeners = {};

        // 重置状态
        _state = RECORD_STATES.IDLE;
        _currentBlob = null;
        _currentBase64 = null;

        console.log('SpeakingRecord: 模块已销毁');
    }

    // ==================== 初始化加载 ====================
    _loadRecordingsFromStorage();

    /* ======================== 公开 API ======================== */
    return {
        // 录音控制
        startRecording: startRecording,
        pauseRecording: pauseRecording,
        resumeRecording: resumeRecording,
        stopRecording: stopRecording,
        cancelRecording: cancelRecording,

        // 录音信息
        getState: getState,
        getRecordingInfo: getRecordingInfo,
        hasRecordingData: hasRecordingData,
        getCurrentBlob: getCurrentBlob,
        getCurrentBase64: getCurrentBase64,

        // 播放控制
        playRecording: playRecording,
        playRecordingById: playRecordingById,
        stopPlayback: stopPlayback,
        setPlaybackSpeed: setPlaybackSpeed,
        getPlaybackState: getPlaybackState,

        // 音量监测
        getCurrentVolume: getCurrentVolume,
        setNoiseThreshold: setNoiseThreshold,

        // 录音列表管理
        saveRecording: saveRecording,
        getAllRecordings: getAllRecordings,
        getRecordingById: getRecordingById,
        renameRecording: renameRecording,
        deleteRecording: deleteRecording,
        clearAllRecordings: clearAllRecordings,
        getLatestRecording: getLatestRecording,

        // 导出功能
        exportRecording: exportRecording,
        exportRecordingById: exportRecordingById,

        // 浏览器兼容性
        checkBrowserSupport: checkBrowserSupport,
        getBrowserSupport: getBrowserSupport,
        requestMicrophonePermission: requestMicrophonePermission,

        // 配置
        configure: configure,
        getQualityOptions: getQualityOptions,
        getFormatOptions: getFormatOptions,

        // 事件系统
        on: on,
        off: off,

        // 生命周期
        init: init,
        destroy: destroy,

        // 常量暴露
        STATES: RECORD_STATES
    };
})();
