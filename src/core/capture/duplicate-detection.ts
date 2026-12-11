import type { CapturedMovementDraft } from '../models/capturedMovement';
import type { Transaction } from '../models/transaction';
import { normalizeDedupeValue } from './dedupe';

const AMOUNT_TOLERANCE = 0.005;

export function isPossibleDuplicate(
  draft: CapturedMovementDraft,
  transactions: readonly Transaction[]
): boolean {
  if (
    draft.amount == null ||
    draft.date == null ||
    draft.type == null ||
    !draft.description
  ) {
    return false;
  }

  const { amount, date, type, description } = draft;

  return transactions.some((transaction) => {
    if (transaction.type !== type) return false;
    if (transaction.date.slice(0, 10) !== date) return false;
    if (Math.abs(transaction.totalAmount - amount) > AMOUNT_TOLERANCE) {
      return false;
    }
    return (
      normalizeDedupeValue(transaction.description) ===
      normalizeDedupeValue(description)
    );
  });
}

export function markPossibleDuplicates(
  drafts: readonly CapturedMovementDraft[],
  transactions: readonly Transaction[]
): CapturedMovementDraft[] {
  return drafts.map((draft) => ({
    ...draft,
    possibleDuplicate: isPossibleDuplicate(draft, transactions),
  }));
}
