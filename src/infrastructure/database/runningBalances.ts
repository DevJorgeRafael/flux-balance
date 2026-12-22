import { getSplitBalanceDelta } from '../../core/services/transfer';
import type { TransactionType } from '../../core/models/transaction';
import type { MigrationBindParams } from './migrationRunner';

export interface RunningBalanceDatabase {
  getAllAsync<T>(source: string, params?: MigrationBindParams): Promise<T[]>;
  runAsync(source: string, params?: MigrationBindParams): Promise<unknown>;
}

export const TRANSACTION_ACCOUNT_BALANCES_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS transaction_account_balances (
    transaction_id TEXT NOT NULL,
    account_id TEXT NOT NULL,
    balance_after REAL NOT NULL,
    PRIMARY KEY (transaction_id, account_id),
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
)`,
  `CREATE INDEX IF NOT EXISTS idx_tx_account_balances_account
    ON transaction_account_balances(account_id)`,
];

export const TRANSACTION_ACCOUNT_BALANCES_DDL =
  TRANSACTION_ACCOUNT_BALANCES_STATEMENTS.join(';\n');

/**
 * La migración 011 crea la tabla al actualizar, pero los puntos de escritura
 * la aseguran igual: es derivada y reconstruible, y así ningún camino
 * (repos, respaldo, datos demo) depende de que la DB haya pasado por la 011.
 */
async function ensureRunningBalanceTable(
  db: RunningBalanceDatabase
): Promise<void> {
  for (const statement of TRANSACTION_ACCOUNT_BALANCES_STATEMENTS) {
    await db.runAsync(statement);
  }
}

interface AccountRow {
  balance: number;
  currency: string;
}

interface SplitEventRow {
  transaction_id: string;
  type: TransactionType;
  date: string;
  created_at: string;
  tx_rowid: number;
  split_index: number;
  amount: number;
}

interface DepositEventRow {
  principal_amount: number;
  start_date: string;
  created_at: string;
  dep_rowid: number;
}

interface AccountEvent {
  /** `date` para depósitos (kind 0) y movimientos (kind 1); el depósito va primero el mismo día. */
  sortDate: string;
  kindOrder: number;
  createdAt: string;
  rowid: number;
  delta: number;
  transactionId: string | null;
}

function currencyDecimals(currency: string): number {
  try {
    return (
      new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
        .minimumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}

function compareEvents(left: AccountEvent, right: AccountEvent): number {
  if (left.sortDate !== right.sortDate) return left.sortDate < right.sortDate ? -1 : 1;
  if (left.kindOrder !== right.kindOrder) return left.kindOrder - right.kindOrder;
  if (left.createdAt !== right.createdAt) return left.createdAt < right.createdAt ? -1 : 1;
  return left.rowid - right.rowid;
}

/**
 * Reconstruye el saldo residual tras cada movimiento de una cuenta.
 *
 * La apertura se deriva de `accounts.balance` (fuente de verdad actual): es el
 * saldo menos todos los deltas de movimientos y menos los principales de
 * depósitos, porque ni el saldo inicial ni los depósitos a plazo fijo dejan
 * movimiento en `transactions`. La caminata suma movimientos y depósitos en
 * orden cronológico y verifica que el acumulado final vuelva al saldo actual;
 * si no coincide, lanza y la transacción envolvente lo revierte todo.
 */
export async function recomputeAccountRunningBalances(
  db: RunningBalanceDatabase,
  accountId: string
): Promise<void> {
  await ensureRunningBalanceTable(db);

  const accountRows = await db.getAllAsync<AccountRow>(
    'SELECT balance, currency FROM accounts WHERE id = ?',
    [accountId]
  );
  const account = accountRows[0];
  if (!account) return;

  const splitRows = await db.getAllAsync<SplitEventRow>(
    `SELECT
       s.transaction_id,
       t.type,
       t.date,
       t.created_at,
       t.rowid AS tx_rowid,
       s.amount,
       (
         SELECT COUNT(*)
         FROM transaction_splits AS earlier
         WHERE earlier.transaction_id = s.transaction_id
           AND earlier.rowid < s.rowid
       ) AS split_index
     FROM transaction_splits AS s
     INNER JOIN transactions AS t ON t.id = s.transaction_id
     WHERE s.account_id = ?
     ORDER BY t.date ASC, t.created_at ASC, t.rowid ASC, s.rowid ASC`,
    [accountId]
  );

  const depositRows = await db.getAllAsync<DepositEventRow>(
    `SELECT principal_amount, start_date, created_at, rowid AS dep_rowid
     FROM fixed_term_deposits
     WHERE account_id = ?
     ORDER BY start_date ASC, created_at ASC, rowid ASC`,
    [accountId]
  );

  const events: AccountEvent[] = [];
  let currentTransactionId: string | null = null;

  for (const row of splitRows) {
    const delta = getSplitBalanceDelta(row.type, row.split_index, row.amount);
    const last = events[events.length - 1];
    if (last && last.transactionId === row.transaction_id && currentTransactionId === row.transaction_id) {
      last.delta += delta;
    } else {
      events.push({
        sortDate: row.date,
        kindOrder: 1,
        createdAt: row.created_at,
        rowid: row.tx_rowid,
        delta,
        transactionId: row.transaction_id,
      });
      currentTransactionId = row.transaction_id;
    }
  }

  for (const deposit of depositRows) {
    events.push({
      sortDate: deposit.start_date,
      kindOrder: 0,
      createdAt: deposit.created_at,
      rowid: deposit.dep_rowid,
      delta: deposit.principal_amount,
      transactionId: null,
    });
  }

  events.sort(compareEvents);

  const decimals = currencyDecimals(account.currency);
  const factor = 10 ** decimals;
  const roundToCurrency = (value: number) =>
    Math.round((value + Number.EPSILON) * factor) / factor;

  const totalDelta = events.reduce((sum, event) => sum + event.delta, 0);
  let running = account.balance - totalDelta;

  const storedRows: { transactionId: string; balanceAfter: number }[] = [];
  for (const event of events) {
    running += event.delta;
    if (event.transactionId) {
      storedRows.push({
        transactionId: event.transactionId,
        balanceAfter: roundToCurrency(running),
      });
    }
  }

  const tolerance = Math.max(0.5 * 10 ** -decimals, events.length * 1e-9);
  if (Math.abs(running - account.balance) > tolerance) {
    throw new Error(
      `El saldo residual de la cuenta ${accountId} no cierra con el saldo actual.`
    );
  }

  await db.runAsync('DELETE FROM transaction_account_balances WHERE account_id = ?', [
    accountId,
  ]);

  for (const stored of storedRows) {
    await db.runAsync(
      `INSERT INTO transaction_account_balances (transaction_id, account_id, balance_after)
       VALUES (?, ?, ?)`,
      [stored.transactionId, accountId, stored.balanceAfter]
    );
  }
}

/** Lee los residuales de un conjunto de movimientos (mapa transaction_id → cuenta → saldo). */
export async function getBalanceAfterForTransactions(
  db: RunningBalanceDatabase,
  transactionIds: readonly string[]
): Promise<Map<string, Map<string, number>>> {
  const result = new Map<string, Map<string, number>>();
  if (transactionIds.length === 0) return result;

  await ensureRunningBalanceTable(db);

  const rows = await db.getAllAsync<{
    transaction_id: string;
    account_id: string;
    balance_after: number;
  }>(
    `SELECT transaction_id, account_id, balance_after
     FROM transaction_account_balances
     WHERE transaction_id IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(transactionIds)]
  );
  for (const row of rows) {
    let byAccount = result.get(row.transaction_id);
    if (!byAccount) {
      byAccount = new Map<string, number>();
      result.set(row.transaction_id, byAccount);
    }
    byAccount.set(row.account_id, row.balance_after);
  }
  return result;
}

/** Lee los residuales de una cuenta para un conjunto de movimientos (mapa transaction_id → saldo). */
export async function getBalanceAfterByTransaction(
  db: RunningBalanceDatabase,
  accountId: string,
  transactionIds: readonly string[]
): Promise<Map<string, number>> {
  const byTransaction = await getBalanceAfterForTransactions(db, transactionIds);
  const result = new Map<string, number>();
  for (const [transactionId, byAccount] of byTransaction) {
    const balanceAfter = byAccount.get(accountId);
    if (balanceAfter !== undefined) {
      result.set(transactionId, balanceAfter);
    }
  }
  return result;
}

/** Vacía la tabla derivada y la reconstruye para todas las cuentas (migración e importaciones). */
export async function recomputeAllRunningBalances(
  db: RunningBalanceDatabase
): Promise<void> {
  await ensureRunningBalanceTable(db);
  await db.runAsync('DELETE FROM transaction_account_balances');

  const accounts = await db.getAllAsync<{ id: string }>('SELECT id FROM accounts');
  for (const account of accounts) {
    await recomputeAccountRunningBalances(db, account.id);
  }
}
