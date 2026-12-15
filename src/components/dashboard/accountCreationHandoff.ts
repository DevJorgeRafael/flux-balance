import type { Account } from '@/core/models/account';
import { useAccountCreationStore, type AccountCreationTarget } from '@/store/accountCreationStore';
import { useDashboardStore } from '@/store/dashboardStore';

const ACCOUNT_MODAL_DELAY_MS = 300;

export function startAccountCreationFromTransaction(target: AccountCreationTarget): void {
  useAccountCreationStore.getState().requestAccount(target);
  useDashboardStore.getState().hideTransactionModalForAccount();

  setTimeout(() => {
    if (useAccountCreationStore.getState().pending) {
      useDashboardStore.getState().openAccountModal();
    }
  }, ACCOUNT_MODAL_DELAY_MS);
}

export function publishCreatedAccount(account: Account): void {
  const handoff = useAccountCreationStore.getState();
  if (handoff.pending && handoff.target) {
    handoff.setResult(account);
    useDashboardStore.getState().restoreTransactionModalAfterAccount();
  }
}

export function cancelAccountCreation(): void {
  const handoff = useAccountCreationStore.getState();
  if (!handoff.pending) return;
  handoff.cancel();
  useDashboardStore.getState().restoreTransactionModalAfterAccount();
}
