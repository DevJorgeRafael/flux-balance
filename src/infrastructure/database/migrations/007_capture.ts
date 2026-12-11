import type { Migration } from '../migrationRunner';

export const CAPTURE_DDL = `
CREATE TABLE IF NOT EXISTS pending_transactions (
    id TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'DISCARDED')),
    source TEXT NOT NULL CHECK (source IN ('CSV')),
    amount REAL CHECK (amount IS NULL OR amount > 0),
    type TEXT CHECK (type IS NULL OR type IN ('INCOME', 'EXPENSE')),
    description TEXT,
    date TEXT CHECK (date IS NULL OR length(date) = 10),
    dedupe_key TEXT NOT NULL,
    needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
    possible_duplicate INTEGER NOT NULL DEFAULT 0 CHECK (possible_duplicate IN (0, 1)),
    account_id TEXT,
    confirmed_transaction_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK (
      needs_review = 1 OR (amount IS NOT NULL AND type IS NOT NULL AND date IS NOT NULL)
    ),
    FOREIGN KEY (confirmed_transaction_id) REFERENCES transactions(id) ON DELETE SET NULL,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_pending_transactions_dedupe
    ON pending_transactions(dedupe_key);

CREATE INDEX IF NOT EXISTS idx_pending_transactions_status
    ON pending_transactions(status, created_at DESC);
`;

export const migration: Migration = {
  version: 7,
  name: 'capture',
  up: async (db) => {
    await db.execAsync(CAPTURE_DDL);
  },
};
