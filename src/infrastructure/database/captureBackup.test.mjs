import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { importBackupIntoDatabase } from './backup.ts';
import { BASELINE_DDL } from './migrations/001_baseline.ts';
import { REMINDERS_DDL } from './migrations/003_reminders.ts';
import { CAPTURE_DDL } from './migrations/007_capture.ts';

const TIMESTAMP = '2026-01-02T10:00:00.000Z';

const OLD_BACKUP = {
  format: 'flux-balance-backup',
  schemaVersion: 2,
  appVersion: '1.5.5',
  exportedAt: TIMESTAMP,
  currency: 'USD',
  accounts: [
    {
      id: 'acc-1',
      name: 'Cuenta',
      type: 'CHECKING',
      balance: 100,
      currency: 'USD',
      annualRate: null,
      isArchived: false,
      createdAt: TIMESTAMP,
      updatedAt: TIMESTAMP,
      fixedTermDeposits: [],
    },
  ],
  incomeCategories: [],
  expenseCategories: [],
  transactions: [],
  reminders: [],
  preferences: { theme: 'system', language: 'system' },
};

function createDatabase() {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  raw.exec(BASELINE_DDL);
  raw.exec(REMINDERS_DDL);
  raw.exec(CAPTURE_DDL);
  raw.exec('CREATE TABLE app_settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)');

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
      raw.exec('BEGIN');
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

test('restaurar un respaldo antiguo no falla con la tabla de pendientes presente', async () => {
  const { raw, db } = createDatabase();
  raw
    .prepare(
      `INSERT INTO pending_transactions (
        id, status, source, amount, type, description, date, dedupe_key,
        needs_review, possible_duplicate
      ) VALUES (?, 'PENDING', 'CSV', ?, ?, ?, ?, ?, 0, 0)`
    )
    .run('cap-old', 5, 'EXPENSE', 'Comercio', '2026-01-02', 'old-key');

  await importBackupIntoDatabase(db, OLD_BACKUP);

  assert.equal(raw.prepare('SELECT balance FROM accounts WHERE id = ?').get('acc-1').balance, 100);
  assert.equal(
    raw.prepare('SELECT status FROM pending_transactions WHERE id = ?').get('cap-old').status,
    'PENDING'
  );
});
