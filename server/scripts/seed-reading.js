/**
 * seed-reading.js — 灌入基础 reading passages + questions（最小可用集）
 * 用法: node scripts/seed-reading.js
 */
'use strict';
require('dotenv').config();
var pool = require('../config/database');

async function seed() {
  try {
    // 内容源与游客/离线路径同源：data/reading/reading-passages.js（32 篇）
    // vm 沙箱求值 var readingPassages 声明（与 worker/scripts/seed-reading.js 同模式）
    var fs = require('fs');
    var vm = require('vm');
    var path = require('path');
    var DATA_FILE = path.resolve(__dirname, '..', '..', 'data', 'reading', 'reading-passages.js');
    var sandbox = {};
    vm.runInNewContext(fs.readFileSync(DATA_FILE, 'utf8'), sandbox, { filename: DATA_FILE });
    var source = sandbox.readingPassages;
    if (!Array.isArray(source) || source.length === 0) {
      throw new Error('reading-passages.js 未解析出 readingPassages 数组');
    }

    var passages = source.map(function(p) {
      return [p.title, p.passage, p.level, p.category, p.wordCount, Math.max(2, Math.round(p.wordCount / 25))];
    });

    var passageIds = [];
    for (var i = 0; i < passages.length; i++) {
      var p = passages[i];
      var [res] = await pool.execute(
        'INSERT INTO reading_passages (title, content, level, category, word_count, reading_time_estimate) VALUES (?, ?, ?, ?, ?, ?)',
        p
      );
      passageIds.push(res.insertId);
    }
    console.log('[seed] passages: ' + passages.length);

    // 题目自内容源逐篇生成（options[answer] 为正确项；分值按级别 A1/A2=5 B1=10 B2+=15）
    var questions = [];
    for (var pi = 0; pi < source.length; pi++) {
      var srcP = source[pi];
      var pts = (srcP.level === 'A1' || srcP.level === 'A2') ? 5 : (srcP.level === 'B1' ? 10 : 15);
      (srcP.questions || []).forEach(function(q) {
        questions.push([pi, 'multiple_choice', q.question, JSON.stringify(q.options), q.options[q.answer], q.explanation || '', pts]);
      });
    }

    var qCount = 0;
    for (var k = 0; k < questions.length; k++) {
      var q = questions[k];
      await pool.execute(
        'INSERT INTO reading_questions (passage_id, question_type, question_text, options, correct_answer, explanation, order_index, points, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)',
        [passageIds[q[0]], q[1], q[2], q[3], q[4], q[5], k, q[6]]
      );
      qCount++;
    }
    console.log('[seed] questions: ' + qCount);
    console.log('[seed] done');
    process.exit(0);
  } catch (err) {
    console.error('[seed] error:', err.message);
    process.exit(1);
  }
}

seed();
