import type { Migration } from '../migrationRunner';
import {
  recomputeAllRunningBalances,
  TRANSACTION_ACCOUNT_BALANCES_DDL,
} from '../runningBalances';

export const migration: Migration = {
  version: 11,
  name: 'transaction_running_balances',
  up: async (db) => {
    await db.execAsync(TRANSACTION_ACCOUNT_BALANCES_DDL);
    // Backfill: deriva la apertura de cada cuenta desde su saldo actual y
    // camina movimientos y depósitos en orden cronológico. Todo aditivo y
    // dentro de la transacción de la migración: si no cierra, revierte.
    await recomputeAllRunningBalances(db);
  },
};
