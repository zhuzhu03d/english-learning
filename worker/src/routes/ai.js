'use strict';

/* ===== /api/ai 路由 =====
 * 自 server/routes/ai.js 移植：chat 代理（glm-4-flash）/ api-key 保存 / 状态查询。
 * 差异：encrypt/decrypt 异步 + keyHex 显式传参。
 *
 * 平台托管模式（用户价值加固 2026-11）：
 *   站长配置 secret PLATFORM_GLM_TOKEN（glm-4-flash 免费模型）后，
 *   未保存自有 key 的登录用户可直接用 AI，按日限额（PLATFORM_AI_DAILY_LIMIT，
 *   默认 20 次/日）记入 ai_usage 表防刷；有自有 key 的用户走 BYO、不占平台额度。
 *   优先级：用户自有 key > 平台 key。
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var { createRateLimiter } = require('../middleware/ratelimit');
var { encrypt, decrypt } = require('../utils/encryption');
var { todayUtc } = require('../utils/sqlite-date');

var router = new Hono();

/* ===== chat 限流（Block 12 落地）：10 次/分钟/用户（旧 aiLimiter 口径）=====
 * 挂在 authenticateToken 之后：键为 userId（未登录请求被 401 挡下、不占限流桶，
 * 也无法伪造 userId 挤占他人配额）。实现为内存固定窗口（每 isolate 一份），
 * Block 14 切官方 Rate Limiting binding（详见 middleware/ratelimit.js 选型注释）。 */
var aiChatLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  key: function(c) { return 'ai:user:' + c.get('userId'); },
  message: 'AI 请求过于频繁，请稍后再试'
});

var DEFAULT_DAILY_LIMIT = 20;

function platformLimit(c) {
  var n = parseInt(c.env.PLATFORM_AI_DAILY_LIMIT, 10);
  return isNaN(n) || n <= 0 ? DEFAULT_DAILY_LIMIT : n;
}

/* glm-4-flash 转发（平台 key 或用户 key 共用）。
 * 上游非 JSON 兜底：网关 HTML 错误页/截断响应会让 response.json() 抛 TypeError，
 * 包 catch 归一为 {error:{message:'上游服务响应异常'}} 形态的失败抛出，
 * 交由 handler 的转发段 try/catch 统一 502（不让解析错误冒泡成 500）。 */
async function forwardToGlm(apiKey, messages) {
  var response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey
    },
    body: JSON.stringify({ model: 'glm-4-flash', messages: messages })
  });
  try {
    return await response.json();
  } catch (parseErr) {
    var err = new Error('上游服务响应异常');
    err.normalized = { error: { message: '上游服务响应异常' } };
    throw err;
  }
}

function mapGlmError(data) {
  var errMsg = 'API 错误';
  if (data.error.code === '1001' || data.error.code === '1211') errMsg = 'API Key 无效，请检查设置';
  else if (data.error.code === '1301') errMsg = '请求过于频繁';
  else if (data.error.message) errMsg = data.error.message;
  return errMsg;
}

/* POST /api/ai/chat - GLM 代理（自有 key 优先，平台 key 兜底 + 日限额 + 分钟级限流） */
router.post('/chat', authenticateToken, aiChatLimiter, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var body = await c.req.json().catch(function() { return {}; });
  var messages = body.messages;
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return c.json({ error: '请提供有效的消息内容' }, 400);
  }

  var profiles = await db.execute('SELECT glm_api_key_enc FROM user_profiles WHERE user_id = ?', [userId]);
  var ownEnc = profiles[0][0] && profiles[0][0].glm_api_key_enc;

  var apiKey = null;
  var usingPlatform = false;

  if (ownEnc) {
    apiKey = await decrypt(ownEnc, c.env.AES_ENCRYPTION_KEY);
    if (!apiKey) {
      // 自有 key 损坏时降级到平台 key（若有），而不是直接卡死
      ownEnc = null;
    }
  }

  if (!apiKey) {
    if (!c.env.PLATFORM_GLM_TOKEN) {
      return c.json(ownEnc
        ? { error: 'API Key 解密失败，请重新保存' }
        : { error: '请先在设置中保存 API Key' }, 400);
    }
    // 平台额度检查（原子 upsert + 条件判满）
    var today = todayUtc();
    var limit = platformLimit(c);
    var upsert = await db.execute(
      'INSERT INTO ai_usage (user_id, date, used) VALUES (?, ?, 1) ' +
      'ON CONFLICT(user_id, date) DO UPDATE SET used = used + 1 ' +
      'WHERE used < ?',
      [userId, today, limit]
    );
    if (upsert[0].affectedRows === 0) {
      return c.json({ error: '今日免费 AI 额度已用完（每日 ' + limit + ' 次），明天再来或使用自己的 API Key' }, 429);
    }
    apiKey = c.env.PLATFORM_GLM_TOKEN;
    usingPlatform = true;
  }

  // 转发段整体 try/catch：fetch 网络失败、上游非 JSON（forwardToGlm 已归一化的
  // {error:{message:'上游服务响应异常'}}）统一 502，不冒泡成 500。
  // 平台额度不因上游失败被占用：回退计数（尽力而为，失败不影响 502 语义）
  var data;
  try {
    data = await forwardToGlm(apiKey, messages);
  } catch (fwdErr) {
    console.error('[ai] GLM 转发失败:', fwdErr && fwdErr.message);
    if (usingPlatform) {
      await db.execute(
        'UPDATE ai_usage SET used = MAX(used - 1, 0) WHERE user_id = ? AND date = ?',
        [userId, todayUtc()]
      ).catch(function() {});
    }
    return c.json({ error: 'AI 服务暂时不可用，请稍后再试' }, 502);
  }

  // 平台 key 调用失败不消耗额度：回退计数（尽力而为，失败不影响主流程语义）
  if (data.error && usingPlatform) {
    await db.execute(
      'UPDATE ai_usage SET used = MAX(used - 1, 0) WHERE user_id = ? AND date = ?',
      [userId, todayUtc()]
    ).catch(function() {});
  }

  if (data.error) {
    return c.json({ error: mapGlmError(data) }, 400);
  }

  return c.json({
    content: data.choices && data.choices[0] ? data.choices[0].message.content : ''
  });
});

/* PUT /api/ai/api-key */
router.put('/api-key', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var body = await c.req.json().catch(function() { return {}; });
  var apiKey = (body.apiKey || '').trim();
  if (!apiKey) {
    return c.json({ error: '请输入 API Key' }, 400);
  }

  var encrypted = await encrypt(apiKey, c.env.AES_ENCRYPTION_KEY);
  await db.execute(
    'INSERT INTO user_profiles (user_id, glm_api_key_enc) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET glm_api_key_enc = excluded.glm_api_key_enc',
    [userId, encrypted]
  );

  return c.json({ message: 'API Key 已安全保存' });
});

/* GET /api/ai/api-key-status
 * 契约扩展（向后兼容）：保留 hasKey；新增 platformAvailable/dailyLimit/usedToday，
 * 前端据此展示"平台免费额度"提示。 */
router.get('/api-key-status', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var profiles = await db.execute('SELECT glm_api_key_enc FROM user_profiles WHERE user_id = ?', [userId]);
  var hasKey = profiles[0][0] && !!profiles[0][0].glm_api_key_enc;

  var platformAvailable = !!c.env.PLATFORM_GLM_TOKEN;
  var result = { hasKey: hasKey };

  if (platformAvailable) {
    var limit = platformLimit(c);
    var usage = await db.execute('SELECT used FROM ai_usage WHERE user_id = ? AND date = ?', [userId, todayUtc()]);
    result.platformAvailable = true;
    result.dailyLimit = limit;
    result.usedToday = usage[0].length ? usage[0][0].used : 0;
  }

  return c.json(result);
});

module.exports = router;
