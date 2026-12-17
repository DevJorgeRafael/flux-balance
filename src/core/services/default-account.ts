import type { Account } from '../models/account';

export interface DefaultAccountTransaction {
  date?: string | null;
  createdAt?: string | null;
  splits?: readonly { accountId?: string | null }[] | null;
}

interface AccountUsage {
  uses: number;
  lastUsed: number;
  order: number;
}

function parseTimestamp(value: string | null | undefined): number {
  if (typeof value !== 'string' || value.trim() === '') return Number.NEGATIVE_INFINITY;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : Number.NEGATIVE_INFINITY;
}

function getTransactionTimestamp(transaction: DefaultAccountTransaction): number {
  const dateTimestamp = parseTimestamp(transaction.date);
  return dateTimestamp === Number.NEGATIVE_INFINITY
    ? parseTimestamp(transaction.createdAt)
    : dateTimestamp;
}

export function selectDefaultAccountId(
  accounts: readonly Pick<Account, 'id'>[],
  transactions: readonly DefaultAccountTransaction[]
): string {
  if (accounts.length === 0) return '';

  const usage = new Map<string, AccountUsage>();
  for (const account of accounts) {
    if (!usage.has(account.id)) {
      usage.set(account.id, {
        uses: 0,
        lastUsed: Number.NEGATIVE_INFINITY,
        order: usage.size,
      });
    }
  }

  for (const transaction of transactions) {
    const splits = transaction.splits ?? [];
    if (splits.length === 0) continue;

    const timestamp = getTransactionTimestamp(transaction);
    const seen = new Set<string>();

    for (const split of splits) {
      const accountId = split.accountId;
      if (!accountId || seen.has(accountId)) continue;
      seen.add(accountId);

      const accountUsage = usage.get(accountId);
      if (!accountUsage) continue;

      accountUsage.uses += 1;
      if (timestamp > accountUsage.lastUsed) {
        accountUsage.lastUsed = timestamp;
      }
    }
  }

  let best = accounts[0];
  let bestUsage = usage.get(best.id) as AccountUsage;

  for (const account of accounts) {
    const candidate = usage.get(account.id);
    if (!candidate) continue;

    const isBetter =
      candidate.uses > bestUsage.uses ||
      (candidate.uses === bestUsage.uses &&
        (candidate.lastUsed > bestUsage.lastUsed ||
          (candidate.lastUsed === bestUsage.lastUsed &&
            candidate.order < bestUsage.order)));

    if (isBetter) {
      best = account;
      bestUsage = candidate;
    }
  }

  return best.id;
}
