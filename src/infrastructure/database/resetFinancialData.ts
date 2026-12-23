import type { SQLiteDatabase } from 'expo-sqlite';
import { DELETED_DEFAULT_CATEGORY_IDS_SETTING } from './categoryManagement';
import { seedDefaultCategories } from './seedDefaultCategories';
import { TRANSACTION_ACCOUNT_BALANCES_DDL } from './runningBalances';

type ResetDatabase = Pick<
  SQLiteDatabase,
  'execAsync' | 'withExclusiveTransactionAsync'
>;

const CLEAR_FINANCIAL_DATA_SQL = `
  DELETE FROM transaction_account_balances;
  UPDATE reminders SET account_id = NULL, category_id = NULL;
  DELETE FROM transaction_splits;
  DELETE FROM transactions;
  DELETE FROM fixed_term_deposits;
  DELETE FROM accounts;
  DELETE FROM income_categories;
  DELETE FROM expense_categories;
  DELETE FROM app_settings WHERE key = '${DELETED_DEFAULT_CATEGORY_IDS_SETTING}';
`;

export async function resetFinancialData(db: ResetDatabase): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    // La tabla derivada puede no existir en DBs anteriores a la migración 011.
    await txn.execAsync(TRANSACTION_ACCOUNT_BALANCES_DDL);
    await txn.execAsync(CLEAR_FINANCIAL_DATA_SQL);
    await seedDefaultCategories(txn);
  });
}
