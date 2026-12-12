import type { Migration } from '../migrationRunner';
import presets from '../../../core/capture/presets/ec.json' with { type: 'json' };

const REBUILD_DDL = `
CREATE TABLE IF NOT EXISTS pending_transactions_new (
    id TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'DISCARDED')),
    source TEXT NOT NULL CHECK (source IN ('CSV', 'NOTIFICATION')),
    amount REAL CHECK (amount IS NULL OR amount > 0),
    type TEXT CHECK (type IS NULL OR type IN ('INCOME', 'EXPENSE')),
    description TEXT,
    date TEXT CHECK (date IS NULL OR length(date) = 10),
    dedupe_key TEXT NOT NULL,
    needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
    possible_duplicate INTEGER NOT NULL DEFAULT 0 CHECK (possible_duplicate IN (0, 1)),
    account_id TEXT,
    bank_reference TEXT,
    event_key TEXT,
    confirmed_transaction_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK (
      needs_review = 1 OR (amount IS NOT NULL AND type IS NOT NULL AND date IS NOT NULL)
    ),
    FOREIGN KEY (confirmed_transaction_id) REFERENCES transactions(id) ON DELETE SET NULL,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL
);

INSERT INTO pending_transactions_new (
    id, status, source, amount, type, description, date, dedupe_key,
    needs_review, possible_duplicate, account_id, confirmed_transaction_id, created_at
)
SELECT
    id, status, source, amount, type, description, date, dedupe_key,
    needs_review, possible_duplicate, account_id, confirmed_transaction_id, created_at
FROM pending_transactions;

DROP TABLE pending_transactions;
ALTER TABLE pending_transactions_new RENAME TO pending_transactions;

CREATE UNIQUE INDEX IF NOT EXISTS idx_pending_transactions_dedupe
    ON pending_transactions(dedupe_key);
CREATE UNIQUE INDEX IF NOT EXISTS idx_pending_transactions_event_key
    ON pending_transactions(event_key) WHERE event_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_pending_transactions_status
    ON pending_transactions(status, created_at DESC);
`;

export const PENDING_REBUILD_DDL = REBUILD_DDL;

const CAPTURE_RULES_DDL = `
CREATE TABLE IF NOT EXISTS capture_rules (
    id TEXT PRIMARY KEY NOT NULL,
    source TEXT NOT NULL CHECK (source = 'NOTIFICATION'),
    bank_id TEXT NOT NULL,
    package_pattern TEXT NOT NULL DEFAULT '',
    title_pattern TEXT,
    pattern TEXT NOT NULL,
    flags TEXT NOT NULL DEFAULT '',
    expected_type TEXT CHECK (expected_type IS NULL OR expected_type IN ('INCOME', 'EXPENSE')),
    kind TEXT,
    amount_format TEXT NOT NULL,
    date_format TEXT NOT NULL,
    currency_hint TEXT,
    priority INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
    synthetic INTEGER NOT NULL DEFAULT 0 CHECK (synthetic IN (0, 1)),
    version INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_capture_rules_lookup
    ON capture_rules(source, enabled, priority);
`;

export const migration: Migration = {
  version: 8,
  name: 'capture_rules',
  requiresForeignKeysOff: true,
  up: async (db) => {
    await db.execAsync(REBUILD_DDL);
    await db.execAsync(CAPTURE_RULES_DDL);

    for (const bank of presets.banks) {
      for (const rule of bank.rules) {
        await db.runAsync(
          `INSERT OR IGNORE INTO capture_rules (
            id, source, bank_id, package_pattern, title_pattern, pattern, flags,
            expected_type, kind, amount_format, date_format, currency_hint,
            priority, enabled, synthetic, version
          ) VALUES (?, 'NOTIFICATION', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            rule.id,
            bank.bankId,
            bank.packagePattern,
            rule.titlePattern,
            rule.pattern,
            rule.flags,
            rule.expectedType,
            rule.kind,
            rule.amountFormat,
            rule.dateFormat,
            rule.currencyHint,
            rule.priority,
            bank.enabled ? 1 : 0,
            bank.synthetic ? 1 : 0,
            rule.version,
          ]
        );
      }
    }
  },
};
