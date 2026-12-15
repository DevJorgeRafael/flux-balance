import { useEffect } from 'react';
import type { Account } from '@/core/models/account';
import {
  useAccountCreationStore,
  type AccountCreationTarget,
} from '@/store/accountCreationStore';

export function useCreatedAccountHandoff(
  onCreated: (account: Account, target: AccountCreationTarget) => void
): void {
  useEffect(
    () =>
      useAccountCreationStore.subscribe((state) => {
        if (!state.result || state.resultRequestId !== state.requestId) return;
        const result = useAccountCreationStore.getState().consumeResult();
        if (result) onCreated(result.account, result.target);
      }),
    [onCreated]
  );
}
