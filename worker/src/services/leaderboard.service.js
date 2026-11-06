'use strict';

/* ===== LeaderboardService =====
 * 自 server/services/leaderboard.service.js + server/routes/leaderboard.js 移植
 * （Wave2-泳道⑤）。
 *
 * 归属说明（防重复搬运）：
 *   - server/services/leaderboard.service.js 的 getLeaderboard（game_history 聚合，
 *     旧栈 Block5 重写版）已由 Wave1-① 内联为 GameService.getLeaderboard
 *     （/api/games/leaderboard），此处不再复制。
 *   - 本文件承载 /api/leaderboard 的 XP 榜：daily_xp_records + user_profiles 聚合
 *     （server/routes/leaderboard.js GET / 的内联 SQL 收敛至此）与匿名开关
 *     （PUT /privacy）。响应键名/错误文案/状态码逐字对齐旧栈。
 *
 * 方言要点：
 *   - DATE_SUB(NOW(), INTERVAL n DAY) 不直译：periodStart 由 JS 计算（与旧栈
 *     setDate 逻辑逐字对齐）后绑参，WHERE d.date >= ?
 *   - accuracy 的整型除法陷阱：SQLite 里 SUM(correct)/SUM(questions) 是整数除法
 *     （3/7=0），MySQL 是小数除法——必须 * 100.0 先转浮点，否则 accuracy 恒 0
 *   - SUM()/COUNT() 聚合统一 Number() 强转（旧栈 mysql2 SUM 返回字符串拼接的教训；
 *     D1 原生返回数字，强转为双保险）
 *   - 旧栈 `rank` 列别名（反引号）在 SQLite 撞窗口函数关键字，改 rank_value，
 *     仅内部别名、不影响响应键
 *   - LIMIT ? 直接绑参（D1 原生支持，旧栈 mysql2 的 ER_WRONG_ARGUMENTS 缺陷不复存在）
 */

var VALID_TYPES = ['weekly', 'monthly', 'all_time'];

var LeaderboardService = {

  /**
   * XP 排行榜（GET /api/leaderboard?type=&limit=）
   * @param {Object} db - D1 shim
   * @param {number} userId - 当前用户
   * @param {Object} options - { type, limit }
   * @returns {Object} { type, leaders, myRank, isAnonymous } 或 { invalidType: true }
   */
  async getStudyLeaderboard(db, userId, options) {
    var type = options.type || 'weekly';
    var limit = parseInt(options.limit) || 50;
    if (limit > 100) limit = 100;
    // 旧栈无下界钳制：LIMIT 负数在 MySQL 直接报错，SQLite 语义是"无上限"（全量泄漏）。
    // 防御性钳到 1（同 notebook 移植先例），正常请求行为不变。
    if (limit < 1) limit = 1;

    if (VALID_TYPES.indexOf(type) === -1) {
      return { invalidType: true };
    }

    var periodStart;
    if (type === 'weekly') {
      var weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of this week
      periodStart = weekStart.toISOString().split('T')[0];
    } else if (type === 'monthly') {
      var monthStart = new Date();
      monthStart.setDate(1); // Start of this month
      periodStart = monthStart.toISOString().split('T')[0];
    } else {
      periodStart = '1970-01-01'; // All time
    }

    // 当前用户匿名偏好
    var userProfile = (await db.execute(
      'SELECT anonymous_leaderboard FROM user_profiles WHERE user_id = ?',
      [userId]
    ))[0];
    var isAnonymous = userProfile.length > 0 && !!userProfile[0].anonymous_leaderboard;

    // XP 聚合榜。注：correct/questions 先 *100.0（SQLite 整数除法陷阱，见头注释）
    var select =
      'SELECT u.id, u.username, p.nickname, p.avatar_emoji, p.anonymous_leaderboard, ' +
      'COALESCE(SUM(d.xp_earned), 0) as total_xp, ' +
      'COALESCE(SUM(d.questions), 0) as total_questions, ' +
      'CASE WHEN SUM(d.questions) > 0 THEN ROUND(COALESCE(SUM(d.correct), 0) * 100.0 / SUM(d.questions), 2) ELSE NULL END as accuracy ' +
      'FROM users u ' +
      'JOIN user_profiles p ON p.user_id = u.id ' +
      'LEFT JOIN daily_xp_records d ON d.user_id = u.id';
    var sql, params;
    if (type === 'all_time') {
      sql = select +
        ' GROUP BY u.id' +
        ' HAVING total_xp > 0' +
        ' ORDER BY total_xp DESC LIMIT ?';
      params = [limit];
    } else {
      sql = select + ' AND d.date >= ?' +
        ' GROUP BY u.id' +
        ' HAVING total_xp > 0' +
        ' ORDER BY total_xp DESC LIMIT ?';
      params = [periodStart, limit];
    }
    var leaders = (await db.execute(sql, params))[0];

    // 当前用户在榜内名次
    var currentUserRank = null;
    for (var i = 0; i < leaders.length; i++) {
      if (leaders[i].id === userId) {
        currentUserRank = i + 1;
        break;
      }
    }

    // 不在榜内且未匿名：按真实名次补算（COUNT(比我高的人)+1）
    if (!currentUserRank && !isAnonymous) {
      var myRank;
      if (type === 'all_time') {
        myRank = (await db.execute(
          'SELECT COUNT(*)+1 as rank_value FROM (' +
          'SELECT u.id, COALESCE(SUM(d.xp_earned), 0) as total_xp ' +
          'FROM users u ' +
          'LEFT JOIN daily_xp_records d ON d.user_id = u.id ' +
          'GROUP BY u.id HAVING total_xp > 0 AND total_xp > (' +
          'SELECT COALESCE(SUM(dx.xp_earned), 0) FROM daily_xp_records dx WHERE dx.user_id = ?)' +
          ') AS sub',
          [userId]
        ))[0];
      } else {
        myRank = (await db.execute(
          'SELECT COUNT(*)+1 as rank_value FROM (' +
          'SELECT u.id, COALESCE(SUM(d.xp_earned), 0) as total_xp ' +
          'FROM users u ' +
          'LEFT JOIN daily_xp_records d ON d.user_id = u.id AND d.date >= ? ' +
          'GROUP BY u.id HAVING total_xp > 0 AND total_xp > (' +
          'SELECT COALESCE(SUM(dx.xp_earned), 0) FROM daily_xp_records dx WHERE dx.user_id = ? AND dx.date >= ?)' +
          ') AS sub',
          [periodStart, userId, periodStart]
        ))[0];
      }
      currentUserRank = myRank[0] ? Number(myRank[0].rank_value) : null;
    }

    return {
      type: type,
      leaders: leaders.map(function(l, idx) {
        return {
          rank: idx + 1,
          userId: l.anonymous_leaderboard ? null : l.id,
          username: l.anonymous_leaderboard ? '匿名用户' : l.username,
          nickname: l.anonymous_leaderboard ? null : l.nickname,
          avatarEmoji: l.avatar_emoji,
          totalXP: Number(l.total_xp) || 0,
          questionsDone: Number(l.total_questions) || 0,
          accuracy: l.accuracy !== null && l.accuracy !== undefined ? parseFloat(l.accuracy) : null,
          isCurrentUser: l.id === userId
        };
      }),
      myRank: currentUserRank,
      isAnonymous: isAnonymous
    };
  },

  /**
   * 匿名开关（PUT /api/leaderboard/privacy，body { anonymous }）
   * @returns {Object} { message, anonymous }
   */
  async setAnonymous(db, userId, anonymous) {
    var val = anonymous ? 1 : 0;
    await db.execute(
      'UPDATE user_profiles SET anonymous_leaderboard = ? WHERE user_id = ?',
      [val, userId]
    );
    return { message: val ? '已开启匿名模式' : '已关闭匿名模式', anonymous: !!val };
  }
};

module.exports = LeaderboardService;
