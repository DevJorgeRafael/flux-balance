import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  CapturedMovement,
  CapturedMovementDraft,
} from '@/core/models/capturedMovement';
import type { CreateTransactionDTO, Transaction } from '@/core/models/transaction';
import type {
  ICapturedTransactionRepository,
  OccurrenceQuery,
  TransferMergeInput,
  PendingInsertResult,
  PendingListOptions,
} from '@/core/repositories/ICapturedTransactionRepository';
import { normalizeDedupeValue } from '@/core/capture/dedupe';
import { getDatabase } from '../database/db';
import { SqliteTransactionRepository } from './SqliteTransactionRepository';

type DatabaseProvider = () => Promise<SQLiteDatabase>;

interface PendingRow {
  id: string;
  status: CapturedMovement['status'];
  source: CapturedMovement['source'];
  amount: number | null;
  type: CapturedMovement['type'];
  description: string | null;
  date: string | null;
  dedupe_key: string;
  needs_review: number;
  possible_duplicate: number;
  account_id: string | null;
  destination_account_id: string | null;
  transfer_role: CapturedMovement['transferRole'];
  bank_reference: string | null;
  event_key: string | null;
  confirmed_transaction_id: string | null;
  created_at: string;
}

function mapPending(row: PendingRow): CapturedMovement {
  return {
    id: row.id,
    status: row.status,
    source: row.source,
    amount: row.amount,
    type: row.type,
    description: row.description,
    date: row.date,
    dedupeKey: row.dedupe_key,
    needsReview: row.needs_review === 1,
    possibleDuplicate: row.possible_duplicate === 1,
    accountId: row.account_id,
    destinationAccountId: row.destination_account_id,
    transferRole: row.transfer_role,
    bankReference: row.bank_reference,
    eventKey: row.event_key,
    confirmedTransactionId: row.confirmed_transaction_id,
    createdAt: row.created_at,
  };
}

export class SqliteCapturedTransactionRepository
  implements ICapturedTransactionRepository
{
  private readonly getDb: DatabaseProvider;
  private readonly transactionRepo: SqliteTransactionRepository;

  constructor(
    getDb: DatabaseProvider = getDatabase,
    transactionRepo?: SqliteTransactionRepository
  ) {
    this.getDb = getDb;
    this.transactionRepo = transactionRepo ?? new SqliteTransactionRepository(getDb);
  }

  async listPending(options: PendingListOptions = {}): Promise<CapturedMovement[]> {
    const db = await this.getDb();
    const limit = Math.max(1, Math.min(options.limit ?? 20, 100));
    const offset = Math.max(0, options.offset ?? 0);
    const rows = await db.getAllAsync<PendingRow>(
      `SELECT * FROM pending_transactions
       WHERE status = 'PENDING'
       ORDER BY created_at DESC, rowid DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    return rows.map(mapPending);
  }

  async countPending(): Promise<number> {
    const db = await this.getDb();
    const row = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) AS count FROM pending_transactions WHERE status = 'PENDING'"
    );
    return row?.count ?? 0;
  }

  async getById(id: string): Promise<CapturedMovement | null> {
    if (!id) return null;
    const db = await this.getDb();
    const row = await db.getFirstAsync<PendingRow>(
      'SELECT * FROM pending_transactions WHERE id = ?',
      [id]
    );
    return row ? mapPending(row) : null;
  }

  async getByEventKey(eventKey: string): Promise<CapturedMovement | null> {
    if (!eventKey) return null;
    const db = await this.getDb();
    const row = await db.getFirstAsync<PendingRow>(
      `SELECT p.* FROM pending_transactions p
       WHERE p.event_key = ?
          OR p.id IN (
            SELECT pending_id FROM capture_event_links WHERE event_key = ?
          )
       LIMIT 1`,
      [eventKey, eventKey]
    );
    return row ? mapPending(row) : null;
  }

  async countOccurrences(query: OccurrenceQuery): Promise<number> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<{ description: string | null }>(
      `SELECT description FROM pending_transactions
       WHERE status IN ('PENDING', 'CONFIRMED')
         AND source = 'NOTIFICATION'
         AND date = ?
         AND ABS(amount - ?) <= 0.005`,
      [query.date, query.amount]
    );
    const normalized = normalizeDedupeValue(query.description);
    return rows.filter(
      (row) => normalizeDedupeValue(row.description) === normalized
    ).length;
  }

  async insertMany(
    drafts: readonly CapturedMovementDraft[]
  ): Promise<PendingInsertResult> {
    if (drafts.length === 0) return { inserted: 0, duplicates: 0 };

    const db = await this.getDb();
    const createdAt = new Date().toISOString();
    let inserted = 0;

    await db.withExclusiveTransactionAsync(async (txn) => {
      for (const draft of drafts) {
        const result = await txn.runAsync(
          `INSERT OR IGNORE INTO pending_transactions (
            id, status, source, amount, type, description, date, dedupe_key,
            needs_review, possible_duplicate, account_id, destination_account_id,
            transfer_role, bank_reference, event_key, confirmed_transaction_id, created_at
          ) VALUES (?, 'PENDING', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
          [
            draft.id,
            draft.source,
            draft.amount,
            draft.type,
            draft.description,
            draft.date,
            draft.dedupeKey,
            draft.needsReview ? 1 : 0,
            draft.possibleDuplicate ? 1 : 0,
            draft.accountId,
            draft.destinationAccountId,
            draft.transferRole,
            draft.bankReference,
            draft.eventKey,
            createdAt,
          ]
        );
        inserted += Number(result.changes ?? 0) > 0 ? 1 : 0;
      }
    });

    return { inserted, duplicates: drafts.length - inserted };
  }

  async mergeTransferEvent(
    input: TransferMergeInput
  ): Promise<CapturedMovement | null> {
    const db = await this.getDb();
    let merged: CapturedMovement | null = null;

    await db.withExclusiveTransactionAsync(async (txn) => {
      const row = await txn.getFirstAsync<PendingRow>(
        "SELECT * FROM pending_transactions WHERE id = ? AND status = 'PENDING'",
        [input.pendingId]
      );
      if (!row) return;

      for (const eventKey of input.eventKeys) {
        if (!eventKey) continue;
        await txn.runAsync(
          `INSERT OR IGNORE INTO capture_event_links (event_key, pending_id)
           VALUES (?, ?)`,
          [eventKey, input.pendingId]
        );
      }

      await txn.runAsync(
        `UPDATE pending_transactions
         SET type = 'TRANSFER', account_id = ?, destination_account_id = ?,
             transfer_role = NULL, amount = ?, date = ?, description = ?,
             needs_review = 0
         WHERE id = ?`,
        [
          input.sourceAccountId,
          input.destinationAccountId,
          input.amount,
          input.date,
          input.description,
          input.pendingId,
        ]
      );

      const updated = await txn.getFirstAsync<PendingRow>(
        'SELECT * FROM pending_transactions WHERE id = ?',
        [input.pendingId]
      );
      if (updated) merged = mapPending(updated);
    });

    return merged;
  }

  async discard(id: string): Promise<CapturedMovement | null> {
    const db = await this.getDb();
    let discarded: CapturedMovement | null = null;

    await db.withExclusiveTransactionAsync(async (txn) => {
      const row = await txn.getFirstAsync<PendingRow>(
        "SELECT * FROM pending_transactions WHERE id = ? AND status = 'PENDING'",
        [id]
      );
      if (!row) return;

      await txn.runAsync(
        "UPDATE pending_transactions SET status = 'DISCARDED' WHERE id = ?",
        [id]
      );
      discarded = { ...mapPending(row), status: 'DISCARDED' };
    });

    return discarded;
  }

  async confirm(
    id: string,
    transaction: CreateTransactionDTO
  ): Promise<Transaction> {
    const db = await this.getDb();
    let confirmed: Transaction | null = null;

    await db.withExclusiveTransactionAsync(async (txn) => {
      const pending = await txn.getFirstAsync<{ id: string }>(
        "SELECT id FROM pending_transactions WHERE id = ? AND status = 'PENDING'",
        [id]
      );
      if (!pending) {
        throw new Error('El movimiento pendiente no existe o ya fue confirmado.');
      }

      const created = await this.transactionRepo.createWithSplitsInTransaction(
        txn,
        transaction
      );

      await txn.runAsync(
        `UPDATE pending_transactions
         SET status = 'CONFIRMED', confirmed_transaction_id = ?, account_id = ?,
             destination_account_id = ?
         WHERE id = ?`,
        [
          created.id,
          transaction.splits[0]?.accountId ?? null,
          transaction.splits[1]?.accountId ?? null,
          id,
        ]
      );
      confirmed = created;
    });

    if (!confirmed) {
      throw new Error('No se pudo confirmar el movimiento pendiente.');
    }
    return confirmed;
  }
}
