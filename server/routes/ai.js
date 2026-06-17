var express = require('express');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');
var { encrypt, decrypt } = require('../utils/encryption');
var rateLimit = require('express-rate-limit');

var router = express.Router();

// AI rate limit: 10 requests per minute
var aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'AI 请求过于频繁，请稍后再试' }
});

// POST /api/ai/chat - Proxy GLM API calls
router.post('/chat', authenticateToken, aiLimiter, async function(req, res, next) {
  try {
    var messages = req.body.messages;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: '请提供有效的消息内容' });
    }

    // Get encrypted API key from database
    var [profiles] = await pool.execute('SELECT glm_api_key_enc FROM user_profiles WHERE user_id = ?', [req.userId]);
    if (!profiles[0] || !profiles[0].glm_api_key_enc) {
      return res.status(400).json({ error: '请先在设置中保存 API Key' });
    }

    var apiKey = decrypt(profiles[0].glm_api_key_enc);
    if (!apiKey) {
      return res.status(400).json({ error: 'API Key 解密失败，请重新保存' });
    }

    // Forward to GLM API
    var fetch = (await import('node-fetch')).default;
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
      return res.status(400).json({ error: errMsg });
    }

    res.json({
      content: data.choices && data.choices[0] ? data.choices[0].message.content : ''
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/ai/api-key - Save API key (encrypted)
router.put('/api-key', authenticateToken, async function(req, res, next) {
  try {
    var apiKey = (req.body.apiKey || '').trim();
    if (!apiKey) {
      return res.status(400).json({ error: '请输入 API Key' });
    }

    var encrypted = encrypt(apiKey);
    await pool.execute(
      'INSERT INTO user_profiles (user_id, glm_api_key_enc) VALUES (?, ?) ON DUPLICATE KEY UPDATE glm_api_key_enc = ?',
      [req.userId, encrypted, encrypted]
    );

    res.json({ message: 'API Key 已安全保存' });
  } catch (err) {
    next(err);
  }
});

// GET /api/ai/api-key-status - Check if API key is set
router.get('/api-key-status', authenticateToken, async function(req, res, next) {
  try {
    var [profiles] = await pool.execute('SELECT glm_api_key_enc FROM user_profiles WHERE user_id = ?', [req.userId]);
    var hasKey = profiles[0] && !!profiles[0].glm_api_key_enc;
    res.json({ hasKey: hasKey });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
