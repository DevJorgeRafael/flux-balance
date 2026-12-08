import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { BASELINE_DDL } from './migrations/001_baseline.ts';
import { migration } from './migrations/007_capture.ts';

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
