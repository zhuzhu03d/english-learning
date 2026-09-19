/**
 * seed-reading.js — 灌入基础 reading passages + questions（最小可用集）
 * 用法: node scripts/seed-reading.js
 */
'use strict';
require('dotenv').config();
var pool = require('../config/database');

async function seed() {
  try {
    var passages = [
      ['My Daily Routine', 'I wake up at 7 am every day. First, I brush my teeth and wash my face. Then I eat breakfast — usually toast and eggs. After breakfast, I go to school by bus. Classes start at 8:30. I have lunch at the school cafeteria with my friends. In the afternoon, I do my homework and play basketball. I eat dinner with my family at 6 pm. Before bed, I read a book for 30 minutes. I go to sleep at 10 pm.', 'A1', 'daily', 75, 2],
      ['The Weather Today', 'Today is a beautiful sunny day. The sky is clear and blue. The temperature is about 25 degrees. Many people are in the park enjoying the weather. Some children are playing on the swings. A few old people are doing tai chi under the trees. My friend and I are sitting on a bench eating ice cream. The weather forecast says tomorrow will be rainy, so we are enjoying the sunshine while we can.', 'A2', 'nature', 80, 2],
      ['Technology in Our Lives', 'Technology has changed the way we live, work, and communicate. Fifty years ago, people wrote letters that took weeks to arrive. Today, we send messages instantly around the world. Smartphones have become essential tools — we use them for banking, shopping, navigation, and entertainment. However, this convenience comes at a cost. Many people spend too much time on their phones, leading to less face-to-face interaction. Experts recommend setting boundaries: no phones during meals, and turning off screens an hour before bed. The key is to use technology as a tool, not let it control us.', 'B1', 'technology', 95, 3],
      ['The Importance of Sleep', 'Sleep is essential for our physical and mental health. During sleep, our bodies repair cells, consolidate memories, and regulate hormones. Adults need seven to nine hours of sleep per night, but studies show that one in three adults regularly gets less than seven hours. Chronic sleep deprivation has been linked to obesity, heart disease, diabetes, and depression. To improve sleep quality, experts recommend maintaining a consistent sleep schedule, avoiding caffeine after noon, and creating a dark, quiet sleeping environment. Exercise during the day can also help, but vigorous activity close to bedtime may have the opposite effect.', 'B2', 'health', 105, 4]
    ];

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

    // 每篇文章 2-3 题
    var questions = [
      // A1
      [0, 'multiple_choice', 'What time does the writer wake up?', '["6 am","7 am","8 am","9 am"]', '7 am', '第一段第一句', 5],
      [0, 'multiple_choice', 'What does the writer eat for breakfast?', '["Rice","Toast and eggs","Noodles","Fruit"]', 'Toast and eggs', '第一段第三句', 5],
      // A2
      [1, 'multiple_choice', 'How is the weather today?', '["Rainy","Sunny","Cloudy","Snowy"]', 'Sunny', '第一句', 5],
      [1, 'multiple_choice', 'What will the weather be tomorrow?', '["Sunny","Rainy","Windy","Cloudy"]', 'Rainy', '倒数第二句', 5],
      // B1
      [2, 'multiple_choice', 'How long did letters take 50 years ago?', '["Days","Weeks","Months","Hours"]', 'Weeks', '第二句', 10],
      [2, 'multiple_choice', 'What do experts recommend about phones during meals?', '["Use them","No phones","Only texting","Only calls"]', 'No phones', '倒数第三句', 10],
      [2, 'multiple_choice', 'What is the main idea of the passage?', '["Phones are bad","Technology is a tool to control","Use technology wisely","Stop using technology"]', 'Use technology wisely', '最后一句', 10],
      // B2
      [3, 'multiple_choice', 'How many adults get less than 7 hours of sleep?', '["1 in 2","1 in 3","1 in 4","1 in 5"]', '1 in 3', '第四句', 15],
      [3, 'multiple_choice', 'What is linked to chronic sleep deprivation?', '["Only obesity","Obesity, heart disease, diabetes, depression","Only depression","Only diabetes"]', 'Obesity, heart disease, diabetes, depression', '第五句', 15],
      [3, 'multiple_choice', 'When should you avoid caffeine?', '["After noon","After 6 pm","Never","Before bed"]', 'After noon', '倒数第三句', 15]
    ];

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
