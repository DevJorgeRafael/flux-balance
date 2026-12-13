import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { BASELINE_DDL } from './migrations/001_baseline.ts';
import { migration } from './migrations/007_capture.ts';
import { MIGRATIONS } from './migrations/index.ts';
import { runMigrations } from './migrationRunner.ts';

function createDatabase() {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  raw.exec(BASELINE_DDL);

  const db = {
    async execAsync(sql) {
      raw.exec(sql);
    },
  };

  return { raw, db };
}

function createMigratedDatabase() {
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

test('la migración 007 se aplica sobre una base real en versión 6 con datos', async () => {
  const { raw, db } = createMigratedDatabase();
  await runMigrations(db, MIGRATIONS.slice(0, 6));
  assert.equal(raw.prepare('PRAGMA user_version').get().user_version, 6);

  raw
    .prepare(
      `INSERT INTO accounts (id, name, type, balance, currency)
       VALUES ('acc-1', 'Cuenta', 'CHECKING', 100, 'USD')`
    )
    .run();
  raw
    .prepare(
      `INSERT INTO transactions (id, type, total_amount, description, date)
       VALUES ('tx-1', 'EXPENSE', 25, 'Compra', '2026-01-15')`
    )
    .run();

  await runMigrations(db);

  assert.equal(raw.prepare('PRAGMA user_version').get().user_version, 10);
  assert.equal(
    raw.prepare("SELECT 1 AS found FROM sqlite_master WHERE type='table' AND name='pending_transactions'").get().found,
    1
  );
  assert.equal(raw.prepare('SELECT balance FROM accounts WHERE id = ?').get('acc-1').balance, 100);
  assert.equal(raw.prepare('SELECT total_amount FROM transactions WHERE id = ?').get('tx-1').total_amount, 25);
});

function insertPending(raw, overrides = {}) {
  const row = {
    id: 'cap_1',
    status: 'PENDING',
    source: 'CSV',
    amount: 12.5,
    type: 'EXPENSE',
    description: 'Comercio',
    date: '2026-12-07',
    dedupe_key: 'key-1',
    needs_review: 0,
    confirmed_transaction_id: null,
    ...overrides,
  };
  raw
    .prepare(
      `INSERT INTO pending_transactions (
        id, status, source, amount, type, description, date, dedupe_key,
        needs_review, confirmed_transaction_id
      ) VALUES (
        @id, @status, @source, @amount, @type, @description, @date, @dedupe_key,
        @needs_review, @confirmed_transaction_id
      )`
    )
    .run(row);
}

test('la migración 007 crea la tabla de pendientes y el índice único de dedupe', async () => {
  const { raw, db } = createDatabase();
  await migration.up(db);

  insertPending(raw);
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM pending_transactions').get().count,
    1
  );

  assert.throws(
    () => insertPending(raw, { id: 'cap_2' }),
    /UNIQUE constraint failed/
  );

  const indexNames = raw
    .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'pending_transactions'")
    .all()
    .map((row) => row.name);
  assert.ok(indexNames.includes('idx_pending_transactions_dedupe'));
  assert.ok(indexNames.includes('idx_pending_transactions_status'));
});

test('las filas ambiguas se permiten con needs_review y las completas no pueden tener nulos', async () => {
  const { raw, db } = createDatabase();
  await migration.up(db);

  assert.doesNotThrow(() =>
    insertPending(raw, {
      id: 'cap_review',
      dedupe_key: 'key-review',
      amount: null,
      type: null,
      date: null,
      needs_review: 1,
    })
  );

  assert.throws(
    () =>
      insertPending(raw, {
        id: 'cap_bad',
        dedupe_key: 'key-bad',
        amount: null,
        type: null,
        date: null,
        needs_review: 0,
      }),
    /CHECK constraint failed/
  );
});

test('confirmar referencia a un movimiento no deja llave huérfante', async () => {
  const { raw, db } = createDatabase();
  await migration.up(db);

  raw
    .prepare(
      `INSERT INTO transactions (id, type, total_amount, date, created_at)
       VALUES ('tx_1', 'EXPENSE', 12.5, '2026-12-07', '2026-12-07T00:00:00.000Z')`
    )
    .run();
  insertPending(raw, { confirmed_transaction_id: 'tx_1' });

  raw.prepare('DELETE FROM transactions WHERE id = ?').run('tx_1');
  const row = raw
    .prepare('SELECT confirmed_transaction_id FROM pending_transactions WHERE id = ?')
    .get('cap_1');
  assert.equal(row.confirmed_transaction_id, null);
});
