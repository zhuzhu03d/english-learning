/**
 * DailyReport - 每日/周学习报告模块
 *
 * 功能概述：
 * - 每日学习总结（学了多少词、正确率、学习时长）
 * - 周报告（趋势图表数据、进步分析）
 * - 薄弱知识点分析
 * - 智能学习建议生成
 * - 报告导出（文本格式）
 * - 与上周对比分析
 *
 * @module DailyReport
 * @author English Learning Platform
 * @version 1.0.0
 */
var DailyReport = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */
    var _state = {
        // 日报告数据存储
        dailyRecords: {},       // { 'YYYY-MM-DD': { words, questions, accuracy, timeSeconds, ... } }
        weeklySummaries: {},    // { 'YYYY-WW': { ... } }

        // 当前查看的报告类型
        currentView: 'daily',   // 'daily' | 'weekly'

        // 知识点跟踪
        knowledgePoints: {},    // { 'grammar_tense': { correct, total, lastDate } }

        // 配置
        config: {
            keepDailyDays: 30,     // 保留最近30天的日报
            keepWeekCount: 12,     // 保留最近12周的周报
            weakThreshold: 0.6     // 薄弱知识点阈值(正确率低于此值)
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
     * 获取本周的年-周编号
     * @returns {string} 格式: YYYY-WW
     */
    function _getWeekString() {
        var d = new Date();
        var jan1 = new Date(d.getFullYear(), 0, 1);
        var days = Math.floor((d - jan1) / (24 * 60 * 60 * 1000));
        var weekNum = Math.ceil((days + jan1.getDay() + 1) / 7);
        return d.getFullYear() + '-W' + ('0' + weekNum).slice(-2);
    }

    /**
     * 获取上周的年-周编号
     * @returns {string}
     */
    function _getLastWeekString() {
        var d = new Date();
        d.setDate(d.getDate() - 7);
        var jan1 = new Date(d.getFullYear(), 0, 1);
        var days = Math.floor((d - jan1) / (24 * 60 * 60 * 1000));
        var weekNum = Math.ceil((days + jan1.getDay() + 1) / 7);
        return d.getFullYear() + '-W' + ('0' + weekNum).slice(-2);
    }

    /**
     * 获取日期范围内的所有日期字符串数组
     * @param {string} startDate - 开始日期 YYYY-MM-DD
     * @param {string} endDate - 结束日期 YYYY-MM-DD
     * @returns {Array<string>}
     */
    function _getDateRange(startDate, endDate) {
        var dates = [];
        var parts = startDate.split('-');
        var current = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        var endParts = endDate.split('-');
        var end = new Date(parseInt(endParts[0]), parseInt(endParts[1]) - 1, parseInt(endParts[2]));

        while (current <= end) {
            dates.push(_dateToString(current));
            current.setDate(current.getDate() + 1);
        }
        return dates;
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
     * 从localStorage加载数据
     */
    function _loadData() {
        try {
            var saved = localStorage.getItem('dailyReport_data');
            if (saved) {
                var data = JSON.parse(saved);
                if (data.dailyRecords) _state.dailyRecords = data.dailyRecords;
                if (data.weeklySummaries) _state.weeklySummaries = data.weeklySummaries;
                if (data.knowledgePoints) _state.knowledgePoints = data.knowledgePoints;
            }
        } catch (e) {
            console.warn('加载报告数据失败:', e);
        }
    }

    /**
     * 保存数据到localStorage
     */
    function _saveData() {
        try {
            var data = {
                dailyRecords: _state.dailyRecords,
                weeklySummaries: _state.weeklySummaries,
                knowledgePoints: _state.knowledgePoints
            };
            localStorage.setItem('dailyReport_data', JSON.stringify(data));
        } catch (e) {
            console.warn('保存报告数据失败:', e);
        }
    }

    /* ======================== 数据记录核心逻辑 ======================== */

    /**
     * 记录每日学习数据
     * @param {Object} data - 学习数据
     * @param {number} data.wordsLearned - 学习单词数
     * @param {number} data.questionsDone - 做题数
     * @param {number} data.correctCount - 正确题数
     * @param {number} data.timeSeconds - 学习时长(秒)
     * @param {Array} data.weakPoints - 薄弱知识点列表 [{type, name}]
     */
    function recordDaily(data) {
        var today = _getTodayString();
        var existing = _state.dailyRecords[today] || {};

        // 合并或覆盖今日数据
        _state.dailyRecords[today] = {
            date: today,
            wordsLearned: data.wordsLearned || existing.wordsLearned || 0,
            questionsDone: data.questionsDone || existing.questionsDone || 0,
            correctCount: (data.correctCount !== undefined) ? data.correctCount : (existing.correctCount || 0),
            timeSeconds: data.timeSeconds || existing.timeSeconds || 0,
            accuracy: 0,
            weakPoints: data.weakPoints || existing.weakPoints || [],
            timestamp: Date.now()
        };

        // 计算正确率
        var record = _state.dailyRecords[today];
        if (record.questionsDone > 0) {
            record.accuracy = record.correctCount / record.questionsDone;
        }

        // 更新知识点统计
        if (data.weakPoints && data.weakPoints.length > 0) {
            for (var i = 0; i < data.weakPoints.length; i++) {
                var wp = data.weakPoints[i];
                var key = (wp.type || 'unknown') + '_' + (wp.name || 'unknown');
                if (!_state.knowledgePoints[key]) {
                    _state.knowledgePoints[key] = {
                        type: wp.type,
                        name: wp.name,
                        correct: 0,
                        total: 0,
                        wrongCount: 0,
                        lastDate: today
                    };
                }
                _state.knowledgePoints[key].total++;
                _state.knowledgePoints[key].wrongCount++;
                _state.knowledgePoints[key].lastDate = today;
            }
        }

        // 清理过期数据
        _cleanupOldData();

        _saveData();
    }

    /**
     * 记录知识点答题情况
     * @param {string} type - 类型: 'vocabulary'|'grammar'|'reading'
     * @param {string} name - 知识点名称
     * @param {boolean} isCorrect - 是否正确
     */
    function recordKnowledgePoint(type, name, isCorrect) {
        var key = type + '_' + name;
        if (!_state.knowledgePoints[key]) {
            _state.knowledgePoints[key] = {
                type: type,
                name: name,
                correct: 0,
                total: 0,
                wrongCount: 0,
                lastDate: _getTodayString()
            };
        }
        _state.knowledgePoints[key].total++;
        if (isCorrect) {
            _state.knowledgePoints[key].correct++;
        } else {
            _state.knowledgePoints[key].wrongCount++;
        }
        _state.knowledgePoints[key].lastDate = _getTodayString();
        _saveData();
    }

    /**
     * 清理过期数据
     */
    function _cleanupOldData() {
        var today = new Date();
        var cutoff = new Date();
        cutoff.setDate(today.getDate() - _state.config.keepDailyDays);

        var keys = Object.keys(_state.dailyRecords);
        for (var i = 0; i < keys.length; i++) {
            var parts = keys[i].split('-');
            var d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
            if (d < cutoff) {
                delete _state.dailyRecords[keys[i]];
            }
        }
    }

    /* ======================== 报告生成核心逻辑 ======================== */

    /**
     * 生成每日报告
     * @param {string} dateStr - 日期，默认今天
     * @returns {Object} 每日报告对象
     */
    function generateDailyReport(dateStr) {
        dateStr = dateStr || _getTodayString();
        var record = _state.dailyRecords[dateStr];

        // 如果没有记录，使用模拟数据或返回空报告
        if (!record) {
            return _generateEmptyDailyReport(dateStr);
        }

        var report = {
            date: dateStr,
            summary: {
                wordsLearned: record.wordsLearned,
                questionsDone: record.questionsDone,
                correctCount: record.correctCount,
                accuracy: record.accuracy,
                timeMinutes: Math.round(record.timeSeconds / 60),
                timeFormatted: _formatTime(record.timeSeconds)
            },
            evaluation: _evaluateDailyPerformance(record),
            suggestions: _generateSuggestions(record)
        };

        return report;
    }

    /**
     * 生成空日报（无数据时的占位报告）
     * @param {string} dateStr
     * @returns {Object}
     */
    function _generateEmptyDailyReport(dateStr) {
        return {
            date: dateStr,
            summary: {
                wordsLearned: 0,
                questionsDone: 0,
                correctCount: 0,
                accuracy: 0,
                timeMinutes: 0,
                timeFormatted: '0分钟'
            },
            evaluation: {
                level: 'none',
                message: '今天还没有学习记录，开始学习吧！',
                score: 0
            },
            suggestions: [
                '完成每日目标可以获得更好的学习效果',
                '建议从背单词开始今天的学习'
            ],
            isEmpty: true
        };
    }

    /**
     * 评估每日表现等级
     * @param {Object} record - 当日记录
     * @returns {Object} {level, message, score}
     */
    function _evaluateDailyPerformance(record) {
        var acc = record.accuracy || 0;
        var words = record.wordsLearned || 0;
        var questions = record.questionsDone || 0;
        var minutes = Math.round((record.timeSeconds || 0) / 60);

        // 综合评分 (满分100)
        var score = 0;

        // 正确率评分 (40分)
        score += Math.min(40, acc * 40);

        // 学习量评分 (30分)
        var volumeScore = 0;
        volumeScore += Math.min(15, (words / 20) * 15);      // 单词目标20个
        volumeScore += Math.min(15, (questions / 15) * 15);   // 题目目标15道
        score += volumeScore;

        // 时长评分 (30分)
        score += Math.min(30, (minutes / 30) * 30);           // 时长目标30分钟

        score = Math.round(score);

        var level, message;
        if (score >= 90) {
            level = 'excellent';
            message = '太棒了！今天的学习表现非常出色！';
        } else if (score >= 75) {
            level = 'good';
            message = '做得不错！继续保持这个节奏！';
        } else if (score >= 60) {
            level = 'average';
            message = '完成了基本学习任务，还有提升空间。';
        } else if (score >= 30) {
            level = 'below_average';
            message = '今天的学习量偏少，明天加油！';
        } else {
            level = 'poor';
            message = '今天的学习记录较少，建议制定合理的学习计划。';
        }

        return { level: level, message: message, score: score };
    }

    /**
     * 生成学习建议
     * @param {Object} record - 当日记录
     * @returns {Array<string>}
     */
    function _generateSuggestions(record) {
        var suggestions = [];
        var acc = record.accuracy || 0;
        var words = record.wordsLearned || 0;
        var questions = record.questionsDone || 0;
        var minutes = Math.round((record.timeSeconds || 0) / 60);

        // 基于正确率的建议
        if (acc < 0.6 && questions > 0) {
            suggestions.push('正确率偏低，建议复习之前学过的内容后再做新题。');
        } else if (acc >= 0.9 && questions >= 10) {
            suggestions.push('正确率很高！可以尝试更高难度的题目来挑战自己。');
        }

        // 基于学习量的建议
        if (words < 10) {
            suggestions.push('今天背的单词较少，建议每天至少学习15个新单词。');
        }
        if (questions < 5) {
            suggestions.push('练习量不足，多做题可以帮助巩固所学知识。');
        }
        if (minutes < 15) {
            suggestions.push('学习时间较短，建议每次至少专注学习20分钟以上。');
        }

        // 基于薄弱知识点的建议
        var weakList = _analyzeWeakPoints();
        if (weakList.length > 0) {
            suggestions.push('重点关注薄弱项：' + weakList.slice(0, 3).join('、'));
        }

        // 默认建议
        if (suggestions.length === 0) {
            suggestions.push('保持良好的学习习惯，每天坚持就是胜利！');
        }

        return suggestions;
    }

    /**
     * 分析薄弱知识点
     * @returns {Array<Object>} 排序后的薄弱知识点列表
     */
    function _analyzeWeakPoints() {
        var points = [];
        var keys = Object.keys(_state.knowledgePoints);

        for (var i = 0; i < keys.length; i++) {
            var kp = _state.knowledgePoints[keys[i]];
            if (kp.total >= 3) { // 至少有3次记录才分析
                var rate = kp.correct / kp.total;
                if (rate < _state.config.weakThreshold) {
                    points.push({
                        key: keys[i],
                        type: kp.type,
                        name: kp.name,
                        correct: kp.correct,
                        total: kp.total,
                        accuracy: rate,
                        wrongCount: kp.wrongCount,
                        lastDate: kp.lastDate
                    });
                }
            }
        }

        // 按错误次数排序
        points.sort(function(a, b) {
            return b.wrongCount - a.wrongCount;
        });

        return points;
    }

    /**
     * 生成周报告
     * @param {string} weekStr - 周编号，默认本周
     * @returns {Object} 周报告对象
     */
    function generateWeeklyReport(weekStr) {
        weekStr = weekStr || _getWeekString();

        // 计算本周日期范围
        var today = new Date();
        var dayOfWeek = today.getDay();
        var diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // 周一为起始
        var monday = new Date(today);
        monday.setDate(today.getDate() - diff);
        var sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        var startDate = _dateToString(monday);
        var endDate = _dateToString(sunday);
        var dateRange = _getDateRange(startDate, endDate);

        // 收集本周每天的记录
        var dailyData = [];
        var totalWords = 0, totalQuestions = 0, totalCorrect = 0, totalTime = 0;
        var activeDays = 0;

        for (var d = 0; d < dateRange.length; d++) {
            var ds = dateRange[d];
            var rec = _state.dailyRecords[ds];
            if (rec) {
                dailyData.push({ date: ds, data: rec });
                totalWords += rec.wordsLearned || 0;
                totalQuestions += rec.questionsDone || 0;
                totalCorrect += rec.correctCount || 0;
                totalTime += rec.timeSeconds || 0;
                activeDays++;
            } else {
                dailyData.push({ date: ds, data: null });
            }
        }

        var avgAccuracy = totalQuestions > 0 ? totalCorrect / totalQuestions : 0;

        // 与上周对比
        var lastWeekReport = generateWeeklyReport(_getLastWeekString());
        var comparison = _compareWithLastWeek({
            words: totalWords,
            questions: totalQuestions,
            accuracy: avgAccuracy,
            timeMinutes: Math.round(totalTime / 60),
            activeDays: activeDays
        }, lastWeekReport);

        var report = {
            week: weekStr,
            dateRange: startDate + ' ~ ' + endDate,
            summary: {
                totalWords: totalWords,
                totalQuestions: totalQuestions,
                totalCorrect: totalCorrect,
                avgAccuracy: avgAccuracy,
                totalTimeMinutes: Math.round(totalTime / 60),
                activeDays: activeDays,
                totalDays: 7
            },
            dailyBreakdown: dailyData,
            trendData: _generateTrendData(dailyData),
            comparison: comparison,
            weakPoints: _analyzeWeakPoints(),
            suggestions: _generateWeeklySuggestions(totalWords, totalQuestions, avgAccuracy, activeDays)
        };

        // 缓存周报
        _state.weeklySummaries[weekStr] = report;
        _saveData();

        return report;
    }

    /**
     * 生成趋势数据（用于图表渲染）
     * @param {Array} dailyData - 每日数据数组
     * @returns {Object} 趋势数据
     */
    function _generateTrendData(dailyData) {
        var labels = [];
        var wordsData = [];
        var questionsData = [];
        var accuracyData = [];

        var dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

        for (var i = 0; i < dailyData.length; i++) {
            var item = dailyData[i];
            var parts = item.date.split('-');
            var d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
            labels.push(dayNames[d.getDay()]);

            if (item.data) {
                wordsData.push(item.data.wordsLearned || 0);
                questionsData.push(item.data.questionsDone || 0);
                var acc = (item.data.questionsDone > 0) ?
                    ((item.data.correctCount || 0) / item.data.questionsDone * 100) : 0;
                accuracyData.push(Math.round(acc));
            } else {
                wordsData.push(0);
                questionsData.push(0);
                accuracyData.push(0);
            }
        }

        return {
            labels: labels,
            words: wordsData,
            questions: questionsData,
            accuracy: accuracyData
        };
    }

    /**
     * 与上周对比
     * @param {Object} thisWeek - 本周数据
     * @param {Object} lastWeek - 上周报告
     * @returns {Object} 对比结果
     */
    function _compareWithLastWeek(thisWeek, lastWeek) {
        if (!lastWeek || !lastWeek.summary) {
            return {
                available: false,
                message: '暂无上周数据可供对比'
            };
        }

        var last = lastWeek.summary;

        return {
            available: true,
            wordsChange: thisWeek.words - (last.totalWords || 0),
            wordsChangePercent: last.totalWords > 0 ?
                ((thisWeek.words - last.totalWords) / last.totalWords * 100).toFixed(1) : null,
            questionsChange: thisWeek.questions - (last.totalQuestions || 0),
            questionsChangePercent: last.totalQuestions > 0 ?
                ((thisWeek.questions - last.totalQuestions) / last.totalQuestions * 100).toFixed(1) : null,
            accuracyChange: (thisWeek.accuracy - (last.avgAccuracy || 0)) * 100,
            timeChange: thisWeek.timeMinutes - (last.totalTimeMinutes || 0),
            activeDaysChange: thisWeek.activeDays - (last.activeDays || 0),
            overallAssessment: _assessOverallProgress(thisWeek, last)
        };
    }

    /**
     * 评估总体进步情况
     * @param {Object} thisWeek
     * @param {Object} lastWeek
     * @returns {string}
     */
    function _assessOverallProgress(thisWeek, lastWeek) {
        var improvements = 0;
        var declines = 0;

        if (thisWeek.words > (lastWeek.summary.totalWords || 0)) improvements++;
        else if (thisWeek.words < (lastWeek.summary.totalWords || 0)) declines++;

        if (thisWeek.questions > (lastWeek.summary.totalQuestions || 0)) improvements++;
        else if (thisWeek.questions < (lastWeek.summary.totalQuestions || 0)) declines++;

        if (thisWeek.accuracy > (lastWeek.summary.avgAccuracy || 0)) improvements++;
        else if (thisWeek.accuracy < (lastWeek.summary.avgAccuracy || 0)) declines++;

        if (thisWeek.activeDays > (lastWeek.summary.activeDays || 0)) improvements++;
        else if (thisWeek.activeDays < (lastWeek.summary.activeDays || 0)) declines++;

        if (improvements >= 3) return 'significant_progress';      // 显著进步
        if (improvements > declines) return 'modest_progress';     // 有所进步
        if (improvements === declines) return 'stable';            // 保持稳定
        return 'needs_attention';                                   // 需要关注
    }

    /**
     * 生成周学习建议
     * @param {number} words
     * @param {number} questions
     * @param {number} accuracy
     * @param {number} activeDays
     * @returns {Array<string>}
     */
    function _generateWeeklySuggestions(words, questions, accuracy, activeDays) {
        var suggestions = [];

        if (activeDays < 4) {
            suggestions.push('本周活跃天数偏少，建议保持每天学习的习惯。');
        }
        if (words < 50) {
            suggestions.push('本周词汇积累量不足，建议增加每日背单词的数量。');
        }
        if (questions < 30) {
            suggestions.push('练习量不够，多做练习题可以有效提高英语能力。');
        }
        if (accuracy < 0.65 && questions > 10) {
            suggestions.push('整体正确率有待提高，建议先巩固基础再挑战难题。');
        }
        if (accuracy >= 0.85 && questions >= 50) {
            suggestions.push('表现优秀！可以考虑提升难度或拓展新的学习领域。');
        }

        if (suggestions.length === 0) {
            suggestions.push('本周学习状态良好，请继续保持！');
        }

        return suggestions;
    }

    /**
     * 格式化时间
     * @param {number} seconds
     * @returns {string}
     */
    function _formatTime(seconds) {
        if (!seconds || seconds === 0) return '0分钟';
        var m = Math.floor(seconds / 60);
        var h = Math.floor(m / 60);
        m = m % 60;
        if (h > 0) return h + '小时' + m + '分钟';
        return m + '分钟';
    }

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染报告主界面
     * @param {string} containerId - 容器元素ID
     * @param {string} view - 视图类型: 'daily'|'weekly'
     */
    function render(containerId, view) {
        var container = document.getElementById(containerId);
        if (!container) {
            console.error('容器元素不存在:', containerId);
            return;
        }

        view = view || _state.currentView;
        _state.currentView = view;

        var html = '<div class="daily-report-container">';
        html += '<div class="dr-header">';
        html += '<h2>学习报告</h2>';
        html += '<div class="dr-tab-bar">';
        html += '<button class="dr-tab ' + (view === 'daily' ? 'active' : '') + '" ';
        html += 'onclick="DailyReport.render(\'' + containerId + '\',\'daily\')">每日报告</button>';
        html += '<button class="dr-tab ' + (view === 'weekly' ? 'active' : '') + '" ';
        html += 'onclick="DailyReport.render(\'' + containerId + '\',\'weekly\')">周报告</button>';
        html += '</div>';
        html += '</div>';

        if (view === 'daily') {
            html += _renderDailyView(containerId);
        } else {
            html += _renderWeeklyView(containerId);
        }

        html += '</div>';
        container.innerHTML = html;
    }

    /**
     * 渲染每日报告视图
     * @param {string} containerId
     * @returns {string}
     */
    function _renderDailyView(containerId) {
        var report = generateDailyReport();
        var evalClass = 'eval-' + (report.evaluation.level || 'none');

        var html = '';
        html += '<div class="dr-daily-view">';

        // 日期选择
        html += '<div class="dr-date-picker">';
        html += '<label>选择日期：</label>';
        html += '<input type="date" id="dr-date-input" value="' + report.date + '" ';
        html += 'onchange="DailyReport.viewDailyReport(this.value, \'' + containerId + '\')">';
        html += '</div>';

        // 评价卡片
        html += '<div class="dr-eval-card ' + evalClass + '">';
        html += '<div class="eval-score">' + (report.evaluation.score || 0) + '</div>';
        html += '<div class="eval-message">' + (report.evaluation.message || '') + '</div>';
        html += '</div>';

        if (report.isEmpty) {
            html += '<div class="dr-empty-state"><p>' + report.evaluation.message + '</p></div>';
        } else {
            // 数据概览
            html += '<div class="dr-summary-grid">';
            html += _renderSummaryCard('words', '学习单词', report.summary.wordsLearned, '个', '\uD83D\uDCDA');
            html += _renderSummaryCard('questions', '完成练习', report.summary.questionsDone, '道', '\u270F\uFE0F');
            html += _renderSummaryCard('accuracy', '正确率', (report.summary.accuracy * 100).toFixed(1), '%', '\uD83C\uDFAF');
            html += _renderSummaryCard('time', '学习时长', report.summary.timeMinutes || 0, '分钟', '\u23F1\uFE0F');
            html += '</div>';

            // 学习建议
            html += '<div class="dr-suggestions">';
            html += '<h3>学习建议</h3>';
            html += '<ul>';
            for (var s = 0; s < report.suggestions.length; s++) {
                html += '<li>' + report.suggestions[s] + '</li>';
            }
            html += '</ul>';
            html += '</div>';
        }

        // 薄弱知识点
        var weakPoints = _analyzeWeakPoints();
        if (weakPoints.length > 0) {
            html += '<div class="dr-weak-points">';
            html += '<h3>薄弱知识点</h3>';
            html += '<table class="weak-table">';
            html += '<thead><tr><th>类型</th><th>知识点</th><th>正确率</th><th>错误次数</th></tr></thead>';
            html += '<tbody>';
            var showCount = Math.min(weakPoints.length, 8);
            for (var w = 0; w < showCount; w++) {
                var wp = weakPoints[w];
                html += '<tr>';
                html += '<td>' + _getTypeLabel(wp.type) + '</td>';
                html += '<td>' + wp.name + '</td>';
                html += '<td>' + (wp.accuracy * 100).toFixed(1) + '%</td>';
                html += '<td>' + wp.wrongCount + '</td>';
                html += '</tr>';
            }
            html += '</tbody></table></div>';
        }

        // 导出按钮
        html += '<div class="dr-actions">';
        html += '<button class="dr-btn dr-btn-export" onclick="DailyReport.exportReport(\'daily\')">\uD83D\uDCE4 导出报告</button>';
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 渲染周报告视图
     * @param {string} containerId
     * @returns {string}
     */
    function _renderWeeklyView(containerId) {
        var report = generateWeeklyReport();
        var sum = report.summary;

        var html = '';
        html += '<div class="dr-weekly-view">';

        // 周范围信息
        html += '<div class="dr-week-range">' + report.dateRange + '</div>';

        // 本周概览卡片
        html += '<div class="dr-week-overview">';
        html += '<div class="overview-stat">';
        html += '<span class="ov-value">' + sum.activeDays + '/7</span>';
        <span class="ov-label">活跃天数</span>';
        html += '</div>';
        html += '<div class="overview-stat">';
        html += '<span class="ov-value">' + sum.totalWords + '</span>';
        <span class="ov-label">累计单词</span>';
        html += '</div>';
        html += '<div class="overview-stat">';
        html += '<span class="ov-value">' + sum.totalQuestions + '</span>';
        <span class="ov-label">累计题目</span>';
        html += '</div>';
        html += '<div class="overview-stat">';
        html += '<span class="ov-value">' + (sum.avgAccuracy * 100).toFixed(1) + '%</span>';
        <span class="ov-label">平均正确率</span>';
        html += '</div>';
        html += '<div class="overview-stat">';
        html += '<span class="ov-value">' + sum.totalTimeMinutes + '</span>';
        <span class="ov-label">总时长(分)</span>';
        html += '</div>';
        html += '</div>';

        // 趋势图区域（简化柱状图展示）
        html += '<div class="dr-trend-section">';
        html += '<h3>本周学习趋势</h3>';
        html += _renderSimpleChart(report.trendData);
        html += '</div>';

        // 与上周对比
        if (report.comparison && report.comparison.available) {
            html += '<div class="dr-comparison-section">';
            html += '<h3>与上周对比</h3>';
            html += _renderComparison(report.comparison);
            html += '</div>';
        }

        // 学习建议
        html += '<div class="dr-suggestions">';
        html += '<h3>周学习建议</h3>';
        html += '<ul>';
        for (var r = 0; r < report.suggestions.length; r++) {
            html += '<li>' + report.suggestions[r] + '</li>';
        }
        html += '</ul>';
        html += '</div>';

        // 操作按钮
        html += '<div class="dr-actions">';
        html += '<button class="dr-btn dr-btn-export" onclick="DailyReport.exportReport(\'weekly\')">\uD83D\uDCE4 导出周报</button>';
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 渲染摘要卡片
     * @param {string} key
     * @param {string} label
     * @param {number} value
     * @param {string} unit
     * @param {string} icon
     * @returns {string}
     */
    function _renderSummaryCard(key, label, value, unit, icon) {
        return '<div class="summary-card sc-' + key + '">' +
               '<span class="sc-icon">' + icon + '</span>' +
               '<span class="sc-value">' + (value || 0) + unit + '</span>' +
               '<span class="sc-label">' + label + '</span></div>';
    }

    /**
     * 渲染简单柱状图（纯CSS/HTML实现）
     * @param {Object} trendData
     * @returns {string}
     */
    function _renderSimpleChart(trendData) {
        if (!trendData || !trendData.labels) return '';

        var maxVal = 1;
        for (var i = 0; i < trendData.questions.length; i++) {
            if (trendData.questions[i] > maxVal) maxVal = trendData.questions[i];
        }

        var html = '<div class="simple-chart">';
        html += '<div class="chart-bars">';
        for (var j = 0; j < trendData.labels.length; j++) {
            var heightPct = maxVal > 0 ? (trendData.questions[j] / maxVal * 100) : 0;
            html += '<div class="chart-col">';
            html += '<div class="bar-wrapper">';
            html += '<div class="bar" style="height:' + heightPct + '%" title="' + trendData.questions[j] + '题"></div>';
            html += '</div>';
            html += '<span class="bar-label">' + trendData.labels[j] + '</span>';
            html += '<span class="bar-value">' + trendData.questions[j] + '</span>';
            html += '</div>';
        }
        html += '</div>';
        html += '<div class="chart-legend"><span>每日做题数量</span></div>';
        html += '</div>';
        return html;
    }

    /**
     * 渲染与上周对比信息
     * @param {Object} comp - 对比数据
     * @returns {string}
     */
    function _renderComparison(comp) {
        var assessMsg = '';
        var assessIcon = '';
        switch (comp.overallAssessment) {
            case 'significant_progress':
                assessMsg = '显著进步！继续保持！'; assessIcon = '\uD83D\uDCAA\uD83D\uDCAA\uD83DuDCAA'; break;
            case 'modest_progress':
                assessMsg = '有所进步，继续努力！'; assessIcon = '\uD83D\uDCAA\uD83DuDCAA'; break;
            case 'stable':
                assessMsg = '保持稳定，尝试突破！'; assessIcon = '\uD83D\uDEE1'; break;
            case 'needs_attention':
                assessMsg = '需要调整学习方法'; assessIcon = '\uD83D\uDD14'; break;
            default:
                assessMsg = ''; assessIcon = '';
        }

        var html = '<div class="comparison-assess">' + assessIcon + ' ' + assessMsg + '</div>';
        html += '<div class="comparison-grid">';
        html += _renderCompItem('学习单词', comp.wordsChange, comp.wordsChangePercent);
        html += _renderCompItem('完成题目', comp.questionsChange, comp.questionsChangePercent);
        html += _renderCompItem('正确率', comp.accuracyChange ? comp.accuracyChange.toFixed(1) + '%' : '-', null);
        html += _renderCompItem('活跃天数', comp.activeDaysChange, null);
        html += '</div>';
        return html;
    }

    /**
     * 渲染单个对比项
     * @param {string} label
     * @param {number} change
     * @param {string|null} percent
     * @returns {string}
     */
    function _renderCompItem(label, change, percent) {
        var cls = change > 0 ? 'positive' : (change < 0 ? 'negative' : 'neutral');
        var arrow = change > 0 ? '\u2191' : (change < 0 ? '\u2193' : '\u2192');
        var text = (percent !== null && percent !== undefined) ?
            (change + ' (' + (change > 0 ? '+' : '') + percent + '%)') :
            (change !== null && change !== undefined ? (change > 0 ? '+' : '') + change : '-');
        return '<div class="comp-item ' + cls + '">' +
               '<span class="comp-label">' + label + '</span>' +
               '<span class="comp-value">' + arrow + ' ' + text + '</span></div>';
    }

    /**
     * 获取类型标签
     * @param {string} type
     * @returns {string}
     */
    function _getTypeLabel(type) {
        var map = { vocabulary: '词汇', grammar: '语法', reading: '阅读', listening: '听力', writing: '写作' };
        return map[type] || type;
    }

    /**
     * 查看指定日期的日报
     * @param {string} dateStr
     * @param {string} containerId
     */
    function viewDailyReport(dateStr, containerId) {
        var report = generateDailyReport(dateStr);
        // 重新渲染日报视图
        render(containerId, 'daily');
    }

    /* ======================== 导出功能 ======================== */

    /**
     * 导出报告为文本格式
     * @param {string} type - 'daily'|'weekly'
     */
    function exportReport(type) {
        var text = '';
        var filename = '';

        if (type === 'daily') {
            var dr = generateDailyReport();
            text = _exportDailyText(dr);
            filename = 'daily_report_' + dr.date + '.txt';
        } else {
            var wr = generateWeeklyReport();
            text = _exportWeeklyText(wr);
            filename = 'weekly_report_' + wr.week + '.txt';
        }

        _downloadText(text, filename);
    }

    /**
     * 生成日报导出文本
     * @param {Object} report
     * @returns {string}
     */
    function _exportDailyText(report) {
        var lines = [];
        lines.push('=' .repeat(50));
        lines.push('           英语学习平台 - 每日学习报告');
        lines.push('=' .repeat(50));
        lines.push('');
        lines.push('报告日期: ' + report.date);
        lines.push('-'.repeat(50));
        lines.push('');
        lines.push('[学习概况]');
        lines.push('  学习单词数: ' + (report.summary.wordsLearned || 0) + ' 个');
        lines.push('  完成练习数: ' + (report.summary.questionsDone || 0) + ' 道');
        lines.push('  正确题数:   ' + (report.summary.correctCount || 0) + ' 道');
        lines.push('  正确率:     ' + ((report.summary.accuracy || 0) * 100).toFixed(1) + '%');
        lines.push('  学习时长:   ' + (report.summary.timeFormatted || '0分钟'));
        lines.push('');
        lines.push('[综合评价]');
        lines.push('  评分: ' + (report.evaluation.score || 0) + '/100');
        lines.push('  ' + (report.evaluation.message || ''));
        lines.push('');
        lines.push('[学习建议]');
        for (var i = 0; i < report.suggestions.length; i++) {
            lines.push('  ' + (i + 1) + '. ' + report.suggestions[i]);
        }
        lines.push('');
        lines.push('报告生成时间: ' + new Date().toLocaleString());
        lines.push('=' .repeat(50));
        return lines.join('\n');
    }

    /**
     * 生成周报导出文本
     * @param {Object} report
     * @returns {string}
     */
    function _exportWeeklyText(report) {
        var lines = [];
        var sum = report.summary;
        lines.push('=' .repeat(50));
        lines.push('           英语学习平台 - 每周学习报告');
        lines.push('=' .repeat(50));
        lines.push('');
        lines.push('报告周期: ' + report.dateRange);
        lines.push('-'.repeat(50));
        lines.push('');
        lines.push('[本周概况]');
        lines.push('  活跃天数:   ' + sum.activeDays + ' / 7 天');
        lines.push('  累计单词:   ' + sum.totalWords + ' 个');
        lines.push('  累计题目:   ' + sum.totalQuestions + ' 道');
        lines.push('  正确题数:   ' + sum.totalCorrect + ' 道');
        lines.push('  平均正确率: ' + (sum.avgAccuracy * 100).toFixed(1) + '%');
        lines.push('  总学习时长: ' + sum.totalTimeMinutes + ' 分钟');
        lines.push('');

        // 每日明细
        lines.push('[每日明细]');
        for (var d = 0; d < report.dailyBreakdown.length; d++) {
            var item = report.dailyBreakdown[d];
            if (item.data) {
                lines.push('  ' + item.date + ': 单词' + (item.data.wordsLearned || 0) +
                           ', 题目' + (item.data.questionsDone || 0) +
                           ', 正确率' + (((item.data.correctCount || 0) / Math.max(1, item.data.questionsDone || 1)) * 100).toFixed(1) + '%');
            } else {
                lines.push('  ' + item.date + ': 无学习记录');
            }
        }
        lines.push('');

        // 对比信息
        if (report.comparison && report.comparison.available) {
            lines.push('[与上周对比]');
            lines.push('  单词变化:   ' + (report.comparison.wordsChange > 0 ? '+' : '') + report.comparison.wordsChange);
            lines.push('  题目变化:   ' + (report.comparison.questionsChange > 0 ? '+' : '') + report.comparison.questionsChange);
            lines.push('  正确率变化: ' + (report.comparison.accuracyChange > 0 ? '+' : '') + report.comparison.accuracyChange.toFixed(1) + '%');
            lines.push('  活跃天数变化: ' + (report.comparison.activeDaysChange > 0 ? '+' : '') + report.comparison.activeDaysChange);
            lines.push('');
        }

        lines.push('[学习建议]');
        for (var r = 0; r < report.suggestions.length; r++) {
            lines.push('  ' + (r + 1) + '. ' + report.suggestions[r]);
        }
        lines.push('');
        lines.push('报告生成时间: ' + new Date().toLocaleString());
        lines.push('=' .repeat(50));
        return lines.join('\n');
    }

    /**
     * 下载文本文件
     * @param {string} text - 文本内容
     * @param {string} filename - 文件名
     */
    function _downloadText(text, filename) {
        var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(function() {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);
    }

    /* ======================== 公开API方法 ======================== */

    /**
     * 初始化模块
     * @param {Object} options - 配置选项
     */
    function init(options) {
        options = options || {};
        _loadData();

        if (options.containerId) {
            render(options.containerId, options.view);
        }

        console.log('每日报告模块已初始化');
    }

    /**
     * 获取当前状态
     * @returns {Object}
     */
    function getState() {
        return {
            currentView: _state.currentView,
            dailyRecordCount: Object.keys(_state.dailyRecords).length,
            knowledgePointCount: Object.keys(_state.knowledgePoints).length
        };
    }

    /**
     * 重置所有数据
     */
    function reset() {
        _state.dailyRecords = {};
        _state.weeklySummaries = {};
        _state.knowledgePoints = {};
        localStorage.removeItem('dailyReport_data');
        console.log('报告数据已重置');
    }

    /* ======================== 公开接口 ======================== */
    return {
        init: init,
        render: render,
        recordDaily: recordDaily,
        recordKnowledgePoint: recordKnowledgePoint,
        generateDailyReport: generateDailyReport,
        generateWeeklyReport: generateWeeklyReport,
        viewDailyReport: viewDailyReport,
        exportReport: exportReport,
        getState: getState,
        reset: reset
    };
})();
