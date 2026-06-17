/**
 * ============================================================================
 * ReadingCore - 阅读理解核心模块
 * ============================================================================
 *
 * 功能概述：
 * - 文章库管理（按难度分级 A1-C2）
 * - 文章加载和渲染
 * - 生词标注（鼠标悬停显示释义）
 * - 阅读进度跟踪
 * - 阅读速度统计（词/分钟）
 * - 文章难度自动评估
 * 书签和收藏功能
 * - 阅读历史记录
 *
 * 依赖：无（纯原生JS，ES5兼容）
 * 作者：English Learning Platform
 * 版本：1.0.0
 * ============================================================================
 */

var ReadingCore = (function() {
    'use strict';

    // ==================== 内部状态 ====================

    /** @type {Object} 模块配置 */
    var _config = {
        containerId: 'reading-core-container',    // 主容器ID
        storagePrefix: 'reading_core_',           // localStorage前缀
        defaultDifficulty: 'B1',                  // 默认难度
        wordsPerMinuteThreshold: 200,             // 正常阅读速度阈值(词/分)
        autoSaveInterval: 30000,                  // 自动保存间隔(ms)
        maxHistoryRecords: 100                    // 最大历史记录数
    };

    /** @type {Array} 文章库数据 */
    var _articleLibrary = [];

    /** @type {Object} 当前阅读的文章 */
    var _currentArticle = null;

    /** @type {Object} 阅读状态 */
    var _readingState = {
        startTime: null,          // 开始阅读时间戳
        lastActiveTime: null,     // 最后活跃时间戳
        totalWordsRead: 0,        // 已读总词数
        currentPosition: 0,       // 当前阅读位置(字符偏移)
        isReading: false,         // 是否正在阅读
        pausedTime: 0             // 累计暂停时间
    };

    /** @type {Array} 收藏列表 */
    var _favorites = [];

    /** @type {Array} 书签列表 */
    var _bookmarks = [];

    /** @type {Array} 阅读历史记录 */
    var _history = [];

    /** @type {Object} 生词表（词汇 -> 释义） */
    var _vocabulary = {};

    /** @type {HTMLElement} 主容器引用 */
    var _container = null;

    /** @type {number} 自动保存定时器ID */
    var _autoSaveTimer = null;

    // ==================== 内置示例文章数据 ====================

    /**
     * 初始化内置示例文章库
     * 包含不同难度的示例文章，用于演示和测试
     * @private
     */
    function _initSampleArticles() {
        _articleLibrary = [
            // A1级别 - 基础入门
            {
                id: 'art_a1_001',
                title: 'My Family',
                difficulty: 'A1',
                category: 'daily_life',
                wordCount: 85,
                content: 'Hello! My name is Tom. I am ten years old. I have a happy family. There are four people in my family: my father, my mother, my sister and me.\n\nMy father is a teacher. He works at a school. He likes reading books. My mother is a doctor. She works in a hospital. She is very kind. My sister is six years old. Her name is Lucy. She likes playing with dolls.\n\nWe live in a small house near the park. On weekends, we go to the park together. We play games and have picnics. I love my family very much.',
                summary: 'Tom介绍了他的家庭成员和日常生活。',
                tags: ['family', 'introduction', 'daily'],
                createdAt: '2025-01-15'
            },
            // A2级别 - 初级
            {
                id: 'art_a2_001',
                title: 'A Day at School',
                difficulty: 'A2',
                category: 'education',
                wordCount: 150,
                content: 'Every morning, I wake up at seven o\'clock. After I wash my face and brush my teeth, I have breakfast with my family. My mother usually makes toast and eggs for me. Then I put on my school uniform and take my schoolbag.\n\nI go to school by bus. The bus ride takes about twenty minutes. When I arrive at school, I meet my friends in the playground. We talk about our homework and the TV shows we watched last night.\n\nClasses start at eight thirty. We have six lessons every day. My favorite subject is English because our English teacher, Mrs. Wang, makes the lessons very interesting. She tells us stories and we play games to learn new words.\n\nAt twelve o\'clock, we have lunch in the school cafeteria. The food there is not bad. In the afternoon, we have three more classes. School finishes at four o\'clock. After school, I join the basketball club for one hour before going home.',
                summary: '描述了学生一天的学校生活。',
                tags: ['school', 'routine', 'education'],
                createdAt: '2025-02-10'
            },
            // B1级别 - 中级
            {
                id: 'art_b1_001',
                title: 'The Importance of Reading',
                difficulty: 'B1',
                category: 'learning',
                wordCount: 280,
                content: 'Reading is one of the most valuable habits a person can develop. It opens doors to new worlds, expands our knowledge, and sharpens our thinking abilities. In today\'s fast-paced digital age, however, many people are reading less than ever before.\n\nThere are numerous benefits to regular reading. Firstly, it improves vocabulary and language skills. When you read extensively, you encounter new words in context, which helps you understand their meanings naturally. This is far more effective than memorizing word lists from a dictionary.\n\nSecondly, reading enhances concentration and focus. Unlike watching videos or browsing social media, reading requires sustained attention. Over time, this practice strengthens your ability to concentrate on complex tasks for longer periods.\n\nFurthermore, reading reduces stress. Studies have shown that just six minutes of reading can lower stress levels by more than two-thirds. Getting lost in a good story allows your mind to escape from daily worries and relax.\n\nFinally, reading broadens your perspective. Through books, you can experience lives and cultures different from your own. This builds empathy and understanding, making you a more well-rounded individual.\n\nTo build a reading habit, start with topics that genuinely interest you. Set aside a specific time each day for reading, even if it\'s just fifteen minutes. Gradually increase this time as the habit becomes natural. Remember, the goal is not speed but enjoyment and consistent progress.',
                summary: '探讨阅读的重要性及其对个人发展的益处。',
                tags: ['reading', 'habits', 'self-improvement'],
                createdAt: '2025-03-05'
            },
            // B2级别 - 中高级
            {
                id: 'art_b2_001',
                title: 'Climate Change and Its Impact',
                difficulty: 'B2',
                category: 'science',
                wordCount: 380,
                content: 'Climate change has emerged as one of the defining challenges of the twenty-first century. The scientific consensus is clear: Earth\'s climate is warming at an unprecedented rate, primarily due to human activities that release greenhouse gases into the atmosphere.\n\nThe primary driver of climate change is the burning of fossil fuels such as coal, oil, and natural gas. When these fuels are burned, they release carbon dioxide and other greenhouse gases that trap heat in the atmosphere. Deforestation exacerbates this problem because trees absorb carbon dioxide; when forests are cut down, this natural absorption capacity diminishes significantly.\n\nThe consequences of climate change are already visible around the world. Rising sea levels threaten coastal cities and small island nations. More frequent and intense heatwaves pose serious health risks, particularly to vulnerable populations like the elderly and those with pre-existing medical conditions. Extreme weather events including hurricanes, floods, and droughts are becoming more common, causing billions of dollars in damage each year.\n\nEcosystems are also suffering. Coral reefs, often called the "rainforests of the sea," are dying due to warming ocean temperatures and acidification. Many species cannot adapt quickly enough to changing conditions, leading to accelerated extinction rates.\n\nAddressing climate change requires action at multiple levels. Governments must implement policies that reduce emissions and promote renewable energy sources like solar and wind power. Individuals can contribute by reducing energy consumption, choosing sustainable transportation options, and supporting environmentally responsible businesses.\n\nWhile the challenge is immense, there is reason for hope. Renewable energy technology has improved dramatically while costs have fallen. Many countries have committed to achieving carbon neutrality within the next few decades. With coordinated global effort, it is still possible to limit warming to manageable levels and protect our planet for future generations.',
                summary: '分析气候变化的原因、影响及应对措施。',
                tags: ['climate', 'environment', 'science', 'global-issues'],
                createdAt: '2025-04-12'
            },
            // C1级别 - 高级
            {
                id: 'art_c1_001',
                title: 'Artificial Intelligence: Promise and Peril',
                difficulty: 'C1',
                category: 'technology',
                wordCount: 450,
                content: 'The rapid advancement of artificial intelligence (AI) has ignited both enthusiasm and apprehension across virtually every sector of society. From healthcare diagnostics to financial trading, from creative writing to autonomous vehicles, AI systems are increasingly capable of performing tasks that were once thought to require exclusively human intelligence.\n\nAt its core, artificial intelligence refers to computer systems designed to perform functions that typically require human cognition. These include learning from experience, reasoning through complex problems, understanding natural language, and perceiving visual information. Modern AI predominantly relies on machine learning, particularly deep neural networks, which process vast datasets to identify patterns and make predictions with remarkable accuracy.\n\nThe potential benefits of AI are substantial. In medicine, AI algorithms can analyze medical images to detect diseases earlier and more accurately than human practitioners in some cases. In education, personalized AI tutors can adapt to each student\'s learning pace and style. In environmental science, AI models help predict climate patterns and optimize energy consumption. These applications promise to enhance productivity, improve quality of life, and tackle problems that have long resisted conventional solutions.\n\nHowever, the proliferation of AI also raises profound concerns. One major issue is employment displacement. As automation capabilities expand, many jobs traditionally performed by humans may become obsolete. While new roles will undoubtedly emerge, the transition period could be economically disruptive for millions of workers.\n\nEthical considerations loom equally large. AI systems trained on historical data may perpetuate or amplify existing biases, leading to discriminatory outcomes in hiring, lending, law enforcement, and other critical domains. The opacity of many machine learning models—the so-called "black box" problem—makes it difficult to understand how decisions are reached, raising questions about accountability and due process.\n\nMoreover, the development of advanced AI systems poses security risks. Malicious actors could exploit AI capabilities for cyberattacks, disinformation campaigns, or the creation of sophisticated deepfakes. The prospect of artificial general intelligence (AGI)—systems that match or exceed human cognitive abilities across all domains—introduces even more existential questions about control and alignment with human values.\n\nNavigating these challenges requires thoughtful governance frameworks that balance innovation with safeguards. International cooperation is essential, as AI development transcends national borders. Researchers, policymakers, and civil society must collaborate to establish ethical guidelines, ensure transparency, and create mechanisms for meaningful human oversight. The future of AI will be shaped not merely by technological capability but by the wisdom with which we choose to deploy it.',
                summary: '深入分析人工智能的发展前景与潜在风险。',
                tags: ['AI', 'technology', 'ethics', 'future'],
                createdAt: '2025-05-20'
            },
            // C2级别 - 精通级
            {
                id: 'art_c2_001',
                title: 'The Philosophy of Language: Meaning and Communication',
                difficulty: 'C2',
                category: 'philosophy',
                wordCount: 520,
                content: 'The philosophy of language constitutes one of the most intellectually demanding and consequential branches of philosophical inquiry. At its heart lies a deceptively simple question: what is the relationship between words, thoughts, and reality? How do linguistic symbols come to possess meaning, and how does meaning enable communication between minds?\n\nThe investigation of these questions has produced several influential theoretical frameworks. The referential theory of meaning, associated with early analytic philosophers such as Gottlob Frege and Bertrand Russell, posits that the meaning of an expression consists in the object or concept to which it refers. According to this view, the term "apple" means what it does because it stands for a particular kind of fruit in the external world. However, this account encounters difficulties with expressions that lack clear referents, such as fictional entities or abstract concepts.\n\nLudwig Wittgenstein offered a radically different perspective in his later work. He argued that meaning should be understood not through reference but through use—the ways in which linguistic expressions function within specific forms of life and language games. For Wittgenstein, to understand a word is to grasp its role in the practical activities of a community. This approach emphasizes the contextual and social dimensions of meaning that purely referential theories tend to overlook.\n\nNoam Chomsky\'s generative grammar framework shifted attention toward the cognitive structures underlying language use. Chomsky proposed that humans possess an innate faculty for language—a universal grammar—that constrains and enables the acquisition of any natural language. This nativist account suggests that linguistic competence reflects deep properties of the human mind rather than mere social convention.\n\nThe pragmatics tradition, developed by philosophers including J.L. Austin, H.P. Grice, and John Searle, examines how speakers accomplish actions through speech. Austin\'s notion of performative utterances demonstrated that saying something can constitute doing something—promising, ordering, naming, marrying. Grice\'s cooperative principle and conversational maxims illuminated the implicit rules governing successful communication, showing that much of meaning depends on speaker intentions and contextual inference rather than literal semantic content.\n\nContemporary philosophy of language continues to grapple with these foundational issues while addressing new challenges posed by developments in cognitive science, computational linguistics, and cross-cultural communication. Questions about translation, metaphor, indexicality, and the boundaries between language and thought remain active areas of research.\n\nWhat emerges from this rich intellectual tradition is the recognition that language is simultaneously a biological phenomenon, a social institution, a cognitive tool, and a medium of artistic expression. Any comprehensive account must accommodate these multiple dimensions without reducing one to another. The philosophy of language thus remains not merely an academic discipline but a vital resource for understanding what it means to think, communicate, and exist as linguistic beings in a shared world.',
                summary: '深入探讨语言哲学中意义与沟通的核心问题及主要理论流派。',
                tags: ['philosophy', 'language', 'linguistics', 'cognition'],
                createdAt: '2025-06-08'
            }
        ];
    }

    /**
     * 初始化内置生词表
     * 用于生词标注和悬停释义显示
     * @private
     */
    function _initVocabulary() {
        _vocabulary = {
            // A1-A2 基础词汇
            'uniform': { phonetic: '/ˈjuːnɪfɔːrm/', meaning: '制服; 校服', level: 'A2' },
            'cafeteria': { phonetic: '/ˌkæfəˈtɪriə/', meaning: '自助餐厅', level: 'A2' },
            'valuable': { phonetic: '/ˈvæljuəbl/', meaning: '有价值的; 贵重的', level: 'B1' },
            'sustained': { phonetic: '/səˈsteɪnd/', meaning: '持续的; 持久的', level: 'B1' },
            'empathy': { phonetic: '/ˈempəθi/', meaning: '同理心; 共情', level: 'B1' },
            // B1-B2 中级词汇
            'consensus': { phonetic: '/kənˈsensəs/', meaning: '共识; 一致意见', level: 'B2' },
            'unprecedented': { phonetic: '/ʌnˈpresɪdentɪd/', meaning: '史无前例的', level: 'B2' },
            'exacerbates': { phonetic: '/ɪɡˈzæsərbeɪts/', meaning: '使恶化; 加剧', level: 'B2' },
            'diminishes': { phonetic: '/dɪˈmɪnɪʃɪz/', meaning: '减少; 缩减', level: 'B2' },
            'vulnerable': { phonetic: '/ˈvʌlnərəbl/', meaning: '脆弱的; 易受伤害的', level: 'B2' },
            'acidification': { phonetic: '/əˌsɪdɪfɪˈkeɪʃn/', meaning: '酸化', level: 'B2' },
            'neutrality': { phonetic: '/nuːˈtræləti/', meaning: '中立性; 中和', level: 'B2' },
            // C1-C2 高级词汇
            'apprehension': { phonetic: '/ˌæprɪˈhenʃn/', meaning: '忧虑; 担忧; 理解', level: 'C1' },
            'predominantly': { phonetic: '/prɪˈdɒmɪnəntli/', meaning: '主要地; 占主导地位地', level: 'C1' },
            'displacement': { phonetic: '/dɪsˈpleɪsmənt/', meaning: '取代; 替代; 移位', level: 'C1' },
            'obsolescence': { phonetic: '/ˌɒbsəˈlesns/', meaning: '过时; 淘汰', level: 'C1' },
            'malicious': { phonetic: '/məˈlɪʃəs/', meaning: '恶意的; 怀有敌意的', level: 'C1' },
            'existential': { phonetic: '/ˌeɡzɪˈstenʃl/', meaning: '存在主义的; 有关存在的', level: 'C1' },
            'deceptively': { phonetic: '/dɪˈseptɪvli/', meaning: '欺骗性地; 貌似简单地', level: 'C2' },
            'constitutes': { phonetic: '/ˈkɒnstɪtjuːts/', meaning: '构成; 组成; 被认为是', level: 'C2' },
            'posits': { phonetic: '/ˈpɒzɪts/', meaning: '假定; 假设; 提出', level: 'C2' },
            'referential': { phonetic: '/ˌrefəˈrenʃl/', meaning: '指称的; 参照的', level: 'C2' },
            'nativist': { phonetic:/'ˈneɪtɪvɪst/', meaning: '先天论的; 本土主义的', level: 'C2' },
            'performative': { phonetic: '/pəˈfɔːrmətɪv/', meaning: '施事性的; 表演性的', level: 'C2' },
            'inference': { phonetic: '/ˈɪnfərəns/', meaning: '推理; 推断; 结论', level: 'C2' },
            'indexicality': { phonetic: '/ˌɪndekʃiˈæləti/', meaning: '指示性; 索引性', level: 'C2' }
        };
    }

    // ==================== 工具函数 ====================

    /**
     * 生成唯一ID
     * @private
     * @returns {string} 唯一标识符
     */
    function _generateId() {
        return 'rc_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 安全获取DOM元素
     * @private
     * @param {string} id - 元素ID
     * @returns {HTMLElement|null}
     */
    function _getElement(id) {
        return document.getElementById(id);
    }

    /**
     * 将文本按段落分割
     * @private
     * @param {string} text - 原始文本
     * @returns {Array<string>} 段落数组
     */
    function _splitParagraphs(text) {
        if (!text) return [];
        return text.split(/\n\s*\n/).filter(function(p) {
            return p.trim().length > 0;
        });
    }

    /**
     * 统计文本中的单词数
     * @private
     * @param {string} text - 输入文本
     * @returns {number} 单词数量
     */
    function _countWords(text) {
        if (!text) return 0;
        return text.replace(/[^\w\s]/g, '').split(/\s+/).filter(function(w) {
            return w.length > 0;
        }).length;
    }

    /**
     * 格式化时间显示
     * @private
     * @param {number} seconds - 秒数
     * @returns {string} 格式化后的时间字符串
     */
    function _formatTime(seconds) {
        if (!seconds || seconds < 0) seconds = 0;
        var mins = Math.floor(seconds / 60);
        var secs = Math.floor(seconds % 60);
        return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
    }

    /**
     * 计算阅读速度(WPM)
     * @private
     * @param {number} wordCount - 已读词数
     * @param {number} elapsedSeconds - 已用时间(秒)
     * @returns {number} 每分钟阅读词数
     */
    function _calculateWPM(wordCount, elapsedSeconds) {
        if (!elapsedSeconds || elapsedSeconds <= 0) return 0;
        var minutes = elapsedSeconds / 60;
        return Math.round(wordCount / minutes);
    }

    /**
     * 根据文本特征自动评估文章难度
     * 使用基于词汇复杂度和句子长度的启发式算法
     * @private
     * @param {string} content - 文章内容
     * @returns {string} 难度等级 (A1-C2)
     */
    function _assessDifficulty(content) {
        if (!content || content.length === 0) return 'A1';

        var words = content.replace(/[^\w\s]/g, '').split(/\s+/).filter(function(w) {
            return w.length > 0;
        });
        var sentences = content.split(/[.!?]+/).filter(function(s) {
            return s.trim().length > 0;
        });

        if (words.length === 0 || sentences.length === 0) return 'A1';

        // 计算平均句长
        var avgSentenceLength = words.length / sentences.length;

        // 计算复杂词汇比例（超过6个字母的词）
        var complexWords = words.filter(function(w) {
            return w.length > 6;
        });
        var complexRatio = complexWords.length / words.length;

        // 计算综合得分
        var score = avgSentenceLength * 2 + complexRatio * 100;

        // 映射到难度等级
        if (score < 15) return 'A1';
        if (score < 25) return 'A2';
        if (score < 40) return 'B1';
        if (score < 55) return 'B2';
        if (score < 70) return 'C1';
        return 'C2';
    }

    /**
     * 获取难度等级的显示名称和颜色
     * @private
     * @param {string} level - 难度代码
     * @returns {Object} 包含名称和颜色的对象
     */
    function _getDifficultyInfo(level) {
        var info = {
            'A1': { name: '入门 A1', color: '#4CAF50', bgColor: '#E8F5E9' },
            'A2': { name: '基础 A2', color: '#8BC34A', bgColor: '#F1F8E9' },
            'B1': { name: '中级 B1', color: '#FF9800', bgColor: '#FFF3E0' },
            'B2': { name: '中高级 B2', color: '#FF5722', bgColor: '#FBE9E7' },
            'C1': { name: '高级 C1', color: '#9C27B0', bgColor: '#F3E5F5' },
            'C2': { name: '精通 C2', color: '#F44336', bgCOLOR: '#FFEBEE' }
        };
        return info[level] || { name: '未知', color: '#9E9E9E', bgColor: '#F5F5F5' };
    }

    // ==================== 数据持久化 ====================

    /**
     * 将数据保存到localStorage
     * @private
     * @param {string} key - 键名
     * @param {*} value - 要保存的值
     */
    function _saveToStorage(key, value) {
        try {
            localStorage.setItem(_config.storagePrefix + key, JSON.stringify(value));
        } catch (e) {
            console.warn('ReadingCore: 保存数据失败 - ' + key, e);
        }
    }

    /**
     * 从localStorage读取数据
     * @private
     * @param {string} key - 键名
     * @returns {*} 保存的数据，未找到时返回null
     */
    function _loadFromStorage(key) {
        try {
            var data = localStorage.getItem(_config.storagePrefix + key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.warn('ReadingCore: 读取数据失败 - ' + key, e);
            return null;
        }
    }

    /**
     * 加载所有持久化数据
     * @private
     */
    function _loadPersistedData() {
        var savedFavorites = _loadFromStorage('favorites');
        if (savedFavorites && Array.isArray(savedFavorites)) {
            _favorites = savedFavorites;
        }

        var savedBookmarks = _loadFromStorage('bookmarks');
        if (savedBookmarks && Array.isArray(savedBookmarks)) {
            _bookmarks = savedBookmarks;
        }

        var savedHistory = _loadFromStorage('history');
        if (savedHistory && Array.isArray(savedHistory)) {
            _history = savedHistory;
        }
    }

    /**
     * 保存当前阅读进度
     * @private
     */
    function _saveProgress() {
        if (!_currentArticle) return;
        var progressData = {
            articleId: _currentArticle.id,
            position: _readingState.currentPosition,
            timestamp: Date.now(),
            wordsRead: _readingState.totalWordsRead
        };
        _saveToStorage('progress_' + _currentArticle.id, progressData);
    }

    /**
     * 添加阅读历史记录
     * @private
     * @param {string} articleId - 文章ID
     * @param {string} title - 文章标题
     */
    function _addHistoryRecord(articleId, title) {
        var record = {
            id: _generateId(),
            articleId: articleId,
            title: title,
            difficulty: _currentArticle ? _currentArticle.difficulty : '',
            readAt: new Date().toISOString(),
            duration: _readingState.startTime ?
                Math.round((Date.now() - _readingState.startTime) / 1000) : 0,
            wpm: _calculateWPM(
                _readingState.totalWordsRead,
                _readingState.startTime ?
                    (Date.now() - _readingState.startTime) / 1000 : 0
            )
        };

        // 添加到历史记录开头
        _history.unshift(record);

        // 限制最大记录数
        if (_history.length > _config.maxHistoryRecords) {
            _history = _history.slice(0, _config.maxHistoryRecords);
        }

        _saveToStorage('history', _history);
    }

    // ==================== DOM 渲染方法 ====================

    /**
     * 渲染主容器结构
     * @private
     */
    function _renderContainer() {
        if (!_container) return;

        _container.innerHTML =
            '<div class="rc-toolbar">' +
                '<div class="rc-toolbar-left">' +
                    '<select id="rc-difficulty-filter" class="rc-select">' +
                        '<option value="all">全部难度</option>' +
                        '<option value="A1">A1 入门</option>' +
                        '<option value="A2">A2 基础</option>' +
                        '<option value="B1">B1 中级</option>' +
                        '<option value="B2">B2 中高级</option>' +
                        '<option value="C1">C1 高级</option>' +
                        '<option value="C2">C2 精通</option>' +
                    '</select>' +
                    '<select id="rc-category-filter" class="rc-select">' +
                        '<option value="all">全部分类</option>' +
                        '<option value="daily_life">日常生活</option>' +
                        '<option value="education">教育学习</option>' +
                        '<option value="science">科学知识</option>' +
                        '<option value="technology">科技前沿</option>' +
                        '<option value="philosophy">哲学思想</option>' +
                        '<option value="learning">学习方法</option>' +
                    '</select>' +
                '</div>' +
                '<div class="rc-toolbar-right">' +
                    '<button id="rc-btn-history" class="rc-btn rc-btn-secondary" title="阅读历史">历史</button>' +
                    '<button id="rc-btn-favorites" class="rc-btn rc-btn-secondary" title="我的收藏">收藏</button>' +
                '</div>' +
            '</div>' +

            '<div class="rc-main-layout">' +
                '<div id="rc-article-list" class="rc-article-list"></div>' +
                '<div id="rc-reader-panel" class="rc-reader-panel" style="display:none;">' +
                    '<div class="rc-reader-header">' +
                        '<h2 id="rc-article-title" class="rc-article-title"></h2>' +
                        '<div id="rc-article-meta" class="rc-article-meta"></div>' +
                    '</div>' +
                    '<div id="rc-progress-bar" class="rc-progress-bar">' +
                        '<div id="rc-progress-fill" class="rc-progress-fill"></div>' +
                    '</div>' +
                    '<div id="rc-content-area" class="rc-content-area"></div>' +
                    '<div class="rc-reader-footer">' +
                        '<div id="rc-stats-panel" class="rc-stats-panel"></div>' +
                        '<div class="rc-reader-actions">' +
                            '<button id="rc-btn-bookmark" class="rc-btn rc-btn-small" title="添加书签">书签</button>' +
                            '<button id="rc-btn-favorite" class="rc-btn rc-btn-small" title="收藏文章">收藏</button>' +
                            '<button id="rc-btn-back" class="rc-btn rc-btn-small rc-btn-primary" title="返回列表">返回</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +

            '<div id="rc-tooltip" class="rc-tooltip" style="display:none;"></div>';

        // 绑定工具栏事件
        _bindToolbarEvents();
    }

    /**
     * 渲染文章列表
     * @private
     * @param {Array} articles - 要显示的文章数组
     */
    function _renderArticleList(articles) {
        var listEl = _getElement('rc-article-list');
        if (!listEl) return;

        if (!articles || articles.length === 0) {
            listEl.innerHTML =
                '<div class="rc-empty-state">' +
                    '<p>暂无符合条件的文章</p>' +
                    '<p class="rc-empty-hint">尝试调整筛选条件</p>' +
                '</div>';
            return;
        }

        var html = '';
        for (var i = 0; i < articles.length; i++) {
            var art = articles[i];
            var diffInfo = _getDifficultyInfo(art.difficulty);
            var isFavorited = _isFavorite(art.id);

            html +=
                '<div class="rc-article-card" data-id="' + art.id + '">' +
                    '<div class="rc-card-header">' +
                        '<span class="rc-difficulty-badge" style="background:' + diffInfo.bgColor + ';color:' + diffInfo.color + ';">' +
                            diffInfo.name +
                        '</span>' +
                        (isFavorited ? '<span class="rc-fav-star">&#9733;</span>' : '') +
                    '</div>' +
                    '<h3 class="rc-card-title">' + art.title + '</h3>' +
                    '<p class="rc-card-summary">' + art.summary + '</p>' +
                    '<div class="rc-card-footer">' +
                        '<span class="rc-word-count">' + art.wordCount + ' 词</span>' +
                        '<span class="rc-category">' + _getCategoryName(art.category) + '</span>' +
                    '</div>' +
                '</div>';
        }

        listEl.innerHTML = html;

        // 绑定卡片点击事件
        var cards = listEl.querySelectorAll('.rc-article-card');
        for (var j = 0; j < cards.length; j++) {
            cards[j].addEventListener('click', _handleArticleClick);
        }
    }

    /**
     * 渲染文章内容区域
     * @private
     * @param {Object} article - 文章数据对象
     */
    function _renderContent(article) {
        var contentArea = _getElement('rc-content-area');
        var titleEl = _getElement('rc-article-title');
        var metaEl = _getElement('rc-article-meta');

        if (!contentArea) return;

        // 设置标题
        if (titleEl) titleEl.textContent = article.title;

        // 设置元信息
        if (metaEl) {
            var diffInfo = _getDifficultyInfo(article.difficulty);
            metaEl.innerHTML =
                '<span class="rc-difficulty-tag" style="background:' + diffInfo.bgColor + ';color:' + diffInfo.color + ';">' +
                    diffInfo.name +
                '</span>' +
                '<span class="rc-meta-item">' + article.wordCount + ' 词</span>' +
                '<span class="rc-meta-item">' + _getCategoryName(article.category) + '</span>' +
                '<span class="rc-meta-item">' + (article.tags ? article.tags.join(', ') : '') + '</span>';
        }

        // 处理内容：分段并标注生词
        var paragraphs = _splitParagraphs(article.content);
        var contentHtml = '';

        for (var i = 0; i < paragraphs.length; i++) {
            contentHtml += '<p class="rc-paragraph" data-para-index="' + i + '">';
            contentHtml += _processVocabulary(paragraphs[i]);
            contentHtml += '</p>';
        }

        contentArea.innerHTML = contentHtml;

        // 绑定生词悬停事件
        _bindVocabularyEvents(contentArea);

        // 更新收藏按钮状态
        _updateFavoriteButton();
    }

    /**
     * 处理文本中的生词标注
     * 为已知生词添加特殊标记以便悬停显示释义
     * @private
     * @param {string} text - 原始段落文本
     * @returns {string} 处理后的HTML字符串
     */
    function _processVocabulary(text) {
        if (!text) return '';

        // 匹配单词边界（支持带标点的英文单词）
        var result = text.replace(/\b([a-zA-Z]{4,})\b/g, function(match, word) {
            var lowerWord = word.toLowerCase();
            if (_vocabulary[lowerWord]) {
                var vocab = _vocabulary[lowerWord];
                return '<span class="rc-vocab-word" data-word="' + lowerWord + '" ' +
                    'data-phonetic="' + vocab.phonetic + '" ' +
                    'data-meaning="' + vocab.meaning + '">' +
                    word + '</span>';
            }
            return match;
        });

        return result;
    }

    /**
     * 更新阅读统计面板
     * @private
     */
    function _updateStatsPanel() {
        var statsEl = _getElement('rc-stats-panel');
        if (!statsEl) return;

        var elapsed = 0;
        if (_readingState.startTime && _readingState.isReading) {
            elapsed = (Date.now() - _readingState.startTime - _readingState.pausedTime) / 1000;
        }

        var wpm = _calculateWPM(_readingState.totalWordsRead, elapsed);
        var progress = _currentArticle ?
            Math.min(100, Math.round((_readingState.currentPosition / _currentArticle.content.length) * 100)) : 0;

        statsEl.innerHTML =
            '<span class="rc-stat-item">已读: ' + _readingState.totalWordsRead + ' 词</span>' +
            '<span class="rc-stat-item">用时: ' + _formatTime(elapsed) + '</span>' +
            '<span class="rc-stat-item">速度: <strong>' + wpm + '</strong> WPM</span>' +
            '<span class="rc-stat-item">进度: ' + progress + '%</span>';

        // 更新进度条
        var progressFill = _getElement('rc-progress-fill');
        if (progressFill) {
            progressFill.style.width = progress + '%';
        }
    }

    /**
     * 渲染阅读历史面板
     * @private
     */
    function _renderHistoryPanel() {
        var listEl = _getElement('rc-article-list');
        if (!listEl) return;

        if (_history.length === 0) {
            listEl.innerHTML =
                '<div class="rc-empty-state"><p>暂无阅读历史</p></div>';
            return;
        }

        var html = '<div class="rc-history-list">';
        for (var i = 0; i < _history.length; i++) {
            var record = _history[i];
            var date = new Date(record.readAt);
            var dateStr = date.getFullYear() + '-' +
                String(date.getMonth() + 1).padStart(2, '0') + '-' +
                String(date.getDate()).padStart(2, '0') + ' ' +
                String(date.getHours()).padStart(2, '0') + ':' +
                String(date.getMinutes()).padStart(2, '0');

            html +=
                '<div class="rc-history-item" data-article-id="' + record.articleId + '">' +
                    '<div class="rc-history-title">' + record.title + '</div>' +
                    '<div class="rc-history-info">' +
                        '<span>' + dateStr + '</span>' +
                        '<span>' + _formatTime(record.duration) + '</span>' +
                        '<span>' + record.wpm + ' WPM</span>' +
                        '<span class="rc-difficulty-mini">' + record.difficulty + '</span>' +
                    '</div>' +
                '</div>';
        }
        html += '</div>';

        listEl.innerHTML = html;
    }

    /**
     * 渲染收藏列表
     * @private
     */
    function _renderFavoritesPanel() {
        var listEl = _getElement('rc-article-list');
        if (!listEl) return;

        if (_favorites.length === 0) {
            listEl.innerHTML =
                '<div class="rc-empty-state"><p>暂无收藏文章</p><p class="rc-empty-hint">阅读时点击收藏按钮添加</p></div>';
            return;
        }

        // 从文章库中查找收藏的文章
        var favoritedArticles = [];
        for (var i = 0; i < _favorites.length; i++) {
            for (var j = 0; j < _articleLibrary.length; j++) {
                if (_articleLibrary[j].id === _favorites[i]) {
                    favoritedArticles.push(_articleLibrary[j]);
                    break;
                }
            }
        }

        _renderArticleList(favoritedArticles);
    }

    /**
     * 显示生词提示框
     * @private
     * @param {Event} event - 鼠标事件
     */
    function _showTooltip(event) {
        var target = event.target;
        if (!target.classList.contains('rc-vocab-word')) return;

        var tooltip = _getElement('rc-tooltip');
        if (!tooltip) return;

        var word = target.getAttribute('data-word');
        var phonetic = target.getAttribute('data-phonetic');
        var meaning = target.getAttribute('data-meaning');

        tooltip.innerHTML =
            '<strong>' + word + '</strong> ' + phonetic + '<br/>' +
            '<span class="rc-tooltip-meaning">' + meaning + '</span>';

        tooltip.style.display = 'block';
        tooltip.style.left = (event.pageX + 10) + 'px';
        tooltip.style.top = (event.pageY + 10) + 'px';
    }

    /**
     * 隐藏生词提示框
     * @private
     */
    function _hideTooltip() {
        var tooltip = _getElement('rc-tooltip');
        if (tooltip) {
            tooltip.style.display = 'none';
        }
    }

    // ==================== 辅助方法 ====================

    /**
     * 获取分类的中文名称
     * @private
     * @param {string} category - 分类代码
     * @returns {string} 中文名称
     */
    function _getCategoryName(category) {
        var names = {
            'daily_life': '日常生活',
            'education': '教育学习',
            'science': '科学知识',
            'technology': '科技前沿',
            'philosophy': '哲学思想',
            'learning': '学习方法'
        };
        return names[category] || category;
    }

    /**
     * 检查文章是否已被收藏
     * @private
     * @param {string} articleId - 文章ID
     * @returns {boolean}
     */
    function _isFavorite(articleId) {
        return _favorites.indexOf(articleId) !== -1;
    }

    /**
     * 更新收藏按钮的显示状态
     * @private
     */
    function _updateFavoriteButton() {
        var btn = _getElement('rc-btn-favorite');
        if (!btn || !_currentArticle) return;

        if (_isFavorite(_currentArticle.id)) {
            btn.textContent = '已收藏';
            btn.classList.add('rc-btn-active');
        } else {
            btn.textContent = '收藏';
            btn.classList.remove('rc-btn-active');
        }
    }

    // ==================== 事件处理 ====================

    /**
     * 绑定工具栏事件
     * @private
     */
    function _bindToolbarEvents() {
        var diffFilter = _getElement('rc-difficulty-filter');
        var catFilter = _getElement('rc-category-filter');
        var historyBtn = _getElement('rc-btn-history');
        var favBtn = _getElement('rc-btn-favorites');

        if (diffFilter) {
            diffFilter.addEventListener('change', _handleFilterChange);
        }
        if (catFilter) {
            catFilter.addEventListener('change', _handleFilterChange);
        }
        if (historyBtn) {
            historyBtn.addEventListener('click', function() {
                _renderHistoryPanel();
            });
        }
        if (favBtn) {
            favBtn.addEventListener('click', function() {
                _renderFavoritesPanel();
            });
        }
    }

    /**
     * 绑定生词相关的事件
     * @private
     * @param {HTMLElement} container - 内容容器元素
     */
    function _bindVocabularyEvents(container) {
        if (!container) return;

        container.addEventListener('mouseover', _showTooltip);
        container.addEventListener('mouseout', _hideTooltip);
    }

    /**
     * 绑定阅读器操作按钮事件
     * @private
     */
    function _bindReaderEvents() {
        var bookmarkBtn = _getElement('rc-btn-bookmark');
        var favoriteBtn = _getElement('rc-btn-favorite');
        var backBtn = _getElement('rc-btn-back');

        if (bookmarkBtn) {
            bookmarkBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                _handleBookmark();
            });
        }
        if (favoriteBtn) {
            favoriteBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                _handleFavoriteToggle();
            });
        }
        if (backBtn) {
            backBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                _handleBackToList();
            });
        }
    }

    /**
     * 处理筛选条件变更
     * @private
     */
    function _handleFilterChange() {
        var diffFilter = _getElement('rc-difficulty-filter');
        var catFilter = _getElement('rc-category-filter');

        var difficulty = diffFilter ? diffFilter.value : 'all';
        var category = catFilter ? catFilter.value : 'all';

        var filtered = _filterArticles(difficulty, category);
        _renderArticleList(filtered);
    }

    /**
     * 处理文章卡片点击
     * @private
     * @param {Event} event - 点击事件
     */
    function _handleArticleClick(event) {
        var card = event.currentTarget;
        var articleId = card.getAttribute('data-id');
        loadArticle(articleId);
    }

    /**
     * 处理书签操作
     * @private
     */
    function _handleBookmark() {
        if (!_currentArticle) return;

        var bookmark = {
            id: _generateId(),
            articleId: _currentArticle.id,
            title: _currentArticle.title,
            position: _readingState.currentPosition,
            createdAt: new Date().toISOString()
        };

        _bookmarks.push(bookmark);
        _saveToStorage('bookmarks', _bookmarks);

        alert('书签已添加！位置: 第 ' + Math.round(_readingState.currentPosition / 100) + ' 字符处');
    }

    /**
     * 处理收藏切换
     * @private
     */
    function _handleFavoriteToggle() {
        if (!_currentArticle) return;

        var idx = _favorites.indexOf(_currentArticle.id);
        if (idx !== -1) {
            _favorites.splice(idx, 1);
        } else {
            _favorites.push(_currentArticle.id);
        }

        _saveToStorage('favorites', _favorites);
        _updateFavoriteButton();
    }

    /**
     * 处理返回列表
     * @private
     */
    function _handleBackToList() {
        // 保存阅读记录
        if (_currentArticle && _readingState.isReading) {
            _addHistoryRecord(_currentArticle.id, _currentArticle.title);
            _saveProgress();
        }

        // 重置阅读状态
        _resetReadingState();

        // 切换视图
        var listPanel = _getElement('rc-article-list');
        var readerPanel = _getElement('rc-reader-panel');

        if (listPanel) listPanel.style.display = 'block';
        if (readerPanel) readerPanel.style.display = 'none';

        // 重新渲染列表
        _handleFilterChange();
    }

    /**
     * 重置阅读状态
     * @private
     */
    function _resetReadingState() {
        _readingState = {
            startTime: null,
            lastActiveTime: null,
            totalWordsRead: 0,
            currentPosition: 0,
            isReading: false,
            pausedTime: 0
        };
        _currentArticle = null;
    }

    /**
     * 启动自动保存定时器
     * @private
     */
    function _startAutoSave() {
        if (_autoSaveTimer) clearInterval(_autoSaveTimer);
        _autoSaveTimer = setInterval(function() {
            if (_readingState.isReading) {
                _saveProgress();
                _updateStatsPanel();
            }
        }, _config.autoSaveInterval);
    }

    // ==================== 公开API方法 ====================

    /**
     * 初始化模块
     * 创建DOM结构、加载数据、绑定事件
     * @public
     * @param {Object} [options] - 配置选项
     * @param {string} [options.containerId] - 容器元素ID
     * @returns {boolean} 是否初始化成功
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
            console.error('ReadingCore: 找不到容器元素 #' + _config.containerId);
            return false;
        }

        // 初始化数据
        _initSampleArticles();
        _initVocabulary();
        _loadPersistedData();

        // 渲染界面
        _renderContainer();
        _renderArticleList(_articleLibrary);
        _bindReaderEvents();

        // 启动自动保存
        _startAutoSave();

        console.log('ReadingCore: 模块初始化完成');
        return true;
    }

    /**
     * 加载并显示指定文章
     * @public
     * @param {string} articleId - 文章ID
     * @returns {boolean} 是否加载成功
     */
    function loadArticle(articleId) {
        var article = null;
        for (var i = 0; i < _articleLibrary.length; i++) {
            if (_articleLibrary[i].id === articleId) {
                article = _articleLibrary[i];
                break;
            }
        }

        if (!article) {
            console.error('ReadingCore: 未找到文章 - ' + articleId);
            return false;
        }

        _currentArticle = article;

        // 初始化阅读状态
        _readingState = {
            startTime: Date.now(),
            lastActiveTime: Date.now(),
            totalWordsRead: 0,
            currentPosition: 0,
            isReading: true,
            pausedTime: 0
        };

        // 尝试恢复之前的阅读进度
        var savedProgress = _loadFromStorage('progress_' + articleId);
        if (savedProgress && savedProgress.position) {
            _readingState.currentPosition = savedProgress.position;
            _readingState.totalWordsRead = savedProgress.wordsRead || 0;
        }

        // 切换到阅读视图
        var listPanel = _getElement('rc-article-list');
        var readerPanel = _getElement('rc-reader-panel');

        if (listPanel) listPanel.style.display = 'none';
        if (readerPanel) readerPanel.style.display = 'block';

        // 渲染内容
        _renderContent(article);
        _updateStatsPanel();

        // 启动统计更新定时器
        _startStatsUpdate();

        return true;
    }

    /**
     * 启动统计数据更新循环
     * @private
     */
    function _startStatsUpdate() {
        if (_statsUpdateTimer) clearInterval(_statsUpdateTimer);
        _statsUpdateTimer = setInterval(function() {
            if (_readingState.isReading) {
                // 更新已读词数（基于滚动位置估算）
                var contentArea = _getElement('rc-content-area');
                if (contentArea) {
                    var scrollPercent = contentArea.scrollTop /
                        (contentArea.scrollHeight - contentArea.clientHeight);
                    if (_currentArticle) {
                        _readingState.totalWordsRead = Math.round(
                            _currentArticle.wordCount * Math.min(1, scrollPercent)
                        );
                        _readingState.currentPosition = Math.round(
                            _currentArticle.content.length * Math.min(1, scrollPercent)
                        );
                    }
                }
                _updateStatsPanel();
            }
        }, 2000);
    }

    /** @type {number} 统计更新定时器 */
    var _statsUpdateTimer = null;

    /**
     * 筛选文章
     * @public
     * @param {string} [difficulty] - 难度过滤条件 ('all' 表示不过滤)
     * @param {string} [category] - 分类过滤条件 ('all' 表示不过滤)
     * @returns {Array} 筛选后的文章数组
     */
    function _filterArticles(difficulty, category) {
        var result = _articleLibrary.slice();

        if (difficulty && difficulty !== 'all') {
            result = result.filter(function(a) {
                return a.difficulty === difficulty;
            });
        }

        if (category && category !== 'all') {
            result = result.filter(function(a) {
                return a.category === category;
            });
        }

        return result;
    }

    /**
     * 获取筛选后的文章列表
     * @public
     * @param {string} [difficulty] - 难度过滤
     * @param {string} [category] - 分类过滤
     * @returns {Array}
     */
    function getArticles(difficulty, category) {
        return _filterArticles(difficulty, category);
    }

    /**
     * 获取所有文章
     * @public
     * @returns {Array} 全部文章数组
     */
    function getAllArticles() {
        return _articleLibrary.slice();
    }

    /**
     * 添加自定义文章到文章库
     * @public
     * @param {Object} articleData - 文章数据
     * @param {string} articleData.title - 标题
     * @param {string} articleData.content - 内容
     * @param {string} [articleData.category] - 分类
     * @returns {Object} 创建的文章对象
     */
    function addArticle(articleData) {
        if (!articleData || !articleData.title || !articleData.content) {
            console.error('ReadingCore: 文章数据不完整');
            return null;
        }

        var article = {
            id: 'art_custom_' + _generateId(),
            title: articleData.title,
            difficulty: _assessDifficulty(articleData.content),
            category: articleData.category || 'learning',
            wordCount: _countWords(articleData.content),
            content: articleData.content,
            summary: articleData.summary || articleData.content.substring(0, 100) + '...',
            tags: articleData.tags || [],
            createdAt: new Date().toISOString().split('T')[0]
        };

        _articleLibrary.push(article);
        return article;
    }

    /**
     * 获取当前阅读速度
     * @public
     * @returns {Object} 速度信息 {wpm, wordsRead, elapsedTime}
     */
    function getReadingSpeed() {
        var elapsed = 0;
        if (_readingState.startTime && _readingState.isReading) {
            elapsed = (Date.now() - _readingState.startTime - _readingState.pausedTime) / 1000;
        }

        return {
            wpm: _calculateWPM(_readingState.totalWordsRead, elapsed),
            wordsRead: _readingState.totalWordsRead,
            elapsedTime: elapsed
        };
    }

    /**
     * 获取阅读历史记录
     * @public
     * @returns {Array} 历史记录数组
     */
    function getHistory() {
        return _history.slice();
    }

    /**
     * 清空阅读历史
     * @public
     */
    function clearHistory() {
        _history = [];
        _saveToStorage('history', []);
    }

    /**
     * 获取收藏列表
     * @public
     * @returns {Array} 收藏的文章ID数组
     */
    function getFavorites() {
        return _favorites.slice();
    }

    /**
     * 获取书签列表
     * @public
     * @returns {Array} 书签数组
     */
    function getBookmarks() {
        return _bookmarks.slice();
    }

    /**
     * 手动评估文章难度
     * @public
     * @param {string} content - 文章内容
     * @returns {string} 难度等级
     */
    function assessDifficulty(content) {
        return _assessDifficulty(content);
    }

    /**
     * 获取难度统计信息
     * @public
     * @returns {Object} 各难度级别的文章数量统计
     */
    function getDifficultyStats() {
        var stats = { 'A1': 0, 'A2': 0, 'B1': 0, 'B2': 0, 'C1': 0, 'C2': 0 };
        for (var i = 0; i < _articleLibrary.length; i++) {
            var d = _articleLibrary[i].difficulty;
            if (stats.hasOwnProperty(d)) {
                stats[d]++;
            }
        }
        return stats;
    }

    /**
     * 获取生词表
     * @public
     * @returns {Object} 生词表副本
     */
    function getVocabulary() {
        var copy = {};
        for (var key in _vocabulary) {
            if (_vocabulary.hasOwnProperty(key)) {
                copy[key] = _vocabulary[key];
            }
        }
        return copy;
    }

    /**
     * 添加生词到生词表
     * @public
     * @param {string} word - 单词
     * @param {Object} vocabInfo - 词汇信息 {phonetic, meaning, level}
     */
    function addVocabulary(word, vocabInfo) {
        if (!word || !vocabInfo) return;
        _vocabulary[word.toLowerCase()] = {
            phonetic: vocabInfo.phonetic || '',
            meaning: vocabInfo.meaning || '',
            level: vocabInfo.level || 'B1'
        };
    }

    /**
     * 销毁模块，释放资源
     * @public
     */
    function destroy() {
        if (_autoSaveTimer) clearInterval(_autoSaveTimer);
        if (_statsUpdateTimer) clearInterval(_statsUpdateTimer);

        // 保存最终状态
        if (_readingState.isReading && _currentArticle) {
            _addHistoryRecord(_currentArticle.id, _currentArticle.title);
            _saveProgress();
        }

        if (_container) {
            _container.innerHTML = '';
        }

        _resetReadingState();
        console.log('ReadingCore: 模块已销毁');
    }

    // ==================== 返回公开API ====================

    return {
        init: init,
        loadArticle: loadArticle,
        getArticles: getArticles,
        getAllArticles: getAllArticles,
        addArticle: addArticle,
        getReadingSpeed: getReadingSpeed,
        getHistory: getHistory,
        clearHistory: clearHistory,
        getFavorites: getFavorites,
        getBookmarks: getBookmarks,
        assessDifficulty: assessDifficulty,
        getDifficultyStats: getDifficultyStats,
        getVocabulary: getVocabulary,
        addVocabulary: addVocabulary,
        destroy: destroy
    };

})();
