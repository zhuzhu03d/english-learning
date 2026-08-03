/**
 * seed-vocabulary.js
 *
 * Loads the CEFR vocabulary data files under ../data/vocabulary/ and inserts a
 * minimum-viable set of words into the `vocabulary` table (migration 012).
 *
 * Usage (from server/):
 *   node scripts/seed-vocabulary.js              # default LIMIT per level
 *   node scripts/seed-vocabulary.js --all        # insert every word
 *   node scripts/seed-vocabulary.js --limit=300  # custom per-level limit
 *
 * Env: relies on the same .env as the server (DB_HOST, DB_PORT, DB_USER,
 * DB_PASSWORD, DB_NAME). The 012_vocabulary_schema.sql migration must already
 * have been applied (it runs automatically on server startup).
 */

require('dotenv').config();

var fs = require('fs');
var path = require('path');
var vm = require('vm');
var mysql = require('mysql2/promise');

var DEFAULT_LIMIT = 200;

var LEVEL_FILES = [
  { file: 'beginner-a1.js', varName: 'vocabularyA1', level: 'A1', difficulty: 1 },
  { file: 'elementary-a2.js', varName: 'vocabularyA2', level: 'A2', difficulty: 2 },
  { file: 'intermediate-b1.js', varName: 'vocabularyB1', level: 'B1', difficulty: 3 },
  { file: 'upper-intermediate-b2.js', varName: 'vocabularyB2', level: 'B2', difficulty: 4 },
  { file: 'advanced-c1.js', varName: 'vocabularyC1', level: 'C1', difficulty: 5 },
  { file: 'mastery-c2.js', varName: 'vocabularyC2', level: 'C2', difficulty: 6 }
];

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

async function main() {
  var opts = parseArgs();
  console.log('Vocabulary seed: per-level limit = ' + (opts.all ? 'ALL' : opts.limit));

  var conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'english_learning',
    charset: 'utf8mb4'
  });

  var sql =
    'INSERT IGNORE INTO vocabulary ' +
    '(word, phonetic, part_of_speech, definition, translation, example_sentence, ' +
    ' example_translation, level, category, difficulty, frequency) ' +
    'VALUES ?';

  var totalInserted = 0;
  var totalSeen = 0;
  var batchSize = 200;

  for (var s = 0; s < LEVEL_FILES.length; s++) {
    var spec = LEVEL_FILES[s];
    console.log('[' + spec.level + '] loading ' + spec.file + ' ...');
    var raw = loadLevel(spec);
    var slice = opts.all ? raw : raw.slice(0, opts.limit);
    console.log('[' + spec.level + '] ' + slice.length + ' words to insert');

    var mapped = [];
    for (var i = 0; i < slice.length; i++) {
      var w = slice[i];
      if (!w || !w.word) continue;
      mapped.push(mapWord(w, spec, i));
    }

    for (var b = 0; b < mapped.length; b += batchSize) {
      var chunk = mapped.slice(b, b + batchSize);
      var [result] = await conn.query(sql, [chunk]);
      totalInserted += result.affectedRows;
    }
    totalSeen += slice.length;
  }

  await conn.end();

  console.log('--------------------------------------------------');
  console.log('Words seen:   ' + totalSeen);
  console.log('Words inserted (new, deduped by word): ' + totalInserted);
  var [checkConn] = [null];
  // quick count via a fresh connection (kept lightweight)
  var conn2 = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'english_learning'
  });
  var [rows] = await conn2.query('SELECT level, COUNT(*) AS cnt FROM vocabulary GROUP BY level ORDER BY level');
  await conn2.end();
  console.log('Vocabulary table totals by level:');
  rows.forEach(function (r) { console.log('  ' + r.level + ': ' + r.cnt); });
  console.log('Done.');
  process.exit(0);
}

main().catch(function (err) {
  console.error('Seed failed:', err.message);
  console.error('Ensure MySQL is running, .env is configured, and migration 012 has been applied.');
  process.exit(1);
});
