/**
 * migrate.js — versioned, idempotent database migration runner.
 *
 * Improvements over the legacy in-server.js migrator (plan T3.1):
 *   - Tracks applied migrations in a `schema_migrations` version table, so each
 *     migration runs exactly once (no more re-running every SQL file on startup).
 *   - Uses a quote/comment-aware splitter instead of a naive `;` split, so
 *     `;` characters inside string literals / backtick identifiers / comments are
 *     no longer mistaken for statement terminators.
 *   - Extracted out of the startup path; runnable standalone via `npm run migrate`.
 *
 * Backfill safety: existing migrations 001-011 were applied by the legacy
 * migrator but never recorded. Because several of them contain non-idempotent
 * ALTER statements, this runner tolerates idempotency errors ("already exists",
 * "Duplicate column/key", "Multiple primary key") per statement so the first run
 * can record them as applied without failing.
 *
 * Usage:
 *   node scripts/migrate.js            # apply pending migrations
 *   DB_AUTO_MIGRATE=false node ...     # (server.js respects this to validate-only)
 */

require('dotenv').config();

var mysql = require('mysql2/promise');
var fs = require('fs');
var path = require('path');

function dbConfig(database) {
  return {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    charset: 'utf8mb4',
    database: database || undefined
  };
}

/**
 * Split a SQL script into individual statements, respecting single quotes,
 * double quotes, backtick identifiers, line comments (--) and block comments.
 * Statements that merely create/use a database are filtered out (handled separately).
 */
function splitSql(sql) {
  var statements = [];
  var current = '';
  var i = 0;
  var len = sql.length;
  var inSingle = false;
  var inDouble = false;
  var inBacktick = false;

  while (i < len) {
    var ch = sql[i];
    var two = sql.substring(i, i + 2);

    if (!inSingle && !inDouble && !inBacktick && two === '--') {
      var nl = sql.indexOf('\n', i);
      if (nl === -1) break;
      i = nl + 1;
      continue;
    }
    if (!inSingle && !inDouble && !inBacktick && two === '/*') {
      var end = sql.indexOf('*/', i + 2);
      if (end === -1) break;
      i = end + 2;
      continue;
    }

    if (ch === "'" && !inDouble && !inBacktick) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle && !inBacktick) {
      inDouble = !inDouble;
    } else if (ch === '`' && !inSingle && !inDouble) {
      inBacktick = !inBacktick;
    } else if (ch === ';' && !inSingle && !inDouble && !inBacktick) {
      var stmt = current.trim();
      if (stmt.length > 0) statements.push(stmt);
      current = '';
      i++;
      continue;
    }

    current += ch;
    i++;
  }

  var last = current.trim();
  if (last.length > 0) statements.push(last);
  return statements;
}

function isIgnoredStatement(stmt) {
  var upper = stmt.toUpperCase().replace(/^\s+/, '');
  return upper.indexOf('CREATE DATABASE') === 0 || upper.indexOf('USE ') === 0;
}

function isIdempotencyError(err) {
  var msg = (err && err.message) ? err.message : '';
  return msg.indexOf('already exists') !== -1 ||
    msg.indexOf('Duplicate column') !== -1 ||
    msg.indexOf('Duplicate key') !== -1 ||
    msg.indexOf('Multiple primary key') !== -1;
}

/**
 * Run all pending migrations. Returns { applied, skipped }.
 */
async function runMigrations() {
  var dbName = process.env.DB_NAME || 'english_learning';

  // 1. Ensure the database exists (connect without selecting a database).
  var root = await mysql.createConnection(dbConfig());
  await root.query(
    'CREATE DATABASE IF NOT EXISTS `' + dbName + '` DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci'
  );
  await root.end();

  // 2. Connect to the database (multipleStatements not needed; we run per-statement).
  var conn = await mysql.createConnection(dbConfig(dbName));

  // 3. Ensure the version table exists.
  await conn.query(
    'CREATE TABLE IF NOT EXISTS schema_migrations (' +
    '  version VARCHAR(255) NOT NULL PRIMARY KEY,' +
    '  filename VARCHAR(255) NULL,' +
    '  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP' +
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
  );

  var [appliedRows] = await conn.query('SELECT version FROM schema_migrations');
  var appliedSet = {};
  for (var a = 0; a < appliedRows.length; a++) {
    appliedSet[appliedRows[a].version] = true;
  }

  var dir = path.join(__dirname, '..', 'migrations');
  var files = fs.readdirSync(dir)
    .filter(function (f) { return f.endsWith('.sql'); })
    .sort();

  var appliedCount = 0;
  var pending = 0;

  for (var f = 0; f < files.length; f++) {
    var file = files[f];
    if (appliedSet[file]) continue;
    pending++;

    var sql = fs.readFileSync(path.join(dir, file), 'utf8');
    var statements = splitSql(sql);

    for (var s = 0; s < statements.length; s++) {
      var stmt = statements[s];
      if (isIgnoredStatement(stmt)) continue;
      try {
        await conn.query(stmt);
      } catch (err) {
        if (isIdempotencyError(err)) {
          // Safe to ignore during backfill of previously-applied migrations.
          continue;
        }
        await conn.end();
        throw new Error('Migration "' + file + '" failed: ' + err.message);
      }
    }

    await conn.query('INSERT INTO schema_migrations (version, filename) VALUES (?, ?)', [file, file]);
    appliedCount++;
    console.log('  [migrate] applied: ' + file);
  }

  await conn.end();

  if (pending === 0) {
    console.log('  [migrate] no pending migrations (' + files.length + ' on record)');
  } else {
    console.log('  [migrate] applied ' + appliedCount + ' migration(s)');
  }

  return { applied: appliedCount, pending: pending };
}

module.exports = { runMigrations: runMigrations, splitSql: splitSql };

if (require.main === module) {
  runMigrations()
    .then(function () {
      console.log('  [migrate] done');
      process.exit(0);
    })
    .catch(function (err) {
      console.error('  [migrate] FAILED:', err.message);
      process.exit(1);
    });
}
