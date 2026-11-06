/**
 * seed-listening.js — 灌入 listening 内容：对话 20 篇 + 听写短文 16 篇（共 36 条）
 * 内容源: data/listening/listening-exercises.js（2026-11 扩充批次：对话 listen-019~028
 *   A2×3/B1×4/B2×3，听写 listen-029~036 A2×3/B1×3/B2×2）。seed 改为直接读源文件
 *   （vm 沙箱求值 var listeningExercises 声明，与 seed-reading.js 同模式，worker 版同构），
 *   不再内联，内容零漂移，游客/登录两条路径同源。
 * 用法: node scripts/seed-listening.js  （npm run seed:listening）
 * 幂等: 每次运行先清空 listening 内容表再重建（用户进度表经 FK CASCADE 一并清空，仅限种子环境）
 * 口径: paragraph_order 从 0 开始（与 /dictation 的 paragraphIndex >= 0 校验一致）；
 *       difficulty 由 level 推导 A1/A2=1 B1/B2=2 C1/C2=3；duration 按词数/2.5wps 估算。
 */
'use strict';
require('dotenv').config();
var pool = require('../config/database');

/** 读取数据文件（var listeningExercises = [...] 声明，vm 沙箱求值取全局） */
function loadListeningData() {
  var fs = require('fs');
  var vm = require('vm');
  var path = require('path');
  var DATA_FILE = path.resolve(__dirname, '..', '..', 'data', 'listening', 'listening-exercises.js');
  var sandbox = {};
  vm.runInNewContext(fs.readFileSync(DATA_FILE, 'utf8'), sandbox, { filename: DATA_FILE });
  var items = sandbox.listeningExercises;
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('listening-exercises.js 未解析出 listeningExercises 数组');
  }
  return items;
}

async function seed() {
  try {
    var ITEMS = loadListeningData();

    // 清空重建（顺序：无 FK 的题表先删，父表最后删）
    await pool.execute('DELETE FROM listening_questions');
    await pool.execute('DELETE FROM dictation_results');
    await pool.execute('DELETE FROM listening_completions');
    await pool.execute('DELETE FROM script_completions');
    await pool.execute('DELETE FROM script_paragraphs');
    await pool.execute('DELETE FROM listening_dialogues');
    await pool.execute('DELETE FROM listening_scripts');

    var dialogueCount = 0;
    var scriptCount = 0;
    var questionCount = 0;
    var paragraphCount = 0;

    for (var i = 0; i < ITEMS.length; i++) {
      var item = ITEMS[i];
      var difficulty = levelToDifficulty(item.level);
      var duration = estimateDuration(item);

      var isDialogue = item.type === 'dialogue';
      var contentId;
      if (isDialogue) {
        var [dRes] = await pool.execute(
          'INSERT INTO listening_dialogues (title, level, category, difficulty, duration, dialogue_lines, translation, key_phrases) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [item.title, item.level, item.category || 'daily life', difficulty, duration,
            JSON.stringify(item.script), item.translation || null,
            item.keyPhrases ? JSON.stringify(item.keyPhrases) : null]
        );
        contentId = dRes.insertId;
        dialogueCount++;
      } else {
        var [sRes] = await pool.execute(
          'INSERT INTO listening_scripts (title, level, category, difficulty, duration) VALUES (?, ?, ?, ?, ?)',
          [item.title, item.level, item.category || 'daily life', difficulty, duration]
        );
        contentId = sRes.insertId;
        scriptCount++;

        var cnLines = (item.translation || '').split('\n');
        for (var p = 0; p < item.script.length; p++) {
          await pool.execute(
            'INSERT INTO script_paragraphs (script_id, paragraph_order, speaker, english_text, cn_text) VALUES (?, ?, ?, ?, ?)',
            [contentId, p, item.script[p].speaker || 'Narrator', item.script[p].text,
              cnLines[p] || null]
          );
          paragraphCount++;
        }
      }

      var questions = item.questions || [];
      for (var q = 0; q < questions.length; q++) {
        await pool.execute(
          'INSERT INTO listening_questions (item_type, item_id, question_text, options, correct_index, order_index) VALUES (?, ?, ?, ?, ?, ?)',
          [isDialogue ? 'dialogue' : 'script', contentId, questions[q].question,
            JSON.stringify(questions[q].options), questions[q].answer, q]
        );
        questionCount++;
      }
    }

    console.log('[seed] dialogues: ' + dialogueCount + ', scripts: ' + scriptCount + ', paragraphs: ' + paragraphCount + ', questions: ' + questionCount);
    console.log('[seed] done');
    process.exit(0);
  } catch (err) {
    console.error('[seed] error:', err.message);
    process.exit(1);
  }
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

seed();
