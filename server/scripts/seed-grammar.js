/**
 * seed-grammar.js — 灌入基础 grammar topics/exercises/rules（最小可用集）
 * 完整 data/grammar/grammar-exercises.js 的批量灌入需要健壮 parser，留后续。
 * 用法: node scripts/seed-grammar.js
 */
'use strict';
require('dotenv').config();
var pool = require('../config/database');

async function seed() {
  try {
    // 基础 topic（覆盖三个 level）
    var topics = [
      ['Present Simple', '一般现在时：表达习惯、事实、永恒真理', 'beginner', 'tenses', '⏰'],
      ['Past Simple', '一般过去时：表达过去发生的动作', 'beginner', 'tenses', '⏳'],
      ['Present Perfect', '现在完成时：过去动作对现在的影响', 'intermediate', 'tenses', '🔁'],
      ['Conditionals', '条件句：if 引导的假设句型', 'intermediate', 'clauses', '🔀'],
      ['Passive Voice', '被动语态：be + 过去分词', 'intermediate', 'voice', '🔄'],
      ['Reported Speech', '间接引语：转述他人话语', 'advanced', 'speech', '💬']
    ];

    var topicIds = {};
    for (var i = 0; i < topics.length; i++) {
      var [res] = await pool.execute(
        'INSERT INTO grammar_topics (title, description, level, category, icon, exercise_count) VALUES (?, ?, ?, ?, ?, 3)',
        topics[i]
      );
      topicIds[topics[i][0]] = res.insertId;

      // 每个主题加 2 条规则
      var rules = {
        'Present Simple': [['基本结构', 'Subject + base verb (+ s/es for he/she/it)', 'I play tennis every weekend.']],
        'Past Simple': [['基本结构', 'Subject + verb-ed (regular) / irregular past form', 'I visited my grandmother yesterday.']],
        'Present Perfect': [['基本结构', 'Subject + have/has + past participle', 'I have finished my homework.']],
        'Conditionals': [['第一条件句', 'If + present simple, will + base verb', 'If it rains, I will stay home.']],
        'Passive Voice': [['基本结构', 'Subject + be + past participle (+ by + agent)', 'The book was written by him.']],
        'Reported Speech': [['时态变化', '直接引语变间接引语时，时态通常往过去推一级', 'He said he was tired.']]
      };
      var r = rules[topics[i][0]];
      if (r) {
        for (var j = 0; j < r.length; j++) {
          await pool.execute(
            'INSERT INTO grammar_rules (topic_id, title, content, example, order_index) VALUES (?, ?, ?, ?, ?)',
            [res.insertId, r[j][0], r[j][1], r[j][2], j]
          );
        }
      }
    }
    console.log('[seed] topics: ' + topics.length);

    // 每个主题 3 道选择题
    var exercises = [
      // Present Simple
      ['Present Simple', 'She ___ to school every day.', '["go","goes","going","went"]', 'goes', '第三人称单数加 es', 'easy'],
      ['Present Simple', 'They ___ pizza on Fridays.', '["eats","eat","eating","ate"]', 'eat', '复数主语用动词原形', 'easy'],
      ['Present Simple', 'He ___ not like coffee.', '["do","does","is","has"]', 'does', '第三人称否定用 does not', 'easy'],
      // Past Simple
      ['Past Simple', 'I ___ a movie last night.', '["watch","watched","watching","watches"]', 'watched', '规则动词加 ed', 'easy'],
      ['Past Simple', 'She ___ to the store yesterday.', '["go","goes","went","gone"]', 'went', 'go 的过去式是 went', 'easy'],
      ['Past Simple', 'We ___ not see the rain.', '["do","did","were","was"]', 'did', '过去否定用 did not', 'easy'],
      // Present Perfect
      ['Present Perfect', 'I have ___ my homework.', '["finish","finished","finishing","finishes"]', 'finished', 'have + 过去分词', 'medium'],
      ['Present Perfect', 'She has ___ in London for 5 years.','["live","lived","living","lives"]', 'lived', 'has + 过去分词', 'medium'],
      ['Present Perfect', 'They have ___ the exam.', '["pass","passed","passing","passes"]', 'passed', 'have + 过去分词', 'medium'],
      // Conditionals
      ['Conditionals', 'If it ___ tomorrow, I will stay home.', '["rain","rains","rained","will rain"]', 'rains', 'if 从句用现在时', 'medium'],
      ['Conditionals', 'If I ___ rich, I would travel the world.', '["am","was","were","be"]', 'were', '第二条件句用 were', 'medium'],
      ['Conditionals', 'If you heat ice, it ___.', '["melts","melted","will melt","melting"]', 'melts', '零条件句用一般现在时', 'medium'],
      // Passive Voice
      ['Passive Voice', 'The book ___ by the author.', '["wrote","was written","writes","writing"]', 'was written', '被动：was + 过去分词', 'medium'],
      ['Passive Voice', 'English ___ all over the world.', '["speaks","is spoken","spoke","speaking"]', 'is spoken', '被动：is + 过去分词', 'medium'],
      ['Passive Voice', 'The house ___ last year.', '["built","was built","builds","building"]', 'was built', '过去被动：was + 过去分词', 'medium'],
      // Reported Speech
      ['Reported Speech', 'He said he ___ tired.', '["is","was","were","be"]', 'was', '间接引语时态后推', 'hard'],
      ['Reported Speech', 'She said she ___ go.', '["will","would","can","is"]', 'would', 'will 变 would', 'hard'],
      ['Reported Speech', 'They told us they ___ finished.', '["have","had","has","having"]', 'had', 'have 变 had', 'hard']
    ];

    var exCount = 0;
    for (var k = 0; k < exercises.length; k++) {
      var ex = exercises[k];
      var tid = topicIds[ex[0]];
      if (!tid) continue;
      await pool.execute(
        'INSERT INTO grammar_exercises (topic_id, question_type, question_text, options, correct_answer, explanation, difficulty, is_active, xp_reward) VALUES (?, "multiple_choice", ?, ?, ?, ?, ?, 1, 5)',
        [tid, ex[1], ex[2], ex[3], ex[4], ex[5]]
      );
      exCount++;
    }
    console.log('[seed] exercises: ' + exCount);
    console.log('[seed] done');
    process.exit(0);
  } catch (err) {
    console.error('[seed] error:', err.message);
    process.exit(1);
  }
}

seed();
