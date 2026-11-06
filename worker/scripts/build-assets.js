'use strict';

/* ===== 静态资产白名单构建 =====
 * 只把前端资产复制到 worker/dist/，结构性杜绝 server/ 源码、.env、docs、
 * migrations、审计文档等随静态站点泄漏（旧审计 🟠-1 的关注点在新栈的解法）。
 * 白名单新增条目 = 显式决策，不做黑名单排除。
 */

var fs = require('fs');
var path = require('path');

var repoRoot = path.resolve(__dirname, '..', '..');
var dist = path.resolve(__dirname, '..', 'dist');

/* 顶层文件（vocabulary-data.js 确认为死文件未列入：index.html 不加载、
 * app.js:24 内嵌同名词库） */
var FILES = ['index.html', 'app.js', 'api.js', 'style.css', 'manifest.json', 'sw.js', 'sw-register.js'];
/* 整目录复制（前端脚本/样式/内容数据/模板/PWA 图标） */
var DIRS = ['js', 'css', 'data', 'templates', 'assets'];

function copyFile(src, dest) {
  fs.copyFileSync(src, dest);
  return 1;
}

function copyDir(src, dest) {
  var count = 0;
  fs.mkdirSync(dest, { recursive: true });
  fs.readdirSync(src).forEach(function(name) {
    var s = path.join(src, name);
    var d = path.join(dest, name);
    if (fs.statSync(s).isDirectory()) {
      count += copyDir(s, d);
    } else {
      count += copyFile(s, d);
    }
  });
  return count;
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

var total = 0;
FILES.forEach(function(f) {
  total += copyFile(path.join(repoRoot, f), path.join(dist, f));
});
DIRS.forEach(function(d) {
  total += copyDir(path.join(repoRoot, d), path.join(dist, d));
});
/* 静态资产响应头（CSP 对齐旧 helmet 指令） */
total += copyFile(path.join(__dirname, '..', '_headers'), path.join(dist, '_headers'));

/* 泄漏防御断言：dist 内禁止出现敏感路径（构建失败即退出非零） */
var forbidden = ['server', '.env', 'docs', 'migrations', 'e2e', '.git', 'gui-test-screenshots'];
var leaks = forbidden.filter(function(name) {
  return fs.existsSync(path.join(dist, name));
});
if (leaks.length) {
  console.error('FATAL: dist 中发现禁止条目:', leaks.join(', '));
  process.exit(1);
}

/* 逐文件累加体积（跨平台） */
function dirSize(p) {
  var sum = 0;
  if (!fs.existsSync(p)) return 0;
  fs.readdirSync(p).forEach(function(name) {
    var fp = path.join(p, name);
    var st = fs.statSync(fp);
    sum += st.isDirectory() ? dirSize(fp) : st.size;
  });
  return sum;
}
var sizeKb = Math.round(dirSize(dist) / 1024);

console.log('[build-assets] 完成: ' + total + ' 个文件, ' + sizeKb + ' KB → ' + dist);
console.log('[build-assets] 泄漏防御检查通过（' + forbidden.join(', ') + ' 均不存在）');
