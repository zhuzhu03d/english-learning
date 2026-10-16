/**
 * ============================================================================
 * SpeakingScenario - 情景对话模块 (Speaking Scenario Module)
 * ============================================================================
 *
 * 功能概述：
 * - 基于场景的对话练习系统
 * - 内置情景库：餐厅、酒店、机场、购物、医院、面试、电话、教室、派对、银行、
 *   签证面试、值机登机、入境边检、海关申报
 * - 每个情景包含：ID、标题、场景描述、难度、角色、对话行（含说话人/英文/中文翻译/音频提示文本）
 * - 交互式对话模式：系统扮演一个角色，用户扮演另一个角色并回应
 * - 分支对话路径（用户的回应影响后续对话走向）
 * - 提示系统：当用户卡住时显示建议回应
 * - 对用户每次回应进行上下文评分
 * - 对话完成度跟踪
 * - 自定义情景创建功能（用户可添加自己的情景）
 * - 情景搜索与筛选
 * - 单个情景的练习统计
 * - 情景数据的导出/导入（JSON格式）
 * - 事件系统用于对话流程控制
 *
 * 依赖：无外部依赖，纯原生 JavaScript 实现
 * 兼容性：ES5，支持 IE9+ 及现代浏览器
 *
 * @module SpeakingScenario
 * @author English Learning Platform
 * @version 1.0.0
 * ============================================================================
 */
var SpeakingScenario = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 配置项 */
    var _config = {
        storagePrefix: 'speaking_scenario_',
        maxCustomScenarios: 50,          // 最大自定义情景数量
        autoSaveProgress: true,           // 是否自动保存进度
        hintPenalty: 10,                  // 使用提示时的扣分值
        defaultTimeout: 30                // 默认等待用户回应的超时时间(秒)
    };

    /** 当前对话状态 */
    var _dialogState = {
        scenarioId: null,         // 当前情景ID
        scenario: null,           // 当前情景对象
        currentLineIndex: 0,      // 当前行索引
        userRole: null,           // 用户扮演的角色
        systemRole: null,         // 系统扮演的角色
        isActive: false,          // 对话是否进行中
        score: 0,                 // 当前累计得分
        totalLines: 0,            // 总行数
        completedLines: 0,        // 已完成行数
        hintsUsed: 0,             // 使用提示次数
        responses: [],            // 用户回应记录
        branchPath: [],           // 分支路径记录
        startTime: null,
        endTime: null
    };

    /** 内置情景数据库 */
    var _scenarioBank = [];

    /** 用户自定义情景 */
    var _customScenarios = [];

    /** 各情景的练习统计 */
    var _scenarioStats = {};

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
                console.error('SpeakingScenario 事件错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== 工具函数 ======================== */

    function _generateId() {
        return 'sc_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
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
                console.warn('SpeakingScenario: 存储写入失败');
            }
        }
    }

    /**
     * 获取难度标签中文
     * @private
     */
    function _getDifficultyLabel(difficulty) {
        var labels = { easy: '简单', medium: '中等', hard: '困难' };
        return labels[difficulty] || difficulty;
    }

    /* ======================== 内置情景数据 ======================== */

    /**
     * 初始化内置情景库
     * 包含14种常见生活/工作场景的完整对话
     * @private
     */
    function _initScenarioBank() {
        _scenarioBank = [

            // ===== 1. 餐厅 (Restaurant) =====
            {
                id: 'sce_001',
                title: 'At the Restaurant',
                situation: '在一家西餐厅点餐和用餐',
                category: 'restaurant',
                categoryName: '餐厅',
                difficulty: 'easy',
                roles: [
                    { id: 'customer', name: 'Customer (你)', description: '去餐厅用餐的顾客' },
                    { id: 'waiter', name: 'Waiter (系统)', description: '餐厅服务员' }
                ],
                dialogue: [
                    {
                        speaker: 'waiter',
                        english: 'Good evening! Welcome to Sunshine Restaurant. Do you have a reservation?',
                        chinese: '晚上好！欢迎来到阳光餐厅。您有预订吗？',
                        audioCue: 'Good evening! Welcome to Sunshine Restaurant.',
                        expectedResponse: null
                    },
                    {
                        speaker: 'customer',
                        english: 'Yes, I have a reservation under the name of Johnson. Party of two.',
                        chinese: '是的，我以 Johnson 的名字做了预订。两个人。',
                        audioCue: null,
                        expectedResponse: 'Yes, I have a reservation...',
                        hints: ['提到预订名字', '说明人数'],
                        alternatives: [
                            { text: 'No, I don\'t have a reservation. Do you have a table for two?', nextOffset: 1 },
                            { text: 'Yes, under Johnson for two people.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'waiter',
                        english: 'Right this way, please. Here is your menu. Can I start you with something to drink?',
                        chinese: '请这边走。这是您的菜单。需要先来点喝的吗？',
                        audioCue: 'Right this way, please.',
                        expectedResponse: null
                    },
                    {
                        speaker: 'customer',
                        english: 'I will have a glass of water, please. And my friend would like some iced tea.',
                        chinese: '请给我一杯水。我的朋友想要冰茶。',
                        audioCue: null,
                        expectedResponse: 'I\'ll have...',
                        hints: ['点饮料', '可以为自己和朋友分别点'],
                        alternatives: [
                            { text: 'Just water for both of us, thank you.', nextOffset: 1 },
                            { text: 'Do you have any fresh juice?', nextOffset: 2 }
                        ]
                    },
                    {
                        speaker: 'waiter',
                        english: 'Excellent choice. Are you ready to order, or do you need a few more minutes?',
                        chinese: '很好的选择。你们准备好点餐了吗？还是需要再看一会儿？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'customer',
                        english: 'I think we are ready. I will have the grilled chicken salad, and she would like the pasta with tomato sauce.',
                        chinese: '我想我们准备好了。我要烤鸡肉沙拉，她要番茄酱意面。',
                        audioCue: null,
                        expectedResponse: 'I\'ll have / I\'d like...',
                        hints: ['使用 "I\'ll have" 或 "I\'d like to" 表达点餐', '为同伴也点餐'],
                        alternatives: [
                            { text: 'Could you recommend something special today?', nextOffset: 2 },
                            { text: 'We need a couple more minutes, please.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'waiter',
                        english: 'Great! Would you like any appetizers to share? Our garlic bread is very popular.',
                        chinese: '好的！需要分享一些开胃菜吗？我们的蒜香面包很受欢迎。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'customer',
                        english: 'Sure, let us share the garlic bread. That sounds delicious!',
                        chinese: '好的，我们来分享蒜香面包吧。听起来很好吃！',
                        audioCue: null,
                        expectedResponse: 'Sure / Yes, please...',
                        hints: ['接受或礼貌拒绝', '表达感谢'],
                        alternatives: [
                            { text: 'No, thank you. The main dishes should be enough.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'waiter',
                        english: 'Perfect. Your food will be ready in about fifteen minutes. Enjoy your meal!',
                        chinese: '完美。您的食物大约15分钟内准备好。祝您用餐愉快！',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'customer',
                        english: 'Thank you very much! We are really looking forward to it.',
                        chinese: '非常感谢！我们很期待。',
                        audioCue: null,
                        expectedResponse: 'Thank you...',
                        hints: ['表示感谢'],
                        isEnding: true
                    }
                ]
            },

            // ===== 2. 酒店 (Hotel) =====
            {
                id: 'sce_002',
                title: 'Checking into a Hotel',
                situation: '在前台办理酒店入住手续',
                category: 'hotel',
                categoryName: '酒店',
                difficulty: 'easy',
                roles: [
                    { id: 'guest', name: 'Guest (你)', description: '入住酒店的客人' },
                    { id: 'receptionist', name: 'Receptionist (系统)', description: '前台接待员' }
                ],
                dialogue: [
                    {
                        speaker: 'receptionist',
                        english: 'Good afternoon! Welcome to Grand Hotel. How may I help you today?',
                        chinese: '下午好！欢迎来到大酒店。今天有什么可以帮您的？',
                        audioCue: 'Good afternoon! Welcome to Grand Hotel.',
                        expectedResponse: null
                    },
                    {
                        speaker: 'guest',
                        english: 'Hi, I have a reservation under the name of Sarah Mitchell for three nights.',
                        chinese: '你好，我用 Sarah Mitchell 的名字预订了三个晚上。',
                        audioCue: null,
                        expectedResponse: 'I have a reservation...',
                        hints: ['说明有预订', '提供姓名和住宿天数'],
                        alternatives: [
                            { text: 'Hello, I would like to check in. Do you have any available rooms?', nextOffset: 2 }
                        ]
                    },
                    {
                        speaker: 'receptionist',
                        english: 'Let me check... Yes, Ms. Mitchell. A deluxe double room for three nights starting today. May I see your ID and credit card, please?',
                        chinese: '让我查一下... 是的，Mitchell女士。从今天起三晚的豪华双人房。能看一下您的身份证和信用卡吗？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'guest',
                        english: 'Certainly. Here is my passport and credit card.',
                        chinese: '当然。这是我的护照和信用卡。',
                        audioCue: null,
                        expectedResponse: 'Here is / Sure...',
                        hints: ['出示证件', '配合酒店流程'],
                        alternatives: []
                    },
                    {
                        speaker: 'receptionist',
                        english: 'Thank you. Your room is on the 12th floor, room 1208. Here is your key card. Breakfast is served from 7 to 10 AM on the second floor.',
                        chinese: '谢谢。您的房间在12楼1208号。这是房卡。早餐在二楼，供应时间是早上7点到10点。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'guest',
                        english: 'Thank you. Does the room have free Wi-Fi? And what time is checkout?',
                        chinese: '谢谢。房间有免费Wi-Fi吗？退房时间是什么时候？',
                        audioCue: null,
                        expectedResponse: 'Does it have...? / What time...?',
                        hints: ['询问房间设施', '询问重要信息如退房时间'],
                        alternatives: [
                            { text: 'Great, thank you. Is there a gym in the hotel?', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'receptionist',
                        english: 'Yes, Wi-Fi is complimentary throughout the hotel. The password is on the key card holder. Checkout time is noon. Is there anything else I can help with?',
                        chinese: '是的，全酒店都有免费Wi-Fi。密码在房卡套上。退房时间是中午。还有其他需要帮助的吗？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'guest',
                        english: 'That is all for now. Thank you for your help!',
                        chinese: '暂时就这些了。谢谢你的帮助！',
                        audioCue: null,
                        expectedResponse: 'That\'s all / No, that\'s everything...',
                        hints: ['结束对话时表示满意和感谢'],
                        isEnding: true
                    }
                ]
            },

            // ===== 3. 机场 (Airport) =====
            {
                id: 'sce_003',
                title: 'At the Airport Check-in Counter',
                situation: '在机场柜台办理登机手续',
                category: 'airport',
                categoryName: '机场',
                difficulty: 'medium',
                roles: [
                    { id: 'passenger', name: 'Passenger (你)', description: '准备登机的旅客' },
                    { id: 'agent', name: 'Agent (系统)', description: '航空公司地勤人员' }
                ],
                dialogue: [
                    {
                        speaker: 'agent',
                        english: 'Good morning! May I see your passport and boarding pass, please?',
                        chinese: '早上好！请出示您的护照和登机牌。',
                        audioCue: 'Good morning!',
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'Good morning. Here is my passport. I haven\'t printed my boarding pass yet. Can I get it here?',
                        chinese: '早上好。这是我的护照。我还没打印登机牌。可以在这里办吗？',
                        audioCue: null,
                        expectedResponse: 'Here is my passport...',
                        hints: ['出示护照', '说明需要打印登机牌'],
                        alternatives: []
                    },
                    {
                        speaker: 'agent',
                        english: 'Of course. What is your flight number or destination?',
                        chinese: '当然。请问您的航班号或目的地是？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'I am flying to London, flight BA178 departing at 11:30 AM.',
                        chinese: '我要飞伦敦，航班号BA178，上午11:30起飞。',
                        audioCue: null,
                        expectedResponse: 'I\'m flying to... / My flight is...',
                        hints: ['说明目的地和航班信息'],
                        alternatives: []
                    },
                    {
                        speaker: 'agent',
                        english: 'Found it. Would you prefer a window seat or an aisle seat?',
                        chinese: '找到了。您喜欢靠窗座位还是靠过道座位？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'A window seat would be great, if possible. Somewhere near the front of the cabin.',
                        chinese: '如果可以的话，靠窗座位最好。希望靠近机舱前部。',
                        audioCue: null,
                        expectedResponse: 'I\'d prefer... / Can I have...?',
                        hints: ['表达座位偏好', '可补充具体位置要求'],
                        alternatives: [
                            { text: 'An aisle seat, please. I like to be able to stretch my legs.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'agent',
                        english: 'No problem. I have assigned you seat 5A by the window. Here is your boarding pass. Your gate is B24. Boarding starts at 10:50.',
                        chinese: '没问题。我已经为您安排了5A靠窗座位。这是您的登机牌。登机口是B24。10:50开始登机。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'Perfect, thank you. How many bags can I check in? And what is the weight limit?',
                        chinese: '太好了，谢谢。我可以托运几件行李？重量限制是多少？',
                        audioCue: null,
                        expectedResponse: 'How many bags...? / What is the limit...?',
                        hints: ['询问行李规定', '了解托运限制'],
                        alternatives: [
                            { text: 'Thank you. Where is security check?', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'agent',
                        english: 'You can check in two bags with a maximum weight of 23 kilograms each. Any questions before you go through security?',
                        chinese: '您可以托运两件行李，每件最大23公斤。通过安检前还有其他问题吗？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'No, that covers everything. Have a nice day!',
                        chinese: '没有了，都清楚了。祝你度过愉快的一天！',
                        audioCue: null,
                        expectedResponse: 'No, that\'s all / Thank you...',
                        hints: ['确认没有更多问题', '礼貌告别'],
                        isEnding: true
                    }
                ]
            },

            // ===== 4. 购物 (Shopping) =====
            {
                id: 'sce_004',
                title: 'Shopping for Clothes',
                situation: '在服装店选购衣服并与店员交流',
                category: 'shopping',
                categoryName: '购物',
                difficulty: 'medium',
                roles: [
                    { id: 'shopper', name: 'Shopper (你)', description: '购物的顾客' },
                    { id: 'salesperson', name: 'Salesperson (系统)', description: '店员' }
                ],
                dialogue: [
                    {
                        speaker: 'salesperson',
                        english: 'Hi there! Welcome to Style Boutique. Are you looking for anything in particular today?',
                        chinese: '您好！欢迎来到时尚精品店。今天有什么特别想找的吗？',
                        audioCue: 'Hi there! Welcome to Style Boutique.',
                        expectedResponse: null
                    },
                    {
                        speaker: 'shopper',
                        english: 'Hi! I am looking for a dress for a wedding reception next weekend. Something elegant but not too formal.',
                        chinese: '嗨！我在找一件下周参加婚礼招待会的礼服。要优雅但不要太正式的那种。',
                        audioCue: null,
                        expectedResponse: 'I\'m looking for... / I need...',
                        hints: ['说明购物目的', '描述想要的风格'],
                        alternatives: []
                    },
                    {
                        speaker: 'salesperson',
                        english: 'I have just the thing! What size do you usually wear? And what color do you prefer?',
                        chinese: '我有正好合适的！您通常穿什么尺码？喜欢什么颜色？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'shopper',
                        english: 'I usually wear a medium. I was thinking maybe navy blue or emerald green. Something that flatters my skin tone.',
                        chinese: '我通常穿M码。我在考虑海军蓝或者祖母绿。要衬肤色的那种。',
                        audioCue: null,
                        expectedResponse: 'I usually wear... / I was thinking of...',
                        hints: ['说明尺码偏好', '描述颜色偏好及原因'],
                        alternatives: [
                            { text: 'Do you have anything in size small? I prefer lighter colors.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'salesperson',
                        english: 'This navy blue midi dress just came in last week. It has beautiful lace detailing. Would you like to try it on?',
                        chinese: '这条海军蓝中长裙是上周刚到的。有漂亮的蕾丝细节。您想试穿一下吗？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'shopper',
                        english: 'It looks lovely! Yes, I would love to try it on. Where are the fitting rooms?',
                        chinese: '看起来很漂亮！是的，我很想试穿。试衣间在哪里？',
                        audioCue: null,
                        expectedResponse: 'Yes, I\'d like to try it on...',
                        hints: ['表达试穿意愿', '询问试衣间位置'],
                        alternatives: [
                            { text: 'Do you have it in a different color? Let me think about it.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'salesperson',
                        english: 'The fitting rooms are right over there. Take your time, and let me know if you need a different size.',
                        chinese: '试衣间就在那边。慢慢试，如果需要不同尺码请告诉我。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'shopper',
                        english: 'Thank you so much! I will be right back.',
                        chinese: '非常感谢！我马上回来。',
                        audioCue: null,
                        expectedResponse: 'Thank you / I\'ll be right back...',
                        hints: ['表示感谢', '告知会很快回来'],
                        isEnding: true
                    }
                ]
            },

            // ===== 5. 医院 (Doctor/Hospital) =====
            {
                id: 'sce_005',
                title: 'At the Doctor\'s Office',
                situation: '去看医生描述症状并获得医疗建议',
                category: 'doctor',
                categoryName: '医院/医生',
                difficulty: 'medium',
                roles: [
                    { id: 'patient', name: 'Patient (你)', description: '看病的病人' },
                    { id: 'doctor', name: 'Doctor (系统)', description: '医生' }
                ],
                dialogue: [
                    {
                        speaker: 'doctor',
                        english: 'Good morning! What brings you in today? What seems to be the problem?',
                        chinese: '早上好！今天哪里不舒服？有什么问题吗？',
                        audioCue: 'Good morning! What brings you in today?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'patient',
                        english: 'Good morning, Doctor. I have been having a terrible headache for the past three days, and I feel really exhausted.',
                        chinese: '早上好医生。我这三天一直头痛得厉害，而且感觉非常疲惫。',
                        audioCue: null,
                        expectedResponse: 'I have been having... / I feel...',
                        hints: ['描述主要症状', '说明持续时间'],
                        alternatives: []
                    },
                    {
                        speaker: 'doctor',
                        english: 'I am sorry to hear that. Can you describe the pain? Is it sharp or dull? Where exactly does it hurt?',
                        chinese: '很遗憾听到这个。能描述一下疼痛吗？是刺痛还是钝痛？具体哪里疼？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'patient',
                        english: 'It is mostly a dull, throbbing pain around my forehead and behind my eyes. It gets worse when I look at screens.',
                        chinese: '主要是额头和眼后的一种钝痛、跳痛。看屏幕的时候会更严重。',
                        audioCue: null,
                        expectedResponse: 'It feels like... / The pain is...',
                        hints: ['详细描述疼痛类型和部位', '提及加重因素'],
                        alternatives: []
                    },
                    {
                        speaker: 'doctor',
                        english: 'Have you been sleeping well lately? Any changes in your diet or stress levels?',
                        chinese: '最近睡眠怎么样？饮食或压力水平有什么变化吗？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'patient',
                        english: 'To be honest, I have not been sleeping well at all. Work has been incredibly stressful this month, and I have been staying up very late.',
                        chinese: '说实话，我最近睡得很不好。这月工作压力特别大，我一直熬夜到很晚。',
                        audioCue: null,
                        expectedResponse: 'Honestly, I haven\'t... / I\'ve been...',
                        hints: ['诚实回答生活方式问题', '解释可能的原因'],
                        alternatives: []
                    },
                    {
                        speaker: 'doctor',
                        english: 'That explains a lot. It sounds like tension headaches caused by stress and lack of sleep. I recommend getting at least 7-8 hours of sleep and taking breaks from screen time.',
                        chinese: '这就说得通了。听起来像是因压力和缺乏睡眠引起的紧张性头痛。我建议保证每天7-8小时睡眠，并减少看屏幕的时间。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'patient',
                        english: 'That makes sense. Should I take any medication? Or is there anything else I should watch out for?',
                        chinese: '有道理。我需要吃些什么药吗？还有其他需要注意的吗？',
                        audioCue: null,
                        expectedResponse: 'Should I...? / Is there anything...?',
                        hints: ['询问治疗方案', '询问注意事项'],
                        alternatives: []
                    },
                    {
                        speaker: 'doctor',
                        english: 'You can take over-the-counter pain relievers if needed. If the headaches persist beyond a week, please come back. Try some relaxation exercises as well.',
                        chinese: '必要时可以服用非处方止痛药。如果头痛持续超过一周请回来复诊。也可以试试放松练习。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'patient',
                        english: 'Thank you, Doctor. I will follow your advice. I really appreciate your help.',
                        chinese: '谢谢医生。我会遵照你的建议。非常感谢你的帮助。',
                        audioCue: null,
                        expectedResponse: 'Thank you, Doctor. I will...',
                        hints: ['确认理解医嘱', '表示感谢'],
                        isEnding: true
                    }
                ]
            },

            // ===== 6. 面试 (Job Interview) =====
            {
                id: 'sce_006',
                title: 'Job Interview - Self Introduction',
                situation: '参加求职面试，回答面试官的问题',
                category: 'interview',
                categoryName: '面试',
                difficulty: 'hard',
                roles: [
                    { id: 'candidate', name: 'Candidate (你)', description: '求职者' },
                    { id: 'interviewer', name: 'Interviewer (系统)', description: '面试官' }
                ],
                dialogue: [
                    {
                        speaker: 'interviewer',
                        english: 'Good morning! Thank you for coming in today. Please have a seat. Shall we begin?',
                        chinese: '早上好！感谢您今天前来。请坐。我们可以开始了吗？',
                        audioCue: 'Good morning! Thank you for coming in today.',
                        expectedResponse: null
                    },
                    {
                        speaker: 'candidate',
                        english: 'Good morning! Thank you for having me. I am excited about this opportunity.',
                        chinese: '早上好！感谢给我这次机会。我对这个职位很感兴趣。',
                        audioCue: null,
                        expectedResponse: 'Good morning! Thank you...',
                        hints: ['问候并致谢', '表达积极态度'],
                        alternatives: []
                    },
                    {
                        speaker: 'interviewer',
                        english: 'Great! Let us start with the classic question: Tell me about yourself. What should we know about you?',
                        chinese: '好的！让我们从经典问题开始：请自我介绍一下。我们应该了解你的哪些方面？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'candidate',
                        english: 'Certainly. I have been working as a software engineer for five years, specializing in web development. Before that, I studied Computer Science at Tsinghua University. I am passionate about building products that make people\'s lives easier.',
                        chinese: '当然。我做软件工程师已经五年了，专攻Web开发。之前我在清华大学读计算机科学。我热衷于构建能让人们生活更便捷的产品。',
                        audioCue: null,
                        expectedResponse: 'I have been working... / I studied...',
                        hints: ['介绍教育背景', '介绍工作经验', '表达热情'],
                        alternatives: []
                    },
                    {
                        speaker: 'interviewer',
                        english: 'Impressive background. Why do you want to leave your current position and join our company?',
                        chinese: '令人印象深刻的背景。为什么你想离开现在的职位加入我们公司？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'candidate',
                        english: 'While I have learned a lot at my current company, I am looking for new challenges and the opportunity to work on larger-scale projects. Your company\'s focus on innovation aligns perfectly with my career goals.',
                        chinese: '虽然我在现在的公司学到了很多，但我在寻找新的挑战和在更大规模项目上工作的机会。贵公司对创新的关注与我的职业目标完全一致。',
                        audioCue: null,
                        expectedResponse: 'While I have..., I am looking for...',
                        hints: ['肯定当前工作', '说明离开原因（正面表达）', '连接到新公司的优势'],
                        alternatives: []
                    },
                    {
                        speaker: 'interviewer',
                        english: 'That is good to hear. What do you consider your greatest strength and your biggest area for improvement?',
                        chinese: '很高兴听到这些。你认为你最大的优点是什么？最需要改进的地方是什么？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'candidate',
                        english: 'My greatest strength is my ability to quickly learn new technologies and adapt to changing requirements. As for improvement, I sometimes tend to be a perfectionist, which can slow me down. I have been working on finding the right balance between quality and efficiency.',
                        chinese: '我最大的优点是快速学习新技术和适应变化需求的能力。至于改进方面，我有时过于追求完美，这可能会拖慢进度。我一直在努力找到质量和效率之间的平衡。',
                        audioCue: null,
                        expectedResponse: 'My greatest strength is... / For improvement...',
                        hints: ['诚实但有策略地回答', '展示自我认知', '改进项要有应对方案'],
                        alternatives: []
                    },
                    {
                        speaker: 'interviewer',
                        english: 'Excellent self-awareness. Do you have any questions for us about the role or the team?',
                        chinese: '非常好的自我认知。关于这个职位或团队，你有什么问题想问我们吗？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'candidate',
                        english: 'Yes, I would love to know more about the team structure and what a typical day looks like in this role. Also, what are the biggest challenges the team is currently facing?',
                        chinese: '有的，我想了解更多关于团队结构的信息，以及这个职位的典型一天是什么样的。另外，团队目前面临的最大挑战是什么？',
                        audioCue: null,
                        expectedResponse: 'Yes, I\'d like to know... / I was wondering...',
                        hints: ['提出有意义的问题', '表现出对职位的真正兴趣'],
                        isEnding: true
                    }
                ]
            },

            // ===== 7. 电话 (Phone Call) =====
            {
                id: 'sce_007',
                title: 'Making a Phone Reservation',
                situation: '打电话预订餐厅位子',
                category: 'phone_call',
                categoryName: '电话沟通',
                difficulty: 'medium',
                roles: [
                    { id: 'caller', name: 'Caller (你)', description: '打电话的人' },
                    { id: 'receiver', name: 'Receiver (系统)', description: '接电话的餐厅员工' }
                ],
                dialogue: [
                    {
                        speaker: 'receiver',
                        english: 'Good evening, Bella Italia Restaurant. How may I help you?',
                        chinese: '晚上好，贝拉意大利餐厅。有什么可以帮您？',
                        audioCue: 'Good evening, Bella Italia Restaurant.',
                        expectedResponse: null
                    },
                    {
                        speaker: 'caller',
                        english: 'Hi, I would like to make a reservation for this Friday evening, if possible.',
                        chinese: '嗨，我想预订本周五晚上的位子，如果可以的话。',
                        audioCue: null,
                        expectedResponse: 'Hi, I\'d like to make a reservation...',
                        hints: ['表明来电目的', '说明日期和时间'],
                        alternatives: []
                    },
                    {
                        speaker: 'receiver',
                        english: 'Certainly! This Friday evening. What time were you thinking, and how many people will be in your party?',
                        chinese: '当然可以！本周五晚上。您想订几点？一共有多少人？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'caller',
                        english: 'Around 7 PM would be perfect. It will be four adults. Do you have a quiet table available? We are celebrating an anniversary.',
                        chinese: '晚上7点左右就好。四个成年人。有安静的位子吗？我们在庆祝纪念日。',
                        audioCue: null,
                        expectedResponse: 'Around [time]... / There will be [number] people...',
                        hints: ['说明时间和人数', '提出特殊要求', '说明场合'],
                        alternatives: []
                    },
                    {
                        speaker: 'receiver',
                        english: 'Congratulations! Yes, we have a lovely corner table by the window that would be perfect for a celebration. May I have your name and phone number for the reservation?',
                        chinese: '恭喜！是的，我们有一个靠窗的很棒的角落桌位，非常适合庆祝。能留一下您的姓名和电话号码用于预订吗？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'caller',
                        english: 'That sounds wonderful! My name is David Chen, and my number is 555-0199. Will I need to confirm the reservation?',
                        chinese: '听起来太棒了！我叫David Chen，电话是555-0199。需要确认预订吗？',
                        audioCue: null,
                        expectedResponse: 'My name is... / My number is...',
                        hints: ['提供联系信息', '确认后续步骤'],
                        alternatives: []
                    },
                    {
                        speaker: 'receiver',
                        english: 'Got it, Mr. Chen. No need to confirm, but please let us know if your plans change. We look forward to seeing you on Friday!',
                        chinese: '收到了，Chen先生。不需要确认，但如果计划有变请告诉我们。期待周五见到您！',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'caller',
                        english: 'Perfect! Thank you so much for your help. See you on Friday! Goodbye.',
                        chinese: '完美！非常感谢你的帮助。周五见！再见。',
                        audioCue: null,
                        expectedResponse: 'Perfect! Thank you... / See you then...',
                        hints: ['确认细节', '礼貌道别'],
                        isEnding: true
                    }
                ]
            },

            // ===== 8. 教室 (Classroom) =====
            {
                id: 'ce_008',
                title: 'Asking Questions in Class',
                situation: '在课堂上向老师提问',
                category: 'classroom',
                categoryName: '课堂交流',
                difficulty: 'easy',
                roles: [
                    { id: 'student', name: 'Student (你)', description: '学生' },
                    { id: 'teacher', name: 'Teacher (系统)', description: '老师' }
                ],
                dialogue: [
                    {
                        speaker: 'teacher',
                        english: 'Alright class, that covers the main points of today\'s lesson on past tense verbs. Are there any questions before we move on?',
                        chinese: '好了同学们，这就涵盖了今天关于过去时动词的主要要点。在我们继续之前有什么问题吗？',
                        audioCue: 'Are there any questions...?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'student',
                        english: 'Excuse me, Professor. I have a question about irregular verbs. When do we use "went" versus "had gone"?',
                        chinese: '打扰一下教授。我有一个关于不规则动词的问题。什么时候用"went"，什么时候用"had gone"？',
                        audioCue: null,
                        expectedResponse: 'Excuse me, I have a question about...',
                        hints: ['礼貌引起注意', '清晰表述问题'],
                        alternatives: []
                    },
                    {
                        speaker: 'teacher',
                        english: 'That is an excellent question! "Went" is simple past tense, while "had gone" is past perfect. The difference is about the sequence of events in time.',
                        chinese: '这是一个很好的问题！"Went"是一般过去时，而"had gone"是过去完成时。区别在于事件在时间上的先后顺序。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'student',
                        english: 'So if I am telling a story about yesterday, and I want to mention something that happened before yesterday\'s events, I should use "had gone"?',
                        chinese: '所以如果我在讲昨天的事，想提到昨天之前发生的事情，我应该用"had gone"？',
                        audioCue: null,
                        expectedResponse: 'So if I... / That means...?',
                        hints: ['确认理解', '用自己的话复述'],
                        alternatives: []
                    },
                    {
                        speaker: 'teacher',
                        english: 'Exactly! You have got it. Past perfect helps establish the timeline when you are narrating past events. Any other questions?',
                        chinese: '完全正确！你理解了。过去完成时有助于在叙述过去事件时建立时间线。还有其他问题吗？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'student',
                        english: 'No, that clarifies it for me. Thank you for the explanation!',
                        chinese: '没有了，这下我就明白了。谢谢您的讲解！',
                        audioCue: null,
                        expectedResponse: 'No, that makes sense / Thank you...',
                        hints: ['确认已理解', '感谢老师'],
                        isEnding: true
                    }
                ]
            },

            // ===== 9. 派对 (Party/Social) =====
            {
                id: 'sce_009',
                title: 'Small Talk at a Party',
                situation: '在派对上与陌生人闲聊',
                category: 'party',
                categoryName: '社交聚会',
                difficulty: 'easy',
                roles: [
                    { id: 'you', name: 'You (你)', description: '参加派对的客人' },
                    { id: 'stranger', name: 'Stranger (系统)', description: '派对上遇到的陌生人' }
                ],
                dialogue: [
                    {
                        speaker: 'stranger',
                        english: 'Hi there! I don\'t think we have met yet. I am Michael. Are you enjoying the party?',
                        chinese: '嗨！我想我们还没见过面。我是Michael。你喜欢这个派对吗？',
                        audioCue: 'Hi there! I don\'t think we have met yet.',
                        expectedResponse: null
                    },
                    {
                        speaker: 'you',
                        english: 'Hi Michael! Nice to meet you. I am Sarah. Yes, the music is great and the food is amazing!',
                        chinese: '嗨Michael！很高兴认识你。我是Sarah。是的，音乐很棒，食物也很赞！',
                        audioCue: null,
                        expectedResponse: 'Hi! Nice to meet you. I\'m...',
                        hints: ['自我介绍', '积极回应对方的问题'],
                        alternatives: []
                    },
                    {
                        speaker: 'stranger',
                        english: 'Totally agree! So Sarah, how do you know the host? Are you a coworker or a friend from college?',
                        chinese: '完全同意！那么Sarah，你是怎么认识主人的？是同事还是大学朋友？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'you',
                        english: 'We actually went to college together. We were roommates for two years! How about you? Did you meet through work?',
                        chinese: '其实我们是大学同学。我们还做了两年室友呢！你呢？是通过工作认识的吗？',
                        audioCue: null,
                        expectedResponse: 'We met through... / I know them from...',
                        hints: ['回答对方的问题', '反问以延续对话'],
                        alternatives: []
                    },
                    {
                        speaker: 'stranger',
                        english: 'Nice! Yeah, we work at the same company. He is my manager actually. By the way, what do you do for work?',
                        chinese: '不错！是的，我们在同一家公司。他实际上是我的经理。顺便问一下，你是做什么工作的？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'you',
                        english: 'I am a graphic designer at a marketing agency. It is creative work, which I really enjoy. What about you?',
                        chinese: '我是一家营销公司的平面设计师。是有创意的工作，我很喜欢。你呢？',
                        audioCue: null,
                        expectedResponse: 'I work as... / I am a...',
                        hints: ['介绍自己的职业', '表达感受', '回问对方'],
                        alternatives: []
                    },
                    {
                        speaker: 'stranger',
                        english: 'Cool! I am in software development. Hey, they are about to cut the cake. Would you like to grab a slice together?',
                        chinese: '酷！我做软件开发。嘿，他们要切蛋糕了。要不要一起拿一块？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'you',
                        english: 'I would love that! Lead the way. It was great chatting with you, Michael!',
                        chinese: '我很乐意！带路吧。和你聊天很开心，Michael！',
                        audioCue: null,
                        expectedResponse: 'I\'d love to! / Sounds great...',
                        hints: ['愉快地接受邀请', '表达聊天的愉悦感'],
                        isEnding: true
                    }
                ]
            },

            // ===== 10. 银行 (Bank) =====
            {
                id: 'sce_010',
                title: 'At the Bank - Opening an Account',
                situation: '在银行开设账户',
                category: 'bank',
                categoryName: '银行业务',
                difficulty: 'medium',
                roles: [
                    { id: 'customer', name: 'Customer (你)', description: '银行的客户' },
                    { id: 'teller', name: 'Teller (系统)', description: '银行柜员' }
                ],
                dialogue: [
                    {
                        speaker: 'teller',
                        english: 'Good afternoon! Welcome to City Bank. How can I assist you today?',
                        chinese: '下午好！欢迎来到城市银行。今天我能为您做些什么？',
                        audioCue: 'Good afternoon! Welcome to City Bank.',
                        expectedResponse: null
                    },
                    {
                        speaker: 'customer',
                        english: 'Hi! I would like to open a new checking account. I recently moved to this city and need a local bank.',
                        chinese: '嗨！我想开一个新的支票账户。我刚搬到这座城市，需要一家本地银行。',
                        audioCue: null,
                        expectedResponse: 'Hi! I\'d like to open... / I want to...',
                        hints: ['说明来意', '简要说明背景'],
                        alternatives: []
                    },
                    {
                        speaker: 'teller',
                        english: 'We would be happy to help you with that. We have several account types. Are you interested in our basic checking account or one with more features?',
                        chinese: '我们很乐意帮您办理。我们有几种账户类型。您对我们的基础支票账户感兴趣还是带更多功能的？',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'customer',
                        english: 'Could you explain the differences? I am mainly looking for something with no monthly fees and easy online access.',
                        chinese: '能解释一下区别吗？我主要想要没有月费且方便网上操作的。',
                        audioCue: null,
                        expectedResponse: 'Could you tell me about...? / I\'m looking for...',
                        hints: ['请求更多信息', '说明自己的需求和优先级'],
                        alternatives: []
                    },
                    {
                        speaker: 'teller',
                        english: 'Our Student Plus account has no monthly fee and includes free online banking and a debit card. You just need to maintain a minimum balance of $500.',
                        chinese: '我们的学生Plus账户没有月费，包含免费网上银行和借记卡。只需保持最低余额500美元。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'customer',
                        english: 'That sounds perfect for my needs. What documents do I need to bring to open the account?',
                        chinese: '这听起来正合我意。开户需要带什么文件？',
                        audioCue: null,
                        expectedResponse: 'That works for me / Sounds good...',
                        hints: ['确认选择合适', '询问所需文件'],
                        alternatives: []
                    },
                    {
                        speaker: 'teller',
                        english: 'You will need a valid photo ID like a passport or driver\'s license, proof of address such as a utility bill, and your Social Security number.',
                        chinese: '你需要有效的带照片身份证件（如护照或驾照）、地址证明（如水电费账单）以及社会安全号码。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'customer',
                        english: 'Got it. I have all those documents with me. Can we start the application now?',
                        chinese: '明白了。我都带着这些文件。我们现在可以开始申请了吗？',
                        audioCue: null,
                        expectedResponse: 'I have those / Great, let\'s get started.',
                        hints: ['确认带了所有材料', '表示准备好开始'],
                        isEnding: true
                    }
                ]
            },

            // ===== 11. 签证面试 (Visa Interview) =====
            {
                id: 'sce_011',
                title: 'Tourist Visa Interview',
                situation: '在使馆参加旅游签证面谈，回答签证官关于行程和背景的提问',
                category: 'visa_immigration',
                categoryName: '签证/入境',
                difficulty: 'hard',
                roles: [
                    { id: 'applicant', name: 'Applicant (你)', description: '申请旅游签证的申请人' },
                    { id: 'officer', name: 'Visa Officer (系统)', description: '使馆签证官' }
                ],
                dialogue: [
                    {
                        speaker: 'officer',
                        english: 'Good morning. Please hand me your passport and confirmation page. What is the purpose of your trip to the United States?',
                        chinese: '早上好。请把您的护照和确认页递给我。您此行的目的是什么？',
                        audioCue: 'What is the purpose of your trip to the United States?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'applicant',
                        english: 'Good morning, Officer. I am applying for a tourist visa. I would like to spend two weeks sightseeing in New York and California.',
                        chinese: '早上好，签证官。我在申请旅游签证。我想用两周时间游览纽约和加州。',
                        audioCue: null,
                        expectedResponse: 'I am applying for... / I would like to...',
                        hints: ['说明申请的签证类型', '简要说明旅行目的'],
                        alternatives: [
                            { text: 'I am going to visit my aunt in Boston and do some sightseeing along the way.', nextOffset: 1 },
                            { text: 'I plan to attend my friend\'s wedding and then travel around for a week.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'I see. Why did you choose the United States rather than somewhere closer to home?',
                        chinese: '我明白了。您为什么选择美国而不是离家更近的地方呢？',
                        audioCue: 'Why did you choose the United States?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'applicant',
                        english: 'I have always wanted to see the Statue of Liberty and the Grand Canyon. My colleagues who visited last year highly recommended it.',
                        chinese: '我一直想看自由女神像和大峡谷。去年去过的同事们也强烈推荐。',
                        audioCue: null,
                        expectedResponse: 'I have always wanted to... / ...recommended...',
                        hints: ['给出选择该国旅行的原因', '可提到想看的景点或亲友推荐'],
                        alternatives: [
                            { text: 'My best friend studied there for two years, and I have wanted to visit ever since.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'How long do you plan to stay, and what are your exact travel dates?',
                        chinese: '您计划停留多久？具体的旅行日期是什么？',
                        audioCue: 'How long do you plan to stay?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'applicant',
                        english: 'I plan to stay for fourteen days, from July 10th to July 23rd. I have already booked my annual leave with my employer.',
                        chinese: '我计划停留十四天，从7月10日到7月23日。我已经向公司申请好了年假。',
                        audioCue: null,
                        expectedResponse: 'I plan to stay for... / I will be there from... to...',
                        hints: ['明确说明停留天数', '给出具体的入境和离境日期'],
                        alternatives: [
                            { text: 'About two weeks in total. The dates are not fixed yet, but it will be in July.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'Who is going to pay for the trip? Do you have sufficient funds to cover it?',
                        chinese: '旅行费用由谁承担？您有足够的资金支付吗？',
                        audioCue: 'Who is going to pay for the trip?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'applicant',
                        english: 'I will pay for the whole trip myself. I have about eight thousand dollars in savings, and here is my bank statement.',
                        chinese: '全部费用由我自己承担。我有大约八千美元的存款，这是我的银行流水。',
                        audioCue: null,
                        expectedResponse: 'I will pay for the trip myself... / I have...',
                        hints: ['说明费用由谁承担', '提及存款数额或资金证明'],
                        alternatives: [
                            { text: 'My parents will sponsor the trip. Here is their bank statement and a letter of support.', nextOffset: 1 },
                            { text: 'I will cover it myself. My annual salary is about thirty thousand dollars.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'What do you do for a living, and how long have you worked there?',
                        chinese: '您从事什么工作？在那里工作多久了？',
                        audioCue: 'What do you do for a living?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'applicant',
                        english: 'I am a mechanical engineer at an automobile manufacturing company, and I have worked there for six years.',
                        chinese: '我是一家汽车制造公司的机械工程师，已经工作六年了。',
                        audioCue: null,
                        expectedResponse: 'I am a... / I have worked there for...',
                        hints: ['说明职位和所在公司', '强调工作年限和稳定性'],
                        alternatives: [
                            { text: 'I teach mathematics at a high school. This is my eighth year of teaching.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'What ties do you have to your home country? How can I be sure you will return after your visit?',
                        chinese: '您在国内有什么约束力？我如何确定您访问结束后会回国？',
                        audioCue: 'What ties do you have to your home country?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'applicant',
                        english: 'My parents and my whole family live here, and I own an apartment in the city. I also have to return to my job in late July.',
                        chinese: '我的父母和全家都住在这里，我在市里还有一套住房。而且七月底我必须回去工作。',
                        audioCue: null,
                        expectedResponse: 'My family lives here... / I own... / I have to return to...',
                        hints: ['说明家庭、房产等国内联系', '强调必须回国的理由（工作或家庭）'],
                        alternatives: [
                            { text: 'My daughter just started primary school here, and my parents need my care, so I will definitely come back.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'Have you booked your return ticket? Could you briefly walk me through your itinerary?',
                        chinese: '您订好回程机票了吗？能简单介绍一下您的行程吗？',
                        audioCue: 'Have you booked your return ticket?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'applicant',
                        english: 'Yes, my return flight leaves New York on July 23rd. I will spend five days in New York, three days in Boston, and the rest in Los Angeles.',
                        chinese: '订好了，我的回程航班7月23日从纽约起飞。我会在纽约待五天，波士顿三天，其余时间在洛杉矶。',
                        audioCue: null,
                        expectedResponse: 'My return flight is on... / I will spend... days in...',
                        hints: ['说明回程机票信息', '按顺序概述行程安排'],
                        alternatives: [
                            { text: 'Everything is booked. New York first, then Boston, and I fly back home from Los Angeles.', nextOffset: 1 }
                        ],
                        isEnding: true
                    }
                ]
            },

            // ===== 12. 值机与登机检查 (Check-in & Boarding) =====
            {
                id: 'sce_012',
                title: 'Airport Check-in and Boarding Questions',
                situation: '在国际航班值机柜台出示证件并回答登机前的问询',
                category: 'visa_immigration',
                categoryName: '签证/入境',
                difficulty: 'easy',
                roles: [
                    { id: 'passenger', name: 'Passenger (你)', description: '准备登机的旅客' },
                    { id: 'agent', name: 'Check-in Agent (系统)', description: '航空公司值机柜员' }
                ],
                dialogue: [
                    {
                        speaker: 'agent',
                        english: 'Good afternoon. May I see your passport and visa, please? Are you checking in for flight UA838 to San Francisco?',
                        chinese: '下午好。请出示您的护照和签证。您是办理飞往旧金山的UA838航班值机吗？',
                        audioCue: 'May I see your passport and visa, please?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'Good afternoon. Here are my passport and visa. Yes, that is my flight.',
                        chinese: '下午好。这是我的护照和签证。是的，就是那趟航班。',
                        audioCue: null,
                        expectedResponse: 'Here are my... / Here you are...',
                        hints: ['递上护照和签证', '确认航班信息'],
                        alternatives: [
                            { text: 'Sure, here is my passport. And yes, I am on flight UA838.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'agent',
                        english: 'Thank you. May I ask the purpose of your visit, and how long will you be staying?',
                        chinese: '谢谢。请问您此行的目的是什么？将停留多久？',
                        audioCue: 'What is the purpose of your visit?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'I am going there on vacation, and I will stay for ten days.',
                        chinese: '我是去度假的，会停留十天。',
                        audioCue: null,
                        expectedResponse: 'I am going there for... / I will stay for...',
                        hints: ['说明出行目的', '说明停留天数'],
                        alternatives: [
                            { text: 'It is a family trip. The three of us will stay for two weeks.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'agent',
                        english: 'I see. Could you tell me the address where you will be staying in San Francisco?',
                        chinese: '好的。能告诉我您在旧金山期间的住宿地址吗？',
                        audioCue: 'Where will you be staying?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'Yes, of course. I will be staying at the Grand Pacific Hotel on Market Street. Here is my booking confirmation.',
                        chinese: '当然可以。我会住在市场街的太平洋大酒店。这是我的预订确认单。',
                        audioCue: null,
                        expectedResponse: 'I will be staying at... / The address is...',
                        hints: ['提供住宿名称和地址', '可以出示预订确认单'],
                        alternatives: [
                            { text: 'I will stay with my friend. Her address is 58 King Street, Apartment 3B.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'agent',
                        english: 'Great. Do you have a return ticket? May I take a quick look at it?',
                        chinese: '好的。您有回程机票吗？能让我快速看一下吗？',
                        audioCue: 'Do you have a return ticket?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'Sure. My return flight leaves on the 25th. Here is the e-ticket confirmation on my phone.',
                        chinese: '当然。我的回程航班25日起飞。这是我手机上的电子机票确认。',
                        audioCue: null,
                        expectedResponse: 'Sure, my return flight is on... / Here is my...',
                        hints: ['配合出示回程机票', '说明回程日期'],
                        alternatives: [
                            { text: 'Of course. I booked the return trip for the 25th of next month.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'agent',
                        english: 'That looks fine. Are you checking any bags today?',
                        chinese: '没问题。您今天有行李要托运吗？',
                        audioCue: 'Are you checking any bags today?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'Yes, I have one suitcase to check. Is it within the free weight allowance?',
                        chinese: '是的，我有一个行李箱要托运。在免费重量限额之内吗？',
                        audioCue: null,
                        expectedResponse: 'Yes, I have one suitcase to check...',
                        hints: ['说明托运行李数量', '可以顺便询问重量限额'],
                        alternatives: [
                            { text: 'No checked bags today. I only have one carry-on with me.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'agent',
                        english: 'It weighs 22 kilograms, so you are fine. One last thing — do you have any power banks, spare lithium batteries, or lighters in your bags?',
                        chinese: '它重22公斤，没有超重。最后确认一下——您的行李里有充电宝、备用锂电池或打火机吗？',
                        audioCue: 'Do you have any power banks or lighters in your bags?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'No lighters, and no batteries in the suitcase. My power bank is in my carry-on bag.',
                        chinese: '没有打火机，行李箱里也没有电池。我的充电宝在随身背包里。',
                        audioCue: null,
                        expectedResponse: 'No lighters... / My power bank is in my carry-on...',
                        hints: ['如实回答违禁品问题', '充电宝和锂电池必须随身携带'],
                        alternatives: [
                            { text: 'I have a power bank in my backpack. Is that allowed?', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'agent',
                        english: 'That is exactly where it should be. Here is your boarding pass and baggage tag. Your gate is C12, and boarding starts at 9:40.',
                        chinese: '放在那里就对了。这是您的登机牌和行李票。登机口是C12，9:40开始登机。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'passenger',
                        english: 'Great, thank you for your help. Have a nice day!',
                        chinese: '太好了，谢谢您的帮助。祝您愉快！',
                        audioCue: null,
                        expectedResponse: 'Thank you for your help...',
                        hints: ['确认信息并致谢', '礼貌结束对话'],
                        alternatives: [
                            { text: 'Thanks a lot. Which gate is it again, and when should I be there?', nextOffset: 1 }
                        ],
                        isEnding: true
                    }
                ]
            },

            // ===== 13. 入境边检 (Immigration Check) =====
            {
                id: 'sce_013',
                title: 'Immigration Check at the Border',
                situation: '抵达国外后在边检柜台接受护照查验和入境问询',
                category: 'visa_immigration',
                categoryName: '签证/入境',
                difficulty: 'medium',
                roles: [
                    { id: 'traveler', name: 'Traveler (你)', description: '入境的旅客' },
                    { id: 'officer', name: 'Immigration Officer (系统)', description: '边检官' }
                ],
                dialogue: [
                    {
                        speaker: 'officer',
                        english: 'Welcome. Passport, please. What is the purpose of your visit?',
                        chinese: '欢迎。请出示护照。您来访的目的是什么？',
                        audioCue: 'What is the purpose of your visit?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'Here is my passport. I am here for tourism. I plan to travel along the West Coast for about two weeks.',
                        chinese: '这是我的护照。我是来旅游的，计划用两周左右时间沿西海岸旅行。',
                        audioCue: null,
                        expectedResponse: 'Here is my passport. / I am here for...',
                        hints: ['递交护照', '说明来访目的'],
                        alternatives: [
                            { text: 'Here you are. I am visiting my brother, who studies at a university here.', nextOffset: 1 },
                            { text: 'Here is my passport. I am here for a one-week business conference.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'How many days exactly will you stay, and when is your departure date?',
                        chinese: '您具体停留多少天？离境日期是哪天？',
                        audioCue: 'How many days will you stay?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'Twelve days in total. My departure flight is scheduled for the 28th of this month.',
                        chinese: '总共十二天。我预订的离境航班是这个月28日。',
                        audioCue: null,
                        expectedResponse: 'I will stay for... days / My departure flight is on...',
                        hints: ['给出确切的停留天数', '说明离境日期'],
                        alternatives: [
                            { text: 'Ten days. I fly out next Friday morning.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'Where will you be staying during your visit?',
                        chinese: '访问期间您将住在哪里？',
                        audioCue: 'Where will you be staying?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'I have booked a hotel downtown for the first four nights, and then I will move to a hostel near the beach.',
                        chinese: '前四晚我订了市中心的酒店，之后会搬到海滩附近的一家青年旅舍。',
                        audioCue: null,
                        expectedResponse: 'I have booked... / I will be staying at...',
                        hints: ['说明住宿安排', '可以分阶段说明行程中的住处'],
                        alternatives: [
                            { text: 'At a friend\'s place near the city center for the whole trip.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'How much cash are you carrying with you today?',
                        chinese: '您今天随身携带了多少现金？',
                        audioCue: 'How much cash are you carrying?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'About three hundred dollars in cash. I will mainly use my credit card for expenses.',
                        chinese: '大约三百美元现金。其余开销我主要用信用卡支付。',
                        audioCue: null,
                        expectedResponse: 'About ... dollars in cash...',
                        hints: ['如实说明携带的现金数额', '可补充其他支付方式'],
                        alternatives: [
                            { text: 'Just one hundred dollars. I will pay mostly by card.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'Do you have a return ticket? May I see it, please?',
                        chinese: '您有返程机票吗？请让我看一下。',
                        audioCue: 'Do you have a return ticket?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'Yes, of course. Here is my return flight confirmation. It leaves on the 28th.',
                        chinese: '当然有。这是我的返程航班确认，28日起飞。',
                        audioCue: null,
                        expectedResponse: 'Yes, here is my return ticket... / My return flight is on...',
                        hints: ['出示返程机票', '说明返程日期'],
                        alternatives: [
                            { text: 'Sure, I can show you the e-ticket on my phone. It is on the 28th.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'Is this your first visit to our country?',
                        chinese: '这是您第一次来我们国家吗？',
                        audioCue: 'Is this your first visit?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'Yes, it is my first time here. I have been looking forward to this trip for a long time.',
                        chinese: '是的，这是我第一次来。这次旅行我期待很久了。',
                        audioCue: null,
                        expectedResponse: 'Yes, it is my first time... / No, I have been here before...',
                        hints: ['如实回答是否首次来访', '可简单补充背景'],
                        alternatives: [
                            { text: 'No, this is my third visit. I usually come once a year.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'Everything looks in order. Here is your passport with the entry stamp. Enjoy your stay.',
                        chinese: '一切都没有问题。这是盖了入境章的护照。祝您停留愉快。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'Thank you very much, Officer. Have a nice day!',
                        chinese: '非常感谢，长官。祝您愉快！',
                        audioCue: null,
                        expectedResponse: 'Thank you very much...',
                        hints: ['取回护照并致谢', '礼貌结束对话'],
                        alternatives: [
                            { text: 'Thank you. Could you point me to the baggage claim area?', nextOffset: 1 }
                        ],
                        isEnding: true
                    }
                ]
            },

            // ===== 14. 海关申报 (Customs Declaration) =====
            {
                id: 'sce_014',
                title: 'Going Through Customs',
                situation: '入境后通过海关柜台，回答关员关于携带物品和申报的问询',
                category: 'visa_immigration',
                categoryName: '签证/入境',
                difficulty: 'medium',
                roles: [
                    { id: 'traveler', name: 'Traveler (你)', description: '通过海关的旅客' },
                    { id: 'officer', name: 'Customs Officer (系统)', description: '海关关员' }
                ],
                dialogue: [
                    {
                        speaker: 'officer',
                        english: 'Good afternoon, welcome. Do you have anything to declare today?',
                        chinese: '下午好，欢迎。您今天有什么需要申报的物品吗？',
                        audioCue: 'Do you have anything to declare?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'I am not sure, to be honest. I have some gifts for friends and a few personal items.',
                        chinese: '说实话我不太确定。我带了些送朋友的礼物和一些个人物品。',
                        audioCue: null,
                        expectedResponse: 'I am not sure... / I have some...',
                        hints: ['如实回答是否有需申报物品', '说明携带的物品种类'],
                        alternatives: [
                            { text: 'No, I do not think so. Just my personal belongings.', nextOffset: 1 },
                            { text: 'Yes, I have two bottles of wine in my suitcase.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'Please put your suitcase on the table. What items are you bringing into the country?',
                        chinese: '请把行李箱放到桌上。您带了哪些物品入境？',
                        audioCue: 'What items are you bringing into the country?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'Mostly clothes and shoes. I also have some gifts — a scarf, a watch, and two boxes of tea for my cousin.',
                        chinese: '主要是衣服和鞋子。还有一些礼物——一条围巾、一块手表和两盒送表弟的茶叶。',
                        audioCue: null,
                        expectedResponse: 'Mostly... / I also have some...',
                        hints: ['如实列举携带物品', '提到礼物和大致内容'],
                        alternatives: [
                            { text: 'Just clothes and my camera. The only gifts are a scarf and some tea.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'Are you carrying any fresh fruit, vegetables, meat, or dairy products?',
                        chinese: '您携带了新鲜水果、蔬菜、肉类或乳制品吗？',
                        audioCue: 'Are you carrying any fresh fruit or meat?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'No fresh fruit or meat. Just the packaged tea and a few sealed snacks.',
                        chinese: '没有新鲜水果或肉类。只有包装茶叶和几样密封零食。',
                        audioCue: null,
                        expectedResponse: 'No fresh fruit or... / Just some packaged...',
                        hints: ['如实回答是否携带农产品', '区分新鲜食品与密封包装食品'],
                        alternatives: [
                            { text: 'No, nothing like that. Only packaged cookies and chocolate.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'The sealed snacks are fine, but tea leaves must be declared. I will make a note of it. Now, how much cash are you carrying?',
                        chinese: '密封零食没有问题，但茶叶必须申报。我会记录一下。那么，您携带了多少现金？',
                        audioCue: 'How much cash are you carrying?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'About four hundred dollars in cash. Is that within the allowed limit?',
                        chinese: '大约四百美元现金。这在允许限额之内吗？',
                        audioCue: null,
                        expectedResponse: 'About ... dollars in cash...',
                        hints: ['如实说明现金金额', '可以顺便询问限额'],
                        alternatives: [
                            { text: 'Roughly six hundred dollars. Do I need to declare that?', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'No worries there — the reporting threshold is ten thousand dollars. Also, your personal duty-free allowance is 800 dollars. What is the total value of your gifts?',
                        chinese: '这个不用担心——现金申报门槛是一万美元。另外，您的个人免税额度是800美元。您礼物的总价值是多少？',
                        audioCue: 'What is the total value of your gifts?',
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'Around one hundred and fifty dollars in total. The watch was ninety dollars and the scarf was thirty.',
                        chinese: '总共大约一百五十美元。手表九十美元，围巾三十美元。',
                        audioCue: null,
                        expectedResponse: 'Around ... dollars in total / The watch was...',
                        hints: ['估算礼物的总价值', '可以逐项说明价值'],
                        alternatives: [
                            { text: 'Probably no more than two hundred dollars altogether.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'That is well below your allowance, so there is no duty to pay. Just remember to declare food items like tea next time.',
                        chinese: '远低于您的免税额度，所以无需缴税。只是下次请记得申报茶叶这类食品。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'I see. Thank you for letting me know. Should I fill out any additional form?',
                        chinese: '明白了。谢谢您的提醒。我还需要填写其他表格吗？',
                        audioCue: null,
                        expectedResponse: 'I see... / Should I fill out...',
                        hints: ['确认海关要求', '询问是否需要补填表格'],
                        alternatives: [
                            { text: 'Got it. I will declare food items properly next time.', nextOffset: 1 }
                        ]
                    },
                    {
                        speaker: 'officer',
                        english: 'No form is needed this time. You are all set. Enjoy your stay.',
                        chinese: '这次不需要填表。您可以走了。祝您停留愉快。',
                        audioCue: null,
                        expectedResponse: null
                    },
                    {
                        speaker: 'traveler',
                        english: 'Thank you very much for your help. Have a great day!',
                        chinese: '非常感谢您的帮助。祝您今天愉快！',
                        audioCue: null,
                        expectedResponse: 'Thank you very much for your help...',
                        hints: ['感谢关员放行', '礼貌结束对话'],
                        alternatives: [
                            { text: 'Thanks. Could you tell me where the taxi stand is?', nextOffset: 1 }
                        ],
                        isEnding: true
                    }
                ]
            }
        ];
    }

    /* ======================== 核心对话控制 ======================== */

    /**
     * 开始一个情景对话练习
     * @param {string} scenarioId - 情景ID
     * @param {Object} [options] - 选项
     * @param {string} [options.userRole] - 用户选择的角色ID（默认自动分配）
     * @returns {boolean}
     */
    function startScenario(scenarioId, options) {
        options = options || {};

        // 查找情景（先查内置，再查自定义）
        var scenario = findScenarioById(scenarioId);
        if (!scenario) {
            console.error('SpeakingScenario: 未找到情景 - ' + scenarioId);
            return false;
        }

        // 重置状态
        _resetDialogState();

        // 设置当前情景
        _dialogState.scenarioId = scenarioId;
        _dialogState.scenario = scenario;
        _dialogState.totalLines = scenario.dialogue.length;

        // 确定角色分配
        if (options.userRole) {
            _dialogState.userRole = options.userRole;
            // 系统角色为另一个
            for (var r = 0; r < scenario.roles.length; r++) {
                if (scenario.roles[r].id !== options.userRole) {
                    _dialogState.systemRole = scenario.roles[r].id;
                    break;
                }
            }
        } else {
            // 自动分配：用户扮演第二个角色（通常是主动发起方）
            if (scenario.roles.length >= 2) {
                _dialogState.userRole = scenario.roles[1].id;
                _dialogState.systemRole = scenario.roles[0].id;
            } else {
                _dialogState.userRole = scenario.roles[0].id;
                _dialogState.systemRole = scenario.roles[0].id;
            }
        }

        _dialogState.isActive = true;
        _dialogState.startTime = Date.now();

        // 触发开始事件
        _emitEvent('scenarioStarted', {
            scenario: scenario,
            userRole: _dialogState.userRole,
            systemRole: _dialogState.systemRole,
            firstLine: _getCurrentLine()
        });

        return true;
    }

    /**
     * 获取当前应该说的台词
     * @returns {Object|null} 当前行数据
     */
    function getCurrentLine() {
        return _getCurrentLine();
    }

    /**
     * 内部获取当前行
     * @private
     */
    function _getCurrentLine() {
        if (!_dialogState.scenario || !_dialogState.isActive) return null;
        var dialogue = _dialogState.scenario.dialogue;
        if (_dialogState.currentLineIndex >= dialogue.length) return null;
        return dialogue[_dialogState.currentLineIndex];
    }

    /**
     * 推进到下一行（系统说完后调用）
     * @returns {Object|null} 下一行数据（如果是用户的回合则返回null等待输入）
     */
    function advanceToNextLine() {
        if (!_dialogState.isActive || !_dialogState.scenario) return null;

        _dialogState.currentLineIndex++;
        var line = _getCurrentLine();

        if (!line) {
            // 对话结束
            endScenario();
            return null;
        }

        // 检查是否是用户的回合
        if (line.speaker === _dialogState.userRole) {
            _emitEvent('userTurn', {
                line: line,
                lineNumber: _dialogState.currentLineIndex + 1,
                totalLines: _dialogState.totalLines
            });
        } else {
            _emitEvent('systemTurn', {
                line: line,
                lineNumber: _dialogState.currentLineIndex + 1,
                totalLines: _dialogState.totalLines
            });
        }

        return line;
    }

    /**
     * 提交用户的回应
     * @param {string} userResponse - 用户说的话
     * @returns {Object} 评分结果
     */
    function submitResponse(userResponse) {
        if (!_dialogState.isActive) {
            console.warn('SpeakingScenario: 没有活跃的对话');
            return null;
        }

        var currentLine = _getCurrentLine();
        if (!currentLine || currentLine.speaker !== _dialogState.userRole) {
            console.warn('SpeakingScenario: 当前不是用户的回合');
            return null;
        }

        // 评分用户回应
        var scoreResult = _scoreUserResponse(userResponse, currentLine);

        // 记录回应
        _dialogState.responses.push({
            lineNumber: _dialogState.currentLineIndex,
            expected: currentLine.english,
            actual: userResponse,
            score: scoreResult.score,
            usedHint: false
        });

        // 更新累计分数
        _dialogState.score += scoreResult.score;
        _dialogState.completedLines++;

        // 触发回应提交事件
        _emitEvent('responseSubmitted', {
            response: userResponse,
            expected: currentLine.english,
            score: scoreResult.score,
            feedback: scoreResult.feedback,
            runningScore: _dialogState.score,
            progress: (_dialogState.completedLines / _getUserLineCount()) * 100
        });

        // 自动推进到下一行
        advanceToNextLine();

        return scoreResult;
    }

    /**
     * 获取提示（使用提示会扣分）
     * @returns {Object} 提示信息
     */
    function requestHint() {
        var currentLine = _getCurrentLine();
        if (!currentLine || currentLine.speaker !== _dialogState.userRole) {
            return null;
        }

        _dialogState.hintsUsed++;

        // 扣除提示分
        _dialogState.score = Math.max(0, _dialogState.score - _config.hintPenalty);

        var hintData = {
            hintText: currentLine.expectedResponse || currentLine.english,
            detailedHints: currentLine.hints || [],
            alternatives: currentLine.alternatives || [],
            penaltyApplied: _config.hintPenalty
        };

        _emitEvent('hintRequested', hintData);

        return hintData;
    }

    /**
     * 选择分支选项（如果有替代回应路径）
     * @param {number} alternativeIndex - 替代选项索引
     * @returns {boolean}
     */
    function selectAlternative(alternativeIndex) {
        var currentLine = _getCurrentLine();
        if (!currentLine || !currentLine.alternatives ||
            alternativeIndex < 0 || alternativeIndex >= currentLine.alternatives.length) {
            return false;
        }

        var alt = currentLine.alternatives[alternativeIndex];

        // 记录分支选择
        _dialogState.branchPath.push({
            lineIndex: _dialogState.currentLineIndex,
            chosenAlternative: alternativeIndex,
            offset: alt.nextOffset || 1
        });

        // 分支选择同样计入回应与完成行数，避免完成度/总分被分母拉低
        _dialogState.responses.push({
            lineNumber: _dialogState.currentLineIndex,
            expected: currentLine.english,
            actual: alt.text,
            score: 0,
            usedHint: false
        });
        _dialogState.completedLines++;

        // 应用偏移量跳转
        _dialogState.currentLineIndex += (alt.nextOffset || 1);

        _emitEvent('branchTaken', {
            chosenText: alt.text,
            newIndex: _dialogState.currentLineIndex
        });

        return true;
    }

    /**
     * 结束当前情景对话
     * @returns {Object} 最终结果
     */
    function endScenario() {
        if (!_dialogState.isActive) return null;

        _dialogState.endTime = Date.now();
        _dialogState.isActive = false;

        // 计算最终结果
        var userLineCount = _getUserLineCount();
        var finalScore = userLineCount > 0 ?
            Math.round((_dialogState.score / (userLineCount * 100)) * 100) :
            _dialogState.score;

        var result = {
            scenarioId: _dialogState.scenarioId,
            scenarioTitle: _dialogState.scenario ? _dialogState.scenario.title : '',
            duration: Math.round((_dialogState.endTime - _dialogState.startTime) / 1000),
            finalScore: finalScore,
            linesCompleted: _dialogState.completedLines,
            totalUserLines: userLineCount,
            hintsUsed: _dialogState.hintsUsed,
            responses: _dialogState.responses.slice(),
            completionRate: userLineCount > 0 ?
                Math.round((_dialogState.completedLines / userLineCount) * 100) : 0
        };

        // 更新情景统计
        _updateScenarioStats(result);

        // 保存进度
        if (_config.autoSaveProgress) {
            _saveProgress();
        }

        _emitEvent('scenarioEnded', result);

        return result;
    }

    /**
     * 获取用户回合的总行数
     * @private
     */
    function _getUserLineCount() {
        if (!_dialogState.scenario) return 0;
        var count = 0;
        var dialogue = _dialogState.scenario.dialogue;
        for (var i = 0; i < dialogue.length; i++) {
            if (dialogue[i].speaker === _dialogState.userRole) count++;
        }
        return count;
    }

    /**
     * 重置对话状态
     * @private
     */
    function _resetDialogState() {
        _dialogState = {
            scenarioId: null,
            scenario: null,
            currentLineIndex: 0,
            userRole: null,
            systemRole: null,
            isActive: false,
            score: 0,
            totalLines: 0,
            completedLines: 0,
            hintsUsed: 0,
            responses: [],
            branchPath: [],
            startTime: null,
            endTime: null
        };
    }

    /* ======================== 评分算法 ======================== */

    /**
     * 评分用户的回应
     * @private
     * @param {string} userResponse - 用户回应
     * @param {Object} expectedLine - 预期的对话行
     * @returns {Object} 评分结果
     */
    function _scoreUserResponse(userResponse, expectedLine) {
        var expected = expectedLine.english.toLowerCase().trim();
        var actual = userResponse.toLowerCase().trim();

        // 基于关键词匹配的基础评分
        var expectedWords = expected.replace(/[.,!?]/g, '').split(/\s+/);
        var actualWords = actual.replace(/[.,!?]/g, '').split(/\s+/);

        var matchCount = 0;
        for (var i = 0; i < expectedWords.length; i++) {
            for (var j = 0; j < actualWords.length; j++) {
                if (expectedWords[i] === actualWords[j] ||
                    (expectedWords[i].length > 3 && actualWords[j].indexOf(expectedWords[i]) !== -1)) {
                    matchCount++;
                    break;
                }
            }
        }

        var keywordScore = expectedWords.length > 0 ?
            Math.round((matchCount / expectedWords.length) * 80) : 0;

        // 长度合理性加分（不能太短也不能太长太多）
        var lengthRatio = actualWords.length / Math.max(expectedWords.length, 1);
        var lengthBonus = 0;
        if (lengthRatio >= 0.4 && lengthRatio <= 2.0) lengthBonus += 10;
        else if (lengthRatio >= 0.2 && lengthRatio <= 3.0) lengthBonus += 5;

        // 语法完整性简单检查
        var grammarBonus = 10;
        if (actualWords.length < 3) grammarBonus = 0;
        else if (!/[.?!]$/.test(userResponse)) grammarBonus -= 3;

        var totalScore = Math.min(100, Math.max(0, keywordScore + lengthBonus + grammarBonus));

        // 生成反馈
        var feedback = '';
        if (totalScore >= 85) feedback = 'Excellent response! Very natural and appropriate.';
        else if (totalScore >= 65) feedback = 'Good effort! Your response conveyed the meaning well.';
        else if (totalScore >= 40) feedback = 'Not bad. Try to include more key information next time.';
        else feedback = 'Keep practicing. Review the suggested response for reference.';

        return {
            score: totalScore,
            keywordMatch: keywordScore,
            feedback: feedback,
            grade: _scoreToGrade(totalScore)
        };
    }

    /**
     * 分数转等级
     * @private
     */
    function _scoreToGrade(score) {
        if (score >= 90) return 'A';
        if (score >= 75) return 'B';
        if (score >= 60) return 'C';
        if (score >= 40) return 'D';
        return 'F';
    }

    /* ======================== 统计管理 ======================== */

    /**
     * 更新单个情景的统计数据
     * @private
     */
    function _updateScenarioStats(result) {
        var sid = result.scenarioId;
        if (!_scenarioStats[sid]) {
            _scenarioStats[sid] = {
                attempts: 0,
                bestScore: 0,
                averageScore: 0,
                totalDuration: 0,
                lastPracticed: null,
                completions: 0
            };
        }

        var stats = _scenarioStats[sid];
        stats.attempts++;
        stats.totalDuration += result.duration;
        stats.lastPracticed = _getTimestamp();

        if (result.completionRate >= 80) {
            stats.completions++;
            var totalScoreSum = stats.averageScore * (stats.completions - 1) + result.finalScore;
            stats.averageScore = Math.round(totalScoreSum / stats.completions);
            if (result.finalScore > stats.bestScore) {
                stats.bestScore = result.finalScore;
            }
        }

        _storage('stats', _scenarioStats);
    }

    /**
     * 获取指定情景的统计
     * @param {string} scenarioId
     * @returns {Object|null}
     */
    function getScenarioStats(scenarioId) {
        return _scenarioStats[scenarioId] || null;
    }

    /**
     * 获取所有情景的统计概览
     * @returns {Object}
     */
    function getAllStats() {
        return _scenarioStats;
    }

    /**
     * 保存进度到存储
     * @private
     */
    function _saveProgress() {
        _storage('stats', _scenarioStats);
    }

    /* ======================== 情景管理 ======================== */

    /**
     * 获取所有情景（内置+自定义）
     * @returns {Array}
     */
    function getAllScenarios() {
        return _scenarioBank.concat(_customScenarios);
    }

    /**
     * 按类别获取情景
     * @param {string} category
     * @returns {Array}
     */
    function getScenariosByCategory(category) {
        var all = getAllScenarios();
        var result = [];
        for (var i = 0; i < all.length; i++) {
            if (all[i].category === category) result.push(all[i]);
        }
        return result;
    }

    /**
     * 按难度获取情景
     * @param {string} difficulty
     * @returns {Array}
     */
    function getScenariosByDifficulty(difficulty) {
        var all = getAllScenarios();
        var result = [];
        for (var i = 0; i < all.length; i++) {
            if (all[i].difficulty === difficulty) result.push(all[i]);
        }
        return result;
    }

    /**
     * 根据ID查找情景
     * @param {string} id
     * @returns {Object|null}
     */
    function findScenarioById(id) {
        // 先查内置
        for (var i = 0; i < _scenarioBank.length; i++) {
            if (_scenarioBank[i].id === id) return _scenarioBank[i];
        }
        // 再查自定义
        for (var j = 0; j < _customScenarios.length; j++) {
            if (_customScenarios[j].id === id) return _customScenarios[j];
        }
        return null;
    }

    /**
     * 搜索情景
     * @param {string} keyword
     * @returns {Array}
     */
    function searchScenarios(keyword) {
        if (!keyword) return getAllScenarios();
        keyword = keyword.toLowerCase();
        var results = [];
        var all = getAllScenarios();
        for (var i = 0; i < all.length; i++) {
            var s = all[i];
            if (s.title.toLowerCase().indexOf(keyword) !== -1 ||
                s.categoryName.indexOf(keyword) !== -1 ||
                s.situation.toLowerCase().indexOf(keyword) !== -1) {
                results.push(s);
            }
        }
        return results;
    }

    /**
     * 获取所有可用类别
     * @returns {Array}
     */
    function getCategories() {
        var catMap = {};
        var all = getAllScenarios();
        for (var i = 0; i < all.length; i++) {
            var c = all[i].category;
            if (!catMap[c]) {
                catMap[c] = { category: c, categoryName: all[i].categoryName, count: 0 };
            }
            catMap[c].count++;
        }
        var cats = [];
        for (var key in catMap) {
            if (catMap.hasOwnProperty(key)) cats.push(catMap[key]);
        }
        return cats;
    }

    /**
     * 获取随机情景
     * @param {string} [difficulty]
     * @returns {Object|null}
     */
    function getRandomScenario(difficulty) {
        var pool = difficulty ? getScenariosByDifficulty(difficulty) : getAllScenarios();
        if (pool.length === 0) return null;
        return pool[Math.floor(Math.random() * pool.length)];
    }

    /* ======================== 自定义情景 ======================== */

    /**
     * 创建自定义情景
     * @param {Object} scenarioData - 情景数据
     * @returns {Object|null} 创建的情景
     */
    function createCustomScenario(scenarioData) {
        if (!scenarioData || !scenarioData.title || !scenarioData.dialogue ||
            !Array.isArray(scenarioData.dialogue) || scenarioData.dialogue.length < 2) {
            console.error('SpeakingScenario: 自定义情景数据不完整');
            return null;
        }

        if (_customScenarios.length >= _config.maxCustomScenarios) {
            console.error('SpeakingScenario: 自定义情景数量已达上限');
            return null;
        }

        var scenario = {
            id: 'custom_' + _generateId(),
            title: scenarioData.title,
            situation: scenarioData.situation || '用户创建的情景',
            category: scenarioData.category || 'custom',
            categoryName: scenarioData.categoryName || '自定义',
            difficulty: scenarioData.difficulty || 'medium',
            roles: scenarioData.roles || [
                { id: 'role_a', name: 'Speaker A', description: '' },
                { id: 'role_b', name: 'Speaker B', description: '' }
            ],
            dialogue: scenarioData.dialogue,
            isCustom: true,
            createdAt: _getTimestamp()
        };

        _customScenarios.push(scenario);
        _storage('custom', _customScenarios);

        _emitEvent('customScenarioCreated', scenario);

        return scenario;
    }

    /**
     * 删除自定义情景
     * @param {string} id
     * @returns {boolean}
     */
    function deleteCustomScenario(id) {
        for (var i = 0; i < _customScenarios.length; i++) {
            if (_customScenarios[i].id === id) {
                _customScenarios.splice(i, 1);
                _storage('custom', _customScenarios);
                _emitEvent('customScenarioDeleted', { id: id });
                return true;
            }
        }
        return false;
    }

    /**
     * 导出所有自定义情景为JSON
     * @returns {string} JSON字符串
     */
    function exportScenarios() {
        var data = {
            version: '1.0',
            exportedAt: _getTimestamp(),
            scenarios: _customScenarios.slice()
        };
        return JSON.stringify(data, null, 2);
    }

    /**
     * 从JSON导入情景
     * @param {string} jsonString
     * @returns {number} 成功导入的数量
     */
    function importScenarios(jsonString) {
        try {
            var data = JSON.parse(jsonString);
            if (!data.scenarios || !Array.isArray(data.scenarios)) return 0;

            var imported = 0;
            for (var i = 0; i < data.scenarios.length; i++) {
                if (_customScenarios.length >= _config.maxCustomScenarios) break;
                var scenario = data.scenarios[i];
                scenario.id = 'imported_' + _generateId();
                scenario.isCustom = true;
                scenario.importedAt = _getTimestamp();
                _customScenarios.push(scenario);
                imported++;
            }

            _storage('custom', _customScenarios);
            _emitEvent('scenariosImported', { count: imported });
            return imported;
        } catch (e) {
            console.error('SpeakingScenario: 导入失败', e);
            return 0;
        }
    }

    /* ======================== 状态查询 ======================== */

    /**
     * 获取当前对话状态
     * @returns {Object}
     */
    function getDialogState() {
        return {
            isActive: _dialogState.isActive,
            scenarioId: _dialogState.scenarioId,
            scenarioTitle: _dialogState.scenario ? _dialogState.scenario.title : '',
            userRole: _dialogState.userRole,
            systemRole: _dialogState.systemRole,
            currentLineIndex: _dialogState.currentLineIndex,
            totalLines: _dialogState.totalLines,
            score: _dialogState.score,
            completedLines: _dialogState.completedLines,
            hintsUsed: _dialogState.hintsUsed,
            progress: _dialogState.totalLines > 0 ?
                Math.round((_dialogState.currentLineIndex / _dialogState.totalLines) * 100) : 0
        };
    }

    /* ======================== 配置与生命周期 ======================== */

    function configure(options) {
        if (!options) return;
        if (options.storagePrefix !== undefined) _config.storagePrefix = options.storagePrefix;
        if (options.maxCustomScenarios !== undefined) _config.maxCustomScenarios = options.maxCustomScenarios;
        if (options.hintPenalty !== undefined) _config.hintPenalty = options.hintPenalty;
        if (options.defaultTimeout !== undefined) _config.defaultTimeout = options.defaultTimeout;
    }

    function init(options) {
        if (options && typeof options === 'object') configure(options);

        // 初始化情景库
        _initScenarioBank();

        // 加载自定义情景
        var savedCustom = _storage('custom');
        if (savedCustom && Array.isArray(savedCustom)) {
            _customScenarios = savedCustom;
        }

        // 加载统计数据
        var savedStats = _storage('stats');
        if (savedStats && typeof savedStats === 'object') {
            _scenarioStats = savedStats;
        }

        console.log('SpeakingScenario: 模块初始化完成 (' +
            _scenarioBank.length + ' 内置情景, ' + _customScenarios.length + ' 自定义情景)');
        _emitEvent('initialized');

        return true;
    }

    function destroy() {
        _resetDialogState();
        _listeners = {};
        console.log('SpeakingScenario: 模块已销毁');
    }

    // ==================== 初始化 ====================
    _initScenarioBank();

    /* ======================== 公开 API ======================== */
    return {
        // 对话控制
        startScenario: startScenario,
        getCurrentLine: getCurrentLine,
        advanceToNextLine: advanceToNextLine,
        submitResponse: submitResponse,
        requestHint: requestHint,
        selectAlternative: selectAlternative,
        endScenario: endScenario,

        // 状态查询
        getDialogState: getDialogState,

        // 情景管理
        getAllScenarios: getAllScenarios,
        getScenariosByCategory: getScenariosByCategory,
        getScenariosByDifficulty: getScenariosByDifficulty,
        findScenarioById: findScenarioById,
        searchScenarios: searchScenarios,
        getCategories: getCategories,
        getRandomScenario: getRandomScenario,

        // 自定义情景
        createCustomScenario: createCustomScenario,
        deleteCustomScenario: deleteCustomScenario,
        exportScenarios: exportScenarios,
        importScenarios: importScenarios,

        // 统计
        getScenarioStats: getScenarioStats,
        getAllStats: getAllStats,

        // 事件系统
        on: on,
        off: off,

        // 配置与生命周期
        configure: configure,
        init: init,
        destroy: destroy
    };
})();
