/**
 * XpService — 统一 XP 奖励逻辑，消除全仓 15+ 处重复的 UPDATE user_profiles SET xp SQL。
 * 审计 Q2：原代码 9 个文件各写一遍 XP award，任何改动（加事务/记日志/加上限）必遗漏。
 *
 * 所有原本写 `UPDATE user_profiles SET xp = COALESCE(xp,0)+?, daily_xp_earned=COALESCE(daily_xp_earned,0)+? WHERE user_id=?`
 * 的地方都应改用 XpService.award(userId, amount)。
 */
var pool = require('../config/database');

var XpService = {
  /**
   * 给用户增加 XP（含 daily_xp_earned）。
   * @param {number} userId
   * @param {number} amount - XP 数量（正数）
   * @returns {Promise<Object>} { success, awarded }
   */
  async award(userId, amount) {
    if (!userId || !amount || amount <= 0) return { success: false, awarded: 0 };
    try {
      await pool.execute(
        'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?',
        [amount, amount, userId]
      );
      return { success: true, awarded: amount };
    } catch (err) {
      console.error('XpService.award error:', err.message);
      return { success: false, awarded: 0 };
    }
  }
};

module.exports = XpService;
