/**
 * ============================================================================
 * ReadingTimed - 限时阅读模块
 * ============================================================================
 *
 * 功能概述：
 * - 倒计时阅读
 * - 阅读速度测试（WPM计算）
 * - 扫读训练（快速定位关键信息）
 * - 略读训练（快速获取文章大意）
 * - 阅读速度历史图表数据
 * - 难度自适应
 *
 * 依赖：无（纯原生JS，ES5兼容）
 * 作者：English Learning Platform
 * 版本：1.0.0
 * ============================================================================
 */

var ReadingTimed = (function() {
    'use strict';

    // ==================== 内部状态 ====================

    /** @type {Object} 模块配置 */
    var _config = {
        containerId: 'reading-timed-container',     // 主容器ID
        storagePrefix: 'reading_timed_',            // localStorage前缀
        defaultTimeLimit: 120,                      // 默认时限(秒)
        scanTimeLimit: 30,                          // 扫读训练时限(秒)
        skimTimeLimit: 60,                          // 略读训练时限(秒)
        wpmBeginner: 100,                           // 初学者WPM阈值
        wpmIntermediate: 200,                       // 中级WPM阈值
        wpmAdvanced: 300,                           // 高级WPM阈值
        wpmExpert: 400,                             // 专家级WPM阈值
        maxHistoryRecords: 50                       // 最大历史记录数
    };

    /** @type {Object} 当前训练状态 */
    var _state = {
        mode: 'speed',          // 当前模式: speed, scan, skim
        isActive: false,        // 是否正在进行
        startTime: 0,           // 开始时间戳
        elapsedTime: 0,         // 已用时间(秒)
        timeLimit: 0,           // 时间限制(秒)
        wordsRead: 0,           // 已读词数
        totalWords: 0,          // 总词数
        currentArticle: null,   // 当前文章
        timerInterval: null,    // 定时器引用
        difficulty: 'B1'        // 当前难度
    };

    /** @type {Array} 训练文章库 */
    var _articles = [];

    /** @type {Array} 历史成绩记录 */
    var _history = [];

    /** @type {HTMLElement} 主容器引用 */
    var _container = null;

    /** @type {number} 更新定时器ID */
    var _updateTimer = null;

    // ==================== 内置训练文章数据 ====================

    /**
     * 初始化内置训练文章
     * 包含不同难度和类型的训练材料，用于各项阅读训练
     * @private
     */
    function _initArticles() {
        _articles = [
            // ====== 扫读训练文章（短文，适合快速定位信息）======
            {
                id: 'timed_scan_001',
                title: 'Weather Report',
                difficulty: 'A2',
                type: 'scan',
                wordCount: 95,
                content: 'Today\'s weather forecast for the city area. The morning will be mostly sunny with temperatures around 18 degrees Celsius. Clouds will start appearing around noon. By afternoon, there is a 60% chance of light rain. The evening temperature will drop to 12 degrees. Tomorrow expect similar conditions with slightly warmer temperatures reaching 21 degrees during the day. The weekend forecast shows clear skies on Saturday and possible thunderstorms on Sunday afternoon. Wind speeds will remain moderate at 15-25 km/h throughout the week.',
                questions: [
                    { q: 'What is the morning temperature?', a: '18 degrees Celsius' },
                    { q: 'When will rain likely start?', a: 'Afternoon / around noon' },
                    { q: 'What is the Sunday forecast?', a: 'Thunderstorms' }
                ],
                createdAt: '2025-02-01'
            },
            {
                id: 'timed_scan_002',
                title: 'Train Schedule',
                difficulty: 'A2',
                type: 'scan',
                wordCount: 88,
                content: 'The express train from Central Station to Airport departs every 30 minutes starting from 5:00 AM. The journey takes exactly 45 minutes. A one-way ticket costs $12, while a round-trip ticket is $22. The last train leaves at 11:30 PM. Business class seats are available on all trains for an additional $8. Children under 6 travel free with an adult. Group discounts apply for parties of 10 or more passengers. The station offers free WiFi in the waiting area and luggage storage services for $3 per bag.',
                questions: [
                    { q: 'How often do trains depart?', a: 'Every 30 minutes' },
                    { q: 'How long is the journey?', a: '45 minutes' },
                    { q: 'What is the cost of a round-trip ticket?', a: '$22' }
                ],
                createdAt: '2025-02-05'
            },

            // ====== 略读训练文章（中等长度，适合获取主旨）======
            {
                id: 'timed_skim_001',
                title: 'The Benefits of Morning Exercise',
                difficulty: 'B1',
                type: 'skim',
                wordCount: 180,
                content: 'Exercising in the morning has become increasingly popular among health enthusiasts, and scientific research supports this trend with compelling evidence.\n\nFirst, morning exercise boosts metabolism for the entire day. When you exercise early, your body continues to burn calories at an elevated rate even after your workout ends. This phenomenon, known as excess post-exercise oxygen consumption (EPOC), means that a morning run can keep your metabolism working harder throughout the day compared to exercising in the evening.\n\nSecond, morning workouts improve mental clarity and focus. Physical activity increases blood flow to the brain, delivering oxygen and nutrients that enhance cognitive function. Many people report feeling more alert and productive at work when they exercise before starting their day.\n\nThird, establishing a morning exercise routine builds consistency. Life\'s unexpected events—overtime work, social gatherings, family obligations—often interfere with evening workout plans. Morning exercisers complete their routine before these distractions can arise.\n\nFinally, morning exposure to natural sunlight helps regulate your circadian rhythm. This internal body clock controls sleep-wake cycles, hormone production, and energy levels. Exercising outdoors in the morning sunlight can improve sleep quality the following night.\n\nWhile any exercise is better than none, the unique advantages of morning physical activity make it worth considering for anyone looking to optimize their health and daily performance.',
                summary: '晨练对代谢、精神集中、习惯养成和生物钟调节的益处。',
                questions: [
                    { q: 'What is EPOC?', a: 'Excess post-exercise oxygen consumption' },
                    { q: 'Why does morning exercise help consistency?', a: 'Distractions happen later in the day' }
                ],
                createdAt: '2025-03-10'
            },
            {
                id: 'timed_skim_002',
                title: 'The Rise of Remote Work',
                difficulty: 'B1',
                type: 'skim',
                wordCount: 200,
                content: 'Remote work has transformed from a rare perk into a mainstream employment model, fundamentally changing how millions of people approach their professional lives.\n\nThe shift began gradually but accelerated dramatically during the global pandemic of 2020. Companies that had previously resisted remote work were forced to adopt it virtually overnight. What many discovered was surprising: productivity did not collapse as feared—in many cases, it actually improved.\n\nEmployees reported numerous benefits including eliminated commute time, greater schedule flexibility, improved work-life balance, and the ability to design personalized work environments. Surveys consistently show that remote workers experience higher job satisfaction than their office-based counterparts.\n\nHowever, remote work also presents challenges. Some workers struggle with isolation and loneliness. Others find it difficult to separate work time from personal time when their home serves as both living space and office. Communication can suffer without face-to-face interaction, and building relationships with colleagues requires more intentional effort.\n\nLooking forward, most experts predict a hybrid model will dominate. Companies are redesigning offices to serve as collaboration hubs rather than daily workstations. Employees will split their time between home and office based on task requirements and personal preferences.\n\nThe future of work is not about choosing between office and home—it is about creating flexible systems that accommodate diverse needs while maintaining organizational effectiveness.',
                summary: '远程工作的兴起、利弊分析及未来混合办公模式的展望。',
                questions: [
                    { q: 'What accelerated remote work adoption?', a: 'The global pandemic of 2020' },
                    { q: 'What model do experts predict for the future?', a: 'Hybrid model' }
                ],
                createdAt: '2025-04-01'
            },

            // ====== 速度测试文章（标准长度，用于WPM计算）======
            {
                id: 'timed_speed_001',
                title: 'Ocean Ecosystems',
                difficulty: 'B1',
                type: 'speed',
                wordCount: 250,
                content: 'Oceans cover approximately seventy-one percent of Earth\'s surface and contain ninety-seven percent of the planet\'s water. Despite their vastness, oceans remain largely unexplored—scientists estimate that we have studied less than twenty percent of the marine environment.\n\nMarine ecosystems are incredibly diverse. Coral reefs, often called "rainforests of the sea," support thousands of species despite covering less than one percent of the ocean floor. These colorful underwater structures form through the calcium carbonate secretions of tiny coral polyps over thousands of years. Unfortunately, rising ocean temperatures and acidification threaten reef survival worldwide.\n\nThe open ocean, or pelagic zone, hosts different communities organized by depth. Sunlight penetrates only the upper two hundred meters, creating the euphotic zone where photosynthesis occurs. Below this lies the twilight zone where light fades and bioluminescent creatures produce their own glow. The deepest regions—the abyssal and hadal zones—remain in perpetual darkness under crushing pressure, yet life persists even here through remarkable adaptations.\n\nOcean currents function like a global conveyor belt, distributing heat, nutrients, and organisms across the planet. The Gulf Stream alone carries warm tropical water northward, moderating European climates far more than latitude alone would predict. Disruptions to these current patterns could have dramatic consequences for weather systems worldwide.\n\nHuman activities have profoundly impacted ocean health. Overfishing has depleted fish populations by more than seventy percent since the 1950s. Plastic pollution accumulates in massive gyres, with microplastics now found in organisms from plankton to whales. Agricultural runoff creates dead zones where oxygen levels fall too low to support most marine life.\n\nConservation efforts offer hope. Marine protected areas now cover about eight percent of the ocean, though scientists recommend protecting at least thirty percent. International agreements aim to reduce plastic waste and regulate fishing practices. Individual actions—including sustainable seafood choices and reduced plastic consumption—contribute to collective impact.\n\nUnderstanding and protecting our oceans is not merely an environmental concern; it is essential for human survival. Every second breath we take comes from oxygen produced by marine phytoplankton. The fate of the oceans is inseparable from our own.',
                questions: [],
                createdAt: '2025-05-01'
            },
            {
                id: 'timed_speed_002',
                title: 'Digital Literacy in Modern Society',
                difficulty: 'B2',
                type: 'speed',
                wordCount: 280,
                content: 'Digital literacy has emerged as a fundamental skill requirement in the twenty-first century, comparable in importance to traditional reading and writing abilities. As technology permeates every aspect of daily life, the ability to navigate, evaluate, and create digital content determines access to opportunity.\n\nAt its core, digital literacy encompasses several interconnected competencies. Functional skills include operating devices, using software applications, and navigating online platforms. Critical evaluation involves assessing the credibility of information sources, recognizing misinformation, and understanding how algorithms shape what we see online. Creative capacity means producing digital content effectively, whether through writing, multimedia creation, or coding.\n\nThe digital divide remains a significant concern. While internet access has expanded globally, quality of access varies enormously. Rural areas often lack reliable high-speed connections. Older adults may struggle with interfaces designed for younger users. Economic barriers prevent many households from owning adequate devices. These disparities translate directly into educational and economic disadvantages.\n\nEducational systems worldwide are adapting curricula to address digital literacy needs. Computer science is becoming mandatory in primary schools in many countries. Media literacy programs teach students to identify fake news and understand data privacy concepts. However, curriculum changes cannot keep pace with technological evolution, creating ongoing challenges for educators.\n\nIn the workplace, digital literacy increasingly determines employability. Basic computer proficiency is expected across nearly all industries. Advanced skills in data analysis, digital marketing, and software development command premium salaries. Workers lacking digital skills face growing obsolescence as automation transforms traditional roles.\n\nPrivacy and security awareness represent crucial components of digital literacy. Understanding how personal data is collected, used, and shared enables informed decisions about online behavior. Recognizing phishing attempts, using strong passwords, and managing privacy settings protect individuals from fraud and identity theft.\n\nThe path forward requires coordinated effort. Governments must invest in infrastructure and education. Technology companies should prioritize accessible design and ethical practices. Individuals bear responsibility for continuous learning in a rapidly evolving landscape. Digital literacy is not a destination but a lifelong journey of adaptation and growth.',
                questions: [],
                createdAt: '2025-06-01'
            }
        ];
    }

    // ==================== 工具函数 ====================

    /**
     * 生成唯一ID
     * @private
     * @returns {string}
     */
    function _generateId() {
        return 'rt_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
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
     * 格式化时间显示 (MM:SS)
     * @private
     * @param {number} seconds
     * @returns {string}
     */
    function _formatTime(seconds) {
        if (!seconds || seconds < 0) seconds = 0;
        var mins = Math.floor(seconds / 60);
        var secs = Math.floor(seconds % 60);
        return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    }

    /**
     * 计算阅读速度(WPM)
     * @private
     * @param {number} words - 已读词数
     * @param {number} elapsedSeconds - 已用秒数
     * @returns {number}
     */
    function _calculateWPM(words, elapsedSeconds) {
        if (!elapsedSeconds || elapsedSeconds <= 0) return 0;
        var minutes = elapsedSeconds / 60;
        return Math.round(words / minutes);
    }

    /**
     * 获取WPM等级评定
     * @private
     * @param {number} wpm - 每分钟词数
     * @returns {Object} 等级信息
     */
    function _getWPMLevel(wpm) {
        if (wpm < _config.wpmBeginner) {
            return { level: 'beginner', name: '初学', color: '#4CAF50', nextTarget: _config.wpmBeginner };
        } else if (wpm < _config.wpmIntermediate) {
            return { level: 'intermediate', name: '入门', color: '#8BC34A', nextTarget: _config.wpmIntermediate };
        } else if (wpm < _config.wpmAdvanced) {
            return { level: 'advanced', name: '中级', color: '#FF9800', nextTarget: _config.wpmAdvanced };
        } else if (wpm < _config.wpmExpert) {
            return { level: 'expert', name: '高级', color: '#FF5722', nextTarget: _config.wpmExpert };
        } else {
            return { level: 'master', name: '精通', color: '#9C27B0', nextTarget: null };
        }
    }

    /**
     * 获取难度信息
     * @private
     * @param {string} diff
     * @returns {Object}
     */
    function _getDifficultyInfo(diff) {
        var info = {
            'A1': { name: '入门 A1', color: '#4CAF50' },
            'A2': { name: '基础 A2', color: '#8BC34A' },
            'B1': { name: '中级 B1', color: '#FF9800' },
            'B2': { name: '中高级 B2', color: '#FF5722' },
            'C1': { name: '高级 C1', color: '#9C27B0' }
        };
        return info[diff] || { name: '未知', color: '#9E9E9E' };
    }

    /**
     * 根据历史表现自适应调整难度
     * @private
     * @returns {string} 推荐的难度等级
     */
    function _adaptDifficulty() {
        if (_history.length < 3) return _state.difficulty;

        // 取最近3次同模式的成绩
        var recentScores = [];
        for (var i = 0; i < _history.length && recentScores.length < 3; i++) {
            if (_history[i].mode === _state.mode) {
                recentScores.push(_history[i].wpm);
            }
        }

        if (recentScores.length < 3) return _state.difficulty;

        // 计算平均WPM
        var sum = 0;
        for (var j = 0; j < recentScores.length; j++) {
            sum += recentScores[j];
        }
        var avgWPM = sum / recentScores.length;

        // 根据平均WPM调整难度
        if (avgWPM > _config.wpmExpert) {
            var levels = ['A1', 'A2', 'B1', 'B2', 'C1'];
            var currentIndex = levels.indexOf(_state.difficulty);
            if (currentIndex < levels.length - 1) {
                return levels[currentIndex + 1];
            }
        } else if (avgWPM < _config.wpmBeginner) {
            var levels2 = ['A1', 'A2', 'B1', 'B2', 'C1'];
            var currentIndex2 = levels2.indexOf(_state.difficulty);
            if (currentIndex2 > 0) {
                return levels2[currentIndex2 - 1];
            }
        }

        return _state.difficulty;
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
            console.warn('ReadingTimed: 保存失败 - ' + key);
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
     * 加载历史记录
     * @private
     */
    function _loadHistory() {
        var saved = _loadFromStorage('history');
        if (saved && Array.isArray(saved)) {
            _history = saved;
        }
    }

    /**
     * 保存训练结果到历史记录
     * @private
     */
    function _saveResult() {
        var result = {
            id: _generateId(),
            mode: _state.mode,
            articleId: _state.currentArticle ? _state.currentArticle.id : '',
            title: _state.currentArticle ? _state.currentArticle.title : '',
            difficulty: _state.difficulty,
            wpm: _calculateWPM(_state.wordsRead, _state.elapsedTime),
            totalWords: _state.totalWords,
            wordsRead: _state.wordsRead,
            elapsedTime: _state.elapsedTime,
            accuracy: _state.mode === 'scan' ? _state.scanAccuracy : null,
            completed: _state.wordsRead >= _state.totalWords,
            timestamp: new Date().toISOString()
        };

        _history.unshift(result);

        // 限制最大记录数
        if (_history.length > _config.maxHistoryRecords) {
            _history = _history.slice(0, _config.maxHistoryRecords);
        }

        _saveToStorage('history', _history);
        return result;
    }

    // ==================== DOM 渲染方法 ====================

    /**
     * 渲染主界面
     * @private
     */
    function _renderContainer() {
        if (!_container) return;

        _container.innerHTML =
            '<div class="rt-header">' +
                '<h2 class="rt-title">阅读速度训练</h2>' +
                '<div class="rt-mode-tabs">' +
                    '<button class="rt-tab rt-tab-active" data-mode="speed">速度测试</button>' +
                    '<button class="rt-tab" data-mode="scan">扫读训练</button>' +
                    '<button class="rt-tab" data-mode="skim">略读训练</button>' +
                '</div>' +
            '</div>' +

            '<div class="rt-controls">' +
                '<div class="rt-control-group">' +
                    '<label>难度级别:</label>' +
                    '<select id="rt-difficulty-select" class="rt-select">' +
                        '<option value="A1">A1 入门</option>' +
                        '<option value="A2">A2 基础</option>' +
                        '<option value="B1" selected>B1 中级</option>' +
                        '<option value="B2">B2 中高级</option>' +
                        '<option value="C1">C1 高级</option>' +
                    '</select>' +
                '</div>' +
                '<div class="rt-control-group">' +
                    '<label>时间限制:</label>' +
                    '<select id="rt-time-select" class="rt-select">' +
                        '<option value="60">1 分钟</option>' +
                        '<option value="120" selected>2 分钟</option>' +
                        '<option value="180">3 分钟</option>' +
                        '<option value="300">5 分钟</option>' +
                        '<option value="0">不限时</option>' +
                    '</select>' +
                '</div>' +
                '<div class="rt-control-group rt-control-actions">' +
                    '<button id="rt-btn-start" class="rt-btn rt-btn-primary">开始训练</button>' +
                    '<button id="rt-btn-history" class="rt-btn rt-btn-secondary">历史记录</button>' +
                '</div>' +
            '</div>' +

            '<div id="rt-training-area" class="rt-training-area"></div>' +

            '<div id="rt-result-panel" class="rt-result-panel" style="display:none;"></div>';

        _bindEvents();
    }

    /**
     * 渲染待机/选择界面
     * @private
     */
    function _renderStandby() {
        var area = _getElement('rt-training-area');
        if (!area) return;

        var modeNames = { 'speed': '速度测试', 'scan': '扫读训练', 'skim': '略读训练' };
        var modeDesc = {
            'speed': '在限定时间内尽可能多地阅读，系统将计算你的阅读速度(WPM)。',
            'scan': '快速浏览文章，在规定时间内找到并回答关键信息问题。',
            'skim': '快速阅读文章，抓住主要观点和大意，不纠结细节。'
        };

        area.innerHTML =
            '<div class="rt-standby">' +
                '<div class="rt-standby-icon">&#9202;</div>' +
                '<h3>' + (_state.mode ? modeNames[_state.mode] : '选择训练模式') + '</h3>' +
                '<p class="rt-standby-desc">' + (_state.mode ? modeDesc[_state.mode] : '') + '</p>' +
                '<p class="rt-standby-hint">点击"开始训练"按钮开始</p>' +
            '</div>';
    }

    /**
     * 渲染进行中的训练界面
     * @private
     */
    function _renderActiveTraining() {
        var area = _getElement('rt-training-area');
        if (!area || !_state.currentArticle) return;

        var timeDisplay = _state.timeLimit > 0 ?
            _formatTime(Math.max(0, _state.timeLimit - _state.elapsedTime)) :
            _formatTime(_state.elapsedTime);

        var wpm = _calculateWPM(_state.wordsRead, _state.elapsedTime);
        var progress = _state.totalWords > 0 ?
            Math.min(100, Math.round((_state.wordsRead / _state.totalWords) * 100)) : 0;

        var html =
            '<div class="rt-timer-bar">' +
                '<div class="rt-timer-display">' + timeDisplay + '</div>' +
                '<div class="rt-stats-inline">' +
                    '<span>WPM: <strong>' + wpm + '</strong></span>' +
                    '<span>进度: ' + progress + '%</span>' +
                '</div>' +
            '</div>' +
            '<div class="rt-progress-track"><div class="rt-progress-fill" style="width:' + progress + '%;"></div></div>';

        // 扫读模式显示问题面板
        if (_state.mode === 'scan' && _state.currentArticle.questions) {
            html += '<div class="rt-scan-questions">';
            for (var i = 0; i < _state.currentArticle.questions.length; i++) {
                var q = _state.currentArticle.questions[i];
                html +=
                    '<div class="rt-question-item">' +
                        '<p class="rt-q-text">' + (i + 1) + '. ' + q.q + '</p>' +
                        '<input type="text" class="rt-q-input" data-q-index="' + i + '" placeholder="输入答案..."/>' +
                    '</div>';
            }
            html += '</div>';
        }

        // 文章内容区域
        html += '<div id="rt-article-content" class="rt-article-content">' +
            '<h3 class="rt-art-title">' + _state.currentArticle.title + '</h3>' +
            '<div class="rt-art-body">' + _escapeHtml(_state.currentArticle.content) + '</div>' +
            '</div>';

        // 操作按钮
        html += '<div class="rt-training-actions">' +
            '<button id="rt-btn-finish" class="rt-btn rt-btn-primary">完成阅读</button>' +
            '<button id="rt-btn-cancel" class="rt-btn rt-btn-secondary">取消</button>' +
            '</div>';

        area.innerHTML = html;

        // 绑定训练中的事件
        _bindTrainingEvents();
    }

    /**
     * 渲染结果面板
     * @private
     * @param {Object} result - 训练结果数据
     */
    function _renderResult(result) {
        var panel = _getElement('rt-result-panel');
        if (!panel) return;

        var wpmLevel = _getWPMLevel(result.wpm);
        var modeNames = { 'speed': '速度测试', 'scan': '扫读训练', 'skim': '略读训练' };

        panel.style.display = 'block';
        panel.innerHTML =
            '<div class="rt-result-card">' +
                '<h3 class="rt-result-title">训练完成!</h3>' +
                '<div class="rt-result-metrics">' +
                    '<div class="rt-metric">' +
                        '<span class="rt-metric-value" style="color:' + wpmLevel.color + ';">' + result.wpm + '</span>' +
                        '<span class="rt-metric-label">词/分钟 (WPM)</span>' +
                    '</div>' +
                    '<div class="rt-metric">' +
                        '<span class="rt-metric-value">' + _formatTime(result.elapsedTime) + '</span>' +
                        '<span class="rt-metric-label">用时</span>' +
                    '</div>' +
                    '<div class="rt-metric">' +
                        '<span class="rt-metric-value">' + result.wordsRead + '/' + result.totalWords + '</span>' +
                        '<span class="rt-metric-label">已读/总词数</span>' +
                    '</div>' +
                '</div>' +
                '<div class="rt-level-badge" style="background:' + wpmLevel.color + '20;border-color:' + wpmLevel.color + ';">' +
                    '等级: <strong style="color:' + wpmLevel.color + ';">' + wpmLevel.name + '</strong>' +
                    (wpmLevel.nextTarget ? ' | 下一个目标: ' + wpmLevel.nextTarget + ' WPM' : '') +
                '</div>' +
                '<div class="rt-result-info">' +
                    '<p>模式: ' + (modeNames[result.mode] || result.mode) + '</p>' +
                    '<p>文章: ' + (result.title || '-') + '</p>' +
                    '<p>难度: ' + result.difficulty + '</p>' +
                '</div>' +
                '<div class="rt-result-actions">' +
                    '<button id="rt-btn-retry" class="rt-btn rt-btn-primary">再来一次</button>' +
                    '<button id="rt-btn-next" class="rt-btn rt-btn-secondary">下一篇</button>' +
                    '<button id="rt-btn-close-result" class="rt-btn rt-btn-secondary">关闭</button>' +
                '</div>' +
            '</div>';

        // 绑定结果面板事件
        var retryBtn = _getElement('rt-btn-retry');
        var nextBtn = _getElement('rt-btn-next');
        var closeBtn = _getElement('rt-btn-close-result');

        if (retryBtn) retryBtn.addEventListener('click', function() { startTraining(); });
        if (nextBtn) nextBtn.addEventListener('click', function() { startTraining(true); });
        if (closeBtn) closeBtn.addEventListener('click', function() { panel.style.display = 'none'; _renderStandby(); });
    }

    /**
     * 渲染历史记录面板
     * @private
     */
    function _renderHistoryPanel() {
        var area = _getElement('rt-training-area');
        if (!area) return;

        if (_history.length === 0) {
            area.innerHTML = '<div class="rt-empty"><p>暂无训练记录</p><p>完成训练后将自动保存成绩</p></div>';
            return;
        }

        var modeNames = { 'speed': '速度测试', 'scan': '扫读', 'skim': '略读' };
        var html = '<div class="rt-history-list"><h3>训练历史 (' + _history.length + '条)</h3>';

        // 计算统计数据
        var totalSessions = _history.length;
        var avgWPM = 0;
        var bestWPM = 0;
        for (var i = 0; i < _history.length; i++) {
            avgWPM += _history[i].wpm;
            if (_history[i].wpm > bestWPM) bestWPM = _history[i].wpm;
        }
        avgWPM = Math.round(avgWPM / _history.length);

        html += '<div class="rt-history-summary">' +
            '<span>总训练次数: ' + totalSessions + '</span>' +
            '<span>平均WPM: ' + avgWPM + '</span>' +
            '<span>最高WPM: ' + bestWPM + '</span>' +
            '</div>';

        // 显示最近20条记录
        var displayCount = Math.min(20, _history.length);
        html += '<table class="rt-history-table"><thead><tr>' +
            '<th>#</th><th>模式</th><th>文章</th><th>WPM</th><th>用时</th><th>进度</th><th>日期</th>' +
            '</tr></thead><tbody>';

        for (var j = 0; j < displayCount; j++) {
            var r = _history[j];
            var date = new Date(r.timestamp);
            var dateStr = date.getMonth() + 1 + '/' + date.getDate();

            html += '<tr>' +
                '<td>' + (j + 1) + '</td>' +
                '<td>' + (modeNames[r.mode] || r.mode) + '</td>' +
                '<td>' + (r.title || '-').substring(0, 15) + '</td>' +
                '<td><strong>' + r.wpm + '</strong></td>' +
                '<td>' + _formatTime(r.elapsedTime) + '</td>' +
                '<td>' + Math.round((r.wordsRead / r.totalWords) * 100) + '%</td>' +
                '<td>' + dateStr + '</td>' +
                '</tr>';
        }

        html += '</tbody></table></div>';
        area.innerHTML = html;
    }

    /**
     * HTML转义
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

    // ==================== 事件处理 ====================

    /**
     * 绑定主界面事件
     * @private
     */
    function _bindEvents() {
        // 模式切换标签
        var tabs = _container.querySelectorAll('.rt-tab');
        for (var i = 0; i < tabs.length; i++) {
            tabs[i].addEventListener('click', _handleModeChange);
        }

        // 控制按钮
        var startBtn = _getElement('rt-btn-start');
        var historyBtn = _getElement('rt-btn-history');

        if (startBtn) startBtn.addEventListener('click', function() { startTraining(); });
        if (historyBtn) historyBtn.addEventListener('click', _renderHistoryPanel);
    }

    /**
     * 绑定训练进行中的事件
     * @private
     */
    function _bindTrainingEvents() {
        var finishBtn = _getElement('rt-btn-finish');
        var cancelBtn = _getElement('rt-btn-cancel');

        if (finishBtn) finishBtn.addEventListener('click, finishTraining');
        if (cancelBtn) cancelBtn.addEventListener('click', cancelTraining);
    }

    /**
     * 处理模式切换
     * @private
     * @param {Event} e
     */
    function _handleModeChange(e) {
        var mode = e.target.getAttribute('data-mode');
        if (!mode) return;

        _state.mode = mode;

        // 更新标签激活状态
        var tabs = _container.querySelectorAll('.rt-tab');
        for (var i = 0; i < tabs.length; i++) {
            if (tabs[i].getAttribute('data-mode') === mode) {
                tabs[i].classList.add('rt-tab-active');
            } else {
                tabs[i].classList.remove('rt-tab-active');
            }
        }

        // 根据模式调整默认时限
        var timeSelect = _getElement('rt-time-select');
        if (timeSelect) {
            switch (mode) {
                case 'scan': timeSelect.value = String(_config.scanTimeLimit); break;
                case 'skim': timeSelect.value = String(_config.skimTimeLimit); break;
                default: timeSelect.value = String(_config.defaultTimeLimit); break;
            }
        }

        _renderStandby();
    }

    // ==================== 训练控制逻辑 ====================

    /**
     * 开始训练
     * @public
     * @param {boolean} [nextArticle=false] - 是否使用下一篇文章
     */
    function startTraining(nextArticle) {
        // 清除之前的定时器
        stopTraining();

        // 获取配置
        var diffSelect = _getElement('rt-difficulty-select');
        var timeSelect = _getElement('rt-time-select');

        _state.difficulty = diffSelect ? diffSelect.value : 'B1';
        _state.timeLimit = timeSelect ? parseInt(timeSelect.value, 10) : _config.defaultTimeLimit;

        // 选择文章
        var filteredArticles = [];
        for (var i = 0; i < _articles.length; i++) {
            if (_articles[i].difficulty === _state.difficulty ||
                _articles[i].type === _state.mode) {
                filteredArticles.push(_articles[i]);
            }
        }

        if (filteredArticles.length === 0) {
            filteredArticles = _articles.slice();
        }

        // 如果要求下一篇文章，尝试找不同的
        if (nextArticle && _state.currentArticle) {
            var others = [];
            for (var j = 0; j < filteredArticles.length; j++) {
                if (filteredArticles[j].id !== _state.currentArticle.id) {
                    others.push(filteredArticles[j]);
                }
            }
            if (others.length > 0) filteredArticles = others;
        }

        // 随机或顺序选择
        var articleIndex = nextArticle ?
            Math.floor(Math.random() * filteredArticles.length) :
            Math.floor(Math.random() * filteredArticles.length);

        _state.currentArticle = filteredArticles[articleIndex];
        _state.totalWords = _state.currentArticle.wordCount;
        _state.wordsRead = 0;
        _state.elapsedTime = 0;
        _state.isActive = true;
        _state.startTime = Date.now();
        _state.scanAccuracy = 0;

        // 渲染训练界面
        _renderActiveTraining();

        // 启动计时器
        _state.timerInterval = setInterval(function() {
            _tick();
        }, 1000);

        // 启动更新循环
        _updateTimer = setInterval(function() {
            _updateReadingProgress();
        }, 500);
    }

    /**
     * 计时器每秒回调
     * @private
     */
    function _tick() {
        if (!_state.isActive) return;

        _state.elapsedTime++;

        // 检查是否超时
        if (_state.timeLimit > 0 && _state.elapsedTime >= _state.timeLimit) {
            finishTraining();
            return;
        }

        // 更新显示
        _updateTimerDisplay();
    }

    /**
     * 更新计时器显示
     * @private
     */
    function _updateTimerDisplay() {
        var timerEl = _container.querySelector('.rt-timer-display');
        if (!timerEl) return;

        if (_state.timeLimit > 0) {
            var remaining = Math.max(0, _state.timeLimit - _state.elapsedTime);
            timerEl.textContent = _formatTime(remaining);
            // 时间不足10秒时变红警告
            if (remaining <= 10) {
                timerEl.classList.add('rt-timer-warning');
            } else {
                timerEl.classList.remove('rt-timer-warning');
            }
        } else {
            timerEl.textContent = _formatTime(_state.elapsedTime);
        }
    }

    /**
     * 更新阅读进度（基于滚动位置估算已读词数）
     * @private
     */
    function _updateReadingProgress() {
        if (!_state.isActive || !_state.currentArticle) return;

        var contentEl = _getElement('rt-article-content');
        if (!contentEl) return;

        var scrollTop = contentEl.scrollTop;
        var scrollHeight = contentEl.scrollHeight - contentEl.clientHeight;

        if (scrollHeight > 0) {
            var ratio = Math.min(1, scrollTop / scrollHeight);
            _state.wordsRead = Math.round(_state.totalWords * ratio);
        }

        // 更新内联统计
        var statsEl = _container.querySelector('.rt-stats-inline');
        if (statsEl) {
            var wpm = _calculateWPM(_state.wordsRead, _state.elapsedTime);
            var progress = _state.totalWords > 0 ?
                Math.round((_state.wordsRead / _state.totalWords) * 100) : 0;
            statsEl.innerHTML =
                '<span>WPM: <strong>' + wpm + '</strong></span>' +
                '<span>进度: ' + progress + '%</span>';
        }

        // 更新进度条
        var fillEl = _container.querySelector('.rt-progress-fill');
        if (fillEl) {
            var prog = _state.totalWords > 0 ?
                Math.min(100, Math.round((_state.wordsRead / _state.totalWords) * 100)) : 0;
            fillEl.style.width = prog + '%';
        }
    }

    /**
     * 完成训练
     * @public
     */
    function finishTraining() {
        if (!_state.isActive) return;

        stopTraining();

        // 收集扫读答案（如果有）
        if (_state.mode === 'scan') {
            _collectScanAnswers();
        }

        // 保存结果
        var result = _saveResult();

        // 显示结果
        _renderResult(result);
    }

    /**
     * 取消训练
     * @public
     */
    function cancelTraining() {
        stopTraining();
        _renderStandby();
    }

    /**
     * 停止训练定时器
     * @public
     */
    function stopTraining() {
        _state.isActive = false;

        if (_state.timerInterval) {
            clearInterval(_state.timerInterval);
            _state.timerInterval = null;
        }
        if (_updateTimer) {
            clearInterval(_updateTimer);
            _updateTimer = null;
        }
    }

    /**
     * 收集扫读训练的答案并计算准确率
     * @private
     */
    function _collectScanAnswers() {
        if (!_state.currentArticle || !_state.currentArticle.questions) return;

        var inputs = _container.querySelectorAll('.rt-q-input');
        var correct = 0;
        var total = _state.currentArticle.questions.length;

        for (var i = 0; i < inputs.length; i++) {
            var qIndex = parseInt(inputs[i].getAttribute('data-q-index'), 10);
            var userAnswer = inputs[i].value.trim().toLowerCase();
            var correctAnswer = _state.currentArticle.questions[qIndex].a.toLowerCase();

            // 简单匹配检查
            if (userAnswer && correctAnswer.indexOf(userAnswer) !== -1 ||
                userAnswer.indexOf(correctAnswer) !== -1 ||
                userAnswer === correctAnswer) {
                correct++;
                inputs[i].classList.add('rt-answer-correct');
            } else if (userAnswer.length > 0) {
                inputs[i].classList.add('rt-answer-wrong');
            }
        }

        _state.scanAccuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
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
            console.error('ReadingTimed: 找不到容器 #' + _config.containerId);
            return false;
        }

        _initArticles();
        _loadHistory();

        _renderContainer();
        _renderStandby();

        console.log('ReadingTimed: 模块初始化完成');
        return true;
    }

    /**
     * 获取当前训练状态
     * @public
     * @returns {Object}
     */
    function getState() {
        return {
            mode: _state.mode,
            isActive: _state.isActive,
            elapsedTime: _state.elapsedTime,
            wordsRead: _state.wordsRead,
            wpm: _calculateWPM(_state.wordsRead, _state.elapsedTime),
            difficulty: _state.difficulty
        };
    }

    /**
     * 获取历史记录
     * @public
     * @returns {Array}
     */
    function getHistory() {
        return _history.slice();
    }

    /**
     * 获取历史图表数据（用于绘制趋势图）
     * @public
     * @param {string} [mode] - 过滤模式，不传则返回全部
     * @returns {Array} 图表数据点数组 [{date, wpm, mode}]
     */
    function getChartData(mode) {
        var data = mode ? _history.filter(function(r) { return r.mode === mode; }) : _history.slice();
        return data.map(function(r) {
            return {
                date: r.timestamp,
                wpm: r.wpm,
                mode: r.mode,
                difficulty: r.difficulty
            };
        }).reverse(); // 按时间正序排列
    }

    /**
     * 获取统计摘要
     * @public
     * @returns {Object}
     */
    function getStatsSummary() {
        if (_history.length === 0) {
            return { totalSessions: 0, avgWPM: 0, bestWPM: 0, currentLevel: '-' };
        }

        var sum = 0;
        var best = 0;
        for (var i = 0; i < _history.length; i++) {
            sum += _history[i].wpm;
            if (_history[i].wpm > best) best = _history[i].wpm;
        }

        var avg = Math.round(sum / _history.length);
        var levelInfo = _getWPMLevel(avg);

        return {
            totalSessions: _history.length,
            avgWPM: avg,
            bestWPM: best,
            currentLevel: levelInfo.name
        };
    }

    /**
     * 清空历史记录
     * @public
     */
    function clearHistory() {
        _history = [];
        _saveToStorage('history', []);
    }

    /**
     * 设置训练模式
     * @public
     * @param {string} mode - 'speed'|'scan'|'skim'
     */
    function setMode(mode) {
        var validModes = ['speed', 'scan', 'skim'];
        if (validModes.indexOf(mode) !== -1) {
            _state.mode = mode;
            // 更新UI标签
            var tabs = _container.querySelectorAll('.rt-tab');
            for (var i = 0; i < tabs.length; i++) {
                if (tabs[i].getAttribute('data-mode') === mode) {
                    tabs[i].classList.add('rt-tab-active');
                } else {
                    tabs[i].classList.remove('rt-tab-active');
                }
            }
            _renderStandby();
        }
    }

    /**
     * 销毁模块
     * @public
     */
    function destroy() {
        stopTraining();
        if (_container) _container.innerHTML = '';
        console.log('ReadingTimed: 模块已销毁');
    }

    // ==================== 返回公开API ====================

    return {
        init: init,
        startTraining: startTraining,
        finishTraining: finishTraining,
        cancelTraining: cancelTraining,
        stopTraining: stopTraining,
        getState: getState,
        getHistory: getHistory,
        getChartData: getChartData,
        getStatsSummary: getStatsSummary,
        clearHistory: clearHistory,
        setMode: setMode,
        destroy: destroy
    };

})();
