#!/usr/bin/env node
/**
 * validate-content.js — 内容数据校验脚本（P0 退出标准，docs/数据规范.md 要求）
 *
 * 校验范围：data/ 下全部 .js 文件
 *   1. 【error】语法有效性：data/ 下所有 .js 用 vm.Script 编译（不执行），
 *      整文件语法损坏直接拦截（背景：data/exams 曾有三个文件整文件语法损坏零感知）
 *   2. 【error】重复词：data/vocabulary/*.js 内 word 大小写不敏感、同文件与跨文件均不得重复
 *      （P2 起 warning 升级为 error，去重后基线为 0，未来新增重复直接拦截）
 *   3. 【error】level 值域：data/ 下任何文件里的 lv:/level: 字段值必须在 A1-C2
 *      （vocabulary 的级别由文件名隐含；domains/scenarios/writing 等目录的字段值逐一校验）
 *   4. 【error】data/vocabulary/*.js 文件名必须能解析出合法 CEFR level
 *   5. 【warning】报告缺 phonetic/meaning/example 的条目
 *   6. 【提示】与 docs/数据规范.md 契约的差距（id/source 字段缺失）
 *
 * 用法: node scripts/validate-content.js
 * 退出码: 0=通过（可有 warning），1=有 error
 */
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var DATA_DIR = path.join(__dirname, '..', '..', 'data');
var VOCAB_DIR = path.join(DATA_DIR, 'vocabulary');
var VALID_LEVELS = { 'a1': 'A1', 'a2': 'A2', 'b1': 'B1', 'b2': 'B2', 'c1': 'C1', 'c2': 'C2' };

var errors = [];
var warnings = [];
var allWords = new Map(); // word(小写) -> [来源文件]
var stats = { filesChecked: 0, totalEntries: 0, duplicates: 0, missingFields: 0, levelFields: 0 };

// ---------- 工具 ----------

// 递归列出 data/ 下全部 .js 文件（相对 DATA_DIR 的路径，统一 / 分隔）
function walkJsFiles(dir) {
  var out = [];
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (ent) {
    var full = path.join(dir, ent.name);
    var rel = path.relative(DATA_DIR, full).split(path.sep).join('/');
    if (ent.isDirectory()) {
      out = out.concat(walkJsFiles(full));
    } else if (ent.isFile() && ent.name.endsWith('.js')) {
      out.push(rel);
    }
  });
  return out.sort();
}

// 从文件名解析 level：beginner-a1.js → a1
function levelFromFilename(filename) {
  var m = filename.match(/-([a-c][12])\.js$/i);
  return m ? m[1].toLowerCase() : null;
}

// 归一化 word 作为查重 key：小写 + 压空白（大小写不敏感查重）
function wordKey(word) {
  return String(word).toLowerCase().replace(/\s+/g, ' ').trim();
}

// 解析 JS 文件里的词目（轻量解析，不 eval）
function parseEntries(filePath) {
  var content = fs.readFileSync(filePath, 'utf8');
  var entries = [];
  // 匹配 { word: "...", ... } 对象字面量
  var re = /\{\s*word:\s*['"]([^'"]+)['"]/g;
  var match;
  while ((match = re.exec(content)) !== null) {
    var word = match[1];
    // 提取这个条目的完整对象文本（从 { 到下一个条目或行尾）
    var startIdx = match.index;
    var endIdx = content.indexOf('}', startIdx);
    if (endIdx === -1) endIdx = startIdx + 200;
    var entryText = content.substring(startIdx, endIdx);
    entries.push({
      word: word,
      hasPhonetic: /phonetic:\s*['"]/.test(entryText),
      hasMeaning: /meaning:\s*['"]/.test(entryText),
      hasExample: /example:\s*['"]/.test(entryText),
      hasId: /\bid:\s*['"]/.test(entryText),
      hasSource: /source:\s*['"]/.test(entryText)
    });
  }
  return entries;
}

// ---------- 1. 语法有效性：data/ 全部 .js ----------
var jsFiles = [];
if (fs.existsSync(DATA_DIR)) {
  jsFiles = walkJsFiles(DATA_DIR);
}
var syntaxFail = 0;
jsFiles.forEach(function (rel) {
  stats.filesChecked++;
  var full = path.join(DATA_DIR, rel);
  var source = fs.readFileSync(full, 'utf8');
  try {
    new vm.Script(source, { filename: rel }); // 仅编译不执行：语法检查
  } catch (e) {
    syntaxFail++;
    errors.push('[语法] ' + rel + ': ' + e.message);
  }
});

// ---------- 2. 词汇文件：level 文件名 + 重复词（error）+ 缺字段（warning） ----------
if (!fs.existsSync(VOCAB_DIR)) {
  errors.push('[词汇] data/vocabulary/ 目录不存在');
} else {
  var vocabFiles = fs.readdirSync(VOCAB_DIR).filter(function (f) { return f.endsWith('.js'); });

  vocabFiles.forEach(function (filename) {
    var level = levelFromFilename(filename);
    if (!level || !VALID_LEVELS[level]) {
      errors.push('[词汇] ' + filename + ': 文件名无法解析出合法 CEFR level');
      return;
    }

    var entries = parseEntries(path.join(VOCAB_DIR, filename));
    if (entries.length === 0) {
      warnings.push(filename + ': 未找到任何词目（可能格式不符）');
      return;
    }

    entries.forEach(function (entry) {
      stats.totalEntries++;
      var loc = filename + ':' + entry.word;
      var key = wordKey(entry.word);

      // 重复词检查（大小写不敏感；error 级——P2 起从 warning 升级）
      if (allWords.has(key)) {
        stats.duplicates++;
        errors.push('[重复词] "' + entry.word + '": ' + filename + ' 与 ' + allWords.get(key));
      } else {
        allWords.set(key, filename);
      }

      // 必填字段检查（warning 级，因数据规范要求但历史数据可能缺）
      var missing = [];
      if (!entry.hasPhonetic) missing.push('phonetic');
      if (!entry.hasMeaning) missing.push('meaning');
      if (!entry.hasExample) missing.push('example');
      if (missing.length > 0) {
        stats.missingFields++;
        if (stats.missingFields <= 20) { // 只详列前 20 个，避免刷屏
          warnings.push(loc + ': 缺字段 ' + missing.join('/'));
        }
      }

      // 与数据规范契约的差距（id/source 必填但实际数据缺）
      if (!entry.hasId) { /* 整体缺失，汇总报告而非逐条 */ }
      if (!entry.hasSource) { /* 同上 */ }
    });
  });
}

// ---------- 3. level 值域：data/ 下所有 lv:/level: 字段 ----------
// vocabulary 的级别由文件名隐含（上面已校验）；其余文件里的 lv/level 字段值逐一校验。
// 匹配 lv: 'B1' / level: "A2" 等（带引号字符串；数字或其他写法视为非法值）
var reLevel = /\b(?:lv|level)\s*:\s*['"]([^'"]*)['"]/g;
jsFiles.forEach(function (rel) {
  var source = fs.readFileSync(path.join(DATA_DIR, rel), 'utf8');
  var m;
  while ((m = reLevel.exec(source)) !== null) {
    stats.levelFields++;
    var val = m[1].trim().toUpperCase();
    if (!VALID_LEVELS[val.toLowerCase()]) {
      var line = source.substring(0, m.index).split('\n').length;
      errors.push('[level值域] ' + rel + ':' + line + ': lv/level 值 "' + m[1] + '" 不在 A1-C2 范围');
    }
  }
});

// ---------- 汇总报告 ----------
console.log('============================================');
console.log('  内容数据校验报告 — data/');
console.log('============================================');
console.log('扫描 .js 文件: ' + stats.filesChecked + '（语法 vm 编译）');
console.log('词汇条目总数: ' + stats.totalEntries);
console.log('唯一词数: ' + allWords.size);
console.log('重复词: ' + stats.duplicates + '（error 级）');
console.log('缺字段条目: ' + stats.missingFields);
console.log('lv/level 字段校验: ' + stats.levelFields + ' 处');
console.log('');

// 契约差距（docs/数据规范.md 要求 id/source，实际数据缺）
console.log('--- 与 docs/数据规范.md 契约差距 ---');
console.log('⚠ id 字段: 数据规范要求但实际数据未含（整体缺失，非逐条错误）');
console.log('⚠ source 字段: 同上');
console.log('ℹ level: vocabulary 由文件名隐含（如 beginner-a1.js → A1），其余目录逐字段校验');
console.log('');

if (errors.length > 0) {
  var shownErr = errors.slice(0, 30);
  console.log('=== 错误 (' + errors.length + ') ===');
  shownErr.forEach(function (e) { console.log('  ✗ ' + e); });
  if (errors.length > shownErr.length) {
    console.log('  ... 还有 ' + (errors.length - shownErr.length) + ' 条错误未显示');
  }
}
if (warnings.length > 0) {
  var shown = warnings.slice(0, 30);
  console.log('=== 警告 (' + warnings.length + '，显示前 ' + shown.length + ') ===');
  shown.forEach(function (w) { console.log('  ⚠ ' + w); });
  if (warnings.length > shown.length) {
    console.log('  ... 还有 ' + (warnings.length - shown.length) + ' 条警告未显示');
  }
}

console.log('');
if (errors.length > 0) {
  console.log('结果: ❌ ' + errors.length + ' 个错误，校验失败');
  process.exit(1);
} else {
  console.log('结果: ✅ 通过（0 error' + (warnings.length > 0 ? ', ' + warnings.length + ' warning' : '') + '）');
  process.exit(0);
}
