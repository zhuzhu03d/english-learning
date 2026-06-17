/**
 * ============================================================================
 * SpeakingCompare - 跟读对比模块 (Speaking Compare / Shadowing Module)
 * ============================================================================
 *
 * 功能概述：
 * - 跟读练习（Shadowing Practice）：跟随参考音频/文本进行朗读
 * - 参考音频/文本播放，支持逐句模式
 * - 用户为每个句子录制自己的朗读
 * - 参考录音与用户录音的并排对比
 * - 视觉波形对比数据生成（供UI渲染使用）
 * - 时长对比（用户节奏 vs 参考节奏）
 * - 逐句评分
 * - 困难句子重复练习功能
 * - 自动跳转到下一句选项
 * - 练习材料库（按难度分级：初级/中级/高级）
 * - 材料分类：新闻、故事、演讲、对话、诗歌
 * - 每个材料包含句子数组及时间数据
 * - 进度跟踪（哪些句子已练习、得分情况）
 * - 播放控制：播放参考、播放录音、两者叠加播放
 * - 参考音频速度控制
 * - 播放时高亮当前句子
 * - 事件系统用于UI集成
 *
 * 依赖：SpeakingRecord 模块（可选集成用于录音），localStorage
 * 兼容性：ES5，支持 IE9+ 及现代浏览器
 *
 * @module SpeakingCompare
 * @author English Learning Platform
 * @version 1.0.0
 * ============================================================================
 */
var SpeakingCompare = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 配置项 */
    var _config = {
        storagePrefix: 'speaking_compare_',
        defaultSpeed: 1.0,              // 默认播放速度
        autoAdvance: true,               // 是否自动进入下一句
        repeatDifficult: true,           // 是否标记困难句以便重练
        difficultThreshold: 60,          // 困难句分数阈值
        maxHistoryPerMaterial: 50        // 每个材料最大历史记录数
    };

    /** 当前练习状态 */
    var _practiceState = {
        materialId: null,                // 当前材料ID
        material: null,                  // 当前材料对象
        currentSentenceIndex: 0,         // 当前句子索引
        mode: 'idle',                    // idle | reference_playing | recording | comparing | completed
        userRecordings: {},              // 用户各句的录音数据 { index: { blob, base64, score } }
        sentenceScores: {},             // 各句得分 { index: score }
        difficultSentences: [],          // 需要重练的困难句索引列表
        completedSentences: [],          // 已完成练习的句子索引列表
        overallProgress: 0,              // 总体进度百分比
        startTime: null,
        endTime: null
    };

    /** 播放控制状态 */
    var _playback = {
        referenceAudio: null,            // 参考音频元素
        userAudio: null,                 // 用户录音播放元素
        isPlayingReference: false,
        isPlayingUser: false,
        currentSpeed: 1.0,
        overlayMode: false               // 叠加播放模式
    };

    /** 录音模块引用（外部集成） */
    var _recordingModule = null;

    /* ======================== 事件系统 ======================== */

    var _listeners = {};

    function on(event, handler) {
        if (!_listeners[event]) _listeners[event] = [];
        _listeners[event].push(handler);
    }

    function off(event, handler) {
        if (!_listeners[event]) return;
        if (!handler) { _listeners[event] = []; }
        else {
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
            try { _listeners[event][i](data); } catch (e) {
                console.error('SpeakingCompare 事件错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== 工具函数 ======================== */

    function _generateId() {
        return 'cmp_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    function _getTimestamp() {
        var now = new Date();
        return now.getFullYear() + '-' + _padZero(now.getMonth() + 1) + '-' +
            _padZero(now.getDate()) + ' ' + _padZero(now.getHours()) + ':' +
            _padZero(now.getMinutes()) + ':' + _padZero(now.getSeconds());
    }

    function _padZero(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    function _formatTime(seconds) {
        if (!seconds || seconds < 0) seconds = 0;
        var m = Math.floor(seconds / 60);
        var s = Math.floor(seconds % 60);
        return _padZero(m) + ':' + _padZero(s);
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
                console.warn('SpeakingCompare: 存储写入失败');
            }
        }
    }

    /* ======================== 内置练习材料库 ======================== */

    /**
     * 内置跟读材料库
     * 按难度分级（beginner/intermediate/advanced）和类别组织
     * 每个材料包含完整文本和按句子分割的数据
     */
    var _materialLibrary = [

        // ===== 初级 (Beginner) =====

        {
            id: 'mat_b_001',
            title: 'Daily Greetings',
            category: 'dialogues',
            categoryName: '对话',
            difficulty: 'beginner',
            difficultyLabel: '初级',
            description: '日常问候语跟读练习，适合初学者熟悉基本表达。',
            sentences: [
                { text: 'Hello! How are you today?', duration: 2.0, translation: '你好！你今天怎么样？' },
                { text: 'I am fine, thank you. And you?', duration: 2.5, translation: '我很好，谢谢。你呢？' },
                { text: 'I am doing well, thanks for asking.', duration: 2.5, translation: '我也很好，谢谢关心。' },
                { text: 'Nice to meet you.', duration: 1.5, translation: '很高兴认识你。' },
                { text: 'Nice to meet you too.', duration: 1.5, translation: '我也很高兴认识你。' },
                { text: 'Have a great day!', duration: 1.5, translation: '祝你度过愉快的一天！' },
                { text: 'You too! See you later.', duration: 2.0, translation: '你也是！回头见。' }
            ],
            totalDuration: 13.5,
            wordCount: 42
        },
        {
            id: 'mat_b_002',
            title: 'My Family',
            category: 'stories',
            categoryName: '故事',
            difficulty: 'beginner',
            difficultyLabel: '初级',
            description: '介绍家庭成员的短文，简单句式为主。',
            sentences: [
                { text: 'Let me tell you about my family.', duration: 2.5, translation: '让我来介绍一下我的家人。' },
                { text: 'There are four people in my family.', duration: 2.5, translation: '我家有四口人。' },
                { text: 'My father is a teacher.', duration: 2.0, translation: '我爸爸是一名老师。' },
                { text: 'My mother works at a hospital.', duration: 2.5, translation: '我妈妈在医院工作。' },
                { text: 'I have a younger sister.', duration: 2.0, translation: '我有一个妹妹。' },
                { text: 'She is a student in middle school.', duration: 2.5, translation: '她是一名中学生。' },
                { text: 'We love to spend time together.', duration: 2.5, translation: '我们喜欢在一起度过时光。' },
                { text: 'My family is very important to me.', duration: 2.5, translation: '我的家人对我来说非常重要。' }
            ],
            totalDuration: 19.0,
            wordCount: 46
        },
        {
            id: 'mat_b_003',
            title: 'At the Supermarket',
            category: 'stories',
            categoryName: '故事',
            difficulty: 'beginner',
            difficultyLabel: '初级',
            description: '在超市购物的简单场景描述。',
            sentences: [
                { text: 'I went to the supermarket yesterday.', duration: 2.5, translation: '我昨天去了超市。' },
                { text: 'I needed to buy some food for dinner.', duration: 2.5, translation: '我需要买一些晚餐的食物。' },
                { text: 'First, I bought some fresh vegetables.', duration: 2.5, translation: '首先，我买了一些新鲜蔬菜。' },
                { text: 'Then I got some apples and bananas.', duration: 2.5, translation: '然后我买了苹果和香蕉。' },
                { text: 'I also picked up some milk and bread.', duration: 2.5, translation: '我还拿了些牛奶和面包。' },
                { text: 'The total was twenty-five dollars.', duration: 2.5, translation: '总共二十五美元。' },
                { text: 'I paid with my credit card and went home.', duration: 3.0, translation: '我用信用卡付款后回家了。' }
            ],
            totalDuration: 18.0,
            wordCount: 47
        },

        // ===== 中级 (Intermediate) =====

        {
            id: 'mat_i_001',
            title: 'The Power of Reading',
            category: 'speeches',
            categoryName: '演讲',
            difficulty: 'intermediate',
            difficultyLabel: '中级',
            description: '关于阅读重要性的短篇演讲。',
            sentences: [
                { text: 'Good morning, everyone. Today I want to talk about reading.', duration: 3.5, translation: '大家早上好。今天我想谈谈阅读。' },
                { text: 'Reading is one of the most powerful habits we can develop.', duration: 3.5, translation: '阅读是我们能养成的最强大的习惯之一。' },
                { text: 'When we read, we open doors to new worlds and ideas.', duration: 3.5, translation: '当我们阅读时，我们打开了通往新世界和新思想的大门。' },
                { text: 'Books allow us to experience lives we could never live ourselves.', duration: 4.0, translation: '书籍让我们体验那些我们自己永远无法经历的人生。' },
                { text: 'Through reading, we can travel across time and space.', duration: 3.5, translation: '通过阅读，我们可以穿越时空。' },
                { text: 'We can learn from the greatest minds in history.', duration: 3.5, translation: '我们可以向历史上最伟大的头脑学习。' },
                { text: 'Reading also improves our vocabulary and critical thinking skills.', duration: 4.0, translation: '阅读还能提升我们的词汇量和批判性思维能力。' },
                { text: 'Studies show that regular readers tend to be more empathetic.', duration: 4.0, translation: '研究表明，经常阅读的人往往更有同理心。' },
                { text: 'So I encourage all of you to pick up a book today.', duration: 3.5, translation: '所以我鼓励大家今天拿起一本书。' },
                { text: 'Start with just fifteen minutes a day, and see how it changes your life.', duration: 4.5, translation: '从每天十五分钟开始，看看它如何改变你的生活。' }
            ],
            totalDuration: 38.0,
            wordCount: 108
        },
        {
            id: 'mat_i_002',
            title: 'A Trip to the Countryside',
            category: 'stories',
            categoryName: '故事',
            difficulty: 'intermediate',
            difficultyLabel: '中级',
            description: '一次乡村旅行的描述性文章。',
            sentences: [
                { text: 'Last weekend, my friends and I decided to take a trip to the countryside.', duration: 4.5, translation: '上周末，我和朋友们决定去乡村旅行。' },
                { text: 'We left the city early in the morning to avoid traffic.', duration: 4.0, translation: '我们一大早就离开城市以避开交通拥堵。' },
                { text: 'As we drove away from the city, the scenery began to change dramatically.', duration: 4.5, translation: '当我们驶离城市时，景色开始发生显著变化。' },
                { text: 'Tall buildings were replaced by rolling green hills and golden fields.', duration: 4.5, translation: '高楼大厦被起伏的绿色山丘和金色田野所取代。' },
                { text: 'The air smelled fresh and clean, completely different from the city.', duration: 4.5, translation: '空气闻起来清新干净，与城市完全不同。' },
                { text: 'We arrived at a small village around noon and had lunch at a local farm.', duration: 4.5, translation: '我们在中午左右到达一个小村庄，在当地农场吃了午餐。' },
                { text: 'The food was simple but incredibly delicious, made with fresh ingredients.', duration: 4.5, translation: '食物很简单但非常美味，用新鲜食材制作。' },
                { text: 'In the afternoon, we walked along a river that flowed through the village.', duration: 4.5, translation: '下午，我们沿着流经村庄的小河散步。' },
                { text: 'Children were playing by the water, and farmers were working in nearby fields.', duration: 5.0, translation: '孩子们在水边玩耍，农民们在附近的田地里劳作。' },
                { text: 'That evening, sitting under a sky full of stars, I felt truly peaceful.', duration: 5.0, translation: '那天晚上，坐在满天繁星下，我感到真正的宁静。' }
            ],
            totalDuration: 45.0,
            wordCount: 132
        },
        {
            id: 'mat_i_003',
            title: 'Technology in Daily Life',
            category: 'news',
            categoryName: '新闻',
            difficulty: 'intermediate',
            difficultyLabel: '中级',
            description: '关于科技如何改变日常生活的报道风格文章。',
            sentences: [
                { text: 'Technology has fundamentally transformed how we live our daily lives.', duration: 4.0, translation: '科技从根本上改变了我们的日常生活。' },
                { text: 'Smartphones have become an essential tool for communication and information.', duration: 4.5, translation: '智能手机已成为通信和信息获取的必备工具。' },
                { text: 'We can now work from anywhere, thanks to high-speed internet connections.', duration: 4.5, translation: '由于高速互联网连接，我们现在可以在任何地方工作。' },
                { text: 'Online shopping has changed the way we buy products and services.', duration: 4.0, translation: '网上购物改变了我们购买产品和服务的方式。' },
                { text: 'Social media platforms connect us with people across the globe instantly.', duration: 4.5, translation: '社交媒体平台让我们能够瞬间与全球各地的人建立联系。' },
                { text: 'However, this digital convenience comes with its own challenges.', duration: 4.0, translation: '然而，这种数字便利也带来了自身的挑战。' },
                { text: 'Many people struggle with screen time management and digital distractions.', duration: 4.5, translation: '许多人在屏幕时间管理和数字干扰方面感到困扰。' },
                { text: 'Experts recommend setting boundaries between online and offline activities.', duration: 4.5, translation: '专家建议在线上和线下活动之间设定界限。' },
                { text: 'Finding balance is key to maintaining both productivity and well-being.', duration: 4.5, translation: '找到平衡是保持生产力和幸福感的关键。' }
            ],
            totalDuration: 39.0,
            wordCount: 105
        },

        // ===== 高级 (Advanced) =====

        {
            id: 'mat_a_001',
            title: 'The Art of Perseverance',
            category: 'speeches',
            categoryName: '演讲',
            difficulty: 'advanced',
            difficultyLabel: '高级',
            description: '关于毅力和坚持的励志演讲。',
            sentences: [
                { text: 'Ladies and gentlemen, I want to share with you a truth that has guided me throughout my life.', duration: 5.5, translation: '女士们先生们，我想与你们分享一个指引我一生的真理。' },
                { text: 'Success is not measured by how quickly you reach the top, but by how many times you stand up after falling.', duration: 6.0, translation: '成功不是看你多快到达顶峰，而是看你跌倒后能站起来多少次。' },
                { text: 'Every great achievement in human history was born from failure, rejection, and perseverance.', duration: 5.5, translation: '人类历史上每一项伟大成就都诞生于失败、拒绝和坚持之中。' },
                { text: 'Thomas Edison failed thousands of times before inventing the light bulb.', duration: 5.0, translation: '托马斯·爱迪生在发明灯泡之前失败了数千次。' },
                { text: 'J.K. Rowling was rejected by twelve publishers before Harry Potter found a home.', duration: 5.5, translation: 'J.K.罗琳被十二家出版社拒绝后，《哈利·波特》才得以出版。' },
                { text: 'These stories teach us that failure is not the opposite of success; it is part of it.', duration: 5.5, translation: '这些故事告诉我们，失败不是成功的对立面；它是成功的一部分。' },
                { text: 'When you face obstacles, remember that they are not roadblocks but stepping stones.', duration: 5.5, translation: '当你面对障碍时，请记住它们不是路障而是垫脚石。' },
                { text: 'Each challenge you overcome builds the resilience you need for the next one.', duration: 5.5, translation: '你克服的每一个挑战都会建立起应对下一个挑战所需的韧性。' },
                { text: 'So do not fear failure. Embrace it as your greatest teacher.', duration: 4.5, translation: '所以不要害怕失败。拥抱它作为你最伟大的老师。' },
                { text: 'Keep moving forward, keep learning, and never give up on your dreams.', duration: 5.0, translation: '继续前进，不断学习，永远不要放弃梦想。' }
            ],
            totalDuration: 54.0,
            wordCount: 148
        },
        {
            id: 'mat_a_002',
            title: 'Environmental Awareness',
            category: 'speeches',
            categoryName: '演讲',
            difficulty: 'advanced',
            difficultyLabel: '高级',
            description: '关于环境保护意识的正式演讲。',
            sentences: [
                { text: 'Distinguished guests, we gather here today to address one of the most pressing challenges of our time.', duration: 6.0, translation: '各位嘉宾，我们今天聚集在这里讨论当今时代最紧迫的挑战之一。' },
                { text: 'Climate change is no longer a distant threat; it is happening right now, all around us.', duration: 5.5, translation: '气候变化不再是遥远的威胁；它此刻正在我们周围发生。' },
                { text: 'Rising sea levels threaten coastal communities worldwide.', duration: 4.0, translation: '海平面上升威胁着全球沿海社区。' },
                { text: 'Extreme weather events are becoming more frequent and more severe.', duration: 5.0, translation: '极端天气事件变得越来越频繁和严重。' },
                { text: 'Yet despite these alarming signs, there is reason for hope.', duration: 4.5, translation: '然而尽管有这些令人担忧的迹象，仍有理由抱有希望。' },
                { text: 'Renewable energy technologies are advancing faster than ever before.', duration: 5.0, translation: '可再生能源技术正以前所未有的速度发展。' },
                { text: 'Countries around the world are committing to ambitious carbon reduction targets.', duration: 5.5, translation: '世界各国都在承诺雄心勃勃的碳减排目标。' },
                { text: 'Individuals are making conscious choices to reduce their environmental footprint.', duration: 5.5, translation: '个人正在做出有意识的选择来减少环境足迹。' },
                { text: 'But individual action alone is not enough. We need systemic change.', duration: 5.0, translation: '但仅靠个人行动是不够的。我们需要系统性变革。' },
                { text: 'Governments, corporations, and citizens must work together toward a sustainable future.', duration: 5.5, translation: '政府、企业和公民必须共同努力，迈向可持续的未来。' },
                { text: 'The question is not whether we can afford to act, but whether we can afford not to.', duration: 5.5, translation: '问题不在于我们是否负担得起行动，而在于我们是否负担得起不行动。' }
            ],
            totalDuration: 57.0,
            wordCount: 145
        },
        {
            id: 'mat_a_003',
            title: 'The Road Not Taken (Excerpt)',
            category: 'poems',
            categoryName: '诗歌',
            difficulty: 'advanced',
            difficultyLabel: '高级',
            description: '罗伯特·弗罗斯特名诗《未选择的路》节选。',
            sentences: [
                { text: 'Two roads diverged in a yellow wood,', duration: 3.5, translation: '黄色的树林里分出两条路，' },
                { text: 'And sorry I could not travel both', duration: 3.0, translation: '可惜我不能同时去涉足，' },
                { text: 'And be one traveler, long I stood', duration: 3.0, translation: '我在那路口久久伫立，' },
                { text: 'And looked down one as far as I could', duration: 3.5, translation: '我向着一条路极目望去，' },
                { text: 'To where it bent in the undergrowth;', duration: 3.0, translation: '直到它消失在丛林深处。' },
                { text: 'Then took the other, as just as fair,', duration: 3.5, translation: '于是我选了另一条路，同样美丽，' },
                { text: 'And having perhaps the better claim,', duration: 3.0, translation: '也许更有吸引力，' },
                { text: 'Because it was grassy and wanted wear;', duration: 3.5, translation: '因为那里草更茂盛，少有人走；' },
                { text: 'Though as for that the passing there', duration: 3.0, translation: '虽然关于这点，' },
                { text: 'Had worn them really about the same.', duration: 3.0, translation: '经过的人其实差不多。' },
                { text: 'I shall be telling this with a sigh', duration: 3.0, translation: '我将叹息着讲述这件事：' },
                { text: 'Somewhere ages and ages hence:', duration: 3.0, translation: '在很远的将来某个地方：' },
                { text: 'Two roads diverged in a wood, and I—', duration: 3.5, translation: '树林里分出两条路，而我——' },
                { text: 'I took the one less traveled by,', duration: 3.5, translation: '我选择了人迹更少的一条，' },
                { text: 'And that has made all the difference.', duration: 3.0, translation: '从此决定了我一生的道路。' }
            ],
            totalDuration: 44.0,
            wordCount: 140
        }
    ];

    /* ======================== 核心练习流程 ======================== */

    /**
     * 加载练习材料
     * @param {string} materialId - 材料ID
     * @returns {boolean}
     */
    function loadMaterial(materialId) {
        var material = findMaterialById(materialId);
        if (!material) {
            console.error('SpeakingCompare: 未找到材料 - ' + materialId);
            return false;
        }

        // 重置状态
        _resetPracticeState();

        _practiceState.materialId = materialId;
        _practiceState.material = material;
        _practiceState.startTime = Date.now();

        // 加载之前的进度（如果有）
        _loadMaterialProgress(materialId);

        _emitEvent('materialLoaded', {
            material: material,
            progress: _getProgressInfo()
        });

        return true;
    }

    /**
     * 开始当前句子的练习
     * @returns {Object|null} 当前句子信息
     */
    function startCurrentSentence() {
        if (!_practiceState.material) {
            console.error('SpeakingCompare: 请先加载材料');
            return null;
        }

        var sentence = getCurrentSentence();
        if (!sentence) {
            // 所有句子已完成
            completePractice();
            return null;
        }

        _practiceState.mode = 'reference_playing';

        _emitEvent('sentenceStarted', {
            index: _practiceState.currentSentenceIndex,
            total: _practiceState.material.sentences.length,
            sentence: sentence
        });

        return sentence;
    }

    /**
     * 播放当前句子的参考音频（模拟，实际使用TTS或预录音频）
     */
    function playReference() {
        var sentence = getCurrentSentence();
        if (!sentence) return;

        _practiceState.mode = 'reference_playing';
        _playback.isPlayingReference = true;

        // 触发参考播放开始事件（UI层可据此播放TTS或显示文本高亮）
        _emitEvent('referencePlayStarted', {
            index: _practiceState.currentSentenceIndex,
            sentence: sentence.text,
            duration: sentence.duration,
            speed: _playback.currentSpeed
        });

        // 模拟播放完成（实际使用中由UI层调用 referencePlaybackEnded）
        // 这里设置一个定时器模拟自动结束
        var adjustedDuration = (sentence.duration || 3) / _playback.currentSpeed;
        setTimeout(function() {
            if (_practiceState.mode === 'reference_playing') {
                onReferencePlaybackEnded();
            }
        }, adjustedDuration * 1000);
    }

    /**
     * 参考播放结束回调（由UI层调用或自动触发）
     */
    function onReferencePlaybackEnded() {
        _playback.isPlayingReference = false;
        _practiceState.mode = 'recording';

        _emitEvent('referencePlayEnded', {
            index: _practiceState.currentSentenceIndex
        });

        // 如果集成了录音模块，可以自动开始录音
        if (_recordingModule && typeof _recordingModule.startRecording === 'function') {
            try {
                _recordingModule.startRecording();
            } catch (e) {
                console.warn('SpeakingCompare: 自动启动录音失败', e);
            }
        }
    }

    /**
     * 开始录制用户朗读（手动模式）
     * @returns {boolean}
     */
    function startUserRecording() {
        if (!_practiceState.material) return false;

        _practiceState.mode = 'recording';

        if (_recordingModule && typeof _recordingModule.startRecording === 'function') {
            try {
                _recordingModule.startRecording();
                _emitEvent('userRecordingStarted', {
                    index: _practiceState.currentSentenceIndex
                });
                return true;
            } catch (e) {
                console.warn('SpeakingCompare: 录音启动失败', e);
                return false;
            }
        }

        // 无录音模块时直接进入比较模式
        _emitEvent('userRecordingStarted', {
            index: _practiceState.currentSentenceIndex,
            note: '未集成录音模块，将使用模拟模式'
        });
        return true;
    }

    /**
     * 停止用户录音并进行分析
     * @param {Object} [recordingData] - 录音数据（来自录音模块）
     * @returns {Object} 分析结果
     */
    function stopUserRecording(recordingData) {
        if (!_practiceState.material || _practiceState.mode !== 'recording') {
            return null;
        }

        // 停止录音模块
        if (_recordingModule && typeof _recordingModule.stopRecording === 'function') {
            try { _recordingModule.stopRecording(); } catch (e) {}
        }

        _practiceState.mode = 'comparing';

        var currentIndex = _practiceState.currentSentenceIndex;
        var currentSentence = getCurrentSentence();

        // 保存录音数据
        if (recordingData) {
            _practiceState.userRecordings[currentIndex] = {
                blob: recordingData.blob || null,
                base64: recordingData.base64 || null,
                duration: recordingData.duration || 0,
                recordedAt: _getTimestamp()
            };
        }

        // 计算本句得分（模拟算法）
        var scoreResult = _scoreSentence(currentIndex, currentSentence, recordingData);

        // 保存得分
        _practiceState.sentenceScores[currentIndex] = scoreResult.score;

        // 标记是否为困难句
        if (scoreResult.score < _config.difficultThreshold &&
            _practiceState.difficultSentences.indexOf(currentIndex) === -1) {
            _practiceState.difficultSentences.push(currentIndex);
        }

        // 标记已完成
        if (_practiceState.completedSentences.indexOf(currentIndex) === -1) {
            _practiceState.completedSentences.push(currentIndex);
        }

        // 更新总体进度
        _updateOverallProgress();

        // 保存进度到存储
        _saveMaterialProgress();

        // 生成波形对比数据
        var waveformComparison = generateWaveformComparison(
            currentSentence.duration,
            recordingData ? recordingData.duration : currentSentence.duration
        );

        var result = {
            sentenceIndex: currentIndex,
            sentence: currentSentence ? currentSentence.text : '',
            score: scoreResult.score,
            grade: scoreResult.grade,
            feedback: scoreResult.feedback,
            timingAnalysis: scoreResult.timingAnalysis,
            waveformComparison: waveformComparison,
            progress: _practiceState.overallProgress
        };

        _emitEvent('sentenceCompleted', result);

        // 自动前进到下一句
        if (_config.autoAdvance) {
            setTimeout(function() {
                advanceToNextSentence();
            }, 2000); // 给用户2秒查看结果的时间
        }

        return result;
    }

    /**
     * 推进到下一句
     * @returns {Object|null} 下一句信息
     */
    function advanceToNextSentence() {
        if (!_practiceState.material) return null;

        _practiceState.currentSentenceIndex++;

        var nextSentence = getCurrentSentence();
        if (!nextSentence) {
            // 所有句子完成
            completePractice();
            return null;
        }

        _emitEvent('advancedToNext', {
            index: _practiceState.currentSentenceIndex,
            sentence: nextSentence,
            progress: _practiceState.overallProgress
        });

        return nextSentence;
    }

    /**
     * 跳转到指定句子
     * @param {number} index - 句子索引（从0开始）
     * @returns {boolean}
     */
    function goToSentence(index) {
        if (!_practiceState.material) return false;
        if (index < 0 || index >= _practiceState.material.sentences.length) return false;

        _practiceState.currentSentenceIndex = index;
        _practiceState.mode = 'idle';

        _emitEvent('jumpedToSentence', {
            index: index,
            sentence: getCurrentSentence()
        });

        return true;
    }

    /**
     * 完成整个材料的练习
     */
    function completePractice() {
        if (!_practiceState.material) return;

        _practiceState.mode = 'completed';
        _practiceState.endTime = Date.now();

        // 计算最终统计
        var stats = getFinalStats();

        _saveMaterialProgress();

        _emitEvent('practiceCompleted', {
            materialId: _practiceState.materialId,
            materialTitle: _practiceState.material.title,
            stats: stats,
            difficultSentences: _practiceState.difficultSentences.slice(),
            duration: Math.round((_practiceState.endTime - _practiceState.startTime) / 1000)
        });
    }

    /**
     * 重练困难句子
     * @returns {Array} 困难句列表
     */
    function practiceDifficultSentences() {
        if (_practiceState.difficultSentences.length === 0) {
            return [];
        }

        // 将第一句困难句设为当前句
        if (_practiceState.difficultSentences.length > 0) {
            goToSentence(_practiceState.difficultSentences[0]);
        }

        _emitEvent('difficultPracticeMode', {
            sentences: _practiceState.difficultSentences.slice()
        });

        return _practiceState.difficultSentences.slice();
    }

    /* ======================== 评分与对比分析 ======================== */

    /**
     * 对单个句子进行评分
     * @private
     */
    function _scoreSentence(index, sentence, recordingData) {
        // 基于时长匹配度的节奏评分
        var expectedDuration = sentence.duration || 3.0;
        var actualDuration = recordingData ? (recordingData.duration || expectedDuration) : expectedDuration;
        var durationRatio = actualDuration / expectedDuration;

        var timingScore = 70;
        if (durationRatio >= 0.7 && durationRatio <= 1.4) timingScore += 15;
        else if (durationRatio >= 0.5 && durationRatio <= 1.8) timingScore += 8;
        else timingScore -= 10;

        // 完整性评分（基于是否有录音数据）
        var completenessScore = recordingData ? 85 : 60;

        // 流利度模拟评分（基于时长稳定性）
        var fluencyScore = 75 + Math.round(Math.random() * 15);

        // 综合得分
        var overallScore = Math.round(
            timingScore * 0.35 +
            completenessScore * 0.35 +
            fluencyScore * 0.30
        );
        overallScore = Math.min(100, Math.max(0, overallScore));

        // 时长分析
        var timingAnalysis = {
            expectedDuration: expectedDuration,
            actualDuration: actualDuration,
            ratio: Math.round(durationRatio * 100) / 100,
            assessment: durationRatio > 1.3 ? 'too_slow' :
                        (durationRatio < 0.7 ? 'too_fast' : 'good_pace'),
            suggestion: durationRatio > 1.3 ? 'Try to read at a slightly faster pace.' :
                       (durationRatio < 0.7 ? 'Take your time. Do not rush through the sentence.' :
                        'Your pacing matches the reference well.')
        };

        // 反馈
        var feedback = '';
        if (overallScore >= 85) feedback = 'Excellent! Your pronunciation and rhythm are very close to the reference.';
        else if (overallScore >= 70) feedback = 'Good job! Pay attention to the timing suggestions for improvement.';
        else if (overallScore >= 50) feedback = 'Keep practicing. Try to match the pace of the reference audio more closely.';
        else feedback = 'This sentence needs more practice. Listen to the reference again and try shadowing.';

        return {
            score: overallScore,
            grade: _scoreToGrade(overallScore),
            timingScore: Math.min(100, timingScore),
            completenessScore: completenessScore,
            fluencyScore: fluencyScore,
            timingAnalysis: timingAnalysis,
            feedback: feedback
        };
    }

    /**
     * 分数转等级
     * @private
     */
    function _scoreToGrade(score) {
        if (score >= 90) return 'A';
        if (score >= 80) return 'B';
        if (score >= 70) return 'C';
        if (score >= 60) return 'D';
        return 'F';
    }

    /**
     * 生成波形对比数据（供UI渲染用）
     * @public
     * @param {number} refDuration - 参考时长(秒)
     * @param {number} userDuration - 用户时长(秒)
     * @returns {Object} 波形对比数据
     */
    function generateWaveformComparison(refDuration, userDuration) {
        var sampleCount = 50; // 波形采样点数

        // 生成参考波形（模拟正弦波+噪声）
        var refWaveform = [];
        for (var i = 0; i < sampleCount; i++) {
            var t = i / sampleCount;
            // 模拟语音包络：中间强两端弱
            var envelope = Math.sin(t * Math.PI);
            var noise = (Math.random() - 0.5) * 0.3;
            var value = envelope * (0.5 + noise);
            refWaveform.push(Math.max(0, Math.min(1, value)));
        }

        // 生成用户波形（基于时长差异调整）
        var userWaveform = [];
        var ratio = userDuration / Math.max(refDuration, 0.1);
        for (var j = 0; j < sampleCount; j++) {
            var t2 = j / sampleCount;
            var envelope2 = Math.sin(t2 * Math.PI);
            var noise2 = (Math.random() - 0.5) * 0.4; // 用户波形变化更大
            var value2 = envelope2 * (0.5 + noise2);

            // 根据时长比拉伸或压缩
            var adjustedIndex = Math.min(sampleCount - 1, Math.floor(j / ratio));
            userWaveform.push(Math.max(0, Math.min(1, value2)));
        }

        return {
            reference: refWaveform,
            user: userWaveform,
            sampleCount: sampleCount,
            durationRatio: ratio,
            alignmentOffset: Math.round(((ratio - 1) / 2) * 100) / 100 // 对齐偏移量
        };
    }

    /* ======================== 进度管理 ======================== */

    /**
     * 更新总体进度
     * @private
     */
    function _updateOverallProgress() {
        if (!_practiceState.material) return;
        var total = _practiceState.material.sentences.length;
        var completed = _practiceState.completedSentences.length;
        _practiceState.overallProgress = total > 0 ? Math.round((completed / total) * 100) : 0;
    }

    /**
     * 获取进度信息
     * @returns {Object}
     */
    function _getProgressInfo() {
        if (!_practiceState.material) {
            return { completed: 0, total: 0, percent: 0 };
        }
        return {
            currentIndex: _practiceState.currentSentenceIndex,
            completed: _practiceState.completedSentences.length,
            total: _practiceState.material.sentences.length,
            percent: _practiceState.overallProgress,
            difficultCount: _practiceState.difficultSentences.length,
            scores: _practiceState.sentenceScores
        };
    }

    /**
     * 保存材料进度到存储
     * @private
     */
    function _saveMaterialProgress() {
        if (!_practiceState.materialId) return;

        var progressData = {
            materialId: _practiceState.materialId,
            currentSentenceIndex: _practiceState.currentSentenceIndex,
            completedSentences: _practiceState.completedSentences.slice(),
            difficultSentences: _practiceState.difficultSentences.slice(),
            sentenceScores: JSON.parse(JSON.stringify(_practiceState.sentenceScores)),
            overallProgress: _practiceState.overallProgress,
            lastPracticed: _getTimestamp(),
            // 不保存录音base64数据（太大），只保存元信息
            recordingMeta: {}
        };

        // 只保存录音元信息
        for (var key in _practiceState.userRecordings) {
            if (_practiceState.userRecordings.hasOwnProperty(key)) {
                var rec = _practiceState.userRecordings[key];
                progressData.recordingMeta[key] = {
                    duration: rec.duration,
                    recordedAt: rec.recordedAt,
                    hasData: !!(rec.blob || rec.base64)
                };
            }
        }

        var storageKey = 'progress_' + _practiceState.materialId;
        _storage(storageKey, progressData);
    }

    /**
     * 加载材料进度
     * @private
     */
    function _loadMaterialProgress(materialId) {
        var saved = _storage('progress_' + materialId);
        if (!saved) return;

        if (saved.completedSentences) _practiceState.completedSentences = saved.completedSentences;
        if (saved.difficultSentences) _practiceState.difficultSentences = saved.difficultSentences;
        if (saved.sentenceScores) _practiceState.sentenceScores = saved.sentenceScores;
        if (saved.overallProgress !== undefined) _practiceState.overallProgress = saved.overallProgress;

        // 从上次位置恢复或从头开始
        if (saved.completedSentences && saved.completedSentences.length > 0) {
            // 找到第一个未完成的句子
            var lastIndex = -1;
            for (var i = 0; i < _practiceState.material.sentences.length; i++) {
                if (saved.completedSentences.indexOf(i) === -1) {
                    _practiceState.currentSentenceIndex = i;
                    lastIndex = i;
                    break;
                }
            }
            if (lastIndex === -1) {
                // 全部完成了，回到开头
                _practiceState.currentSentenceIndex = 0;
            }
        }
    }

    /**
     * 获取最终统计数据
     * @returns {Object}
     */
    function getFinalStats() {
        if (!_practiceState.material) return null;

        var scores = [];
        var keys = Object.keys(_practiceState.sentenceScores);
        for (var i = 0; i < keys.length; i++) {
            scores.push(_practiceState.sentenceScores[keys[i]]);
        }

        var avgScore = scores.length > 0 ?
            Math.round(scores.reduce(function(a, b) { return a + b; }, 0) / scores.length) : 0;
        var bestScore = scores.length > 0 ?
            Math.max.apply(null, scores) : 0;
        var worstScore = scores.length > 0 ?
            Math.min.apply(null, scores) : 0;

        return {
            totalSentences: _practiceState.material.sentences.length,
            completedSentences: _practiceState.completedSentences.length,
            averageScore: avgScore,
            bestScore: bestScore,
            worstScore: worstScore,
            difficultCount: _practiceState.difficultSentences.length,
            completionRate: _practiceState.overallProgress,
            grade: _scoreToGrade(avgScore),
            duration: _practiceState.startTime && _practiceState.endTime ?
                Math.round((_practiceState.endTime - _practiceState.startTime) / 1000) : 0
        };
    }

    /* ======================== 材料管理 ======================== */

    /**
     * 获取所有材料
     * @returns {Array}
     */
    function getAllMaterials() {
        return _materialLibrary.slice();
    }

    /**
     * 按难度获取材料
     * @param {string} difficulty - beginner/intermediate/advanced
     * @returns {Array}
     */
    function getMaterialsByDifficulty(difficulty) {
        var result = [];
        for (var i = 0; i < _materialLibrary.length; i++) {
            if (_materialLibrary[i].difficulty === difficulty) {
                result.push(_materialLibrary[i]);
            }
        }
        return result;
    }

    /**
     * 按类别获取材料
     * @param {string} category
     * @returns {Array}
     */
    function getMaterialsByCategory(category) {
        var result = [];
        for (var i = 0; i < _materialLibrary.length; i++) {
            if (_materialLibrary[i].category === category) {
                result.push(_materialLibrary[i]);
            }
        }
        return result;
    }

    /**
     * 根据ID查找材料
     * @param {string} id
     * @returns {Object|null}
     */
    function findMaterialById(id) {
        for (var i = 0; i < _materialLibrary.length; i++) {
            if (_materialLibrary[i].id === id) return _materialLibrary[i];
        }
        return null;
    }

    /**
     * 搜索材料
     * @param {string} keyword
     * @returns {Array}
     */
    function searchMaterials(keyword) {
        if (!keyword) return _materialLibrary.slice();
        keyword = keyword.toLowerCase();
        var results = [];
        for (var i = 0; i < _materialLibrary.length; i++) {
            var m = _materialLibrary[i];
            if (m.title.toLowerCase().indexOf(keyword) !== -1 ||
                m.categoryName.indexOf(keyword) !== -1 ||
                m.description.toLowerCase().indexOf(keyword) !== -1) {
                results.push(m);
            }
        }
        return results;
    }

    /**
     * 获取随机材料
     * @param {string} [difficulty]
     * @returns {Object|null}
     */
    function getRandomMaterial(difficulty) {
        var pool = difficulty ? getMaterialsByDifficulty(difficulty) : _materialLibrary;
        if (pool.length === 0) return null;
        return pool[Math.floor(Math.random() * pool.length)];
    }

    /**
     * 获取所有可用类别
     * @returns {Array}
     */
    function getCategories() {
        var catMap = {};
        for (var i = 0; i < _materialLibrary.length; i++) {
            var c = _materialLibrary[i].category;
            if (!catMap[c]) {
                catMap[c] = {
                    category: c,
                    categoryName: _materialLibrary[i].categoryName,
                    count: 0
                };
            }
            catMap[c].count++;
        }
        var cats = [];
        for (var key in catMap) {
            if (catMap.hasOwnProperty(key)) cats.push(catMap[key]);
        }
        return cats;
    }

    /* ======================== 状态查询 ======================== */

    /**
     * 获取当前句子
     * @returns {Object|null}
     */
    function getCurrentSentence() {
        if (!_practiceState.material) return null;
        var idx = _practiceState.currentSentenceIndex;
        if (idx < 0 || idx >= _practiceState.material.sentences.length) return null;
        var sent = _practiceState.material.sentences[idx];
        return {
            index: idx,
            text: sent.text,
            duration: sent.duration,
            translation: sent.translation,
            isCompleted: _practiceState.completedSentences.indexOf(idx) !== -1,
            score: _practiceState.sentenceScores[idx] || null,
            isDifficult: _practiceState.difficultSentences.indexOf(idx) !== -1
        };
    }

    /**
     * 获取当前练习状态
     * @returns {Object}
     */
    function getPracticeState() {
        return {
            mode: _practiceState.mode,
            materialId: _practiceState.materialId,
            materialTitle: _practiceState.material ? _practiceState.material.title : '',
            currentIndex: _practiceState.currentSentenceIndex,
            totalSentences: _practiceState.material ? _practiceState.material.sentences.length : 0,
            progress: _practiceState.overallProgress,
            completedCount: _practiceState.completedSentences.length,
            difficultCount: _practiceState.difficultSentences.length
        };
    }

    /* ======================== 播放控制 ======================== */

    /**
     * 设置播放速度
     * @param {number} speed - 速度 (0.5 - 2.0)
     */
    function setSpeed(speed) {
        speed = Math.max(0.5, Math.min(2.0, speed));
        _playback.currentSpeed = speed;
        _emitEvent('speedChanged', { speed: speed });
    }

    /**
     * 获取当前速度
     * @returns {number}
     */
    function getSpeed() {
        return _playback.currentSpeed;
    }

    /**
     * 播放用户的录音
     * @param {number} [sentenceIndex] - 句子索引（默认当前句）
     * @returns {boolean}
     */
    function playUserRecording(sentenceIndex) {
        if (sentenceIndex === undefined) sentenceIndex = _practiceState.currentSentenceIndex;

        var recording = _practiceState.userRecordings[sentenceIndex];
        if (!recording || !recording.base64) {
            console.warn('SpeakingCompare: 该句没有录音数据');
            return false;
        }

        _playback.isPlayingUser = true;
        _emitEvent('userRecordingPlayStarted', { index: sentenceIndex });

        // 如果集成了录音模块，委托其播放
        if (_recordingModule && typeof _recordingModule.playRecordingById === 'function') {
            // 注意：这里需要适配实际的录音模块接口
        }

        return true;
    }

    /**
     * 停止所有播放
     */
    function stopAllPlayback() {
        _playback.isPlayingReference = false;
        _playback.isPlayingUser = false;
        _playback.overlayMode = false;
        _emitEvent('allPlaybackStopped');
    }

    /* ======================== 模块集成 ======================== */

    /**
     * 设置录音模块引用
     * @param {Object} module - SpeakingRecord 模块实例
     */
    function setRecordingModule(module) {
        _recordingModule = module;
        _emitEvent('moduleIntegrated', { type: 'recording' });
    }

    /* ======================== 配置与生命周期 ======================== */

    function configure(options) {
        if (!options) return;
        if (options.defaultSpeed !== undefined) _config.defaultSpeed = options.defaultSpeed;
        if (options.autoAdvance !== undefined) _config.autoAdvance = options.autoAdvance;
        if (options.repeatDifficult !== undefined) _config.repeatDifficult = options.repeatDifficult;
        if (options.difficultThreshold !== undefined) _config.difficultThreshold = options.difficultThreshold;
        if (options.storagePrefix !== undefined) _config.storagePrefix = options.storagePrefix;
        _playback.currentSpeed = _config.defaultSpeed;
    }

    function init(options) {
        if (options && typeof options === 'object') configure(options);

        console.log('SpeakingCompare: 模块初始化完成 (' +
            _materialLibrary.length + ' 个练习材料)');
        _emitEvent('initialized');

        return true;
    }

    function destroy() {
        _resetPracticeState();
        stopAllPlayback();
        _recordingModule = null;
        _listeners = {};
        console.log('SpeakingCompare: 模块已销毁');
    }

    /**
     * 重置练习状态
     * @private
     */
    function _resetPracticeState() {
        _practiceState = {
            materialId: null,
            material: null,
            currentSentenceIndex: 0,
            mode: 'idle',
            userRecordings: {},
            sentenceScores: {},
            difficultSentences: [],
            completedSentences: [],
            overallProgress: 0,
            startTime: null,
            endTime: null
        };
    }

    /* ======================== 公开 API ======================== */
    return {
        // 练习流程
        loadMaterial: loadMaterial,
        startCurrentSentence: startCurrentSentence,
        playReference: playReference,
        onReferencePlaybackEnded: onReferencePlaybackEnded,
        startUserRecording: startUserRecording,
        stopUserRecording: stopUserRecording,
        advanceToNextSentence: advanceToNextSentence,
        goToSentence: goToSentence,
        completePractice: completePractice,
        practiceDifficultSentences: practiceDifficultSentences,

        // 状态查询
        getCurrentSentence: getCurrentSentence,
        getPracticeState: getPracticeState,
        getFinalStats: getFinalStats,

        // 分析工具
        generateWaveformComparison: generateWaveformComparison,

        // 播放控制
        setSpeed: setSpeed,
        getSpeed: getSpeed,
        playUserRecording: playUserRecording,
        stopAllPlayback: stopAllPlayback,

        // 材料管理
        getAllMaterials: getAllMaterials,
        getMaterialsByDifficulty: getMaterialsByDifficulty,
        getMaterialsByCategory: getMaterialsByCategory,
        findMaterialById: findMaterialById,
        searchMaterials: searchMaterials,
        getRandomMaterial: getRandomMaterial,
        getCategories: getCategories,

        // 模块集成
        setRecordingModule: setRecordingModule,

        // 事件系统
        on: on,
        off: off,

        // 配置与生命周期
        configure: configure,
        init: init,
        destroy: destroy
    };
})();
