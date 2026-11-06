'use strict';

/* ===== /api/ai 路由 =====
 * 自 server/routes/ai.js 移植：chat 代理（glm-4-flash）/ api-key 保存 / 状态查询。
 * 差异：encrypt/decrypt 异步 + keyHex 显式传参；aiLimiter（10 req/min）
 * 归 Block 12 Workers Rate Limiting binding。
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var { encrypt, decrypt } = require('../utils/encryption');

var router = new Hono();

/* POST /api/ai/chat - GLM 代理 */
router.post('/chat', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var body = await c.req.json().catch(function() { return {}; });
  var messages = body.messages;
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return c.json({ error: '请提供有效的消息内容' }, 400);
  }

  var profiles = await db.execute('SELECT glm_api_key_enc FROM user_profiles WHERE user_id = ?', [userId]);
  if (!profiles[0][0] || !profiles[0][0].glm_api_key_enc) {
    return c.json({ error: '请先在设置中保存 API Key' }, 400);
  }

  var apiKey = await decrypt(profiles[0][0].glm_api_key_enc, c.env.AES_ENCRYPTION_KEY);
  if (!apiKey) {
    return c.json({ error: 'API Key 解密失败，请重新保存' }, 400);
  }

  var response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey
    },
    body: JSON.stringify({ model: 'glm-4-flash', messages: messages })
  });

  var data = await response.json();

  if (data.error) {
    var errMsg = 'API 错误';
    if (data.error.code === '1001' || data.error.code === '1211') errMsg = 'API Key 无效，请检查设置';
    else if (data.error.code === '1301') errMsg = '请求过于频繁';
    else if (data.error.message) errMsg = data.error.message;
    return c.json({ error: errMsg }, 400);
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

/* GET /api/ai/api-key-status */
router.get('/api-key-status', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var profiles = await db.execute('SELECT glm_api_key_enc FROM user_profiles WHERE user_id = ?', [userId]);
  var hasKey = profiles[0][0] && !!profiles[0][0].glm_api_key_enc;
  return c.json({ hasKey: hasKey });
});

module.exports = router;
