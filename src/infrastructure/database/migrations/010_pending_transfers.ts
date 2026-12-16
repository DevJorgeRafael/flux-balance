import type { Migration } from '../migrationRunner';

const REBUILD_DDL = `
CREATE TABLE IF NOT EXISTS pending_transactions_new (
    id TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'DISCARDED')),
    source TEXT NOT NULL CHECK (source IN ('CSV', 'NOTIFICATION')),
    amount REAL CHECK (amount IS NULL OR amount > 0),
    type TEXT CHECK (type IS NULL OR type IN ('INCOME', 'EXPENSE', 'TRANSFER')),
    description TEXT,
    date TEXT CHECK (date IS NULL OR length(date) = 10),
    dedupe_key TEXT NOT NULL,
    needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
    possible_duplicate INTEGER NOT NULL DEFAULT 0 CHECK (possible_duplicate IN (0, 1)),
    account_id TEXT,
    destination_account_id TEXT,
    transfer_role TEXT,
    bank_reference TEXT,
    event_key TEXT,
    confirmed_transaction_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK (
      needs_review = 1 OR (amount IS NOT NULL AND type IS NOT NULL AND date IS NOT NULL)
    ),
    FOREIGN KEY (confirmed_transaction_id) REFERENCES transactions(id) ON DELETE SET NULL,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL,
    FOREIGN KEY (destination_account_id) REFERENCES accounts(id) ON DELETE SET NULL
);

INSERT INTO pending_transactions_new (
    id, status, source, amount, type, description, date, dedupe_key,
    needs_review, possible_duplicate, account_id, bank_reference, event_key,
    confirmed_transaction_id, created_at
)
SELECT
    id, status, source, amount, type, description, date, dedupe_key,
    needs_review, possible_duplicate, account_id, bank_reference, event_key,
    confirmed_transaction_id, created_at
FROM pending_transactions;

DROP TABLE pending_transactions;
ALTER TABLE pending_transactions_new RENAME TO pending_transactions;

CREATE UNIQUE INDEX IF NOT EXISTS idx_pending_transactions_dedupe
    ON pending_transactions(dedupe_key);
CREATE UNIQUE INDEX IF NOT EXISTS idx_pending_transactions_event_key
    ON pending_transactions(event_key) WHERE event_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_pending_transactions_status
    ON pending_transactions(status, created_at DESC);

CREATE TABLE IF NOT EXISTS capture_event_links (
    event_key TEXT PRIMARY KEY NOT NULL,
    pending_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_capture_event_links_pending
    ON capture_event_links(pending_id);
`;

export const PENDING_TRANSFERS_DDL = REBUILD_DDL;

export const migration: Migration = {
  version: 10,
  name: 'pending_transfers',
  requiresForeignKeysOff: true,
  up: async (db) => {
    await db.execAsync(REBUILD_DDL);
  },
};
