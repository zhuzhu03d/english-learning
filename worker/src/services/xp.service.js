'use strict';

/* XpService — 统一 XP 奖励逻辑（自 server/services/xp.service.js 移植）。
 * 审计 Q2：所有 XP 发放必须走这里，禁止散写 UPDATE user_profiles SET xp。
 * 差异：db 依赖注入；SQL 无方言差异（COALESCE 两栈通用）。
 * 依赖方：vocabulary/games/grammar/reading/listening/writing/srs 等泳道。 */

var XpService = {
  /**
   * 给用户增加 XP（含 daily_xp_earned）。
   * @param {Object} db - D1 shim（createDb 产物）
   * @param {number} userId
   * @param {number} amount - XP 数量（正数）
   * @returns {Promise<Object>} { success, awarded }
   */
  async award(db, userId, amount) {
    if (!userId || !amount || amount <= 0) return { success: false, awarded: 0 };
    try {
      await db.execute(
        'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?',
        [amount, amount, userId]
      );
      return { success: true, awarded: amount };
    } catch (err) {
      console.error('XpService.award error:', err && err.message || err);
      return { success: false, awarded: 0 };
    }
  }
};

module.exports = XpService;
