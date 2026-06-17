/**
 * 富文本编辑器模块 (Writing Editor Module)
 *
 * 功能概述：
 * - 内容可编辑区域（contenteditable）
 * - 格式工具栏（加粗、斜体、下划线、列表、对齐）
 * - 字数统计（实时显示）
 * - 段落缩进控制
 * - 拼写检查提示（标记可能的拼写错误）
 * - 快捷键支持（Ctrl+B/I/U）
 * - 全屏编辑模式
 * - 编辑器主题适配（跟随明暗主题）
 * - 粘贴纯文本模式
 * - 导出为文本/HTML
 *
 * 依赖：无外部依赖，纯原生 JavaScript 实现
 * 兼容性：ES5，支持 IE10+ 及现代浏览器
 *
 * @module WritingEditor
 * @author English Learning Platform
 * @version 1.0.0
 */
var WritingEditor = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 编辑器实例引用 */
    var _editorElement = null;

    /** 工具栏元素引用 */
    var _toolbarElement = null;

    /** 编辑器容器元素 */
    var _containerElement = null;

    /** 是否处于全屏模式 */
    var _isFullscreen = false;

    /** 当前主题模式: 'light' | 'dark' */
    var _currentTheme = 'light';

    /** 粘贴纯文本模式开关 */
    var _plainTextPaste = false;

    /** 拼写检查开关 */
    var _spellCheckEnabled = true;

    /** 字数统计变更回调 */
    var _wordCountCallback = null;

    /** 内容变更回调 */
    var _contentChangeCallback = null;

    /** 常用英文单词库（用于拼写检查） */
    var _commonWords = {};

    /** 自动保存内容防抖定时器 */
    var _debounceTimer = null;

    /** 防抖延迟（毫秒） */
    var _debounceDelay = 300;

    /** 配置项 */
    var _config = {
        placeholder: '在此开始写作...',
        minHeight: 300,
        maxHeight: 800,
        spellCheckMinLength: 3,
        defaultFontFamily: 'Georgia, "Times New Roman", serif',
        defaultFontSize: '16px',
        toolbarPosition: 'top'   // top | bottom
    };

    /* ======================== 常用单词库初始化 ======================== */

    /**
     * 初始化常用英文单词库（用于基础拼写检查）
     * 包含约500个常用词汇
     * @private
     */
    function _initWordDictionary() {
        var words = [
            // 常用动词
            'the','be','to','of','and','a','in','that','have','I','it','for','not','on','with',
            'he','as','you','do','at','this','but','his','by','from','they','we','say','her','she',
            'or','an','will','my','one','all','would','there','their','what','so','up','out','if',
            'about','who','get','which','go','me','when','make','can','like','time','no','just',
            'him','know','take','people','into','year','your','good','some','could','them','see',
            'other','than','then','now','look','only','come','its','over','think','also','back',
            'after','use','two','how','our','work','first','well','way','even','new','want',
            'because','any','these','give','day','most','us','is','are','was','were','been',
            'being','has','had','having','does','did','doing','should','would','could','might',
            'must','shall','may','need','dare','ought','used',

            // 常用名词
            'student','school','teacher','education','learning','study','knowledge','book',
            'university','college','classroom','homework','exam','test','grade','subject',
            'computer','internet','technology','phone','mobile','email','website','software',
            'information','data','network','digital','online','social','media','application',
            'people','person','family','friend','parent','child','man','woman','life','world',
            'country','city','government','society','community','culture','economy','business',
            'company','money','market','price','product','service','customer','job','work',
            'health','problem','issue','question','answer','result','reason','example','fact',
            'experience','opinion','idea','point','view','argument','discussion','conclusion',
            'environment','nature','animal','plant','water','air','energy','pollution','climate',
            'development','change','improvement','growth','progress','success','future','history',
            'language','english','chinese','word','sentence','paragraph','essay','article','paper',
            'writing','reading','speaking','listening','vocabulary','grammar','pronunciation',

            // 常用形容词
            'important','good','bad','new','old','big','small','large','great','high','low',
            'different','same','first','second','last','long','short','right','wrong','true',
            'false','possible','impossible','necessary','available','able','unable','sure',
            'clear','simple','complex','difficult','easy','hard','strong','weak','fast','slow',
            'public','private','personal','social','political','economic','environmental',
            'international','national','local','global','modern','traditional','popular','common',
            'main','major','minor','primary','secondary','positive','negative','effective',
            'successful','significant','essential','obvious','apparent','certain','likely',
            'useful','helpful','harmful','dangerous','safe','healthy','serious','careful',
            'interesting','exciting','boring','amazing','wonderful','excellent','perfect',
            'beautiful','ugly','nice','poor','rich','young','old','happy','sad','angry',

            // 常用副词
            'very','really','also','just','only','even','still','already','always','never',
            'often','usually','sometimes','rarely','probably','perhaps','maybe','certainly',
            'actually','especially','particularly','generally','normally','typically','finally',
            'however','therefore','moreover','furthermore','nevertheless','meanwhile','otherwise',
            'instead','thus','hence','accordingly','consequently','accordingly','similarly',
            'clearly','obviously','naturally','certainly','definitely','absolutely','completely',
            'totally','entirely','fully','highly','deeply','widely','increasingly','decreasingly',

            // 常用连接词/过渡词
            'however','although','though','because','since','while','whereas','whether','if',
            'unless','until','before','after','when','whenever','wherever','once','provided',
            'furthermore','moreover','additionally','besides','likewise','similarly','equally',
            'therefore','thus','hence','consequently','accordingly','as a result','for this reason',
            'on the other hand','in contrast','conversely','despite','in spite of','regardless',
            'first','second','third','finally','next','then','afterwards','subsequently',
            'in conclusion','to sum up','in summary','overall','above all','in general',
            'for example','for instance','such as','namely','specifically','including',
            'in fact','indeed','actually','of course','admittedly','undeniably',

            // 写作常用高级词汇
            'advantage','disadvantage','benefit','drawback','impact','effect','influence',
            'factor','aspect','element','component','feature','characteristic','attribute',
            'phenomenon','tendency','trend','pattern','situation','circumstance','condition',
            'approach','method','strategy','technique','solution','measure','action','step',
            'perspective','standpoint','attitude','belief','value','principle','standard',
            'responsibility','role','function','purpose','goal','objective','aim','target',
            'achievement','accomplishment','contribution','effort','attempt','challenge',
            'opportunity','possibility','potential','requirement','demand','need','necessity',
            'increase','decrease','rise','fall','grow','decline','improve','reduce','enhance',
            'promote','encourage','support','maintain','preserve','protect','establish',
            'create','develop','produce','provide','offer','supply','deliver','introduce'
        ];

        for (var i = 0; i < words.length; i++) {
            _commonWords[words[i].toLowerCase()] = true;
        }
    }

    /* ======================== 工具函数 ======================== */

    /**
     * 防抖函数
     * @private
     * @param {Function} func - 要执行的函数
     * @param {number} delay - 延迟时间
     */
    function _debounce(func, delay) {
        return function() {
            var context = this;
            var args = arguments;
            if (_debounceTimer) {
                clearTimeout(_debounceTimer);
            }
            _debounceTimer = setTimeout(function() {
                func.apply(context, args);
            }, delay);
        };
    }

    /**
     * 获取选中的纯文本内容
     * @returns {string} 选中的文本
     * @private
     */
    function _getSelectedText() {
        if (window.getSelection) {
            return window.getSelection().toString();
        } else if (document.selection) {
            return document.selection.createRange().text;
        }
        return '';
    }

    /**
     * 获取编辑器的纯文本内容
     * @returns {string} 纯文本内容
     * @private
     */
    function _getPlainText() {
        if (!_editorElement) return '';
        return _editorElement.innerText || _editorElement.textContent || '';
    }

    /**
     * 获取编辑器的HTML内容
     * @returns {string} HTML内容
     * @private
     */
    function _getHtmlContent() {
        if (!_editorElement) return '';
        return _editorElement.innerHTML;
    }

    /**
     * 统计字数
     * @param {string} text - 文本
     * @returns {Object} 统计结果
     * @private
     */
    function _countWords(text) {
        if (!text || text.trim() === '') {
            return { words: 0, characters: 0, paragraphs: 0, sentences: 0 };
        }
        var englishWords = text.match(/[a-zA-Z]+/g) || [];
        var chineseChars = text.match(/[\u4e00-\u9fa5]/g) || [];
        var chars = text.replace(/\s/g, '').length;
        var paragraphs = text.split(/\n\s*\n/).filter(function(p) {
            return p.trim().length > 0;
        }).length || 1;
        var sentences = text.match(/[.!?]+[\s]*/g) || [];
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
     * HTML转义
     * @private
     */
    function _escapeHtml(str) {
        if (!str) return '';
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    /* ======================== 格式化命令执行 ======================== */

    /**
     * 执行文档格式化命令
     * @private
     * @param {string} command - 命令名称
     * @param {string} [value] - 命令参数
     */
    function _execCommand(command, value) {
        _editorElement.focus();
        // 对于 IE 兼容
        if (document.execCommand) {
            document.execCommand(command, false, value || null);
        }
        _updateToolbarState();
        _handleContentChange();
    }

    /**
     * 加粗
     */
    function bold() {
        _execCommand('bold');
    }

    /**
     * 斜体
     */
    function italic() {
        _execCommand('italic');
    }

    /**
     * 下划线
     */
    function underline() {
        _execCommand('underline');
    }

    /**
     * 删除线
     */
    function strikeThrough() {
        _execCommand('strikeThrough');
    }

    /**
     * 插入无序列表
     */
    function insertUnorderedList() {
        _execCommand('insertUnorderedList');
    }

    /**
     * 插入有序列表
     */
    function insertOrderedList() {
        _execCommand('insertOrderedList');
    }

    /**
     * 文本左对齐
     */
    function alignLeft() {
        _execCommand('justifyLeft');
    }

    /**
     * 文本居中
     */
    function alignCenter() {
        _execCommand('justifyCenter');
    }

    /**
     * 文本右对齐
     */
    function alignRight() {
        _execCommand('justifyRight');
    }

    /**
     * 文本两端对齐
     */
    function alignJustify() {
        _execCommand('justifyFull');
    }

    /**
     * 增加缩进
     */
    function indent() {
        _execCommand('indent');
    }

    /**
     * 减少缩进
     */
    function outdent() {
        _execCommand('outdent');
    }

    /**
     * 设置标题格式
     * @param {string} level - 标题级别: h1-h6, p
     */
    function formatBlock(level) {
        _execCommand('formatBlock', level);
    }

    /**
     * 设置字体大小
     * @param {string} size - 字体大小
     */
    function setFontSize(size) {
        _execCommand('fontSize', size);
    }

    /**
     * 设置文本颜色
     * @param {string} color - 颜色值
     */
    function setTextColor(color) {
        _execCommand('foreColor', color);
    }

    /**
     * 设置背景颜色
     * @param {string} color - 颜色值
     */
    function setBackgroundColor(color) {
        _execCommand('hiliteColor', color);
    }

    /**
     * 插入水平线
     */
    function insertHorizontalRule() {
        _execCommand('insertHorizontalRule');
    }

    /**
     * 插入链接
     * @param {string} url - 链接地址
     * @param {string} [text] - 显示文本
     */
    function insertLink(url, text) {
        url = url || prompt('请输入链接地址:', 'https://');
        if (url) {
            _execCommand('createLink', url);
        }
    }

    /**
     * 移除链接
     */
    function removeLink() {
        _execCommand('unlink');
    }

    /**
     * 撤销操作
     */
    function undo() {
        _execCommand('undo');
    }

    /**
     * 重做操作
     */
    function redo() {
        _execCommand('redo');
    }

    /* ======================== 工具栏状态管理 ======================== */

    /**
     * 更新工具栏按钮的激活状态
     * @private
     */
    function _updateToolbarState() {
        if (!_toolbarElement) return;

        var commands = [
            { name: 'bold', cmd: 'bold' },
            { name: 'italic', cmd: 'italic' },
            { name: 'underline', cmd: 'underline' },
            { name: 'strikeThrough', cmd: 'strikeThrough' },
            { name: 'insertUnorderedList', cmd: 'insertUnorderedList' },
            { name: 'insertOrderedList', cmd: 'insertOrderedList' },
            { name: 'justifyLeft', cmd: 'justifyLeft' },
            { name: 'justifyCenter', cmd: 'justifyCenter' },
            { name: 'justifyRight', cmd: 'justifyRight' },
            { name: 'justifyFull', cmd: 'justifyFull' }
        ];

        for (var i = 0; i < commands.length; i++) {
            var btn = _toolbarElement.querySelector('[data-command="' + commands[i].cmd + '"]');
            if (btn) {
                try {
                    var state = document.queryCommandState(commands[i].cmd);
                    if (state) {
                        btn.classList.add('active');
                    } else {
                        btn.classList.remove('active');
                    }
                } catch (e) {
                    // 某些命令可能不支持查询状态
                }
            }
        }
    }

    /* ======================== 拼写检查 ======================== */

    /**
     * 执行拼写检查并标记错误
     * @private
     */
    function _performSpellCheck() {
        if (!_spellCheckEnabled || !_editorElement) return;

        // 移除旧的拼写标记
        var oldMarks = _editorElement.querySelectorAll('.we-spell-error');
        for (var m = 0; m < oldMarks.length; m++) {
            var parent = oldMarks[m].parentNode;
            parent.replaceChild(
                document.createTextNode(oldMarks[m].textContent),
                oldMarks[m]
            );
            parent.normalize();
        }

        var text = _getPlainText();
        if (!text) return;

        // 使用 TextIterator 方式查找未知单词
        var words = text.match(/[a-zA-Z]{3,}/g) || [];
        var unknownWords = [];

        for (var i = 0; i < words.length; i++) {
            var word = words[i].toLowerCase();
            if (!_commonWords[word]) {
                unknownWords.push(words[i]);
            }
        }

        // 标记未知单词（简单实现：标记前5个）
        var marked = 0;
        var content = _editorElement.innerHTML;
        for (var w = 0; w < unknownWords.length && marked < 5; w++) {
            var uw = unknownWords[w];
            // 使用正则替换（注意避免重复标记）
            var regex = new RegExp('\\b(' + _escapeRegExp(uw) + ')\\b', 'gi');
            if (regex.test(content)) {
                content = content.replace(regex, '<span class="we-spell-error" title="可能的拼写错误: $1">$1</span>');
                marked++;
            }
        }

        // 只在确实有修改时才更新innerHTML，避免光标丢失
        if (marked > 0) {
            // 保存光标位置
            var sel = window.getSelection();
            var range = null;
            if (sel.rangeCount > 0) {
                range = sel.getRangeAt(0).cloneRange();
            }

            _editorElement.innerHTML = content;

            // 尝试恢复光标位置
            if (range) {
                try {
                    sel.removeAllRanges();
                    sel.addRange(range);
                } catch (e) {
                    // 光标恢复失败时忽略
                }
            }
        }
    }

    /**
     * 正则表达式特殊字符转义
     * @private
     */
    function _escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    /**
     * 切换拼写检查功能
     * @param {boolean} [enabled] - 是否启用（不传则切换）
     * @returns {boolean} 当前启用状态
     */
    function toggleSpellCheck(enabled) {
        if (typeof enabled === 'boolean') {
            _spellCheckEnabled = enabled;
        } else {
            _spellCheckEnabled = !_spellCheckEnabled;
        }

        if (_spellCheckEnabled) {
            _performSpellCheck();
        } else {
            // 移除所有拼写标记
            if (_editorElement) {
                var marks = _editorElement.querySelectorAll('.we-spell-error');
                for (var i = 0; i < marks.length; i++) {
                    var parent = marks[i].parentNode;
                    parent.replaceChild(
                        document.createTextNode(marks[i].textContent),
                        marks[i]
                    );
                    parent.normalize();
                }
            }
        }

        return _spellCheckEnabled;
    }

    /* ======================== 快捷键处理 ======================== */

    /**
     * 处理键盘快捷键事件
     * @private
     * @param {KeyboardEvent} e - 键盘事件对象
     */
    function _handleKeyDown(e) {
        var ctrlKey = e.ctrlKey || e.metaKey;

        if (ctrlKey) {
            switch (e.keyCode) {
                case 66:  // Ctrl+B - 加粗
                    e.preventDefault();
                    bold();
                    break;
                case 73:  // Ctrl+I - 斜体
                    e.preventDefault();
                    italic();
                    break;
                case 85:  // Ctrl+U - 下划线
                    e.preventDefault();
                    underline();
                    break;
                case 83:  // Ctrl+S - 保存（阻止默认行为，由外部处理）
                    e.preventDefault();
                    _emitEvent('saveRequested', getContent());
                    break;
                case 90:  // Ctrl+Z - 撤销
                    if (!e.shiftKey) {
                        e.preventDefault();
                        undo();
                    }
                    break;
                case 89:  // Ctrl+Y - 重做
                    e.preventDefault();
                    redo();
                    break;
            }
        }

        // Tab 键处理：插入缩进而非离开编辑器
        if (e.keyCode === 9) {
            e.preventDefault();
            _execCommand('insertText', '    ');
        }
    }

    /* ======================== 粘贴处理 ======================== */

    /**
     * 处理粘贴事件
     * @private
     * @param {ClipboardEvent} e - 剪贴板事件
     */
    function _handlePaste(e) {
        if (_plainTextPaste) {
            // 纯文本粘贴模式
            e.preventDefault();
            var text = '';
            if (e.clipboardData && e.clipboardData.getData) {
                text = e.clipboardData.getData('text/plain');
            } else if (window.clipboardData) {
                text = window.clipboardData.getData('Text');
            }
            _execCommand('insertText', text);
        }
        // 非纯文本模式下允许默认行为（保留格式粘贴）
    }

    /* ======================== 内容变更处理 ======================== */

    /**
     * 处理内容变更（带防抖）
     * @private
     */
    function _handleContentChange() {
        var debouncedFn = _debounce(function() {
            var plainText = _getPlainText();
            var htmlContent = _getHtmlContent();
            var stats = _countWords(plainText);

            // 触发字数统计回调
            if (typeof _wordCountCallback === 'function') {
                _wordCountCallback(stats);
            }

            // 触发内容变更回调
            if (typeof _contentChangeCallback === 'function') {
                _contentChangeCallback({
                    plainText: plainText,
                    htmlContent: htmlContent,
                    stats: stats
                });
            }

            // 拼写检查（带防抖避免频繁执行）
            if (_spellCheckEnabled) {
                _debouncedSpellCheck();
            }

            _emitEvent('contentChanged', { plainText: plainText, htmlContent: htmlContent, stats: stats });
        }, _debounceDelay);

        debouncedFn();
    }

    /** 防抖后的拼写检查函数 */
    var _debouncedSpellCheck = _debounce(function() {
        _performSpellCheck();
    }, 1000);

    /* ======================== 全屏模式 ======================== */

    /**
     * 切换全屏编辑模式
     * @param {boolean} [fullscreen] - 是否进入全屏（不传则切换）
     * @returns {boolean} 当前是否为全屏模式
     */
    function toggleFullscreen(fullscreen) {
        if (typeof fullscreen === 'boolean') {
            _isFullscreen = fullscreen;
        } else {
            _isFullscreen = !_isFullscreen;
        }

        if (!_containerElement) return _isFullscreen;

        if (_isFullscreen) {
            _containerElement.classList.add('we-fullscreen');
            document.body.classList.add('we-editor-open');
            // 记录原始滚动位置
            _containerElement.setAttribute('data-scroll-y', window.scrollY);
            window.scrollTo(0, 0);
        } else {
            _containerElement.classList.remove('we-fullscreen');
            document.body.classList.remove('we-editor-open');
            // 恢复滚动位置
            var scrollY = parseInt(_containerElement.getAttribute('data-scroll-y'), 10) || 0;
            window.scrollTo(0, scrollY);
        }

        _emitEvent('fullscreenToggled', { isFullscreen: _isFullscreen });
        return _isFullscreen;
    }

    /**
     * 检查是否处于全屏模式
     * @returns {boolean}
     */
    function isFullscreen() {
        return _isFullscreen;
    }

    /* ======================== 主题适配 ======================== */

    /**
     * 设置编辑器主题
     * @param {string} theme - 主题名称: 'light' | 'dark'
     */
    function setTheme(theme) {
        _currentTheme = theme;
        if (!_containerElement) return;

        if (theme === 'dark') {
            _containerElement.classList.remove('we-theme-light');
            _containerElement.classList.add('we-theme-dark');
        } else {
            _containerElement.classList.remove('we-theme-dark');
            _containerElement.classList.add('we-theme-light');
        }

        _emitEvent('themeChanged', { theme: theme });
    }

    /**
     * 获取当前主题
     * @returns {string}
     */
    function getTheme() {
        return _currentTheme;
    }

    /**
     * 自动检测系统主题偏好
     */
    function detectSystemTheme() {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            setTheme('dark');
        } else {
            setTheme('light');
        }
    }

    /* ======================== 导出功能 ======================== */

    /**
     * 导出为纯文本
     * @returns {string} 纯文本内容
     */
    function exportAsText() {
        return _getPlainText();
    }

    /**
     * 导出为 HTML
     * @returns {string} HTML内容
     */
    function exportAsHtml() {
        var html = '<!DOCTYPE html>\n<html><head><meta charset="UTF-8">';
        html += '<title>Exported Writing</title>';
        html += '<style>body{font-family:' + _config.defaultFontFamily + ';';
        html += 'font-size:' + _config.defaultFontSize + ';line-height:1.8;';
        html += 'max-width:800px;margin:40px auto;padding:20px;}';
        html += '</style></head><body>';
        html += _getHtmlContent();
        html += '\n</body></html>';
        return html;
    }

    /**
     * 下载导出文件
     * @param {string} format - 导出格式: 'txt' | 'html'
     */
    function downloadFile(format) {
        var content, filename, mimeType;
        if (format === 'html') {
            content = exportAsHtml();
            filename = 'writing_export_' + Date.now() + '.html';
            mimeType = 'text/html';
        } else {
            content = exportAsText();
            filename = 'writing_export_' + Date.now() + '.txt';
            mimeType = 'text/plain';
        }

        var blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        _emitEvent('fileDownloaded', { format: format, filename: filename });
    }

    /* ======================== 内容获取与设置 ======================== */

    /**
     * 获取编辑器内容
     * @param {string} [format='text'] - 返回格式: 'text' | 'html'
     * @returns {string} 内容字符串
     */
    function getContent(format) {
        format = format || 'text';
        if (format === 'html') {
            return _getHtmlContent();
        }
        return _getPlainText();
    }

    /**
     * 设置编辑器内容
     * @param {string} content - 内容
     * @param {string} [format='text'] - 内容格式: 'text' | 'html'
     */
    function setContent(content, format) {
        if (!_editorElement) return;
        format = format || 'text';
        if (format === 'html') {
            _editorElement.innerHTML = content;
        } else {
            _editorElement.textContent = content;
        }
        _handleContentChange();
    }

    /**
     * 清空编辑器内容
     */
    function clearContent() {
        if (!_editorElement) return;
        _editorElement.innerHTML = '';
        _handleContentChange();
    }

    /**
     * 检查编辑器是否有内容
     * @returns {boolean}
     */
    function hasContent() {
        if (!_editorElement) return false;
        var text = _getPlainText();
        return text.trim().length > 0;
    }

    /**
     * 获取焦点到编辑器
     */
    function focus() {
        if (_editorElement) {
            _editorElement.focus();
        }
    }

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染完整的编辑器组件到指定容器
     * @param {HTMLElement|string} container - 容器元素或CSS选择器
     * @param {Object} [options] - 配置选项
     * @returns {Object} 编辑器实例信息
     */
    function render(container, options) {
        options = options || {};
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container) {
            console.error('WritingEditor: 无法找到容器元素');
            return null;
        }

        // 合并配置
        for (var key in _config) {
            if (_config.hasOwnProperty(key) && options[key] !== undefined) {
                _config[key] = options[key];
            }
        }

        _containerElement = container;

        // 构建编辑器HTML结构
        var html = '';

        // 工具栏
        html += '<div class="we-toolbar" role="toolbar" aria-label="格式工具栏">';

        // 第一行：基本格式
        html += '<div class="we-toolbar-group we-group-format">';
        html += '<button type="button" class="we-btn" data-command="undo" title="撤销 (Ctrl+Z)"><span class="we-icon we-icon-undo"></span></button>';
        html += '<button type="button" class="we-btn" data-command="redo" title="重做 (Ctrl+Y)"><span class="we-icon we-icon-redo"></span></button>';
        html += '<span class="we-separator"></span>';
        html += '<button type="button" class="we-btn" data-command="bold" title="加粗 (Ctrl+B)"><strong>B</strong></button>';
        html += '<button type="button" class="we-btn" data-command="italic" title="斜体 (Ctrl+I)"><em>I</em></button>';
        html += '<button type="button" class="we-btn" data-command="underline" title="下划线 (Ctrl+U)"><u>U</u></button>';
        html += '<button type="button" class="we-btn" data-command="strikeThrough" title="删除线"><s>S</s></button>';
        html += '<span class="we-separator"></span>';

        // 标题选择
        html += '<select class="we-select" data-command="formatBlock" title="标题格式">';
        html += '<option value="p">正文</option>';
        html += '<option value="h1">标题 1</option>';
        html += '<option value="h2">标题 2</option>';
        html += '<option value="h3">标题 3</option>';
        html += '</select>';

        // 字体大小
        html += '<select class="we-select" data-command="fontSize" title="字体大小">';
        html += '<option value="1">很小</option>';
        html += '<option value="2">小</option>';
        html += '<option value="3" selected>正常</option>';
        html += '<option value="4">大</option>';
        html += '<option value="5">很大</option>';
        html += '<option value="6">特大</option>';
        html += '</select>';
        html += '</div>';  // end group-format

        // 第二行：列表和对齐
        html += '<div class="we-toolbar-group we-group-list">';
        html += '<button type="button" class="we-btn" data-command="insertUnorderedList" title="无序列表"><span class="we-icon we-icon-ul"></span></button>';
        html += '<button type="button" class="we-btn" data-command="insertOrderedList" title="有序列表"><span class="we-icon we-icon-ol"></span></button>';
        html += '<span class="we-separator"></span>';
        html += '<button type="button" class="we-btn" data-command="justifyLeft" title="左对齐"><span class="we-icon we-icon-align-left"></span></button>';
        html += '<button type="button" class="we-btn" data-command="justifyCenter" title="居中"><span class="we-icon we-icon-align-center"></span></button>';
        html += '<button type="button" class="we-btn" data-command="justifyRight" title="右对齐"><span class="we-icon we-icon-align-right"></span></button>';
        html += '<button type="button" class="we-btn" data-command="justifyFull" title="两端对齐"><span class="we-icon we-icon-align-justify"></span></button>';
        html += '<span class="we-separator"></span>';
        html += '<button type="button" class="we-btn" data-command="outdent" title="减少缩进"><span class="we-icon we-icon-outdent"></span></button>';
        html += '<button type="button" class="we-btn" data-command="indent" title="增加缩进"><span class="we-icon we-icon-indent"></span></button>';
        html += '</div>';  // end group-list

        // 第三行：辅助功能
        html += '<div class="we-toolbar-group we-group-tools">';
        html += '<button type="button" class="we-btn" id="we-link-btn" title="插入链接"><span class="we-icon we-icon-link"></span></button>';
        html += '<button type="button" class="we-btn" id="we-unlink-btn" title="移除链接"><span class="we-icon we-icon-unlink"></span></button>';
        html += '<button type="button" class="we-btn" id="we-hr-btn" title="插入分隔线"><span class="we-icon we-icon-hr"></span></button>';
        html += '<span class="we-separator"></span>';

        // 颜色选择
        html += '<input type="color" class="we-color-input" id="we-text-color" value="#000000" title="文字颜色">';
        html += '<input type="color" class="we-color-input" id="we-bg-color" value="#ffff00" title="背景高亮">';
        html += '<span class="we-separator"></span>';

        // 功能按钮
        html += '<button type="button" class="we-btn" id="we-spellcheck-btn" title="拼写检查"><span class="we-icon we-icon-spellcheck"></span></button>';
        html += '<button type="button" class="we-btn" id="we-paste-text-btn" title="粘贴纯文本模式"><span class="we-icon we-icon-paste-text"></span></button>';
        html += '<button type="button" class="we-btn" id="we-fullscreen-btn" title="全屏编辑"><span class="we-icon we-icon-fullscreen"></span></button>';
        html += '</div>';  // end group-tools

        // 导出按钮组
        html += '<div class="we-toolbar-group we-group-export">';
        html += '<button type="button" class="we-btn we-export-btn" id="we-export-txt" title="导出为文本">TXT</button>';
        html += '<button type="button" class="we-btn we-export-btn" id="we-export-html" title="导出为HTML">HTML</button>';
        html += '</div>';  // end group-export

        html += '</div>';  // end toolbar

        // 编辑区域
        html += '<div class="we-editor-wrapper">';
        html += '<div class="we-editor" contenteditable="true" ';
        html += 'role="textbox" aria-multiline="true" aria-label="写作编辑区" ';
        html += 'data-placeholder="' + _config.placeholder + '" ';
        html += 'style="min-height:' + _config.minHeight + 'px;';
        if (_config.maxHeight) {
            html += 'max-height:' + _config.maxHeight + 'px;overflow-y:auto;';
        }
        html += 'font-family:' + _config.defaultFontFamily + ';';
        html += 'font-size:' + _config.defaultFontSize + ';">';
        html += '</div>';
        html += '</div>';  // end editor-wrapper

        // 底部状态栏
        html += '<div class="we-statusbar">';
        html += '<div class="we-word-count" id="we-status-count">0 词 / 0 字符</div>';
        html += '<div class="we-status-info">';
        html += '<span class="we-spell-status" id="we-spell-status"></span>';
        html += '<span class="we-mode-info" id="we-mode-info"></span>';
        html += '</div>';
        html += '</div>';  // end statusbar

        container.innerHTML = html;
        container.classList.add('we-container', 'we-theme-' + _currentTheme);

        // 缓存关键DOM引用
        _editorElement = container.querySelector('.we-editor');
        _toolbarElement = container.querySelector('.we-toolbar');

        // 绑定事件
        _bindEditorEvents();
        _bindToolbarEvents();

        // 应用初始设置
        if (_spellCheckEnabled) {
            var spellBtn = document.getElementById('we-spellcheck-btn');
            if (spellBtn) spellBtn.classList.add('active');
        }

        _emitEvent('editorReady', { container: container });

        return {
            container: container,
            editor: _editorElement,
            toolbar: _toolbarElement
        };
    }

    /**
     * 绑定编辑区事件
     * @private
     */
    function _bindEditorEvents() {
        if (!_editorElement) return;

        // 输入事件（实时响应）
        _editorElement.addEventListener('input', function() {
            _handleContentChange();
        }, false);

        // 键盘快捷键
        _editorElement.addEventListener('keydown', _handleKeyDown, false);

        // 粘贴事件
        _editorElement.addEventListener('paste', _handlePaste, false);

        // 选择变化时更新工具栏状态
        _editorElement.addEventListener('mouseup', function() {
            _updateToolbarState();
        }, false);
        _editorElement.addEventListener('keyup', function(e) {
            // 排除纯输入按键以外的按键
            if (e.keyCode !== 16 && e.keyCode !== 17 && e.keyCode !== 18 &&
                e.keyCode !== 91 && e.keyCode !== 93) {
                _updateToolbarState();
            }
        }, false);

        // 占位符效果
        _editorElement.addEventListener('focus', function() {
            if (this.textContent.trim() === '') {
                this.classList.remove('we-empty');
            }
        }, false);
        _editorElement.addEventListener('blur', function() {
            if (this.textContent.trim() === '') {
                this.classList.add('we-empty');
            }
        }, false);

        // 初始状态
        if (_editorElement.textContent.trim() === '') {
            _editorElement.classList.add('we-empty');
        }
    }

    /**
     * 绑定工具栏事件
     * @private
     */
    function _bindToolbarEvents() {
        if (!_toolbarElement) return;

        // 所有带 data-command 的按钮
        var commandBtns = _toolbarElement.querySelectorAll('[data-command]');
        for (var i = 0; i < commandBtns.length; i++) {
            (function(btn) {
                btn.addEventListener('click', function(e) {
                    e.preventDefault();
                    var cmd = this.getAttribute('data-command');
                    var value = this.value;  // 用于 select 元素

                    // 特殊处理 formatBlock 和 fontSize
                    if (this.tagName.toLowerCase() === 'select') {
                        if (cmd === 'formatBlock') {
                            formatBlock(value);
                        } else if (cmd === 'fontSize') {
                            setFontSize(value);
                        }
                    } else {
                        // 直接映射到对应的方法调用
                        switch (cmd) {
                            case 'bold': bold(); break;
                            case 'italic': italic(); break;
                            case 'underline': underline(); break;
                            case 'strikeThrough': strikeThrough(); break;
                            case 'insertUnorderedList': insertUnorderedList(); break;
                            case 'insertOrderedList': insertOrderedList(); break;
                            case 'justifyLeft': alignLeft(); break;
                            case 'justifyCenter': alignCenter(); break;
                            case 'justifyRight': alignRight(); break;
                            case 'justifyFull': alignJustify(); break;
                            case 'outdent': outdent(); break;
                            case 'indent': indent(); break;
                            case 'undo': undo(); break;
                            case 'redo': redo(); break;
                        }
                    }
                });
            })(commandBtns[i]);
        }

        // 链接按钮
        var linkBtn = document.getElementById('we-link-btn');
        if (linkBtn) {
            linkBtn.addEventListener('click', function() {
                insertLink();
            });
        }

        var unlinkBtn = document.getElementById('we-unlink-btn');
        if (unlinkBtn) {
            unlinkBtn.addEventListener('click', function() {
                removeLink();
            });
        }

        // 分隔线按钮
        var hrBtn = document.getElementById('we-hr-btn');
        if (hrBtn) {
            hrBtn.addEventListener('click', function() {
                insertHorizontalRule();
            });
        }

        // 文字颜色
        var textColorInput = document.getElementById('we-text-color');
        if (textColorInput) {
            textColorInput.addEventListener('change', function() {
                setTextColor(this.value);
            });
        }

        // 背景颜色
        var bgColorInput = document.getElementById('we-bg-color');
        if (bgColorInput) {
            bgColorInput.addEventListener('change', function() {
                setBackgroundColor(this.value);
            });
        }

        // 拼写检查按钮
        var spellBtn = document.getElementById('we-spellcheck-btn');
        if (spellBtn) {
            spellBtn.addEventListener('click', function() {
                var enabled = toggleSpellCheck();
                this.classList.toggle('active', enabled);
                _updateSpellStatusDisplay(enabled);
            });
        }

        // 纯文本粘贴按钮
        var pasteTextBtn = document.getElementById('we-paste-text-btn');
        if (pasteTextBtn) {
            pasteTextBtn.addEventListener('click', function() {
                _plainTextPaste = !_plainTextPaste;
                this.classList.toggle('active', _plainTextPaste);
                _updateModeInfoDisplay();
            });
        }

        // 全屏按钮
        var fullscreenBtn = document.getElementById('we-fullscreen-btn');
        if (fullscreenBtn) {
            fullscreenBtn.addEventListener('click', function() {
                toggleFullscreen();
                this.classList.toggle('active', _isFullscreen);
            });
        }

        // 导出按钮
        var exportTxtBtn = document.getElementById('we-export-txt');
        if (exportTxtBtn) {
            exportTxtBtn.addEventListener('click', function() {
                downloadFile('txt');
            });
        }

        var exportHtmlBtn = document.getElementById('we-export-html');
        if (exportHtmlBtn) {
            exportHtmlBtn.addEventListener('click', function() {
                downloadFile('html');
            });
        }

        // ESC 键退出全屏
        document.addEventListener('keydown', function(e) {
            if (e.keyCode === 27 && _isFullscreen) {  // ESC
                toggleFullscreen(false);
                var fsBtn = document.getElementById('we-fullscreen-btn');
                if (fsBtn) fsBtn.classList.remove('active');
            }
        });
    }

    /**
     * 更新拼写检查状态显示
     * @private
     */
    function _updateSpellStatusDisplay(enabled) {
        var el = document.getElementById('we-spell-status');
        if (el) {
            el.textContent = enabled ? '拼写检查: 开启' : '拼写检查: 关闭';
        }
    }

    /**
     * 更新模式信息显示
     * @private
     */
    function _updateModeInfoDisplay() {
        var el = document.getElementById('we-mode-info');
        if (el) {
            el.textContent = _plainTextPaste ? '纯文本粘贴' : '';
        }
    }

    /**
     * 更新底部状态栏的字数统计显示
     * @param {Object} stats - 统计数据
     */
    function updateStatusBar(stats) {
        var countEl = document.getElementById('we-status-count');
        if (countEl && stats) {
            countEl.textContent = stats.words + ' 词 / ' + stats.characters + ' 字符 / ' +
                                  stats.paragraphs + ' 段 / ' + stats.sentences + ' 句';
        }
    }

    /* ======================== 回调设置 ======================== */

    /**
     * 设置字数统计变更回调
     * @param {Function} callback - 回调函数
     */
    function onWordCountChange(callback) {
        _wordCountCallback = callback;
    }

    /**
     * 设置内容变更回调
     * @param {Function} callback - 回调函数
     */
    function onContentChange(callback) {
        _contentChangeCallback = callback;
    }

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
                console.error('WritingEditor 事件错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== 配置与生命周期 ======================== */

    /**
     * 配置编辑器选项
     * @param {Object} options - 配置项
     */
    function configure(options) {
        if (!options) return;
        for (var key in options) {
            if (options.hasOwnProperty(key) && _config.hasOwnProperty(key)) {
                _config[key] = options[key];
            }
        }
    }

    /**
     * 销毁编辑器实例
     */
    function destroy() {
        _stopAutoSave();
        if (_editorElement) {
            _editorElement.removeEventListener('input', _handleContentChange);
            _editorElement.removeEventListener('keydown', _handleKeyDown);
            _editorElement.removeEventListener('paste', _handlePaste);
            _editorElement = null;
        }
        if (_containerElement) {
            _containerElement.innerHTML = '';
            _containerElement.classList.remove('we-container', 'we-theme-light', 'we-theme-dark', 'we-fullscreen');
            _containerElement = null;
        }
        _toolbarElement = null;
        _listeners = {};
    }

    /**
     * 停止自动保存相关定时器
     * @private
     */
    function _stopAutoSave() {
        if (_debounceTimer) {
            clearTimeout(_debounceTimer);
            _debounceTimer = null;
        }
    }

    // 初始化单词字典
    _initWordDictionary();

    /* ======================== 公开 API ======================== */
    return {
        // 渲染
        render: render,

        // 格式化操作
        bold: bold,
        italic: italic,
        underline: underline,
        strikeThrough: strikeThrough,
        insertUnorderedList: insertUnorderedList,
        insertOrderedList: insertOrderedList,
        alignLeft: alignLeft,
        alignCenter: alignCenter,
        alignRight: alignRight,
        alignJustify: alignJustify,
        indent: indent,
        outdent: outdent,
        formatBlock: formatBlock,
        setFontSize: setFontSize,
        setTextColor: setTextColor,
        setBackgroundColor: setBackgroundColor,
        insertHorizontalRule: insertHorizontalRule,
        insertLink: insertLink,
        removeLink: removeLink,
        undo: undo,
        redo: redo,

        // 全屏和主题
        toggleFullscreen: toggleFullscreen,
        isFullscreen: isFullscreen,
        setTheme: setTheme,
        getTheme: getTheme,
        detectSystemTheme: detectSystemTheme,

        // 拼写检查
        toggleSpellCheck: toggleSpellCheck,

        // 粘贴模式
        setPlainTextPaste: function(enabled) { _plainTextPaste = !!enabled; },

        // 内容操作
        getContent: getContent,
        setContent: setContent,
        clearContent: clearContent,
        hasContent: hasContent,
        focus: focus,

        // 导出
        exportAsText: exportAsText,
        exportAsHtml: exportAsHtml,
        downloadFile: downloadFile,

        // 字数统计
        updateStatusBar: updateStatusBar,

        // 回调设置
        onWordCountChange: onWordCountChange,
        onContentChange: onContentChange,

        // 事件
        on: on,
        off: off,

        // 配置与生命周期
        configure: configure,
        destroy: destroy
    };
})();
