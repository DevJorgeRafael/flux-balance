import type {
  CapturedMovement,
  CapturedMovementDraft,
} from '../models/capturedMovement';
import type { CreateTransactionDTO, Transaction } from '../models/transaction';

export interface PendingListOptions {
  limit?: number;
  offset?: number;
}

export interface PendingInsertResult {
  inserted: number;
  duplicates: number;
}

export interface OccurrenceQuery {
  date: string;
  amount: number;
  description: string;
}

export interface TransferMergeInput {
  pendingId: string;
  eventKeys: readonly string[];
  sourceAccountId: string;
  destinationAccountId: string;
  amount: number;
  date: string;
  description: string;
}

export interface ICapturedTransactionRepository {
  listPending(options?: PendingListOptions): Promise<CapturedMovement[]>;
  countPending(): Promise<number>;
  getById(id: string): Promise<CapturedMovement | null>;
  getByEventKey(eventKey: string): Promise<CapturedMovement | null>;
  countOccurrences(query: OccurrenceQuery): Promise<number>;
  insertMany(drafts: readonly CapturedMovementDraft[]): Promise<PendingInsertResult>;
  mergeTransferEvent(input: TransferMergeInput): Promise<CapturedMovement | null>;
  discard(id: string): Promise<CapturedMovement | null>;
  confirm(id: string, transaction: CreateTransactionDTO): Promise<Transaction>;
}
