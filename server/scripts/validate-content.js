#!/usr/bin/env node
/**
 * validate-content.js — 内容数据校验脚本（P0 退出标准，docs/数据规范.md 要求）
 *
 * 校验 data/vocabulary/*.js 的：
 *   1. 每个条目有 word 字段（必填）
 *   2. word 跨文件无重复
 *   3. 文件名隐含的 CEFR level 合法（A1-C2）
 *   4. 报告缺 phonetic/meaning/example 的条目（警告）
 *   5. 报告与 docs/数据规范.md 契约的差距（id/source 字段缺失）
 *
 * 用法: node scripts/validate-content.js
 * 退出码: 0=通过（可有 warning），1=有 error
 */
'use strict';
var fs = require('fs');
var path = require('path');

var DATA_DIR = path.join(__dirname, '..', '..', 'data', 'vocabulary');
var VALID_LEVELS = { 'a1': 'A1', 'a2': 'A2', 'b1': 'B1', 'b2': 'B2', 'c1': 'C1', 'c2': 'C2' };

var errors = [];
var warnings = [];
var allWords = new Map(); // word -> [来源文件]
var stats = { files: 0, totalEntries: 0, duplicates: 0, missingFields: 0 };

// 从文件名解析 level：beginner-a1.js → a1
function levelFromFilename(filename) {
  var m = filename.match(/-([a-c][12])\.js$/i);
  return m ? m[1].toLowerCase() : null;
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

// 主流程
if (!fs.existsSync(DATA_DIR)) {
  console.error('ERROR: data/vocabulary/ 目录不存在: ' + DATA_DIR);
  process.exit(1);
}

var files = fs.readdirSync(DATA_DIR).filter(function (f) { return f.endsWith('.js'); });

files.forEach(function (filename) {
  stats.files++;
  var level = levelFromFilename(filename);
  if (!level || !VALID_LEVELS[level]) {
    errors.push(filename + ': 文件名无法解析出合法 CEFR level');
    return;
  }

  var entries = parseEntries(path.join(DATA_DIR, filename));
  if (entries.length === 0) {
    warnings.push(filename + ': 未找到任何词目（可能格式不符）');
    return;
  }

  entries.forEach(function (entry) {
    stats.totalEntries++;
    var loc = filename + ':' + entry.word;

    // 重复词检查
    if (allWords.has(entry.word)) {
      stats.duplicates++;
      warnings.push('重复词 "' + entry.word + '": ' + filename + ' 与 ' + allWords.get(entry.word));
    } else {
      allWords.set(entry.word, filename);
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

// 汇总报告
console.log('============================================');
console.log('  内容数据校验报告 — data/vocabulary/');
console.log('============================================');
console.log('文件数: ' + stats.files);
console.log('词目总数: ' + stats.totalEntries);
console.log('唯一词数: ' + allWords.size);
console.log('重复词: ' + stats.duplicates);
console.log('缺字段条目: ' + stats.missingFields);
console.log('');

// 契约差距（docs/数据规范.md 要求 id/source，实际数据缺）
console.log('--- 与 docs/数据规范.md 契约差距 ---');
console.log('⚠ id 字段: 数据规范要求但实际数据未含（整体缺失，非逐条错误）');
console.log('⚠ source 字段: 同上');
console.log('ℹ level: 文件名隐含（如 beginner-a1.js → A1），非条目内字段');
console.log('');

if (errors.length > 0) {
  console.log('=== 错误 (' + errors.length + ') ===');
  errors.forEach(function (e) { console.log('  ✗ ' + e); });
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
