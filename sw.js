/* ===== Service Worker：离线学习壳 =====
 * 用户价值（2026-11）：学习数据本就在 localStorage（离线优先），
 * 此前页面壳仍需联网；有了 SW，地铁/飞行模式下可完整学习，
 * 国内网络二次加载走本地缓存。
 *
 * 策略：
 *   - /api/* 永远直连（数据实时性 + 游客/登录态判断在服务端）
 *   - 静态资产（js/css/data/assets/templates）：缓存优先 + 后台更新（stale-while-revalidate）
 *   - 页面导航：网络优先，失败回退缓存壳（保证更新可达 + 离线可用）
 * 注意：保持 ES5 风格与仓库约定一致（root .eslintrc ecmaVersion 5）。
 */

/* CACHE_NAME 版本号构建时自动注入：@VERSION@ 由 worker/scripts/build-assets.js
 * 在压缩后替换为"dist 关键资产内容 sha256 前 8 位"，改任何被缓存资产都自动
 * 换新缓存名，无需手工 bump（源文件里的占位符永远保持原样，勿手工替换）。 */
var CACHE_NAME = 'learnenglish-@VERSION@';
var PRECACHE = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/api.js',
  '/manifest.json'
];

/* 安装：预缓存核心壳 */
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(PRECACHE);
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

/* 激活：清理旧版本缓存 */
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(names) {
      var stale = names.filter(function(n) { return n !== CACHE_NAME; });
      return Promise.all(stale.map(function(n) { return caches.delete(n); }));
    }).then(function() {
      return self.clients.claim();
    })
  );
});

/* 缓存命中回源更新：SWR 的后台刷新 */
function refreshCache(request, cache) {
  fetch(request).then(function(response) {
    if (response && response.status === 200 && response.type === 'basic') {
      cache.put(request, response.clone());
    }
  }).catch(function() { /* 离线时静默 */ });
}

self.addEventListener('fetch', function(event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 智谱直连等跨域不拦
  if (url.pathname.indexOf('/api/') === 0) return; // API 永远直连

  // 页面导航：网络优先，离线回退壳
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function(response) {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function(cache) { cache.put('/', copy); }).catch(function() {});
        return response;
      }).catch(function() {
        return caches.match('/').then(function(cached) {
          return cached || caches.match('/index.html');
        });
      })
    );
    return;
  }

  // 静态资产：缓存优先 + 后台更新
  event.respondWith(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.match(req).then(function(cached) {
        var network = fetch(req).then(function(response) {
          if (response && response.status === 200 && response.type === 'basic') {
            cache.put(req, response.clone());
          }
          return response;
        }).catch(function() { return null; });
        // 命中缓存立即返回，同时后台刷新；未命中等网络
        if (cached) {
          event.waitUntil(refreshCache(req, cache));
          return cached;
        }
        return network.then(function(response) {
          return response || new Response('离线且未缓存', { status: 503, statusText: 'Offline' });
        });
      });
    })
  );
});
