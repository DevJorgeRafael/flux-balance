import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { migration } from './migrations/009_capture_rules_synthetic.ts';
import { CAPTURE_DDL } from './migrations/007_capture.ts';

function createDatabase() {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');

  const db = {
    async execAsync(sql) {
      raw.exec(sql);
    },
    async runAsync(sql, params = []) {
      const result = raw.prepare(sql).run(...params);
      return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
    },
    async getFirstAsync(sql, params = []) {
      return raw.prepare(sql).get(...params) ?? null;
    },
    async getAllAsync(sql, params = []) {
      return raw.prepare(sql).all(...params);
    },
    async withExclusiveTransactionAsync(task) {
      raw.exec('BEGIN EXCLUSIVE');
      try {
        await task(db);
        raw.exec('COMMIT');
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
  };

  return { raw, db };
}

function hasSyntheticColumn(raw) {
  return raw
    .prepare('PRAGMA table_info(capture_rules)')
    .all()
    .some((column) => column.name === 'synthetic');
}

test('la migración 009 marca los presets sintéticos sobre una base versión 8', async () => {
  const { raw, db } = createDatabase();
  raw.exec(CAPTURE_DDL);
  raw.exec(
    `CREATE TABLE capture_rules (
      id TEXT PRIMARY KEY NOT NULL,
      source TEXT NOT NULL,
      bank_id TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0
    )`
  );
  raw
    .prepare(
      "INSERT INTO capture_rules (id, source, bank_id, enabled) VALUES (?, 'NOTIFICATION', 'pichincha', 1)"
    )
    .run('pichincha_compra_sintetica');
  raw.exec('PRAGMA user_version = 8;');

  assert.equal(raw.prepare('PRAGMA user_version').get().user_version, 8);
  assert.equal(hasSyntheticColumn(raw), false);

  await migration.up(db);

  assert.equal(raw.prepare('PRAGMA user_version').get().user_version, 8);
  assert.equal(hasSyntheticColumn(raw), true);
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM capture_rules WHERE synthetic = 1').get().count,
    1
  );
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM capture_rules WHERE enabled = 1').get().count,
    1
  );

  await migration.up(db);
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM capture_rules').get().count,
    1
  );
});
