import type { AccountDeletionSummary } from '../models/account';

export function accountHasLinkedData(summary: AccountDeletionSummary): boolean {
  return (
    summary.transactionCount > 0 ||
    summary.depositCount > 0 ||
    summary.reminderCount > 0 ||
    summary.goalCount > 0 ||
    summary.pendingCount > 0
  );
}
