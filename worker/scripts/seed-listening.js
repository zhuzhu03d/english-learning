/**
 * seed-listening.js — D1 版灌入 listening 内容：对话 20 篇 + 听写短文 16 篇（共 36 条）
 * （自 server/scripts/seed-listening.js 移植，Wave1-泳道③；2026-11 扩充批次
 *  对话 10→20（listen-019~028，A2×3/B1×4/B2×3）、听写 8→16（listen-029~036，
 *  A2×3/B1×3/B2×2）；seed 与 server 版同步改为直接读源文件——vm 沙箱求值
 *  var listeningExercises 声明（同 seed-reading/seed-writing 模式），不再内联，
 *  内容零漂移，游客/登录两条路径同源）。
 * 用法: node scripts/seed-listening.js [--remote]   （worker/ 目录下）
 * 应用方式: 生成转义 SQL 分批落临时文件 → npx wrangler d1 execute english_learning
 *   <目标> --file 逐批应用（默认 --local 灌本地库；--remote 灌远端 D1，部署用）。
 * 幂等: 每次运行先 DELETE 全部 listening 内容表再重建（用户进度表经 FK CASCADE
 *   一并清空，仅限种子环境）；父子插入顺序保证 FK 约束下可重入。
 * 口径: paragraph_order 从 0 开始（与 /dictation 的 paragraphIndex >= 0 校验一致）；
 *   difficulty 由 level 推导 A1/A2=1 B1/B2=2 C1/C2=3；duration 按词数/2.5wps 估算；
 *   子表引用父表用 (SELECT id ... WHERE title=...) 子查询解析（36 条 title 全唯一，
 *   不依赖 AUTOINCREMENT 计数器状态）。
 */
'use strict';
var fs = require('fs');
var os = require('os');
var path = require('path');
var vm = require('vm');
var { execSync } = require('child_process');

var WORKER_ROOT = path.join(__dirname, '..');
var STMTS_PER_BATCH = 40;
var DATA_FILE = path.resolve(__dirname, '..', '..', 'data', 'listening', 'listening-exercises.js');

/* --remote：灌远端 D1（部署用）；默认灌本地库（wrangler dev 用的 .wrangler/） */
var D1_TARGET = process.argv.indexOf('--remote') >= 0 ? '--remote' : '--local';

/** 读取数据文件（var listeningExercises = [...] 声明，vm 沙箱求值取全局） */
function loadListeningData() {
  var sandbox = {};
  vm.runInNewContext(fs.readFileSync(DATA_FILE, 'utf8'), sandbox, { filename: DATA_FILE });
  var items = sandbox.listeningExercises;
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('listening-exercises.js 未解析出 listeningExercises 数组');
  }
  return items;
}


/* ---------- SQL 生成 ---------- */

// 单引号翻倍转义（JSON 文本含大量引号；SQLite 无反斜杠转义，禁用 \\ 前置）
function sqlQuote(v) {
  if (v === null || v === undefined) return 'NULL';
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function levelToDifficulty(level) {
  if (level === 'A1' || level === 'A2') return 1;
  if (level === 'B1' || level === 'B2') return 2;
  if (level === 'C1' || level === 'C2') return 3;
  return 2;
}

function estimateDuration(item) {
  var words = item.script.map(function (l) { return l.text; }).join(' ').split(/\s+/).filter(Boolean).length;
  var sec = Math.round(words / 2.5 / 5) * 5;
  return Math.max(30, sec);
}

function buildStatements() {
  var stmts = [];
  // 清空重建（顺序：无 FK 的题表先删，父表最后删；子表随 FK CASCADE 或显式删除）
  ['listening_questions', 'dictation_results', 'listening_completions',
    'script_completions', 'script_paragraphs', 'listening_dialogues', 'listening_scripts'
  ].forEach(function (t) { stmts.push('DELETE FROM ' + t + ';'); });

  var counts = { dialogues: 0, scripts: 0, paragraphs: 0, questions: 0 };

  loadListeningData().forEach(function (item) {
    var difficulty = levelToDifficulty(item.level);
    var duration = estimateDuration(item);
    var isDialogue = item.type === 'dialogue';

    if (isDialogue) {
      stmts.push(
        'INSERT INTO listening_dialogues (title, level, category, difficulty, duration, dialogue_lines, translation, key_phrases) VALUES (' +
        [item.title, item.level, item.category || 'daily life', difficulty, duration,
          JSON.stringify(item.script), item.translation || null,
          item.keyPhrases ? JSON.stringify(item.keyPhrases) : null].map(sqlQuote).join(', ') + ');'
      );
      counts.dialogues++;
    } else {
      stmts.push(
        'INSERT INTO listening_scripts (title, level, category, difficulty, duration) VALUES (' +
        [item.title, item.level, item.category || 'daily life', difficulty, duration].map(sqlQuote).join(', ') + ');'
      );
      counts.scripts++;
      var parent = isDialogue ? 'listening_dialogues' : 'listening_scripts';
      var cnLines = (item.translation || '').split('\n');
      item.script.forEach(function (line, p) {
        stmts.push(
          'INSERT INTO script_paragraphs (script_id, paragraph_order, speaker, english_text, cn_text) VALUES (' +
          '(SELECT id FROM ' + parent + ' WHERE title = ' + sqlQuote(item.title) + '), ' +
          [p, line.speaker || 'Narrator', line.text, cnLines[p] || null].map(sqlQuote).join(', ') + ');'
        );
        counts.paragraphs++;
      });
    }

    var questionParent = isDialogue ? 'listening_dialogues' : 'listening_scripts';
    (item.questions || []).forEach(function (q, qi) {
      stmts.push(
        'INSERT INTO listening_questions (item_type, item_id, question_text, options, correct_index, order_index) VALUES (' +
        // item_id 为子查询表达式，必须裸拼（其余列经 sqlQuote 转义）
        sqlQuote(isDialogue ? 'dialogue' : 'script') + ', ' +
        '(SELECT id FROM ' + questionParent + ' WHERE title = ' + sqlQuote(item.title) + '), ' +
        [q.question, JSON.stringify(q.options), q.answer, qi].map(sqlQuote).join(', ') + ');'
      );
      counts.questions++;
    });
  });

  return { stmts: stmts, counts: counts };
}

/* ---------- 分批应用（临时 SQL 文件 → wrangler d1 execute） ---------- */

function main() {
  var built = buildStatements();
  var tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-listening-'));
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

  console.log('[seed] dialogues: ' + built.counts.dialogues +
    ', scripts: ' + built.counts.scripts +
    ', paragraphs: ' + built.counts.paragraphs +
    ', questions: ' + built.counts.questions);
  console.log('[seed] done');
}

main();
