'use strict';

/* ===== 静态资产白名单构建 =====
 * 只把前端资产复制到 worker/dist/，结构性杜绝 server/ 源码、.env、docs、
 * migrations、审计文档等随静态站点泄漏（旧审计 🟠-1 的关注点在新栈的解法）。
 * 白名单新增条目 = 显式决策，不做黑名单排除。
 * 2026-11 加：JS 构建期压缩（terser，ES5 兼容）——app.js 490KB → ~150KB，
 * 首访提速。
 * 2026-11 加：SW 缓存版本号构建期自动注入——sw.js 源文件用 @VERSION@ 占位，
 * 本脚本对压缩后的 dist 关键资产算内容 sha256（取前 8 位）替换进 CACHE_NAME，
 * 消除"改了 app.js 忘 bump → 用户刷两次才见新版"的坑；同内容重复构建版本号
 * 不变（幂等），故部署产物稳定、SW 不会无故全量重预缓存。
 */

var fs = require('fs');
var path = require('path');
var crypto = require('crypto');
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

/* ---- SW 缓存版本号（内容 hash 注入）----
 * 入哈希的资产 = SW 预缓存壳（index.html / app.js / api.js / style.css /
 * manifest.json / sw.js 自身）+ SW 走 stale-while-revalidate 的三大前端目录
 * （js/ css/ data/）。templates/、assets/、sw-register.js 属壳外资源且低频
 * 变动，暂不入哈希；需要覆盖时加进下面两个白名单即可。
 * 注意 sw.js 以"压缩后、注入前"的状态参与哈希（此时占位符恒定）：
 * 既保证幂等，也避免"版本号改变自身内容"的自引用环。
 */
var VERSION_PLACEHOLDER = '@VERSION@';
var HASH_FILES = ['index.html', 'app.js', 'api.js', 'style.css', 'manifest.json', 'sw.js'];
var HASH_DIRS = ['js', 'css', 'data'];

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

/* 递归收集 dir 下所有文件，返回相对 dir 的路径（统一 '/' 分隔，未排序） */
function listFilesRel(dir) {
  var out = [];
  if (!fs.existsSync(dir)) return out;
  fs.readdirSync(dir).forEach(function(name) {
    var fp = path.join(dir, name);
    if (fs.statSync(fp).isDirectory()) {
      listFilesRel(fp).forEach(function(rel) { out.push(name + '/' + rel); });
    } else {
      out.push(name);
    }
  });
  return out;
}

/* 内容版本号：sha256( Σ 排序后的"相对路径\0 + 单文件 sha256hex\n" ) 前 8 位 hex。
 * 只依赖文件内容与相对路径，与构建时间 / 文件系统枚举顺序 / 平台无关
 * → 同内容重复构建必得同版本号（幂等）。任一关键资产缺失即挂构建。 */
function computeContentVersion(dir) {
  var rels = [];
  HASH_FILES.forEach(function(f) {
    if (!fs.existsSync(path.join(dir, f))) throw new Error('版本号计算缺文件: ' + f);
    rels.push(f);
  });
  HASH_DIRS.forEach(function(d) {
    var base = path.join(dir, d);
    if (!fs.existsSync(base)) throw new Error('版本号计算缺目录: ' + d);
    listFilesRel(base).forEach(function(rel) { rels.push(d + '/' + rel); });
  });
  rels.sort();
  if (!rels.length) throw new Error('版本号计算：dist 中没有任何可哈希资产');
  var combined = crypto.createHash('sha256');
  rels.forEach(function(rel) {
    var digest = crypto.createHash('sha256')
      .update(fs.readFileSync(path.join(dir, rel)))
      .digest('hex');
    combined.update(rel + '\0' + digest + '\n', 'utf8');
  });
  return combined.digest('hex').slice(0, 8);
}

/* 上次注入的版本号：从磁盘上残留的 dist/sw.js 读取（dist 跨构建保留在盘上，
 * 无需额外状态文件）；旧格式（learnenglish-v2 等）或无 dist 时返回 null。 */
function readInjectedVersion(dir) {
  try {
    var p = path.join(dir, 'sw.js');
    if (!fs.existsSync(p)) return null;
    var m = fs.readFileSync(p, 'utf8').match(/learnenglish-([0-9a-f]{8})/);
    return m ? m[1] : null;
  } catch (e) {
    return null;
  }
}

/* JS 压缩（terser 异步 API；仅根级大文件，失败回退原文件不挂构建。
 * terser 只重排代码不改字符串字面量内容，sw.js 的 @VERSION@ 占位符会原样
 * 保留；注入前仍有硬校验兜底，见 run()）。 */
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

function run() {
  /* 在清空 dist 前读旧版本号，用于输出"未变化/已变化" */
  var prevVersion = readInjectedVersion(dist);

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

  minifyAll().then(function() {

    var forbidden = ['server', '.env', 'docs', 'migrations', 'e2e', '.git', 'gui-test-screenshots'];
    var leaks = forbidden.filter(function(name) {
      return fs.existsSync(path.join(dist, name));
    });
    if (leaks.length) {
      console.error('FATAL: dist 中发现禁止条目:', leaks.join(', '));
      process.exit(1);
    }

    /* 版本号：对压缩后的 dist 关键资产算内容 hash */
    var version = computeContentVersion(dist);

    /* 注入：替换发生在压缩后的 dist/sw.js 上（源文件占位符保持原样） */
    var swPath = path.join(dist, 'sw.js');
    var swCode = fs.readFileSync(swPath, 'utf8');
    if (swCode.indexOf(VERSION_PLACEHOLDER) === -1) {
      console.error('FATAL: dist/sw.js 中找不到占位符 ' + VERSION_PLACEHOLDER +
        '（源文件缺失占位符，或压缩器改动了字符串字面量），拒绝产出无法换版的 SW');
      process.exit(1);
    }
    fs.writeFileSync(swPath, swCode.split(VERSION_PLACEHOLDER).join(version), 'utf8');
    /* 注入后硬校验：占位符必须清零、新版本号必须就位 */
    var injected = fs.readFileSync(swPath, 'utf8');
    if (injected.indexOf(VERSION_PLACEHOLDER) !== -1 || injected.indexOf(version) === -1) {
      console.error('FATAL: dist/sw.js 版本号注入校验失败');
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
    console.log('[build-assets] SW 缓存版本号: learnenglish-' + version +
      '（' + (prevVersion === null
        ? '首次构建，无旧版本号'
        : (prevVersion === version
          ? '版本号未变化'
          : '版本号已变化: learnenglish-' + prevVersion + ' → learnenglish-' + version)) + '）');
    console.log('[build-assets] 泄漏防御检查通过（' + forbidden.join(', ') + ' 均不存在）');
  });
}

/* 直接执行 = 构建；被 require = 仅暴露 computeContentVersion 供临时验证脚本
 * 复用同一套哈希算法（在副本目录上做篡改敏感度演算），不触发构建副作用。 */
module.exports = { computeContentVersion: computeContentVersion };
if (require.main === module) run();
