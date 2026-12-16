import type { Account } from '../models/account';
import type {
  CapturedMovementDraft,
  CapturedTransferRole,
} from '../models/capturedMovement';
import { normalizeDedupeValue } from './dedupe';

export interface TransferCandidate {
  id: string;
  status: string;
  type: string | null;
  transferRole: CapturedTransferRole | null;
  amount: number | null;
  date: string | null;
  description: string | null;
  accountId: string | null;
  eventKey: string | null;
}

export interface TransferPair {
  pendingId: string;
  sourceAccountId: string;
  destinationAccountId: string;
  eventKeys: readonly string[];
}

function findOwnAccount(
  description: string | null,
  accounts: readonly Account[]
): Account | null {
  if (!description) return null;
  const normalized = normalizeDedupeValue(description);
  return (
    accounts.find((account) => normalizeDedupeValue(account.name) === normalized) ?? null
  );
}

export function resolveOwnAccount(
  draft: CapturedMovementDraft,
  accounts: readonly Account[]
): Account | null {
  return findOwnAccount(draft.description, accounts);
}

export function findTransferPair(
  draft: CapturedMovementDraft,
  accounts: readonly Account[],
  pending: readonly TransferCandidate[]
): TransferPair | null {
  if (!draft.transferRole || draft.amount == null || draft.date == null) return null;

  const own = findOwnAccount(draft.description, accounts);
  const amount = draft.amount;
  if (!own || amount == null) return null;

  const oppositeRole: CapturedTransferRole =
    draft.transferRole === 'IN' ? 'OUT' : 'IN';

  const candidate = pending.find((item) => {
    if (item.status !== 'PENDING' || item.transferRole !== oppositeRole) return false;
    if (item.date !== draft.date) return false;
    if (item.amount == null || Math.abs(item.amount - amount) > 0.005) {
      return false;
    }
    if (!item.accountId || item.accountId === own.id) return false;
    return findOwnAccount(item.description, accounts)?.id === item.accountId;
  });

  if (!candidate || !candidate.eventKey || !draft.eventKey) return null;

  return {
    pendingId: candidate.id,
    sourceAccountId:
      draft.transferRole === 'OUT' ? own.id : (candidate.accountId as string),
    destinationAccountId:
      draft.transferRole === 'IN' ? own.id : (candidate.accountId as string),
    eventKeys: [candidate.eventKey, draft.eventKey],
  };
}
