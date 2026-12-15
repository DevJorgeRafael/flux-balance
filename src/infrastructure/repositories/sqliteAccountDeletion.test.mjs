import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { accountHasLinkedData } from '../../core/services/account-deletion.ts';
import { runMigrations } from '../database/migrationRunner.ts';
import { SqliteAccountRepository } from './SqliteAccountRepository.ts';

function createDatabase() {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  let failureMatcher = null;

  const check = (sql) => {
    if (failureMatcher?.(sql)) throw new Error('forced failure');
  };

  const db = {
    async execAsync(sql) {
      check(sql);
      raw.exec(sql);
    },
    async runAsync(sql, params = []) {
      check(sql);
      const statement = raw.prepare(sql);
      const result = Array.isArray(params)
        ? statement.run(...params)
        : statement.run(params);
      return {
        lastInsertRowId: Number(result.lastInsertRowid),
        changes: Number(result.changes),
      };
    },
    async getFirstAsync(sql, params = []) {
      check(sql);
      const statement = raw.prepare(sql);
      const row = Array.isArray(params)
        ? statement.get(...params)
        : statement.get(params);
      return row ?? null;
    },
    async getAllAsync(sql, params = []) {
      check(sql);
      const statement = raw.prepare(sql);
      return Array.isArray(params)
        ? statement.all(...params)
        : statement.all(params);
    },
    async withExclusiveTransactionAsync(task) {
      raw.exec('BEGIN EXCLUSIVE');
      try {
        await task(db);
        raw.exec('COMMIT');
      } catch (error) {
        try {
          raw.exec('ROLLBACK');
        } catch {
          raw.exec('PRAGMA foreign_keys = ON;');
        }
        throw error;
      }
    },
  };

  return {
    raw,
    db,
    setFailureMatcher: (matcher) => {
      failureMatcher = matcher;
    },
  };
}

async function initDatabase() {
  const context = createDatabase();
  await runMigrations(context.db);
  return context;
}

function seedAccount(raw, id, balance = 0, type = 'CHECKING') {
  raw
    .prepare(
      `INSERT INTO accounts (id, name, type, balance, currency, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'USD', datetime('now'), datetime('now'))`
    )
    .run(id, `Cuenta ${id}`, type, balance);
}

function seedCategory(raw, id, type = 'EXPENSE') {
  const table = type === 'INCOME' ? 'income_categories' : 'expense_categories';
  raw.prepare(`INSERT INTO ${table} (id, name) VALUES (?, ?)`).run(id, id);
}

function seedTransaction(raw, id, type, splits) {
  raw
    .prepare(
      `INSERT INTO transactions (id, type, total_amount, date, created_at)
       VALUES (?, ?, ?, '2026-01-15', datetime('now'))`
    )
    .run(id, type, splits[0].amount);

  const insertSplit = raw.prepare(
    `INSERT INTO transaction_splits
       (id, transaction_id, account_id, category_id, amount)
     VALUES (?, ?, ?, ?, ?)`
  );
  splits.forEach((split, index) => {
    insertSplit.run(`${id}-split-${index}`, id, split.accountId, '', split.amount);
  });
}

function seedDeposit(raw, id, accountId, principal) {
  raw
    .prepare(
      `INSERT INTO fixed_term_deposits
         (id, account_id, principal_amount, annual_rate, term_months, start_date, maturity_date, status, created_at)
       VALUES (?, ?, ?, 0.05, 3, '2026-01-01', '2026-04-01', 'ACTIVE', datetime('now'))`
    )
    .run(id, accountId, principal);
}

function seedReminder(raw, id, accountId) {
  raw
    .prepare(
      `INSERT INTO reminders
         (id, title, type, recurrence, time, start_date, account_id, created_at, updated_at)
       VALUES (?, 'Aviso', 'EXPENSE', 'ONCE', '09:00', '2026-02-01', ?, datetime('now'), datetime('now'))`
    )
    .run(id, accountId);
}

function seedGoal(raw, id, accountId) {
  raw
    .prepare(
      `INSERT INTO goals
         (id, name, target_amount, deadline, account_id, created_at, updated_at)
       VALUES (?, 'Meta', 500, '2026-12-31', ?, datetime('now'), datetime('now'))`
    )
    .run(id, accountId);
}

function seedPending(raw, id, accountId, destinationAccountId = null) {
  raw
    .prepare(
      `INSERT INTO pending_transactions
         (id, status, source, amount, type, description, date, dedupe_key,
          needs_review, possible_duplicate, account_id, destination_account_id,
          transfer_role, created_at)
       VALUES (?, 'PENDING', 'CSV', 50, 'EXPENSE', 'Prueba', '2026-01-15', ?, 0, 0, ?, ?, ?, datetime('now'))`
    )
    .run(
      id,
      `dedupe-${id}`,
      accountId,
      destinationAccountId,
      destinationAccountId ? 'SOURCE' : null
    );
  raw
    .prepare(
      `INSERT INTO capture_event_links (event_key, pending_id, created_at)
       VALUES (?, ?, datetime('now'))`
    )
    .run(`event-${id}`, id);
}

function count(raw, table, where = '', params = []) {
  return raw
    .prepare(`SELECT COUNT(*) AS count FROM ${table} ${where}`)
    .get(...params).count;
}

function balance(raw, id) {
  return raw.prepare('SELECT balance FROM accounts WHERE id = ?').get(id)?.balance;
}

test('getDeletionSummary distingue una cuenta vacía de una con datos ligados', async () => {
  const { raw, db } = await initDatabase();
  seedAccount(raw, 'acc-empty');
  seedAccount(raw, 'acc-linked');
  seedCategory(raw, 'cat-exp');
  seedTransaction(raw, 'tx-1', 'EXPENSE', [{ accountId: 'acc-linked', amount: 20 }]);
  seedDeposit(raw, 'dep-1', 'acc-linked', 100);
  seedReminder(raw, 'rem-1', 'acc-linked');
  seedGoal(raw, 'goal-1', 'acc-linked');
  seedPending(raw, 'pending-1', 'acc-linked');
  const repo = new SqliteAccountRepository(async () => db);

  const empty = await repo.getDeletionSummary('acc-empty');
  const linked = await repo.getDeletionSummary('acc-linked');

  assert.equal(await repo.getDeletionSummary('missing'), null);
  assert.ok(empty);
  assert.equal(accountHasLinkedData(empty), false);
  assert.equal(empty.transactionCount, 0);
  assert.ok(linked);
  assert.equal(accountHasLinkedData(linked), true);
  assert.deepEqual(
    {
      transactionCount: linked.transactionCount,
      depositCount: linked.depositCount,
      reminderCount: linked.reminderCount,
      goalCount: linked.goalCount,
      pendingCount: linked.pendingCount,
    },
    {
      transactionCount: 1,
      depositCount: 1,
      reminderCount: 1,
      goalCount: 1,
      pendingCount: 1,
    }
  );
});

test('delete elimina una cuenta vacía', async () => {
  const { raw, db } = await initDatabase();
  seedAccount(raw, 'acc-empty', 25);
  const repo = new SqliteAccountRepository(async () => db);

  await repo.delete('acc-empty');

  assert.equal(count(raw, 'accounts', 'WHERE id = ?', ['acc-empty']), 0);
});

test('delete revierte la contraparte de una transferencia antes de borrar la cuenta', async () => {
  const { raw, db } = await initDatabase();
  seedAccount(raw, 'acc-source', 1000);
  seedAccount(raw, 'acc-destination', 500);
  seedTransaction(raw, 'tx-transfer', 'TRANSFER', [
    { accountId: 'acc-source', amount: 100 },
    { accountId: 'acc-destination', amount: 100 },
  ]);
  const repo = new SqliteAccountRepository(async () => db);

  await repo.delete('acc-source');

  assert.equal(balance(raw, 'acc-destination'), 400);
  assert.equal(count(raw, 'accounts', 'WHERE id = ?', ['acc-source']), 0);
  assert.equal(count(raw, 'transactions', 'WHERE id = ?', ['tx-transfer']), 0);
  assert.equal(count(raw, 'transaction_splits'), 0);
});

test('delete desvincula recordatorios y metas y limpia pendientes ligados', async () => {
  const { raw, db } = await initDatabase();
  seedAccount(raw, 'acc-linked');
  seedReminder(raw, 'rem-1', 'acc-linked');
  seedGoal(raw, 'goal-1', 'acc-linked');
  seedPending(raw, 'pending-1', 'acc-linked');
  const repo = new SqliteAccountRepository(async () => db);

  await repo.delete('acc-linked');

  assert.equal(
    raw.prepare('SELECT account_id FROM reminders WHERE id = ?').get('rem-1').account_id,
    null
  );
  assert.equal(
    raw.prepare('SELECT account_id FROM goals WHERE id = ?').get('goal-1').account_id,
    null
  );
  assert.equal(count(raw, 'pending_transactions'), 0);
  assert.equal(count(raw, 'capture_event_links'), 0);
});

test('delete ignora violaciones de FK preexistentes no ligadas a la cuenta', async () => {
  const { raw, db } = await initDatabase();
  seedAccount(raw, 'acc-target', 12);
  raw.exec('PRAGMA foreign_keys = OFF;');
  seedPending(raw, 'pending-orphan', 'missing-account');
  raw.exec('PRAGMA foreign_keys = ON;');
  const repo = new SqliteAccountRepository(async () => db);

  await repo.delete('acc-target');

  assert.equal(count(raw, 'accounts', 'WHERE id = ?', ['acc-target']), 0);
  assert.equal(
    count(raw, 'pending_transactions', 'WHERE account_id = ?', ['missing-account']),
    1
  );
});

test('delete revierte todo si falla el borrado final', async () => {
  const { raw, db, setFailureMatcher } = await initDatabase();
  seedAccount(raw, 'acc-source', 1000);
  seedAccount(raw, 'acc-destination', 500);
  seedTransaction(raw, 'tx-transfer', 'TRANSFER', [
    { accountId: 'acc-source', amount: 100 },
    { accountId: 'acc-destination', amount: 100 },
  ]);
  const repo = new SqliteAccountRepository(async () => db);
  setFailureMatcher((sql) => sql.includes('DELETE FROM accounts WHERE id = ?'));

  await assert.rejects(() => repo.delete('acc-source'));

  assert.equal(balance(raw, 'acc-destination'), 500);
  assert.equal(count(raw, 'accounts', 'WHERE id = ?', ['acc-source']), 1);
  assert.equal(count(raw, 'transactions', 'WHERE id = ?', ['tx-transfer']), 1);
  assert.equal(count(raw, 'transaction_splits'), 2);
});
