/**
 * smoke-writing.js — writing 模块上线 E2E 冒烟（进程内起服）
 *
 * 对应 docs/plans/PLAN_20261015_writing-slice.md §9 冒烟清单 #1-#13（curl 版升级为
 * 进程内 HTTP，任何一项 FAIL 即 process.exit(1)）。§9 #14（seed 幂等重跑）属 seed 脚本
 * 门禁（npm run seed:writing 重复执行仍 topics: 20），不在本 HTTP 冒烟内。
 *
 * 前置（联调阶段执行）：cd server && npm run migrate && npm run seed:writing
 *   （起服自动 migrate，server.js:148-154；20 条题目需 seed 单独灌入）。
 * 运行：node scripts/smoke-writing.js
 *
 * 端口纪律：3000 有常驻开发服务器，绝不触碰——脚本开头先 dotenv 读 server/.env，
 * 随后强制覆盖 process.env.PORT='3117'（dotenv 不覆盖已设变量，此覆盖必生效），
 * 之后才 require('../server')（server.js 无导出，require 即完成校验+migrate+listen）。
 * 所有相对路径按 __dirname 定位（world 执行环境 cwd 为 server/，但不依赖 cwd）。
 * 测试用户为一次性账号（sw + 时间戳36进制，≤20 字符），不污染既有账号，
 * 也不受历史运行的数据量影响（history/stats 计数断言依赖全新用户）。
 */

'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
process.env.PORT = '3117';

var http = require('http');
require('../server'); // 进程内起服（dotenv 与 PORT 覆盖必须先于本行）

var BASE = 'http://127.0.0.1:' + process.env.PORT;
var USERNAME = 'sw' + Date.now().toString(36);
var PASSWORD = 'Smoke1234';
var UP_TIMEOUT_MS = 90000; // 起服含自动 migrate，给足窗口
var REQUEST_TIMEOUT_MS = 15000;

function sleep(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function request(method, path, body, token) {
  return new Promise(function (resolve, reject) {
    var payload = body === null || body === undefined ? null : JSON.stringify(body);
    var headers = { 'Content-Type': 'application/json' };
    if (payload) { headers['Content-Length'] = Buffer.byteLength(payload); }
    if (token) { headers['Authorization'] = 'Bearer ' + token; }

    var req = http.request(BASE + path, { method: method, headers: headers }, function (res) {
      var data = '';
      res.on('data', function (c) { data += c; });
      res.on('end', function () {
        var parsed = null;
        try { parsed = JSON.parse(data); } catch (e) { /* 非 JSON 响应保留原文 */ }
        resolve({ status: res.statusCode, body: parsed, raw: data });
      });
    });
    req.setTimeout(REQUEST_TIMEOUT_MS, function () {
      req.destroy(new Error('request timeout after ' + REQUEST_TIMEOUT_MS + 'ms: ' + method + ' ' + path));
    });
    req.on('error', reject);
    if (payload) { req.write(payload); }
    req.end();
  });
}

/** Poll until the in-process server answers any HTTP status (migrations may delay listen). */
async function waitUntilUp() {
  var deadline = Date.now() + UP_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      await request('GET', '/api/writing/topics', null, null); // 未带 token，任意状态码都算已起服
      return;
    } catch (err) {
      await sleep(500);
    }
  }
  throw new Error('server did not come up on ' + BASE + ' within ' + UP_TIMEOUT_MS + 'ms');
}

async function ensureUser() {
  var reg = await request('POST', '/api/auth/register', { username: USERNAME, password: PASSWORD }, null);
  if (reg.status === 200 && reg.body && reg.body.token) {
    console.log('[smoke] user registered: ' + USERNAME);
    return reg.body.token;
  }
  if (reg.status === 409) { // 用户名已存在（理论不可达，时间戳兜底）→ 登录
    var login = await request('POST', '/api/auth/login', { username: USERNAME, password: PASSWORD }, null);
    if (login.status === 200 && login.body && login.body.token) {
      console.log('[smoke] user logged in: ' + USERNAME);
      return login.body.token;
    }
    throw new Error('login fallback failed: ' + login.status + ' ' + login.raw);
  }
  throw new Error('register failed: ' + reg.status + ' ' + reg.raw);
}

// ---- PASS/FAIL 矩阵 ----

var results = [];

function record(no, desc, pass, detail) {
  results.push({ no: no, desc: desc, pass: pass });
  var label = '#' + no + ' ' + desc;
  while (label.length < 62) { label += ' '; }
  console.log('[smoke] ' + label + (pass ? 'PASS' : 'FAIL'));
  if (!pass && detail) {
    console.log('[smoke]        ↳ ' + detail);
  }
}

function excerpt(resp) {
  return 'status=' + resp.status + ' body=' + String(resp.raw || '').slice(0, 300);
}

/** Build a content string with at least `minWords` words (generic A2-level sentences). */
function buildContent(minWords) {
  var sentence = 'I like reading books because they help me learn new things and understand the world better. ';
  var text = '';
  while (text.split(/\s+/).filter(function (w) { return w.length > 0; }).length < minWords) {
    text += sentence;
  }
  return text.trim();
}

async function main() {
  console.log('[smoke] === writing E2E smoke on port ' + process.env.PORT + ' ===');
  await waitUntilUp();
  var token = await ensureUser();

  // #1 GET /topics — 200、20 条、pagination.total=20、连打两次顺序一致（无 RAND）
  var r1a = await request('GET', '/api/writing/topics', null, token);
  var r1b = await request('GET', '/api/writing/topics', null, token);
  var ok1 = r1a.status === 200 && r1a.body && Array.isArray(r1a.body.topics) &&
    r1a.body.topics.length === 20 &&
    r1a.body.pagination && r1a.body.pagination.total === 20 &&
    JSON.stringify(r1a.body) === JSON.stringify(r1b.body);
  record(1, 'GET /topics: 200, 20 topics, total=20, stable order', ok1, excerpt(r1a));

  // 后续用例的 topicId 取列表首条真实 id——seed 为先 DELETE 再 INSERT，AUTO_INCREMENT
  // 不归零，重复 seed 后 id 不从 1 起，硬编码 1 会踩 404（非模块缺陷）。
  var topicId = (ok1 && r1a.body.topics[0] && r1a.body.topics[0].id) || null;

  // #2 GET /topics?level=beginner — A1+A2 各 5 共 10 条
  var r2 = await request('GET', '/api/writing/topics?level=beginner', null, token);
  var ok2 = r2.status === 200 && r2.body && Array.isArray(r2.body.topics) && r2.body.topics.length === 10;
  record(2, 'GET /topics?level=beginner: 10 topics', ok2, excerpt(r2));

  // #3 GET /topics/<真实首条 id> 含 sample_essay；/topics/99999 → 404 {error}
  var r3 = topicId ? await request('GET', '/api/writing/topics/' + topicId, null, token)
    : { status: 0, raw: 'skipped: no topicId from #1' };
  var r3n = await request('GET', '/api/writing/topics/99999', null, token);
  var ok3 = topicId !== null && r3.status === 200 && r3.body && !!r3.body.sample_essay &&
    r3n.status === 404 && r3n.body && !!r3n.body.error;
  record(3, 'GET /topics/:id: sample_essay; /topics/99999: 404', ok3,
    topicId === null ? 'skipped (no topicId)' : excerpt(r3.status !== 200 ? r3 : r3n));
  var topicMin = (r3.body && r3.body.word_limit_min) || 50;
  var topicMax = (r3.body && r3.body.word_limit_max) || 200;
  var essayWords = Math.min(topicMax, Math.max(topicMin + 10, 60));
  var essayContent = buildContent(essayWords);

  // #4 POST /submit（自动评估）— 201、essayId 数字、status=evaluated、score∈0-100、四维、xpEarned>0
  var r4 = await request('POST', '/api/writing/submit', {
    topicId: topicId, title: 'smoke evaluated essay', content: essayContent, timeSpent: 120, type: 'essay'
  }, token);
  var dims = r4.body && r4.body.evaluation && r4.body.evaluation.dimensions || {};
  var ok4 = r4.status === 201 && r4.body && typeof r4.body.essayId === 'number' &&
    r4.body.status === 'evaluated' &&
    typeof r4.body.score === 'number' && r4.body.score >= 0 && r4.body.score <= 100 &&
    ['grammar', 'vocabulary', 'content', 'structure'].every(function (k) {
      return Object.prototype.hasOwnProperty.call(dims, k);
    }) &&
    typeof r4.body.xpEarned === 'number' && r4.body.xpEarned > 0;
  record(4, 'POST /submit: 201, evaluated, score 0-100, 4 dims, xp>0', ok4, excerpt(r4));
  var essayId1 = ok4 ? r4.body.essayId : null;

  // #5 POST /submit + autoEvaluate:false — 201、status=submitted、evaluation=null
  var r5 = await request('POST', '/api/writing/submit', {
    topicId: topicId, title: 'smoke raw essay', content: essayContent, timeSpent: 60, autoEvaluate: false
  }, token);
  var ok5 = r5.status === 201 && r5.body && typeof r5.body.essayId === 'number' &&
    r5.body.status === 'submitted' && r5.body.evaluation === null;
  record(5, 'POST /submit autoEvaluate=false: 201, submitted, eval null', ok5, excerpt(r5));

  // #6 POST /submit content=short → 400 {error 含 20 字符文案}；topicId=99999 → 404
  var r6 = await request('POST', '/api/writing/submit', { topicId: topicId, content: 'short' }, token);
  var r6n = await request('POST', '/api/writing/submit', { topicId: 99999, content: essayContent }, token);
  var ok6 = r6.status === 400 && r6.body && String(r6.body.error).indexOf('20') !== -1 &&
    r6n.status === 404;
  record(6, 'POST /submit short: 400; topicId=99999: 404', ok6, excerpt(r6.status !== 400 ? r6 : r6n));

  // #7 POST /evaluate — 200 {success, evaluation, textAnalysis, estimatedCEFR}
  var evalBody = { text: 'Learning a language takes time. However, daily practice makes progress possible for everyone who keeps going.' };
  var r7 = await request('POST', '/api/writing/evaluate', evalBody, token);
  var ok7 = r7.status === 200 && r7.body && r7.body.success === true &&
    !!r7.body.evaluation && !!r7.body.textAnalysis && typeof r7.body.estimatedCEFR === 'string';
  record(7, 'POST /evaluate: 200 {success, evaluation, textAnalysis, estimatedCEFR}', ok7, excerpt(r7));

  // #8 POST /ai-correct — 与 #7 同形（键集一致）
  var r8 = await request('POST', '/api/writing/ai-correct', evalBody, token);
  var keys7 = r7.body ? Object.keys(r7.body).sort().join(',') : '';
  var keys8 = r8.body ? Object.keys(r8.body).sort().join(',') : '';
  var ok8 = r8.status === 200 && r8.body && r8.body.success === true && keys7 === keys8 && keys7 !== '';
  record(8, 'POST /ai-correct: same shape as /evaluate', ok8, excerpt(r8));

  // #9 POST /analyze — 200（既有唯一可用端点回归不破）
  var r9 = await request('POST', '/api/writing/analyze', { text: 'Reading books every day improves vocabulary and thinking skills.' }, token);
  var ok9 = r9.status === 200 && r9.body && r9.body.success === true &&
    !!r9.body.analysis && !!r9.body.complexityMarkers && Array.isArray(r9.body.topVocabulary);
  record(9, 'POST /analyze: 200 (legacy endpoint regression)', ok9, excerpt(r9));

  // #10 GET /history — 200、2 笔、无 content 大字段
  var r10 = await request('GET', '/api/writing/history', null, token);
  var ok10 = r10.status === 200 && r10.body && Array.isArray(r10.body.essays) &&
    r10.body.essays.length === 2 &&
    r10.body.essays.every(function (e) { return !Object.prototype.hasOwnProperty.call(e, 'content'); });
  record(10, 'GET /history: 2 essays, no content field', ok10, excerpt(r10));

  // #11 GET /history/<essayId> 含评价列；/history/99999 → 404
  var r11 = essayId1 ? await request('GET', '/api/writing/history/' + essayId1, null, token)
    : { status: 0, raw: 'skipped: no essayId from #4' };
  var r11n = await request('GET', '/api/writing/history/99999', null, token);
  var ok11 = essayId1 !== null && r11.status === 200 && r11.body && r11.body.score !== null &&
    r11n.status === 404;
  record(11, 'GET /history/:id: 200 with score; /history/99999: 404', ok11,
    essayId1 === null ? 'skipped (no essayId)' : excerpt(r11.status !== 200 ? r11 : r11n));

  // #12 GET /stats — 200、totalEssays=2、evaluatedCount=1、cefrDistribution 非空数组
  // （COUNT/SUM 聚合 mysql2 以字符串下发，按数值语义断言，不钉 JS 类型）
  var r12 = await request('GET', '/api/writing/stats', null, token);
  var ok12 = r12.status === 200 && r12.body && Number(r12.body.totalEssays) === 2 &&
    Number(r12.body.evaluatedCount) === 1 &&
    Array.isArray(r12.body.cefrDistribution) && r12.body.cefrDistribution.length > 0;
  record(12, 'GET /stats: totalEssays=2, evaluatedCount=1, cefr non-empty', ok12, excerpt(r12));

  // #13 GET /templates — 404（端点砍除后 404 而非 500）
  var r13 = await request('GET', '/api/writing/templates', null, token);
  var ok13 = r13.status === 404;
  record(13, 'GET /templates: 404 (endpoint removed, not 500)', ok13, excerpt(r13));

  // ---- 汇总 ----
  var failed = results.filter(function (r) { return !r.pass; });
  console.log('[smoke] === ' + (results.length - failed.length) + '/' + results.length + ' PASS' +
    (failed.length ? ' — FAILED: #' + failed.map(function (r) { return r.no; }).join(', #') : '') + ' ===');
  process.exit(failed.length ? 1 : 0);
}

main().catch(function (err) {
  console.error('[smoke] fatal:', err && err.message ? err.message : err);
  process.exit(1);
});
