import { create } from 'zustand';
import type { Account } from '@/core/models/account';

export type AccountCreationTarget = 'first' | 'source' | 'destination';

export interface AccountCreationResult {
  account: Account;
  target: AccountCreationTarget;
}

export interface AccountCreationState {
  requestId: number;
  target: AccountCreationTarget | null;
  pending: boolean;
  result: AccountCreationResult | null;
  resultRequestId: number | null;
  requestAccount: (target: AccountCreationTarget) => void;
  setResult: (account: Account) => void;
  consumeResult: () => AccountCreationResult | null;
  cancel: () => void;
  clear: () => void;
}

export const useAccountCreationStore = create<AccountCreationState>((set, get) => ({
  requestId: 0,
  target: null,
  pending: false,
  result: null,
  resultRequestId: null,

  requestAccount: (target) =>
    set((state) => ({
      requestId: state.requestId + 1,
      target,
      pending: true,
      result: null,
      resultRequestId: null,
    })),

  setResult: (account) =>
    set((state) => {
      if (!state.pending || !state.target) return {};
      return {
        pending: false,
        result: { account, target: state.target },
        resultRequestId: state.requestId,
      };
    }),

  consumeResult: () => {
    const { result, resultRequestId, requestId } = get();
    if (!result || resultRequestId !== requestId) return null;
    set({ result: null, resultRequestId: null });
    return result;
  },

  cancel: () =>
    set({ target: null, pending: false, result: null, resultRequestId: null }),

  clear: () =>
    set({
      requestId: 0,
      target: null,
      pending: false,
      result: null,
      resultRequestId: null,
    }),
}));
