import type { CapturedMovementDraft } from '../models/capturedMovement';
import type { Transaction } from '../models/transaction';
import { normalizeDedupeValue } from './dedupe';

const AMOUNT_TOLERANCE = 0.005;

interface DuplicateCandidate {
  amount: number;
  date: string | null;
  type: string | null;
  description: string | null;
}

function matches(draft: CapturedMovementDraft, candidate: DuplicateCandidate): boolean {
  if (
    draft.amount == null ||
    draft.date == null ||
    draft.type == null ||
    !draft.description
  ) {
    return false;
  }
  if (candidate.type !== draft.type) return false;
  if (candidate.date !== draft.date) return false;
  if (Math.abs(candidate.amount - draft.amount) > AMOUNT_TOLERANCE) return false;
  return (
    normalizeDedupeValue(candidate.description) ===
    normalizeDedupeValue(draft.description)
  );
}

export function isPossibleDuplicate(
  draft: CapturedMovementDraft,
  transactions: readonly Transaction[]
): boolean {
  return transactions.some((transaction) =>
    matches(draft, {
      amount: transaction.totalAmount,
      date: transaction.date.slice(0, 10),
      type: transaction.type,
      description: transaction.description ?? null,
    })
  );
}

export function isPossibleDuplicateWithPending(
  draft: CapturedMovementDraft,
  pending: readonly CapturedMovementDraft[]
): boolean {
  return pending.some((item) =>
    matches(draft, {
      amount: item.amount ?? 0,
      date: item.date,
      type: item.type,
      description: item.description,
    })
  );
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
