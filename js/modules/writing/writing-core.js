/**
 * 写作核心模块 (Writing Core Module)
 *
 * 功能概述：
 * - 写作题目库管理（按类型：记叙文/议论文/书信/图表描述）
 * - 写作会话管理（开始、保存、提交）
 * - 自动保存（防丢失，每30秒自动保存草稿）
 * - 字数统计
 * - 写作时间跟踪
 * - 写作历史记录
 * - 草稿管理（多个草稿）
 * - 提交到后端 AI 批改接口
 *
 * 依赖：无外部依赖，纯原生 JavaScript 实现
 * 兼容性：ES5，支持 IE9+ 及现代浏览器
 *
 * @module WritingCore
 * @author English Learning Platform
 * @version 1.0.0
 */
var WritingCore = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 当前激活的写作会话 */
    var _currentSession = null;

    /** 所有草稿列表 */
    var _drafts = [];

    /** 写作历史记录 */
    var _history = [];

    /** 自动保存定时器引用 */
    var _autoSaveTimer = null;

    /** 自动保存间隔（毫秒），默认30秒 */
    var _autoSaveInterval = 30000;

    /** 字数统计回调函数 */
    var _wordCountCallback = null;

    /** 时间跟踪计时器 */
    var _timeTracker = {
        startTime: null,
        elapsed: 0,
        timerId: null,
        isRunning: false
    };

    /** 配置项 */
    var _config = {
        apiEndpoint: '/api/writing/submit',
        autoSaveEnabled: true,
        maxDraftCount: 20,
        maxHistoryCount: 50,
        storagePrefix: 'writing_core_'
    };

    /* ======================== 题目库数据 ======================== */

    /**
     * 内置写作题目库
     * 按类型分类：narrative(记叙文)、argumentative(议论文)、letter(书信)、chart(图表描述)
     */
    var _topicBank = [
        // ---- 记叙文 ----
        {
            id: 't001',
            type: 'narrative',
            typeName: '记叙文',
            title: 'A Memorable Day',
            description: '描述你印象最深刻的一天，包括时间、地点、人物和事件。',
            wordLimit: { min: 200, max: 400 },
            difficulty: 'medium',
            tags: ['生活', '回忆', '个人经历'],
            hints: ['使用过去时态描述事件', '注意时间顺序的衔接', '加入感官描写使文章生动']
        },
        {
            id: 't002',
            type: 'narrative',
            typeName: '记叙文',
            title: 'The Journey That Changed Me',
            description: '写一次改变你看法或态度的旅行经历。',
            wordLimit: { min: 250, max: 450 },
            difficulty: 'hard',
            tags: ['旅行', '成长', '感悟'],
            hints: ['对比旅行前后的变化', '使用具体的细节支撑观点', '结尾升华主题']
        },
        {
            id: 't003',
            type: 'narrative',
            typeName: '记叙文',
            title: 'An Unexpected Friendship',
            description: '讲述一段意料之外的友谊是如何开始的。',
            wordLimit: { min: 200, max: 350 },
            difficulty: 'easy',
            tags: ['友谊', '人际交往', '故事'],
            hints: ['设置悬念开头', '描写初次见面的场景', '突出友谊的特殊之处']
        },

        // ---- 议论文 ----
        {
            id: 't004',
            type: 'argumentative',
            typeName: '议论文',
            title: 'Should Students Use Smartphones in Class?',
            description: '讨论学生是否应该在课堂上使用智能手机，给出你的观点和理由。',
            wordLimit: { min: 300, max: 500 },
            difficulty: 'medium',
            tags: ['教育', '科技', '社会热点'],
            hints: ['明确表明立场', '使用论据和例证支撑观点', '承认反方观点并反驳']
        },
        {
            id: 't005',
            type: 'argumentative',
            typeName: '议论文',
            title: 'Online Learning vs Traditional Classroom',
            description: '比较在线学习和传统课堂学习的优缺点，并给出你的偏好。',
            wordLimit: { min: 300, max: 500 },
            difficulty: 'hard',
            tags: ['教育', '科技', '对比'],
            hints: ['使用对比结构', '从多个角度分析', '结论要平衡客观']
        },
        {
            id: 't006',
            type: 'argumentative',
            typeName: '议论文',
            title: 'The Impact of Social Media on Youth',
            description: '分析社交媒体对年轻人的影响，讨论其利弊。',
            wordLimit: { min: 350, max: 550 },
            difficulty: 'hard',
            tags: ['社会', '媒体', '青年'],
            hints: ['分点论述利弊', '引用数据或研究', '提出建设性建议']
        },
        {
            id: 't007',
            type: 'argumentative',
            typeName: '议论文',
            title: 'Is Money the Measure of Success?',
            description: '探讨金钱是否是衡量成功的唯一标准。',
            wordLimit: { min: 250, max: 450 },
            difficulty: 'medium',
            tags: ['价值观', '成功', '人生'],
            hints: ['定义"成功"的多重含义', '举例说明不同类型的成功', '表达个人价值观']
        },

        // ---- 书信 ----
        {
            id: 't008',
            type: 'letter',
            typeName: '书信',
            title: 'Letter to a Friend About Study Abroad',
            description: '给朋友写一封信，建议他/她是否应该出国留学。',
            wordLimit: { min: 150, max: 300 },
            difficulty: 'easy',
            tags: ['留学', '建议', '书信'],
            hints: ['使用正确的书信格式', '语气亲切自然', '给出具体建议和理由']
        },
        {
            id: 't009',
            type: 'letter',
            typeName: '书信',
            title: 'Application Letter for a Part-time Job',
            description: '写一封申请兼职工作的求职信。',
            wordLimit: { min: 120, max: 250 },
            difficulty: 'easy',
            tags: ['求职', '正式', '应用文'],
            hints: ['包含联系方式和自我介绍', '突出相关技能和经验', '表达诚意和期待']
        },
        {
            id: 't010',
            type: 'letter',
            typeName: '书信',
            title: 'Complaint Letter to a Company',
            description: '就购买的产品问题向公司写一封投诉信。',
            wordLimit: { min: 150, max: 280 },
            difficulty: 'medium',
            tags: ['投诉', '商务', '应用文'],
            hints: ['清晰陈述问题', '保持礼貌但坚定', '明确提出解决方案要求']
        },

        // ---- 图表描述 ----
        {
            id: 't011',
            type: 'chart',
            typeName: '图表描述',
            title: 'Internet Usage Trends (2018-2024)',
            description: '根据提供的折线图，描述2018年至2024年互联网使用趋势的变化。',
            wordLimit: { min: 150, max: 300 },
            difficulty: 'medium',
            tags: ['数据', '趋势', '图表'],
            hints: ['先总体描述趋势', '指出关键数据点和变化', '分析可能的原因']
        },
        {
            id: 't012',
            type: 'chart',
            typeName: '图表描述',
            title: 'Student Spending Habits',
            description: '根据饼图描述学生的消费习惯分布情况。',
            wordLimit: { min: 120, max: 250 },
            difficulty: 'easy',
            tags: ['数据', '消费', '图表'],
            hints: ['按比例大小顺序描述', '使用百分比表达', '总结主要发现']
        },
        {
            id: 't013',
            type: 'chart',
            typeName: '图表描述',
            title: 'Comparison of Transportation Methods',
            description: '根据柱状图比较不同城市居民的出行方式选择。',
            wordLimit: { min: 180, max: 320 },
            difficulty: 'medium',
            tags: ['交通', '对比', '图表'],
            hints: ['横向和纵向对比', '找出最大差异点', '联系实际生活分析']
        }
    ];

    /* ======================== 工具函数 ======================== */

    /**
     * 生成唯一ID
     * @returns {string} 唯一标识符
     */
    function _generateId() {
        return 'wc_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 获取当前时间戳字符串
     * @returns {string} 格式化的时间字符串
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
     * @param {number} num - 需要补零的数字
     * @returns {string} 补零后的字符串
     */
    function _padZero(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    /**
     * 统计文本字数（英文单词数 + 中文字符数）
     * @param {string} text - 待统计的文本
     * @returns {Object} 字数统计结果
     */
    function _countWords(text) {
        if (!text || text.trim() === '') {
            return { words: 0, characters: 0, paragraphs: 0, sentences: 0 };
        }
        // 英文单词计数
        var englishWords = text.match(/[a-zA-Z]+/g) || [];
        // 中文字符计数
        var chineseChars = text.match(/[\u4e00-\u9fa5]/g) || [];
        // 总字符数（不含空白）
        var chars = text.replace(/\s/g, '').length;
        // 段落数
        var paragraphs = text.split(/\n\s*\n/).filter(function(p) {
            return p.trim().length > 0;
        }).length || 1;
        // 句子数（以 . ! ? 结尾）
        var sentences = text.match(/[.!?]+[\s]*/g) || [];
        // 如果没有句子标记但有内容，至少算一句
        if (sentences.length === 0 && text.trim().length > 0) {
            sentences = [1];
        }

        return {
            words: englishWords.length + chineseChars.length,
            characters: chars,
            paragraphs: paragraphs,
            sentences: sentences.length,
            englishWords: englishWords.length,
            chineseChars: chineseChars.length
        };
    }

    /**
     * 格式化时间显示
     * @param {number} seconds - 秒数
     * @returns {string} 格式化后的时间字符串 HH:MM:SS
     */
    function _formatTime(seconds) {
        var h = Math.floor(seconds / 3600);
        var m = Math.floor((seconds % 3600) / 60);
        var s = seconds % 60;
        return _padZero(h) + ':' + _padZero(m) + ':' + _padZero(s);
    }

    /**
     * 本地存储读写封装
     * @param {string} key - 存储键名
     * @param {*} value - 存储值（不传则读取）
     * @returns {*} 读取时返回值，写入时无返回
     */
    function _storage(key, value) {
        var fullKey = _config.storagePrefix + key;
        if (value === undefined) {
            try {
                var data = localStorage.getItem(fullKey);
                return data ? JSON.parse(data) : null;
            } catch (e) {
                return null;
            }
        } else {
            try {
                localStorage.setItem(fullKey, JSON.stringify(value));
            } catch (e) {
                console.warn('WritingCore: 本地存储写入失败', e);
            }
        }
    }

    /* ======================== 会话管理 ======================== */

    /**
     * 开始新的写作会话
     * @param {Object} options - 会话选项
     * @param {string} options.topicId - 题目ID（可选，自由写作时不传）
     * @param {string} options.title - 自定义标题（可选）
     * @returns {Object} 新创建的会话对象
     */
    function startSession(options) {
        options = options || {};
        // 如果已有活跃会话，先自动保存
        if (_currentSession && _currentSession.status === 'active') {
            saveDraft();
        }

        var topic = null;
        if (options.topicId) {
            topic = getTopicById(options.topicId);
        }

        _currentSession = {
            id: _generateId(),
            topicId: options.topicId || null,
            topic: topic,
            title: options.title || (topic ? topic.title : '自由写作'),
            content: '',
            htmlContent: '',
            status: 'active',   // active | submitted | archived
            createdAt: _getTimestamp(),
            updatedAt: _getTimestamp(),
            wordCount: { words: 0, characters: 0, paragraphs: 0, sentences: 0 },
            timeSpent: 0,
            autoSaved: false
        };

        // 启动时间跟踪
        _startTracking();

        // 启动自动保存
        if (_config.autoSaveEnabled) {
            _startAutoSave();
        }

        // 触发会话开始事件
        _emitEvent('sessionStarted', _currentSession);

        return _currentSession;
    }

    /**
     * 获取当前活跃会话
     * @returns {Object|null} 当前会话对象
     */
    function getCurrentSession() {
        return _currentSession;
    }

    /**
     * 更新当前会话的内容
     * @param {string} content - 纯文本内容
     * @param {string} [htmlContent] - HTML格式内容
     */
    function updateContent(content, htmlContent) {
        if (!_currentSession || _currentSession.status !== 'active') {
            console.warn('WritingCore: 没有活跃的写作会话');
            return;
        }

        _currentSession.content = content || '';
        _currentSession.htmlContent = htmlContent || content || '';
        _currentSession.updatedAt = _getTimestamp();

        // 更新字数统计
        var stats = _countWords(content);
        _currentSession.wordCount = stats;

        // 通知字数统计变更
        if (typeof _wordCountCallback === 'function') {
            _wordCountCallback(stats);
        }

        _emitEvent('contentUpdated', { session: _currentSession, stats: stats });
    }

    /**
     * 保存当前为草稿
     * @returns {Object} 保存的草稿对象
     */
    function saveDraft() {
        if (!_currentSession) {
            console.warn('WritingCore: 没有可保存的会话');
            return null;
        }

        // 停止时间跟踪以获取准确用时
        var elapsed = _stopTracking();

        var draft = {
            id: _currentSession.id,
            topicId: _currentSession.topicId,
            title: _currentSession.title,
            content: _currentSession.content,
            htmlContent: _currentSession.htmlContent,
            wordCount: _currentSession.wordCount,
            timeSpent: (_currentSession.timeSpent || 0) + elapsed,
            savedAt: _getTimestamp(),
            createdAt: _currentSession.createdAt,
            autoSaved: false
        };

        // 检查是否已存在该草稿（更新或新增）
        var existingIndex = -1;
        for (var i = 0; i < _drafts.length; i++) {
            if (_drafts[i].id === draft.id) {
                existingIndex = i;
                break;
            }
        }

        if (existingIndex >= 0) {
            _drafts[existingIndex] = draft;
        } else {
            // 草稿数量限制检查
            if (_drafts.length >= _config.maxDraftCount) {
                _drafts.shift();  // 移除最早的草稿
            }
            _drafts.push(draft);
        }

        // 持久化到本地存储
        _storage('drafts', _drafts);

        // 恢复时间跟踪
        _startTracking();

        _emitEvent('draftSaved', draft);

        return draft;
    }

    /**
     * 提交作文到后端AI批改接口
     * @param {Function} callback - 提交完成回调 (error, result)
     */
    function submitForReview(callback) {
        if (!_currentSession || !_currentSession.content) {
            var err = new Error('没有可提交的作文内容');
            if (typeof callback === 'function') callback(err, null);
            return;
        }

        // 停止自动保存和时间跟踪
        _stopAutoSave();
        _stopTracking();

        var submissionData = {
            sessionId: _currentSession.id,
            topicId: _currentSession.topicId,
            title: _currentSession.title,
            content: _currentSession.content,
            htmlContent: _currentSession.htmlContent,
            wordCount: _currentSession.wordCount,
            timeSpent: _currentSession.timeSpent + _timeTracker.elapsed,
            submittedAt: _getTimestamp()
        };

        // 标记会话状态
        _currentSession.status = 'submitted';
        _currentSession.submittedAt = _getTimestamp();

        // 模拟API请求（实际项目中替换为真实请求）
        _simulateApiSubmit(submissionData, function(error, result) {
            if (!error && result) {
                // 记录到历史
                _addToHistory(submissionData, result);
                // 从草稿中移除已提交的
                _removeDraft(_currentSession.id);
                _emitEvent('submitted', { submission: submissionData, review: result });
            } else {
                // 提交失败，恢复状态
                _currentSession.status = 'active';
                _emitEvent('submitError', error);
            }
            if (typeof callback === 'function') {
                callback(error, result);
            }
        });
    }

    /**
     * 模拟后端API提交（开发阶段使用）
     * @private
     */
    function _simulateApiSubmit(data, callback) {
        // 模拟网络延迟
        setTimeout(function() {
            var mockResult = {
                reviewId: _generateId(),
                overallScore: Math.floor(Math.random() * 30) + 60,  // 60-90分
                categories: {
                    grammar: Math.floor(Math.random() * 25) + 65,
                    vocabulary: Math.floor(Math.random() * 25) + 60,
                    coherence: Math.floor(Math.random() * 25) + 55,
                    content: Math.floor(Math.random() * 25) + 70
                },
                feedback: [
                    { type: 'grammar', severity: 'warning', text: '注意主谓一致性' },
                    { type: 'vocabulary', severity: 'info', text: '可以尝试使用更丰富的词汇' },
                    { type: 'structure', severity: 'success', text: '段落结构清晰' }
                ],
                suggestions: '整体表现不错。建议多使用连接词增强段落间的逻辑关系，注意时态的一致性。',
                reviewedAt: _getTimestamp()
            };
            callback(null, mockResult);
        }, 1500);
    }

    /* ======================== 自动保存机制 ======================== */

    /**
     * 启动自动保存定时器
     * @private
     */
    function _startAutoSave() {
        _stopAutoSave();  // 先清除已有的

        _autoSaveTimer = setInterval(function() {
            if (_currentSession && _currentSession.status === 'active' && _currentSession.content) {
                _performAutoSave();
            }
        }, _autoSaveInterval);
    }

    /**
     * 停止自动保存定时器
     * @private
     */
    function _stopAutoSave() {
        if (_autoSaveTimer) {
            clearInterval(_autoSaveTimer);
            _autoSaveTimer = null;
        }
    }

    /**
     * 执行自动保存操作
     * @private
     */
    function _performAutoSave() {
        if (!_currentSession) return;

        var autoDraft = {
            id: _currentSession.id,
            topicId: _currentSession.topicId,
            title: _currentSession.title,
            content: _currentSession.content,
            htmlContent: _currentSession.htmlContent,
            wordCount: _currentSession.wordCount,
            savedAt: _getTimestamp(),
            autoSaved: true
        };

        // 更新或添加自动保存草稿
        var found = false;
        for (var i = 0; i < _drafts.length; i++) {
            if (_drafts[i].id === autoDraft.id) {
                _drafts[i] = autoDraft;
                found = true;
                break;
            }
        }
        if (!found) {
            _drafts.push(autoDraft);
        }

        _storage('drafts', _drafts);
        _currentSession.autoSaved = true;

        _emitEvent('autoSaved', autoDraft);
    }

    /* ======================== 时间跟踪 ======================== */

    /**
     * 启动写作时间跟踪
     * @private
     */
    function _startTracking() {
        if (_timeTracker.isRunning) return;

        _timeTracker.startTime = Date.now();
        _timeTracker.isRunning = true;

        _timeTracker.timerId = setInterval(function() {
            _timeTracker.elapsed = Math.floor((Date.now() - _timeTracker.startTime) / 1000);
            _emitEvent('timeTick', {
                elapsed: _timeTracker.elapsed,
                formatted: _formatTime(_timeTracker.elapsed)
            });
        }, 1000);
    }

    /**
     * 停止时间跟踪并返回经过的时间
     * @returns {number} 经过的秒数
     * @private
     */
    function _stopTracking() {
        if (!_timeTracker.isRunning) return _timeTracker.elapsed;

        if (_timeTracker.timerId) {
            clearInterval(_timeTracker.timerId);
            _timeTracker.timerId = null;
        }

        _timeTracker.elapsed += Math.floor((Date.now() - _timeTracker.startTime) / 1000);
        _timeTracker.isRunning = false;
        _timeTracker.startTime = null;

        return _timeTracker.elapsed;
    }

    /**
     * 获取当前写作时长
     * @returns {Object} 时间信息对象
     */
    function getElapsedTime() {
        var total = _timeTracker.elapsed;
        if (_timeTracker.isRunning && _timeTracker.startTime) {
            total += Math.floor((Date.now() - _timeTracker.startTime) / 1000);
        }
        return {
            seconds: total,
            formatted: _formatTime(total)
        };
    }

    /* ======================== 题目库管理 ======================== */

    /**
     * 获取所有题目
     * @returns {Array} 题目列表
     */
    function getAllTopics() {
        return _topicBank.slice();
    }

    /**
     * 按类型获取题目
     * @param {string} type - 题目类型
     * @returns {Array} 该类型的题目列表
     */
    function getTopicsByType(type) {
        var result = [];
        for (var i = 0; i < _topicBank.length; i++) {
            if (_topicBank[i].type === type) {
                result.push(_topicBank[i]);
            }
        }
        return result;
    }

    /**
     * 根据ID获取题目详情
     * @param {string} id - 题目ID
     * @returns {Object|null} 题目对象
     */
    function getTopicById(id) {
        for (var i = 0; i < _topicBank.length; i++) {
            if (_topicBank[i].id === id) {
                return _topicBank[i];
            }
        }
        return null;
    }

    /**
     * 搜索题目
     * @param {string} keyword - 搜索关键词
     * @returns {Array} 匹配的题目列表
     */
    function searchTopics(keyword) {
        if (!keyword) return _topicBank.slice();
        keyword = keyword.toLowerCase();
        var results = [];
        for (var i = 0; i < _topicBank.length; i++) {
            var t = _topicBank[i];
            if (t.title.toLowerCase().indexOf(keyword) !== -1 ||
                t.description.toLowerCase().indexOf(keyword) !== -1 ||
                t.typeName.indexOf(keyword) !== -1) {
                results.push(t);
            }
        }
        return results;
    }

    /**
     * 获取所有题目类型
     * @returns {Array} 类型列表 [{type, typeName, count}]
     */
    function getTopicTypes() {
        var typeMap = {};
        for (var i = 0; i < _topicBank.length; i++) {
            var t = _topicBank[i];
            if (!typeMap[t.type]) {
                typeMap[t.type] = { type: t.type, typeName: t.typeName, count: 0 };
            }
            typeMap[t.type].count++;
        }
        var types = [];
        for (var key in typeMap) {
            if (typeMap.hasOwnProperty(key)) {
                types.push(typeMap[key]);
            }
        }
        return types;
    }

    /* ======================== 草稿管理 ======================== */

    /**
     * 获取所有草稿
     * @returns {Array} 草稿列表
     */
    function getAllDrafts() {
        return _drafts.slice();
    }

    /**
     * 根据ID获取草稿
     * @param {string} id - 草稿ID
     * @returns {Object|null} 草稿对象
     */
    function getDraftById(id) {
        for (var i = 0; i < _drafts.length; i++) {
            if (_drafts[i].id === id) return _drafts[i];
        }
        return null;
    }

    /**
     * 恢复草稿为当前会话
     * @param {string} id - 草稿ID
     * @returns {Object|null} 恢复的会话对象
     */
    function restoreDraft(id) {
        var draft = getDraftById(id);
        if (!draft) {
            console.warn('WritingCore: 未找到指定草稿');
            return null;
        }

        _currentSession = {
            id: draft.id,
            topicId: draft.topicId,
            title: draft.title,
            content: draft.content,
            htmlContent: draft.htmlContent,
            status: 'active',
            createdAt: draft.createdAt,
            updatedAt: _getTimestamp(),
            wordCount: draft.wordCount,
            timeSpent: draft.timeSpent || 0,
            autoSaved: false
        };

        _startTracking();
        if (_config.autoSaveEnabled) {
            _startAutoSave();
        }

        _emitEvent('draftRestored', _currentSession);
        return _currentSession;
    }

    /**
     * 删除草稿
     * @param {string} id - 草稿ID
     * @returns {boolean} 是否删除成功
     */
    function deleteDraft(id) {
        var index = -1;
        for (var i = 0; i < _drafts.length; i++) {
            if (_drafts[i].id === id) {
                index = i;
                break;
            }
        }
        if (index >= 0) {
            _drafts.splice(index, 1);
            _storage('drafts', _drafts);
            _emitEvent('draftDeleted', { id: id });
            return true;
        }
        return false;
    }

    /**
     * 清空所有草稿
     */
    function clearAllDrafts() {
        _drafts = [];
        _storage('drafts', []);
        _emitEvent('draftsCleared');
    }

    /**
     * 从内部列表移除草稿（提交后调用）
     * @private
     */
    function _removeDraft(id) {
        for (var i = 0; i < _drafts.length; i++) {
            if (_drafts[i].id === id) {
                _drafts.splice(i, 1);
                break;
            }
        }
        _storage('drafts', _drafts);
    }

    /* ======================== 历史记录 ======================== */

    /**
     * 添加历史记录
     * @private
     */
    function _addToHistory(submission, review) {
        var record = {
            id: _generateId(),
            sessionId: submission.sessionId,
            topicId: submission.topicId,
            title: submission.title,
            wordCount: submission.wordCount,
            timeSpent: submission.timeSpent,
            score: review.overallScore,
            categories: review.categories,
            submittedAt: submission.submittedAt,
            reviewedAt: review.reviewedAt
        };

        _history.unshift(record);

        // 限制历史记录数量
        if (_history.length > _config.maxHistoryCount) {
            _history = _history.slice(0, _config.maxHistoryCount);
        }

        _storage('history', _history);
    }

    /**
     * 获取写作历史记录
     * @param {number} [limit] - 返回记录数量限制
     * @returns {Array} 历史记录列表
     */
    function getHistory(limit) {
        if (limit && limit > 0) {
            return _history.slice(0, limit);
        }
        return _history.slice();
    }

    /**
     * 清空历史记录
     */
    function clearHistory() {
        _history = [];
        _storage('history', []);
        _emitEvent('historyCleared');
    }

    /* ======================== 字数统计 ======================== */

    /**
     * 统计给定文本的字数
     * @param {string} text - 待统计文本
     * @returns {Object} 统计结果
     */
    function countWords(text) {
        return _countWords(text);
    }

    /**
     * 设置字数统计变更回调
     * @param {Function} callback - 回调函数，接收统计结果对象
     */
    function setWordCountCallback(callback) {
        _wordCountCallback = callback;
    }

    /* ======================== 事件系统 ======================== */

    /** 事件监听器注册表 */
    var _listeners = {};

    /**
     * 注册事件监听器
     * @param {string} event - 事件名称
     * @param {Function} handler - 事件处理函数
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
     * @param {Function} [handler] - 要移除的处理函数（不传则移除全部）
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
                console.error('WritingCore 事件处理错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染题目列表到容器元素
     * @param {HTMLElement|string} container - 容器元素或选择器
     * @param {Object} [options] - 渲染选项
     * @param {string} [options.filterType] - 按类型过滤
     * @param {Function} [options.onSelect] - 选择题目的回调
     */
    function renderTopicList(container, options) {
        options = options || {};
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container) return;

        var topics = options.filterType ? getTopicsByType(options.filterType) : getAllTopics();

        var html = '<div class="wc-topic-list">';
        html += '<div class="wc-topic-header"><h3>写作题目</h3>';
        html += '<span class="wc-topic-count">共 ' + topics.length + ' 题</span></div>';

        // 类型筛选标签
        var types = getTopicTypes();
        html += '<div class="wc-topic-filters">';
        html += '<button class="wc-filter-btn active" data-type="">全部</button>';
        for (var t = 0; t < types.length; t++) {
            html += '<button class="wc-filter-btn" data-type="' + types[t].type + '">' +
                    types[t].typeName + '(' + types[t].count + ')</button>';
        }
        html += '</div>';

        // 题目卡片
        html += '<div class="wc-topic-cards">';
        for (var i = 0; i < topics.length; i++) {
            var topic = topics[i];
            html += '<div class="wc-topic-card" data-id="' + topic.id + '" data-type="' + topic.type + '">';
            html += '<div class="wc-topic-type-badge wc-type-' + topic.type + '">' + topic.typeName + '</div>';
            html += '<h4 class="wc-topic-title">' + topic.title + '</h4>';
            html += '<p class="wc-topic-desc">' + topic.description + '</p>';
            html += '<div class="wc-topic-meta">';
            html += '<span class="wc-word-limit">' + topic.wordLimit.min + '-' + topic.wordLimit.max + ' 词</span>';
            html += '<span class="wc-difficulty wc-diff-' + topic.difficulty + '">' +
                    _getDifficultyLabel(topic.difficulty) + '</span>';
            html += '</div>';
            html += '<div class="wc-topic-tags">';
            for (var j = 0; j < topic.tags.length; j++) {
                html += '<span class="wc-tag">' + topic.tags[j] + '</span>';
            }
            html += '</div>';
            html += '<button class="wc-start-btn" data-topic-id="' + topic.id + '">开始写作</button>';
            html += '</div>';
        }
        html += '</div></div>';

        container.innerHTML = html;

        // 绑定事件
        var startBtns = container.querySelectorAll('.wc-start-btn');
        for (var k = 0; k < startBtns.length; k++) {
            (function(btn) {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    var topicId = this.getAttribute('data-topic-id');
                    if (typeof options.onSelect === 'function') {
                        options.onSelect(topicId);
                    }
                });
            })(startBtns[k]);
        }

        // 筛选按钮事件
        var filterBtns = container.querySelectorAll('.wc-filter-btn');
        for (var f = 0; f < filterBtns.length; f++) {
            (function(btn) {
                btn.addEventListener('click', function() {
                    // 切换激活状态
                    for (var fb = 0; fb < filterBtns.length; fb++) {
                        filterBtns[fb].classList.remove('active');
                    }
                    this.classList.add('active');

                    var filterType = this.getAttribute('data-type');
                    var cards = container.querySelectorAll('.wc-topic-card');
                    for (var c = 0; c < cards.length; c++) {
                        if (!filterType || cards[c].getAttribute('data-type') === filterType) {
                            cards[c].style.display = '';
                        } else {
                            cards[c].style.display = 'none';
                        }
                    }
                });
            })(filterBtns[f]);
        }
    }

    /**
     * 渲染草稿列表
     * @param {HTMLElement|string} container - 容器元素或选择器
     * @param {Object} [options] - 渲染选项
     */
    function renderDraftList(container, options) {
        options = options || {};
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container) return;

        var drafts = getAllDrafts();

        if (drafts.length === 0) {
            container.innerHTML = '<div class="wc-empty-state"><p>暂无草稿</p><p>开始写作后将自动保存草稿</p></div>';
            return;
        }

        var html = '<div class="wc-draft-list"><h3>我的草稿 (' + drafts.length + ')</h3>';
        for (var i = 0; i < drafts.length; i++) {
            var d = drafts[i];
            var preview = d.content ? d.content.substring(0, 80) + (d.content.length > 80 ? '...' : '') : '(空)';
            html += '<div class="wc-draft-item" data-id="' + d.id + '">';
            html += '<div class="wc-draft-info">';
            html += '<h4>' + _escapeHtml(d.title) + '</h4>';
            html += '<p class="wc-draft-preview">' + _escapeHtml(preview) + '</p>';
            html += '<div class="wc-draft-meta">';
            html += '<span>' + (d.wordCount.words || 0) + ' 词</span>';
            html += '<span>保存于 ' + d.savedAt + '</span>';
            if (d.autoSaved) {
                html += '<span class="wc-auto-saved-tag">自动保存</span>';
            }
            html += '</div></div>';
            html += '<div class="wc-draft-actions">';
            html += '<button class="wc-restore-btn" data-id="' + d.id + '">恢复</button>';
            html += '<button class="wc-delete-btn" data-id="' + d.id + '">删除</button>';
            html += '</div></div>';
        }
        html += '</div>';

        container.innerHTML = html;

        // 绑定恢复按钮
        var restoreBtns = container.querySelectorAll('.wc-restore-btn');
        for (var r = 0; r < restoreBtns.length; r++) {
            (function(btn) {
                btn.addEventListener('click', function() {
                    var id = this.getAttribute('data-id');
                    restoreDraft(id);
                    if (typeof options.onRestore === 'function') {
                        options.onRestore(id);
                    }
                });
            })(restoreBtns[r]);
        }

        // 绑定删除按钮
        var delBtns = container.querySelectorAll('.wc-delete-btn');
        for (var dIdx = 0; dIdx < delBtns.length; dIdx++) {
            (function(btn) {
                btn.addEventListener('click', function() {
                    var id = this.getAttribute('data-id');
                    if (confirm('确定要删除这个草稿吗？')) {
                        deleteDraft(id);
                        renderDraftList(container, options);  // 重新渲染
                    }
                });
            })(delBtns[dIdx]);
        }
    }

    /**
     * 渲染写作历史记录
     * @param {HTMLElement|string} container - 容器元素或选择器
     */
    function renderHistory(container) {
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container) return;

        var records = getHistory();

        if (records.length === 0) {
            container.innerHTML = '<div class="wc-empty-state"><p>暂无写作历史</p></div>';
            return;
        }

        var html = '<div class="wc-history-list"><h3>写作历史</h3>';
        html += '<table class="wc-history-table"><thead><tr>';
        html += '<th>标题</th><th>字数</th><th>用时</th><th>得分</th><th>提交时间</th>';
        html += '</tr></thead><tbody>';

        for (var i = 0; i < records.length; i++) {
            var r = records[i];
            var scoreClass = r.score >= 80 ? 'high' : (r.score >= 60 ? 'medium' : 'low');
            html += '<tr>';
            html += '<td>' + _escapeHtml(r.title) + '</td>';
            html += '<td>' + r.wordCount.words + '</td>';
            html += '<td>' + _formatTime(r.timeSpent) + '</td>';
            html += '<td><span class="wc-score wc-score-' + scoreClass + '">' + r.score + '</span></td>';
            html += '<td>' + r.submittedAt + '</td>';
            html += '</tr>';
        }
        html += '</tbody></table></div>';

        container.innerHTML = html;
    }

    /**
     * 渲染字数统计面板
     * @param {HTMLElement|string} container - 容器元素或选择器
     * @param {Object} [stats] - 初始统计数据
     */
    function renderWordCountPanel(container, stats) {
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container) return;

        stats = stats || { words: 0, characters: 0, paragraphs: 0, sentences: 0 };

        var html = '<div class="wc-word-count-panel">';
        html += '<div class="wc-stat-item"><span class="wc-stat-label">词数</span>';
        html += '<span class="wc-stat-value" id="wc-stat-words">' + stats.words + '</span></div>';
        html += '<div class="wc-stat-item"><span class="wc-stat-label">字符</span>';
        html += '<span class="wc-stat-value" id="wc-stat-chars">' + stats.characters + '</span></div>';
        html += '<div class="wc-stat-item"><span class="wc-stat-label">段落</span>';
        html += '<span class="wc-stat-value" id="wc-stat-paras">' + stats.paragraphs + '</span></div>';
        html += '<div class="wc-stat-item"><span class="wc-stat-label">句子</span>';
        html += '<span class="wc-stat-value" id="wc-stat-sents">' + stats.sentences + '</span></div>';
        html += '</div>';

        container.innerHTML = html;
    }

    /**
     * 更新字数统计面板显示
     * @param {Object} stats - 新的统计数据
     */
    function updateWordCountPanel(stats) {
        var elWords = document.getElementById('wc-stat-words');
        var elChars = document.getElementById('wc-stat-chars');
        var elParas = document.getElementById('wc-stat-paras');
        var elSents = document.getElementById('wc-stat-sents');

        if (elWords) elWords.textContent = stats.words;
        if (elChars) elChars.textContent = stats.characters;
        if (elParas) elParas.textContent = stats.paragraphs;
        if (elSents) elSents.textContent = stats.sentences;
    }

    /* ======================== 辅助方法 ======================== */

    /**
     * 获取难度标签文字
     * @private
     */
    function _getDifficultyLabel(difficulty) {
        var labels = { easy: '简单', medium: '中等', hard: '困难' };
        return labels[difficulty] || difficulty;
    }

    /**
     * HTML转义防XSS
     * @private
     */
    function _escapeHtml(str) {
        if (!str) return '';
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    /* ======================== 初始化与持久化 ======================== */

    /**
     * 从本地存储恢复数据
     */
    function loadFromStorage() {
        var storedDrafts = _storage('drafts');
        if (storedDrafts && Array.isArray(storedDrafts)) {
            _drafts = storedDrafts;
        }
        var storedHistory = _storage('history');
        if (storedHistory && Array.isArray(storedHistory)) {
            _history = storedHistory;
        }
    }

    /**
     * 配置模块选项
     * @param {Object} options - 配置项
     */
    function configure(options) {
        if (!options) return;
        if (options.apiEndpoint !== undefined) _config.apiEndpoint = options.apiEndpoint;
        if (options.autoSaveEnabled !== undefined) _config.autoSaveEnabled = options.autoSaveEnabled;
        if (options.autoSaveInterval !== undefined) {
            _autoSaveInterval = options.autoSaveInterval;
        }
        if (options.maxDraftCount !== undefined) _config.maxDraftCount = options.maxDraftCount;
        if (options.maxHistoryCount !== undefined) _config.maxHistoryCount = options.maxHistoryCount;
    }

    /**
     * 销毁模块，释放资源
     */
    function destroy() {
        _stopAutoSave();
        _stopTracking();
        _currentSession = null;
        _listeners = {};
    }

    // 初始化：从本地存储加载数据
    loadFromStorage();

    /* ======================== 公开 API ======================== */
    return {
        // 会话管理
        startSession: startSession,
        getCurrentSession: getCurrentSession,
        updateContent: updateContent,
        saveDraft: saveDraft,
        submitForReview: submitForReview,

        // 题目库
        getAllTopics: getAllTopics,
        getTopicsByType: getTopicsByType,
        getTopicById: getTopicById,
        searchTopics: searchTopics,
        getTopicTypes: getTopicTypes,

        // 草稿管理
        getAllDrafts: getAllDrafts,
        getDraftById: getDraftById,
        restoreDraft: restoreDraft,
        deleteDraft: deleteDraft,
        clearAllDrafts: clearAllDrafts,

        // 历史记录
        getHistory: getHistory,
        clearHistory: clearHistory,

        // 字数统计
        countWords: countWords,
        setWordCountCallback: setWordCountCallback,

        // 时间跟踪
        getElapsedTime: getElapsedTime,

        // DOM渲染
        renderTopicList: renderTopicList,
        renderDraftList: renderDraftList,
        renderHistory: renderHistory,
        renderWordCountPanel: renderWordCountPanel,
        updateWordCountPanel: updateWordCountPanel,

        // 事件
        on: on,
        off: off,

        // 配置与生命周期
        configure: configure,
        destroy: destroy,
        loadFromStorage: loadFromStorage
    };
})();
