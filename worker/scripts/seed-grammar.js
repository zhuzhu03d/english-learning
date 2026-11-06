'use strict';

/* seed-grammar.js（D1 版，Wave1-②）— 灌入基础 grammar topics/rules/exercises
 * 自 server/scripts/seed-grammar.js 移植：不再走 mysql2 连接，改为
 * 「本脚本生成转义 SQL（每文件 ≤50 语句）→ 子进程 wrangler d1 execute --local 应用」。
 * 幂等：grammar_topics 已有数据时跳过（旧行为可重复灌入会产生重复行，这里收紧）。
 * 用法: cd worker && node scripts/seed-grammar.js
 */

var fs = require('fs');
var os = require('os');
var path = require('path');
var { spawnSync } = require('child_process');

var DB_NAME = 'english_learning';
var MAX_STMTS_PER_FILE = 50;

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
      runWrangler('d1 execute ' + DB_NAME + ' --local --file "' + tmpFile + '"');
    } finally {
      try { fs.unlinkSync(tmpFile); } catch (e) { /* temp cleanup best-effort */ }
    }
    console.log('[seed] applied ' + chunk.length + ' statements (' + label + ' chunk @' + i + ')');
  }
}

function countRows(table) {
  var out = runWrangler('d1 execute ' + DB_NAME + ' --local --command "SELECT COUNT(*) AS n FROM ' + table + '" --json');
  var parsed = JSON.parse(out.slice(out.indexOf('[')));
  return parsed[0].results[0].n;
}

async function seed() {
  try {
    var existing = countRows('grammar_topics');
    if (existing > 0) {
      console.log('[seed] grammar_topics already has ' + existing + ' rows, skip (idempotent)');
      return;
    }

    // 基础 topic（覆盖三个 level）
    var topics = [
      ['Present Simple', '一般现在时：表达习惯、事实、永恒真理', 'beginner', 'tenses', '⏰'],
      ['Past Simple', '一般过去时：表达过去发生的动作', 'beginner', 'tenses', '⏳'],
      ['Present Perfect', '现在完成时：过去动作对现在的影响', 'intermediate', 'tenses', '🔁'],
      ['Conditionals', '条件句：if 引导的假设句型', 'intermediate', 'clauses', '🔀'],
      ['Passive Voice', '被动语态：be + 过去分词', 'intermediate', 'voice', '🔄'],
      ['Reported Speech', '间接引语：转述他人话语', 'advanced', 'speech', '💬']
    ];

    var stmts = [];
    var rules = {
      'Present Simple': [['基本结构', 'Subject + base verb (+ s/es for he/she/it)', 'I play tennis every weekend.']],
      'Past Simple': [['基本结构', 'Subject + verb-ed (regular) / irregular past form', 'I visited my grandmother yesterday.']],
      'Present Perfect': [['基本结构', 'Subject + have/has + past participle', 'I have finished my homework.']],
      'Conditionals': [['第一条件句', 'If + present simple, will + base verb', 'If it rains, I will stay home.']],
      'Passive Voice': [['基本结构', 'Subject + be + past participle (+ by + agent)', 'The book was written by him.']],
      'Reported Speech': [['时态变化', '直接引语变间接引语时，时态通常往过去推一级', 'He said he was tired.']]
    };

    for (var i = 0; i < topics.length; i++) {
      var t = topics[i];
      stmts.push(
        'INSERT INTO grammar_topics (title, description, level, category, icon, exercise_count) VALUES (' +
        sqlStr(t[0]) + ', ' + sqlStr(t[1]) + ', ' + sqlStr(t[2]) + ', ' + sqlStr(t[3]) + ', ' + sqlStr(t[4]) + ', 3)'
      );
      // 每个主题加规则（以 title 关联 topic_id：本地 D1 单文件库 last_row_id 不跨语句可取，
      // 但子进程分批执行拿不到，改用 (SELECT id FROM grammar_topics WHERE title=...) 子查询）
      var r = rules[t[0]] || [];
      for (var j = 0; j < r.length; j++) {
        stmts.push(
          'INSERT INTO grammar_rules (topic_id, title, content, example, order_index) VALUES (' +
          '(SELECT id FROM grammar_topics WHERE title = ' + sqlStr(t[0]) + '), ' +
          sqlStr(r[j][0]) + ', ' + sqlStr(r[j][1]) + ', ' + sqlStr(r[j][2]) + ', ' + j + ')'
        );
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
      ['Present Perfect', 'She has ___ in London for 5 years.', '["live","lived","living","lives"]', 'lived', 'has + 过去分词', 'medium'],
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

    for (var k = 0; k < exercises.length; k++) {
      var ex = exercises[k];
      stmts.push(
        'INSERT INTO grammar_exercises (topic_id, question_type, question_text, options, correct_answer, explanation, difficulty, is_active, xp_reward) VALUES (' +
        '(SELECT id FROM grammar_topics WHERE title = ' + sqlStr(ex[0]) + '), ' +
        "'multiple_choice', " + sqlStr(ex[1]) + ', ' + sqlStr(ex[2]) + ', ' + sqlStr(ex[3]) + ', ' + sqlStr(ex[4]) + ', ' + sqlStr(ex[5]) + ', 1, 5)'
      );
    }
    console.log('[seed] exercises: ' + exercises.length);

    applySql(stmts, 'grammar');

    // 行数核验
    console.log('[seed] rows: topics=' + countRows('grammar_topics') +
      ' rules=' + countRows('grammar_rules') +
      ' exercises=' + countRows('grammar_exercises'));
    console.log('[seed] done');
  } catch (err) {
    console.error('[seed] error:', err.message);
    process.exit(1);
  }
}

seed();
