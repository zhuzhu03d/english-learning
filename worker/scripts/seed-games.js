/**
 * seed-games.js — D1 版（自 server/scripts/seed-games.js 移植，Wave1-泳道①）
 * 灌入 game_types + achievements 字典数据（P1 games 上线）。
 *
 * 内容数据与旧栈同源（内联常量拷贝自 server/scripts/seed-games.js）。
 * 生成转义过的 SQL 文件（INSERT 分批 ≤50 语句/文件，字符串单引号转义 ''），
 * 子进程执行 `npx wrangler d1 execute english_learning <目标> --file <file>`
 * （目标默认 --local；带 --remote 灌远端 D1），最后 --json SELECT 统计并打印实际入库行数。
 *
 * upsert 方言：ON DUPLICATE KEY UPDATE col=VALUES(col) →
 *   ON CONFLICT(<uk>) DO UPDATE SET col=excluded.col（语义对齐：只更新指定列）。
 * 用法（在 worker/ 目录）: node scripts/seed-games.js [--remote]（--remote 灌远端 D1，部署用）
 */

'use strict';

var fs = require('fs');
var path = require('path');
var os = require('os');
var { execFileSync } = require('child_process');

/* 内容数据（拷贝自 server/scripts/seed-games.js，逐条同源） */
var gameTypes = [
  [1, 'matching', '词汇配对', '将单词与释义配对', '🃏', 'vocabulary', '1-5', 1.0],
  [2, 'scramble', '字母重组', '把打乱的字母重新排列成单词', '🔤', 'vocabulary', '1-5', 1.0],
  [3, 'hangman', '猜词游戏', '根据提示猜出单词', '🎯', 'vocabulary', '1-5', 1.2],
  [4, 'quiz_battle', '知识问答', '选择题答题对战', '⚔️', 'mixed', '1-5', 1.5]
];

var achievements = [
  ['first_game', '初次游戏', '完成第一局游戏', '🎮', 'games'],
  ['perfect_game', '满分通关', '一局游戏全部答对', '💯', 'games'],
  ['games_10', '游戏达人', '累计完成 10 局游戏', '🏅', 'games'],
  ['games_50', '游戏大师', '累计完成 50 局游戏', '🏆', 'games']
];

var STATEMENTS_PER_FILE = 50; // 每个SQL文件的语句数上限（任务约定）

/* --remote：灌远端 D1（部署用）；默认灌本地库（wrangler dev 用的 .wrangler/） */
var D1_TARGET = process.argv.indexOf('--remote') >= 0 ? '--remote' : '--local';

function sqlVal(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function runWrangler(sqlFile) {
  return execFileSync('npx', ['wrangler', 'd1', 'execute', 'english_learning', D1_TARGET, '--file', sqlFile, '--json'], {
    cwd: path.join(__dirname, '..'),
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true,
    encoding: 'utf8'
  });
}

function main() {
  var stmts = [];

  // game_types：ON DUPLICATE KEY UPDATE name_cn=VALUES(name_cn), description=VALUES(description)
  for (var i = 0; i < gameTypes.length; i++) {
    var g = gameTypes[i];
    stmts.push(
      'INSERT INTO game_types (id, name, name_cn, description, icon, category, difficulty_range, points_multiplier) ' +
      'VALUES (' + g.map(sqlVal).join(', ') + ') ' +
      'ON CONFLICT(id) DO UPDATE SET name_cn=excluded.name_cn, description=excluded.description;'
    );
  }

  // achievements：ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description)
  for (var j = 0; j < achievements.length; j++) {
    var a = achievements[j];
    stmts.push(
      'INSERT INTO achievements (code, name, description, icon, category) ' +
      'VALUES (' + a.map(sqlVal).join(', ') + ') ' +
      'ON CONFLICT(code) DO UPDATE SET name=excluded.name, description=excluded.description;'
    );
  }

  // 分文件（≤50 语句/文件；本种子仅 8 条 → 1 个文件）
  var tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-games-'));
  for (var b = 0; b < stmts.length; b += STATEMENTS_PER_FILE) {
    var idx = b / STATEMENTS_PER_FILE;
    var sqlFile = path.join(tmpDir, 'seed-' + idx + '.sql');
    fs.writeFileSync(sqlFile, stmts.slice(b, b + STATEMENTS_PER_FILE).join('\n') + '\n');
    process.stdout.write('  executing file ' + (idx + 1) + ' (' + Math.min(STATEMENTS_PER_FILE, stmts.length - b) + ' statements) ... ');
    runWrangler(sqlFile);
    console.log('ok');
    fs.unlinkSync(sqlFile);
  }

  // 实际入库行数核验
  var countFile = path.join(tmpDir, 'seed-games-count.sql');
  fs.writeFileSync(countFile,
    'SELECT COUNT(*) AS game_types FROM game_types;\n' +
    'SELECT COUNT(*) AS achievements FROM achievements;\n');
  var out = runWrangler(countFile);
  fs.unlinkSync(countFile);
  fs.rmdirSync(tmpDir);
  var start = out.indexOf('[');
  var parsed = JSON.parse(out.slice(start));
  console.log('[seed] game_types rows in D1: ' + parsed[0].results[0].game_types);
  console.log('[seed] achievements rows in D1: ' + parsed[1].results[0].achievements);
  console.log('[seed] done');
}

main();
