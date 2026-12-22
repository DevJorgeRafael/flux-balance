import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { MIGRATIONS } from './migrations/index.ts';
import { runMigrations } from './migrationRunner.ts';
import { recomputeAccountRunningBalances } from './runningBalances.ts';
import { SqliteTransactionRepository } from '../repositories/SqliteTransactionRepository.ts';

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

function insertAccount(raw, id, type, balance) {
  raw
    .prepare(
      `INSERT INTO accounts (id, name, type, balance, currency)
       VALUES (?, ?, ?, ?, 'USD')`
    )
    .run(id, id, type, balance);
}

function insertTransaction(raw, { id, type, totalAmount, date, createdAt, splits }) {
  raw
    .prepare(
      `INSERT INTO transactions (id, type, total_amount, date, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(id, type, totalAmount, date, createdAt);

  for (const [index, split] of splits.entries()) {
    raw
      .prepare(
        `INSERT INTO transaction_splits (id, transaction_id, account_id, category_id, amount)
         VALUES (?, ?, ?, 'cat_test', ?)`
      )
      .run(`sp_${id}_${index}`, id, split.accountId, split.amount);
  }
}

/**
 * acc_a: apertura derivada 50 (el saldo inicial nunca fue un movimiento).
 *   dic-01 gasto 10 → 40 · dic-02 ingreso 60 → 100
 *   dic-04 transferencia a acc_b por 30 → 70 · dic-05 gasto 70 → 0
 * acc_b: apertura 100, recibe la transferencia del dic-04 → 130.
 * acc_c (plazo fijo): ingreso 200 el dic-01 → 200, depósito de 1000 el dic-03
 *   (sin movimiento) y gasto 50 el dic-04 → 1150.
 */
function seedFixture(raw) {
  insertAccount(raw, 'acc_a', 'CHECKING', 0);
  insertAccount(raw, 'acc_b', 'CHECKING', 130);
  insertAccount(raw, 'acc_c', 'FIXED_TERM', 1150);

  insertTransaction(raw, {
    id: 'tx_1', type: 'EXPENSE', totalAmount: 10,
    date: '2026-12-01', createdAt: '2026-12-01T09:00:00.000Z',
    splits: [{ accountId: 'acc_a', amount: 10 }],
  });
  insertTransaction(raw, {
    id: 'tx_2', type: 'INCOME', totalAmount: 60,
    date: '2026-12-02', createdAt: '2026-12-02T09:00:00.000Z',
    splits: [{ accountId: 'acc_a', amount: 60 }],
  });
  insertTransaction(raw, {
    id: 'tx_4', type: 'TRANSFER', totalAmount: 30,
    date: '2026-12-04', createdAt: '2026-12-04T09:00:00.000Z',
    splits: [
      { accountId: 'acc_a', amount: 30 },
      { accountId: 'acc_b', amount: 30 },
    ],
  });
  insertTransaction(raw, {
    id: 'tx_3', type: 'EXPENSE', totalAmount: 70,
    date: '2026-12-05', createdAt: '2026-12-05T09:00:00.000Z',
    splits: [{ accountId: 'acc_a', amount: 70 }],
  });
  insertTransaction(raw, {
    id: 'tx_5', type: 'INCOME', totalAmount: 200,
    date: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z',
    splits: [{ accountId: 'acc_c', amount: 200 }],
  });
  insertTransaction(raw, {
    id: 'tx_6', type: 'EXPENSE', totalAmount: 50,
    date: '2026-12-04', createdAt: '2026-12-04T10:00:00.000Z',
    splits: [{ accountId: 'acc_c', amount: 50 }],
  });

  raw
    .prepare(
      `INSERT INTO fixed_term_deposits
         (id, account_id, principal_amount, annual_rate, term_months, start_date, maturity_date)
       VALUES ('dep_1', 'acc_c', 1000, 0.4, 3, '2026-12-03', '2027-03-03')`
    )
    .run();
}

function residualMap(raw) {
  const rows = raw
    .prepare('SELECT transaction_id, account_id, balance_after FROM transaction_account_balances')
    .all();
  const map = new Map();
  for (const row of rows) {
    map.set(`${row.transaction_id}:${row.account_id}`, row.balance_after);
  }
  return map;
}

test('migración 011 rellena el saldo residual de cada cuenta desde la versión 10', async () => {
  const { raw, db } = createDatabase();
  await runMigrations(db, MIGRATIONS.slice(0, 10));
  seedFixture(raw);

  await runMigrations(db);

  const versionRow = raw.prepare('PRAGMA user_version').get();
  assert.equal(versionRow.user_version, 11);

  const residuals = residualMap(raw);
  assert.equal(residuals.size, 7);
  assert.equal(residuals.get('tx_1:acc_a'), 40);
  assert.equal(residuals.get('tx_2:acc_a'), 100);
  assert.equal(residuals.get('tx_4:acc_a'), 70);
  assert.equal(residuals.get('tx_4:acc_b'), 130);
  assert.equal(residuals.get('tx_3:acc_a'), 0);
  assert.equal(residuals.get('tx_5:acc_c'), 200);
  // El depósito del dic-03 no es un movimiento, pero sí suma al residual del dic-04.
  assert.equal(residuals.get('tx_6:acc_c'), 1150);
});

test('el recálculo tras borrar un movimiento corrige los residuales posteriores', async () => {
  const { raw, db } = createDatabase();
  await runMigrations(db, MIGRATIONS.slice(0, 10));
  seedFixture(raw);
  await runMigrations(db);

  // Simula el borrado tal como lo hace el repositorio: revierte el saldo,
  // borra splits y movimiento, y recalcula la cuenta afectada.
  raw.prepare('UPDATE accounts SET balance = balance + 10 WHERE id = ?').run('acc_a');
  raw.prepare('DELETE FROM transaction_splits WHERE transaction_id = ?').run('tx_1');
  raw.prepare('DELETE FROM transactions WHERE id = ?').run('tx_1');
  await recomputeAccountRunningBalances(db, 'acc_a');

  const residuals = residualMap(raw);
  assert.equal(residuals.has('tx_1:acc_a'), false);
  assert.equal(residuals.get('tx_2:acc_a'), 110);
  assert.equal(residuals.get('tx_4:acc_a'), 80);
  assert.equal(residuals.get('tx_3:acc_a'), 10);
});

test('el repositorio mantiene el residual al crear con fecha pasada, editar y borrar', async () => {
  const { raw, db } = createDatabase();
  await runMigrations(db);
  insertAccount(raw, 'acc_r', 'CHECKING', 50);
  raw.prepare(`INSERT INTO income_categories (id, name) VALUES ('cat_test', 'Ingreso')`).run();
  raw.prepare(`INSERT INTO expense_categories (id, name) VALUES ('cat_test', 'Gasto')`).run();

  const repository = new SqliteTransactionRepository(async () => db);

  const expense = await repository.createWithSplits({
    type: 'EXPENSE',
    totalAmount: 10,
    date: '2026-12-02',
    splits: [{ accountId: 'acc_r', categoryId: 'cat_test', amount: 10 }],
  });
  assert.equal(residualMap(raw).get(`${expense.id}:acc_r`), 40);

  const income = await repository.createWithSplits({
    type: 'INCOME',
    totalAmount: 60,
    date: '2026-12-01',
    splits: [{ accountId: 'acc_r', categoryId: 'cat_test', amount: 60 }],
  });

  let residuals = residualMap(raw);
  assert.equal(residuals.get(`${income.id}:acc_r`), 110);
  assert.equal(residuals.get(`${expense.id}:acc_r`), 100);

  const listed = await repository.getAll({ accountId: 'acc_r' });
  assert.equal(listed.find((tx) => tx.id === expense.id)?.balanceAfter, 100);
  assert.equal(listed.find((tx) => tx.id === income.id)?.balanceAfter, 110);

  await repository.updateWithSplits(expense.id, {
    type: 'EXPENSE',
    totalAmount: 25,
    date: '2026-12-02',
    splits: [{ accountId: 'acc_r', categoryId: 'cat_test', amount: 25 }],
  });
  residuals = residualMap(raw);
  assert.equal(residuals.get(`${expense.id}:acc_r`), 85);

  await repository.delete(income.id);
  residuals = residualMap(raw);
  assert.equal(residuals.has(`${income.id}:acc_r`), false);
  assert.equal(residuals.get(`${expense.id}:acc_r`), 25);

  // Sin filtro de cuenta (como el inicio), el residual es el de la primera
  // cuenta del movimiento: la que la fila muestra en su subtítulo.
  const unfiltered = await repository.getAll({});
  assert.equal(unfiltered.find((tx) => tx.id === expense.id)?.balanceAfter, 25);

  insertAccount(raw, 'acc_s', 'CHECKING', 100);
  const transfer = await repository.createWithSplits({
    type: 'TRANSFER',
    totalAmount: 10,
    date: '2026-12-03',
    splits: [
      { accountId: 'acc_r', categoryId: 'cat_test', amount: 10 },
      { accountId: 'acc_s', categoryId: 'cat_test', amount: 10 },
    ],
  });

  const homeList = await repository.getAll({});
  assert.equal(homeList.find((tx) => tx.id === transfer.id)?.balanceAfter, 15);

  const destinationList = await repository.getAll({ accountId: 'acc_s' });
  assert.equal(destinationList.find((tx) => tx.id === transfer.id)?.balanceAfter, 110);

  const transferDetail = await repository.getById(transfer.id);
  assert.equal(
    transferDetail?.splits.find((split) => split.accountId === 'acc_r')?.balanceAfter,
    15
  );
  assert.equal(
    transferDetail?.splits.find((split) => split.accountId === 'acc_s')?.balanceAfter,
    110
  );

  const account = raw.prepare('SELECT balance FROM accounts WHERE id = ?').get('acc_r');
  assert.equal(account.balance, 15);
});
