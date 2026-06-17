/**
 * ============================================================================
 * ListeningCore - 听力核心模块
 * ============================================================================
 *
 * 功能概述：
 * - 听力材料库管理
 * - 音频播放控制（播放/暂停/重播）
 * - 变速播放（0.5x, 0.75x, 1x, 1.25x, 1.5x, 2x）
 * - Web Speech API TTS 合成
 * - 音频波形可视化（Canvas绘制）
 * - 播放进度条（可拖拽定位）
 * - 听力进度跟踪
 *
 * 依赖：无（纯原生JS，ES5兼容，使用Web Audio API和Web Speech API）
 * 作者：English Learning Platform
 * 版本：1.0.0
 * ============================================================================
 */

var ListeningCore = (function() {
    'use strict';

    // ==================== 内部状态 ====================

    /** @type {Object} 模块配置 */
    var _config = {
        containerId: 'listening-core-container',     // 主容器ID
        storagePrefix: 'listening_core_',            // localStorage前缀
        defaultPlaybackRate: 1.0,                    // 默认播放速度
        waveformColor: '#4CAF50',                    // 波形颜色
        waveformBgColor: '#E8F5E9',                  // 波形背景色
        progressColor: '#2196F3',                    // 进度条颜色
        autoSaveInterval: 5000,                      // 进度自动保存间隔(ms)
        visualizerBars: 64,                          // 可视化柱状图数量
        ttsDefaultLang: 'en-US'                      // TTS默认语言
    };

    /** @type {Array} 听力材料库 */
    var _audioLibrary = [];

    /** @type {Object} 当前播放的材料 */
    var _currentMaterial = null;

    /** @type {Object} 音频播放状态 */
    var _playState = {
        isPlaying: false,            // 是否正在播放
        currentTime: 0,              // 当前播放位置(秒)
        duration: 0,                 // 总时长(秒)
        playbackRate: 1.0,           // 当前播放速度
        volume: 1.0,                 // 音量(0-1)
        buffered: 0                  // 已缓冲比例(0-1)
    };

    /** @type {HTMLAudioElement} 音频元素引用 */
    var _audioElement = null;

    /** @type {AudioContext} Web Audio API上下文 */
    var _audioContext = null;

    /** @type {AnalyserNode} 音频分析节点 */
    var _analyserNode = null;

    /** @type {MediaElementSourceNode} 媒体源节点 */
    var _sourceNode = null;

    /** @type {Object} TTS合成状态 */
    var _ttsState = {
        isSpeaking: false,
        utterance: null,
        synth: null,
        currentText: ''
    };

    /** @type {HTMLElement} 主容器引用 */
    var _container = null;

    /** @type {CanvasRenderingContext2D} Canvas绑定上下文 */
    var _canvasCtx = null;

    /** @type {number} 动画帧ID */
    var _animationId = null;

    /** @type {number} 自动保存定时器ID */
    var _autoSaveTimer = null;

    /** @type {number} 波形动画更新定时器ID */
    var _visualizerTimer = null;

    /** @type {Array} 听力进度记录 */
    var _progressHistory = [];

    // ==================== 内置听力材料数据 ====================

    /**
     * 初始化内置听力材料库
     * 包含不同难度级别的听力练习文本（用于TTS生成音频）
     * 实际项目中可替换为真实音频文件URL
     * @private
     */
    function _initAudioLibrary() {
        _audioLibrary = [
            // A1级别 - 基础入门
            {
                id: 'audio_a1_001',
                title: 'Greetings and Introductions',
                difficulty: 'A1',
                category: 'daily_conversation',
                duration: 45,
                transcript: 'Hello! My name is Sarah. Nice to meet you. Hi Sarah, I am David. Where are you from? I am from Canada. What about you? I am from Australia. Do you like living here? Yes, it is a beautiful city. The people are very friendly. How long have you been here? For about two years now. That is great! Would you like to get some coffee? Sure, I would love that. There is a nice cafe around the corner. Perfect, let us go.',
                summary: 'Sarah和David之间的初次见面对话。',
                tags: ['greetings', 'introduction', 'conversation'],
                audioUrl: '', // 使用TTS生成
                createdAt: '2025-01-15'
            },
            // A2级别 - 初级
            {
                id: 'audio_a2_001',
                title: 'At the Restaurant',
                difficulty: 'A2',
                category: 'daily_life',
                duration: 70,
                transcript: 'Good evening. Welcome to Sunshine Restaurant. Do you have a reservation? Yes, under the name Johnson. Party of two. Right this way, please. Here are your menus. Can I start you with something to drink? I will have a glass of water, please. And for you? I would like some iced tea. Excellent choice. Are you ready to order? I think so. I will have the grilled chicken salad. And I would like the pasta with tomato sauce. Would you like any appetizers? Let us share the garlic bread, please. Of course. Your food will be ready in about fifteen minutes. Thank you very much.',
                summary: '在餐厅点餐的完整对话场景。',
                tags: ['restaurant', 'ordering', 'food'],
                audioUrl: '',
                createdAt: '2025-02-10'
            },
            // B1级别 - 中级
            {
                id: 'audio_b1_001',
                title: 'Planning a Trip',
                difficulty: 'B1',
                category: 'travel',
                duration: 90,
                transcript: 'So, have you thought about our summer vacation yet? I was thinking we could go somewhere in Europe this year. Europe sounds amazing! Which countries did you have in mind? Well, I was looking at either Italy or Spain. Italy has such incredible food and history. But Spain has beautiful beaches and the weather would be perfect. That is true. Maybe we could do both? We could spend one week in Italy and one week in Spain. Two weeks might be a bit expensive though. You are right. Let me check flight prices online. Also, we should consider whether we want to join a tour group or travel independently. Tour groups are convenient but less flexible. I prefer traveling on my own schedule. Me too. We can book hotels and train tickets ourselves. Should we start planning the itinerary? Definitely. Let us look at Rome, Florence, Barcelona, and Madrid as our main destinations. Those sound wonderful. I am getting excited already!',
                summary: '两人讨论夏季欧洲旅行计划的详细对话。',
                tags: ['travel', 'planning', 'europe'],
                audioUrl: '',
                createdAt: '2025-03-05'
            },
            // B2级别 - 中高级
            {
                id: 'audio_b2_001',
                title: 'The Future of Work Discussion',
                difficulty: 'B2',
                category: 'business',
                duration: 120,
                transcript: 'Welcome everyone to today\'s panel discussion on the future of work. Our topic today is how technological advancement is reshaping professional landscapes across industries. Let me introduce our panelists. First, we have Dr. Emily Chen, a labor economist at the Global Research Institute. Next, Mr. James Rodriguez, CEO of TechForward Solutions. And finally, Professor Anna Kowalski, who specializes in organizational psychology at Oxford University.\n\nDr. Chen, let us start with you. What trends are you observing in the labor market? Thank you. The data clearly shows a significant shift toward remote and hybrid work arrangements. Over sixty percent of knowledge workers now expect flexibility in where they work. However, this transition is creating new inequalities. Workers in sectors requiring physical presence cannot access these benefits. Furthermore, the skills demanded by employers are evolving rapidly. Digital literacy, adaptability, and emotional intelligence are becoming more valuable than traditional technical qualifications alone.\n\nMr. Rodriguez, your company develops automation solutions. How do you respond to concerns about job displacement? This is an important question. I believe automation does not eliminate jobs but transforms them. Consider the manufacturing sector. While robots handle repetitive tasks, human workers focus on quality control, maintenance, and process optimization. These roles often offer better wages and working conditions than the assembly line positions they replaced. The challenge lies in workforce retraining. Companies and governments must invest in education programs that help workers transition into new roles.\n\nProfessor Kowalski, from a psychological perspective, how are employees adapting to these changes? The research reveals mixed outcomes. Many workers report improved work-life balance and reduced commute stress with remote arrangements. However, others experience isolation, blurred boundaries between work and personal time, and difficulties building workplace relationships. Organizations need to be intentional about maintaining culture and connection in distributed teams. Regular check-ins, virtual social events, and occasional in-person gatherings help preserve the sense of community that many employees miss.\n\nThese are fascinating insights. It seems clear that the future of work will require balancing technological capability with human needs. We will continue this discussion after a short break.',
                summary: '关于技术进步如何重塑职业前景的专家小组讨论。',
                tags: ['business', 'technology', 'future-of-work', 'economics'],
                audioUrl: '',
                createdAt: '2025-04-12'
            },
            // C1级别 - 高级
            {
                id: 'audio_c1_001',
                title: 'Climate Science Lecture',
                difficulty: 'C1',
                category: 'science',
                duration: 150,
                transcript: 'Good morning, class. Today we delve into one of the most consequential scientific challenges of our era: anthropogenic climate change. To understand this phenomenon properly, we must examine multiple interconnected systems—atmospheric chemistry, ocean dynamics, ecosystem responses, and socioeconomic factors.\n\nLet us begin with the fundamental mechanism. Greenhouse gases—including carbon dioxide, methane, nitrous oxide, and various fluorinated compounds—accumulate in Earth\'s atmosphere. These gases possess molecular structures that absorb infrared radiation emitted from the planet\'s surface after solar heating. Normally, some of this heat escapes into space, maintaining thermal equilibrium. However, increased greenhouse gas concentrations trap additional energy, raising the global mean temperature.\n\nThe primary source of elevated carbon dioxide is unequivocally fossil fuel combustion. Since the Industrial Revolution, humanity has extracted and burned coal, petroleum, and natural gas on an unprecedented scale. Carbon that was sequestered underground for millions of years has been released into the active carbon cycle within just two centuries. Current atmospheric CO2 concentrations exceed four hundred parts per million—the highest level in at least three million years, according to ice core data.\n\nOceanic implications are particularly concerning. The oceans have absorbed approximately ninety-three percent of the excess heat trapped by greenhouse gases and roughly thirty percent of anthropogenic carbon dioxide. This absorption has consequences: thermal expansion contributes to sea-level rise, while dissolved CO2 lowers pH levels through carbonic acid formation—a process termed ocean acidification. Marine organisms that build calcium carbonate shells or skeletons, including corals, mollusks, and certain plankton species, face existential threats from these chemical changes.\n\nFeedback mechanisms amplify initial warming. Arctic sea ice decline reduces surface albedo, meaning darker ocean water absorbs more sunlight than reflective ice would have. Permafrost thaw releases stored methane, a potent greenhouse gas with approximately eighty times the warming potential of CO2 over twenty-year timeframes. Forest diebacks reduce terrestrial carbon sinks. Each of these processes creates self-reinforcing cycles that accelerate climate disruption beyond what direct emissions alone would produce.\n\nThe scientific consensus, represented by the Intergovernmental Panel on Climate Change, indicates that limiting warming to one-point-five degrees Celsius above pre-industrial levels requires rapid, deep reductions in global emissions—approximately forty-five percent reduction by 2030 and net-zero emissions by 2050. Achieving these targets demands unprecedented coordination across all nations, fundamental transformations in energy systems, agriculture, transportation, and industry, alongside significant adaptations to changes already locked in.\n\nI encourage each of you to engage critically with this material. Climate science intersects with economics, ethics, politics, and engineering. Understanding it thoroughly prepares you to contribute meaningfully to solutions that future generations desperately need.',
                summary: '关于人为气候变化的科学机制、影响及应对措施的学术讲座。',
                tags: ['climate-science', 'environment', 'lecture', 'science'],
                audioUrl: '',
                createdAt: '2025-05-20'
            }
        ];
    }

    // ==================== 工具函数 ====================

    /**
     * 生成唯一标识符
     * @private
     * @returns {string}
     */
    function _generateId() {
        return 'lc_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 安全获取DOM元素
     * @private
     * @param {string} id
     * @returns {HTMLElement|null}
     */
    function _getElement(id) {
        return document.getElementById(id);
    }

    /**
     * 格式化时间显示 (M:SS)
     * @private
     * @param {number} seconds
     * @returns {string}
     */
    function _formatTime(seconds) {
        if (!seconds || seconds < 0 || !isFinite(seconds)) seconds = 0;
        var mins = Math.floor(seconds / 60);
        var secs = Math.floor(seconds % 60);
        return mins + ':' + (secs < 10 ? '0' : '') + secs;
    }

    /**
     * 获取难度信息
     * @private
     * @param {string} level
     * @returns {Object}
     */
    function _getDifficultyInfo(level) {
        var info = {
            'A1': { name: '入门 A1', color: '#4CAF50', bgColor: '#E8F5E9' },
            'A2': { name: '基础 A2', color: '#8BC34A', bgColor: '#F1F8E9' },
            'B1': { name: '中级 B1', color: '#FF9800', bgColor: '#FFF3E0' },
            'B2': { name: '中高级 B2', color: '#FF5722', bgColor: '#FBE9E7' },
            'C1': { name: '高级 C1', color: '#9C27B0', bgColor: '#F3E5F5' }
        };
        return info[level] || { name: '未知', color: '#9E9E9E', bgColor: '#F5F5F5' };
    }

    /**
     * 获取分类中文名
     * @private
     * @param {string} cat
     * @returns {string}
     */
    function _getCategoryName(cat) {
        var names = {
            'daily_conversation': '日常对话',
            'daily_life': '日常生活',
            'travel': '旅行话题',
            'business': '商务英语',
            'science': '科学讲座'
        };
        return names[cat] || cat;
    }

    /**
     * 将秒数转换为时间码格式 HH:MM:SS
     * @private
     * @param {number} seconds
     * @returns {string}
     */
    function _formatTimeCode(seconds) {
        if (!seconds || seconds < 0) seconds = 0;
        var h = Math.floor(seconds / 3600);
        var m = Math.floor((seconds % 3600) / 60);
        var s = Math.floor(seconds % 60);
        var result = '';
        if (h > 0) result += h + ':';
        result += (m < 10 ? '0' : '') + m + ':';
        result += (s < 10 ? '0' : '') + s;
        return result;
    }

    // ==================== 数据持久化 ====================

    /**
     * 保存数据到localStorage
     * @private
     * @param {string} key
     * @param {*} value
     */
    function _saveToStorage(key, value) {
        try {
            localStorage.setItem(_config.storagePrefix + key, JSON.stringify(value));
        } catch (e) {
            console.warn('ListeningCore: 保存失败 - ' + key);
        }
    }

    /**
     * 从localStorage读取数据
     * @private
     * @param {string} key
     * @returns {*}
     */
    function _loadFromStorage(key) {
        try {
            var data = localStorage.getItem(_config.storagePrefix + key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            return null;
        }
    }

    /**
     * 保存听力进度
     * @private
     */
    function _saveProgress() {
        if (!_currentMaterial) return;
        var progressData = {
            materialId: _currentMaterial.id,
            currentTime: _playState.currentTime,
            playbackRate: _playState.playbackRate,
            timestamp: Date.now(),
            completed: (_playState.duration > 0 &&
                _playState.currentTime >= _playState.duration * 0.9)
        };
        _saveToStorage('progress_' + _currentMaterial.id, progressData);

        // 同时记录到历史
        _recordProgress();
    }

    /**
     * 记录听力进度到历史
     * @private
     */
    function _recordProgress() {
        if (!_currentMaterial) return;

        var record = {
            id: _generateId(),
            materialId: _currentMaterial.id,
            title: _currentMaterial.title,
            difficulty: _currentMaterial.difficulty,
            currentTime: _playState.currentTime,
            duration: _playState.duration,
            playbackRate: _playState.playbackRate,
            listenedAt: new Date().toISOString()
        };

        _progressHistory.unshift(record);

        // 限制记录数量
        if (_progressHistory.length > 100) {
            _progressHistory = _progressHistory.slice(0, 100);
        }

        _saveToStorage('history', _progressHistory);
    }

    /**
     * 加载历史进度
     * @private
     */
    function _loadProgressHistory() {
        var saved = _loadFromStorage('history');
        if (saved && Array.isArray(saved)) {
            _progressHistory = saved;
        }
    }

    // ==================== 音频引擎初始化 ====================

    /**
     * 初始化Web Audio API上下文
     * @private
     * @returns {boolean} 是否初始化成功
     */
    function _initAudioContext() {
        try {
            var AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) {
                console.warn('ListeningCore: 浏览器不支持Web Audio API');
                return false;
            }

            if (!_audioContext) {
                _audioContext = new AudioContextClass();
            }

            if (_audioContext.state === 'suspended') {
                _audioContext.resume();
            }

            return true;
        } catch (e) {
            console.warn('ListeningCore: AudioContext初始化失败', e);
            return false;
        }
    }

    /**
     * 创建音频分析节点并连接到音频元素
     * @private
     */
    function _setupAnalyser() {
        if (!_audioContext || !_audioElement) return;

        // 断开之前的连接
        if (_sourceNode) {
            try { _sourceNode.disconnect(); } catch (e) {}
        }

        // 创建媒体元素源节点
        _sourceNode = _audioContext.createMediaElementSource(_audioElement);

        // 创建分析器节点
        _analyserNode = _audioContext.createAnalyser();
        _analyserNode.fftSize = 256; // 频率数据长度
        _analyserNode.smoothingTimeConstant = 0.8;

        // 连接节点：源 -> 分析器 -> 输出
        _sourceNode.connect(_analyserNode);
        _analyserNode.connect(_audioContext.destination);
    }

    /**
     * 初始化TTS引擎
     * @private
     */
    function _initTTS() {
        if ('speechSynthesis' in window) {
            _ttsState.synth = window.speechSynthesis;
        } else {
            console.warn('ListeningCore: 浏览器不支持Web Speech API');
        }
    }

    // ==================== DOM 渲染方法 ====================

    /**
     * 渲染主容器结构
     * @private
     */
    function _renderContainer() {
        if (!_container) return;

        _container.innerHTML =
            '<div class="lc-header">' +
                '<h2 class="lc-title">听力训练中心</h2>' +
                '<div class="lc-header-actions">' +
                    '<button id="lc-btn-history" class="lc-btn lc-btn-small">收听历史</button>' +
                '</div>' +
            '</div>' +

            '<div class="lc-main-layout">' +
                '<div id="lc-material-list" class="lc-material-list"></div>' +

                '<div id="lc-player-panel" class="lc-player-panel" style="display:none;">' +
                    '<div class="lc-player-header">' +
                        '<h3 id="lc-material-title" class="lc-material-title"></h3>' +
                        '<div id="lc-material-meta" class="lc-material-meta"></div>' +
                    '</div>' +

                    '<!-- 波形可视化区域 -->' +
                    '<div class="lc-visualizer-wrapper">' +
                        '<canvas id="lc-waveform-canvas" class="lc-waveform-canvas"></canvas>' +
                    '</div>' +

                    '<!-- 播放进度条 -->' +
                    '<div class="lc-progress-container">' +
                        '<span id="lc-time-current" class="lc-time-display">0:00</span>' +
                        '<div id="lc-progress-bar" class="lc-progress-bar">' +
                            '<div id="lc-progress-buffered" class="lc-progress-buffered"></div>' +
                            '<div id="lc-progress-played" class="lc-progress-played">' +
                                '<div id="lc-progress-thumb" class="lc-progress-thumb"></div>' +
                            '</div>' +
                        '</div>' +
                        '<span id="lc-time-duration" class="lc-time-display">0:00</span>' +
                    '</div>' +

                    '<!-- 播放控制按钮 -->' +
                    '<div class="lc-controls">' +
                        '<div class="lc-controls-left">' +
                            '<button id="lc-btn-restart" class="lc-btn lc-btn-control" title="重新开始">&#8634;</button>' +
                            '<button id="lc-btn-backward" class="lc-btn lc-btn-control" title="后退10秒">&#9664;&#9664;</button>' +
                            '<button id="lc-btn-play-pause" class="lc-btn lc-btn-play" title="播放/暂停">&#9654;</button>' +
                            '<button id="lc-btn-forward" class="lc-btn lc-btn-control" title="前进10秒">&#9654;&#9654;</button>' +
                        '</div>' +
                        '<div class="lc-controls-center">' +
                            '<div class="lc-speed-control">' +
                                '<label>速度:</label>' +
                                '<select id="lc-speed-select" class="lc-select lc-select-small">' +
                                    '<option value="0.5">0.5x</option>' +
                                    '<option value="0.75">0.75x</option>' +
                                    '<option value="1" selected>1x</option>' +
                                    '<option value="1.25">1.25x</option>' +
                                    '<option value="1.5">1.5x</option>' +
                                    '<option value="2">2x</option>' +
                                '</select>' +
                            '</div>' +
                        '</div>' +
                        '<div class="lc-controls-right">' +
                            '<div class="lc-volume-control">' +
                                '<span>&#128266;</span>' +
                                '<input type="range" id="lc-volume-slider" class="lc-volume-slider" min="0" max="100" value="100"/>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +

                    '<!-- 文本区域 -->' +
                    '<div class="lc-transcript-section">' +
                        '<div class="lc-transcript-header">' +
                            '<span>听力原文</span>' +
                            '<label class="lc-toggle-transcript">' +
                                '<input type="checkbox" id="lc-show-transcript" checked/>' +
                                '显示原文' +
                            '</label>' +
                        '</div>' +
                        '<div id="lc-transcript-content" class="lc-transcript-content"></div>' +
                    '</div>' +

                    '<div class="lc-player-footer">' +
                        '<button id="lc-btn-back-list" class="lc-btn lc-btn-secondary">返回列表</button>' +
                    '</div>' +
                '</div>' +
            '</div>';

        // 创建隐藏的音频元素
        _createAudioElement();

        // 绑定事件
        _bindAllEvents();

        // 渲染材料列表
        _renderMaterialList();
    }

    /**
     * 创建隐藏的音频元素
     * @private
     */
    function _createAudioElement() {
        if (_audioElement) {
            _audioElement.pause();
            _audioElement.src = '';
        }

        _audioElement = document.createElement('audio');
        _audioElement.preload = 'auto';
        _audioElement.style.display = 'none';

        // 绑定音频事件
        _audioElement.addEventListener('timeupdate', _handleTimeUpdate);
        _audioElement.addEventListener('loadedmetadata', _handleMetadataLoaded);
        _audioElement.addEventListener('ended', _handlePlaybackEnded);
        _audioElement.addEventListener('progress', _handleProgressEvent);
        _audioElement.addEventListener('error', _handleAudioError);
        _audioElement.addEventListener('canplay', _handleCanPlay);

        document.body.appendChild(_audioElement);
    }

    /**
     * 渲染听力材料列表
     * @private
     */
    function _renderMaterialList() {
        var listEl = _getElement('lc-material-list');
        if (!listEl) return;

        if (_audioLibrary.length === 0) {
            listEl.innerHTML =
                '<div class="lc-empty-state"><p>暂无听力材料</p></div>';
            return;
        }

        var html = '<div class="lc-material-grid">';
        for (var i = 0; i < _audioLibrary.length; i++) {
            var mat = _audioLibrary[i];
            var diffInfo = _getDifficultyInfo(mat.difficulty);

            html +=
                '<div class="lc-material-card" data-id="' + mat.id + '">' +
                    '<div class="lc-card-icon">&#127909;</div>' +
                    '<div class="lc-card-difficulty" style="background:' + diffInfo.bgColor + ';color:' + diffInfo.color + ';">' +
                        diffInfo.name +
                    '</div>' +
                    '<h4 class="lc-card-title">' + mat.title + '</h4>' +
                    '<p class="lc-card-summary">' + mat.summary + '</p>' +
                    '<div class="lc-card-footer">' +
                        '<span class="lc-duration">&#9202; ~' + mat.duration + 's</span>' +
                        '<span class="lc-category">' + _getCategoryName(mat.category) + '</span>' +
                    '</div>' +
                '</div>';
        }
        html += '</div>';

        listEl.innerHTML = html;

        // 绑定卡片点击事件
        var cards = listEl.querySelectorAll('.lc-material-card');
        for (var j = 0; j < cards.length; j++) {
            cards[j].addEventListener('click', _handleMaterialSelect);
        }
    }

    /**
     * 渲染播放器面板
     * @private
     * @param {Object} material - 材料数据
     */
    function _renderPlayer(material) {
        var titleEl = _getElement('lc-material-title');
        var metaEl = _getElement('lc-material-meta');
        var transcriptEl = _getElement('lc-transcript-content');

        if (titleEl) titleEl.textContent = material.title;

        if (metaEl) {
            var diffInfo = _getDifficultyInfo(material.difficulty);
            metaEl.innerHTML =
                '<span class="lc-diff-tag" style="background:' + diffInfo.bgColor + ';color:' + diffInfo.color + ';">' +
                    diffInfo.name +
                '</span>' +
                '<span>' + _getCategoryName(material.category) + '</span>' +
                '<span>~' + material.duration + ' 秒</span>';
        }

        if (transcriptEl && material.transcript) {
            // 将文本按句子分割，方便高亮当前句子
            var sentences = material.transcript.split(/(?<=[.!?])\s+/);
            var html = '';
            for (var i = 0; i < sentences.length; i++) {
                html += '<span class="lc-sentence" data-sent-index="' + i + '">' +
                    sentences[i] + ' </span>';
            }
            transcriptEl.innerHTML = html;
        }

        // 初始化Canvas尺寸
        _resizeCanvas();

        // 切换视图
        var listPanel = _getElement('lc-material-list');
        var playerPanel = _getElement('lc-player-panel');
        if (listPanel) listPanel.style.display = 'none';
        if (playerPanel) playerPanel.style.display = 'block';
    }

    // ==================== 波形可视化 ====================

    /**
     * 调整Canvas尺寸以适应容器
     * @private
     */
    function _resizeCanvas() {
        var canvas = _getElement('lc-waveform-canvas');
        if (!canvas) return;

        var wrapper = canvas.parentElement;
        if (!wrapper) return;

        canvas.width = wrapper.clientWidth;
        canvas.height = wrapper.clientHeight || 120;

        _canvasCtx = canvas.getContext('2d');
        _drawIdleWaveform();
    }

    /**
     * 绘制静态待机波形
     * @private
     */
    function _drawIdleWaveform() {
        if (!_canvasCtx) return;
        var canvas = _canvasCtx.canvas;
        if (!canvas) return;

        var width = canvas.width;
        var height = canvas.height;

        // 清空画布
        _canvasCtx.fillStyle = _config.waveformBgColor;
        _canvasCtx.fillRect(0, 0, width, height);

        // 绘制中心线
        _canvasCtx.strokeStyle = '#ccc';
        _canvasCtx.lineWidth = 1;
        _canvasCtx.beginPath();
        _canvasCtx.moveTo(0, height / 2);
        _canvasCtx.lineTo(width, height / 2);
        _canvasCtx.stroke();

        // 绘制静态波形线
        _canvasCtx.strokeStyle = _config.waveformColor;
        _canvasCtx.lineWidth = 2;
        _canvasCtx.globalAlpha = 0.3;
        _canvasCtx.beginPath();

        for (var x = 0; x < width; x++) {
            var y = height / 2 + Math.sin(x * 0.02) * (height * 0.15);
            if (x === 0) {
                _canvasCtx.moveTo(x, y);
            } else {
                _canvasCtx.lineTo(x, y);
            }
        }
        _canvasCtx.stroke();
        _canvasCtx.globalAlpha = 1;
    }

    /**
     * 绘制实时音频波形
     * @private
     */
    function _drawActiveWaveform() {
        if (!_canvasCtx || !_analyserNode) return;

        var canvas = _canvasCtx.canvas;
        if (!canvas) return;

        var width = canvas.width;
        var height = canvas.height;

        // 获取频率数据
        var bufferLength = _analyserNode.frequencyBinCount;
        var dataArray = new Uint8Array(bufferLength);
        _analyserNode.getByteFrequencyData(dataArray);

        // 清空画布
        _canvasCtx.fillStyle = _config.waveformBgColor;
        _canvasCtx.fillRect(0, 0, width, height);

        // 绘制频谱柱状图
        var barWidth = width / _config.visualizerBars;
        var x = 0;

        for (var i = 0; i < _config.visualizerBars; i++) {
            // 映射频率数据到柱子索引
            var dataIndex = Math.floor(i * bufferLength / _config.visualizerBars);
            var barHeight = (dataArray[dataIndex] / 255) * (height * 0.85);

            // 创建渐变色
            var gradient = _canvasCtx.createLinearGradient(0, height - barHeight, 0, height);
            gradient.addColorStop(0, _config.waveformColor);
            gradient.addColorStop(1, _config.waveformColor + '40');

            _canvasCtx.fillStyle = gradient;
            _canvasCtx.fillRect(
                x,
                height - barHeight,
                barWidth * 0.8,
                barHeight
            );

            x += barWidth;
        }

        // 绘制播放进度指示线
        if (_playState.duration > 0) {
            var progressX = (_playState.currentTime / _playState.duration) * width;
            _canvasCtx.strokeStyle = _config.progressColor;
            _canvasCtx.lineWidth = 2;
            _canvasCtx.beginPath();
            _canvasCtx.moveTo(progressX, 0);
            _canvasCtx.lineTo(progressX, height);
            _canvasCtx.stroke();
        }
    }

    /**
     * 启动可视化动画循环
     * @private
     */
    function _startVisualization() {
        _stopVisualization();

        function drawFrame() {
            if (_playState.isPlaying) {
                _drawActiveWaveform();
            }
            _animationId = requestAnimationFrame(drawFrame);
        }
        drawFrame();
    }

    /**
     * 停止可视化动画
     * @private
     */
    function _stopVisualization() {
        if (_animationId) {
            cancelAnimationFrame(_animationId);
            _animationId = null;
        }
    }

    // ==================== 播放控制方法 ====================

    /**
     * 加载并播放指定材料
     * 使用TTS合成音频（因为没有实际音频文件）
     * @public
     * @param {string} materialId - 材料ID
     * @returns {boolean}
     */
    function loadMaterial(materialId) {
        var material = null;
        for (var i = 0; i < _audioLibrary.length; i++) {
            if (_audioLibrary[i].id === materialId) {
                material = _audioLibrary[i];
                break;
            }
        }

        if (!material) {
            console.error('ListeningCore: 未找到材料 - ' + materialId);
            return false;
        }

        _currentMaterial = material;

        // 重置播放状态
        _playState.isPlaying = false;
        _playState.currentTime = 0;
        _playState.duration = material.duration || 0;
        _playState.playbackRate = _config.defaultPlaybackRate;

        // 渲染播放器界面
        _renderPlayer(material);

        // 更新UI显示
        _updateTimeDisplay();
        _updateProgressBar();
        _updatePlayButton();

        // 尝试恢复之前的进度
        var savedProgress = _loadFromStorage('progress_' + materialId);
        if (savedProgress && savedProgress.currentTime) {
            _playState.currentTime = savedProgress.currentTime;
            _playState.playbackRate = savedProgress.playbackRate || 1.0;
            _updateTimeDisplay();
            _updateProgressBar();
        }

        // 初始化音频上下文（需要用户交互触发）
        _initAudioContext();

        // 启动自动保存
        _startAutoSave();

        console.log('ListeningCore: 已加载材料 - ' + material.title);
        return true;
    }

    /**
     * 开始播放（TTS模式）
     * @public
     */
    function play() {
        if (!_currentMaterial) return;

        // 如果有真实音频文件则用Audio元素播放
        if (_currentMaterial.audioUrl && _audioElement) {
            _playWithAudio();
            return;
        }

        // 否则使用TTS播放
        _playWithTTS();
    }

    /**
     * 使用Audio元素播放
     * @private
     */
    function _playWithAudio() {
        if (!_audioElement) return;

        if (_audioContext && _audioContext.state === 'suspended') {
            _audioContext.resume();
        }

        _audioElement.playbackRate = _playState.playbackRate;
        _audioElement.play();
        _playState.isPlaying = true;
        _updatePlayButton();
        _startVisualization();
    }

    /**
     * 使用TTS合成语音播放
     * @private
     */
    function _playWithTTS() {
        if (!_ttsState.synth || !_currentMaterial) return;

        // 停止当前朗读
        stop();

        var text = _currentMaterial.transcript;
        _ttsState.currentText = text;

        _ttsState.utterance = new SpeechSynthesisUtterance(text);
        _ttsState.utterance.lang = _config.ttsDefaultLang;
        _ttsState.utterance.rate = _playState.playbackRate;
        _ttsState.utterance.pitch = 1.0;
        _ttsState.utterance.volume = _playState.volume;

        // 设置回调
        var startTime = Date.now();
        _ttsState.utterance.onstart = function() {
            _playState.isPlaying = true;
            _playState.startTime = Date.now();
            _updatePlayButton();
            _startVisualization();
            _simulateProgress(startTime);
        };

        _ttsState.utterance.onboundary = function(event) {
            // 更新当前位置（基于字符偏移估算）
            if (text && text.length > 0) {
                var estimatedCurrent = (event.charIndex / text.length) * _playState.duration;
                _playState.currentTime = estimatedCurrent;
                _updateTimeDisplay();
                _updateProgressBar();
                _highlightCurrentSentence(event.charIndex);
            }
        };

        _ttsState.utterance.onend = function() {
            _playState.isPlaying = false;
            _playState.currentTime = _playState.duration;
            _updatePlayButton();
            _updateTimeDisplay();
            _updateProgressBar();
            _stopVisualization();
            _drawIdleWaveform();
            _saveProgress();
            clearInterval(_visualizerTimer);
        };

        _ttsState.utterance.onerror = function(e) {
            console.warn('ListeningCore: TTS错误', e);
            _playState.isPlaying = false;
            _updatePlayButton();
        };

        _ttsState.synth.speak(_ttsState.utterance);
    }

    /**
     * 模拟播放进度更新（TTS模式下没有真实的timeupdate事件）
     * @private
     * @param {number} startTime - 开始时间戳
     */
    function _simulateProgress(startTime) {
        clearInterval(_visualizerTimer);
        _visualizerTimer = setInterval(function() {
            if (!_playState.isPlaying) return;

            var elapsed = (Date.now() - startTime) / 1000 / _playState.playbackRate;
            _playState.currentTime = Math.min(elapsed, _playState.duration);
            _updateTimeDisplay();
            _updateProgressBar();
        }, 200);
    }

    /**
     * 高亮当前正在朗读的句子
     * @private
     * @param {number} charIndex - 字符偏移量
     */
    function _highlightCurrentSentence(charIndex) {
        var contentEl = _getElement('lc-transcript-content');
        if (!contentEl) return;

        var sentences = contentEl.querySelectorAll('.lc-sentence');
        var totalChars = _currentMaterial ? _currentMaterial.transcript.length : 1;

        // 计算当前应该在哪个句子
        var ratio = charIndex / totalChars;
        var targetIndex = Math.floor(ratio * sentences.length);

        for (var i = 0; i < sentences.length; i++) {
            if (i === targetIndex) {
                sentences[i].classList.add('lc-sentence-active');
            } else {
                sentences[i].classList.remove('lc-sentence-active');
            }
        }

        // 自动滚动到当前句子
        if (sentences[targetIndex]) {
            sentences[targetIndex].scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }
    }

    /**
     * 暂停播放
     * @public
     */
    function pause() {
        // 暂停TTS
        if (_ttsState.synth && _ttsState.isSpeaking) {
            _ttsState.synth.pause();
            _ttsState.isSpeaking = false;
        }

        // 暂停Audio
        if (_audioElement && !_audioElement.paused) {
            _audioElement.pause();
        }

        _playState.isPlaying = false;
        _updatePlayButton();
        _stopVisualization();
        _drawIdleWaveform();
        clearInterval(_visualizerTimer);
    }

    /**
     * 停止播放
     * @public
     */
    function stop() {
        // 停止TTS
        if (_ttsState.synth) {
            _ttsState.synth.cancel();
            _ttsState.isSpeaking = false;
        }

        // 停止Audio
        if (_audioElement) {
            _audioElement.pause();
            _audioElement.currentTime = 0;
        }

        _playState.isPlaying = false;
        _playState.currentTime = 0;
        _updatePlayButton();
        _updateTimeDisplay();
        _updateProgressBar();
        _stopVisualization();
        _drawIdleWaveform();
        clearInterval(_visualizerTimer);
    }

    /**
     * 重新开始播放
     * @public
     */
    function restart() {
        seekTo(0);
        play();
    }

    /**
     * 快进/快退指定秒数
     * @public
     * @param {number} seconds - 要跳转的秒数（正数前进，负数后退）
     */
    function seekBy(seconds) {
        var newPos = _playState.currentTime + seconds;
        newPos = Math.max(0, Math.min(newPos, _playState.duration));
        seekTo(newPos);
    }

    /**
     * 跳转到指定位置
     * @public
     * @param {number} timeSeconds - 目标位置(秒)
     */
    function seekTo(timeSeconds) {
        timeSeconds = Math.max(0, Math.min(timeSeconds, _playState.duration));

        if (_audioElement && _audioElement.src) {
            _audioElement.currentTime = timeSeconds;
        }

        _playState.currentTime = timeSeconds;
        _updateTimeDisplay();
        _updateProgressBar();
    }

    /**
     * 设置播放速度
     * @public
     * @param {number} rate - 播放速率 (0.5 - 2.0)
     */
    function setPlaybackRate(rate) {
        rate = Math.max(0.5, Math.min(2.0, rate));
        _playState.playbackRate = rate;

        if (_audioElement) {
            _audioElement.playbackRate = rate;
        }

        // 更新下拉选择框
        var select = _getElement('lc-speed-select');
        if (select) select.value = String(rate);
    }

    /**
     * 设置音量
     * @public
     * @param {number} volume - 音量值 (0.0 - 1.0)
     */
    function setVolume(volume) {
        volume = Math.max(0, Math.min(1, volume));
        _playState.volume = volume;

        if (_audioElement) {
            _audioElement.volume = volume;
        }

        var slider = _getElement('lc-volume-slider');
        if (slider) slider.value = String(Math.round(volume * 100));
    }

    // ==================== UI更新方法 ====================

    /**
     * 更新时间显示
     * @private
     */
    function _updateTimeDisplay() {
        var currentEl = _getElement('lc-time-current');
        var durationEl = _getElement('lc-time-duration');

        if (currentEl) currentEl.textContent = _formatTime(_playState.currentTime);
        if (durationEl) durationEl.textContent = _formatTime(_playState.duration);
    }

    /**
     * 更新进度条
     * @private
     */
    function _updateProgressBar() {
        var playedEl = _getElement('lc-progress-played');
        var bufferedEl = _getElement('lc-progress-buffered');

        if (_playState.duration > 0) {
            var percent = (_playState.currentTime / _playState.duration) * 100;
            if (playedEl) playedEl.style.width = percent + '%';
        }

        if (bufferedEl && _playState.buffered > 0) {
            bufferedEl.style.width = (_playState.buffered * 100) + '%';
        }
    }

    /**
     * 更新播放/暂停按钮状态
     * @private
     */
    function _updatePlayButton() {
        var btn = _getElement('lc-btn-play-pause');
        if (!btn) return;

        btn.innerHTML = _playState.isPlaying ? '&#10074;&#10074;' : '&#9654;';
        btn.title = _playState.isPlaying ? '暂停' : '播放';
    }

    /**
     * 启动自动保存定时器
     * @private
     */
    function _startAutoSave() {
        if (_autoSaveTimer) clearInterval(_autoSaveTimer);
        _autoSaveTimer = setInterval(function() {
            if (_playState.isPlaying) {
                _saveProgress();
            }
        }, _config.autoSaveInterval);
    }

    // ==================== 事件处理 ====================

    /**
     * 绑定所有事件处理器
     * @private
     */
    function _bindAllEvents() {
        // 播放控制按钮
        var playBtn = _getElement('lc-btn-play-pause');
        var restartBtn = _getElement('lc-btn-restart');
        var backBtn = _getElement('lc-btn-backward');
        var fwdBtn = _getElement('lc-btn-forward');
        var backListBtn = _getElement('lc-btn-back-list');
        var historyBtn = _getElement('lc-btn-history');

        if (playBtn) playBtn.addEventListener('click', _handlePlayPause);
        if (restartBtn) restartBtn.addEventListener('click', restart);
        if (backBtn) backBtn.addEventListener('click', function() { seekBy(-10); });
        if (fwdBtn) fwdBtn.addEventListener('click', function() { seekBy(10); });
        if (backListBtn) backListBtn.addEventListener('click', _handleBackToList);
        if (historyBtn) historyBtn.addEventListener('click', _handleShowHistory);

        // 速度选择
        var speedSelect = _getElement('lc-speed-select');
        if (speedSelect) speedSelect.addEventListener('change', function(e) {
            setPlaybackRate(parseFloat(e.target.value));
        });

        // 音量滑块
        var volSlider = _getElement('lc-volume-slider');
        if (volSlider) volSlider.addEventListener('input', function(e) {
            setVolume(parseInt(e.target.value, 10) / 100);
        });

        // 进度条拖拽
        var progressBar = _getElement('lc-progress-bar');
        if (progressBar) {
            progressBar.addEventListener('click', _handleProgressClick);
        }

        // 窗口大小变化时调整Canvas
        window.addEventListener('resize', function() {
            if (_currentMaterial) _resizeCanvas();
        });

        // 原文显示切换
        var showTranscript = _getElement('lc-show-transcript');
        var transcriptContent = _getElement('lc-transcript-content');
        if (showTranscript && transcriptContent) {
            showTranscript.addEventListener('change', function(e) {
                transcriptContent.style.display = e.target.checked ? 'block' : 'none';
            });
        }
    }

    /**
     * 处理播放/暂停切换
     * @private
     */
    function _handlePlayPause() {
        if (_playState.isPlaying) {
            pause();
        } else {
            play();
        }
    }

    /**
     * 处理材料卡片点击
     * @private
     * @param {Event} e
     */
    function _handleMaterialSelect(e) {
        var card = e.currentTarget;
        var materialId = card.getAttribute('data-id');
        loadMaterial(materialId);
    }

    /**
     * 处理返回列表
     * @private
     */
    function _handleBackToList() {
        stop();
        clearInterval(_autoSaveTimer);
        _saveProgress();
        _currentMaterial = null;

        var listPanel = _getElement('lc-material-list');
        var playerPanel = _getElement('lc-player-panel');
        if (listPanel) listPanel.style.display = 'block';
        if (playerPanel) playerPanel.style.display = 'none';

        _renderMaterialList();
    }

    /**
     * 处理显示历史
     * @private
     */
    function _handleShowHistory() {
        _renderHistoryPanel();
    }

    /**
     * 处理进度条点击跳转
     * @private
     * @param {Event} e
     */
    function _handleProgressClick(e) {
        var bar = e.currentTarget;
        var rect = bar.getBoundingClientRect();
        var clickX = e.clientX - rect.left;
        var percent = clickX / rect.width;

        if (_playState.duration > 0) {
            seekTo(percent * _playState.duration);
        }
    }

    /**
     * 渲染历史面板
     * @private
     */
    function _renderHistoryPanel() {
        var listEl = _getElement('lc-material-list');
        if (!listEl) return;

        if (_progressHistory.length === 0) {
            listEl.innerHTML =
                '<div class="lc-empty-state"><p>暂无收听历史</p><p>完成听力后将自动记录</p></div>';
            return;
        }

        var html = '<div class="lc-history-list"><h3>收听历史 (' + _progressHistory.length + ')</h3><table>' +
            '<thead><tr><th>标题</th><th>难度</th><th>进度</th><th>速度</th><th>日期</th></tr></thead><tbody>';

        var displayCount = Math.min(30, _progressHistory.length);
        for (var i = 0; i < displayCount; i++) {
            var r = _progressHistory[i];
            var date = new Date(r.listenedAt);
            var dateStr = date.getMonth() + 1 + '/' + date.getDate();
            var progress = r.duration > 0 ?
                Math.round((r.currentTime / r.duration) * 100) : 0;

            html += '<tr data-id="' + r.materialId + '">' +
                '<td>' + (r.title || '-').substring(0, 20) + '</td>' +
                '<td>' + r.difficulty + '</td>' +
                '<td>' + progress + '%</td>' +
                '<td>' + r.playbackRate + 'x</td>' +
                '<td>' + dateStr + '</td>' +
                '</tr>';
        }

        html += '</tbody></table></div>';
        listEl.innerHTML = html;

        // 点击历史记录行可以继续收听
        var rows = listEl.querySelectorAll('tr[data-id]');
        for (var j = 0; j < rows.length; j++) {
            rows[j].addEventListener('click', function(e) {
                var id = e.currentTarget.getAttribute('data-id');
                loadMaterial(id);
            });
        }
    }

    // ==================== 音频事件处理 ====================

    /**
     * 处理音频时间更新
     * @private
     */
    function _handleTimeUpdate() {
        if (_audioElement) {
            _playState.currentTime = _audioElement.currentTime;
            _updateTimeDisplay();
            _updateProgressBar();
        }
    }

    /**
     * 处理元数据加载完成
     * @private
     */
    function _handleMetadataLoaded() {
        if (_audioElement) {
            _playState.duration = _audioElement.duration;
            _updateTimeDisplay();
        }
    }

    /**
     * 处理播放结束
     * @private
     */
    function _handlePlaybackEnded() {
        _playState.isPlaying = false;
        _updatePlayButton();
        _stopVisualization();
        _drawIdleWaveform();
        _saveProgress();
    }

    /**
     * 处理缓冲进度
     * @private
     */
    function _handleProgressEvent() {
        if (_audioElement && _audioElement.buffered.length > 0) {
            var buffered = _audioElement.buffered.end(_audioElement.buffered.length - 1);
            _playState.buffered = buffered / _audioElement.duration;
            _updateProgressBar();
        }
    }

    /**
     * 处理音频错误
     * @private
     */
    function _handleAudioError(e) {
        console.warn('ListeningCore: 音频错误', e);
    }

    /**
     * 处理音频可以播放
     * @private
     */
    function _handleCanPlay() {
        // 连接分析器节点（需要在用户交互后才能创建AudioContext）
        if (_audioContext && _audioElement && !_sourceNode) {
            _setupAnalyser();
        }
    }

    // ==================== 公开API方法 ====================

    /**
     * 初始化模块
     * @public
     * @param {Object} [options]
     * @returns {boolean}
     */
    function init(options) {
        if (options && typeof options === 'object') {
            for (var key in options) {
                if (options.hasOwnProperty(key)) {
                    _config[key] = options[key];
                }
            }
        }

        _container = _getElement(_config.containerId);
        if (!_container) {
            console.error('ListeningCore: 找不到容器 #' + _config.containerId);
            return false;
        }

        _initAudioLibrary();
        _initTTS();
        _loadProgressHistory();

        _renderContainer();

        console.log('ListeningCore: 模块初始化完成');
        return true;
    }

    /**
     * 获取所有听力材料
     * @public
     * @returns {Array}
     */
    function getAllMaterials() {
        return _audioLibrary.slice();
    }

    /**
     * 获取当前播放状态
     * @public
     * @returns {Object}
     */
    function getPlayState() {
        return {
            isPlaying: _playState.isPlaying,
            currentTime: _playState.currentTime,
            duration: _playState.duration,
            playbackRate: _playState.playbackRate,
            volume: _playState.volume,
            materialTitle: _currentMaterial ? _currentMaterial.title : null
        };
    }

    /**
     * 获取听力历史记录
     * @public
     * @returns {Array}
     */
    function getHistory() {
        return _progressHistory.slice();
    }

    /**
     * 清空历史记录
     * @public
     */
    function clearHistory() {
        _progressHistory = [];
        _saveToStorage('history', []);
    }

    /**
     * 添加自定义听力材料
     * @public
     * @param {Object} materialData
     * @returns {Object|null}
     */
    function addMaterial(materialData) {
        if (!materialData || !materialData.title || !materialData.transcript) {
            console.error('ListeningCore: 材料数据不完整');
            return null;
        }

        var material = {
            id: 'audio_custom_' + _generateId(),
            title: materialData.title,
            difficulty: materialData.difficulty || 'B1',
            category: materialData.category || 'general',
            duration: materialData.duration || 60,
            transcript: materialData.transcript,
            summary: materialData.summary || materialData.transcript.substring(0, 80) + '...',
            tags: materialData.tags || [],
            audioUrl: materialData.audioUrl || '',
            createdAt: new Date().toISOString().split('T')[0]
        };

        _audioLibrary.push(material);
        return material;
    }

    /**
     * 销毁模块
     * @public
     */
    function destroy() {
        stop();
        clearInterval(_autoSaveTimer);
        clearInterval(_visualizerTimer);
        _stopVisualization();

        if (_audioElement) {
            _audioElement.pause();
            _audioElement.src = '';
            if (_audioElement.parentNode) {
                _audioElement.parentNode.removeChild(_audioElement);
            }
            _audioElement = null;
        }

        if (_audioContext) {
            _audioContext.close();
            _audioContext = null;
        }

        if (_container) _container.innerHTML = '';

        _currentMaterial = null;
        console.log('ListeningCore: 模块已销毁');
    }

    // ==================== 返回公开API ====================

    return {
        init: init,
        loadMaterial: loadMaterial,
        play: play,
        pause: pause,
        stop: stop,
        restart: restart,
        seekBy: seekBy,
        seekTo: seekTo,
        setPlaybackRate: setPlaybackRate,
        setVolume: setVolume,
        getAllMaterials: getAllMaterials,
        getPlayState: getPlayState,
        getHistory: getHistory,
        clearHistory: clearHistory,
        addMaterial: addMaterial,
        destroy: destroy
    };

})();
