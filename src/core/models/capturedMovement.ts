export type CapturedMovementStatus = 'PENDING' | 'CONFIRMED' | 'DISCARDED';

export type CapturedMovementSource = 'CSV';

export type CapturedMovementType = 'INCOME' | 'EXPENSE';

export interface CapturedMovement {
  id: string;
  status: CapturedMovementStatus;
  source: CapturedMovementSource;
  amount: number | null;
  type: CapturedMovementType | null;
  description: string | null;
  date: string | null;
  dedupeKey: string;
  needsReview: boolean;
  possibleDuplicate: boolean;
  confirmedTransactionId: string | null;
  createdAt: string;
}

export interface CapturedMovementDraft {
  id: string;
  amount: number | null;
  type: CapturedMovementType | null;
  description: string | null;
  date: string | null;
  dedupeKey: string;
  needsReview: boolean;
  possibleDuplicate: boolean;
}
