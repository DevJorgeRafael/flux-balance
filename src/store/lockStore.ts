import { create } from 'zustand';
import type { LockError } from '@/core/security/lockError';

export type LockPhase = 'disabled' | 'locked' | 'unlocked';

interface LockState {
  enabled: boolean;
  captureProtection: boolean;
  phase: LockPhase;
  isAuthenticating: boolean;
  error: LockError | null;
  hydrate: (enabled: boolean, captureProtection?: boolean) => void;
  setEnabled: (enabled: boolean) => void;
  setCaptureProtection: (enabled: boolean) => void;
  lock: () => void;
  unlock: () => void;
  beginAuthenticating: () => void;
  fail: (error: LockError) => void;
  clearError: () => void;
}

function hydratedPhase(enabled: boolean): LockPhase {
  return enabled ? 'locked' : 'disabled';
}

function enabledPhase(enabled: boolean): LockPhase {
  if (!enabled) return 'disabled';
  return 'unlocked';
}

export const useLockStore = create<LockState>((set) => ({
  enabled: false,
  captureProtection: false,
  phase: 'disabled',
  isAuthenticating: false,
  error: null,

  hydrate: (enabled, captureProtection = false) =>
    set({
      enabled,
      captureProtection,
      phase: hydratedPhase(enabled),
      isAuthenticating: false,
      error: null,
    }),

  setEnabled: (enabled) =>
    set({
      enabled,
      phase: enabledPhase(enabled),
      isAuthenticating: false,
      error: null,
    }),

  setCaptureProtection: (enabled) => set({ captureProtection: enabled }),

  lock: () =>
    set((state) =>
      state.enabled
        ? { phase: 'locked', isAuthenticating: false, error: null }
        : state
    ),

  unlock: () =>
    set((state) => (state.enabled ? { phase: 'unlocked', error: null } : state)),

  beginAuthenticating: () => set({ isAuthenticating: true, error: null }),

  fail: (error) => set({ isAuthenticating: false, error }),

  clearError: () => set({ error: null }),
}));
