import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { MIGRATIONS } from './migrations/index.ts';
import { migration } from './migrations/008_capture_rules.ts';
import { runMigrations } from './migrationRunner.ts';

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

function insertCsvPending(raw) {
  raw
    .prepare(
      `INSERT INTO pending_transactions (
        id, status, source, amount, type, description, date, dedupe_key,
        needs_review, possible_duplicate
      ) VALUES (?, 'PENDING', 'CSV', ?, ?, ?, ?, ?, 0, 0)`
    )
    .run('cap_csv_1', 12.5, 'EXPENSE', 'Comercio CSV', '2026-12-07', 'csv-key-1');
}

test('la migración 008 conserva pendientes CSV y amplía source a NOTIFICATION', async () => {
  const { raw, db } = createDatabase();
  await runMigrations(db, MIGRATIONS.slice(0, 7));
  assert.equal(raw.prepare('PRAGMA user_version').get().user_version, 7);

  insertCsvPending(raw);

  await runMigrations(db);

  assert.equal(raw.prepare('PRAGMA user_version').get().user_version, 12);
  const old = raw
    .prepare('SELECT * FROM pending_transactions WHERE id = ?')
    .get('cap_csv_1');
  assert.equal(old.source, 'CSV');
  assert.equal(old.amount, 12.5);
  assert.equal(old.dedupe_key, 'csv-key-1');
  assert.equal(old.status, 'PENDING');

  raw
    .prepare(
      `INSERT INTO pending_transactions (
        id, status, source, amount, type, description, date, dedupe_key,
        needs_review, event_key, bank_reference
      ) VALUES (?, 'PENDING', 'NOTIFICATION', ?, ?, ?, ?, ?, 0, ?, ?)`
    )
    .run(
      'cap_notif_1',
      8.75,
      'EXPENSE',
      'Comercio NFC',
      '2026-12-07',
      'notif-key-1',
      'pichincha:pkg:123.456',
      'REF-1'
    );

  assert.equal(
    raw.prepare('SELECT source FROM pending_transactions WHERE id = ?').get('cap_notif_1').source,
    'NOTIFICATION'
  );
  assert.throws(
    () =>
      raw
        .prepare(
          `INSERT INTO pending_transactions (
            id, status, source, amount, type, description, date, dedupe_key,
            needs_review, event_key
          ) VALUES (?, 'PENDING', 'NOTIFICATION', ?, ?, ?, ?, ?, 0, ?)`
        )
        .run('cap_notif_2', 8.75, 'EXPENSE', 'Otro', '2026-12-07', 'other-key', 'pichincha:pkg:123.456'),
    /UNIQUE constraint failed/
  );
});

test('la siembra de capture_rules es idempotente y marca los presets sintéticos', async () => {
  const { raw, db } = createDatabase();
  await runMigrations(db, MIGRATIONS.slice(0, 7));
  await migration.up(db);

  const firstCount = raw.prepare('SELECT COUNT(*) AS count FROM capture_rules').get().count;
  assert.equal(firstCount, 3);
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM capture_rules WHERE enabled = 1').get().count,
    3
  );
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM capture_rules WHERE synthetic = 1').get().count,
    3
  );
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM capture_rules WHERE bank_id = ?').get('pichincha').count,
    3
  );

  await migration.up(db);
  assert.equal(raw.prepare('SELECT COUNT(*) AS count FROM capture_rules').get().count, firstCount);
});
