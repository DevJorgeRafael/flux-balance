import type { SQLiteDatabase } from 'expo-sqlite';
import type { CategoryDeletionMode, CategoryType } from '../../core/models/category';
import type { TransactionType } from '../../core/models/transaction';
import { categoryTableForType } from '../../core/services/category-resolution';
import { getSplitBalanceDelta } from '../../core/services/transfer';
import { recomputeAccountRunningBalances } from './runningBalances';

type CategoryManagementDatabase = Pick<
  SQLiteDatabase,
  'getFirstAsync' | 'getAllAsync' | 'runAsync' | 'withExclusiveTransactionAsync'
>;

interface CategoryStateRow {
  is_default: number;
}

interface CountRow {
  count: number;
}

export class CategoryNotFoundError extends Error {
  constructor() {
    super('CATEGORY_NOT_FOUND');
    this.name = 'CategoryNotFoundError';
  }
}

export class InvalidCategoryTargetError extends Error {
  constructor() {
    super('CATEGORY_REASSIGN_TARGET_INVALID');
    this.name = 'InvalidCategoryTargetError';
  }
}

export async function getCategoryUsageCount(
  db: Pick<CategoryManagementDatabase, 'getFirstAsync'>,
  categoryId: string,
  type: CategoryType
): Promise<number> {
  const row = await db.getFirstAsync<CountRow>(
    `SELECT COUNT(DISTINCT s.transaction_id) AS count
     FROM transaction_splits s
     INNER JOIN transactions t ON t.id = s.transaction_id
     WHERE s.category_id = ? AND t.type = ?`,
    [categoryId, type]
  );

  return row?.count ?? 0;
}

/**
 * Lápida de las categorías predeterminadas eliminadas por el usuario: la
 * siembra al iniciar las salta para que no resuciten. Vive en `app_settings`
 * como arreglo JSON de ids.
 */
export const DELETED_DEFAULT_CATEGORY_IDS_SETTING = 'deleted_default_category_ids';

function parseDeletedDefaultCategoryIds(raw: string | null | undefined): Set<string> {
  if (!raw) return new Set();

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

export async function getDeletedDefaultCategoryIds(
  db: Pick<CategoryManagementDatabase, 'getFirstAsync'>
): Promise<Set<string>> {
  try {
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_settings WHERE key = ?',
      [DELETED_DEFAULT_CATEGORY_IDS_SETTING]
    );

    return parseDeletedDefaultCategoryIds(row?.value);
  } catch {
    // La siembra también corre en contextos donde `app_settings` aún no
    // existe (migraciones, pruebas parciales): sin lápida se siembra normal.
    return new Set();
  }
}

async function rememberDeletedDefaultCategory(
  db: CategoryManagementDatabase,
  categoryId: string
): Promise<void> {
  const deleted = await getDeletedDefaultCategoryIds(db);
  deleted.add(categoryId);

  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [DELETED_DEFAULT_CATEGORY_IDS_SETTING, JSON.stringify([...deleted])]
  );
}

interface DeletionTransactionRow {
  id: string;
  type: TransactionType;
}

interface DeletionSplitRow {
  account_id: string;
  amount: number;
}

export async function deleteCategoryAndUncategorize(
  db: CategoryManagementDatabase,
  categoryId: string,
  type: CategoryType
): Promise<number> {
  return deleteCategory(db, categoryId, type, { kind: 'uncategorize' });
}

/**
 * Elimina una categoría aplicando el modo elegido a sus movimientos. Las
 * reglas automáticas siguen a la categoría destino (o se eliminan si no hay
 * destino) y los presupuestos de la categoría eliminada se borran siempre:
 * son límites de planificación pensados para esa categoría, no para la que
 * herede sus movimientos. Las predeterminadas también se pueden eliminar:
 * su id queda en la lápida para que la siembra no las restaure.
 */
export async function deleteCategory(
  db: CategoryManagementDatabase,
  categoryId: string,
  type: CategoryType,
  mode: CategoryDeletionMode = { kind: 'uncategorize' }
): Promise<number> {
  const table = categoryTableForType(type);
  let usageCount = 0;

  await db.withExclusiveTransactionAsync(async (txn) => {
    const category = await txn.getFirstAsync<CategoryStateRow>(
      `SELECT is_default FROM ${table} WHERE id = ?`,
      [categoryId]
    );

    if (!category) throw new CategoryNotFoundError();
    const isDefault = category.is_default === 1;

    usageCount = await getCategoryUsageCount(txn, categoryId, type);

    if (mode.kind === 'reassign') {
      const targetCategoryId = mode.targetCategoryId;
      if (targetCategoryId === categoryId) throw new InvalidCategoryTargetError();

      const target = await txn.getFirstAsync<CategoryStateRow>(
        `SELECT is_default FROM ${table} WHERE id = ?`,
        [targetCategoryId]
      );
      if (!target) throw new InvalidCategoryTargetError();

      await txn.runAsync(
        `UPDATE transaction_splits
         SET category_id = ?
         WHERE category_id = ?
           AND transaction_id IN (SELECT id FROM transactions WHERE type = ?)`,
        [targetCategoryId, categoryId, type]
      );
      await txn.runAsync(
        'UPDATE reminders SET category_id = ? WHERE category_id = ? AND type = ?',
        [targetCategoryId, categoryId, type]
      );
      await txn.runAsync(
        'UPDATE category_rules SET category_id = ? WHERE category_id = ? AND type = ?',
        [targetCategoryId, categoryId, type]
      );
    } else {
      if (mode.kind === 'deleteMovements') {
        await deleteCategoryMovements(txn, categoryId, type);
      } else {
        await txn.runAsync(
          `UPDATE transaction_splits
           SET category_id = ''
           WHERE category_id = ?
             AND transaction_id IN (SELECT id FROM transactions WHERE type = ?)`,
          [categoryId, type]
        );
      }

      await txn.runAsync(
        'UPDATE reminders SET category_id = NULL WHERE category_id = ? AND type = ?',
        [categoryId, type]
      );
      await txn.runAsync('DELETE FROM category_rules WHERE category_id = ? AND type = ?', [
        categoryId,
        type,
      ]);
    }

    await txn.runAsync('DELETE FROM budgets WHERE category_id = ? AND type = ?', [
      categoryId,
      type,
    ]);
    await txn.runAsync(`DELETE FROM ${table} WHERE id = ?`, [categoryId]);

    // Sin esta lápida, la siembra al iniciar resucitaría la predeterminada.
    if (isDefault) {
      await rememberDeletedDefaultCategory(txn, categoryId);
    }
  });

  return usageCount;
}

/**
 * Elimina los movimientos que usan la categoría, revirtiendo el saldo de
 * todas sus divisiones (mismo criterio que al eliminar una cuenta): un
 * movimiento dividido puede tocar otras cuentas y categorías, y borrarlo
 * entero debe deshacer cada tramo.
 */
async function deleteCategoryMovements(
  db: Pick<CategoryManagementDatabase, 'getAllAsync' | 'runAsync'>,
  categoryId: string,
  type: CategoryType
): Promise<void> {
  const now = new Date().toISOString();
  const transactions = await db.getAllAsync<DeletionTransactionRow>(
    `SELECT DISTINCT t.id, t.type
     FROM transactions t
     INNER JOIN transaction_splits s ON s.transaction_id = t.id
     WHERE s.category_id = ? AND t.type = ?
     ORDER BY t.id ASC`,
    [categoryId, type]
  );

  const affectedAccountIds = new Set<string>();

  for (const transaction of transactions) {
    const splits = await db.getAllAsync<DeletionSplitRow>(
      `SELECT account_id, amount
       FROM transaction_splits
       WHERE transaction_id = ?
       ORDER BY rowid ASC`,
      [transaction.id]
    );

    for (const [index, split] of splits.entries()) {
      const revertDelta = -getSplitBalanceDelta(transaction.type, index, split.amount);
      await db.runAsync(
        'UPDATE accounts SET balance = balance + ?, updated_at = ? WHERE id = ?',
        [revertDelta, now, split.account_id]
      );
      affectedAccountIds.add(split.account_id);
    }

    await db.runAsync('DELETE FROM transaction_splits WHERE transaction_id = ?', [
      transaction.id,
    ]);
    await db.runAsync('DELETE FROM transactions WHERE id = ?', [transaction.id]);
  }

  for (const accountId of affectedAccountIds) {
    await recomputeAccountRunningBalances(db, accountId);
  }
}
