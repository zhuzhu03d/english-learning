/**
 * seed-writing.js — D1 版灌入 writing 题目（内容源：data/writing/writing-prompts.js，40 条）
 * 历史备注：源文件 write-004 promptCn 曾缺开引号无法 require，旧版在本文件内联 20 条
 *   绕开（与源同构拼接）；本次已在源文件修复引号并扩充至 40 条（write-021~040：
 *   A2x4/B1x6/B2x6/C1x4，新增图表描述/应用文通知/书信邮件题型），seed 改为直接读
 *   源文件（vm 沙箱求值 var writingPrompts 声明），不再内联，内容零漂移。
 * 用法: node scripts/seed-writing.js [--remote]   （worker/ 目录下）
 * 应用方式: 生成转义 SQL 分批落临时文件 → npx wrangler d1 execute english_learning
 *   <目标> --file 逐批应用（默认 --local 灌本地库；--remote 灌远端 D1，部署用）。
 * 幂等: 每次运行先 DELETE writing_essays（子表）再 DELETE writing_topics（父表）；
 *   用户作文经 FK CASCADE 一并清空（仅限种子环境）。
 * 口径: type 归并原始 type → 枚举 essay/email/story/summary/opinion（summary 有来源：
 *   chart description 图表描述→summary）；原始 type 经 tags JSON 首元素保溯源；
 *   difficulty 由 level 推导 A1/A2=1 B1/B2=2 C1/C2=3；source='自制'。
 *   source_id 有 UNIQUE 约束兜底重复。
 */
'use strict';
var fs = require('fs');
var os = require('os');
var path = require('path');
var vm = require('vm');
var { execSync } = require('child_process');

var WORKER_ROOT = path.join(__dirname, '..');
var STMTS_PER_BATCH = 40;
var DATA_FILE = path.resolve(__dirname, '..', '..', 'data', 'writing', 'writing-prompts.js');

/* --remote：灌远端 D1（部署用）；默认灌本地库（wrangler dev 用的 .wrangler/） */
var D1_TARGET = process.argv.indexOf('--remote') >= 0 ? '--remote' : '--local';

/** 读取数据文件（var writingPrompts = [...] 声明，vm 沙箱求值取全局） */
function loadWritingData() {
  var sandbox = {};
  vm.runInNewContext(fs.readFileSync(DATA_FILE, 'utf8'), sandbox, { filename: DATA_FILE });
  var items = sandbox.writingPrompts;
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('writing-prompts.js 未解析出 writingPrompts 数组');
  }
  return items;
}

/* ---------- SQL 生成 ---------- */

// 单引号翻倍转义（SQLite 无反斜杠转义）
function sqlQuote(v) {
  if (v === null || v === undefined) return 'NULL';
  return "'" + String(v).replace(/'/g, "''") + "'";
}

// type 归并（与旧栈 seed 同款）：原始 type → 5 值枚举；未知 type 直接报错拦截
// （新增批次题型：chart description→summary（图表描述/报告），notice/email/
//   formal email→email（应用文通知与书信邮件），reflective→essay）
function canonicalType(rawType) {
  var map = {
    descriptive: 'essay',
    analytical: 'essay',
    argumentative: 'essay',
    explanatory: 'essay',
    procedural: 'essay',
    reflective: 'essay',
    narrative: 'story',
    imaginative: 'story',
    letter: 'email',
    'formal letter': 'email',
    'formal email': 'email',
    email: 'email',
    notice: 'email',
    'chart description': 'summary',
    opinion: 'opinion',
    summary: 'summary'
  };
  var mapped = map[rawType];
  if (!mapped) throw new Error('unknown raw type: ' + rawType);
  return mapped;
}

// difficulty 由 level 推导（seed-listening 同口径）
function levelToDifficulty(level) {
  if (level === 'A1' || level === 'A2') return 1;
  if (level === 'B1' || level === 'B2') return 2;
  if (level === 'C1' || level === 'C2') return 3;
  return 2;
}

// DDL 列界前置校验（旧栈同款）：必填字段非空；除 sampleAnswer（sample_essay 唯一
// TEXT 豁免列）外字符串字段 ≤500 字符；title ≤200、source_id ≤50、category ≤50
function assertItem(item) {
  var where = item.id || '(unknown id)';

  var required = ['id', 'title', 'level', 'type', 'prompt', 'sampleAnswer'];
  for (var r = 0; r < required.length; r++) {
    if (!item[required[r]]) throw new Error('[assert] missing required field: ' + required[r] + ' @' + where);
  }
  if (!item.wordCount || typeof item.wordCount.min !== 'number' || typeof item.wordCount.max !== 'number') {
    throw new Error('[assert] missing/invalid wordCount @' + where);
  }

  var stringFields = ['id', 'title', 'level', 'type', 'category', 'prompt', 'promptCn'];
  for (var s = 0; s < stringFields.length; s++) {
    if (item[stringFields[s]] && String(item[stringFields[s]]).length > 500) {
      throw new Error('[assert] field >500 chars: ' + stringFields[s] + ' @' + where);
    }
  }

  if (item.title.length > 200) throw new Error('[assert] title >200 chars @' + where);
  if (item.id.length > 50) throw new Error('[assert] source_id >50 chars @' + where);
  if (String(item.category).length > 50) throw new Error('[assert] category >50 chars @' + where);
}

function buildStatements(items) {
  var stmts = [
    // 幂等清空重建（顺序：子表 writing_essays 先删，父表 writing_topics 最后删）
    'DELETE FROM writing_essays;',
    'DELETE FROM writing_topics;'
  ];
  var count = 0;

  items.forEach(function (item) {
    assertItem(item);
    stmts.push(
      'INSERT INTO writing_topics (source_id, title, level, difficulty, type, category, source, tags, prompt_text, prompt_cn, word_limit_min, word_limit_max, tips, sample_essay, vocabulary, scoring_criteria) VALUES (' +
      [item.id, item.title, item.level, levelToDifficulty(item.level), canonicalType(item.type),
        item.category || 'general', '自制', JSON.stringify([item.type]),
        item.prompt, item.promptCn || null,
        item.wordCount.min, item.wordCount.max,
        JSON.stringify(item.tips), item.sampleAnswer,
        JSON.stringify(item.vocabulary), JSON.stringify(item.scoringCriteria)
      ].map(sqlQuote).join(', ') + ');'
    );
    count++;
  });

  return { stmts: stmts, count: count };
}

/* ---------- 分批应用（临时 SQL 文件 → wrangler d1 execute） ---------- */

function main() {
  var items = loadWritingData();
  var built = buildStatements(items);
  var tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-writing-'));
  try {
    for (var i = 0; i < built.stmts.length; i += STMTS_PER_BATCH) {
      var part = built.stmts.slice(i, i + STMTS_PER_BATCH);
      var file = path.join(tmpDir, 'part-' + (i / STMTS_PER_BATCH) + '.sql');
      fs.writeFileSync(file, part.join('\n') + '\n', 'utf8');
      execSync('npx wrangler d1 execute english_learning ' + D1_TARGET + ' --file "' + file + '"', {
        cwd: WORKER_ROOT, stdio: 'pipe', encoding: 'utf8'
      });
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('[seed] topics: ' + built.count);
  console.log('[seed] done');
}

main();
