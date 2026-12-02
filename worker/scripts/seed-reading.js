'use strict';

/* seed-reading.js（D1 版，Wave1-②）— 灌入基础 reading passages + questions
 * 自 server/scripts/seed-reading.js 移植：生成转义 SQL（每文件 ≤50 语句）→
 * 子进程 wrangler d1 execute 应用（默认 --local 灌本地库；--remote 灌远端 D1，部署用）。
 * 幂等：reading_passages 已有数据时跳过。
 * 用法: cd worker && node scripts/seed-reading.js [--remote]
 */

var fs = require('fs');
var os = require('os');
var path = require('path');
var { spawnSync } = require('child_process');

var DB_NAME = 'english_learning';
var MAX_STMTS_PER_FILE = 50;

/* --remote：灌远端 D1（部署用）；默认灌本地库（wrangler dev 用的 .wrangler/） */
var D1_TARGET = process.argv.indexOf('--remote') >= 0 ? '--remote' : '--local';

/* SQLite 字符串字面量转义（仅单引号翻倍） */
function sqlStr(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function runWrangler(argString) {
  // Windows shell:true 走 cmd.exe：整条命令行拼好、含空格参数自带引号
  var res = spawnSync('npx wrangler ' + argString, {
    cwd: path.resolve(__dirname, '..'),
    shell: true,
    encoding: 'utf8'
  });
  if (res.status !== 0) {
    throw new Error('wrangler ' + argString + ' failed:\n' + (res.stderr || res.stdout));
  }
  return res.stdout || '';
}

function applySql(stmts, label) {
  for (var i = 0; i < stmts.length; i += MAX_STMTS_PER_FILE) {
    var chunk = stmts.slice(i, i + MAX_STMTS_PER_FILE);
    var tmpFile = path.join(os.tmpdir(), 'seed-reading-lane2-' + Date.now() + '-' + i + '.sql');
    fs.writeFileSync(tmpFile, chunk.join(';\n') + ';\n', 'utf8');
    try {
      runWrangler('d1 execute ' + DB_NAME + ' ' + D1_TARGET + ' --file "' + tmpFile + '"');
    } finally {
      try { fs.unlinkSync(tmpFile); } catch (e) { /* temp cleanup best-effort */ }
    }
    console.log('[seed] applied ' + chunk.length + ' statements (' + label + ' chunk @' + i + ')');
  }
}

function countRows(table) {
  var out = runWrangler('d1 execute ' + DB_NAME + ' ' + D1_TARGET + ' --command "SELECT COUNT(*) AS n FROM ' + table + '" --json');
  var parsed = JSON.parse(out.slice(out.indexOf('[')));
  return parsed[0].results[0].n;
}

async function seed() {
  try {
    var existing = countRows('reading_passages');
    if (existing > 0) {
      console.log('[seed] reading_passages already has ' + existing + ' rows, skip (idempotent)');
      return;
    }

    var vm = require('vm');
    var DATA_FILE = path.resolve(__dirname, '..', '..', 'data', 'reading', 'reading-passages.js');
    var sandbox = {};
    vm.runInNewContext(fs.readFileSync(DATA_FILE, 'utf8'), sandbox, { filename: DATA_FILE });
    var source = sandbox.readingPassages;
    if (!Array.isArray(source) || source.length === 0) {
      throw new Error('reading-passages.js 未解析出 readingPassages 数组');
    }

    /* 内容源与游客/离线路径同源（data/reading/reading-passages.js，32 篇）。
     * reading_time_estimate 口径 ≈ 词数/25 向上取整、下限 2 分钟。 */
    var passages = source.map(function(p) {
      return [
        p.title, p.passage, p.level, p.category,
        p.wordCount, Math.max(2, Math.round(p.wordCount / 25))
      ];
    });

    var stmts = [];
    // 以 title 关联 passage_id（子进程分批执行拿不到 last_row_id，用子查询）
    for (var i = 0; i < passages.length; i++) {
      var p = passages[i];
      stmts.push(
        'INSERT INTO reading_passages (title, content, level, category, word_count, reading_time_estimate) VALUES (' +
        sqlStr(p[0]) + ', ' + sqlStr(p[1]) + ', ' + sqlStr(p[2]) + ', ' + sqlStr(p[3]) + ', ' + p[4] + ', ' + p[5] + ')'
      );
    }
    console.log('[seed] passages: ' + passages.length);

    /* 题目自内容源逐篇生成（options[answer] 为正确项；分值按级别 A1/A2=5 B1=10 B2+=15） */
    var questions = [];
    for (var pi = 0; pi < source.length; pi++) {
      var p = source[pi];
      var points = (p.level === 'A1' || p.level === 'A2') ? 5 : (p.level === 'B1' ? 10 : 15);
      (p.questions || []).forEach(function(q, qi) {
        questions.push([
          pi, 'multiple_choice', q.question,
          JSON.stringify(q.options), q.options[q.answer], q.explanation || '', points
        ]);
      });
    }

    for (var k = 0; k < questions.length; k++) {
      var q = questions[k];
      stmts.push(
        'INSERT INTO reading_questions (passage_id, question_type, question_text, options, correct_answer, explanation, order_index, points, is_active) VALUES (' +
        '(SELECT id FROM reading_passages WHERE title = ' + sqlStr(passages[q[0]][0]) + '), ' +
        sqlStr(q[1]) + ', ' + sqlStr(q[2]) + ', ' + sqlStr(q[3]) + ', ' + sqlStr(q[4]) + ', ' + sqlStr(q[5]) + ', ' + k + ', ' + q[6] + ', 1)'
      );
    }
    console.log('[seed] questions: ' + questions.length);

    applySql(stmts, 'reading');

    console.log('[seed] rows: passages=' + countRows('reading_passages') +
      ' questions=' + countRows('reading_questions'));
    console.log('[seed] done');
  } catch (err) {
    console.error('[seed] error:', err.message);
    process.exit(1);
  }
}

seed();
