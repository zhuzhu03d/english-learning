/**
 * DailyGoal - 每日学习目标模块
 *
 * 功能概述：
 * - 可自定义每日学习目标（学几个词、做几道题、学多久）
 * - 目标进度可视化（进度条/环形图）
 * - 连续打卡天数统计
 * - 每周目标完成情况汇总
 * - 目标达成通知与庆祝动画
 * - 学习时间跟踪与统计
 *
 * @module DailyGoal
 * @author English Learning Platform
 * @version 1.0.0
 */
var DailyGoal = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */
    var _state = {
        // 每日目标配置
        goals: {
            words: 20,        // 每日学习单词数
            questions: 15,    // 每日做题数
            minutes: 30       // 每日学习时长(分钟)
        },

        // 当前进度
        progress: {
            wordsLearned: 0,      // 今日已学单词
            questionsDone: 0,     // 今日已做题目
            secondsSpent: 0,      // 今日已用时间(秒)
            lastUpdateTime: null  // 最后更新时间
        },

        // 打卡记录
        checkInRecords: [],      // 打卡记录数组 [{date, completed, details}]
        currentStreak: 0,        // 当前连续打卡天数
        longestStreak: 0,        // 最长连续打卡天数

        // 周报告数据
        weeklyData: {},          // 本周每天的数据

        // 时间跟踪
        sessionStart: null,      // 本次会话开始时间
        totalTodaySeconds: 0,    // 今日累计学习秒数
        timerInterval: null,     // 计时器引用

        // 配置
        config: {
            notifyOnComplete: true,   // 完成时是否通知
            autoCheckIn: true,        // 是否自动打卡
            weekStartDay: 1           // 周起始日 (1=周一)
        }
    };

    /* ======================== 工具函数 ======================== */

    /**
     * 获取今天的日期字符串 YYYY-MM-DD
     * @returns {string}
     */
    function _getTodayString() {
        var d = new Date();
        return d.getFullYear() + '-' +
               ('0' + (d.getMonth() + 1)).slice(-2) + '-' +
               ('0' + d.getDate()).slice(-2);
    }

    /**
     * 获取本周的日期范围
     * @returns {Object} {start: string, end: string}
     */
    function _getWeekRange() {
        var now = new Date();
        var dayOfWeek = now.getDay(); // 0=周日
        var diff = dayOfWeek - _state.config.weekStartDay;
        if (diff < 0) diff += 7;

        var monday = new Date(now);
        monday.setDate(now.getDate() - diff);
        monday.setHours(0, 0, 0, 0);

        var sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        sunday.setHours(23, 59, 59, 999);

        return {
            start: _dateToString(monday),
            end: _dateToString(sunday)
        };
    }

    /**
     * 日期对象转字符串
     * @param {Date} d
     * @returns {string}
     */
    function _dateToString(d) {
        return d.getFullYear() + '-' +
               ('0' + (d.getMonth() + 1)).slice(-2) + '-' +
               ('0' + d.getDate()).slice(-2);
    }

    /**
     * 从localStorage加载状态
     */
    function _loadState() {
        try {
            var saved = localStorage.getItem('dailyGoal_state');
            if (saved) {
                var data = JSON.parse(saved);
                if (data.goals) _state.goals = data.goals;
                if (data.checkInRecords) _state.checkInRecords = data.checkInRecords;
                if (data.currentStreak !== undefined) _state.currentStreak = data.currentStreak;
                if (data.longestStreak !== undefined) _state.longestStreak = data.longestStreak;
                if (data.weeklyData) _state.weeklyData = data.weeklyData;
            }

            // 加载今日进度（每次新的一天重置）
            var todayProgress = localStorage.getItem('dailyGoal_todayProgress');
            if (todayProgress) {
                var prog = JSON.parse(todayProgress);
                if (prog.date === _getTodayString()) {
                    _state.progress = prog;
                } else {
                    _resetDailyProgress();
                }
            } else {
                _resetDailyProgress();
            }
        } catch (e) {
            console.warn('加载每日目标状态失败:', e);
            _resetDailyProgress();
        }
    }

    /**
     * 保存状态到localStorage
     */
    function _saveState() {
        try {
            var data = {
                goals: _state.goals,
                checkInRecords: _state.checkInRecords,
                currentStreak: _state.currentStreak,
                longestStreak: _state.longestStreak,
                weeklyData: _state.weeklyData
            };
            localStorage.setItem('dailyGoal_state', JSON.stringify(data));

            // 保存今日进度
            _state.progress.date = _getTodayString();
            localStorage.setItem('dailyGoal_todayProgress', JSON.stringify(_state.progress));
        } catch (e) {
            console.warn('保存每日目标状态失败:', e);
        }
    }

    /**
     * 重置每日进度
     */
    function _resetDailyProgress() {
        _state.progress = {
            wordsLearned: 0,
            questionsDone: 0,
            secondsSpent: 0,
            lastUpdateTime: new Date().toISOString(),
            date: _getTodayString()
        };
    }

    /* ======================== 进度管理核心逻辑 ======================== */

    /**
     * 更新学习进度
     * @param {string} type - 类型: 'words'|'questions'|'time'
     * @param {number} amount - 增量值
     */
    function _updateProgress(type, amount) {
        switch (type) {
            case 'words':
                _state.progress.wordsLearned += amount;
                break;
            case 'questions':
                _state.progress.questionsDone += amount;
                break;
            case 'time':
                _state.progress.secondsSpent += amount;
                break;
        }
        _state.progress.lastUpdateTime = new Date().toISOString();
        _saveState();

        // 检查是否完成所有目标
        if (_isAllGoalsCompleted()) {
            _onAllGoalsCompleted();
        }
    }

    /**
     * 检查是否所有目标都已完成
     * @returns {boolean}
     */
    function _isAllGoalsCompleted() {
        return _state.progress.wordsLearned >= _state.goals.words &&
               _state.progress.questionsDone >= _state.goals.questions &&
               _state.progress.secondsSpent >= (_state.goals.minutes * 60);
    }

    /**
     * 获取单个目标的完成百分比
     * @param {string} type - 'words'|'questions'|'time'
     * @returns {number} 0-100
     */
    function _getGoalPercent(type) {
        var current, target;
        switch (type) {
            case 'words':
                current = _state.progress.wordsLearned;
                target = _state.goals.words;
                break;
            case 'questions':
                current = _state.progress.questionsDone;
                target = _state.goals.questions;
                break;
            case 'time':
                current = _state.progress.secondsSpent;
                target = _state.goals.minutes * 60;
                break;
            default:
                return 0;
        }
        if (target <= 0) return 100;
        return Math.min(100, Math.floor((current / target) * 100));
    }

    /**
     * 获取总体完成百分比
     * @returns {number}
     */
    function _getOverallPercent() {
        var p1 = _getGoalPercent('words');
        var p2 = _getGoalPercent('questions');
        var p3 = _getGoalPercent('time');
        return Math.floor((p1 + p2 + p3) / 3);
    }

    /**
     * 所有目标达成时的处理
     */
    function _onAllGoalsCompleted() {
        var today = _getTodayString();

        // 检查今天是否已经打过卡
        var alreadyCheckedIn = false;
        for (var i = 0; i < _state.checkInRecords.length; i++) {
            if (_state.checkInRecords[i].date === today) {
                alreadyCheckedIn = true;
                break;
            }
        }

        if (!alreadyCheckedIn && _state.config.autoCheckIn) {
            _performCheckIn();
        }

        if (_state.config.notifyOnComplete) {
            _showNotification('恭喜！今日所有学习目标已完成！', 'success');
        }
    }

    /* ======================== 打卡系统 ======================== */

    /**
     * 执行打卡操作
     */
    function _performCheckIn() {
        var today = _getTodayString();
        var yesterday = _getYesterdayString();

        // 检查是否已打卡
        for (var i = 0; i < _state.checkInRecords.length; i++) {
            if (_state.checkInRecords[i].date === today) {
                return; // 今天已打卡
            }
        }

        // 更新连续天数
        var lastRecord = null;
        for (var j = 0; j < _state.checkInRecords.length; j++) {
            if (_state.checkInRecords[j].date === yesterday) {
                lastRecord = _state.checkInRecords[j];
                break;
            }
        }

        if (lastRecord) {
            _state.currentStreak++;
        } else {
            _state.currentStreak = 1;
        }

        if (_state.currentStreak > _state.longestStreak) {
            _state.longestStreak = _state.currentStreak;
        }

        // 创建打卡记录
        var record = {
            date: today,
            completed: true,
            details: {
                wordsLearned: _state.progress.wordsLearned,
                questionsDone: _state.progress.questionsDone,
                minutesSpent: Math.round(_state.progress.secondsSpent / 60)
            },
            streakAtTime: _state.currentStreak
        };

        _state.checkInRecords.push(record);
        _saveState();
    }

    /**
     * 获取昨天日期字符串
     * @returns {string}
     */
    function _getYesterdayString() {
        var d = new Date();
        d.setDate(d.getDate() - 1);
        return _dateToString(d);
    }

    /**
     * 手动打卡
     */
    function manualCheckIn() {
        var today = _getTodayString();
        for (var i = 0; i < _state.checkInRecords.length; i++) {
            if (_state.checkInRecords[i].date === today) {
                _showNotification('今天已经打卡过了哦~', 'warning');
                return;
            }
        }
        _performCheckIn();
        _showNotification('打卡成功！连续 ' + _state.currentStreak + ' 天', 'success');

        // 刷新显示
        var container = document.getElementById('daily-goal-container');
        if (container) {
            render(container.id);
        }
    }

    /* ======================== 学习时间跟踪 ======================== */

    /**
     * 开始计时本次学习会话
     */
    function startSessionTimer() {
        if (_state.timerInterval) return; // 已在计时

        _state.sessionStart = Date.now();
        _state.timerInterval = setInterval(function() {
            _updateProgress('time', 1);
            _updateTimerDisplay();
        }, 1000);
    }

    /**
     * 停止计时
     */
    function stopSessionTimer() {
        if (_state.timerInterval) {
            clearInterval(_state.timerInterval);
            _state.timerInterval = null;
            _state.sessionStart = null;
        }
    }

    /**
     * 更新计时器显示
     */
    function _updateTimerDisplay() {
        var el = document.getElementById('dg-timer-display');
        if (el) {
            el.textContent = _formatTime(_state.progress.secondsSpent);
        }
    }

    /**
     * 格式化时间
     * @param {number} totalSeconds
     * @returns {string}
     */
    function _formatTime(totalSeconds) {
        var h = Math.floor(totalSeconds / 3600);
        var m = Math.floor((totalSeconds % 3600) / 60);
        var s = totalSeconds % 60;
        if (h > 0) {
            return h + ':' + ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
        }
        return ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
    }

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染每日目标主界面
     * @param {string} containerId - 容器元素ID
     */
    function render(containerId) {
        var container = document.getElementById(containerId);
        if (!container) {
            console.error('容器元素不存在:', containerId);
            return;
        }

        var overallPercent = _getOverallPercent();
        var isComplete = _isAllGoalsCompleted();
        var today = _getTodayString();

        // 检查今日是否已打卡
        var checkedInToday = false;
        for (var c = 0; c < _state.checkInRecords.length; c++) {
            if (_state.checkInRecords[c].date === today) {
                checkedInToday = true;
                break;
            }
        }

        var html = '<div class="daily-goal-container">';

        // 头部信息
        html += '<div class="dg-header">';
        html += '<h2>每日目标</h2>';
        html += '<span class="dg-date">' + today + '</span>';

        // 连续打卡徽章
        html += '<div class="dg-streak-badge">';
        html += '<span class="streak-icon">' + (_state.currentStreak > 0 ? '\uD83D\uDD25' : '\uD83D\uDCAA') + '</span>';
        html += '<span>连续 ' + _state.currentStreak + ' 天</span>';
        html += '</div>';
        html += '</div>';

        // 环形总进度图
        html += '<div class="dg-overall-ring">';
        html += _renderRingChart(overallPercent, isComplete);
        html += '</div>';

        // 各项目标进度条
        html += '<div class="dg-goals-list">';
        html += _renderGoalItem('words', '背单词', _state.progress.wordsLearned, _state.goals.words, '\uD83D\uDCDA');
        html += _renderGoalItem('questions', '做练习', _state.progress.questionsDone, _state.goals.questions, '\u270F\uFE0F');
        html += _renderGoalItem('time', '学习时长', Math.round(_state.progress.secondsSpent / 60), _state.goals.minutes, '\u23F1\uFE0F', '分钟');
        html += '</div>';

        // 学习计时器
        html += '<div class="dg-timer-section">';
        html += '<div class="timer-display">';
        html += '<span id="dg-timer-display">' + _formatTime(_state.progress.secondsSpent) + '</span>';
        html += '<span class="timer-label">今日学习时长</span>';
        html += '</div>';
        html += '<div class="timer-controls">';
        if (!_state.timerInterval) {
            html += '<button class="dg-btn dg-btn-start" onclick="DailyGoal.startSessionTimer()">开始计时</button>';
        } else {
            html += '<button class="dg-btn dg-btn-stop" onclick="DailyGoal.stopSessionTimer()">暂停计时</button>';
        }
        html += '</div>';
        html += '</div>';

        // 打卡按钮
        html += '<div class="dg-checkin-section">';
        if (!checkedInToday) {
            html += '<button class="dg-btn dg-btn-checkin" onclick="DailyGoal.manualCheckIn()">\u2705 今日打卡</button>';
        } else {
            html += '<div class="checked-in-badge">\u2705 已打卡</div>';
        }
        html += '</div>';

        // 设置按钮
        html += '<div class="dg-settings-section">';
        html += '<button class="dg-btn dg-btn-settings" onclick="DailyGoal.renderSettings(\'daily-goal-container\')">⚙️ 设置目标</button>';
        html += '</div>';

        // 本周概览
        html += '<div class="dg-weekly-section">';
        html += '<h3>本周学习概况</h3>';
        html += _renderWeeklyOverview();
        html += '</div>';

        html += '</div>';
        container.innerHTML = html;
    }

    /**
     * 渲染环形进度图(SVG)
     * @param {number} percent - 百分比
     * @param {boolean} isComplete - 是否完成
     * @returns {string} SVG HTML字符串
     */
    function _renderRingChart(percent, isComplete) {
        var radius = 70;
        var circumference = 2 * Math.PI * radius;
        var offset = circumference - (percent / 100) * circumference;
        var color = isComplete ? '#4CAF50' : (percent >= 66 ? '#2196F3' : (percent >= 33 ? '#FF9800' : '#9E9E9E'));

        var svg = '<svg class="ring-chart" viewBox="0 0 160 160" width="160" height="160">';
        // 背景圆环
        svg += '<circle cx="80" cy="80" r="' + radius + '" fill="none" stroke="#e0e0e0" stroke-width="12"/>';
        // 进度圆环
        svg += '<circle cx="80" cy="80" r="' + radius + '" fill="none" stroke="' + color + '" stroke-width="12"';
        svg += ' stroke-dasharray="' + circumference + '" stroke-dashoffset="' + offset + '"';
        svg += ' stroke-linecap="round" transform="rotate(-90 80 80)"';
        svg += ' style="transition: stroke-dashoffset 0.5s ease"/>';
        // 中心文字
        svg += '<text x="80" y="75" text-anchor="middle" class="ring-percent">' + percent + '%</text>';
        svg += '<text x="80" y="95" text-anchor="middle" class="ring-label">' + (isComplete ? '已完成' : '进行中') + '</text>';
        svg += '</svg>';
        return svg;
    }

    /**
     * 渲染单个目标项
     * @param {string} type - 目标类型
     * @param {string} label - 标签
     * @param {number} current - 当前值
     * @param {number} target - 目标值
     * @param {string} icon - 图标
     * @param {string} unit - 单位
     * @returns {string}
     */
    function _renderGoalItem(type, label, current, target, icon, unit) {
        unit = unit || '';
        var percent = _getGoalPercent(type);
        var isDone = current >= target;

        var html = '<div class="goal-item goal-' + type + '">';
        html += '<div class="goal-header">';
        html += '<span class="goal-icon">' + icon + '</span>';
        html += '<span class="goal-label">' + label + '</span>';
        html += '<span class="goal-count">' + current + '/' + target + unit + '</span>';
        html += '</div>';
        html += '<div class="goal-bar-track">';
        html += '<div class="goal-bar-fill" style="width:' + percent + '%" ';
        html += (isDone ? 'class-complete' : '') + '></div>';
        html += '</div>';
        html += '<div class="goal-percent">' + percent + '%</div>';
        html += '</div>';
        return html;
    }

    /**
     * 渲染本周学习概况
     * @returns {string}
     */
    function _renderWeeklyOverview() {
        var weekRange = _getWeekRange();
        var dayNames = ['一', '二', '三', '四', '五', '六', '日'];
        var html = '<div class="weekly-grid">';

        for (var d = 0; d < 7; d++) {
            var date = _getDateForWeekOffset(d);
            var dateStr = _dateToString(date);
            var record = _findCheckInRecord(dateStr);
            var isToday = dateStr === _getTodayString();
            var isFuture = date > new Date();

            var statusClass = 'day-empty';
            var statusText = '--';
            if (record && record.completed) {
                statusClass = 'day-done';
                statusText = '\u2713';
            } else if (isToday) {
                statusClass = 'day-today';
                statusText = _getOverallPercent() + '%';
            } else if (!isFuture) {
                statusClass = 'day-missed';
                statusText = '\u2717';
            }

            html += '<div class="weekly-day ' + statusClass + ' ' + (isToday ? 'today' : '') + '">';
            html += '<span class="day-name">' + dayNames[d] + '</span>';
            html += '<span class="day-status">' + statusText + '</span>';
            html += '</div>';
        }

        html += '</div>';

        // 统计摘要
        var doneCount = 0;
        for (var w = 0; w < 7; w++) {
            var wd = _getDateForWeekOffset(w);
            var wr = _findCheckInRecord(_dateToString(wd));
            if (wr && wr.completed) doneCount++;
        }
        html += '<div class="weekly-summary">本周完成: ' + doneCount + '/7 天</div>';

        return html;
    }

    /**
     * 获取本周第N天的日期对象
     * @param {number} offset - 偏移量(0=周一)
     * @returns {Date}
     */
    function _getDateForWeekOffset(offset) {
        var weekRange = _getWeekRange();
        var parts = weekRange.start.split('-');
        var d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        d.setDate(d.getDate() + offset);
        return d;
    }

    /**
     * 查找某天的打卡记录
     * @param {string} dateStr
     * @returns {Object|null}
     */
    function _findCheckInRecord(dateStr) {
        for (var i = 0; i < _state.checkInRecords.length; i++) {
            if (_state.checkInRecords[i].date === dateStr) {
                return _state.checkInRecords[i];
            }
        }
        return null;
    }

    /**
     * 渲染设置页面
     * @param {string} containerId
     */
    function renderSettings(containerId) {
        var container = document.getElementById(containerId);
        if (!container) return;

        var html = '<div class="daily-goal-container">';
        html += '<div class="dg-settings-page">';
        html += '<h2>设置每日目标</h2>';

        html += '<div class="setting-group">';
        html += '<label>每日背单词数量</label>';
        html += '<div class="setting-input-row">';
        html += '<input type="range" id="dg-set-words" min="5" max="100" step="5" value="' + _state.goals.words + '" ';
        html += 'oninput="document.getElementById(\'dg-words-val\').textContent=this.value">';
        html += '<span id="dg-words-val">' + _state.goals.words + '</span> 个';
        html += '</div>';
        html += '</div>';

        html += '<div class="setting-group">';
        html += '<label>每日做题数量</label>';
        html += '<div class="setting-input-row">';
        html += '<input type="range" id="dg-set-questions" min="5" max="50" step="5" value="' + _state.goals.questions + '" ';
        html += 'oninput="document.getElementById(\'dg-questions-val\').textContent=this.value">';
        html += '<span id="dg-questions-val">' + _state.goals.questions + '</span> 道';
        html += '</div>';
        html += '</div>';

        html += '<div class="setting-group">';
        html += '<label>每日学习时长</label>';
        html += '<div class="setting-input-row">';
        html += '<input type="range" id="dg-set-minutes" min="10" max="120" step="5" value="' + _state.goals.minutes + '" ';
        html += 'oninput="document.getElementById(\'dg-minutes-val\').textContent=this.value">';
        html += '<span id="dg-minutes-val">' + _state.goals.minutes + '</span> 分钟';
        html += '</div>';
        html += '</div>';

        html += '<div class="setting-actions">';
        html += '<button class="dg-btn dg-btn-primary" onclick="DailyGoal.saveSettings()">保存设置</button>';
        html += '<button class="dg-btn dg-btn-secondary" onclick="DailyGoal.render(\'' + containerId + '\')">取消</button>';
        html += '</div>';

        html += '</div>';
        html += '</div>';
        container.innerHTML = html;
    }

    /**
     * 显示通知
     * @param {string} message
     * @param {string} type
     */
    function _showNotification(message, type) {
        type = type || 'info';
        var el = document.createElement('div');
        el.className = 'dg-notification dg-notification-' + type;
        el.textContent = message;
        document.body.appendChild(el);
        setTimeout(function() { el.classList.add('show'); }, 10);
        setTimeout(function() {
            el.classList.remove('show');
            setTimeout(function() {
                if (el.parentNode) el.parentNode.removeChild(el);
            }, 300);
        }, 3000);
    }

    /* ======================== 公开API方法 ======================== */

    /**
     * 初始化模块
     * @param {Object} options - 配置选项
     */
    function init(options) {
        options = options || {};
        _loadState();

        if (options.containerId) {
            render(options.containerId);
        }

        console.log('每日目标模块已初始化');
    }

    /**
     * 记录学习了新单词
     * @param {number} count - 学习的单词数量
     */
    function addWords(count) {
        count = count || 1;
        _updateProgress('words', count);
        _refreshProgressDisplay();
    }

    /**
     * 记录完成了题目
     * @param {number} count - 完成的题目数量
     */
    function addQuestions(count) {
        count = count || 1;
        _updateProgress('questions', count);
        _refreshProgressDisplay();
    }

    /**
     * 记录学习时长（外部调用，如从其他模块传入）
     * @param {number} seconds - 学习秒数
     */
    function addStudyTime(seconds) {
        _updateProgress('time', seconds);
        _refreshProgressDisplay();
    }

    /**
     * 保存设置
     */
    function saveSettings() {
        var wordsInput = document.getElementById('dg-set-words');
        var questionsInput = document.getElementById('dg-set-questions');
        var minutesInput = document.getElementById('dg-set-minutes');

        if (wordsInput) _state.goals.words = parseInt(wordsInput.value) || 20;
        if (questionsInput) _state.goals.questions = parseInt(questionsInput.value) || 15;
        if (minutesInput) _state.goals.minutes = parseInt(minutesInput.value) || 30;

        _saveState();
        _showNotification('目标设置已保存', 'success');
        render('daily-goal-container');
    }

    /**
     * 刷新进度显示（不重新渲染整个页面）
     */
    function _refreshProgressDisplay() {
        var wordsEl = document.querySelector('.goal-words .goal-count');
        var qEl = document.querySelector('.goal-questions .goal-count');
        var timeEl = document.querySelector('.goal-time .goal-count');
        var wordsBar = document.querySelector('.goal-words .goal-bar-fill');
        var qBar = document.querySelector('.goal-questions .goal-bar-fill');
        var timeBar = document.querySelector('.goal-time .goal-bar-fill');
        var wordsPct = document.querySelector('.goal-words .goal-percent');
        var qPct = document.querySelector('.goal-questions .goal-percent');
        var timePct = document.querySelector('.goal-time .goal-percent');

        if (wordsEl) wordsEl.textContent = _state.progress.wordsLearned + '/' + _state.goals.words;
        if (qEl) qEl.textContent = _state.progress.questionsDone + '/' + _state.goals.questions;
        if (timeEl) timeEl.textContent = Math.round(_state.progress.secondsSpent / 60) + '/' + _state.goals.minutes + '分钟';

        var wp = _getGoalPercent('words');
        var qp = _getGoalPercent('questions');
        var tp = _getGoalPercent('time');

        if (wordsBar) wordsBar.style.width = wp + '%';
        if (qBar) qBar.style.width = qp + '%';
        if (timeBar) timeBar.style.width = tp + '%';
        if (wordsPct) wordsPct.textContent = wp + '%';
        if (qPct) qPct.textContent = qp + '%';
        if (timePct) timePct.textContent = tp + '%';
    }

    /**
     * 获取当前状态
     * @returns {Object}
     */
    function getState() {
        return {
            goals: _state.goals,
            progress: _state.progress,
            currentStreak: _state.currentStreak,
            longestStreak: _state.longestStreak,
            overallPercent: _getOverallPercent(),
            isComplete: _isAllGoalsCompleted()
        };
    }

    /**
     * 获取本周统计数据
     * @returns {Object}
     */
    function getWeeklyStats() {
        var stats = { totalDays: 0, completedDays: 0, totalWords: 0, totalQuestions: 0, totalMinutes: 0 };
        for (var i = 0; i < _state.checkInRecords.length; i++) {
            var r = _state.checkInRecords[i];
            var weekRange = _getWeekRange();
            if (r.date >= weekRange.start && r.date <= weekRange.end) {
                stats.totalDays++;
                if (r.completed) stats.completedDays++;
                if (r.details) {
                    stats.totalWords += r.details.wordsLearned || 0;
                    stats.totalQuestions += r.details.questionsDone || 0;
                    stats.totalMinutes += r.details.minutesSpent || 0;
                }
            }
        }
        return stats;
    }

    /**
     * 重置所有数据
     */
    function reset() {
        _state.goals = { words: 20, questions: 15, minutes: 30 };
        _state.checkInRecords = [];
        _state.currentStreak = 0;
        _state.longestStreak = 0;
        _state.weeklyData = {};
        stopSessionTimer();
        _resetDailyProgress();
        localStorage.removeItem('dailyGoal_state');
        localStorage.removeItem('dailyGoal_todayProgress');
        console.log('每日目标数据已重置');
    }

    /* ======================== 公开接口 ======================== */
    return {
        init: init,
        render: render,
        addWords: addWords,
        addQuestions: addQuestions,
        addStudyTime: addStudyTime,
        saveSettings: saveSettings,
        renderSettings: renderSettings,
        manualCheckIn: manualCheckIn,
        startSessionTimer: startSessionTimer,
        stopSessionTimer: stopSessionTimer,
        getState: getState,
        getWeeklyStats: getWeeklyStats,
        reset: reset
    };
})();
