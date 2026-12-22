import type {
  CreateTransactionDTO,
  Transaction,
} from '../models/transaction';

/**
 * Copia de restauración de un movimiento borrado: conserva el orden de las
 * divisiones (indexa los saldos de las transferencias) para que
 * `createWithSplits` lo recree con los mismos importes por cuenta.
 */
export function transactionToCreateDTO(transaction: Transaction): CreateTransactionDTO {
  return {
    type: transaction.type,
    totalAmount: transaction.totalAmount,
    description: transaction.description ?? undefined,
    date: transaction.date,
    splits: transaction.splits.map((split) => ({
      accountId: split.accountId,
      categoryId: split.categoryId || undefined,
      amount: split.amount,
      notes: split.notes ?? undefined,
    })),
  };
}
