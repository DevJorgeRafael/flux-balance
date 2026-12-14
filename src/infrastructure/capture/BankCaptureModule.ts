import { requireNativeModule } from 'expo';
import { isFixturePackage } from '@/core/capture/is-fixture-package';

export interface BankNotificationEvent {
  packageName: string;
  title: string;
  text: string;
  postedAt: number;
  key: string;
  id: string;
  attempts: number;
}

interface NativeCaptureModule {
  isAvailable(): boolean;
  isAccessGranted(): boolean;
  openAccessSettings(): void;
  setAllowedPackages(patterns: string[]): void;
  peekEvents(): BankNotificationEvent[];
  ackEvents(ids: string[]): void;
  recordFailedAttempts(ids: string[]): void;
  addListener(
    eventName: 'onBankCaptureQueued',
    listener: (event: { count: number }) => void
  ): { remove(): void };
}

let cached: NativeCaptureModule | null = null;

function getNative(): NativeCaptureModule | null {
  if (cached !== null) return cached;
  try {
    cached = requireNativeModule<NativeCaptureModule>('FluxBankCapture');
  } catch {
    cached = null;
  }
  return cached;
}

export const bankCaptureModule = {
  isAvailable(): boolean {
    return getNative()?.isAvailable() ?? false;
  },
  isAccessGranted(): boolean {
    return getNative()?.isAccessGranted() ?? false;
  },
  openAccessSettings(): void {
    getNative()?.openAccessSettings();
  },
  setAllowedPackages(patterns: string[]): void {
    getNative()?.setAllowedPackages(patterns);
  },
  peekEvents(): BankNotificationEvent[] {
    return getNative()?.peekEvents() ?? [];
  },
  ackEvents(ids: string[]): void {
    getNative()?.ackEvents(ids);
  },
  recordFailedAttempts(ids: string[]): void {
    getNative()?.recordFailedAttempts(ids);
  },
  addCaptureQueuedListener(listener: (count: number) => void): () => void {
    const native = getNative();
    if (native === null) return () => {};
    const subscription = native.addListener('onBankCaptureQueued', (event) => {
      listener(event.count);
    });
    return () => subscription.remove();
  },
  drainEvents(): BankNotificationEvent[] {
    const events = this.peekEvents();
    this.ackEvents(events.map((event) => event.id));
    return events;
  },
};

export function isFixtureEvent(event: BankNotificationEvent): boolean {
  return isFixturePackage(event.packageName, Boolean(__DEV__));
}
