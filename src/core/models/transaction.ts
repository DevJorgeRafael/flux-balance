export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER';

export interface TransactionSplit {
  id: string;
  transactionId: string;
  accountId: string;
  categoryId: string;
  amount: number;
  notes?: string | null;
  /** Saldo residual de esta cuenta tras el movimiento (detalle por cuenta). */
  balanceAfter?: number;
  // Hydrated references (optional, when joined)
  accountName?: string;
  categoryName?: string;
  categoryIcon?: string;
  categoryColor?: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  totalAmount: number;
  description?: string | null;
  date: string; // ISO date / datetime
  createdAt: string;
  splits: TransactionSplit[];
  /**
   * Saldo residual tras este movimiento de la cuenta mostrada: la filtrada en
   * lecturas por cuenta, o la primera cuenta del movimiento en lecturas
   * generales (la que nombran las listas del inicio).
   */
  balanceAfter?: number;
}

export interface CreateTransactionSplitDTO {
  accountId: string;
  categoryId?: string;
  amount: number;
  notes?: string;
}

export interface CreateTransactionDTO {
  type: TransactionType;
  totalAmount: number;
  description?: string;
  date: string;
  splits: CreateTransactionSplitDTO[];
}

export interface UpdateTransactionDTO {
  type: TransactionType;
  totalAmount: number;
  description?: string | null;
  date: string;
  splits: CreateTransactionSplitDTO[];
}

export interface TransactionPrefill {
  amount?: number;
  description?: string;
  accountId?: string;
  categoryId?: string;
}

export interface TransactionFilterDTO {
  accountId?: string;
  categoryId?: string;
  type?: TransactionType;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}
