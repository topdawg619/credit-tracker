#!/usr/bin/env node
/**
 * migrate.js — SQLite migration runner for Credit Card Tracker
 *
 * Usage:
 *   node migrate.js              — run all pending migrations
 *   node migrate.js --seed       — run migrations + seed data
 *   node migrate.js --reset      — drop DB and re-run from scratch
 *
 * Requires: better-sqlite3
 *   npm install better-sqlite3
 */

'use strict';

const path    = require('path');
const fs      = require('fs');
const Database = require('better-sqlite3');

// ── Config ──────────────────────────────────────────────────────────────────
const DB_PATH        = process.env.DB_PATH  || path.join(__dirname, 'credit_tracker.db');
const MIGRATIONS_DIR = __dirname;

// Files are applied in lexicographic order (001_, 002_, …)
const MIGRATION_PATTERN = /^\d{3}_.*\.sql$/;

// ── Args ─────────────────────────────────────────────────────────────────────
const args  = process.argv.slice(2);
const SEED  = args.includes('--seed');
const RESET = args.includes('--reset');

// ── Main ─────────────────────────────────────────────────────────────────────
function run () {
  if (RESET && fs.existsSync(DB_PATH)) {
    console.log(`🗑  Removing existing database: ${DB_PATH}`);
    fs.unlinkSync(DB_PATH);
  }

  const db = new Database(DB_PATH);
  console.log(`📂  Database: ${DB_PATH}`);

  // Enable WAL + foreign keys
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Create migrations tracking table
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      filename   TEXT    NOT NULL UNIQUE,
      applied_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const applied = new Set(
    db.prepare('SELECT filename FROM _migrations').all().map(r => r.filename)
  );

  const sqlFiles = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => MIGRATION_PATTERN.test(f))
    .sort();

  // Always skip seed file unless --seed is passed
  const toApply = sqlFiles.filter(f => {
    if (!SEED && f.includes('seed')) return false;
    return !applied.has(f);
  });

  if (toApply.length === 0) {
    console.log('✅  No pending migrations.');
  } else {
    for (const file of toApply) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      console.log(`⚙️   Applying: ${file}`);
      db.exec(sql);
      db.prepare('INSERT OR IGNORE INTO _migrations (filename) VALUES (?)').run(file);
      console.log(`✅  Applied:  ${file}`);
    }
  }

  // Summary
  const cardCount    = db.prepare('SELECT COUNT(*) as n FROM cards').get().n;
  const paymentCount = db.prepare('SELECT COUNT(*) as n FROM payments').get().n;
  console.log(`\n📊  Summary after migration:`);
  console.log(`    cards:    ${cardCount}`);
  console.log(`    payments: ${paymentCount}`);

  db.close();
  console.log('\n🎉  Migration complete.\n');
}

run();
