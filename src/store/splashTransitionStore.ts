import { create } from 'zustand';

export interface SplashTransitionState {
  isRevealing: boolean;
  isSplashHidden: boolean;
  revealDelay: number;
  hasRevealStarted: boolean;
}

interface SplashTransitionStore extends SplashTransitionState {
  setState: (state: SplashTransitionState) => void;
}

export const useSplashTransitionStore = create<SplashTransitionStore>((set) => ({
  isRevealing: false,
  isSplashHidden: false,
  revealDelay: 0,
  hasRevealStarted: false,
  setState: (state) => set(state),
}));

export function useSplashTransition(): SplashTransitionState {
  const isRevealing = useSplashTransitionStore((state) => state.isRevealing);
  const isSplashHidden = useSplashTransitionStore((state) => state.isSplashHidden);
  const revealDelay = useSplashTransitionStore((state) => state.revealDelay);
  const hasRevealStarted = useSplashTransitionStore(
    (state) => state.hasRevealStarted
  );

  return { isRevealing, isSplashHidden, revealDelay, hasRevealStarted };
}
