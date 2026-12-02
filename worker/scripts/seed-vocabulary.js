/**
 * seed-vocabulary.js — D1 版（自 server/scripts/seed-vocabulary.js 移植，Wave1-泳道①）
 *
 * 读取与旧栈同源的 CEFR 词汇数据（仓库根 data/vocabulary/*.js，vm 加载），
 * 生成转义过的 SQL 文件（INSERT 分批 ≤50 语句/文件，字符串单引号转义 ''），
 * 子进程执行 `npx wrangler d1 execute english_learning <目标> --file <file>`
 * （目标默认 --local；带 --remote 灌远端 D1），最后用 --json 的 SELECT 统计并
 * 打印各等级实际入库行数。
 *
 * 用法（在 worker/ 目录）：
 *   node scripts/seed-vocabulary.js              # 默认每级 LIMIT 200（同旧栈）
 *   node scripts/seed-vocabulary.js --all        # 全量
 *   node scripts/seed-vocabulary.js --limit=300  # 自定义每级上限
 *   加 --remote 灌远端 D1（部署用，见 DEPLOY.md 第 2 步）
 *
 * 与旧栈差异：MySQL batch INSERT VALUES ? → INSERT OR IGNORE 内联字面量
 * （每语句 10 行多值、每文件 ≤50 语句；列有 UNIQUE(word)，IGNORE 语义与
 * 旧栈 INSERT IGNORE 一致）。临时 SQL 文件写入 os.tmpdir()。
 */

'use strict';

var fs = require('fs');
var path = require('path');
var os = require('os');
var vm = require('vm');
var { execFileSync } = require('child_process');

var DEFAULT_LIMIT = 200;
var ROWS_PER_STATEMENT = 10;   // 每条 INSERT 的行数（内联字面量，不受 100 绑定参数限制）
var STATEMENTS_PER_FILE = 50;  // 每个SQL文件的语句数上限（任务约定）

/* --remote：灌远端 D1（部署用）；默认灌本地库（wrangler dev 用的 .wrangler/） */
var D1_TARGET = process.argv.indexOf('--remote') >= 0 ? '--remote' : '--local';

var LEVEL_FILES = [
  { file: 'beginner-a1.js', varName: 'vocabularyA1', level: 'A1', difficulty: 1 },
  { file: 'elementary-a2.js', varName: 'vocabularyA2', level: 'A2', difficulty: 2 },
  { file: 'intermediate-b1.js', varName: 'vocabularyB1', level: 'B1', difficulty: 3 },
  { file: 'upper-intermediate-b2.js', varName: 'vocabularyB2', level: 'B2', difficulty: 4 },
  { file: 'advanced-c1.js', varName: 'vocabularyC1', level: 'C1', difficulty: 5 },
  { file: 'mastery-c2.js', varName: 'vocabularyC2', level: 'C2', difficulty: 6 }
];

var INSERT_SQL = 'INSERT OR IGNORE INTO vocabulary ' +
  '(word, phonetic, part_of_speech, definition, translation, example_sentence, ' +
  'example_translation, level, category, difficulty, frequency) VALUES ';

function parseArgs() {
  var argv = process.argv.slice(2);
  var opts = { limit: DEFAULT_LIMIT, all: false };
  for (var i = 0; i < argv.length; i++) {
    var a = argv[i];
    if (a === '--all') {
      opts.all = true;
    } else if (a.indexOf('--limit=') === 0) {
      opts.limit = parseInt(a.substring(8), 10) || DEFAULT_LIMIT;
    }
  }
  return opts;
}

/* 与 server/scripts/seed-vocabulary.js 相同的加载器：vm 隔离执行数据文件 */
function loadLevel(spec) {
  var filePath = path.join(__dirname, '..', '..', 'data', 'vocabulary', spec.file);
  if (!fs.existsSync(filePath)) {
    console.warn('  [skip] data file not found: ' + spec.file);
    return [];
  }
  var content = fs.readFileSync(filePath, 'utf8');
  var sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(content, sandbox);
  var raw = sandbox[spec.varName];
  if (!Array.isArray(raw)) {
    console.warn('  [skip] no array "' + spec.varName + '" in ' + spec.file);
    return [];
  }
  return raw;
}

/* SQL 字面量转义：单引号 → ''；空值 → NULL */
function sqlVal(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return "'" + String(v).replace(/'/g, "''") + "'";
}

/* 与旧栈 mapWord 相同的列映射 */
function mapWord(raw, spec, index) {
  var category = 'general';
  if (Array.isArray(raw.tags) && raw.tags.length > 0) {
    category = String(raw.tags[0]).toLowerCase();
  }
  return [
    String(raw.word || '').trim(),
    raw.phonetic || null,
    raw.pos || null,
    null,                       // definition (English) - not present in source data
    raw.meaning || null,        // translation (Chinese)
    raw.example || null,        // example_sentence
    null,                       // example_translation
    spec.level,
    category,
    spec.difficulty,
    index                       // frequency proxy: lower index = more common
  ];
}

/* 行数组 → 多值 INSERT 语句（10 行/语句） */
function buildStatements(rows) {
  var stmts = [];
  for (var i = 0; i < rows.length; i += ROWS_PER_STATEMENT) {
    var chunk = rows.slice(i, i + ROWS_PER_STATEMENT);
    var values = chunk.map(function(r) {
      return '(' + r.map(sqlVal).join(', ') + ')';
    }).join(',\n  ');
    stmts.push(INSERT_SQL + values + ';');
  }
  return stmts;
}

/* 语句数组 → ≤50 语句/文件的 SQL 文件列表 */
function chunkFiles(stmts) {
  var files = [];
  for (var i = 0; i < stmts.length; i += STATEMENTS_PER_FILE) {
    files.push(stmts.slice(i, i + STATEMENTS_PER_FILE).join('\n') + '\n');
  }
  return files;
}

function runWrangler(sqlFile) {
  execFileSync('npx', ['wrangler', 'd1', 'execute', 'english_learning', D1_TARGET, '--file', sqlFile, '--json'], {
    cwd: path.join(__dirname, '..'),
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true // Windows 下 npx 需要 shell 解析
  });
}

/* 入库行数核验：--json 解析 SELECT COUNT */
function countByLevel() {
  var countSql = 'SELECT level, COUNT(*) AS cnt FROM vocabulary GROUP BY level ORDER BY level;\n' +
    "SELECT 'TOTAL' AS level, COUNT(*) AS cnt FROM vocabulary;\n";
  var tmpFile = path.join(os.tmpdir(), 'seed-vocab-count-' + Date.now() + '.sql');
  fs.writeFileSync(tmpFile, countSql);
  var out = execFileSync('npx', ['wrangler', 'd1', 'execute', 'english_learning', D1_TARGET, '--file', tmpFile, '--json'], {
    cwd: path.join(__dirname, '..'),
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true,
    encoding: 'utf8'
  });
  fs.unlinkSync(tmpFile);
  /* stdout 可能夹带 wrangler 的非 JSON 日志行，截取首个 '[' 起的 JSON 数组 */
  var start = out.indexOf('[');
  var parsed = JSON.parse(out.slice(start));
  return parsed[0].results || [];
}

function main() {
  var opts = parseArgs();
  console.log('Vocabulary seed (D1 ' + D1_TARGET.slice(2) + '): per-level limit = ' + (opts.all ? 'ALL' : opts.limit));

  var allRows = [];
  var totalSeen = 0;

  for (var s = 0; s < LEVEL_FILES.length; s++) {
    var spec = LEVEL_FILES[s];
    console.log('[' + spec.level + '] loading ' + spec.file + ' ...');
    var raw = loadLevel(spec);
    var slice = opts.all ? raw : raw.slice(0, opts.limit);

    var mapped = [];
    for (var i = 0; i < slice.length; i++) {
      var w = slice[i];
      if (!w || !w.word) continue;
      mapped.push(mapWord(w, spec, i));
    }
    console.log('[' + spec.level + '] ' + mapped.length + ' words to insert');
    allRows = allRows.concat(mapped);
    totalSeen += slice.length;
  }

  var stmts = buildStatements(allRows);
  var files = chunkFiles(stmts);
  console.log('Generating ' + files.length + ' SQL file(s), ' + stmts.length + ' statements for ' + allRows.length + ' rows ...');

  var tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-vocab-'));
  for (var f = 0; f < files.length; f++) {
    var sqlFile = path.join(tmpDir, 'seed-' + f + '.sql');
    fs.writeFileSync(sqlFile, files[f]);
    process.stdout.write('  executing file ' + (f + 1) + '/' + files.length + ' ... ');
    runWrangler(sqlFile);
    console.log('ok');
    fs.unlinkSync(sqlFile);
  }
  fs.rmdirSync(tmpDir);

  var counts = countByLevel();
  console.log('--------------------------------------------------');
  console.log('Words seen:   ' + totalSeen);
  console.log('Vocabulary table totals by level (actual rows in D1):');
  var total = 0;
  counts.forEach(function(r) {
    console.log('  ' + r.level + ': ' + r.cnt);
    total += r.cnt;
  });
  console.log('  TOTAL: ' + total);
  console.log('Done.');
}

main();
