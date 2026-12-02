'use strict';

/* seed-grammar.js — 语法内容灌库（D1 版）
 * 内容源：data/grammar/grammar-exercises.js（单一事实源，12 考点 x 70 题，
 * 中文解析带口诀/对比）。自 server/scripts/seed-grammar.js 移植：不走 mysql2，
 * 改为「本脚本生成转义 SQL（每文件 ≤50 语句）→ 子进程 wrangler d1 execute
 * 应用」（默认 --local 灌本地库；--remote 灌远端 D1，部署用）。
 * 口径与旧栈一致：
 *   topic 行 title=块 topic 字段、level 由块 level 推导（A1/A2=beginner，
 *   B1=intermediate，B2+=advanced）、exercise_count=题数；
 *   exercise 行 correct_answer 存选项文本（options[answer]）、difficulty 由
 *   level 推导（A1/A2=easy，B1=medium，B2+=hard）、xp_reward=5。
 * 幂等：改为与 seed-writing 同口径的清空重建——先按 FK 子表→父表顺序
 *   DELETE（grammar_results → grammar_progress → grammar_rules →
 *   grammar_exercises → grammar_topics）再灌入（旧版"有数据即跳过"无法
 *   随内容扩充刷新，已收紧）。用户答题记录一并清空（仅限种子环境）。
 * 用法: cd worker && node scripts/seed-grammar.js [--remote]
 */

var fs = require('fs');
var os = require('os');
var path = require('path');
var vm = require('vm');
var { spawnSync } = require('child_process');

var DB_NAME = 'english_learning';
var MAX_STMTS_PER_FILE = 50;
var DATA_FILE = path.resolve(__dirname, '..', '..', 'data', 'grammar', 'grammar-exercises.js');

/* --remote：灌远端 D1（部署用）；默认灌本地库（wrangler dev 用的 .wrangler/） */
var D1_TARGET = process.argv.indexOf('--remote') >= 0 ? '--remote' : '--local';

/* SQLite 字符串字面量转义（SQLite 不处理反斜杠转义，仅单引号翻倍） */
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
  // ≤50 语句/文件分片
  for (var i = 0; i < stmts.length; i += MAX_STMTS_PER_FILE) {
    var chunk = stmts.slice(i, i + MAX_STMTS_PER_FILE);
    var tmpFile = path.join(os.tmpdir(), 'seed-grammar-lane2-' + Date.now() + '-' + i + '.sql');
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

/** 读取数据文件（var grammarExercises = [...] 声明，vm 沙箱求值取全局） */
function loadGrammarData() {
  var sandbox = {};
  vm.runInNewContext(fs.readFileSync(DATA_FILE, 'utf8'), sandbox, { filename: DATA_FILE });
  var blocks = sandbox.grammarExercises;
  if (!Array.isArray(blocks) || blocks.length === 0) {
    throw new Error('grammar-exercises.js 未解析出 grammarExercises 数组');
  }
  blocks.forEach(function (b, i) {
    var where = b.id || ('(block #' + i + ')');
    if (!b.topic || !b.level || !Array.isArray(b.questions) || b.questions.length === 0) {
      throw new Error('[assert] 块缺 topic/level/questions: ' + where);
    }
    b.questions.forEach(function (q, j) {
      if (!q.sentence || !Array.isArray(q.options) || q.options.length !== 4) {
        throw new Error('[assert] 题目缺 sentence 或 options!=4: ' + where + ' q' + j);
      }
      if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length) {
        throw new Error('[assert] answer 越界: ' + where + ' q' + j);
      }
      if (!q.explanation) {
        throw new Error('[assert] 缺 explanation: ' + where + ' q' + j);
      }
    });
  });
  return blocks;
}

/** A1/A2=beginner，B1=intermediate，B2+=advanced */
function topicLevel(level) {
  if (level === 'A1' || level === 'A2') return 'beginner';
  if (level === 'B1') return 'intermediate';
  return 'advanced';
}

/** A1/A2=easy，B1=medium，B2+=hard */
function difficulty(level) {
  if (level === 'A1' || level === 'A2') return 'easy';
  if (level === 'B1') return 'medium';
  return 'hard';
}

async function seed() {
  try {
    var blocks = loadGrammarData();
    var totalQuestions = blocks.reduce(function (s, b) { return s + b.questions.length; }, 0);

    var stmts = [];

    // 幂等清空重建（顺序：FK 子表在前，grammar_topics 最后删）
    stmts.push('DELETE FROM grammar_results;');
    stmts.push('DELETE FROM grammar_progress;');
    stmts.push('DELETE FROM grammar_rules;');
    stmts.push('DELETE FROM grammar_exercises;');
    stmts.push('DELETE FROM grammar_topics;');

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      // topic_id 以 title 关联：子进程分批执行拿不到 last_row_id，沿用 (SELECT id ...)
      // 子查询定位（title 来自数据文件，块内唯一）
      stmts.push(
        'INSERT INTO grammar_topics (title, description, level, category, icon, exercise_count) VALUES (' +
        sqlStr(b.topic) + ', ' + sqlStr((b.titleCn || '') + '：' + (b.explanation ? b.explanation.cn : '')) + ', ' +
        sqlStr(topicLevel(b.level)) + ', ' + sqlStr(b.category || null) + ', ' + sqlStr(b.icon || null) + ', ' +
        b.questions.length + ');'
      );
      // 规则条目：title 序号化，content=规则原文，example 取示例英文轮转填充
      var rules = Array.isArray(b.rules) ? b.rules : [];
      var examples = Array.isArray(b.examples) ? b.examples : [];
      for (var j = 0; j < rules.length; j++) {
        stmts.push(
          'INSERT INTO grammar_rules (topic_id, title, content, example, order_index) VALUES (' +
          '(SELECT id FROM grammar_topics WHERE title = ' + sqlStr(b.topic) + '), ' +
          sqlStr('核心规则 ' + (j + 1)) + ', ' + sqlStr(rules[j]) + ', ' +
          sqlStr(examples.length ? examples[j % examples.length].en : '') + ', ' + j + ');'
        );
      }
      // 练习题：correct_answer 存选项文本（options[answer]）
      for (var k = 0; k < b.questions.length; k++) {
        var q = b.questions[k];
        stmts.push(
          'INSERT INTO grammar_exercises (topic_id, question_type, question_text, options, correct_answer, explanation, difficulty, is_active, xp_reward) VALUES (' +
          '(SELECT id FROM grammar_topics WHERE title = ' + sqlStr(b.topic) + '), ' +
          "'multiple_choice', " + sqlStr(q.sentence) + ', ' + sqlStr(JSON.stringify(q.options)) + ', ' +
          sqlStr(q.options[q.answer]) + ', ' + sqlStr(q.explanation) + ', ' + sqlStr(difficulty(b.level)) + ', 1, 5);'
        );
      }
    }
    console.log('[seed] blocks: ' + blocks.length + ' topics: ' + blocks.length + ' exercises: ' + totalQuestions);

    applySql(stmts, 'grammar');

    // 行数核验
    var nTopics = countRows('grammar_topics');
    var nRules = countRows('grammar_rules');
    var nEx = countRows('grammar_exercises');
    console.log('[seed] rows: topics=' + nTopics + ' rules=' + nRules + ' exercises=' + nEx);
    if (nTopics !== blocks.length || nEx !== totalQuestions) {
      throw new Error('行数核验失败: topics ' + nTopics + '/' + blocks.length + ', exercises ' + nEx + '/' + totalQuestions);
    }
    console.log('[seed] done');
  } catch (err) {
    console.error('[seed] error:', err.message);
    process.exit(1);
  }
}

seed();
