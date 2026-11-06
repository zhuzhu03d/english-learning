/* Service Worker 注册（外链文件：CSP script-src 'self' 禁内联）。
 * 仅 https 或 localhost 注册；失败静默（不影响页面功能）。 */
(function() {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  var secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!secure) return;
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('/sw.js').catch(function() { /* 静默 */ });
  });
})();
