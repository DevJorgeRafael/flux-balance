import { NativeModule, requireNativeModule } from 'expo';

export interface NativeBankNotificationEvent {
  packageName: string;
  title: string;
  text: string;
  postedAt: number;
  key: string;
  id: string;
  attempts: number;
}

export type FluxBankCaptureEvents = {
  onBankCaptureQueued: (event: { count: number }) => void;
};

declare class FluxBankCaptureModuleClass extends NativeModule<FluxBankCaptureEvents> {
  isAvailable(): boolean;
  isAccessGranted(): boolean;
  openAccessSettings(): void;
  setAllowedPackages(patterns: string[]): void;
  peekEvents(): NativeBankNotificationEvent[];
  ackEvents(ids: string[]): void;
  recordFailedAttempts(ids: string[]): void;
}

export default requireNativeModule<FluxBankCaptureModuleClass>('FluxBankCapture');
