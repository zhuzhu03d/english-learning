'use strict';

/* ===== 静态资产白名单构建 =====
 * 只把前端资产复制到 worker/dist/，结构性杜绝 server/ 源码、.env、docs、
 * migrations、审计文档等随静态站点泄漏（旧审计 🟠-1 的关注点在新栈的解法）。
 * 白名单新增条目 = 显式决策，不做黑名单排除。
 * 2026-11 加：JS 构建期压缩（terser，ES5 兼容）——app.js 490KB → ~150KB，
 * 首访提速；SW 缓存版本号需同步 bump（sw.js CACHE_NAME）。
 */

var fs = require('fs');
var path = require('path');
var terser = require('terser');

var repoRoot = path.resolve(__dirname, '..', '..');
var dist = path.resolve(__dirname, '..', 'dist');

/* 顶层文件（vocabulary-data.js 确认为死文件未列入：index.html 不加载、
 * app.js:24 内嵌同名词库） */
var FILES = ['index.html', 'app.js', 'api.js', 'style.css', 'manifest.json', 'sw.js', 'sw-register.js'];
/* 整目录复制（前端脚本/样式/内容数据/模板/PWA 图标） */
var DIRS = ['js', 'css', 'data', 'templates', 'assets'];
/* 压缩白名单（仅根级大文件；js/ 目录保持原样以便调试定位） */
var MINIFY_JS = ['app.js', 'api.js', 'sw.js', 'sw-register.js'];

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

/* JS 压缩（terser 异步 API；仅根级大文件，失败回退原文件不挂构建） */
var beforeBytes = 0, afterBytes = 0, minified = 0;
function minifyAll() {
  return Promise.all(MINIFY_JS.map(function(f) {
    var dest = path.join(dist, f);
    if (!fs.existsSync(dest)) return Promise.resolve();
    var code = fs.readFileSync(dest, 'utf8');
    beforeBytes += code.length;
    return terser.minify(code, {
      compress: { passes: 2 },
      mangle: true,
      format: { comments: false },
      ecma: 5
    }).then(function(out) {
      if (out.error) throw out.error;
      if (!out.code) throw new Error('terser 无输出');
      fs.writeFileSync(dest, out.code, 'utf8');
      afterBytes += out.code.length;
      minified++;
    }).catch(function(e) {
      afterBytes += code.length;
      console.warn('[build-assets] 压缩失败，保留原文件 ' + f + ':', e && e.message || e);
    });
  }));
}

minifyAll().then(function() {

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
  if (minified > 0) {
    console.log('[build-assets] JS 压缩: ' + minified + ' 个文件, ' +
      Math.round(beforeBytes / 1024) + ' KB → ' + Math.round(afterBytes / 1024) + ' KB (' +
      Math.max(0, Math.round((1 - afterBytes / beforeBytes) * 100)) + '% off)');
  }
  console.log('[build-assets] 泄漏防御检查通过（' + forbidden.join(', ') + ' 均不存在）');
});
