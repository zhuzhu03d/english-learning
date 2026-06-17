/**
 * ============================================================================
 * SpeakingPronunciation - 发音评分模块 (Pronunciation Scoring Module)
 * ============================================================================
 *
 * 功能概述：
 * - Web Speech API (SpeechRecognition) 集成用于发音评估
 * - 发音评分算法（模拟实现）：准确度、流利度、完整度、语调
 * - 每个维度分数范围 0-100
 * - 参考文本与用户发音的逐词对比和准确度标记
 * - 单词的音标显示（IPA国际音标）
 * - 中国ESL学习者常见发音错误检测（th/v/w, l/r, s/z 等）
 * - 练习模式：显示文本 -> 用户朗读 -> 对比 -> 评分
 * - 难度分级：单词 -> 句子 -> 段落
 * - 分类发音练习题库（含困难单词）
 * - 进度跟踪（localStorage持久化）
 * - 详细反馈生成（哪些词发音不准、改进建议）
 * - 音频分析辅助工具（基频检测模拟、节奏分析）
 * - 用户发音与参考文本的逐词对比
 * - 颜色编码反馈（绿色=良好，黄色=可接受，红色=需改进）
 * - 与 SpeakingCore 会话系统的集成接口
 *
 * 依赖：Web Speech API (SpeechRecognition), localStorage
 * 兼容性：ES5，Chrome 33+, Edge 79+ (需浏览器支持 SpeechRecognition)
 *
 * @module SpeakingPronunciation
 * @author English Learning Platform
 * @version 1.0.0
 * ============================================================================
 */
var SpeakingPronunciation = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 配置项 */
    var _config = {
        storagePrefix: 'speaking_pronun_',
        language: 'en-US',                    // 识别语言
        continuousMode: false,                // 是否连续识别模式
        interimResults: true,                 // 是否返回中间结果
        maxAlternatives: 3,                   // 最大候选结果数
        scoringSensitivity: 'normal',         // 评分敏感度: strict/normal/lenient
        practiceHistoryLimit: 200             // 历史记录上限
    };

    /** 当前练习状态 */
    var _practiceState = {
        mode: 'idle',           // idle | listening | recording | analyzing | result
        currentText: '',        // 当前练习文本
        referenceText: '',      // 参考文本（原始）
        recognizedText: '',     // 语音识别结果
        difficulty: 'sentence', // word | sentence | paragraph
        startTime: null,
        endTime: null,
        wordResults: [],        // 逐词分析结果
        overallScore: null      // 总分
    };

    /** SpeechRecognition 实例 */
    var _recognition = null;

    /** 是否已初始化 */
    var _initialized = false;

    /** 浏览器是否支持 SpeechRecognition */
    var _isSupported = false;

    /* ======================== IPA 音标数据 ======================== */

    /**
     * 常用英文单词的 IPA 音标映射表
     * 包含美式英语 (GA) 和英式英语 (RP) 音标
     * @private
     */
    var _ipaDictionary = {
        // ---- 元音易混淆词 ----
        'the': { ipa: '/ðə/', stress: 0 },
        'this': { ipa: '/ðɪs/', stress: 0 },
        'that': { ipa: '/ðæt/', stress: 1 },
        'there': { ipa: '/ðer/', stress: 1 },
        'think': { ipa: '/θɪŋk/', stress: 1 },
        'three': { ipa: '/θriː/', stress: 1 },
        'through': { ipa: '/θruː/', stress: 1 },
        'world': { ipa: '/wɜːrld/', stress: 1 },
        'work': { ipa: '/wɜːrk/', stress: 1 },
        'word': { ipa: '/wɜːrd/', stress: 1 },
        'very': { ipa: '/ˈveri/', stress: 1 },
        'video': { ipa: '/ˈvɪdioʊ/', stress: 1 },
        'view': { ipa: '/vjuː/', stress: 1 },
        'water': { ipa: '/ˈwɔːtər/', stress: 1 },
        'window': { ipa: '/ˈwɪndoʊ/', stress: 1 },
        'right': { ipa: '/raɪt/', stress: 1 },
        'light': { ipa: '/laɪt/', stress: 1 },
        'night': { ipa: '/naɪt/', stress: 1 },
        'write': { ipa: '/raɪt/', stress: 1 },

        // ---- 辅音易混淆词 (l/r) ----
        'read': { ipa: '/riːd/', stress: 1 },
        'red': { ipa: '/red/', stress: 1 },
        'lead': { ipa: '/liːd/', stress: 1 },
        'led': { ipa: '/led/', stress: 1 },
        'road': { ipa: '/roʊd/', stress: 1 },
        'load': { ipa: '/loʊd/', stress: 1 },
        'long': { ipa: '/lɔːŋ/', stress: 1 },
        'wrong': { ipa: '/rɔːŋ/', stress: 1 },
        'collect': { ipa: '/kəˈlekt/', stress: 2 },
        'correct': { ipa: '/kəˈrekt/', stress: 2 },

        // ---- 辅音易混淆词 (s/z) ----
        'sink': { ipa: '/sɪŋk/', stress: 1 },
        'zinc': { ipa: '/zɪŋk/', stress: 1 },
        'sip': { ipa: '/sɪp/', stress: 1 },
        'zip': { ipa: '/zɪp/', stress: 1 },
        'bus': { ipa: '/bʌs/', stress: 1 },
        'buzz': { ipa: '/bʌz/', stress: 1 },
        'face': { ipa: '/feɪs/', stress: 1 },
        'phase': { ipa: '/feɪz/', stress: 1 },

        // ---- th 音 ----
        'thank': { ipa: '/θæŋk/', stress: 1 },
        'than': { ipa: '/ðæn/', stress: 1 },
        'those': { ipa: '/ðoʊz/', stress: 1 },
        'though': { ipa: '/ðoʊ/', stress: 1 },
        'weather': { ipa: '/ˈweðər/', stress: 1 },
        'whether': { ipa: '/ˈweðər/', stress: 1 },
        'breathe': { ipa: '/briːð/', stress: 1 },
        'breath': { ipa: '/breθ/', stress: 1 },

        // ---- 常用基础词汇 ----
        'hello': { ipa: '/həˈloʊ/', stress: 2 },
        'good': { ipa: '/ɡʊd/', stress: 1 },
        'morning': { ipa: '/ˈmɔːrnɪŋ/', stress: 1 },
        'please': { ipa: '/pliːz/', stress: 1 },
        'student': { ipa: '/ˈstuːdnt/', stress: 1 },
        'teacher': { ipa: '/ˈtiːtʃər/', stress: 1 },
        'english': { ipa: '/ˈɪŋɡlɪʃ/', stress: 1 },
        'language': { ipa: '/ˈlæŋɡwɪdʒ/', stress: 1 },
        'practice': { ipa: '/ˈpræktɪs/', stress: 1 },
        'pronunciation': { ipa: '/prəˌnʌnsiˈeɪʃn/', stress: 3 },
        'important': { ipa: '/ɪmˈpɔːrtnt/', stress: 2 },
        'different': { ipa: '/ˈdɪfərənt/', stress: 1 },
        'difficult': { ipa: '/ˈdɪfɪkəlt/', stress: 1 },
        'beautiful': { ipa: '/ˈbjuːtɪfl/', stress: 1 },
        'comfortable': { ipa: '/ˈkʌmftəbl/', stress: 1 },
        'interesting': { ipa: '/ˈɪntrəstɪŋ/', stress: 1 },
        'experience': { ipa: '/ɪkˈspɪriəns/', stress: 2 },
        'opportunity': { ipa: '/ˌɑːpərˈtuːnəti/', stress: 3 },
        'environment': { { ipa: '/ɪnˈvaɪrənmənt/', stress: 2 } },
        'temperature': { ipa: '/ˈtemprətʃʊr/', stress: 1 },
        'vegetable': { ipa: '/ˈvedʒtəbl/', stress: 1 },
        'chocolate': { ipa: '/ˈtʃɑːklət/', stress: 1 },
        'schedule': { ipa: '/ˈskedʒuːl/', stress: 1 },
        'clothes': { ipa: '/kloʊðz/', stress: 1 },
        'month': { ipa: '/mʌnθ/', stress: 1 },
        'fifth': { ipa: '/fɪfθ/', stress: 1 },
        'sixth': { ipa: '/sɪksθ/', stress: 1 }
    };

    /* ======================== 中国学习者常见发音问题 ======================== */

    /**
     * 中国ESL学习者常见发音错误模式库
     * 用于检测和提示特定类型的发音问题
     * @private
     */
    var _commonMistakes = [
        {
            pattern: 'th',
            type: 'dental_fricative',
            description: 'th 音 (齿擦音)',
            mistake: '常被替换为 /s/, /z/, /d/ 或 /t/',
            examples: ['think (不是 sink)', 'this (不是 zis)', 'three (不是 tree)'],
            tips: ['将舌尖轻轻放在上下齿之间', '送气但不声带振动(清音th)', '声带振动但不送气(浊音th)'],
            severity: 'high'
        },
        {
            pattern: 'v/w',
            type: 'labiodental_vs_bilabial',
            description: 'v 和 w 的区分',
            mistake: 'v 常发成 w 的音',
            examples: ['very (不是 wery)', 'video (不是 wideo)', 'vote (不是 wote)'],
            tips: ['上齿轻触下唇发 v 音', 'w 音嘴唇圆拢但不接触牙齿'],
            severity: 'medium'
        },
        {
            pattern: 'l/r',
            type: 'lateral_vs_rhotic',
            description: 'l 和 r 的区分',
            mistake: '两个音容易混淆或都发成类似的音',
            examples: ['read (不是 lead)', 'light (不是 right)', 'long (不是 wrong)'],
            tips: ['l: 舌尖抵住上齿龈', 'r: 舌尖不接触上颚，舌身向后缩'],
            severity: 'high'
        },
        {
            pattern: 's/z',
            patternAlt: 's-z',
            type: 'fricative_voicing',
            description: 's 和 z (清浊摩擦音)',
            mistake: 'z 尾音常丢失或发成 s',
            examples: ['is (不是 iss)', 'dogs (不是 dogs-s)', 'plays (不是 plays-s)'],
            tips: ['s: 清音，无声带振动', 'z: 浊音，声带振动'],
            severity: 'medium'
        },
        {
            pattern: 'ng',
            type: 'velar_nasal',
            description: 'ng 后鼻音',
            mistake: '常多加一个 /g/ 音',
            examples: ['going (不是 going-g)', 'thinking (不是 thinking-g)', 'sing (不是 sing-g)'],
            tips: ['舌后部抵住软腭，气流从鼻腔出', '不要在后面加 g 的爆破音'],
            severity: 'medium'
        },
        {
            pattern: 'er/ir/ur',
            type: 'r_colored_vowel',
            description: '卷舌元音 (r-colored vowel)',
            mistake: '常发成纯元音不带卷舌',
            examples: ['worker (不是 work-ah)', 'bird (不是 bud)', 'turn (不是 ton)'],
            tips: ['发音时舌尖向内卷起', '同时保持元音的完整性'],
            severity: 'low'
        },
        {
            pattern: 'ae',
            type: 'open_e',
            description: '/æ/ 音 (梅花音)',
            mistake: '常发成 /e/ 或 /a:/',
            examples: ['cat (不是 ket)', 'bad (不是 bed)', 'man (不是 men)'],
            tips: ['嘴张大，类似微笑状', '舌位低平，短促有力'],
            severity: 'medium'
        },
        {
            pattern: 'i:',
            type: 'long_i',
            description: '/iː/ 长元音',
            mistake: '长度不够，发得太短',
            examples: ['sheep (不是 ship)', 'leave (不是 live)', 'heat (不是 hit)'],
            tips: ['保持足够长的时长', '嘴角向两边拉开呈微笑状'],
            severity: 'low'
        }
    ];

    /* ======================== 练习题库 ======================== */

    /**
     * 内置发音练习题库
     * 按难度分级：word(单词), sentence(句子), paragraph(段落)
     * @private
     */
    var _exerciseBank = [
        // ===== 单词级别 (Word Level) =====
        {
            id: 'ex_w_001',
            level: 'word',
            category: 'th_sounds',
            categoryName: 'th 音练习',
            title: 'Th Sounds Practice',
            words: ['think', 'this', 'three', 'through', 'weather', 'thank', 'breathe', 'breath'],
            difficulty: 'hard',
            focusPattern: 'th',
            hints: ['注意清音 th (/θ/) 和浊音 th (/ð/) 的区别']
        },
        {
            id: 'ex_w_002',
            level: 'word',
            category: 'v_w_sounds',
            categoryName: 'V/W 区分练习',
            title: 'V and W Distinction',
            words: ['very', 'video', 'view', 'vine', 'wine', 'vet', 'wet', 'vest', 'west'],
            difficulty: 'medium',
            focusPattern: 'v/w',
            hints: ['v 需要上齿接触下唇', 'w 只是圆唇']
        },
        {
            id: 'ex_w_003',
            level: 'word',
            category: 'l_r_sounds',
            categoryName: 'L/R 区分练习',
            title: 'L and R Distinction',
            words: ['read', 'lead', 'red', 'led', 'right', 'light', 'road', 'load', 'long', 'wrong'],
            difficulty: 'hard',
            focusPattern: 'l/r',
            hints: ['l 是边音，舌尖抵住齿龈', 'r 是近音，舌尖卷起']
        },
        {
            id: 'ex_w_004',
            level: 'word',
            category: 'final_sounds',
            categoryName: '词尾辅音练习',
            title: 'Final Consonant Sounds',
            words: ['cats', 'dogs', 'plays', 'goes', 'watches', 'washes', 'needed', 'wanted'],
            difficulty: 'medium',
            focusPattern: 'endings',
            hints: ['注意词尾的清浊变化', 'ed 在不同情况下的发音']
        },
        {
            id: 'ex_w_005',
            level: 'word',
            category: 'stress',
            categoryName: '重音练习',
            title: 'Word Stress Practice',
            words: ['important', 'pronunciation', 'environment', 'opportunity', 'comfortable', 'vegetable'],
            difficulty: 'medium',
            focusPattern: 'stress',
            hints: ['重读音节要读得更长更响亮', '非重读音节弱化为 schwa /ə/']
        },

        // ===== 句子级别 (Sentence Level) =====
        {
            id: 'ex_s_001',
            level: 'sentence',
            category: 'daily',
            categoryName: '日常表达',
            title: 'Daily Expressions',
            sentences: [
                'Good morning, how are you today?',
                'I would like a cup of coffee, please.',
                'The weather is really beautiful this morning.',
                'Could you tell me where the nearest station is?'
            ],
            difficulty: 'easy',
            focusPoints: ['连读', '语调', '节奏']
        },
        {
            id: 'ex_s_002',
            level: 'sentence',
            category: 'business',
            categoryName: '商务表达',
            title: 'Business Expressions',
            sentences: [
                'I think we should schedule a meeting to discuss the proposal.',
                'The project deadline is next Friday, so we need to work efficiently.',
                'Could you please send me the report by the end of the day?',
                'I appreciate your feedback on our presentation.'
            ],
            difficulty: 'medium',
            focusPoints: ['专业术语', '正式语气', '清晰表达']
        },
        {
            id: 'ex_s_003',
            level: 'sentence',
            category: 'academic',
            categoryName: '学术表达',
            title: 'Academic Expressions',
            sentences: [
                'The results of this study indicate a significant correlation between the two variables.',
                'Furthermore, it is important to consider the implications of these findings for future research.',
                'In conclusion, the evidence suggests that further investigation is warranted.'
            ],
            difficulty: 'hard',
            focusPoints: ['长难句节奏', '学术词汇', '逻辑连接词']
        },
        {
            id: 'ex_s_004',
            level: 'sentence',
            category: 'emotion',
            categoryName: '情感表达',
            title: 'Emotional Expression',
            sentences: [
                'I am absolutely thrilled about this wonderful opportunity!',
                'To be honest, I was quite disappointed with the result.',
                'I cannot express how grateful I am for your help.',
                'That is exactly what I was hoping to hear!'
            ],
            difficulty: 'medium',
            focusPoints: ['情感语调', '强调方式', '语气强度']
        },
        {
            id: 'ex_s_005',
            level: 'sentence',
            category: 'numbers',
            categoryName: '数字与数据',
            title: 'Numbers and Data',
            sentences: [
                'The population of this city is approximately three point five million.',
                'Our revenue increased by twenty-three percent compared to last year.',
                'The meeting is scheduled for the fifteenth of March at nine thirty.',
                'The temperature dropped to negative five degrees last night.'
            ],
            difficulty: 'medium',
            focusPoints: ['数字发音', '小数点', '日期时间']
        },

        // ===== 段落级别 (Paragraph Level) =====
        {
            id: 'ex_p_001',
            level: 'paragraph',
            category: 'self_intro',
            categoryName: '自我介绍',
            title: 'Self Introduction Paragraph',
            text: 'Hello, my name is Sarah Chen. I am currently a graduate student majoring in Computer Science at Beijing University. I have been studying English for over ten years, and I am particularly interested in improving my speaking skills. In my free time, I enjoy reading novels and watching English movies. I believe that consistent practice is the key to mastering any language, and I am committed to improving every day.',
            difficulty: 'medium',
            focusPoints: ['整体流畅性', '自然停顿', '自我表达的自信感'],
            wordCount: 78
        },
        {
            id: 'ex_p_002',
            level: 'paragraph',
            category: 'description',
            categoryName: '描述段落',
            title: 'Descriptive Paragraph',
            text: 'The old library stood at the corner of Maple Street, its brick facade weathered by decades of wind and rain. Through the tall arched windows, warm golden light spilled onto the pavement, inviting passersby to step inside. The smell of old paper and polished wood greeted visitors at the door, while the soft sound of turning pages created an atmosphere of peaceful concentration. Every shelf told a story, every book held a world waiting to be discovered.',
            difficulty: 'hard',
            focusPoints: ['描述性语言', '画面感的传达', '节奏的变化'],
            wordCount: 72
        },
        {
            id: 'ex_p_003',
            level: 'paragraph',
            category: 'opinion',
            categoryName: '观点表达',
            title: 'Opinion Paragraph',
            text: 'In my opinion, learning a foreign language is one of the most valuable investments a person can make. Not only does it open doors to new cultures and perspectives, but it also enhances cognitive abilities such as problem-solving and critical thinking. Furthermore, in today\'s globalized world, being bilingual or multilingual significantly increases career opportunities. While the process can be challenging and requires patience and dedication, the rewards far outweigh the difficulties.',
            difficulty: 'hard',
            focusPoints: ['论证结构', '连接词的使用', '观点的表达力度'],
            wordCount: 82
        }
    ];

    /* ======================== 事件系统 ======================== */

    var _listeners = {};

    function on(event, handler) {
        if (!_listeners[event]) _listeners[event] = [];
        _listeners[event].push(handler);
    }

    function off(event, handler) {
        if (!_listeners[event]) return;
        if (!handler) {
            _listeners[event] = [];
        } else {
            var filtered = [];
            for (var i = 0; i < _listeners[event].length; i++) {
                if (_listeners[event][i] !== handler) filtered.push(_listeners[event][i]);
            }
            _listeners[event] = filtered;
        }
    }

    function _emitEvent(event, data) {
        if (!_listeners[event]) return;
        for (var i = 0; i < _listeners[event].length; i++) {
            try {
                _listeners[event][i](data);
            } catch (e) {
                console.error('SpeakingPronunciation 事件错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== 工具函数 ======================== */

    function _generateId() {
        return 'sp_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    function _getTimestamp() {
        var now = new Date();
        return now.getFullYear() + '-' +
            _padZero(now.getMonth() + 1) + '-' + _padZero(now.getDate()) + ' ' +
            _padZero(now.getHours()) + ':' + _padZero(now.getMinutes()) + ':' + _padZero(now.getSeconds());
    }

    function _padZero(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    function _storage(key, value) {
        var fullKey = _config.storagePrefix + key;
        if (value === undefined) {
            try {
                var data = localStorage.getItem(fullKey);
                return data ? JSON.parse(data) : null;
            } catch (e) { return null; }
        } else {
            try {
                localStorage.setItem(fullKey, JSON.stringify(value));
            } catch (e) {
                console.warn('SpeakingPronunciation: 存储写入失败');
            }
        }
    }

    /**
     * 将文本分割为单词数组（去除标点）
     * @private
     * @param {string} text
     * @returns {Array}
     */
    function _tokenize(text) {
        if (!text) return [];
        return text.toLowerCase()
            .replace(/[.,!?;:'"()\[\]{}""''—–-]/g, ' ')
            .split(/\s+/)
            .filter(function(w) { return w.length > 0; });
    }

    /**
     * 计算两个字符串的编辑距离（Levenshtein Distance）
     * 用于衡量用户发音识别文本与参考文本的差异程度
     * @private
     * @param {string} s1
     * @param {string} s2
     * @returns {number} 编辑距离
     */
    function _levenshteinDistance(s1, s2) {
        if (!s1) return s2 ? s2.length : 0;
        if (!s2) return s1.length;

        var matrix = [];
        for (var i = 0; i <= s1.length; i++) {
            matrix[i] = [i];
        }
        for (var j = 0; j <= s2.length; j++) {
            matrix[0][j] = j;
        }

        for (var x = 1; x <= s1.length; x++) {
            for (var y = 1; y <= s2.length; y++) {
                var cost = s1.charAt(x - 1) === s2.charAt(y - 1) ? 0 : 1;
                matrix[x][y] = Math.min(
                    matrix[x - 1][y] + 1,      // 删除
                    matrix[x][y - 1] + 1,      // 插入
                    matrix[x - 1][y - 1] + cost // 替换
                );
            }
        }
        return matrix[s1.length][s2.length];
    }

    /**
     * 获取单词的颜色编码等级
     * @private
     * @param {number} score - 该词得分 (0-100)
     * @returns {string} 颜色等级: good / acceptable / needs_work
     */
    function _getScoreColor(score) {
        if (score >= 80) return 'good';          // 绿色 - 良好
        if (score >= 50) return 'acceptable';    // 黄色 - 可接受
        return 'needs_work';                      // 红色 - 需改进
    }

    /* ======================== SpeechRecognition 初始化 ======================== */

    /**
     * 初始化语音识别引擎
     * @private
     * @returns {boolean}
     */
    function _initRecognition() {
        var SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognitionClass) {
            _isSupported = false;
            console.warn('SpeakingPronunciation: 浏览器不支持 Web Speech API');
            return false;
        }

        _isSupported = true;

        _recognition = new SpeechRecognitionClass();
        _recognition.lang = _config.language;
        _recognition.continuous = _config.continuousMode;
        _recognition.interimResults = _config.interimResults;
        _recognition.maxAlternatives = _config.maxAlternatives;

        // 注册事件回调
        _recognition.onstart = function() {
            _practiceState.mode = 'recording';
            _practiceState.startTime = Date.now();
            _emitEvent('recognitionStarted');
        };

        _recognition.onresult = function(event) {
            _handleRecognitionResult(event);
        };

        _recognition.onerror = function(event) {
            console.warn('SpeakingPronunciation: 识别错误', event.error);
            _emitEvent('recognitionError', {
                error: event.error,
                message: _getErrorMessage(event.error)
            });
        };

        _recognition.onend = function() {
            if (_practiceState.mode === 'recording') {
                // 识别自然结束或被停止
                _practiceState.endTime = Date.now();
                _practiceState.mode = 'analyzing';
                _performAnalysis();
            }
        };

        _initialized = true;
        return true;
    }

    /**
     * 将错误码转换为可读消息
     * @private
     */
    function _getErrorMessage(errorCode) {
        var messages = {
            'no-speech': '未检测到语音输入，请尝试再次朗读',
            'audio-capture': '未找到可用的麦克风设备',
            'not-allowed': '麦克风权限被拒绝',
            'network': '网络连接错误，语音识别服务不可用',
            'aborted': '语音识别被中止',
            'service-not-allowed': '语音识别服务不被允许'
        };
        return messages[errorCode] || '未知错误: ' + errorCode;
    }

    /**
     * 处理语音识别结果
     * @private
     * @param {SpeechRecognitionEvent} event
     */
    function _handleRecognitionResult(event) {
        var finalTranscript = '';
        var interimTranscript = '';

        for (var i = event.resultIndex; i < event.results.length; i++) {
            var result = event.results[i];
            if (result.isFinal) {
                finalTranscript += result[0].transcript;
            } else {
                interimTranscript += result[0].transcript;
            }
        }

        // 更新识别到的文本
        if (finalTranscript) {
            _practiceState.recognizedText += finalTranscript;
        }

        // 触发中间结果事件（用于实时显示）
        _emitEvent('interimResult', {
            final: finalTranscript,
            interim: interimTranscript,
            fullText: _practiceState.recognizedText + interimTranscript
        });
    }

    /* ======================== 核心练习流程 ======================== */

    /**
     * 加载练习材料并准备开始
     * @param {Object} options - 练习选项
     * @param {string} options.text - 自定义练习文本（可选）
     * @param {string} options.exerciseId - 预设练习ID（可选）
     * @param {string} [options.difficulty='sentence'] - 难度级别
     * @returns {boolean}
     */
    function loadExercise(options) {
        options = options || {};

        // 重置状态
        _resetPracticeState();

        // 确定练习文本
        if (options.text) {
            _practiceState.referenceText = options.text;
            _practiceState.currentText = options.text;
        } else if (options.exerciseId) {
            var exercise = getExerciseById(options.exerciseId);
            if (!exercise) {
                console.error('SpeakingPronunciation: 未找到练习 - ' + options.exerciseId);
                return false;
            }
            _practiceState.currentExercise = exercise;
            if (exercise.level === 'word') {
                _practiceState.currentText = exercise.words.join(', ');
            } else if (exercise.level === 'sentence') {
                _practiceState.currentText = exercise.sentences.join(' ');
            } else {
                _practiceState.currentText = exercise.text;
            }
            _practiceState.referenceText = _practiceState.currentText;
        } else {
            console.error('SpeakingPronunciation: 请提供 text 或 exerciseId');
            return false;
        }

        _practiceState.difficulty = options.difficulty || 'sentence';
        _practiceState.mode = 'listening';

        // 如果尚未初始化识别引擎
        if (!_initialized) {
            _initRecognition();
        }

        _emitEvent('exerciseLoaded', {
            text: _practiceState.currentText,
            difficulty: _practiceState.difficulty,
            wordCount: _tokenize(_practiceState.currentText).length
        });

        return true;
    }

    /**
     * 开始录音识别（用户开始朗读）
     * @returns {boolean}
     */
    function startPractice() {
        if (!_isSupported || !_recognition) {
            _emitEvent('error', { message: '语音识别不可用' });
            return false;
        }

        if (_practiceState.mode !== 'listening' && _practiceState.mode !== 'idle') {
            console.warn('SpeakingPronunciation: 当前状态不允许开始练习');
            return false;
        }

        try {
            // 清空之前的识别结果
            _practiceState.recognizedText = '';
            _practiceState.wordResults = [];
            _practiceState.overallScore = null;

            _recognition.start();
            return true;
        } catch (e) {
            console.error('SpeakingPronunciation: 启动识别失败', e);
            _emitEvent('error', { message: '启动语音识别失败: ' + e.message });
            return false;
        }
    }

    /**
     * 停止录音识别
     */
    function stopPractice() {
        if (_recognition && _practiceState.mode === 'recording') {
            try {
                _recognition.stop();
            } catch (e) {
                // 可能已经停止
            }
        }
    }

    /**
     * 重置练习状态
     * @private
     */
    function _resetPracticeState() {
        _practiceState = {
            mode: 'idle',
            currentText: '',
            referenceText: '',
            recognizedText: '',
            difficulty: 'sentence',
            startTime: null,
            endTime: null,
            wordResults: [],
            overallScore: null,
            currentExercise: null
        };
    }

    /* ======================== 评分算法 ======================== */

    /**
     * 执行完整的发音分析
     * 当语音识别结束后自动调用
     * @private
     */
    function _performAnalysis() {
        var reference = _practiceState.referenceText;
        var recognized = _practiceState.recognizedText;

        if (!recognized || recognized.trim().length === 0) {
            _emitEvent('analysisComplete', {
                success: false,
                message: '未能识别到语音内容，请检查麦克风并重新尝试'
            });
            _practiceState.mode = 'result';
            return;
        }

        // 逐词对比分析
        var refWords = _tokenize(reference);
        var recWords = _tokenize(recognized);

        var wordResults = _compareWords(refWords, recWords);

        // 计算各维度分数
        var scores = _calculateScores(wordResults, refWords, recWords);

        // 生成详细反馈
        var feedback = _generateFeedback(wordResults, scores);

        // 更新状态
        _practiceState.wordResults = wordResults;
        _practiceState.overallScore = scores;
        _practiceState.mode = 'result';

        // 保存到历史记录
        _saveToHistory(scores, wordResults);

        // 触发完成事件
        _emitEvent('analysisComplete', {
            success: true,
            scores: scores,
            wordResults: wordResults,
            feedback: feedback,
            referenceText: reference,
            recognizedText: recognized,
            duration: _practiceState.startTime ?
                Math.round((_practiceState.endTime - _practiceState.startTime) / 1000) : 0
        });
    }

    /**
     * 逐词对比参考文本和识别文本
     * @private
     * @param {Array} refWords - 参考单词数组
     * @param {Array} recWords - 识别出的单词数组
     * @returns {Array} 逐词结果数组
     */
    function _compareWords(refWords, recWords) {
        var results = [];

        for (var i = 0; i < refWords.length; i++) {
            var refWord = refWords[i];
            var matched = false;
            var matchIndex = -1;
            var bestScore = 0;

            // 在识别结果中寻找最佳匹配
            for (var j = 0; j < recWords.length; j++) {
                var recWord = recWords[j];

                // 完全匹配
                if (refWord === recWord) {
                    matched = true;
                    matchIndex = j;
                    bestScore = 100;
                    break;
                }

                // 计算相似度（基于编辑距离）
                var maxLen = Math.max(refWord.length, recWord.length);
                if (maxLen > 0) {
                    var distance = _levenshteinDistance(refWord, recWord);
                    var similarity = ((maxLen - distance) / maxLen) * 100;
                    if (similarity > bestScore) {
                        bestScore = similarity;
                        matchIndex = j;
                        if (similarity >= 60) {
                            matched = true;
                        }
                    }
                }
            }

            // 获取该词的音标
            var ipaData = _ipaDictionary[refWord] || null;

            // 检测常见发音问题
            var mistakes = _detectMistakes(refWord, matchIndex >= 0 ? recWords[matchIndex] : '');

            results.push({
                index: i,
                reference: refWord,
                recognized: matchIndex >= 0 ? recWords[matchIndex] : '(missed)',
                score: bestScore,
                color: _getScoreColor(bestScore),
                matched: matched,
                ipa: ipaData ? ipaData.ipa : null,
                mistakes: mistakes,
                suggestions: _getSuggestions(refWord, mistakes)
            });
        }

        return results;
    }

    /**
     * 检测特定单词可能的发音问题
     * @private
     * @param {string} refWord - 参考单词
     * @param {string} recWord - 识别出的单词
     * @returns {Array} 检测到的问题列表
     */
    function _detectMistakes(refWord, recWord) {
        var issues = [];
        var lowerRef = refWord.toLowerCase();

        // 检查每个已知问题模式
        for (var m = 0; m < _commonMistakes.length; m++) {
            var mistake = _commonMistakes[m];
            var pattern = mistake.pattern.toLowerCase();

            // 检查参考词中是否包含此模式
            if (lowerRef.indexOf(pattern) !== -1 ||
                (mistake.patternAlt && lowerRef.indexOf(mistake.patternAlt.toLowerCase()) !== -1)) {

                // 如果识别结果不同，可能存在此类问题
                if (recWord && lowerRef !== recWord.toLowerCase()) {
                    // 进一步判断是否是这类错误
                    var isLikelyMistake = _isLikelyMistake(refWord, recWord, mistake);
                    if (isLikelyMistake) {
                        issues.push({
                            type: mistake.type,
                            pattern: mistake.pattern,
                            description: mistake.description,
                            severity: mistake.severity,
                            tips: mistake.tips
                        });
                    }
                }
            }
        }

        return issues;
    }

    /**
     * 判断是否可能是某类发音错误
     * @private
     */
    function _isLikelyMistake(refWord, recWord, mistakeDef) {
        var p = mistakeDef.pattern.toLowerCase();

        // th 相关检测
        if (p === 'th') {
            var thReplacements = ['s', 'z', 'd', 't'];
            for (var t = 0; t < thReplacements.length; t++) {
                if (recWord.toLowerCase().indexOf(thReplacements[t]) !== -1 &&
                    refWord.toLowerCase().indexOf('th') !== -1) {
                    return true;
                }
            }
        }

        // v/w 检测
        if (p === 'v/w') {
            if ((refWord.indexOf('v') !== -1 && recWord.toLowerCase().indexOf('w') !== -1) ||
                (refWord.indexOf('w') !== -1 && recWord.toLowerCase().indexOf('v') !== -1)) {
                return true;
            }
        }

        // l/r 检测
        if (p === 'l/r') {
            if ((refWord.indexOf('l') !== -1 && !recWord.toLowerCase().indexOf('l') !== -1 &&
                 recWord.toLowerCase().indexOf('r') !== -1) ||
                (refWord.indexOf('r') !== -1 && !recWord.toLowerCase().indexOf('r') !== -1 &&
                 recWord.toLowerCase().indexOf('l') !== -1)) {
                return true;
            }
        }

        return false;
    }

    /**
     * 为有问题的单词生成建议
     * @private
     */
    function _getSuggestions(word, mistakes) {
        var suggestions = [];

        if (mistakes.length > 0) {
            for (var i = 0; i < mistakes.length; i++) {
                if (mistakes[i].tips) {
                    suggestions = suggestions.concat(mistakes[i].tips);
                }
            }
        }

        // 通用建议
        if (_ipaDictionary[word]) {
            suggestions.push('参考音标: ' + _ipaDictionary[word].ipa);
        }

        return suggestions;
    }

    /**
     * 计算各维度的评分
     * @private
     * @param {Array} wordResults - 逐词结果
     * @param {Array} refWords - 参考单词
     * @param {Array} recWords - 识别单词
     * @returns {Object} 各维度分数
     */
    function _calculateScores(wordResults, refWords, recWords) {
        if (wordResults.length === 0) {
            return { accuracy: 0, fluency: 0, completeness: 0, intonation: 0, overall: 0 };
        }

        // 准确度：基于单词匹配准确率
        var totalScore = 0;
        var matchCount = 0;
        for (var i = 0; i < wordResults.length; i++) {
            totalScore += wordResults[i].score;
            if (wordResults[i].matched) matchCount++;
        }
        var accuracy = Math.round(totalScore / wordResults.length);

        // 完整度：说出的词占参考词的比例
        var completeness = Math.round((matchCount / refWords.length) * 100);

        // 流利度：基于识别速度和连贯性的模拟评分
        // 这里使用基于文本匹配度和时长的估算
        var durationSec = _practiceState.startTime && _practiceState.endTime ?
            (_practiceState.endTime - _practiceState.startTime) / 1000 : 10;
        var expectedDuration = refWords.length * 0.4; // 每个词约0.4秒
        var paceRatio = expectedDuration / Math.max(durationSec, 1);
        var fluencyBase = 70;
        if (paceRatio > 0.7 && paceRatio < 1.5) fluencyBase += 20; // 速度适中
        else if (paceRatio > 0.5 && paceRatio < 2.0) fluencyBase += 10;
        var fluency = Math.min(100, Math.max(0, fluencyBase + (Math.random() * 10 - 5)));

        // 语调：基于句子结构和标点的模拟评分
        var intonation = 75;
        var hasQuestionMark = _practiceState.referenceText.indexOf('?') !== -1;
        var hasExclamation = _practiceState.referenceText.indexOf('!') !== -1;
        if (hasQuestionMark || hasExclamation) intonation += Math.round(Math.random() * 10);
        intonation = Math.min(100, intonation);

        // 应用评分敏感度调整
        var sensitivityMultiplier = 1.0;
        if (_config.scoringSensitivity === 'strict') sensitivityMultiplier = 0.9;
        if (_config.scoringSensitivity === 'lenient') sensitivityMultiplier = 1.1;

        accuracy = Math.min(100, Math.round(accuracy * sensitivityMultiplier));
        fluency = Math.min(100, Math.round(fluency * sensitivityMultiplier));
        completeness = Math.min(100, Math.round(completeness * sensitivityMultiplier));
        intonation = Math.min(100, Math.round(intonation * sensitivityMultiplier));

        // 综合总分（加权平均）
        var overall = Math.round(
            accuracy * 0.40 +
            fluency * 0.25 +
            completeness * 0.20 +
            intonation * 0.15
        );

        return {
            accuracy: accuracy,
            fluency: fluency,
            completeness: completeness,
            intonation: intonation,
            overall: overall,
            grade: _getGrade(overall)
        };
    }

    /**
     * 根据分数获取等级评定
     * @private
     */
    function _getGrade(score) {
        if (score >= 90) return 'A';
        if (score >= 80) return 'B';
        if (score >= 70) return 'C';
        if (score >= 60) return 'D';
        return 'F';
    }

    /**
     * 生成详细的反馈信息
     * @private
     */
    function _generateFeedback(wordResults, scores) {
        var goodWords = [];
        var acceptableWords = [];
        var needsWorkWords = [];
        var allMistakes = [];

        for (var i = 0; i < wordResults.length; i++) {
            var wr = wordResults[i];
            if (wr.color === 'good') goodWords.push(wr.reference);
            else if (wr.color === 'acceptable') acceptableWords.push(wr.reference);
            else needsWorkWords.push(wr.reference);

            if (wr.mistakes && wr.mistakes.length > 0) {
                for (var m = 0; m < wr.mistakes.length; m++) {
                    allMistakes.push({
                        word: wr.reference,
                        issue: wr.mistakes[m]
                    });
                }
            }
        }

        // 生成总体评价
        var summary = '';
        if (scores.overall >= 85) {
            summary = 'Excellent! Your pronunciation is very clear and accurate.';
        } else if (scores.overall >= 70) {
            summary = 'Good job! Most words were pronounced correctly. Keep practicing!';
        } else if (scores.overall >= 55) {
            summary = 'Not bad. Some words need more attention. Focus on the highlighted areas.';
        } else {
            summary = 'Keep trying! Pay special attention to the pronunciation tips provided.';
        }

        return {
            summary: summary,
            goodWords: goodWords,
            acceptableWords: acceptableWords,
            needsWorkWords: needsWorkWords,
            mistakeDetails: allMistakes,
            strengths: _generateStrengths(scores),
            improvements: _generateImprovements(allMistakes, scores)
        };
    }

    /**
     * 生成优势描述
     * @private
     */
    function _generateStrengths(scores) {
        var strengths = [];
        if (scores.accuracy >= 80) strengths.push('Good word accuracy - most words are clearly pronounced');
        if (scores.fluency >= 75) strengths.push('Natural rhythm and pacing');
        if (scores.completeness >= 85) strengths.push('Complete delivery - covered all content');
        if (scores.intonation >= 75) strengths.push('Good use of intonation patterns');
        if (strengths.length === 0) strengths.push('Keep practicing to build your strengths');
        return strengths;
    }

    /**
     * 生成改进建议
     * @private
     */
    function _generateImprovements(mistakes, scores) {
        var improvements = [];

        if (scores.accuracy < 70) {
            improvements.push('Focus on pronouncing each word clearly before increasing speed');
        }
        if (scores.completeness < 75) {
            improvements.push('Try not to skip words - read through the complete text');
        }
        if (scores.fluency < 65) {
            improvements.push('Practice at a slower pace first, then gradually increase speed');
        }

        // 根据具体错误类型给出建议
        var mistakeTypes = {};
        for (var i = 0; i < mistakes.length; i++) {
            var mt = mistakes[i].issue.type;
            if (!mistakeTypes[mt]) {
                mistakeTypes[mt] = mistakes[i].issue.description;
            }
        }

        for (var key in mistakeTypes) {
            if (mistakeTypes.hasOwnProperty(key)) {
                improvements.push('Pay attention to: ' + mistakeTypes[key]);
            }
        }

        if (improvements.length === 0) {
            improvements.push('Continue regular practice to maintain your progress');
        }

        return improvements;
    }

    /* ======================== 进度跟踪 ======================== */

    /** 练习历史记录 */
    var _history = [];

    /**
     * 保存练习结果到历史
     * @private
     */
    function _saveToHistory(scores, wordResults) {
        var record = {
            id: _generateId(),
            timestamp: _getTimestamp(),
            text: _practiceState.referenceText,
            difficulty: _practiceState.difficulty,
            scores: scores,
            wordCount: wordResults.length,
            duration: _practiceState.startTime && _practiceState.endTime ?
                Math.round((_practiceState.endTime - _practiceState.startTime) / 1000) : 0
        };

        _history.unshift(record);

        // 限制历史数量
        if (_history.length > _config.practiceHistoryLimit) {
            _history = _history.slice(0, _config.practiceHistoryLimit);
        }

        _storage('history', _history);
    }

    /**
     * 获取练习历史
     * @param {number} [limit]
     * @returns {Array}
     */
    function getHistory(limit) {
        if (limit && limit > 0) return _history.slice(0, limit);
        return _history.slice();
    }

    /**
     * 获取进度统计
     * @returns {Object}
     */
    function getProgressStats() {
        if (_history.length === 0) {
            return {
                totalPractices: 0,
                averageScore: 0,
                bestScore: 0,
                totalTime: 0,
                trend: 'none'
            };
        }

        var totalScore = 0;
        var bestScore = 0;
        var totalTime = 0;

        for (var i = 0; i < _history.length; i++) {
            var s = _history[i].scores;
            if (s && s.overall !== undefined) {
                totalScore += s.overall;
                if (s.overall > bestScore) bestScore = s.overall;
            }
            totalTime += _history[i].duration || 0;
        }

        // 计算趋势（最近5次 vs 之前5次）
        var trend = 'stable';
        if (_history.length >= 10) {
            var recentAvg = 0;
            var earlierAvg = 0;
            for (var r = 0; r < 5; r++) recentAvg += _history[r].scores.overall;
            for (var e = 5; e < 10; e++) earlierAvg += _history[e].scores.overall;
            recentAvg /= 5;
            earlierAvg /= 5;
            if (recentAvg > earlierAvg + 5) trend = 'improving';
            else if (recentAvg < earlierAvg - 5) trend = 'declining';
        }

        return {
            totalPractices: _history.length,
            averageScore: Math.round(totalScore / _history.length),
            bestScore: bestScore,
            totalTime: totalTime,
            trend: trend
        };
    }

    /**
     * 清空历史记录
     */
    function clearHistory() {
        _history = [];
        _storage('history', []);
        _emitEvent('historyCleared');
    }

    /* ======================== 练习题库管理 ======================== */

    /**
     * 获取所有练习
     * @returns {Array}
     */
    function getAllExercises() {
        return _exerciseBank.slice();
    }

    /**
     * 按难度获取练习
     * @param {string} level - word/sentence/paragraph
     * @returns {Array}
     */
    function getExercisesByLevel(level) {
        var result = [];
        for (var i = 0; i < _exerciseBank.length; i++) {
            if (_exerciseBank[i].level === level) {
                result.push(_exerciseBank[i]);
            }
        }
        return result;
    }

    /**
     * 根据ID获取练习
     * @param {string} id
     * @returns {Object|null}
     */
    function getExerciseById(id) {
        for (var i = 0; i < _exerciseBank.length; i++) {
            if (_exerciseBank[i].id === id) return _exerciseBank[i];
        }
        return null;
    }

    /**
     * 获取随机练习
     * @param {string} [level] - 可选难度过滤
     * @returns {Object|null}
     */
    function getRandomExercise(level) {
        var pool = level ? getExercisesByLevel(level) : _exerciseBank;
        if (pool.length === 0) return null;
        return pool[Math.floor(Math.random() * pool.length)];
    }

    /**
     * 搜索练习
     * @param {string} keyword
     * @returns {Array}
     */
    function searchExercises(keyword) {
        if (!keyword) return _exerciseBank.slice();
        keyword = keyword.toLowerCase();
        var results = [];
        for (var i = 0; i < _exerciseBank.length; i++) {
            var ex = _exerciseBank[i];
            if (ex.title.toLowerCase().indexOf(keyword) !== -1 ||
                ex.categoryName.indexOf(keyword) !== -1 ||
                (ex.text && ex.text.toLowerCase().indexOf(keyword) !== -1)) {
                results.push(ex);
            }
        }
        return results;
    }

    /**
     * 获取单词的IPA音标
     * @param {string} word
     * @returns {string|null}
     */
    function getWordIPA(word) {
        var entry = _ipaDictionary[word.toLowerCase()];
        return entry ? entry.ipa : null;
    }

    /**
     * 获取常见发音错误模式列表
     * @returns {Array}
     */
    function getCommonMistakes() {
        return _commonMistakes.slice();
    }

    /* ======================== 状态查询 ======================== */

    /**
     * 获取当前练习状态
     * @returns {Object}
     */
    function getPracticeState() {
        return {
            mode: _practiceState.mode,
            difficulty: _practiceState.difficulty,
            currentText: _practiceState.currentText,
            recognizedText: _practiceState.recognizedText,
            wordResults: _practiceState.wordResults,
            overallScore: _practiceState.overallScore,
            isSupported: _isSupported
        };
    }

    /**
     * 是否支持语音识别
     * @returns {boolean}
     */
    function isSupported() {
        return _isSupported;
    }

    /* ======================== 配置与生命周期 ======================== */

    /**
     * 配置模块
     * @param {Object} options
     */
    function configure(options) {
        if (!options) return;
        if (options.language !== undefined) _config.language = options.language;
        if (options.scoringSensitivity !== undefined) _config.scoringSensitivity = options.scoringSensitivity;
        if (options.storagePrefix !== undefined) _config.storagePrefix = options.storagePrefix;
        if (options.practiceHistoryLimit !== undefined) _config.practiceHistoryLimit = options.practiceHistoryLimit;
        if (options.continuousMode !== undefined) _config.continuousMode = options.continuousMode;
        if (options.interimResults !== undefined) _config.interimResults = options.interimResults;
    }

    /**
     * 初始化模块
     * @param {Object} [options]
     * @returns {boolean}
     */
    function init(options) {
        if (options && typeof options === 'object') configure(options);

        // 加载历史记录
        var savedHistory = _storage('history');
        if (savedHistory && Array.isArray(savedHistory)) {
            _history = savedHistory;
        }

        // 初始化语音识别引擎
        _initRecognition();

        console.log('SpeakingPronunciation: 模块初始化完成 (支持: ' + _isSupported + ')');
        _emitEvent('initialized', { supported: _isSupported });

        return _isSupported;
    }

    /**
     * 销毁模块
     */
    function destroy() {
        if (_recognition) {
            try { _recognition.abort(); } catch (e) {}
            _recognition = null;
        }
        _resetPracticeState();
        _listeners = {};
        _initialized = false;
        console.log('SpeakingPronunciation: 模块已销毁');
    }

    // ==================== 初始化加载 ====================
    var _savedHistory = _storage('history');
    if (_savedHistory && Array.isArray(_savedHistory)) {
        _history = _savedHistory;
    }

    /* ======================== 公开 API ======================== */
    return {
        // 练习控制
        loadExercise: loadExercise,
        startPractice: startPractice,
        stopPractice: stopPractice,

        // 状态查询
        getPracticeState: getPracticeState,
        isSupported: isSupported,

        // 练习题库
        getAllExercises: getAllExercises,
        getExercisesByLevel: getExercisesByLevel,
        getExerciseById: getExerciseById,
        getRandomExercise: getRandomExercise,
        searchExercises: searchExercises,

        // 音标与发音指导
        getWordIPA: getWordIPA,
        getCommonMistakes: getCommonMistakes,

        // 进度跟踪
        getHistory: getHistory,
        getProgressStats: getProgressStats,
        clearHistory: clearHistory,

        // 事件系统
        on: on,
        off: off,

        // 配置与生命周期
        configure: configure,
        init: init,
        destroy: destroy
    };
})();
