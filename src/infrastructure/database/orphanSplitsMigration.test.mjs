import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { MIGRATIONS } from './migrations/index.ts';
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

function userVersion(raw) {
  return raw.prepare('PRAGMA user_version').get().user_version;
}

function splitIds(raw) {
  return raw
    .prepare('SELECT id FROM transaction_splits ORDER BY id ASC')
    .all()
    .map((row) => row.id);
}

function seedValidSplit(raw) {
  raw
    .prepare(
      `INSERT INTO accounts (id, name, type, balance, currency)
       VALUES ('acc_1', 'acc_1', 'CHECKING', 90, 'USD')`
    )
    .run();
  raw
    .prepare(
      `INSERT INTO transactions (id, type, total_amount, date, created_at)
       VALUES ('tx_1', 'EXPENSE', 10, '2026-12-01', '2026-12-01T09:00:00.000Z')`
    )
    .run();
  raw
    .prepare(
      `INSERT INTO transaction_splits (id, transaction_id, account_id, category_id, amount)
       VALUES ('sp_valid', 'tx_1', 'acc_1', 'cat_test', 10)`
    )
    .run();
}

test('la migración 012 borra las splits huérfanas y conserva las válidas', async () => {
  const { raw, db } = createDatabase();
  await runMigrations(db, MIGRATIONS.slice(0, 11));
  assert.equal(userVersion(raw), 11);

  seedValidSplit(raw);

  // Huérfanas como las legadas: con FK apagadas se cuelan dos filas, una
  // sin cuenta y otra sin movimiento.
  raw.exec('PRAGMA foreign_keys = OFF;');
  raw
    .prepare(
      `INSERT INTO transaction_splits (id, transaction_id, account_id, category_id, amount)
       VALUES ('sp_no_account', 'tx_1', 'acc_missing', 'cat_test', 5)`
    )
    .run();
  raw
    .prepare(
      `INSERT INTO transaction_splits (id, transaction_id, account_id, category_id, amount)
       VALUES ('sp_no_tx', 'tx_missing', 'acc_1', 'cat_test', 7)`
    )
    .run();
  raw.exec('PRAGMA foreign_keys = ON;');

  assert.equal(raw.prepare('PRAGMA foreign_key_check').all().length, 2);

  await runMigrations(db);

  assert.equal(userVersion(raw), 12);
  assert.deepEqual(splitIds(raw), ['sp_valid']);
  assert.equal(raw.prepare('PRAGMA foreign_key_check').all().length, 0);
});

test('la limpieza es idempotente y no toca una base sin huérfanas', async () => {
  const { raw, db } = createDatabase();
  await runMigrations(db, MIGRATIONS.slice(0, 11));
  seedValidSplit(raw);

  await runMigrations(db);
  assert.equal(userVersion(raw), 12);
  assert.deepEqual(splitIds(raw), ['sp_valid']);

  await runMigrations(db);
  assert.equal(userVersion(raw), 12);
  assert.deepEqual(splitIds(raw), ['sp_valid']);
});
