/**
 * ============================================================================
 * ReadingPassage - 文章阅读模块
 * ============================================================================
 *
 * 功能概述：
 * - 文章排版（段落、标题、图片）
 * - 长文章分页显示
 * - 高亮标注功能（用户选择文本标注）
 * - 生词快速查词（选中文本弹出释义）
 * - TTS 朗读文章（段落级别）
 * - 阅读模式切换（普通/专注/夜间）
 * - 文章难度标签显示
 * - 内置至少5篇不同难度的示例文章数据
 *
 * 依赖：无（纯原生JS，ES5兼容）
 * 作者：English Learning Platform
 * 版本：1.0.0
 * ============================================================================
 */

var ReadingPassage = (function() {
    'use strict';

    // ==================== 内部状态 ====================

    /** @type {Object} 模块配置 */
    var _config = {
        containerId: 'reading-passage-container',   // 主容器ID
        wordsPerPage: 300,                          // 每页默认词数
        highlightColors: [                          // 高亮颜色选项
            '#FFFF00', // 黄色
            '#00FFFF', // 青色
            '#FF99CC', // 粉色
            '#99FF99', // 浅绿
            '#FFB366'  // 橙色
        ],
        defaultMode: 'normal',                      // 默认阅读模式
        ttsLang: 'en-US',                           // TTS语言设置
        ttsRate: 0.9                                // TTS语速
    };

    /** @type {Array} 示例文章数据库 */
    var _passages = [];

    /** @type {Object} 当前加载的文章 */
    var _currentPassage = null;

    /** @type {number} 当前页码 */
    var _currentPage = 1;

    /** @type {number} 总页数 */
    var _totalPages = 1;

    /** @type {Array} 分页后的内容数组 */
    var _pages = [];

    /** @type {string} 当前阅读模式 */
    var _readingMode = 'normal'; // normal, focus, night

    /** @type {Array} 用户高亮标注记录 */
    var _highlights = [];

    /** @type {Object} TTS相关状态 */
    var _ttsState = {
        isSpeaking: false,
        currentParagraph: -1,
        utterance: null,
        synth: null
    };

    /** @type {HTMLElement} 主容器引用 */
    var _container = null;

    /** @type {HTMLElement} 选中文本的临时范围 */
    var _selectionRange = null;

    // ==================== 内置示例文章数据 ====================

    /**
     * 初始化内置示例文章
     * 包含5篇不同难度级别的完整文章，用于演示和练习
     * @private
     */
    function _initSamplePassages() {
        _passages = [
            // ====== 第1篇：A1级别 - 基础入门 ======
            {
                id: 'pass_a1_001',
                title: 'The Little Red Hen',
                difficulty: 'A1',
                category: 'story',
                wordCount: 220,
                content: 'Once upon a time, there was a little red hen. She lived on a farm with a dog, a cat, and a pig.\n\nOne day, the little red hen found some seeds of wheat. "Who will help me plant these seeds?" she asked.\n\n"Not I," said the dog. He was sleeping in the sun.\n\n"Not I," said the cat. She was washing her face.\n\n"Not I," said the pig. He was eating his food.\n\n"Then I will do it myself," said the little red hen. And she planted the seeds all by herself.\n\nSoon, the wheat grew tall and yellow. "Who will help me cut the wheat?" asked the little red hen.\n\n"Not I," said the dog.\n\n"Not I," said the cat.\n\n"Not I," said the pig.\n\n"Then I will do it myself," said the little red hen. And she cut the wheat all by herself.\n\nNext, she took the wheat to the mill. "Who will help me make flour?" she asked.\n\n"Not I," said the dog.\n\n"Not I," said the cat.\n\n"Not I," said the pig.\n\n"Then I will do it myself," said the little red hen. And she made the flour all by herself.\n\nNow she had nice white flour. "Who will help me bake bread?" she asked.\n\n"I will!" said the dog.\n\n"I will!" said the cat.\n\n"I will!" said the pig.\n\n"No," said the little red hen. "You did not help me plant. You did not help me cut. You did not help me make flour. So I will eat the bread myself."\n\nAnd she did. The bread was very delicious.',
                summary: '经典寓言故事：小红母鸡种麦子做面包的故事。',
                tags: ['fable', 'story', 'moral'],
                image: '',
                createdAt: '2025-01-10'
            },

            // ====== 第2篇：A2级别 - 初级 ======
            {
                id: 'pass_a2_001',
                title: 'How to Make a Cup of Tea',
                difficulty: 'A2',
                category: 'daily_life',
                wordCount: 280,
                content: 'Making a cup of tea is easy if you follow these simple steps. Here is how you can make a perfect cup of tea at home.\n\nFirst, you need to prepare your materials. You will need some tea leaves or tea bags, fresh water, a kettle, a cup, and maybe some sugar or milk if you like. It is best to use fresh, cold water from the tap rather than hot water from the tap.\n\nSecond, boil the water in your kettle. When the water starts to boil, pour a small amount into your cup to warm it up. After about thirty seconds, pour this water away. Warming the cup helps keep your tea hot for longer.\n\nThird, put the tea bag or one teaspoon of tea leaves into the cup. If you are using loose tea leaves, you might want to use a tea strainer or an infuser. Pour the freshly boiled water over the tea. Be careful because the water is very hot!\n\nFourth, let the tea steep for three to five minutes. Do not stir the tea during this time. The length of steeping depends on how strong you like your tea. Three minutes gives you a light tea, while five minutes makes it stronger.\n\nFifth, remove the tea bag or take out the tea leaves. Now you can add sugar, honey, or milk according to your taste. Some people also add a slice of lemon to their tea, especially green tea.\n\nFinally, stir your tea gently and enjoy! Find a comfortable place to sit, perhaps near a window or with a good book. Drinking tea is not just about the drink itself; it is also about taking a moment to relax during your busy day.\n\nRemember, practice makes perfect. The more cups of tea you make, the better you will become at finding just the right strength and flavor that you enjoy most.',
                summary: '详细介绍如何在家泡一杯好茶的步骤和技巧。',
                tags: ['daily-life', 'instructions', 'how-to'],
                image: '',
                createdAt: '2025-02-15'
            },

            // ====== 第3篇：B1级别 - 中级 ======
            {
                id: 'pass_b1_001',
                title: 'The Hidden Benefits of Learning a Second Language',
                difficulty: 'B1',
                category: 'learning',
                wordCount: 420,
                content: 'Learning a second language is often seen as a practical skill for travel or career advancement. However, scientific research has revealed that the benefits of bilingualism extend far beyond communication. The process of acquiring and using a new language produces remarkable changes in the brain that affect cognition, health, and even personality.\n\nOne of the most significant benefits is enhanced cognitive function. Studies using MRI scans have shown that bilingual individuals have greater gray matter density in areas of the brain responsible for executive function, attention, and memory. This means that people who speak two languages tend to be better at multitasking, solving problems, and focusing on important information while ignoring distractions. These advantages appear even in children who are simply exposed to a second language environment, suggesting that the brain begins adapting early in life.\n\nAnother surprising benefit is delayed onset of age-related cognitive decline. Research conducted at the University of Edinburgh found that bilingual individuals developed dementia an average of four to five years later than monolinguals. Scientists believe this protective effect occurs because constantly switching between languages exercises the brain similarly to how physical exercise strengthens muscles. This "cognitive reserve" helps the brain compensate for age-related changes.\n\nLearning a language also improves your native language skills. When you study grammar, vocabulary, and sentence structure in a new language, you naturally become more aware of how your own language works. Many language learners report better writing skills and a richer vocabulary in their first language after studying a second one.\n\nFurthermore, there are interesting effects on personality and perception. Research suggests that bilinguals may exhibit different personality traits depending on which language they are speaking. Some studies indicate that people feel more emotional when speaking their native language but more rational when using a learned language. Additionally, speakers of different languages may perceive colors and spatial relationships differently due to linguistic influences on thought patterns.\n\nFrom a social perspective, learning another culture\'s language opens doors to deeper cultural understanding. Language and culture are deeply intertwined; you cannot truly understand a culture without understanding its language. This leads to greater empathy, reduced prejudice, and more meaningful cross-cultural relationships.\n\nThe good news is that it is never too late to start. While children have a natural advantage in pronunciation and intuitive acquisition, adults bring valuable skills such as discipline, analytical thinking, and life experience to language learning. The key is consistent practice and genuine interest in connecting with speakers of the target language.\n\nWhether you choose Spanish, Mandarin, Arabic, or any other language, the journey of language learning offers rewards that extend well beyond the ability to order food or ask for directions in a foreign country. You are literally building a stronger, more flexible, and more resilient brain.',
                summary: '探讨学习第二语言对大脑认知、健康及个人发展的多重益处。',
                tags: ['language-learning', 'brain-science', 'education', 'bilingualism'],
                image: '',
                createdAt: '2025-03-20'
            },

            // ====== 第4篇：B2级别 - 中高级 ======
            {
                id: 'pass_b2_001',
                title: 'The Evolution of Urban Transportation',
                difficulty: 'B2',
                category: 'society',
                wordCount: 500,
                content: 'Urban transportation has undergone a dramatic transformation over the past two centuries, evolving from horse-drawn carriages to autonomous electric vehicles. This evolution reflects broader changes in technology, society, and our relationship with cities themselves.\n\nIn the nineteenth century, cities were compact and walkable. Most people lived within walking distance of their workplaces, markets, and social venues. Horse-drawn omnibuses provided the earliest form of mass transit, carrying passengers along fixed routes through crowded streets. The invention of the electric tram in the late 1880s revolutionized urban mobility, allowing cities to expand outward as workers could now commute from suburban homes to city centers.\n\nThe twentieth century brought the automobile, which fundamentally reshaped urban landscapes. Cities designed around cars featured wide roads, expansive parking lots, and separated residential zones connected by highways. While automobiles offered unprecedented personal freedom, they also created new problems: traffic congestion, air pollution, noise, urban sprawl, and the decline of walkable neighborhoods. By the 1970s, many urban planners began questioning car-centric design and advocating for public transit, cycling infrastructure, and pedestrian-friendly spaces.\n\nThe twenty-first century has introduced yet another paradigm shift. Concerns about climate change have accelerated the transition toward sustainable transportation. Electric vehicles, once a niche market, have entered the mainstream as battery costs have fallen and charging infrastructure has expanded. Major cities worldwide have implemented low-emission zones, congestion pricing, and investments in metro systems and bus rapid transit networks.\n\nShared mobility represents another significant trend. Bike-sharing programs, pioneered in European cities, have spread globally and evolved to include electric scooters. Ride-hailing services like Uber and Didi have complemented traditional taxis while raising questions about labor conditions and traffic impacts. Car-sharing services allow urban residents to access vehicles without ownership, reducing the total number of cars on the road.\n\nPerhaps the most transformative development on the horizon is autonomous vehicle technology. Self-driving cars promise to reduce accidents caused by human error, improve traffic flow through coordinated movement, and provide mobility to those unable to drive, including the elderly and disabled. However, they also raise complex questions about liability, cybersecurity, employment for professional drivers, and the future design of streets and parking facilities.\n\nLooking ahead, successful urban transportation will likely involve multimodal integration rather than reliance on any single mode. Future cities may feature autonomous shuttles connecting transit stations to final destinations, protected cycling networks, pedestrian-first zones in city centers, and seamless digital platforms that plan journeys across multiple transportation types.\n\nThe challenge for urban planners, policymakers, and citizens is to create transportation systems that are efficient, equitable, environmentally sustainable, and conducive to human well-being. The evolution of urban transportation is far from complete; in many ways, we are only beginning to understand what truly human-centered mobility looks like in the twenty-first century.',
                summary: '回顾城市交通从马车到自动驾驶的演变历程及未来趋势。',
                tags: ['urban-planning', 'transportation', 'technology', 'society'],
                image: '',
                createdAt: '2025-04-25'
            },

            // ====== 第5篇：C1级别 - 高级 ======
            {
                id: 'pass_c1_001',
                title: 'The Neuroscience of Decision Making Under Uncertainty',
                difficulty: 'C1',
                category: 'science',
                wordCount: 580,
                content: 'Every day, humans make countless decisions ranging from trivial choices about what to eat for breakfast to consequential judgments about careers, relationships, and finances. While many decisions are made with apparent ease, decision-making under uncertainty—when outcomes are unknown or probabilistic—engages some of the most sophisticated neural machinery in the human brain.\n\nNeuroscientific research has identified several key brain regions involved in decision-making. The prefrontal cortex, particularly the orbitofrontal cortex and dorsolateral prefrontal cortex, plays a central role in evaluating options, weighing costs and benefits, and inhibiting impulsive responses. Patients with damage to these areas often display profound deficits in decision-making ability, despite maintaining normal intelligence and memory function—a condition famously documented in the case of Phineas Gage and subsequently studied in patients with ventromedial prefrontal lesions.\n\nThe striatum, part of the basal ganglia, is crucial for reward-based learning. Dopamine neurons projecting from the midbrain to the striatum signal prediction errors—the difference between expected and actual outcomes—which guide the updating of value representations. This system explains why we learn faster from surprising outcomes than from expected ones, and why addiction can hijack normal decision-making processes by artificially inflating the perceived value of harmful choices.\n\nThe amygdala contributes emotional coloring to decisions, particularly those involving risk and potential loss. Neuroimaging studies consistently show amygdala activation when individuals face risky gambles or ambiguous situations. Interestingly, individual differences in amygdala reactivity correlate with risk-taking behavior, suggesting that biological factors contribute significantly to whether someone tends toward caution or boldness in uncertain contexts.\n\nTwo broad frameworks dominate theoretical approaches to decision-making under uncertainty. Expected utility theory, formalized by von Neumann and Morgenstern, assumes that rational agents maximize the weighted sum of outcome values, where weights reflect subjective probabilities. While mathematically elegant, this framework fails to account for systematic biases observed in human behavior, such as loss aversion (the tendency to prefer avoiding losses over acquiring equivalent gains) and the framing effect (where logically identical options elicit different choices based on presentation).\n\nProspect theory, developed by Daniel Kahneman and Amos Tversky, addresses these limitations by incorporating psychological realism into economic modeling. Their research demonstrated that people evaluate gains and losses relative to a reference point rather than in absolute terms, that they overweight small probabilities and underweight moderate ones, and that the value function is concave for gains (risk aversion) and convex for losses (risk seeking). These insights earned Kahneman the Nobel Prize in Economics and transformed our understanding of judgment under uncertainty.\n\nMore recently, neuroeconomics has emerged as an interdisciplinary field combining neuroscience, psychology, and economics to build biologically grounded models of choice. Researchers using fMRI, EEG, and other techniques have begun mapping the neural computations underlying specific components of decision-making: how values are represented, how options are compared, how uncertainty is encoded, and how decisions are ultimately translated into action.\n\nUnderstanding the neuroscience of decision-making has practical implications across diverse domains. In medicine, it informs how physicians communicate risk to patients and how patients make treatment choices. In finance, it sheds light on market bubbles, investor behavior, and the limits of rational market theories. In public policy, it guides the design of "nudge" interventions that help people make better decisions without restricting freedom of choice.\n\nAs research advances, we are increasingly recognizing that effective decision-making under uncertainty requires not only cognitive computation but also emotional regulation, metacognitive awareness, and wisdom accumulated through experience. The brain\'s decision-making apparatus is remarkably powerful, yet it remains vulnerable to biases, heuristics, and contextual influences that can lead even intelligent individuals astray. Understanding both its capabilities and its limitations is essential for navigating an inherently uncertain world.',
                summary: '深入探讨不确定性下决策的神经科学机制及相关理论框架。',
                tags: ['neuroscience', 'psychology', 'decision-making', 'cognitive-science'],
                image: '',
                createdAt: '2025-05-30'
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
        return 'rp_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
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
     * 将文本分割为段落数组
     * @private
     * @param {string} text
     * @returns {Array<string>}
     */
    function _splitIntoParagraphs(text) {
        if (!text) return [];
        return text.split(/\n\s*\n/).filter(function(p) {
            return p.trim().length > 0;
        });
    }

    /**
     * 统计单词数量
     * @private
     * @param {string} text
     * @returns {number}
     */
    function _countWords(text) {
        if (!text) return 0;
        return text.replace(/[^\w\s]/g, '').split(/\s+/).filter(function(w) {
            return w.length > 0;
        }).length;
    }

    /**
     * 获取难度信息对象
     * @private
     * @param {string} level
     * @returns {Object}
     */
    function _getDifficultyInfo(level) {
        var info = {
            'A1': { name: '入门 A1', color: '#4CAF50', bgColor: '#E8F5E9', icon: '★' },
            'A2': { name: '基础 A2', color: '#8BC34A', bgColor: '#F1F8E9', icon: '★★' },
            'B1': { name: '中级 B1', color: '#FF9800', bgColor: '#FFF3E0', icon: '★★★' },
            'B2': { name: '中高级 B2', color: '#FF5722', bgColor: '#FBE9E7', icon: '★★★★' },
            'C1': { name: '高级 C1', color: '#9C27B0', bgColor: '#F3E5F5', icon: '★★★★★' },
            'C2': { name: '精通 C2', color: '#F44336', bgColor: '#FFEBEE', icon: '★★★★★★' }
        };
        return info[level] || { name: '未知', color: '#9E9E9E', bgColor: '#F5F5F5', icon: '' };
    }

    /**
     * 获取分类中文名称
     * @private
     * @param {string} cat
     * @returns {string}
     */
    function _getCategoryName(cat) {
        var names = {
            'story': '故事寓言',
            'daily_life': '日常生活',
            'learning': '学习方法',
            'society': '社会文化',
            'science': '科学知识'
        };
        return names[cat] || cat;
    }

    /**
     * 将长文章按词数分页
     * @private
     * @param {string} content - 完整文章内容
     * @param {number} wordsPerPage - 每页最大词数
     * @returns {Array<string>} 分页后的内容数组
     */
    function _paginateContent(content, wordsPerPage) {
        if (!content) return [''];

        wordsPerPage = wordsPerPage || _config.wordsPerPage;
        var paragraphs = _splitIntoParagraphs(content);
        var pages = [];
        var currentPageContent = '';
        var currentWordCount = 0;

        for (var i = 0; i < paragraphs.length; i++) {
            var paraWordCount = _countWords(paragraphs[i]);

            if (currentWordCount + paraWordCount > wordsPerPage && currentPageContent.length > 0) {
                pages.push(currentPageContent.trim());
                currentPageContent = '';
                currentWordCount = 0;
            }

            if (currentPageContent.length > 0) {
                currentPageContent += '\n\n';
            }
            currentPageContent += paragraphs[i];
            currentWordCount += paraWordCount;
        }

        if (currentPageContent.trim().length > 0) {
            pages.push(currentPageContent.trim());
        }

        return pages.length > 0 ? pages : [''];
    }

    // ==================== DOM 渲染方法 ====================

    /**
     * 渲染主容器结构
     * @private
     */
    function _renderContainer() {
        if (!_container) return;

        _container.innerHTML =
            '<div class="rp-header-bar">' +
                '<div class="rp-header-left">' +
                    '<button id="rp-btn-back-list" class="rp-btn rp-btn-small">&larr; 文章列表</button>' +
                    '<span id="rp-mode-indicator" class="rp-mode-indicator">普通模式</span>' +
                '</div>' +
                '<div class="rp-header-center">' +
                    '<h2 id="rp-passage-title" class="rp-title"></h2>' +
                '</div>' +
                ' <div class="rp-header-right">' +
                    '<div class="rp-mode-switcher">' +
                        '<button id="rp-mode-normal" class="rp-btn rp-btn-mode rp-mode-active" data-mode="normal">普通</button>' +
                        '<button id="rp-mode-focus" class="rp-btn rp-btn-mode" data-mode="focus">专注</button>' +
                        '<button id="rp-mode-night" class="rp-btn rp-btn-mode" data-mode="night">夜间</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +

            '<div class="rp-toolbar">' +
                '<div class="rp-toolbar-group">' +
                    '<button id="rp-btn-tts" class="rp-btn rp-btn-tool" title="朗读文章">🔊 朗读</button>' +
                    '<button id="rp-btn-tts-stop" class="rp-btn rp-btn-tool" title="停止朗读" style="display:none;">⏹ 停止</button>' +
                    '<select id="rp-tts-rate" class="rp-select rp-select-small">' +
                        '<option value="0.5">0.5x 慢速</option>' +
                        '<option value="0.75">0.75x</option>' +
                        '<option value="0.9" selected>0.9x</option>' +
                        '<option value="1.0">1.0x 正常</option>' +
                        '<option value="1.1">1.1x</option>' +
                        '<option value="1.25">1.25x</option>' +
                    '</select>' +
                '</div>' +
                '<div class="rp-toolbar-group">' +
                    '<button id="rp-btn-highlight" class="rp-btn rp-btn-tool" title="高亮标注">🖍 标注</button>' +
                    '<div id="rp-color-picker" class="rp-color-picker" style="display:none;"></div>' +
                    '<button id="rp-btn-clear-highlights" class="rp-btn rp-btn-tool" title="清除标注">✕ 清除</button>' +
                '</div>' +
                '<div class="rp-toolbar-group">' +
                    '<span id="rp-page-info" class="rp-page-info"></span>' +
                    '<button id="rp-btn-prev" class="rp-btn rp-btn-small" title="上一页">◀ 上一页</button>' +
                    '<button id="rp-btn-next" class="rp-btn rp-btn-small" title="下一页">下一页 ▶</button>' +
                '</div>' +
            '</div>' +

            '<div id="rp-content-wrapper" class="rp-content-wrapper">' +
                '<div id="rp-difficulty-banner" class="rp-difficulty-banner"></div>' +
                '<article id="rp-article-body" class="rp-article-body"></article>' +
            '</div>' +

            '<div class="rp-footer-bar">' +
                '<div id="rp-word-lookup" class="rp-word-lookup" style="display:none;">' +
                    '<div class="rp-lookup-header">快速查词</div>' +
                    '<div id="rp-lookup-content" class="rp-lookup-content"></div>' +
                    '<button id="rp-close-lookup" class="rp-btn rp-btn-small">关闭</button>' +
                '</div>' +
                '<div id="rp-selection-panel" class="rp-selection-panel" style="display:none;">' +
                    '<span id="rp-selected-text" class="rp-selected-text"></span>' +
                    '<button id="rp-btn-lookup-sel" class="rp-btn rp-btn-tiny">查词</button>' +
                    '<button id="rp-btn-highlight-sel" class="rp-btn rp-btn-tiny">高亮</button>' +
                    '<button id="rp-cancel-sel" class="rp-btn rp-btn-tiny">取消</button>' +
                '</div>' +
            '</div>';

        // 渲染颜色选择器
        _renderColorPicker();

        // 绑定事件
        _bindAllEvents();
    }

    /**
     * 渲染高亮颜色选择器
     * @private
     */
    function _renderColorPicker() {
        var picker = _getElement('rp-color-picker');
        if (!picker) return;

        var html = '';
        for (var i = 0; i < _config.highlightColors.length; i++) {
            var color = _config.highlightColors[i];
            html += '<span class="rp-color-option" data-color="' + color + '" ' +
                'style="background:' + color + ';"></span>';
        }
        picker.innerHTML = html;
    }

    /**
     * 渲染文章列表视图
     * @private
     */
    function _renderPassageList() {
        if (!_container) return;

        var listHtml =
            '<div class="rp-passage-list">' +
                '<h3 class="rp-list-title">选择一篇文章开始阅读</h3>' +
                '<div class="rp-list-grid">';

        for (var i = 0; i < _passages.length; i++) {
            var p = _passages[i];
            var diffInfo = _getDifficultyInfo(p.difficulty);

            listHtml +=
                '<div class="rp-passage-card" data-id="' + p.id + '">' +
                    '<div class="rp-card-difficulty" style="background:' + diffInfo.bgColor + ';color:' + diffInfo.color + ';">' +
                        diffInfo.name + ' ' + diffInfo.icon +
                    '</div>' +
                    '<h4 class="rp-card-title">' + p.title + '</h4>' +
                    '<p class="rp-card-summary">' + p.summary + '</p>' +
                    '<div class="rp-card-meta">' +
                        '<span>' + p.wordCount + ' 词</span>' +
                        '<span>' + _getCategoryName(p.category) + '</span>' +
                    '</div>' +
                '</div>';
        }

        listHtml += '</div></div>';

        _container.innerHTML = listHtml;

        // 绑定卡片点击事件
        var cards = _container.querySelectorAll('.rp-passage-card');
        for (var j = 0; j < cards.length; j++) {
            cards[j].addEventListener('click', _handlePassageSelect);
        }
    }

    /**
     * 渲染当前页面内容
     * @private
     */
    function _renderCurrentPage() {
        var articleBody = _getElement('rp-article-body');
        var pageInfo = _getElement('rp-page-info');
        var banner = _getElement('rp-difficulty-banner');

        if (!articleBody || !_currentPassage) return;

        // 显示难度横幅
        if (banner) {
            var diffInfo = _getDifficultyInfo(_currentPassage.difficulty);
            banner.innerHTML =
                '<span class="rp-diff-label" style="background:' + diffInfo.bgColor + ';color:' + diffInfo.color + ';">' +
                    diffInfo.name +
                '</span>' +
                '<span class="rp-word-count-label">' + _currentPassage.wordCount + ' 词 | ' +
                    _getCategoryName(_currentPassage.category) + '</span>' +
                '<span class="rp-tags-label">' + (_currentPassage.tags ? _currentPassage.tags.join(' · ') : '') + '</span>';
        }

        // 获取当前页内容
        var pageContent = _pages[_currentPage - 1];
        if (!pageContent) pageContent = '';

        // 分割为段落并渲染
        var paragraphs = _splitIntoParagraphs(pageContent);
        var html = '';

        for (var i = 0; i < paragraphs.length; i++) {
            var globalParaIndex = (_currentPage - 1) * _config.wordsPerPage + i;
            html += '<p class="rp-paragraph" data-para-index="' + globalParaIndex + '">' +
                _applyExistingHighlights(paragraphs[i], globalParaIndex) +
                '</p>';
        }

        articleBody.innerHTML = html;

        // 更新分页信息
        if (pageInfo) {
            pageInfo.textContent = _currentPage + ' / ' + _totalPages;
        }

        // 更新翻页按钮状态
        _updatePaginationButtons();

        // 应用阅读模式样式
        _applyReadingMode();
    }

    /**
     * 将已有的高亮标注应用到文本中
     * @private
     * @param {string} text - 段落原始文本
     * @param {number} paraIndex - 全局段落索引
     * @returns {string} 处理后的HTML字符串
     */
    function _applyExistingHighlights(text, paraIndex) {
        if (!text) return '';

        // 查找该段落的所有高亮记录
        var paraHighlights = [];
        for (var i = 0; i < _highlights.length; i++) {
            if (_highlights[i].paraIndex === paraIndex) {
                paraHighlights.push(_highlights[i]);
            }
        }

        if (paraHighlights.length === 0) {
            return _escapeHtml(text);
        }

        // 按位置排序
        paraHighlights.sort(function(a, b) {
            return a.startPos - b.startPos;
        });

        // 应用高亮标记
        var result = '';
        var lastEnd = 0;

        for (var j = 0; j < paraHighlights.length; j++) {
            var h = paraHighlights[j];

            if (h.startPos > lastEnd) {
                result += _escapeHtml(text.substring(lastEnd, h.startPos));
            }

            result += '<mark class="rp-highlight-mark" style="background:' + h.color + ';" ' +
                'data-highlight-id="' + h.id + '">' +
                _escapeHtml(text.substring(h.startPos, h.endPos)) +
                '</mark>';

            lastEnd = h.endPos;
        }

        if (lastEnd < text.length) {
            result += _escapeHtml(text.substring(lastEnd));
        }

        return result;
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

    /**
     * 更新翻页按钮状态
     * @private
     */
    function _updatePaginationButtons() {
        var prevBtn = _getElement('rp-btn-prev');
        var nextBtn = _getElement('rp-btn-next');

        if (prevBtn) {
            prevBtn.disabled = (_currentPage <= 1);
            prevBtn.style.opacity = (_currentPage <= 1) ? '0.5' : '1';
        }
        if (nextBtn) {
            nextBtn.disabled = (_currentPage >= _totalPages);
            nextBtn.style.opacity = (_currentPage >= _totalPages) ? '0.5' : '1';
        }
    }

    /**
     * 应用当前阅读模式的CSS样式
     * @private
     */
    function _applyReadingMode() {
        var wrapper = _getElement('rp-content-wrapper');
        if (!wrapper) return;

        // 移除所有模式类
        wrapper.classList.remove('rp-mode-normal', 'rp-mode-focus', 'rp-mode-night');
        wrapper.classList.add('rp-mode-' + _readingMode);

        // 更新模式指示器
        var indicator = _getElement('rp-mode-indicator');
        if (indicator) {
            var modeNames = {
                'normal': '普通模式',
                'focus': '专注模式',
                'night': '夜间模式'
            };
            indicator.textContent = modeNames[_readingMode] || '普通模式';
        }

        // 更新模式按钮激活状态
        var modeButtons = _container.querySelectorAll('.rp-btn-mode');
        for (var i = 0; i < modeButtons.length; i++) {
            if (modeButtons[i].getAttribute('data-mode') === _readingMode) {
                modeButtons[i].classList.add('rp-mode-active');
            } else {
                modeButtons[i].classList.remove('rp-mode-active');
            }
        }
    }

    /**
     * 显示选中文本操作面板
     * @private
     */
    function _showSelectionPanel() {
        var selection = window.getSelection();
        var panel = _getElement('rp-selection-panel');
        var selectedTextEl = _getElement('rp-selected-text');

        if (!panel || !selection || selection.isCollapsed || selection.toString().trim().length === 0) {
            if (panel) panel.style.display = 'none';
            return;
        }

        var selectedText = selection.toString().trim();
        if (selectedTextEl) {
            selectedTextEl.textContent = '"' + selectedText.substring(0, 50) +
                (selectedText.length > 50 ? '...' : '') + '"';
        }

        // 保存选区
        _selectionRange = selection.getRangeAt(0).cloneRange();

        panel.style.display = 'block';
    }

    /**
     * 隐藏选中文本操作面板
     * @private
     */
    function _hideSelectionPanel() {
        var panel = _getElement('rp-selection-panel');
        if (panel) panel.style.display = 'none';
        _selectionRange = null;
    }

    /**
     * 显示快速查词面板
     * @private
     * @param {string} word - 要查询的单词
     */
    function _showWordLookup(word) {
        var lookupPanel = _getElement('rp-word-lookup');
        var lookupContent = _getElement('rp-lookup-content');

        if (!lookupPanel || !lookupContent) return;

        lookupContent.innerHTML =
            '<strong>' + word + '</strong><br/>' +
            '<p>请使用词典查询此单词的详细释义。</p>' +
            '<p class="rp-lookup-hint">提示: 可集成在线词典API获取实时释义</p>';

        lookupPanel.style.display = 'block';
    }

    /**
     * 关闭查词面板
     * @private
     */
    function _hideWordLookup() {
        var panel = _getElement('rp-word-lookup');
        if (panel) panel.style.display = 'none';
    }

    // ==================== TTS 语音合成 ====================

    /**
     * 初始化TTS引擎
     * @private
     */
    function _initTTS() {
        if ('speechSynthesis' in window) {
            _ttsState.synth = window.speechSynthesis;
        } else {
            console.warn('ReadingPassage: 当前浏览器不支持Web Speech API (TTS)');
        }
    }

    /**
     * 开始TTS朗读当前页面
     * @public
     */
    function startTTS() {
        if (!_ttsState.synth || !_currentPassage) return;

        // 如果正在朗读则先停止
        stopTTS();

        var pageContent = _pages[_currentPage - 1];
        if (!pageContent) return;

        var rateSelect = _getElement('rp-tts-rate');
        var rate = rateSelect ? parseFloat(rateSelect.value) : _config.ttsRate;

        _ttsState.utterance = new SpeechSynthesisUtterance(pageContent);
        _ttsState.utterance.lang = _config.ttsLang;
        _ttsState.utterance.rate = rate;
        _ttsState.utterance.pitch = 1;
        _ttsState.utterance.volume = 1;

        _ttsState.utterance.onstart = function() {
            _ttsState.isSpeaking = true;
            _updateTTSButtons();
        };

        _ttsState.utterance.onend = function() {
            _ttsState.isSpeaking = false;
            _updateTTSButtons();
        };

        _ttsState.utterance.onerror = function(e) {
            console.warn('ReadingPassage: TTS错误', e);
            _ttsState.isSpeaking = false;
            _updateTTSButtons();
        };

        _ttsState.synth.speak(_ttsState.utterance);
    }

    /**
     * 停止TTS朗读
     * @public
     */
    function stopTTS() {
        if (_ttsState.synth) {
            _ttsState.synth.cancel();
        }
        _ttsState.isSpeaking = false;
        _updateTTSButtons();
    }

    /**
     * 更新TTS按钮显示状态
     * @private
     */
    function _updateTTSButtons() {
        var ttsBtn = _getElement('rp-btn-tts');
        var stopBtn = _getElement('rp-btn-tts-stop');

        if (ttsBtn) ttsBtn.style.display = _ttsState.isSpeaking ? 'none' : 'inline-block';
        if (stopBtn) stopBtn.style.display = _ttsState.isSpeaking ? 'inline-block' : 'none';
    }

    // ==================== 高亮标注功能 ====================

    /**
     * 对选中文本添加高亮标注
     * @private
     * @param {string} color - 高亮颜色
     */
    function _addHighlight(color) {
        var selection = window.getSelection();
        if (!selection || selection.isCollapsed || selection.toString().trim().length === 0) {
            alert('请先选择要标注的文本');
            return;
        }

        var range = selection.getRangeAt(0);
        var selectedText = selection.toString().trim();

        // 找到选区所在的段落
        var container = range.commonAncestorContainer;
        var paragraph = container;
        while (paragraph && paragraph.nodeType !== Node.ELEMENT_NODE) {
            paragraph = paragraph.parentNode;
        }

        var paraIndex = -1;
        if (paragraph && paragraph.classList && paragraph.classList.contains('rp-paragraph')) {
            paraIndex = parseInt(paragraph.getAttribute('data-para-index'), 10);
        } else {
            paraIndex = (_currentPage - 1); // 回退到基于页面的索引
        }

        // 创建高亮记录
        var highlight = {
            id: _generateId(),
            passageId: _currentPassage ? _currentPassage.id : '',
            paraIndex: paraIndex,
            startPos: range.startOffset,
            endPos: range.endOffset,
            text: selectedText,
            color: color || _config.highlightColors[0],
            createdAt: new Date().toISOString()
        };

        _highlights.push(highlight);

        // 清除选择并重新渲染当前页
        selection.removeAllRanges();
        _hideSelectionPanel();
        _renderCurrentPage();

        // 隐藏颜色选择器
        var picker = _getElement('rp-color-picker');
        if (picker) picker.style.display = 'none';
    }

    /**
     * 清除所有高亮标注
     * @public
     */
    function clearHighlights() {
        _highlights = [];
        _renderCurrentPage();
    }

    /**
     * 获取所有高亮标注
     * @public
     * @returns {Array}
     */
    function getHighlights() {
        return _highlights.slice();
    }

    // ==================== 事件绑定 ====================

    /**
     * 绑定所有事件处理器
     * @private
     */
    function _bindAllEvents() {
        // 返回列表按钮
        var backBtn = _getElement('rp-btn-back-list');
        if (backBtn) backBtn.addEventListener('click', _handleBackToList);

        // 阅读模式切换
        var modeButtons = _container.querySelectorAll('.rp-btn-mode');
        for (var i = 0; i < modeButtons.length; i++) {
            modeButtons[i].addEventListener('click', _handleModeSwitch);
        }

        // TTS控制
        var ttsBtn = _getElement('rp-btn-tts');
        var ttsStopBtn = _getElement('rp-btn-tts-stop');
        if (ttsBtn) ttsBtn.addEventListener('click', startTTS);
        if (ttsStopBtn) ttsStopBtn.addEventListener('click', stopTTS);

        // 翻页按钮
        var prevBtn = _getElement('rp-btn-prev');
        var nextBtn = _getElement('rp-btn-next');
        if (prevBtn) prevBtn.addEventListener('click', function() { goToPage(_currentPage - 1); });
        if (nextBtn) nextBtn.addEventListener('click', function() { goToPage(_currentPage + 1); });

        // 高亮功能
        var hlBtn = _getElement('rp-btn-highlight');
        var clearHlBtn = _getElement('rp-btn-clear-highlights');
        if (hlBtn) hlBtn.addEventListener('click', _toggleColorPicker);
        if (clearHlBtn) clearHlBtn.addEventListener('click', clearHighlights);

        // 颜色选择器
        var colorOptions = _container.querySelectorAll('.rp-color-option');
        for (var j = 0; j < colorOptions.length; j++) {
            colorOptions[j].addEventListener('click', function(e) {
                _addHighlight(e.target.getAttribute('data-color'));
            });
        }

        // 选中文本操作
        var lookupSelBtn = _getElement('rp-btn-lookup-sel');
        var highlightSelBtn = _getElement('rp-btn-highlight-sel');
        var cancelSelBtn = _getElement('rp-cancel-sel');
        var closeLookupBtn = _getElement('rp-close-lookup');

        if (lookupSelBtn) lookupSelBtn.addEventListener('click', _handleLookupSelected);
        if (highlightSelBtn) highlightSelBtn.addEventListener('click', function() { _addHighlight(); });
        if (cancelSelBtn) cancelSelBtn.addEventListener('click', _hideSelectionPanel);
        if (closeLookupBtn) closeLookupBtn.addEventListener('click', _hideWordLookup);

        // 文本选择监听
        document.addEventListener('mouseup', function() {
            setTimeout(_showSelectionPanel, 10);
        });

        // 键盘快捷键
        document.addEventListener('keydown', _handleKeyboard);
    }

    /**
     * 处理文章卡片选择
     * @private
     * @param {Event} e
     */
    function _handlePassageSelect(e) {
        var card = e.currentTarget;
        var passageId = card.getAttribute('data-id');
        loadPassage(passageId);
    }

    /**
     * 处理返回列表
     * @private
     */
    function _handleBackToList() {
        stopTTS();
        _currentPassage = null;
        _highlights = [];
        _renderPassageList();
    }

    /**
     * 处理阅读模式切换
     * @private
     * @param {Event} e
     */
    function _handleModeSwitch(e) {
        _readingMode = e.target.getAttribute('data-mode');
        _applyReadingMode();
    }

    /**
     * 切换颜色选择器的显示
     * @private
     */
    function _toggleColorPicker() {
        var picker = _getElement('rp-color-picker');
        if (picker) {
            picker.style.display = (picker.style.display === 'none') ? 'block' : 'none';
        }
    }

    /**
     * 处理查询选中的文本
     * @private
     */
    function _handleLookupSelected() {
        var selection = window.getSelection();
        if (selection && !selection.isCollapsed) {
            var word = selection.toString().trim().split(/\s+/)[0]; // 取第一个词
            _showWordLookup(word);
        }
        _hideSelectionPanel();
    }

    /**
     * 键盘快捷键处理
     * @private
     * @param {KeyboardEvent} e
     */
    function _handleKeyboard(e) {
        if (!_currentPassage) return;

        switch (e.key) {
            case 'ArrowLeft':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    goToPage(_currentPage - 1);
                }
                break;
            case 'ArrowRight':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    goToPage(_currentPage + 1);
                }
                break;
            case 'Escape':
                _hideSelectionPanel();
                _hideWordLookup();
                break;
        }
    }

    // ==================== 公开API方法 ====================

    /**
     * 初始化模块
     * @public
     * @param {Object} [options] - 配置选项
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
            console.error('ReadingPassage: 找不到容器 #' + _config.containerId);
            return false;
        }

        _initSamplePassages();
        _initTTS();
        _readingMode = _config.defaultMode;

        _renderPassageList();

        console.log('ReadingPassage: 模块初始化完成');
        return true;
    }

    /**
     * 加载指定文章进行阅读
     * @public
     * @param {string} passageId - 文章ID
     * @returns {boolean}
     */
    function loadPassage(passageId) {
        var passage = null;
        for (var i = 0; i < _passages.length; i++) {
            if (_passages[i].id === passageId) {
                passage = _passages[i];
                break;
            }
        }

        if (!passage) {
            console.error('ReadingPassage: 未找到文章 - ' + passageId);
            return false;
        }

        _currentPassage = passage;
        _highlights = [];
        _currentPage = 1;

        // 分页处理
        _pages = _paginateContent(passage.content, _config.wordsPerPage);
        _totalPages = _pages.length;

        // 设置标题
        var titleEl = _getElement('rp-passage-title');
        if (titleEl) titleEl.textContent = passage.title;

        // 渲染阅读界面
        _renderContainer();
        _renderCurrentPage();

        return true;
    }

    /**
     * 跳转到指定页码
     * @public
     * @param {number} pageNum - 目标页码
     * @returns {boolean}
     */
    function goToPage(pageNum) {
        if (!_currentPassage) return false;
        if (pageNum < 1 || pageNum > _totalPages) return false;

        stopTTS();
        _currentPage = pageNum;
        _renderCurrentPage();
        return true;
    }

    /**
     * 切换阅读模式
     * @public
     * @param {string} mode - 模式名称 ('normal'|'focus'|'night')
     */
    function setReadingMode(mode) {
        var validModes = ['normal', 'focus', 'night'];
        if (validModes.indexOf(mode) !== -1) {
            _readingMode = mode;
            _applyReadingMode();
        }
    }

    /**
     * 获取当前阅读模式
     * @public
     * @returns {string}
     */
    function getReadingMode() {
        return _readingMode;
    }

    /**
     * 获取当前文章信息
     * @public
     * @returns {Object|null}
     */
    function getCurrentPassage() {
        return _currentPassage;
    }

    /**
     * 获取所有可用文章列表
     * @public
     * @returns {Array}
     */
    function getAllPassages() {
        return _passages.slice();
    }

    /**
     * 获取分页信息
     * @public
     * @returns {Object} {currentPage, totalPages}
     */
    function getPageInfo() {
        return {
            currentPage: _currentPage,
            totalPages: _totalPages
        };
    }

    /**
     * 设置每页词数
     * @public
     * @param {number} count - 每页词数
     */
    function setWordsPerPage(count) {
        if (count && count > 0) {
            _config.wordsPerPage = count;
            if (_currentPassage) {
                _pages = _paginateContent(_currentPassage.content, count);
                _totalPages = _pages.length;
                _currentPage = Math.min(_currentPage, _totalPages);
                _renderCurrentPage();
            }
        }
    }

    /**
     * 销毁模块
     * @public
     */
    function destroy() {
        stopTTS();
        if (_container) {
            _container.innerHTML = '';
        }
        _currentPassage = null;
        _highlights = [];
        console.log('ReadingPassage: 模块已销毁');
    }

    // ==================== 返回公开API ====================

    return {
        init: init,
        loadPassage: loadPassage,
        goToPage: goToPage,
        setReadingMode: setReadingMode,
        getReadingMode: getReadingMode,
        getCurrentPassage: getCurrentPassage,
        getAllPassages: getAllPassages,
        getPageInfo: getPageInfo,
        setWordsPerPage: setWordsPerPage,
        startTTS: startTTS,
        stopTTS: stopTTS,
        clearHighlights: clearHighlights,
        getHighlights: getHighlights,
        destroy: destroy
    };

})();
