import {
  unstable_enablePerformanceIntegration,
  unstable_PerformanceObserver,
  type RouterPageFocusedMark,
} from 'expo-router';

const MARK_PREFIX = 'flux:';
const starts = new Map<string, number>();

export function markPerfStart(label: string): void {
  if (!__DEV__) return;
  starts.set(label, performance.now());
  performance.mark(`${MARK_PREFIX}${label}:start`);
}

export function markPerfEnd(label: string): void {
  if (!__DEV__) return;
  const startedAt = starts.get(label);
  if (startedAt === undefined) return;
  starts.delete(label);
  const durationMs = Math.round(performance.now() - startedAt);
  performance.mark(`${MARK_PREFIX}${label}:${durationMs}ms`);
  console.debug(`[perf] ${label}: ${durationMs}ms`);
}

export function installPerformanceInstrumentation(): void {
  if (!__DEV__) return;
  unstable_enablePerformanceIntegration();

  const observer = new unstable_PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.name !== 'expo-router:page-focused') continue;
      const { pathname } = (entry as RouterPageFocusedMark).detail;
      console.debug(`[nav] ${pathname}: ${Math.round(entry.startTime)}ms`);
    }
  });

  observer.observe({ type: 'mark', buffered: true });
}
