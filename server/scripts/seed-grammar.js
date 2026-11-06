/**
 * seed-grammar.js — 语法内容灌库（内容源：data/grammar/grammar-exercises.js，单一事实源）
 * 数据文件含 12 大考点块 x 70 道选择题（时态10/冠词6/介词6/从句8/非谓语6/情态5/
 * 被动5/比较5/代词5/主谓一致4/倒装强调4/虚拟6；每题中文解析带口诀/对比）。
 * 本脚本把数据文件展开灌入三表：grammar_topics（12 考点）/ grammar_rules /
 * grammar_exercises（70 题，question_type='multiple_choice'）。
 * 映射口径：
 *   topic 行：title=块 topic 字段（英文），level 由块 level 推导（A1/A2=beginner，
 *     B1=intermediate，B2+=advanced），category/icon 取块字段，exercise_count=题数
 *   exercise 行：correct_answer 存正确选项文本（= options[answer]，与路由判分口径一致）、
 *     options 存 JSON 数组、difficulty 由 level 推导（A1/A2=easy，B1=medium，B2+=hard）、
 *     is_active=1、xp_reward=5
 * 幂等：与 seed-writing 同口径——每次运行先按 FK 子表→父表顺序清空
 *   （grammar_results → grammar_progress → grammar_rules → grammar_exercises →
 *   grammar_topics）再重建；用户答题记录一并清空（仅限种子环境）。
 * 用法: node scripts/seed-grammar.js   （npm run seed:grammar）
 */
'use strict';
require('dotenv').config();
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var pool = require('../config/database');

var DATA_FILE = path.resolve(__dirname, '..', '..', 'data', 'grammar', 'grammar-exercises.js');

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
  var blocks = loadGrammarData();
  var totalQuestions = blocks.reduce(function (s, b) { return s + b.questions.length; }, 0);

  try {
    // 幂等清空重建（顺序：FK 子表在前，grammar_topics 最后删）
    await pool.execute('DELETE FROM grammar_results');
    await pool.execute('DELETE FROM grammar_progress');
    await pool.execute('DELETE FROM grammar_rules');
    await pool.execute('DELETE FROM grammar_exercises');
    await pool.execute('DELETE FROM grammar_topics');

    var topicCount = 0;
    var ruleCount = 0;
    var exCount = 0;

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      var [res] = await pool.execute(
        'INSERT INTO grammar_topics (title, description, level, category, icon, exercise_count) VALUES (?, ?, ?, ?, ?, ?)',
        [b.topic, (b.titleCn || '') + '：' + (b.explanation ? b.explanation.cn : ''), topicLevel(b.level), b.category || null, b.icon || null, b.questions.length]
      );
      topicCount++;

      // 规则条目：title 序号化，content=规则原文，example 取示例英文轮转填充
      var rules = Array.isArray(b.rules) ? b.rules : [];
      var examples = Array.isArray(b.examples) ? b.examples : [];
      for (var j = 0; j < rules.length; j++) {
        await pool.execute(
          'INSERT INTO grammar_rules (topic_id, title, content, example, order_index) VALUES (?, ?, ?, ?, ?)',
          [res.insertId, '核心规则 ' + (j + 1), rules[j], examples.length ? examples[j % examples.length].en : '', j]
        );
        ruleCount++;
      }

      // 练习题：correct_answer 存选项文本（options[answer]）
      for (var k = 0; k < b.questions.length; k++) {
        var q = b.questions[k];
        await pool.execute(
          'INSERT INTO grammar_exercises (topic_id, question_type, question_text, options, correct_answer, explanation, difficulty, is_active, xp_reward) VALUES (?, "multiple_choice", ?, ?, ?, ?, ?, 1, 5)',
          [res.insertId, q.sentence, JSON.stringify(q.options), q.options[q.answer], q.explanation, difficulty(b.level)]
        );
        exCount++;
      }
    }

    console.log('[seed] blocks: ' + blocks.length + ' (考点 ' + blocks.map(function (b) { return b.titleCn || b.topic; }).join('/') + ')');
    console.log('[seed] topics: ' + topicCount);
    console.log('[seed] rules: ' + ruleCount);
    console.log('[seed] exercises: ' + exCount);
    console.log('[seed] done');
    process.exit(0);
  } catch (err) {
    console.error('[seed] error:', err.message);
    process.exit(1);
  }
}

seed();
