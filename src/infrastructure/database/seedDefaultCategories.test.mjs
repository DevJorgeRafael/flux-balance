import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { seedDefaultCategories } from './seedDefaultCategories.ts';
import {
  DELETED_DEFAULT_CATEGORY_IDS_SETTING,
  getDeletedDefaultCategoryIds,
} from './categoryManagement.ts';
import { DEFAULT_CATEGORIES } from './schema.sql.ts';

function createDb() {
  const raw = new DatabaseSync(':memory:');
  raw.exec(`
    CREATE TABLE income_categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT,
      icon TEXT,
      is_default INTEGER NOT NULL,
      sort_order INTEGER NOT NULL
    );
    CREATE TABLE expense_categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT,
      icon TEXT,
      is_default INTEGER NOT NULL,
      sort_order INTEGER NOT NULL
    );
    CREATE TABLE app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  const db = {
    async runAsync(sql, params = []) {
      return raw.prepare(sql).run(...params);
    },
    async getFirstAsync(sql, params = []) {
      return raw.prepare(sql).get(...params) ?? null;
    },
  };

  return { raw, db };
}

function count(raw, table) {
  return raw.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;
}

test('la siembra crea todas las predeterminadas y respeta la lápida de eliminadas', async () => {
  const { raw, db } = createDb();

  await seedDefaultCategories(db);

  const incomeDefaults = DEFAULT_CATEGORIES.filter((c) => c.type === 'INCOME');
  const expenseDefaults = DEFAULT_CATEGORIES.filter((c) => c.type === 'EXPENSE');
  assert.equal(count(raw, 'income_categories'), incomeDefaults.length);
  assert.equal(count(raw, 'expense_categories'), expenseDefaults.length);

  // El usuario elimina una predeterminada (como hace deleteCategory) y la siembra ya no la restaura.
  const deletedIncome = incomeDefaults[0];
  raw
    .prepare('DELETE FROM income_categories WHERE id = ?')
    .run(deletedIncome.id);
  raw
    .prepare('INSERT INTO app_settings (key, value) VALUES (?, ?)')
    .run(
      DELETED_DEFAULT_CATEGORY_IDS_SETTING,
      JSON.stringify([deletedIncome.id])
    );
  assert.deepEqual(
    [...(await getDeletedDefaultCategoryIds(db))],
    [deletedIncome.id]
  );

  await seedDefaultCategories(db);

  assert.equal(count(raw, 'income_categories'), incomeDefaults.length - 1);
  assert.equal(count(raw, 'expense_categories'), expenseDefaults.length);
  assert.equal(
    raw
      .prepare('SELECT COUNT(*) AS count FROM income_categories WHERE id = ?')
      .get(deletedIncome.id).count,
    0
  );
});
