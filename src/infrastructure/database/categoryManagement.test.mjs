import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  CategoryNotFoundError,
  DELETED_DEFAULT_CATEGORY_IDS_SETTING,
  deleteCategory,
  deleteCategoryAndUncategorize,
  getCategoryUsageCount,
  getDeletedDefaultCategoryIds,
  InvalidCategoryTargetError,
} from './categoryManagement.ts';

function createDb({ failOn } = {}) {
  const raw = new DatabaseSync(':memory:');
  raw.exec(`
    CREATE TABLE income_categories (
      id TEXT PRIMARY KEY NOT NULL,
      is_default INTEGER NOT NULL
    );
    CREATE TABLE expense_categories (
      id TEXT PRIMARY KEY NOT NULL,
      is_default INTEGER NOT NULL
    );
    CREATE TABLE transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      date TEXT,
      created_at TEXT
    );
    CREATE TABLE transaction_splits (
      id TEXT PRIMARY KEY NOT NULL,
      transaction_id TEXT NOT NULL,
      account_id TEXT NOT NULL DEFAULT 'acc-1',
      category_id TEXT NOT NULL,
      amount REAL NOT NULL DEFAULT 100
    );
    CREATE TABLE reminders (
      id TEXT PRIMARY KEY NOT NULL,
      category_id TEXT,
      type TEXT NOT NULL
    );
    CREATE TABLE accounts (
      id TEXT PRIMARY KEY NOT NULL,
      balance REAL NOT NULL,
      currency TEXT,
      updated_at TEXT
    );
    CREATE TABLE fixed_term_deposits (
      id TEXT PRIMARY KEY NOT NULL,
      account_id TEXT,
      principal_amount REAL,
      start_date TEXT,
      created_at TEXT
    );
    CREATE TABLE category_rules (
      id TEXT PRIMARY KEY NOT NULL,
      category_id TEXT NOT NULL,
      type TEXT NOT NULL
    );
    CREATE TABLE budgets (
      id TEXT PRIMARY KEY NOT NULL,
      category_id TEXT NOT NULL,
      type TEXT NOT NULL
    );
    CREATE TABLE app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  raw.exec(`
    INSERT INTO income_categories (id, is_default) VALUES ('cat_custom', 0);
    INSERT INTO expense_categories (id, is_default) VALUES ('cat_custom', 0);
    INSERT INTO expense_categories (id, is_default) VALUES ('cat_default', 1);
    INSERT INTO expense_categories (id, is_default) VALUES ('cat_target', 0);
    INSERT INTO accounts (id, balance, updated_at) VALUES ('acc-1', 1000, '2026-01-01');

    INSERT INTO category_rules (id, category_id, type) VALUES ('rule-expense', 'cat_custom', 'EXPENSE');
    INSERT INTO category_rules (id, category_id, type) VALUES ('rule-income', 'cat_custom', 'INCOME');
    INSERT INTO budgets (id, category_id, type) VALUES ('budget-expense', 'cat_custom', 'EXPENSE');

    INSERT INTO transactions (id, type) VALUES ('tx-expense-1', 'EXPENSE');
    INSERT INTO transactions (id, type) VALUES ('tx-expense-2', 'EXPENSE');
    INSERT INTO transactions (id, type) VALUES ('tx-income-1', 'INCOME');

    INSERT INTO transaction_splits (id, transaction_id, category_id)
      VALUES ('split-expense-1', 'tx-expense-1', 'cat_custom');
    INSERT INTO transaction_splits (id, transaction_id, category_id)
      VALUES ('split-expense-1b', 'tx-expense-1', 'cat_custom');
    INSERT INTO transaction_splits (id, transaction_id, category_id)
      VALUES ('split-expense-2', 'tx-expense-2', 'cat_custom');
    INSERT INTO transaction_splits (id, transaction_id, category_id)
      VALUES ('split-income-1', 'tx-income-1', 'cat_custom');
    INSERT INTO transaction_splits (id, transaction_id, category_id)
      VALUES ('split-default', 'tx-expense-1', 'cat_default');

    INSERT INTO reminders (id, category_id, type)
      VALUES ('rem-expense', 'cat_custom', 'EXPENSE');
    INSERT INTO reminders (id, category_id, type)
      VALUES ('rem-income', 'cat_custom', 'INCOME');
    INSERT INTO reminders (id, category_id, type)
      VALUES ('rem-default', 'cat_default', 'EXPENSE');
  `);

  const db = {
    async getFirstAsync(sql, params = []) {
      if (failOn?.(sql)) throw new Error('forced failure');
      return raw.prepare(sql).get(...params) ?? null;
    },
    async getAllAsync(sql, params = []) {
      if (failOn?.(sql)) throw new Error('forced failure');
      return raw.prepare(sql).all(...params);
    },
    async runAsync(sql, params = []) {
      if (failOn?.(sql)) throw new Error('forced failure');
      return raw.prepare(sql).run(...params);
    },
    async withExclusiveTransactionAsync(task) {
      raw.exec('BEGIN');
      try {
        await task(this);
        raw.exec('COMMIT');
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
  };

  return { raw, db };
}

function splitCategories(raw) {
  return Object.fromEntries(
    raw
      .prepare('SELECT id, category_id FROM transaction_splits ORDER BY id')
      .all()
      .map((row) => [row.id, row.category_id])
  );
}

function reminderCategories(raw) {
  return Object.fromEntries(
    raw
      .prepare('SELECT id, category_id FROM reminders ORDER BY id')
      .all()
      .map((row) => [row.id, row.category_id])
  );
}

test('counts distinct movements only within the category type', async () => {
  const { db } = createDb();

  assert.equal(await getCategoryUsageCount(db, 'cat_custom', 'EXPENSE'), 2);
  assert.equal(await getCategoryUsageCount(db, 'cat_custom', 'INCOME'), 1);
  assert.equal(await getCategoryUsageCount(db, 'missing', 'EXPENSE'), 0);
});

test('deletes only the selected type and moves its movements to uncategorized', async () => {
  const { raw, db } = createDb();

  const usage = await deleteCategoryAndUncategorize(db, 'cat_custom', 'EXPENSE');

  assert.equal(usage, 2);
  assert.deepEqual(splitCategories(raw), {
    'split-default': 'cat_default',
    'split-expense-1': '',
    'split-expense-1b': '',
    'split-expense-2': '',
    'split-income-1': 'cat_custom',
  });
  assert.deepEqual(reminderCategories(raw), {
    'rem-default': 'cat_default',
    'rem-expense': null,
    'rem-income': 'cat_custom',
  });

  const income = raw
    .prepare("SELECT COUNT(*) AS count FROM income_categories WHERE id = 'cat_custom'")
    .get();
  const expense = raw
    .prepare("SELECT COUNT(*) AS count FROM expense_categories WHERE id = 'cat_custom'")
    .get();
  assert.equal(income.count, 1);
  assert.equal(expense.count, 0);
});

test('revierte la eliminación si falla el DELETE de la categoría', async () => {
  const { raw, db } = createDb({
    failOn: (sql) => sql.startsWith('DELETE FROM expense_categories'),
  });
  const before = splitCategories(raw);
  const remindersBefore = reminderCategories(raw);

  await assert.rejects(
    () => deleteCategoryAndUncategorize(db, 'cat_custom', 'EXPENSE'),
    /forced failure/
  );

  assert.deepEqual(splitCategories(raw), before);
  assert.deepEqual(reminderCategories(raw), remindersBefore);
  assert.equal(
    raw
      .prepare("SELECT COUNT(*) AS count FROM expense_categories WHERE id = 'cat_custom'")
      .get().count,
    1
  );
});

test('missing categories cannot be deleted', async () => {
  const { raw, db } = createDb();
  const before = splitCategories(raw);

  await assert.rejects(
    () => deleteCategoryAndUncategorize(db, 'missing', 'EXPENSE'),
    CategoryNotFoundError
  );

  assert.deepEqual(splitCategories(raw), before);
});

test('una categoría predeterminada se puede eliminar y su id queda en la lápida', async () => {
  const { raw, db } = createDb();

  const usage = await deleteCategory(db, 'cat_default', 'EXPENSE', {
    kind: 'uncategorize',
  });

  assert.equal(usage, 1);
  assert.equal(
    raw.prepare("SELECT COUNT(*) AS count FROM expense_categories WHERE id = 'cat_default'").get().count,
    0
  );
  assert.equal(splitCategories(raw)['split-default'], '');

  const tombstone = raw
    .prepare('SELECT value FROM app_settings WHERE key = ?')
    .get(DELETED_DEFAULT_CATEGORY_IDS_SETTING);
  assert.deepEqual(JSON.parse(tombstone.value), ['cat_default']);
  assert.deepEqual([...(await getDeletedDefaultCategoryIds(db))], ['cat_default']);
});

test('reassign mueve splits, recordatorios y reglas a la categoría destino y borra los presupuestos', async () => {
  const { raw, db } = createDb();

  const usage = await deleteCategory(db, 'cat_custom', 'EXPENSE', {
    kind: 'reassign',
    targetCategoryId: 'cat_target',
  });

  assert.equal(usage, 2);
  assert.deepEqual(splitCategories(raw), {
    'split-default': 'cat_default',
    'split-expense-1': 'cat_target',
    'split-expense-1b': 'cat_target',
    'split-expense-2': 'cat_target',
    'split-income-1': 'cat_custom',
  });
  assert.deepEqual(reminderCategories(raw), {
    'rem-default': 'cat_default',
    'rem-expense': 'cat_target',
    'rem-income': 'cat_custom',
  });
  assert.deepEqual(
    Object.fromEntries(
      raw.prepare('SELECT id, category_id FROM category_rules ORDER BY id').all().map((row) => [row.id, row.category_id])
    ),
    { 'rule-expense': 'cat_target', 'rule-income': 'cat_custom' }
  );
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM budgets WHERE category_id = \'cat_custom\'').get().count,
    0
  );
  assert.equal(
    raw.prepare("SELECT COUNT(*) AS count FROM expense_categories WHERE id = 'cat_custom'").get().count,
    0
  );
});

test('deleteMovements elimina los movimientos revirtiendo saldos de todas sus divisiones', async () => {
  const { raw, db } = createDb();

  const usage = await deleteCategory(db, 'cat_custom', 'EXPENSE', {
    kind: 'deleteMovements',
  });

  assert.equal(usage, 2);
  // tx-expense-1 (2 divisiones cat_custom + 1 cat_default) y tx-expense-2: 4 divisiones de gasto x100 → +400.
  assert.equal(raw.prepare('SELECT balance FROM accounts WHERE id = \'acc-1\'').get().balance, 1400);
  assert.deepEqual(
    raw.prepare('SELECT id FROM transactions ORDER BY id').all().map((row) => row.id),
    ['tx-income-1']
  );
  assert.deepEqual(splitCategories(raw), { 'split-income-1': 'cat_custom' });
  assert.deepEqual(reminderCategories(raw), {
    'rem-default': 'cat_default',
    'rem-expense': null,
    'rem-income': 'cat_custom',
  });
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM category_rules WHERE category_id = \'cat_custom\' AND type = \'EXPENSE\'').get().count,
    0
  );
});

test('reassign con destino inexistente o igual a la categoría origen no elimina nada', async () => {
  const { raw, db } = createDb();
  const before = splitCategories(raw);

  await assert.rejects(
    () => deleteCategory(db, 'cat_custom', 'EXPENSE', { kind: 'reassign', targetCategoryId: 'missing' }),
    InvalidCategoryTargetError
  );
  await assert.rejects(
    () => deleteCategory(db, 'cat_custom', 'EXPENSE', { kind: 'reassign', targetCategoryId: 'cat_custom' }),
    InvalidCategoryTargetError
  );

  assert.deepEqual(splitCategories(raw), before);
  assert.equal(
    raw.prepare("SELECT COUNT(*) AS count FROM expense_categories WHERE id = 'cat_custom'").get().count,
    1
  );
});
