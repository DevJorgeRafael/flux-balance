import { requireNativeModule } from 'expo';
import { isFixturePackage } from '@/core/capture/is-fixture-package';

export interface BankNotificationEvent {
  packageName: string;
  title: string;
  text: string;
  postedAt: number;
  key: string;
}

interface NativeCaptureModule {
  isAvailable(): boolean;
  isAccessGranted(): boolean;
  openAccessSettings(): void;
  setAllowedPackages(patterns: string[]): void;
  drainEvents(): BankNotificationEvent[];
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
    return getNative() !== null;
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
  drainEvents(): BankNotificationEvent[] {
    return getNative()?.drainEvents() ?? [];
  },
};

export function isFixtureEvent(event: BankNotificationEvent): boolean {
  return isFixturePackage(event.packageName, Boolean(__DEV__));
}
