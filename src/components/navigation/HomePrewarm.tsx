import { useEffect } from 'react';
import { markPerfEnd, markPerfStart } from './performanceMetrics';
import { useDashboardStore } from '@/store/dashboardStore';
import { useSplashTransitionStore } from '@/store/splashTransitionStore';

let prewarmDone = false;

function scheduleIdle(
  callback: () => void,
  idleTimeout: number,
  fallbackDelay: number
): () => void {
  if (typeof requestIdleCallback === 'function') {
    const handle = requestIdleCallback(callback, { timeout: idleTimeout });
    return () => {
      if (typeof cancelIdleCallback === 'function') cancelIdleCallback(handle);
    };
  }

  const handle = setTimeout(callback, fallbackDelay);
  return () => clearTimeout(handle);
}

export function HomePrewarm() {
  const isSplashHidden = useSplashTransitionStore((state) => state.isSplashHidden);
  const isLoading = useDashboardStore((state) => state.isLoading);

  useEffect(() => {
    if (!isSplashHidden || isLoading || prewarmDone) return;

    const warm = () => {
      if (prewarmDone) return;
      prewarmDone = true;
      markPerfStart('transactionModalPrewarm');
      void import('@/components/dashboard/CreateTransactionModal')
        .catch(() => {})
        .finally(() => {
          markPerfEnd('transactionModalPrewarm');
          scheduleIdle(
            () => {
              markPerfStart('accountModalPrewarm');
              void import('@/components/dashboard/CreateAccountModal')
                .catch(() => {})
                .finally(() => markPerfEnd('accountModalPrewarm'));
            },
            2000,
            500
          );
        });
    };

    return scheduleIdle(warm, 1500, 300);
  }, [isLoading, isSplashHidden]);

  return null;
}
