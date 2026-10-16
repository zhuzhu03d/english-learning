/**
 * 审计 🟠-1 / 🟠-2 回归：server.js 应用层加固（黑盒，真实服务器子进程）。
 *
 * server.js 被 require 时即校验配置并启动监听（scripts/smoke-writing.js 依赖此行为，
 * 不能为测试加 require.main 守卫），故本文件以子进程拉起真实服务器做 HTTP 验证：
 *   - 🟠-1 根 static 前置封锁中间件：/server/ /docs/ /tests/ /scripts/ node_modules、
 *     点文件（.git/.env/.zcode）、源码类扩展名（.md/.py/.sql/.log/.json 等）、
 *     URL 编码（%2e%2e / %252e 双重编码 / %2F 分隔符 / 大小写）绕过 → 一律 404
 *   - 前端资产保持可访问：/、index.html、app.js、api.js、style.css、vocab-data.js、
 *     css/、js/、data/、templates/ 下真实文件 → 200
 *   - 已挂载的 /api/*（JSON 404 兜底）与 /uploads/*（头像直出）不受影响
 *   - SPA fallback：未知客户端路由仍回 index.html
 *   - 🟠-2 响应头含 Content-Security-Policy（script-src 'self'，不含 script 级 unsafe-inline）
 *
 * DB_AUTO_MIGRATE=false 跳过迁移，全程不触碰数据库。
 */
var child_process = require('child_process');
var fs = require('fs');
var path = require('path');
var request = require('supertest');

var PORT = 31000 + Math.floor(Math.random() * 20000);
var BASE = 'http://127.0.0.1:' + PORT;
var child = null;

beforeAll(function (done) {
  child = child_process.spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    cwd: path.join(__dirname, '..'),
    env: Object.assign({}, process.env, {
      PORT: String(PORT),
      NODE_ENV: 'test',
      DB_AUTO_MIGRATE: 'false',
      // 防御性兜底：即使本机无 server/.env 也能通过启动校验（避开已知占位符值）
      JWT_SECRET: 'test-only-jwt-secret-0123456789abcdef0123456789abcdef',
      AES_ENCRYPTION_KEY: 'fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210'
    }),
    stdio: ['ignore', 'pipe', 'pipe']
  });

  var ready = false;
  var output = '';
  function onChunk(chunk) {
    output += chunk.toString();
    if (!ready && output.indexOf('English Learning Server running') !== -1) {
      ready = true;
      done();
    }
  }
  child.stdout.on('data', onChunk);
  child.stderr.on('data', onChunk);
  child.on('exit', function (code) {
    if (!ready) {
      ready = true;
      done(new Error('server exited before ready (code=' + code + '): ' + output));
    }
  });
}, 60000);

afterAll(function () {
  if (child) child.kill();
});

describe('🟠-1 根 static 封锁：非前端资产一律 404', function () {
  var blocked = [
    ['/server/server.js', '后端源码'],
    ['/server/logs/requests.log', '请求日志'],
    ['/server/migrations/001_init.sql', '库表结构'],
    ['/server/jest-result.json', '测试产物'],
    ['/server/uploads/avatars/46-1792164875261-272321432.png', '/server/uploads 二次暴露'],
    ['/docs/audits/AUDIT_20261016_security.md', '审计文档'],
    ['/tests/frontend-tests.js', '根目录测试'],
    ['/scripts/x.sh', '根目录脚本'],
    ['/.git/config', 'git 元数据'],
    ['/.zcode/settings.json', '本地工具配置'],
    ['/.github/workflows/ci.yml', 'CI 配置'],
    ['/.env', '环境变量'],
    ['/node_modules/express/package.json', '依赖'],
    ['/package.json', '根级 package.json'],
    ['/PROGRESS.md', '根级 markdown'],
    ['/extract_words.py', '根级 python 脚本']
  ];
  blocked.forEach(function (pair) {
    it('GET ' + pair[0] + ' → 404（' + pair[1] + '）', function () {
      return request(BASE).get(pair[0]).expect(404);
    });
  });

  it('GET /%2e%2e/server/server.js → 404（URL 编码穿越）', function () {
    return request(BASE).get('/%2e%2e/server/server.js').expect(404);
  });

  it('GET /%252e%252e/server/server.js → 404（双重编码穿越）', function () {
    return request(BASE).get('/%252e%252e/server/server.js').expect(404);
  });

  it('GET /server%2Fserver.js → 404（编码分隔符）', function () {
    return request(BASE).get('/server%2Fserver.js').expect(404);
  });

  it('GET /SERVER/server.js → 404（大小写归一，Windows FS 大小写不敏感）', function () {
    return request(BASE).get('/SERVER/server.js').expect(404);
  });

  it('GET /uploads/../server/server.js → 404（穿越段）', function () {
    return request(BASE).get('/uploads/../server/server.js').expect(404);
  });
});

describe('🟠-1 根 static 封锁：前端资产保持可访问', function () {
  var allowed = [
    ['/', /text\/html/],
    ['/index.html', /text\/html/],
    ['/app.js', /javascript/],
    ['/api.js', /javascript/],
    ['/vocab-data.js', /javascript/],
    ['/js/core/storage.js', /javascript/],
    ['/data/vocabulary/beginner-a1.js', /javascript/],
    ['/style.css', /css/],
    ['/css/base/reset.css', /css/],
    ['/templates/auth/login.html', /text\/html/]
  ];
  allowed.forEach(function (pair) {
    it('GET ' + pair[0] + ' → 200', function () {
      return request(BASE).get(pair[0]).expect(200).expect('Content-Type', pair[1]);
    });
  });

  it('SPA fallback：未知客户端路由 → 200 text/html（index.html）', function () {
    return request(BASE).get('/some-client-route').expect(200).expect('Content-Type', /text\/html/);
  });
});

describe('🟠-1 已挂载端点不受封锁中间件影响', function () {
  it('GET /api/nonexistent → 404 JSON（API 兜底 404 而非封锁）', function () {
    return request(BASE)
      .get('/api/nonexistent')
      .expect(404)
      .expect(function (res) {
        if (!res.body || res.body.error !== 'API not found') {
          throw new Error('expected API 404 body, got: ' + JSON.stringify(res.body));
        }
      });
  });

  it('GET /uploads/avatars/<现存文件> → 200（uploads 挂载先于封锁中间件）', function () {
    var dir = path.join(__dirname, '..', 'uploads', 'avatars');
    var files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(function (f) {
      return /\.(png|jpg|jpeg|gif|webp)$/i.test(f);
    }) : [];
    if (files.length === 0) {
      // 本地无头像文件时跳过（不因 FS 状态挂 CI）
      return Promise.resolve();
    }
    return request(BASE).get('/uploads/avatars/' + encodeURIComponent(files[0])).expect(200);
  });
});

describe('🟠-2 CSP 已启用', function () {
  it('GET / 响应头含 Content-Security-Policy 且策略正确', function () {
    return request(BASE).get('/').expect(200).expect(function (res) {
      var csp = res.headers['content-security-policy'];
      if (!csp) throw new Error('missing Content-Security-Policy header');
      var must = [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "connect-src 'self' https://open.bigmodel.cn",
        "media-src 'self' blob:",
        "font-src 'self' data:"
      ];
      must.forEach(function (frag) {
        if (csp.indexOf(frag) === -1) throw new Error('CSP missing: ' + frag + ' | got: ' + csp);
      });
      if (/script-src[^;]*'unsafe-inline'/.test(csp)) {
        throw new Error('script-src must not allow unsafe-inline, got: ' + csp);
      }
    });
  });
});
