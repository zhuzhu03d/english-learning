/**
 * 写作历史模块 (Writing History Module)
 *
 * 功能概述：
 * - 追踪所有提交的写作记录（含完整元数据）
 * - 统计仪表盘：总提交数、平均分、分数趋势、用时统计
 * - 分数分布图表数据（供UI层渲染使用）
 * - 月度/周度写作频率统计
 * - 最佳/最差表现类别分析
 * - 进步趋势跟踪
 * - 导出历史记录为JSON/CSV格式
 * - 清空历史记录（带确认机制）
 * - 按日期范围、题目类型、分数范围搜索和筛选
 * - 大数据集分页支持
 * - localStorage持久化，可配置保留策略
 *
 * 依赖：无外部依赖，纯原生 JavaScript 实现
 * 兼容性：ES5，支持 IE9+ 及现代浏览器
 *
 * @module WritingHistory
 * @author English Learning Platform
 * @version 1.0.0
 */
var WritingHistory = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 历史记录列表 */
    var _records = [];

    /** 事件监听器注册表 */
    var _listeners = {};

    /** 当前分页状态 */
    var _pagination = {
        currentPage: 1,
        pageSize: 10,
        totalItems: 0,
        totalPages: 0
    };

    /** 配置项 */
    var _config = {
        storagePrefix: 'writing_hist_',
        maxRecords: 200,            // 最大保留记录数
        retentionDays: 365,         // 数据保留天数（0表示永久）
        defaultPageSize: 10,        // 默认每页显示条数
        autoCleanup: true           // 是否自动清理过期记录
    };

    /* ======================== 工具函数 ======================== */

    /**
     * 生成唯一ID
     * @returns {string} 唯一标识符
     * @private
     */
    function _generateId() {
        return 'wh_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 获取当前时间戳字符串
     * @returns {string} 格式化的时间字符串 YYYY-MM-DD HH:mm:ss
     * @private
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
     * 获取当前日期字符串（不含时间部分）
     * @returns {string} 格式 YYYY-MM-DD
     * @private
     */
    function _getDateStr(date) {
        date = date || new Date();
        return date.getFullYear() + '-' +
               _padZero(date.getMonth() + 1) + '-' +
               _padZero(date.getDate());
    }

    /**
     * 数字补零
     * @param {number} num - 需要补零的数字
     * @returns {string}
     * @private
     */
    function _padZero(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    /**
     * 本地存储读写封装
     * @param {string} key - 存储键名
     * @param {*} [value] - 存储值（不传则读取）
     * @returns {*}
     * @private
     */
    function _storage(key, value) {
        var fullKey = _config.storagePrefix + key;
        if (value === undefined) {
            try {
                var data = localStorage.getItem(fullKey);
                return data ? JSON.parse(data) : null;
            } catch (e) {
                console.warn('WritingHistory: 本地存储读取失败', e);
                return null;
            }
        } else {
            try {
                localStorage.setItem(fullKey, JSON.stringify(value));
            } catch (e) {
                console.warn('WritingHistory: 本地存储写入失败', e);
            }
        }
    }

    /**
     * HTML转义防XSS
     * @param {string} str
     * @returns {string}
     * @private
     */
    function _escapeHtml(str) {
        if (!str) return '';
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    /**
     * 解析日期字符串为Date对象
     * 支持格式：YYYY-MM-DD 或 YYYY-MM-DD HH:mm:ss
     * @param {string} dateStr - 日期字符串
     * @returns {Date|null}
     * @private
     */
    function _parseDate(dateStr) {
        if (!dateStr) return null;
        // 尝试解析带时间的完整格式
        var parts = dateStr.split(/[\sT-:]/);
        if (parts.length >= 3) {
            var y = parseInt(parts[0], 10);
            var m = parseInt(parts[1], 10) - 1;
            var d = parseInt(parts[2], 10);
            var h = parts.length >= 4 ? parseInt(parts[3], 10) : 0;
            var min = parts.length >= 5 ? parseInt(parts[4], 10) : 0;
            var s = parts.length >= 6 ? parseInt(parts[5], 10) : 0;
            var date = new Date(y, m, d, h, min, s);
            if (!isNaN(date.getTime())) return date;
        }
        return null;
    }

    /**
     * 格式化秒数为可读时长字符串
     * @param {number} seconds - 秒数
     * @returns {string} 格式如 "2h 30m" 或 "45s"
     * @private
     */
    function _formatDuration(seconds) {
        if (!seconds || seconds <= 0) return '0s';
        var h = Math.floor(seconds / 3600);
        var m = Math.floor((seconds % 3600) / 60);
        var s = seconds % 60;

        var parts = [];
        if (h > 0) parts.push(h + 'h');
        if (m > 0) parts.push(m + 'm');
        if (s > 0 && h === 0) parts.push(s + 's');
        return parts.join(' ');
    }

    /**
     * 持久化保存记录到本地存储
     * @private
     */
    function _persistRecords() {
        _storage('records', _records);
    }

    /* ======================== 记录管理核心方法 ======================== */

    /**
     * 添加一条新的写作历史记录
     * 当写作被提交批改后调用此方法记录
     *
     * @param {Object} recordData - 记录数据
     * @param {string} recordData.title - 作文标题
     * @param {string} recordData.content - 作文内容（可选，用于存储原文）
     * @param {string} recordData.topicType - 题目类型（narrative/argumentative等）
     * @param {string} recordData.topicTypeName - 类型中文名
     * @param {number} recordData.wordCount - 字数
     * @param {Object} recordData.wordStats - 详细字数统计
     * @param {number} recordData.timeSpent - 写作用时（秒）
     * @param {number} recordData.score - 总分
     * @param {Object} recordData.scores - 各维度分数 {grammar, vocabulary, coherence, content, structure}
     * @param {string} [recordData.reviewId] - 关联的批改ID
     * @returns {Object} 新创建的记录对象
     */
    function addRecord(recordData) {
        if (!recordData || !recordData.title) {
            console.error('WritingHistory: 记录必须包含标题');
            return null;
        }

        var record = {
            id: _generateId(),
            title: recordData.title || '',
            content: recordData.content || '',
            topicType: recordData.topicType || 'general',
            topicTypeName: recordData.topicTypeName || '通用',
            wordCount: recordData.wordCount || 0,
            wordStats: recordData.wordStats || {},
            timeSpent: recordData.timeSpent || 0,
            score: recordData.score || 0,
            scores: recordData.scores || {},
            reviewId: recordData.reviewId || '',
            submittedAt: _getTimestamp(),
            submittedDate: _getDateStr()
        };

        // 插入到列表头部（最新的在前）
        _records.unshift(record);

        // 检查最大数量限制
        if (_records.length > _config.maxRecords) {
            _records = _records.slice(0, _config.maxRecords);
        }

        // 自动清理过期记录
        if (_config.autoCleanup && _config.retentionDays > 0) {
            _cleanupExpiredRecords();
        }

        // 持久化
        _persistRecords();

        // 更新分页信息
        _updatePagination();

        _emitEvent('recordAdded', record);
        return record;
    }

    /**
     * 批量导入记录（从外部数据源或备份恢复）
     * @param {Array} records - 记录数组
     * @returns {number} 成功导入的数量
     */
    function importRecords(records) {
        if (!records || !Array.isArray(records)) return 0;

        var imported = 0;
        for (var i = 0; i < records.length; i++) {
            // 确保每条记录有ID
            if (!records[i].id) {
                records[i].id = _generateId();
            }
            _records.unshift(records[i]);
            imported++;
        }

        // 去重并限制数量
        _deduplicateRecords();
        if (_records.length > _config.maxRecords) {
            _records = _records.slice(0, _config.maxRecords);
        }

        _persistRecords();
        _updatePagination();
        _emitEvent('recordsImported', { count: imported });
        return imported;
    }

    /**
     * 删除单条记录
     * @param {string} recordId - 记录ID
     * @returns {boolean} 是否删除成功
     */
    function deleteRecord(recordId) {
        for (var i = 0; i < _records.length; i++) {
            if (_records[i].id === recordId) {
                var removed = _records.splice(i, 1)[0];
                _persistRecords();
                _updatePagination();
                _emitEvent('recordDeleted', { id: recordId, record: removed });
                return true;
            }
        }
        return false;
    }

    /**
     * 清空所有历史记录（带确认提示）
     * @param {boolean} confirmed - 是否已确认（由调用方传入确认结果）
     * @returns {boolean} 是否执行了清空操作
     */
    function clearAll(confirmed) {
        if (!confirmed) {
            _emitEvent('clearConfirmationRequested', { total: _records.length });
            return false;
        }

        var count = _records.length;
        _records = [];
        _persistRecords();
        _pagination.currentPage = 1;
        _updatePagination();
        _emitEvent('historyCleared', { clearedCount: count });
        return true;
    }

    /**
     * 清理过期的历史记录
     * 根据配置的 retentionDays 删除超出保留期限的记录
     * @private
     */
    function _cleanupExpiredRecords() {
        if (_config.retentionDays <= 0) return;

        var cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - _config.retentionDays);
        var cutoffStr = _getDateStr(cutoffDate);

        var before = _records.length;
        var filtered = [];
        for (var i = 0; i < _records.length; i++) {
            if (_records[i].submittedDate >= cutoffStr) {
                filtered.push(_records[i]);
            }
        }
        _records = filtered;

        var removed = before - _records.length;
        if (removed > 0) {
            _persistRecords();
            _emitEvent('expiredRecordsCleaned', { removedCount: removed });
        }
    }

    /**
     * 记录去重（基于ID去重）
     * @private
     */
    function _deduplicateRecords() {
        var seen = {};
        var unique = [];
        for (var i = 0; i < _records.length; i++) {
            if (!seen[_records[i].id]) {
                seen[_records[i].id] = true;
                unique.push(_records[i]);
            }
        }
        _records = unique;
    }

    /* ======================== 查询与筛选方法 ======================== */

    /**
     * 获取全部记录（返回副本）
     * @returns {Array}
     */
    function getAllRecords() {
        return _records.slice();
    }

    /**
     * 根据ID获取单条记录
     * @param {string} id - 记录ID
     * @returns {Object|null}
     */
    function getRecordById(id) {
        for (var i = 0; i < _records.length; i++) {
            if (_records[i].id === id) return _records[i];
        }
        return null;
    }

    /**
     * 多条件筛选记录
     * 支持按日期范围、题目类型、分数范围组合筛选
     *
     * @param {Object} filters - 筛选条件
     * @param {string} [filters.startDate] - 起始日期（YYYY-MM-DD）
     * @param {string} [filters.endDate] - 结束日期（YYYY-MM-DD）
     * @param {string} [filters.topicType] - 题目类型
     * @param {number} [filters.minScore] - 最低分数
     * @param {number} [filters.maxScore] - 最高分数
     * @param {string} [filters.keyword] - 标题关键词搜索
     * @returns {Array} 筛选后的记录列表
     */
    function filterRecords(filters) {
        filters = filters || {};
        var results = _records.slice();

        // 日期范围筛选
        if (filters.startDate) {
            results = results.filter(function(r) {
                return r.submittedDate >= filters.startDate;
            });
        }
        if (filters.endDate) {
            results = results.filter(function(r) {
                return r.submittedDate <= filters.endDate;
            });
        }

        // 题目类型筛选
        if (filters.topicType) {
            results = results.filter(function(r) {
                return r.topicType === filters.topicType;
            });
        }

        // 分数范围筛选
        if (typeof filters.minScore === 'number') {
            results = results.filter(function(r) {
                return r.score >= filters.minScore;
            });
        }
        if (typeof filters.maxScore === 'number') {
            results = results.filter(function(r) {
                return r.score <= filters.maxScore;
            });
        }

        // 关键词搜索（在标题中搜索）
        if (filters.keyword) {
            var kw = filters.keyword.toLowerCase();
            results = results.filter(function(r) {
                return r.title.toLowerCase().indexOf(kw) !== -1 ||
                       (r.topicTypeName && r.topicTypeName.indexOf(kw) !== -1);
            });
        }

        return results;
    }

    /**
     * 搜索记录（关键词搜索的便捷方法）
     * @param {string} keyword - 搜索关键词
     * @returns {Array}
     */
    function searchRecords(keyword) {
        if (!keyword || keyword.trim() === '') return _records.slice();
        return filterRecords({ keyword: keyword.trim() });
    }

    /* ======================== 分页支持 ======================== */

    /**
     * 获取当前页的记录数据
     * @param {Object} [filters] - 可选的筛选条件（先筛选再分页）
     * @returns {Object} 分页结果 { records[], currentPage, totalPages, totalItems, pageSize }
     */
    function getPage(filters) {
        var allData = filters ? filterRecords(filters) : _records.slice();
        _pagination.totalItems = allData.length;
        _pagination.totalPages = Math.ceil(allData.length / _pagination.pageSize);

        // 确保当前页在有效范围内
        if (_pagination.currentPage > _pagination.totalPages && _pagination.totalPages > 0) {
            _pagination.currentPage = _pagination.totalPages;
        }
        if (_pagination.currentPage < 1) {
            _pagination.currentPage = 1;
        }

        var startIndex = (_pagination.currentPage - 1) * _pagination.pageSize;
        var pageData = allData.slice(startIndex, startIndex + _pagination.pageSize);

        return {
            records: pageData,
            currentPage: _pagination.currentPage,
            totalPages: _pagination.totalPages,
            totalItems: _pagination.totalItems,
            pageSize: _pagination.pageSize
        };
    }

    /**
     * 跳转到指定页码
     * @param {number} page - 目标页码
     * @returns {Object} 该页的数据（同 getPage 返回值）
     */
    function goToPage(page) {
        _pagination.currentPage = page;
        return getPage();
    }

    /**
     * 设置每页显示条数
     * @param {number} size - 每页条数
     */
    function setPageSize(size) {
        if (size && size > 0) {
            _pagination.pageSize = size;
            _pagination.currentPage = 1;  // 重置到第一页
        }
    }

    /**
     * 获取当前分页状态信息
     * @returns {Object}
     */
    function getPaginationInfo() {
        return {
            currentPage: _pagination.currentPage,
            pageSize: _pagination.pageSize,
            totalItems: _records.length,
            totalPages: Math.ceil(_records.length / _pagination.pageSize)
        };
    }

    /**
     * 更新分页元信息
     * @private
     */
    function _updatePagination() {
        _pagination.totalItems = _records.length;
        _pagination.totalPages = Math.ceil(_records.length / _pagination.pageSize);
        if (_pagination.currentPage > _pagination.totalPages && _pagination.totalPages > 0) {
            _pagination.currentPage = _pagination.totalPages;
        }
    }

    /* ======================== 统计分析方法 ======================== */

    /**
     * 获取完整的统计数据仪表盘
     * 包含总提交数、平均分、最高/最低分、用时统计等
     * @returns {Object} 统计数据对象
     */
    function getStatistics() {
        if (_records.length === 0) {
            return {
                totalSubmissions: 0,
                averageScore: 0,
                highestScore: 0,
                lowestScore: 0,
                averageWordCount: 0,
                totalTimeSpent: 0,
                averageTimeSpent: 0,
                scoreDistribution: [],
                typeDistribution: [],
                monthlyFrequency: [],
                weeklyFrequency: [],
                bestCategory: null,
                worstCategory: null,
                improvementTrend: []
            };
        }

        // 基础统计
        var totalScores = 0;
        var highest = 0;
        var lowest = 100;
        var totalWords = 0;
        var totalTime = 0;

        for (var i = 0; i < _records.length; i++) {
            var r = _records[i];
            totalScores += r.score;
            if (r.score > highest) highest = r.score;
            if (r.score < lowest) lowest = r.score;
            totalWords += r.wordCount || 0;
            totalTime += r.timeSpent || 0;
        }

        var avgScore = Math.round(totalScores / _records.length * 10) / 10;
        var avgWords = Math.round(totalWords / _records.length * 10) / 10;
        var avgTime = Math.round(totalTime / _records.length);

        return {
            totalSubmissions: _records.length,
            averageScore: avgScore,
            highestScore: highest,
            lowestScore: lowest,
            averageWordCount: avgWords,
            totalTimeSpent: totalTime,
            averageTimeSpent: avgTime,

            // 各类详细统计（延迟计算以提高性能）
            scoreDistribution: getScoreDistribution(),
            typeDistribution: getTypeDistribution(),
            monthlyFrequency: getMonthlyFrequency(),
            weeklyFrequency: getWeeklyFrequency(),
            bestCategory: getBestCategory(),
            worstCategory: getWorstCategory(),
            improvementTrend: getImprovementTrend()
        };
    }

    /**
     * 获取分数分布数据（用于渲染柱状图/饼图）
     * 将分数划分为区间，统计每个区间的记录数
     * @returns {Array} [{range, label, count, percentage}]
     */
    function getScoreDistribution() {
        var ranges = [
            { min: 90, max: 100, label: '优秀 (90-100)', count: 0 },
            { min: 80, max: 89,  label: '良好 (80-89)', count: 0 },
            { min: 70, max: 79, label: '中等 (70-79)', count: 0 },
            { min: 60, max: 69, label: '及格 (60-69)', count: 0 },
            { min: 0, max: 59, label: '需提高 (0-59)', count: 0 }
        ];

        for (var i = 0; i < _records.length; i++) {
            var s = _records[i].score;
            for (var r = 0; r < ranges.length; r++) {
                if (s >= ranges[r].min && s <= ranges[r].max) {
                    ranges[r].count++;
                    break;
                }
            }
        }

        // 计算百分比
        var total = _records.length || 1;
        for (var j = 0; j < ranges.length; j++) {
            ranges[j].percentage = Math.round((ranges[j].count / total) * 1000) / 10;
        }

        return ranges;
    }

    /**
     * 获取各类型的分布统计
     * @returns {Array} [{type, typeName, count, avgScore, percentage}]
     */
    function getTypeDistribution() {
        var typeMap = {};

        for (var i = 0; i < _records.length; i++) {
            var r = _records[i];
            var key = r.topicType || 'general';
            if (!typeMap[key]) {
                typeMap[key] = {
                    type: key,
                    typeName: r.topicTypeName || '通用',
                    count: 0,
                    totalScore: 0
                };
            }
            typeMap[key].count++;
            typeMap[key].totalScore += r.score;
        }

        var result = [];
        for (var tk in typeMap) {
            if (typeMap.hasOwnProperty(tk)) {
                var t = typeMap[tk];
                t.avgScore = t.count > 0 ?
                    Math.round(t.totalScore / t.count * 10) / 10 : 0;
                t.percentage = _records.length > 0 ?
                    Math.round((t.count / _records.length) * 1000) / 10 : 0;
                result.push(t);
            }
        }

        // 按数量降序排列
        result.sort(function(a, b) { return b.count - a.count; });

        return result;
    }

    /**
     * 获取月度写作频率统计
     * 统计最近12个月内每月的提交次数和平均分
     * @returns {Array} [{month, year, count, avgScore}]
     */
    function getMonthlyFrequency() {
        var now = new Date();
        var months = [];

        // 生成最近12个月的时间标签
        for (var m = 11; m >= 0; m--) {
            var d = new Date(now.getFullYear(), now.getMonth() - m, 1);
            months.push({
                year: d.getFullYear(),
                month: _padZero(d.getMonth() + 1),
                label: d.getFullYear() + '-' + _padZero(d.getMonth() + 1),
                count: 0,
                totalScore: 0
            });
        }

        // 统计每个月的数据
        for (var i = 0; i < _records.length; i++) {
            var recDate = _parseDate(_records[i].submittedAt);
            if (!recDate) continue;

            var recYear = recDate.getFullYear();
            var recMonth = _padZero(recDate.getMonth() + 1);
            var recKey = recYear + '-' + recMonth;

            for (var j = 0; j < months.length; j++) {
                if (months[j].label === recKey) {
                    months[j].count++;
                    months[j].totalScore += _records[i].score;
                    break;
                }
            }
        }

        // 计算月均分
        for (var k = 0; k < months.length; k++) {
            months[k].avgScore = months[k].count > 0 ?
                Math.round(months[k].totalScore / months[k].count * 10) / 10 : 0;
        }

        return months;
    }

    /**
     * 获取周度写作频率统计
     * 统计最近8周内每周的提交次数
     * @returns {Array} [{weekLabel, startDate, endDate, count, avgScore}]
     */
    function getWeeklyFrequency() {
        var now = new Date();
        var weeks = [];

        // 生成最近8周的周标签
        for (var w = 7; w >= 0; w--) {
            var weekStart = new Date(now);
            weekStart.setDate(now.getDate() - (now.getDay() || 7) - (w * 7));
            var weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);

            weeks.push({
                weekLabel: '第' + (8 - w) + '周',
                startDate: _getDateStr(weekStart),
                endDate: _getDateStr(weekEnd),
                count: 0,
                totalScore: 0
            });
        }

        // 统计每周数据
        for (var i = 0; i < _records.length; i++) {
            var rd = _parseDate(_records[i].submittedAt);
            if (!rd) continue;
            var rdStr = _getDateStr(rd);

            for (var j = 0; j < weeks.length; j++) {
                if (rdStr >= weeks[j].startDate && rdStr <= weeks[j].endDate) {
                    weeks[j].count++;
                    weeks[j].totalScore += _records[i].score;
                    break;
                }
            }
        }

        // 计算周均分
        for (var k = 0; k < weeks.length; k++) {
            weeks[k].avgScore = weeks[k].count > 0 ?
                Math.round(weeks[k].totalScore / weeks[k].count * 10) / 10 : 0;
        }

        return weeks;
    }

    /**
     * 获取表现最好的作文类别
     * 基于该类别下的平均得分判断
     * @returns {Object|null} {type, typeName, avgScore, count}
     */
    function getBestCategory() {
        var types = getTypeDistribution();
        if (types.length === 0) return null;

        var best = types[0];
        for (var i = 1; i < types.length; i++) {
            if (types[i].avgScore > best.avgScore) {
                best = types[i];
            }
        }
        return {
            type: best.type,
            typeName: best.typeName,
            avgScore: best.avgScore,
            count: best.count
        };
    }

    /**
     * 获取表现最差的作文类别
     * 基于该类别下的平均得分判断（至少需要2条记录才纳入比较）
     * @returns {Object|null}
     */
    function getWorstCategory() {
        var types = getTypeDistribution();
        // 过滤掉只有1条记录的类型（样本太少不具代表性）
        var validTypes = types.filter(function(t) { return t.count >= 2; });

        if (validTypes.length === 0) return null;

        var worst = validTypes[0];
        for (var i = 1; i < validTypes.length; i++) {
            if (validTypes[i].avgScore < worst.avgScore) {
                worst = validTypes[i];
            }
        }
        return {
            type: worst.type,
            typeName: worst.typeName,
            avgScore: worst.avgScore,
            count: worst.count
        };
    }

    /**
     * 获取进步趋势数据
     * 将记录按时间分组，计算滑动平均分以展示趋势
     * @returns {Array} [{period, score, recordCount}]
     */
    function getImprovementTrend() {
        if (_records.length < 2) return [];

        // 按时间正序排列（从早到晚）
        var sorted = _records.slice().sort(function(a, b) {
            return a.submittedAt.localeCompare(b.submittedAt);
        });

        // 使用滑动窗口计算趋势（窗口大小为3或总数的一半，取较小值）
        var windowSize = Math.min(3, Math.max(1, Math.floor(sorted.length / 5)));
        var trend = [];

        for (var i = 0; i < sorted.length; i += windowSize) {
            var windowRecords = sorted.slice(i, i + windowSize);
            var sum = 0;
            for (var j = 0; j < windowRecords.length; j++) {
                sum += windowRecords[j].score;
            }

            trend.push({
                period: windowRecords[0].submittedDate,
                score: Math.round(sum / windowRecords.length * 10) / 10,
                recordCount: windowRecords.length
            });
        }

        return trend;
    }

    /**
     * 获取分数变化趋势（简化版，直接用每次提交的分数）
     * 用于折线图渲染
     * @returns {Array} [{date, score}]
     */
    function getScoreTrend() {
        var sorted = _records.slice().sort(function(a, b) {
            return a.submittedAt.localeCompare(b.submittedAt);
        });

        var trend = [];
        for (var i = 0; i < sorted.length; i++) {
            trend.push({
                date: sorted[i].submittedDate,
                score: sorted[i].score,
                title: sorted[i].title
            });
        }
        return trend;
    }

    /* ======================== 导出功能 ======================== */

    /**
     * 导出历史记录为JSON格式
     * @param {Object} [filters] - 可选的筛选条件
     * @returns {string} JSON字符串
     */
    function exportAsJson(filters) {
        var data = filters ? filterRecords(filters) : _records.slice();

        var exportObj = {
            exportVersion: '1.0',
            exportedAt: _getTimestamp(),
            platform: 'English Learning Platform',
            module: 'Writing History',
            totalRecords: data.length,
            statistics: getStatistics(),
            records: data
        };

        return JSON.stringify(exportObj, null, 2);
    }

    /**
     * 导出历史记录为CSV格式
     * @param {Object} [filters] - 可选的筛选条件
     * @returns {string} CSV格式文本
     */
    function exportAsCsv(filters) {
        var data = filters ? filterRecords(filters) : _records.slice();

        if (data.length === 0) return '';

        // CSV表头
        var headers = [
            'ID', 'Title', 'Topic Type', 'Topic Type Name',
            'Word Count', 'Time Spent (sec)',
            'Total Score', 'Grammar', 'Vocabulary', 'Coherence', 'Content', 'Structure',
            'Submitted At'
        ];
        var csv = headers.join(',') + '\n';

        // 数据行
        for (var i = 0; i < data.length; i++) {
            var r = data[i];
            var row = [
                '"' + r.id + '"',
                '"' + (r.title || '').replace(/"/g, '""') + '"',
                '"' + (r.topicType || '') + '"',
                '"' + (r.topicTypeName || '') + '"',
                r.wordCount || 0,
                r.timeSpent || 0,
                r.score || 0,
                r.scores.grammar || '',
                r.scores.vocabulary || '',
                r.scores.coherence || '',
                r.scores.content || '',
                r.scores.structure || '',
                '"' + (r.submittedAt || '') + '"'
            ];
            csv += row.join(',') + '\n';
        }

        return csv;
    }

    /**
     * 触发下载导出文件
     * @param {string} format - 导出格式: 'json' | 'csv'
     * @param {Object} [filters] - 可选筛选条件
     */
    function downloadExport(format, filters) {
        var content, filename, mimeType;

        if (format === 'csv') {
            content = exportAsCsv(filters);
            filename = 'writing_history_export.csv';
            mimeType = 'text/csv;charset=utf-8;';
        } else {
            content = exportAsJson(filters);
            filename = 'writing_history_export.json';
            mimeType = 'application/json;charset=utf-8;';
        }

        // 添加BOM以确保Excel正确识别UTF-8编码
        if (format === 'csv') {
            content = '\uFEFF' + content;
        }

        var blob = new Blob([content], { type: mimeType });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        _emitEvent('exportDownloaded', { format: format, filename: filename });
    }

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染统计仪表盘面板
     * @param {HTMLElement|string} container - 容器元素或选择器
     */
    function renderDashboard(container) {
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container) return;

        var stats = getStatistics();

        var html = '<div class="wh-dashboard">';
        html += '<div class="wh-dash-header"><h3>写作统计</h3></div>';

        // 核心指标卡片
        html += '<div class="wh-metric-cards">';

        // 总提交数
        html += '<div class="wh-metric-card wh-card-primary">';
        html += '<div class="wh-metric-value">' + stats.totalSubmissions + '</div>';
        html += '<div class="wh-metric-label">总提交数</div>';
        html += '</div>';

        // 平均分
        var avgCls = stats.averageScore >= 80 ? 'wh-score-high' :
                     (stats.averageScore >= 60 ? 'wh-score-medium' : 'wh-score-low');
        html += '<div class="wh-metric-card wh-card-score">';
        html += '<div class="wh-metric-value ' + avgCls + '">' + stats.averageScore + '</div>';
        html += '<div class="wh-metric-label">平均分</div>';
        html += '</div>';

        // 最高分
        html += '<div class="wh-metric-card wh-card-best">';
        html += '<div class="wh-metric-value">' + stats.highestScore + '</div>';
        html += '<div class="wh-metric-label">最高分</div>';
        html += '</div>';

        // 平均字数
        html += '<div class="wh-metric-card wh-card-words">';
        html += '<div class="wh-metric-value">' + stats.averageWordCount + '</div>';
        html += '<div class="wh-metric-label">平均词数</div>';
        html += '</div>';

        // 总用时
        html += '<div class="wh-metric-card wh-card-time">';
        html += '<div class="wh-metric-value">' + _formatDuration(stats.totalTimeSpent) + '</div>';
        html += '<div class="wh-metric-label">总写作时长</div>';
        html += '</div>';

        // 平均用时
        html += '<div class="wh-metric-card wh-card-avgtime">';
        html += '<div class="wh-metric-value">' + _formatDuration(stats.averageTimeSpent) + '</div>';
        html += '<div class="wh-metric-label">平均用时</div>';
        html += '</div>';

        html += '</div>';  // end metric-cards

        // 分数分布区域
        html += '<div class="wh-section"><h4>分数分布</h4>';
        html += '<div class="wh-dist-chart" id="wh-score-dist-chart">';
        var dist = stats.scoreDistribution;
        if (dist.length > 0) {
            var maxDistCount = 1;
            for (var di = 0; di < dist.length; di++) {
                if (dist[di].count > maxDistCount) maxDistCount = dist[di].count;
            }
            for (var dj = 0; dj < dist.length; dj++) {
                var barWidth = maxDistCount > 0 ?
                    Math.round((dist[dj].count / maxDistCount) * 100) : 0;
                html += '<div class="wh-dist-item">';
                html += '<div class="wh-dist-bar-wrap"><div class="wh-dist-bar" style="width:' +
                        barWidth + '%"></div></div>';
                html += '<span class="wh-dist-label">' + dist[dj].label + '</span>';
                html += '<span class="wh-dist-count">' + dist[dj].count + '篇 (' +
                        dist[dj].percentage + '%)</span>';
                html += '</div>';
            }
        } else {
            html += '<p class="wh-empty-hint">暂无数据</p>';
        }
        html += '</div></div>';  // end section

        // 类别表现
        html += '<div class="wh-section"><h4>各类别表现</h4>';
        html += '<div class="wh-type-stats">';
        var typeDist = stats.typeDistribution;
        if (typeDist.length > 0) {
            for (var ti = 0; ti < typeDist.length; ti++) {
                var tc = typeDist[ti];
                var tAvgCls = tc.avgScore >= 80 ? 'wh-score-high' :
                              (tc.avgScore >= 60 ? 'wh-score-medium' : 'wh-score-low');
                html += '<div class="wh-type-row">';
                html += '<span class="wh-type-name">' + _escapeHtml(tc.typeName) + '</span>';
                html += '<span class="wh-type-count">' + tc.count + '篇</span>';
                html += '<span class="wh-type-avg ' + tAvgCls + '">' + tc.avgScore + '分</span>';
                html += '</div>';
            }
        } else {
            html += '<p class="wh-empty-hint">暂无数据</p>';
        }
        html += '</div></div>';  // end section

        // 最佳/最差类别
        if (stats.bestCategory || stats.worstCategory) {
            html += '<div class="wh-section"><h4>强项与弱项</h4><div class="wh-best-worst">';
            if (stats.bestCategory) {
                html += '<div class="wh-best-cat">';
                html += '<span class="wh-bw-label">最强项:</span> ';
                html += '<span class="wh-bw-value">' + _escapeHtml(stats.bestCategory.typeName) +
                        '</span> (均分' + stats.bestCategory.avgScore + ')';
                html += '</div>';
            }
            if (stats.worstCategory) {
                html += '<div class="wh-worst-cat">';
                html += '<span class="wh-bw-label">待提升:</span> ';
                html += '<span class="wh-bw-value">' + _escapeHtml(stats.worstCategory.typeName) +
                        '</span> (均分' + stats.worstCategory.avgScore + ')';
                html += '</div>';
            }
            html += '</div></div>';  // end section
        }

        html += '</div>';  // end dashboard

        container.innerHTML = html;
        _emitEvent('dashboardRendered', container);
    }

    /**
     * 渲染历史记录列表
     * @param {HTMLElement|string} container - 容器元素或选择器
     * @param {Object} [options] - 渲染选项
     * @param {Object} [options.filters] - 筛选条件
     * @param {Function} [options.onRecordClick] - 点击记录行的回调
     * @param {Function} [options.onDeleteClick] - 点击删除按钮的回调
     */
    function renderHistoryList(container, options) {
        options = options || {};
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container) return;

        var pageData = getPage(options.filters);

        if (pageData.records.length === 0) {
            container.innerHTML = '<div class="wh-empty-state">' +
                '<p>暂无写作历史记录</p>' +
                '<p>提交作文后将在此处查看历史</p>' +
                '</div>';
            return;
        }

        var html = '<div class="wh-history-list">';
        html += '<div class="wh-list-header">';
        html += '<span>共 ' + pageData.totalItems + ' 条记录</span>';
        html += '<span>第 ' + pageData.currentPage + '/' + pageData.totalPages + ' 页</span>';
        html += '</div>';

        // 表格
        html += '<table class="wh-history-table"><thead><tr>';
        html += '<th>#</th><th>标题</th><th>类型</th><th>词数</th>';
        html += '<th>用时</th><th>得分</th><th>提交时间</th><th>操作</th>';
        html += '</tr></thead><tbody>';

        var startIdx = (pageData.currentPage - 1) * pageData.pageSize;
        for (var i = 0; i < pageData.records.length; i++) {
            var r = pageData.records[i];
            var rowIdx = startIdx + i + 1;
            var scoreClass = r.score >= 80 ? 'high' : (r.score >= 60 ? 'medium' : 'low');

            html += '<tr class="wh-record-row" data-id="' + r.id + '">';
            html += '<td>' + rowIdx + '</td>';
            html += '<td class="wh-title-cell">' + _escapeHtml(r.title) + '</td>';
            html += '<td><span class="wh-type-badge">' + _escapeHtml(r.topicTypeName) + '</span></td>';
            html += '<td>' + (r.wordCount || 0) + '</td>';
            html += '<td>' + _formatDuration(r.timeSpent) + '</td>';
            html += '<td><span class="wh-score wh-score-' + scoreClass + '">' + r.score + '</span></td>';
            html += '<td>' + (r.submittedAt || '-') + '</td>';
            html += '<td class="wh-actions">';
            html += '<button class="wh-view-btn" data-id="' + r.id + '">查看</button>';
            html += '<button class="wh-delete-btn" data-id="' + r.id + '">删除</button>';
            html += '</td>';
            html += '</tr>';
        }

        html += '</tbody></table>';

        // 分页控件
        if (pageData.totalPages > 1) {
            html += '<div class="wh-pagination">';
            html += '<button class="wh-page-btn wh-prev-btn"' +
                    (pageData.currentPage <= 1 ? ' disabled' : '') + '>上一页</button>';

            // 页码按钮（最多显示7个页码）
            var startPage = Math.max(1, pageData.currentPage - 3);
            var endPage = Math.min(pageData.totalPages, startPage + 6);
            if (endPage - startPage < 6) {
                startPage = Math.max(1, endPage - 6);
            }

            if (startPage > 1) {
                html += '<button class="wh-page-btn wh-page-num" data-page="1">1</button>';
                if (startPage > 2) html += '<span class="wh-page-ellipsis">...</span>';
            }

            for (var p = startPage; p <= endPage; p++) {
                var activeCls = p === pageData.currentPage ? ' active' : '';
                html += '<button class="wh-page-btn wh-page-num' + activeCls +
                        '" data-page="' + p + '">' + p + '</button>';
            }

            if (endPage < pageData.totalPages) {
                if (endPage < pageData.totalPages - 1) {
                    html += '<span class="wh-page-ellipsis">...</span>';
                }
                html += '<button class="wh-page-btn wh-page-num" data-page="' +
                        pageData.totalPages + '">' + pageData.totalPages + '</button>';
            }

            html += '<button class="wh-page-btn wh-next-btn"' +
                    (pageData.currentPage >= pageData.totalPages ? ' disabled' : '') + '>下一页</button>';
            html += '</div>';  // end pagination
        }

        html += '</div>';  // end history-list
        container.innerHTML = html;

        // 绑定行点击事件
        var rows = container.querySelectorAll('.wh-record-row');
        for (var ri = 0; ri < rows.length; ri++) {
            (function(row) {
                row.addEventListener('click', function(e) {
                    // 如果点击的是按钮，不触发行点击
                    if (e.target.tagName.toLowerCase() === 'button') return;
                    var id = this.getAttribute('data-id');
                    if (typeof options.onRecordClick === 'function') {
                        options.onRecordClick(id, getRecordById(id));
                    }
                });
            })(rows[ri]);
        }

        // 绑定查看按钮
        var viewBtns = container.querySelectorAll('.wh-view-btn');
        for (var vi = 0; vi < viewBtns.length; vi++) {
            (function(btn) {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    var id = this.getAttribute('data-id');
                    if (typeof options.onRecordClick === 'function') {
                        options.onRecordClick(id, getRecordById(id));
                    }
                });
            })(viewBtns[vi]);
        }

        // 绑定删除按钮
        var delBtns = container.querySelectorAll('.wh-delete-btn');
        for (var di = 0; di < delBtns.length; di++) {
            (function(btn) {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    var id = this.getAttribute('data-id');
                    if (confirm('确定要删除这条写作记录吗？此操作不可撤销。')) {
                        deleteRecord(id);
                        // 重新渲染列表
                        renderHistoryList(container, options);
                    }
                });
            })(delBtns[di]);
        }

        // 绑定分页按钮
        var pageBtns = container.querySelectorAll('.wh-page-btn');
        for (var pb = 0; pb < pageBtns.length; pb++) {
            (function(btn) {
                btn.addEventListener('click', function(e) {
                    e.preventDefault();
                    if (this.disabled) return;

                    if (this.classList.contains('wh-prev-btn')) {
                        goToPage(pageData.currentPage - 1);
                    } else if (this.classList.contains('wh-next-btn')) {
                        goToPage(pageData.currentPage + 1);
                    } else {
                        var targetPage = parseInt(this.getAttribute('data-page'), 10);
                        goToPage(targetPage);
                    }
                    // 重新渲染
                    renderHistoryList(container, options);
                });
            })(pageBtns[pb]);
        }

        _emitEvent('listRendered', { container: container, pageData: pageData });
    }

    /* ======================== 事件系统 ======================== */

    /**
     * 注册事件监听器
     * @param {string} event - 事件名称
     * @param {Function} handler - 处理函数
     */
    function on(event, handler) {
        if (!_listeners[event]) _listeners[event] = [];
        _listeners[event].push(handler);
    }

    /**
     * 移除事件监听器
     * @param {string} event - 事件名称
     * @param {Function} [handler] - 要移除的处理函数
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
     */
    function _emitEvent(event, data) {
        if (!_listeners[event]) return;
        for (var i = 0; i < _listeners[event].length; i++) {
            try {
                _listeners[event][i](data);
            } catch (e) {
                console.error('WritingHistory 事件错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== 初始化与生命周期 ======================== */

    /**
     * 从本地存储加载历史记录
     */
    function loadFromStorage() {
        var stored = _storage('records');
        if (stored && Array.isArray(stored)) {
            _records = stored;
        }
        _updatePagination();
    }

    /**
     * 初始化模块
     */
    function init() {
        loadFromStorage();

        // 自动清理过期记录
        if (_config.autoCleanup && _config.retentionDays > 0) {
            _cleanupExpiredRecords();
        }

        _emitEvent('initialized', { recordCount: _records.length });
    }

    /**
     * 配置模块选项
     * @param {Object} options - 配置项
     */
    function configure(options) {
        if (!options) return;
        if (options.storagePrefix !== undefined) _config.storagePrefix = options.storagePrefix;
        if (options.maxRecords !== undefined) _config.maxRecords = options.maxRecords;
        if (options.retentionDays !== undefined) _config.retentionDays = options.retentionDays;
        if (options.defaultPageSize !== undefined) {
            _config.defaultPageSize = options.defaultPageSize;
            _pagination.pageSize = options.defaultPageSize;
        }
        if (options.autoCleanup !== undefined) _config.autoCleanup = options.autoCleanup;
    }

    /**
     * 销毁模块，释放资源
     */
    function destroy() {
        _records = [];
        _listeners = {};
        _pagination = { currentPage: 1, pageSize: _config.defaultPageSize, totalItems: 0, totalPages: 0 };
    }

    // 自动初始化
    init();

    /* ======================== 公开 API ======================== */
    return {
        // 记录管理
        addRecord: addRecord,
        importRecords: importRecords,
        deleteRecord: deleteRecord,
        clearAll: clearAll,
        getAllRecords: getAllRecords,
        getRecordById: getRecordById,

        // 查询与筛选
        filterRecords: filterRecords,
        searchRecords: searchRecords,

        // 分页
        getPage: getPage,
        goToPage: goToPage,
        setPageSize: setPageSize,
        getPaginationInfo: getPaginationInfo,

        // 统计分析
        getStatistics: getStatistics,
        getScoreDistribution: getScoreDistribution,
        getTypeDistribution: getTypeDistribution,
        getMonthlyFrequency: getMonthlyFrequency,
        getWeeklyFrequency: getWeeklyFrequency,
        getBestCategory: getBestCategory,
        getWorstCategory: getWorstCategory,
        getImprovementTrend: getImprovementTrend,
        getScoreTrend: getScoreTrend,

        // 导出
        exportAsJson: exportAsJson,
        exportAsCsv: exportAsCsv,
        downloadExport: downloadExport,

        // DOM渲染
        renderDashboard: renderDashboard,
        renderHistoryList: renderHistoryList,

        // 事件
        on: on,
        off: off,

        // 配置与生命周期
        configure: configure,
        init: init,
        destroy: destroy,
        loadFromStorage: loadFromStorage
    };
})();
