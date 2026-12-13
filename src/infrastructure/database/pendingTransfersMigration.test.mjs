import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { MIGRATIONS } from './migrations/index.ts';
import { migration } from './migrations/010_pending_transfers.ts';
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

test('migración 010 conserva pendientes y habilita transferencias sobre versión 9', async () => {
  const { raw, db } = createDatabase();
  await runMigrations(db, MIGRATIONS.slice(0, 9));

  raw
    .prepare(
      `INSERT INTO accounts (id, name, type, balance, currency)
       VALUES ('acc_1', 'Cuenta', 'CHECKING', 0, 'USD')`
    )
    .run();
  raw
    .prepare(
      `INSERT INTO accounts (id, name, type, balance, currency)
       VALUES ('acc_2', 'Ahorros', 'FLEXIBLE_SAVINGS', 0, 'USD')`
    )
    .run();
  raw
    .prepare(
      `INSERT INTO pending_transactions (
        id, status, source, amount, type, description, date, dedupe_key,
        needs_review, possible_duplicate
      ) VALUES (?, 'PENDING', 'CSV', ?, ?, ?, ?, ?, 0, 0)`
    )
    .run('cap_csv', 12.5, 'EXPENSE', 'Comercio', '2026-12-07', 'csv-key');

  await migration.up(db);

  const old = raw.prepare('SELECT * FROM pending_transactions WHERE id = ?').get('cap_csv');
  assert.equal(old.source, 'CSV');
  assert.equal(old.amount, 12.5);
  assert.equal(old.type, 'EXPENSE');
  assert.equal(old.destination_account_id, null);

  raw
    .prepare(
      `INSERT INTO pending_transactions (
        id, status, source, amount, type, description, date, dedupe_key,
        needs_review, possible_duplicate, account_id, destination_account_id, transfer_role
      ) VALUES (?, 'PENDING', 'NOTIFICATION', ?, 'TRANSFER', ?, ?, ?, 0, 0, ?, ?, ?)`
    )
    .run('cap_transfer', 5, 'Cuentas', '2026-12-07', 'transfer-key', 'acc_2', 'acc_1', 'OUT');

  raw
    .prepare('INSERT INTO capture_event_links (event_key, pending_id) VALUES (?, ?)')
    .run('evt-out', 'cap_transfer');

  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM capture_event_links').get().count,
    1
  );

  await migration.up(db);
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM pending_transactions').get().count,
    2
  );
});
