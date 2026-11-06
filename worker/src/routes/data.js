'use strict';

/* ===== /api/data 路由 =====
 * 自 server/routes/data.js 移植：export / import / reset / migrate。
 * import 与 migrate 的入库语义差异见 services/state-writer.js。
 * AES 密钥从 env 取（Workers 无启动校验钩子，migrate 路径在此校验）。
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var { overwriteState, migrateState } = require('../services/state-writer');
var { encrypt } = require('../utils/encryption');
var { todayUtc } = require('../utils/sqlite-date');

var router = new Hono();

/* GET /api/data/export */
router.get('/export', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var StateService = require('../services/state.service');
  var exportData = await StateService.assembleState(db, userId);

  c.header('Content-Disposition', 'attachment; filename="english_learn_data_' + todayUtc() + '.json"');
  return c.json(exportData);
});

/* POST /api/data/import */
router.post('/import', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var s = await c.req.json().catch(function() { return null; });
  if (!s || typeof s !== 'object') {
    return c.json({ error: '无效的数据格式' }, 400);
  }
  await overwriteState(db, userId, s, { withIdentity: false });
  return c.json({ success: true, message: '数据导入成功' });
});

/* DELETE /api/data/reset —— 单次 batch 原子执行（10 条语句） */
router.delete('/reset', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var d1 = db.d1;
  await d1.batch([
    d1.prepare('DELETE FROM question_records WHERE user_id = ?').bind(userId),
    d1.prepare('DELETE FROM learned_words WHERE user_id = ?').bind(userId),
    d1.prepare('DELETE FROM study_days WHERE user_id = ?').bind(userId),
    d1.prepare('DELETE FROM games_played WHERE user_id = ?').bind(userId),
    d1.prepare('DELETE FROM achievements_unlocked WHERE user_id = ?').bind(userId),
    d1.prepare('DELETE FROM vocab_stats WHERE user_id = ?').bind(userId),
    d1.prepare('DELETE FROM grammar_stats WHERE user_id = ?').bind(userId),
    d1.prepare('DELETE FROM category_stats WHERE user_id = ?').bind(userId),
    d1.prepare('DELETE FROM test_scores WHERE user_id = ?').bind(userId),
    d1.prepare("UPDATE user_profiles SET xp=0, level=1, streak=0, last_study_date=NULL, daily_xp_earned=0, daily_goal=20, daily_word_goal=10, daily_date=NULL, dark_mode=0, animation_enabled=1, speech_rate=1.0, speech_accent='en-US', challenge_best=-1, challenge_last_date=NULL, test_level=NULL, glm_api_key_enc=NULL, data_version=2 WHERE user_id = ?").bind(userId)
  ]);
  return c.json({ success: true, message: '数据已重置' });
});

/* POST /api/data/migrate —— localStorage 一次性迁移（增量合并 + key 迁移） */
router.post('/migrate', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var localState = await c.req.json().catch(function() { return null; });
  if (!localState || typeof localState !== 'object') {
    return c.json({ error: '无效的迁移数据' }, 400);
  }

  // 已有数据则拒绝（一次性语义）
  var existing = await db.execute('SELECT xp FROM user_profiles WHERE user_id = ?', [userId]);
  if (existing[0].length > 0 && existing[0][0].xp > 0) {
    return c.json({ error: '服务器已有数据，无法重复迁移' }, 409);
  }

  // 审计 L2/Q9：'enc:' 前缀是旧版前端本地自加密产物，base64 解码失败则跳过
  var encryptedKey = null;
  if (localState.glmApiKey) {
    var rawKey = localState.glmApiKey;
    if (rawKey.startsWith && rawKey.startsWith('enc:')) {
      try {
        rawKey = atob(rawKey.substring(4));
      } catch (e) {
        console.warn('[data migrate] glm_api_key base64 decode failed, skipping:', e && e.message || e);
        rawKey = null;
      }
    }
    if (rawKey && rawKey.length > 5) {
      encryptedKey = await encrypt(rawKey, c.env.AES_ENCRYPTION_KEY);
    }
  }

  await migrateState(db, userId, localState, encryptedKey);
  return c.json({ success: true, message: '数据迁移成功' });
});

module.exports = router;
