/**
 * ============================================================================
 * ListeningDictation - 听写练习模块
 * ============================================================================
 *
 * 功能概述：
 * - 句子级听写（逐句播放）
 * - 逐词对比（用户输入 vs 原文）
 * - 错误标记（多字/少字/错字）
 * - 提示系统（显示首字母、字数）
 * - 分段听写（整段播放后写）
 * - 精听模式（可设置重复次数）
 * - 听写评分（准确率百分比）
 * - 内置至少10组听写练习数据
 *
 * 依赖：无（纯原生JS，ES5兼容，使用Web Speech API进行TTS播放）
 * 作者：English Learning Platform
 * 版本：1.0.0
 * ============================================================================
 */

var ListeningDictation = (function() {
    'use strict';

    // ==================== 内部状态 ====================

    /** @type {Object} 模块配置 */
    var _config = {
        containerId: 'listening-dictation-container',   // 主容器ID
        storagePrefix: 'listening_dictation_',          // localStorage前缀
        defaultRepeatCount: 3,                          // 默认重复次数
        maxRepeatCount: 10,                             // 最大重复次数
        ttsLang: 'en-US',                               // TTS语言
        ttsRate: 0.85,                                  // TTS语速(稍慢便于听写)
        pauseBetweenSentences: 1500,                    // 句间暂停(ms)
        scoringWeights: {                               // 评分权重
            correct: 1,         // 正确得分
            extra: -0.5,        // 多字扣分
            missing: -0.5,      // 少字扣分
            wrong: -1           // 错字扣分
        }
    };

    /** @type {Array} 听写练习数据库 */
    var _exercises = [];

    /** @type {Object} 当前练习 */
    var _currentExercise = null;

    /** @type {number} 当前句子索引 */
    var _currentSentenceIndex = 0;

    /** @type {Array} 当前练习的句子数组 */
    var _sentences = [];

    /** @type {Object} 用户输入状态 */
    var _inputState = {
        answers: [],             // 每个句子的用户输入
        results: [],             // 每个句子的对比结果
        hintsUsed: [],           // 每个句子使用的提示次数
        repeatCounts: [],        // 每个句子的播放次数
        mode: 'sentence'         // 当前模式: 'sentence'(逐句) | 'paragraph'(分段)
    };

    /** @type {Object} TTS状态 */
    var _ttsState = {
        synth: null,
        utterance: null,
        isSpeaking: false,
        currentSentence: -1,
        repeatCount: 0,
        repeatTarget: 3
    };

    /** @type {Object} 练习结果 */
    var _exerciseResult = {
        totalSentences: 0,
        totalWords: 0,
        correctWords: 0,
        wrongWords: 0,
        missingWords: 0,
        extraWords: 0,
        accuracy: 0,
        startTime: 0,
        endTime: 0
    };

    /** @type {HTMLElement} 主容器引用 */
    var _container = null;

    /** @type {boolean} 是否正在练习中 */
    var _isPracticing = false;

    // ==================== 内置听写练习数据 (10组) ====================

    /**
     * 初始化内置听写练习库
     * 包含10组不同难度和主题的听写材料，覆盖A1-C1各级别
     * @private
     */
    function _initExercises() {
        _exercises = [
            // ====== 第1组：A1级别 - 日常问候 ======
            {
                id: 'dict_001',
                title: 'Daily Greetings',
                difficulty: 'A1',
                category: 'daily',
                sentences: [
                    'Good morning. How are you today?',
                    'I am fine, thank you. And you?',
                    'I am very well. Nice to see you.',
                    'Nice to see you too. Have a good day!',
                    'Thank you. You too!'
                ],
                description: '日常问候对话练习',
                createdAt: '2025-01-05'
            },

            // ====== 第2组：A1级别 - 自我介绍 ======
            {
                id: 'dict_002',
                title: 'Self Introduction',
                difficulty: 'A1',
                category: 'personal',
                sentences: [
                    'Hello, my name is Mike.',
                    'I am twelve years old.',
                    'I live in London with my family.',
                    'I have one brother and one sister.',
                    'My favorite subject is English.'
                ],
                description: '自我介绍基础练习',
                createdAt: '2025-01-08'
            },

            // ====== 第3组：A2级别 - 购物场景 ======
            {
                id: 'dict_003',
                title: 'Shopping at the Store',
                difficulty: 'A2',
                category: 'daily_life',
                sentences: [
                    'Excuse me, how much is this shirt?',
                    'It is twenty dollars.',
                    'Can I try it on?',
                    'The fitting room is over there.',
                    'It fits perfectly. I will take it.'
                ],
                description: '商店购物对话练习',
                createdAt: '2025-02-01'
            },

            // ====== 第4组：A2级别 - 问路指路 ======
            {
                id: 'dict_004',
                title: 'Asking for Directions',
                difficulty: 'A2',
                category: 'travel',
                sentences: [
                    'Excuse me, where is the nearest bank?',
                    'Go straight and turn left at the traffic lights.',
                    'Is it far from here?',
                    'No, it is about a five-minute walk.',
                    'Thank you very much for your help.'
                ],
                description: '问路和指路场景练习',
                createdAt: '2025-02-10'
            },

            // ====== 第5组：B1级别 - 学校生活 ======
            {
                id: 'dict_005',
                title: 'School Life',
                difficulty: 'B1',
                category: 'education',
                sentences: [
                    'The school year begins in September and ends in June.',
                    'Students usually have eight classes every day.',
                    'The most popular subjects are mathematics and physical education.',
                    'After school, many students join clubs or sports teams.',
                    'Examinations are held twice a year, in January and June.'
                ],
                description: '学校生活相关内容听写',
                createdAt: '2025-03-01'
            },

            // ====== 第6组：B1级别 - 健康建议 ======
            {
                id: 'dict_006',
                title: 'Health Tips',
                difficulty: 'B1',
                category: 'health',
                sentences: [
                    'Drinking enough water is essential for good health.',
                    'Experts recommend at least eight glasses of water per day.',
                    'Regular exercise helps strengthen your heart and muscles.',
                    'You should aim for thirty minutes of moderate activity daily.',
                    'Getting enough sleep is equally important for your body.'
                ],
                description: '健康生活建议听写练习',
                createdAt: '2025-03-15'
            },

            // ====== 第7组：B2级别 - 科技发展 ======
            {
                id: 'dict_007',
                title: 'Technology and Society',
                difficulty: 'B2',
                category: 'technology',
                sentences: [
                    'Smartphones have fundamentally changed how we communicate with each other.',
                    'Social media platforms enable instant sharing of information across the globe.',
                    'However, excessive screen time has been linked to various health concerns.',
                    'Researchers are studying the long-term effects of digital technology on young minds.',
                    'Finding a healthy balance between online and offline activities remains crucial.'
                ],
                description: '科技与社会关系的讨论性文章听写',
                createdAt: '2025-04-01'
            },

            // ====== 第8组：B2级别 - 环境保护 ======
            {
                id: 'dict_008',
                title: 'Environmental Protection',
                difficulty: 'B2',
                category: 'environment',
                sentences: [
                    'Climate change represents one of the greatest challenges facing humanity today.',
                    'Rising global temperatures are causing glaciers to melt at alarming rates.',
                    'Reducing carbon emissions requires coordinated international cooperation.',
                    'Individual actions such as recycling and conserving energy can make a meaningful difference.',
                    'Sustainable development must balance economic growth with environmental preservation.'
                ],
                description: '环境保护主题的学术性文本听写',
                createdAt: '2025-04-20'
            },

            // ====== 第9组：C1级别 - 经济学概念 ======
            {
                id: 'dict_009',
                title: 'Basic Economic Principles',
                difficulty: 'C1',
                category: 'economics',
                sentences: [
                    'Supply and demand constitute the fundamental mechanism of market economies.',
                    'When demand exceeds supply, prices tend to rise until equilibrium is restored.',
                    'Inflation refers to the sustained increase in the general price level of goods and services.',
                    'Central banks use monetary policy tools to manage inflation and promote economic stability.',
                    'Understanding these principles is essential for making informed financial decisions.'
                ],
                description: '经济学基本原理的专业性文本听写',
                createdAt: '2025-05-10'
            },

            // ====== 第10组：C1级别 - 文化多样性 ======
            {
                id: 'dict_010',
                title: 'Cultural Diversity',
                difficulty: 'C1',
                category: 'culture',
                sentences: [
                    'Cultural diversity enriches societies by bringing together different perspectives and traditions.',
                    'Globalization has accelerated cultural exchange while also raising questions about identity preservation.',
                    'Effective cross-cultural communication requires both linguistic competence and cultural awareness.',
                    'Multicultural education helps students develop empathy and appreciation for diverse worldviews.',
                    'Embracing diversity does not mean abandoning one\'s own heritage but rather expanding one\'s understanding of humanity.'
                ],
                description: '文化多样性的深度思考性文本听写',
                createdAt: '2025-06-01'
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
        return 'ld_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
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
            'daily': '日常会话',
            'personal': '个人信息',
            'daily_life': '日常生活',
            'travel': '旅行交通',
            'education': '教育学习',
            'health': '健康生活',
            'technology': '科技话题',
            'environment': '环境科学',
            'economics': '经济商业',
            'culture': '文化社会'
        };
        return names[cat] || cat;
    }

    /**
     * 将文本分割为单词数组并标准化
     * @private
     * @param {string} text - 输入文本
     * @returns {Array<string>} 标准化后的单词数组
     */
    function _tokenize(text) {
        if (!text) return [];
        return text.toLowerCase()
            .replace(/[^\w\s\'-]/g, '')  // 移除标点（保留连字符和撇号）
            .split(/\s+/)
            .filter(function(w) { return w.length > 0; });
    }

    /**
     * HTML转义处理
     * @private
     * @param {string} text
     * @returns {string}
     */
    function _escapeHtml(text) {
        if (!text) return '';
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(text));
        return div.innerHTML;
    }

    // ==================== 核心对比算法 ====================

    /**
     * 逐词对比用户输入与原文
     * 使用改进的最长公共子序列(LCS)算法进行词级对齐
     * @private
     * @param {string} userInput - 用户输入的文本
     * @param {string} originalText - 原文
     * @returns {Object} 对比结果对象
     */
    function _compareText(userInput, originalText) {
        var userWords = _tokenize(userInput);
        var origWords = _tokenize(originalText);

        var result = {
            userWords: userWords,
            originalWords: origWords,
            details: [],       // 每个词的详细对比结果
            correctCount: 0,
            wrongCount: 0,
            missingCount: 0,
            extraCount: 0,
            accuracy: 0
        };

        if (origWords.length === 0 && userWords.length === 0) {
            result.accuracy = 100;
            return result;
        }

        if (origWords.length === 0) {
            result.extraCount = userWords.length;
            result.accuracy = 0;
            result.details = userWords.map(function(w) {
                return { word: w, status: 'extra', original: '' };
            });
            return result;
        }

        if (userWords.length === 0) {
            result.missingCount = origWords.length;
            result.accuracy = 0;
            result.details = origWords.map(function(w) {
                return { word: '', status: 'missing', original: w };
            });
            return result;
        }

        // 使用动态规划计算LCS对齐
        var alignment = _computeLCSAlignment(userWords, origWords);

        // 构建详细对比结果
        for (var i = 0; i < alignment.length; i++) {
            var item = alignment[i];
            result.details.push({
                word: item.user || '',
                original: item.original || '',
                status: item.status
            });

            switch (item.status) {
                case 'correct':
                    result.correctCount++;
                    break;
                case 'wrong':
                    result.wrongCount++;
                    break;
                case 'missing':
                    result.missingCount++;
                    break;
                case 'extra':
                    result.extraCount++;
                    break;
            }
        }

        // 计算准确率
        var totalOriginal = origWords.length;
        if (totalOriginal > 0) {
            var weightedScore = result.correctCount * _config.scoringWeights.correct +
                result.wrongCount * _config.scoringWeights.wrong +
                result.missingCount * _config.scoringWeights.missing +
                result.extraCount * _config.scoringWeights.extra;
            var maxScore = totalOriginal * _config.scoringWeights.correct;
            result.accuracy = Math.max(0, Math.round((weightedScore / maxScore) * 100));
        } else {
            result.accuracy = (userWords.length === 0) ? 100 : 0;
        }

        return result;
    }

    /**
     * 基于LCS算法计算两个单词序列的对齐方式
     * 返回包含每个位置状态的对齐数组
     * @private
     * @param {Array<string>} userArr - 用户输入单词数组
     * @param {Array<string>} origArr - 原文单词数组
     * @returns {Array<Object>} 对齐结果数组
     */
    function _computeLCSAlignment(userArr, origArr) {
        var m = userArr.length;
        var n = origArr.length;

        // 构建DP表
        var dp = [];
        for (var i = 0; i <= m; i++) {
            dp[i] = [];
            for (var j = 0; j <= n; j++) {
                if (i === 0 || j === 0) {
                    dp[i][j] = 0;
                } else if (userArr[i - 1] === origArr[j - 1]) {
                    dp[i][j] = dp[i - 1][j - 1] + 1;
                } else {
                    dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
                }
            }
        }

        // 回溯构建对齐
        var alignment = [];
        var ui = m, oi = n;

        while (ui > 0 || oi > 0) {
            if (ui > 0 && oi > 0 && userArr[ui - 1] === origArr[oi - 1]) {
                alignment.unshift({ user: userArr[ui - 1], original: origArr[oi - 1], status: 'correct' });
                ui--;
                oi--;
            } else if (oi > 0 && (ui === 0 || dp[ui][oi - 1] >= dp[ui - 1][oi])) {
                alignment.unshift({ user: '', original: origArr[oi - 1], status: 'missing' });
                oi--;
            } else if (ui > 0) {
                alignment.unshift({ user: userArr[ui - 1], original: '', status: 'extra' });
                ui--;
            }
        }

        // 二次扫描：将相邻的missing+extra标记为可能的错误匹配
        alignment = _refineAlignment(alignment);

        return alignment;
    }

    /**
     * 优化对齐结果：检测可能的位置偏移错误
     * 将连续的缺失和多出重新评估为可能的错位/错误
     * @private
     * @param {Array} alignment - 初始对齐结果
     * @returns {Array} 优化后的对齐结果
     */
    function _refineAlignment(alignment) {
        var result = alignment.slice();

        for (var i = 0; i < result.length; i++) {
            // 如果当前是missing且下一个是extra，检查是否可能是错位
            if (result[i].status === 'missing' &&
                i + 1 < result.length &&
                result[i + 1].status === 'extra') {

                // 如果用户输入的词与原文当前词相似度较高，则标记为wrong而非missing+extra
                var userWord = result[i + 1].user.toLowerCase();
                var origWord = result[i].original.toLowerCase();

                if (_isSimilarWord(userWord, origWord)) {
                    result[i] = { user: userWord, original: origWord, status: 'wrong' };
                    result.splice(i + 1, 1); // 移除多余的extra项
                }
            }
        }

        return result;
    }

    /**
     * 判断两个单词是否相似（用于错误类型优化判断）
     * 基于编辑距离的简化版本
     * @private
     * @param {string} w1
     * @param {string} w2
     * @returns {boolean}
     */
    function _isSimilarWord(w1, w2) {
        if (!w1 || !w2) return false;
        if (w1 === w2) return true;

        // 短词允许1个字符差异，长词允许2个
        var maxDist = Math.max(w1.length, w2.length) <= 4 ? 1 : 2;
        return _editDistance(w1, w2) <= maxDist;
    }

    /**
     * 计算两个字符串之间的编辑距离（Levenshtein距离）
     * @private
     * @param {string} s1
     * @param {string} s2
     * @returns {number}
     */
    function _editDistance(s1, s2) {
        var m = s1.length;
        var n = s2.length;
        var dp = [];

        for (var i = 0; i <= m; i++) {
            dp[i] = [];
            for (var j = 0; j <= n; j++) {
                if (i === 0) dp[i][j] = j;
                else if (j === 0) dp[i][j] = i;
                else if (s1.charAt(i - 1) === s2.charAt(j - 1)) {
                    dp[i][j] = dp[i - 1][j - 1];
                } else {
                    dp[i][j] = 1 + Math.min(
                        dp[i - 1][j],
                        dp[i][j - 1],
                        dp[i - 1][j - 1]
                    );
                }
            }
        }
        return dp[m][n];
    }

    // ==================== TTS语音合成 ====================

    /**
     * 初始化TTS引擎
     * @private
     */
    function _initTTS() {
        if ('speechSynthesis' in window) {
            _ttsState.synth = window.speechSynthesis;
        } else {
            console.warn('ListeningDictation: 浏览器不支持Web Speech API');
        }
    }

    /**
     * 播放指定句子
     * @public
     * @param {number} [sentenceIndex] - 句子索引，默认为当前句子
     * @param {function} [onComplete] - 播放完成回调
     */
    function playSentence(sentenceIndex, onComplete) {
        if (!_ttsState.synth) return;

        if (typeof sentenceIndex !== 'number') {
            sentenceIndex = _currentSentenceIndex;
        }

        if (sentenceIndex < 0 || sentenceIndex >= _sentences.length) return;

        // 先停止当前朗读
        _ttsState.synth.cancel();

        var text = _sentences[sentenceIndex];

        _ttsState.utterance = new SpeechSynthesisUtterance(text);
        _ttsState.utterance.lang = _config.ttsLang;
        _ttsState.utterance.rate = _config.ttsRate;
        _ttsState.utterance.pitch = 1.0;
        _ttsState.utterance.volume = 1.0;

        _ttsState.isSpeaking = true;
        _ttsState.currentSentence = sentenceIndex;
        _ttsState.repeatCount++;

        // 更新UI
        _updatePlayButton();

        _ttsState.utterance.onend = function() {
            _ttsState.isSpeaking = false;
            _updatePlayButton();
            if (typeof onComplete === 'function') {
                onComplete();
            }
        };

        _ttsState.utterance.onerror = function(e) {
            console.warn('ListeningDictation: TTS错误', e);
            _ttsState.isSpeaking = false;
            _updatePlayButton();
        };

        _ttsState.synth.speak(_ttsState.utterance);
    }

    /**
     * 播放整段音频（分段模式使用）
     * @public
     * @param {function} onComplete
     */
    function playParagraph(onComplete) {
        if (!_ttsState.synth || !_currentExercise) return;

        _ttsState.synth.cancel();

        var fullText = _sentences.join(' ');

        _ttsState.utterance = new SpeechSynthesisUtterance(fullText);
        _ttsState.utterance.lang = _config.ttsLang;
        _ttsState.utterance.rate = _config.ttsRate;
        _ttsState.utterance.volume = 1.0;

        _ttsState.isSpeaking = true;
        _updatePlayButton();

        _ttsState.utterance.onend = function() {
            _ttsState.isSpeaking = false;
            _updatePlayButton();
            if (typeof onComplete === 'function') onComplete();
        };

        _ttsState.synth.speak(_ttsState.utterance);
    }

    /**
     * 停止TTS播放
     * @public
     */
    function stopPlayback() {
        if (_ttsState.synth) {
            _ttsState.synth.cancel();
        }
        _ttsState.isSpeaking = false;
        _updatePlayButton();
    }

    // ==================== DOM 渲染方法 ====================

    /**
     * 渲染主容器结构
     * @private
     */
    function _renderContainer() {
        if (!_container) return;

        _container.innerHTML =
            '<div class="ld-header">' +
                '<h2 class="ld-title">听写练习</h2>' +
                '<div class="ld-mode-switcher">' +
                    '<button class="ld-btn ld-mode-btn ld-mode-active" data-mode="sentence">逐句听写</button>' +
                    '<button class="ld-btn ld-mode-btn" data-mode="paragraph">分段听写</button>' +
                '</div>' +
            '</div>' +

            '<div class="ld-controls-bar">' +
                '<div class="ld-control-group">' +
                    '<label>难度:</label>' +
                    <select id="ld-difficulty-select" class="ld-select">
                        <option value="all">全部</option>
                        <option value="A1">A1 入门</option>
                        <option value="A2">A2 基础</option>
                        <option value="B1">B1 中级</option>
                        <option value="B2">B2 中高级</option>
                        <option value="C1">C1 高级</option>
                    </select>' +
                '</div>' +
                '<div class="ld-control-group">' +
                    '<label>精听重复:</label>' +
                    '<select id="ld-repeat-select" class="ld-select">' +
                        '<option value="1">1次</option>' +
                        '<option value="2">2次</option>' +
                        '<option value="3" selected>3次</option>' +
                        '<option value="5">5次</option>' +
                        '<option value="10">10次</option>' +
                    '</select>' +
                '</div>' +
            '</div>' +

            '<div id="ld-exercise-list" class="ld-exercise-list"></div>' +

            '<div id="ld-practice-area" class="ld-practice-area" style="display:none;">' +
                '<div class="ld-practice-header">' +
                    '<h3 id="ld-exercise-title" class="ld-exercise-title"></h3>' +
                    '<div id="ld-exercise-info" class="ld-exercise-info"></div>' +
                '</div>' +

                '<div class="ld-sentence-player">' +
                    '<div class="ld-sentence-nav">' +
                        '<span id="ld-sentence-counter" class="ld-sentence-counter">1 / 5</span>' +
                        '<div class="ld-nav-buttons">' +
                            '<button id="ld-btn-prev-sent" class="ld-btn ld-btn-small" disabled>&#9664; 上一句</button>' +
                            '<button id="ld-btn-next-sent" class="ld-btn ld-btn-small">下一句 &#9654;</button>' +
                        '</div>' +
                    '</div>' +
                    '<div class="ld-play-controls">' +
                        '<button id="ld-btn-play-current" class="ld-btn ld-btn-play-lg" title="播放当前句">&#9654; 播放</button>' +
                        '<span id="ld-repeat-indicator" class="ld-repeat-indicator">已播 0/' + _config.defaultRepeatCount + '</span>' +
                    '</div>' +
                    '<div class="ld-hint-controls">' +
                        '<button id="ld-btn-hint-first" class="ld-btn ld-btn-hint" title="显示首字母">首字母提示</button>' +
                        '<button id="ld-btn-hint-count" class="ld-btn ld-btn-hint" title="显示字数">字数提示</button>' +
                        '<button id="ld-btn-hint-answer" class="ld-btn ld-btn-hint" title="显示答案">查看答案</button>' +
                    '</div>' +
                '</div>' +

                '<div class="ld-input-area">' +
                    '<label class="ld-input-label">请输入你听到的内容:</label>' +
                    '<textarea id="ld-text-input" class="ld-text-input" rows="3" placeholder="在此输入..."></textarea>' +
                    '<div class="ld-input-actions">' +
                        '<button id="ld-btn-check" class="ld-btn ld-btn-primary">检查答案</button>' +
                        '<button id="ld-btn-submit-sent" class="ld-btn ld-btn-secondary">提交此句</button>' +
                    '</div>' +
                '</div>' +

                '<div id="ld-result-detail" class="ld-result-detail" style="display:none;"></div>' +

                '<div class="ld-progress-overview">' +
                    '<div id="ld-sentences-progress" class="ld-sentences-progress"></div>' +
                '</div>' +

                '<div class="ld-practice-footer">' +
                    '<button id="ld-btn-finish-all" class="ld-btn ld-btn-primary">完成全部</button>' +
                    '<button id="ld-btn-back-list" class="ld-btn ld-btn-secondary">返回列表</button>' +
                '</div>' +
            '</div>';

        _bindEvents();
    }

    /**
     * 渲染练习列表
     * @private
     * @param {string} [difficultyFilter] - 难度过滤条件
     */
    function _renderExerciseList(difficultyFilter) {
        var listEl = _getElement('ld-exercise-list');
        if (!listEl) return;

        var filtered = difficultyFilter && difficultyFilter !== 'all' ?
            _exercises.filter(function(e) { return e.difficulty === difficultyFilter; }) :
            _exercises.slice();

        if (filtered.length === 0) {
            listEl.innerHTML =
                '<div class="ld-empty-state"><p>暂无符合条件的练习</p></div>';
            return;
        }

        var html = '<div class="ld-exercise-grid">';
        for (var i = 0; i < filtered.length; i++) {
            var ex = filtered[i];
            var diffInfo = _getDifficultyInfo(ex.difficulty);
            var sentCount = ex.sentences ? ex.sentences.length : 0;

            html +=
                '<div class="ld-exercise-card" data-id="' + ex.id + '">' +
                    '<div class="ld-card-header">' +
                        '<span class="ld-diff-badge" style="background:' + diffInfo.bgColor + ';color:' + diffInfo.color + ';">' +
                            diffInfo.name +
                        '</span>' +
                        '<span class="ld-sent-count">' + sentCount + ' 句</span>' +
                    '</div>' +
                    '<h4 class="ld-card-title">' + ex.title + '</h4>' +
                    '<p class="ld-card-desc">' + ex.description + '</p>' +
                    '<div class="ld-card-meta">' +
                        '<span>' + _getCategoryName(ex.category) + '</span>' +
                    '</div>' +
                '</div>';
        }
        html += '</div>';

        listEl.innerHTML = html;

        // 绑定卡片点击事件
        var cards = listEl.querySelectorAll('.ld-exercise-card');
        for (var j = 0; j < cards.length; j++) {
            cards[j].addEventListener('click', _handleExerciseSelect);
        }
    }

    /**
     * 渲染练习区域
     * @private
     */
    function _renderPracticeArea() {
        var titleEl = _getElement('ld-exercise-title');
        var infoEl = _getElement('ld-exercise-info');

        if (titleEl) titleEl.textContent = _currentExercise.title;

        if (infoEl) {
            var diffInfo = _getDifficultyInfo(_currentExercise.difficulty);
            infoEl.innerHTML =
                '<span class="ld-diff-tag" style="background:' + diffInfo.bgColor + ';color:' + diffInfo.color + ';">' +
                    diffInfo.name +
                '</span>' +
                '<span>' + _getCategoryName(_currentExercise.category) + '</span>' +
                '<span>' + _sentences.length + ' 个句子</span>';
        }

        // 渲染句子进度概览
        _renderSentencesProgress();

        // 显示第一个句子
        _showSentence(0);
    }

    /**
     * 渲染句子进度概览条
     * @private
     */
    function _renderSentencesProgress() {
        var progressEl = _getElement('ld-sentences-progress');
        if (!progressEl) return;

        var html = '';
        for (var i = 0; i < _sentences.length; i++) {
            var statusClass = 'ld-sent-pending';
            if (_inputState.results[i]) {
                var acc = _inputState.results[i].accuracy;
                if (acc >= 90) statusClass = 'ld-sent-perfect';
                else if (acc >= 60) statusClass = 'ld-sent-ok';
                else statusClass = 'ld-sent-poor';
            }
            if (i === _currentSentenceIndex) statusClass += ' ld-sent-current';

            html += '<span class="ld-sent-dot ' + statusClass + '" data-index="' + i + '" ' +
                'title="第' + (i + 1) + '句' + (_inputState.results[i] ? (' - ' + _inputState.results[i].accuracy + '%') : '') + '">' +
                (i + 1) + '</span>';
        }

        progressEl.innerHTML = html;

        // 绑定点击跳转事件
        var dots = progressEl.querySelectorAll('.ld-sent-dot');
        for (var j = 0; j < dots.length; j++) {
            dots[j].addEventListener('click', function(e) {
                var idx = parseInt(e.target.getAttribute('data-index'), 10);
                if (!isNaN(idx)) _showSentence(idx);
            });
        }
    }

    /**
     * 显示指定句子
     * @private
     * @param {number} index - 句子索引
     */
    function _showSentence(index) {
        if (index < 0 || index >= _sentences.length) return;

        _currentSentenceIndex = index;
        _ttsState.repeatCount = 0;

        // 更新计数器
        var counterEl = _getElement('ld-sentence-counter');
        if (counterEl) counterEl.textContent = (index + 1) + ' / ' + _sentences.length;

        // 更新导航按钮状态
        var prevBtn = _getElement('ld-btn-prev-sent');
        var nextBtn = _getElement('ld-btn-next-sent');
        if (prevBtn) prevBtn.disabled = (index <= 0);
        if (nextBtn) nextBtn.disabled = (index >= _sentences.length - 1);

        // 更新重复指示器
        _updateRepeatIndicator();

        // 加载已有输入或清空
        var inputEl = _getElement('ld-text-input');
        if (inputEl) {
            inputEl.value = _inputState.answers[index] || '';
        }

        // 隐藏之前的结果详情
        var detailEl = _getElement('ld-result-detail');
        if (detailEl) detailEl.style.display = 'none';

        // 更新进度高亮
        _renderSentencesProgress();
    }

    /**
     * 更新重复播放指示器
     * @private
     */
    function _updateRepeatIndicator() {
        var indicator = _getElement('ld-repeat-indicator');
        if (indicator) {
            indicator.textContent = '已播 ' + _ttsState.repeatCount + '/' + _ttsState.repeatTarget;
        }
    }

    /**
     * 更新播放按钮状态
     * @private
     */
    function _updatePlayButton() {
        var btn = _getElement('ld-btn-play-current');
        if (!btn) return;

        if (_ttsState.isSpeaking) {
            btn.innerHTML = '&#10074;&#10074; 暂停';
            btn.classList.add('ld-btn-playing');
        } else {
            btn.innerHTML = '&#9654; 播放';
            btn.classList.remove('ld-btn-playing');
        }
    }

    /**
     * 显示检查结果的详细对比
     * @private
     * @param {Object} compareResult - _compareText返回的结果
     */
    function _showResultDetail(compareResult) {
        var detailEl = _getElement('ld-result-detail');
        if (!detailEl) return;

        var html = '<div class="ld-result-card">';

        // 准确率显示
        var accColor = compareResult.accuracy >= 90 ? '#4CAF50' :
                       compareResult.accuracy >= 60 ? '#FF9800' : '#F44336';

        html +=
            '<div class="ld-result-score" style="color:' + accColor + ';">' +
                '准确率: <strong>' + compareResult.accuracy + '%</strong>' +
            '</div>' +
            '<div class="ld-result-stats">' +
                '<span class="ld-stat-correct">正确: ' + compareResult.correctCount + '</span>' +
                '<span class="ld-stat-wrong">错误: ' + compareResult.wrongCount + '</span>' +
                '<span class="ld-stat-missing">缺少: ' + compareResult.missingCount + '</span>' +
                '<span class="ld-stat-extra">多余: ' + compareResult.extraCount + '</span>' +
            '</div>';

        // 逐词对比详情
        html += '<div class="ld-compare-detail"><p><strong>逐词对比:</strong></p>';

        for (var i = 0; i < compareResult.details.length; i++) {
            var d = compareResult.details[i];
            var cssClass = '';
            var displayText = '';

            switch (d.status) {
                case 'correct':
                    cssClass = 'ld-word-correct';
                    displayText = d.word;
                    break;
                case 'wrong':
                    cssClass = 'ld-word-wrong';
                    displayText = d.word + '<small>(应为: ' + d.original + ')</small>';
                    break;
                case 'missing':
                    cssClass = 'ld-word-missing';
                    displayText = '[缺少: ' + d.original + ']';
                    break;
                case 'extra':
                    cssClass = 'ld-word-extra';
                    displayText = d.word + '<small>(多余)</small>';
                    break;
            }

            html += '<span class="' + cssClass + '">' + displayText + '</span> ';
        }

        html += '</div></div>';

        detailEl.innerHTML = html;
        detailEl.style.display = 'block';
    }

    /**
     * 显示最终成绩报告
     * @private
     */
    function _showFinalReport() {
        var practiceArea = _getElement('ld-practice-area');
        if (!practiceArea) return;

        var totalTime = Math.round((_exerciseResult.endTime - _exerciseResult.startTime) / 1000);
        var mins = Math.floor(totalTime / 60);
        var secs = totalTime % 60;

        var grade = _exerciseResult.accuracy >= 90 ? '优秀' :
                    _exerciseResult.accuracy >= 75 ? '良好' :
                    _exerciseResult.accuracy >= 60 ? '及格' : '需努力';

        var gradeColor = _exerciseResult.accuracy >= 90 ? '#4CAF50' :
                         _exerciseResult.accuracy >= 75 ? '#8BC34A' :
                         _exerciseResult.accuracy >= 60 ? '#FF9800' : '#F44336';

        practiceArea.innerHTML =
            '<div class="ld-final-report">' +
                '<h2 class="ld-report-title">听写完成!</h2>' +
                '<div class="ld-report-score-circle" style="border-color:' + gradeColor + ';">' +
                    '<span class="ld-score-number" style="color:' + gradeColor + ';">' + _exerciseResult.accuracy + '</span>' +
                    '<span class="ld-score-percent">%</span>' +
                '</div>' +
                '<div class="ld-grade-badge" style="background:' + gradeColor + '20;border-color:' + gradeColor + ';color:' + gradeColor + ';">' +
                    grade +
                '</div>' +
                '<div class="ld-report-details">' +
                    '<div class="ld-report-row">' +
                        '<span class="ld-report-label">总句数</span>' +
                        '<span class="ld-report-value">' + _exerciseResult.totalSentences + '</span>' +
                    '</div>' +
                    '<div class="ld-report-row">' +
                        '<span class="ld-report-label">总词数</span>' +
                        '<span class="ld-report-value">' + _exerciseResult.totalWords + '</span>' +
                    '</div>' +
                    '<div class="ld-report-row ld-row-good">' +
                        '<span class="ld-report-label">正确</span>' +
                        '<span class="ld-report-value">' + _exerciseResult.correctWords + '</span>' +
                    '</div>' +
                    '<div class="ld-report-row ld-row-bad">' +
                        '<span class="ld-report-label">错误</span>' +
                        '<span class="ld-report-value">' + _exerciseResult.wrongWords + '</span>' +
                    '</div>' +
                    '<div class="ld-report-row ld-row-bad">' +
                        '<span class="ld-report-label">缺少</span>' +
                        '<span class="ld-report-value">' + _exerciseResult.missingWords + '</span>' +
                    '</div>' +
                    '<div class="ld-report-row ld-row-bad">' +
                        '<span class="ld-report-label">多余</span>' +
                        '<span class="ld-report-value">' + _exerciseResult.extraWords + '</span>' +
                    '</div>' +
                    '<div class="ld-report-row">' +
                        '<span class="ld-report-label">用时</span>' +
                        '<span class="ld-report-value">' + mins + '分' + secs + '秒</span>' +
                    '</div>' +
                '</div>' +
                '<div class="ld-report-actions">' +
                    '<button id="ld-btn-retry" class="ld-btn ld-btn-primary">再练一次</button>' +
                    '<button id="ld-btn-review" class="ld-btn ld-btn-secondary">查看详解</button>' +
                    '<button id="ld-btn-new-exercise" class="ld-btn ld-btn-secondary">新练习</button>' +
                '</div>' +
            '</div>';

        // 绑定报告页面按钮
        var retryBtn = _getElement('ld-btn-retry');
        var reviewBtn = _getElement('ld-btn-review');
        var newBtn = _getElement('ld-btn-new-exercise');

        if (retryBtn) retryBtn.addEventListener('click', function() { startExercise(_currentExercise.id); });
        if (reviewBtn) reviewBtn.addEventListener('click, _showDetailedReview');
        if (newBtn) newBtn.addEventListener('click', _handleBackToList);
    }

    /**
     * 显示详细的逐句复习
     * @private
     */
    function _showDetailedReview() {
        var practiceArea = _getElement('ld-practice-area');
        if (!practiceArea) return;

        var html = '<div class="ld-review-page"><h2>逐句复习</h2>';

        for (var i = 0; i < _sentences.length; i++) {
            var result = _inputState.results[i];
            var answer = _inputState.answers[i] || '(未作答)';
            var acc = result ? result.accuracy : 0;

            html +=
                '<div class="ld-review-item">' +
                    '<div class="ld-review-header">' +
                        '<span class="ld-review-num">第' + (i + 1) + '句</span>' +
                        '<span class="ld-review-acc" style="color:' + (acc >= 80 ? '#4CAF50' : acc >= 50 ? '#FF9800' : '#F44336') + ';">' +
                            acc + '%' +
                        '</span>' +
                    '</div>' +
                    '<div class="ld-review-original"><strong>原文:</strong> ' + _escapeHtml(_sentences[i]) + '</div>' +
                    '<div class="ld-review-user"><strong>你的答案:</strong> ' + _escapeHtml(answer) + '</div>';

            if (result && result.details) {
                html += '<div class="ld-review-compare">';
                for (var j = 0; j < result.details.length; j++) {
                    var d = result.details[j];
                    var cls = 'ld-rw-' + d.status;
                    html += '<span class="' + cls + '">' + (d.word || '[' + d.status + ']') + '</span> ';
                }
                html += '</div>';
            }

            html += '</div>';
        }

        html +=
            '<div class="ld-review-actions">' +
                '<button id="ld-btn-back-from-review" class="ld-btn ld-btn-secondary">返回</button>' +
            '</div></div>';

        practiceArea.innerHTML = html;

        var backBtn = _getElement('ld-btn-back-from-review');
        if (backBtn) backBtn.addEventListener('click', function() { _showFinalReport(); });
    }

    // ==================== 提示系统 ====================

    /**
     * 显示首字母提示
     * @private
     */
    function _showFirstLetterHint() {
        if (_currentSentenceIndex < 0 || _currentSentenceIndex >= _sentences.length) return;

        var words = _tokenize(_sentences[_currentSentenceIndex]);
        var firstLetters = words.map(function(w) { return w.charAt(0).toUpperCase(); }).join(' ');

        var inputEl = _getElement('ld-text-input');
        if (inputEl && !inputEl.value.trim()) {
            inputEl.value = firstLetters + ' ';
            inputEl.focus();
        }

        // 记录提示使用
        _inputState.hintsUsed[_currentSentenceIndex] =
            (_inputState.hintsUsed[_currentSentenceIndex] || 0) + 1;
    }

    /**
     * 显示字数提示
     * @private
     */
    function _showWordCountHint() {
        if (_currentSentenceIndex < 0 || _currentSentenceIndex >= _sentences.length) return;

        var wordCount = _tokenize(_sentences[_currentSentenceIndex]).length;
        alert('提示: 这句话共有 ' + wordCount + ' 个单词。');

        _inputState.hintsUsed[_currentSentenceIndex] =
            (_inputState.hintsUsed[_currentSentenceIndex] || 0) + 1;
    }

    /**
     * 显示完整答案
     * @private
     */
    function _showAnswer() {
        if (_currentSentenceIndex < 0 || _currentSentenceIndex >= _sentences.length) return;

        var inputEl = _getElement('ld-text-input');
        if (inputEl) {
            inputEl.value = _sentences[_currentSentenceIndex];
        }

        _inputState.hintsUsed[_currentSentenceIndex] =
            (_inputState.hintsUsed[_currentSentenceIndex] || 0) + 1;
    }

    // ==================== 事件绑定 ====================

    /**
     * 绑定所有事件处理器
     * @private
     */
    function _bindEvents() {
        // 模式切换
        var modeButtons = _container.querySelectorAll('.ld-mode-btn');
        for (var i = 0; i < modeButtons.length; i++) {
            modeButtons[i].addEventListener('click', _handleModeSwitch);
        }

        // 难度筛选
        var diffSelect = _getElement('ld-difficulty-select');
        if (diffSelect) diffSelect.addEventListener('change', function(e) {
            _renderExerciseList(e.target.value);
        });

        // 重复次数设置
        var repeatSelect = _getElement('ld-repeat-select');
        if (repeatSelect) repeatSelect.addEventListener('change', function(e) {
            _ttsState.repeatTarget = parseInt(e.target.value, 10);
            _updateRepeatIndicator();
        });

        // 句子导航
        var prevSentBtn = _getElement('ld-btn-prev-sent');
        var nextSentBtn = _getElement('ld-btn-next-sent');
        if (prevSentBtn) prevSentBtn.addEventListener('click', function() {
            _showSentence(_currentSentenceIndex - 1);
        });
        if (nextSentBtn) nextSentBtn.addEventListener('click', function() {
            _showSentence(_currentSentenceIndex + 1);
        });

        // 播放控制
        var playCurrentBtn = _getElement('ld-btn-play-current');
        if (playCurrentBtn) playCurrentBtn.addEventListener('click', function() {
            if (_ttsState.isSpeaking) {
                stopPlayback();
            } else {
                playSentence();
            }
        });

        // 提示按钮
        var hintFirstBtn = _getElement('ld-btn-hint-first');
        var hintCountBtn = _getElement('ld-btn-hint-count');
        var hintAnswerBtn = _getElement('ld-btn-hint-answer');
        if (hintFirstBtn) hintFirstBtn.addEventListener('click', _showFirstLetterHint);
        if (hintCountBtn) hintCountBtn.addEventListener('click, _showWordCountHint');
        if (hintAnswerBtn) hintAnswerBtn.addEventListener('click, _showAnswer');

        // 检查和提交
        var checkBtn = _getElement('ld-btn-check');
        var submitSentBtn = _getElement('ld-btn-submit-sent');
        if (checkBtn) checkBtn.addEventListener('click, _handleCheckAnswer');
        if (submitSentBtn) submitSentBtn.addEventListener('click, _handleSubmitSentence');

        // 完成和返回
        var finishAllBtn = _getElement('ld-btn-finish-all');
        var backListBtn = _getElement('ld-btn-back-list');
        if (finishAllBtn) finishAllBtn.addEventListener('click, _handleFinishAll);
        if (backListBtn) backListBtn.addEventListener('click, _handleBackToList);

        // 键盘快捷键
        document.addEventListener('keydown', _handleKeyboard);
    }

    /**
     * 处理练习选择
     * @private
     * @param {Event} e
     */
    function _handleExerciseSelect(e) {
        var card = e.currentTarget;
        var exerciseId = card.getAttribute('data-id');
        startExercise(exerciseId);
    }

    /**
     * 处理模式切换
     * @private
     * @param {Event} e
     */
    function _handleModeSwitch(e) {
        var mode = e.target.getAttribute('data-mode');
        _inputState.mode = mode;

        var buttons = _container.querySelectorAll('.ld-mode-btn');
        for (var i = 0; i < buttons.length; i++) {
            if (buttons[i].getAttribute('data-mode') === mode) {
                buttons[i].classList.add('ld-mode-active');
            } else {
                buttons[i].classList.remove('ld-mode-active');
            }
        }
    }

    /**
     * 处理检查答案
     * @private
     */
    function _handleCheckAnswer() {
        if (_currentSentenceIndex < 0 || _currentSentenceIndex >= _sentences.length) return;

        var inputEl = _getElement('ld-text-input');
        if (!inputEl) return;

        var userInput = inputEl.value.trim();
        var originalText = _sentences[_currentSentenceIndex];

        var result = _compareText(userInput, originalText);
        _showResultDetail(result);
    }

    /**
     * 处理提交当前句子
     * @private
     */
    function _handleSubmitSentence() {
        if (_currentSentenceIndex < 0 || _currentSentenceIndex >= _sentences.length) return;

        var inputEl = _getElement('ld-text-input');
        if (!inputEl) return;

        var userInput = inputEl.value.trim();
        var originalText = _sentences[_currentSentenceIndex];

        // 保存输入
        _inputState.answers[_currentSentenceIndex] = userInput;

        // 执行对比
        var result = _compareText(userInput, originalText);
        _inputState.results[_currentSentenceIndex] = result;

        // 保存播放次数
        _inputState.repeatCounts[_currentSentenceIndex] = _ttsState.repeatCount;

        // 显示结果
        _showResultDetail(result);

        // 自动跳到下一句
        setTimeout(function() {
            if (_currentSentenceIndex < _sentences.length - 1) {
                _showSentence(_currentSentenceIndex + 1);
            }
        }, 1200);

        // 更新进度
        _renderSentencesProgress();
    }

    /**
     * 处理完成全部练习
     * @private
     */
    function _handleFinishAll() {
        // 先提交当前未提交的句子
        var inputEl = _getElement('ld-text-input');
        if (inputEl && _currentSentenceIndex >= 0 && _currentSentenceIndex < _sentences.length) {
            if (!_inputState.results[_currentSentenceIndex]) {
                _handleSubmitSentence();
            }
        }

        // 计算总体成绩
        _calculateFinalScore();

        // 显示最终报告
        _showFinalReport();
    }

    /**
     * 处理返回列表
     * @private
     */
    function _handleBackToList() {
        stopPlayback();
        _isPracticing = false;
        _currentExercise = null;

        var listPanel = _getElement('ld-exercise-list');
        var practicePanel = _getElement('ld-practice-area');
        if (listPanel) listPanel.style.display = 'block';
        if (practicePanel) practicePanel.style.display = 'none';

        // 重新渲染主界面
        _renderContainer();
        var diffSelect = _getElement('ld-difficulty-select');
        _renderExerciseList(diffSelect ? diffSelect.value : 'all');
    }

    /**
     * 键盘快捷键处理
     * @private
     * @param {KeyboardEvent} e
     */
    function _handleKeyboard(e) {
        if (!_isPracticing) return;

        switch (e.key) {
            case ' ':
                if (e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') {
                    e.preventDefault();
                    if (_ttsState.isSpeaking) {
                        stopPlayback();
                    } else {
                        playSentence();
                    }
                }
                break;
            case 'Enter':
                if (e.ctrlKey) {
                    e.preventDefault();
                    _handleSubmitSentence();
                }
                break;
            case 'ArrowLeft':
                if (e.ctrlKey) {
                    e.preventDefault();
                    _showSentence(_currentSentenceIndex - 1);
                }
                break;
            case 'ArrowRight':
                if (e.ctrlKey) {
                    e.preventDefault();
                    _showSentence(_currentSentenceIndex + 1);
                }
                break;
            case 'Tab':
                if (e.target.tagName === 'TEXTAREA') {
                    // 允许Tab在textarea中使用
                } else {
                    e.preventDefault();
                    _handleCheckAnswer();
                }
                break;
        }
    }

    // ==================== 成绩计算 ====================

    /**
     * 计算最终成绩
     * @private
     */
    function _calculateFinalScore() {
        _exerciseResult.totalSentences = _sentences.length;
        _exerciseResult.totalWords = 0;
        _exerciseResult.correctWords = 0;
        _exerciseResult.wrongWords = 0;
        _exerciseResult.missingWords = 0;
        _exerciseResult.extraWords = 0;
        _exerciseResult.endTime = Date.now();

        var totalWeightedScore = 0;
        var maxPossibleScore = 0;

        for (var i = 0; i < _sentences.length; i++) {
            var result = _inputState.results[i];
            if (result) {
                _exerciseResult.totalWords += result.originalWords.length;
                _exerciseResult.correctWords += result.correctCount;
                _exerciseResult.wrongWords += result.wrongCount;
                _exerciseResult.missingWords += result.missingCount;
                _exerciseResult.extraWords += result.extraCount;

                totalWeightedScore += result.accuracy * result.originalWords.length;
                maxPossibleScore += result.originalWords.length;
            } else {
                // 未完成的句子按全错计
                var untypedWords = _tokenize(_sentences[i]).length;
                _exerciseResult.totalWords += untypedWords;
                _exerciseResult.missingWords += untypedWords;
            }
        }

        if (maxPossibleScore > 0) {
            _exerciseResult.accuracy = Math.round(totalWeightedScore / maxPossibleScore);
        } else {
            _exerciseResult.accuracy = 0;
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
            console.error('ListeningDictation: 找不到容器 #' + _config.containerId);
            return false;
        }

        _initExercises();
        _initTTS();

        _renderContainer();
        _renderExerciseList();

        console.log('ListeningDictation: 模块初始化完成');
        return true;
    }

    /**
     * 开始指定练习
     * @public
     * @param {string} exerciseId - 练习ID
     * @returns {boolean}
     */
    function startExercise(exerciseId) {
        var exercise = null;
        for (var i = 0; i < _exercises.length; i++) {
            if (_exercises[i].id === exerciseId) {
                exercise = _exercises[i];
                break;
            }
        }

        if (!exercise) {
            console.error('ListeningDictation: 未找到练习 - ' + exerciseId);
            return false;
        }

        _currentExercise = exercise;
        _sentences = exercise.sentences.slice();
        _currentSentenceIndex = 0;
        _isPracticing = true;

        // 重置输入状态
        _inputState = {
            answers: new Array(_sentences.length),
            results: new Array(_sentences.length),
            hintsUsed: new Array(_sentences.length),
            repeatCounts: new Array(_sentences.length),
            mode: _inputState.mode
        };

        // 重置TTS状态
        _ttsState.repeatCount = 0;
        _ttsState.repeatTarget = _config.defaultRepeatCount;

        // 重置成绩
        _exerciseResult = {
            totalSentences: 0,
            totalWords: 0,
            correctWords: 0,
            wrongWords: 0,
            missingWords: 0,
            extraWords: 0,
            accuracy: 0,
            startTime: Date.now(),
            endTime: 0
        };

        // 切换视图
        var listPanel = _getElement('ld-exercise-list');
        var practicePanel = _getElement('ld-practice-area');
        if (listPanel) listPanel.style.display = 'none';
        if (practicePanel) practicePanel.style.display = 'block';

        // 渲染练习界面
        _renderPracticeArea();

        // 如果是分段模式，先整段播放
        if (_inputState.mode === 'paragraph') {
            playParagraph(function() {
                alert('请根据刚才听到的内容，逐句填写你的答案。');
            });
        }

        return true;
    }

    /**
     * 获取所有练习列表
     * @public
     * @returns {Array}
     */
    function getAllExercises() {
        return _exercises.slice();
    }

    /**
     * 获取当前练习结果
     * @public
     * @returns {Object|null}
     */
    function getCurrentResult() {
        if (!_isPracticing) return null;
        return {
            exerciseTitle: _currentExercise ? _currentExercise.title : '',
            currentSentence: _currentSentenceIndex,
            totalSentences: _sentences.length,
            completedSentences: _inputState.results.filter(function(r) { return r !== undefined; }).length,
            partialResults: _inputState.results.slice()
        };
    }

    /**
     * 添加自定义练习
     * @public
     * @param {Object} exerciseData
     * @returns {Object|null}
     */
    function addExercise(exerciseData) {
        if (!exerciseData || !exerciseData.title || !exerciseData.sentences ||
            !Array.isArray(exerciseData.sentences) || exerciseData.sentences.length === 0) {
            console.error('ListeningDictation: 练习数据不完整');
            return null;
        }

        var exercise = {
            id: 'dict_custom_' + _generateId(),
            title: exerciseData.title,
            difficulty: exerciseData.difficulty || 'B1',
            category: exerciseData.category || 'general',
            sentences: exerciseData.sentences,
            description: exerciseData.description || '自定义听写练习',
            createdAt: new Date().toISOString().split('T')[0]
        };

        _exercises.push(exercise);
        return exercise;
    }

    /**
     * 手动对比文本（供外部调用）
     * @public
     * @param {string} userInput
     * @param {string} originalText
     * @returns {Object}
     */
    function compare(userInput, originalText) {
        return _compareText(userInput, originalText);
    }

    /**
     * 设置精听重复次数
     * @public
     * @param {number} count
     */
    function setRepeatCount(count) {
        count = Math.max(1, Math.min(count, _config.maxRepeatCount));
        _ttsState.repeatTarget = count;
        _config.defaultRepeatCount = count;
        _updateRepeatIndicator();
    }

    /**
     * 设置TTS语速
     * @public
     * @param {number} rate
     */
    function setTTSRate(rate) {
        rate = Math.max(0.25, Math.min(rate, 2.0));
        _config.ttsRate = rate;
    }

    /**
     * 销毁模块
     * @public
     */
    function destroy() {
        stopPlayback();
        _isPracticing = false;
        if (_container) _container.innerHTML = '';
        console.log('ListeningDictation: 模块已销毁');
    }

    // ==================== 返回公开API ====================

    return {
        init: init,
        startExercise: startExercise,
        getAllExercises: getAllExercises,
        getCurrentResult: getCurrentResult,
        addExercise: addExercise,
        compare: compare,
        playSentence: playSentence,
        playParagraph: playParagraph,
        stopPlayback: stopPlayback,
        setRepeatCount: setRepeatCount,
        setTTSRate: setTTSRate,
        destroy: destroy
    };

})();
