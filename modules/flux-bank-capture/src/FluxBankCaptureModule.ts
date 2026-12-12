import { NativeModule, requireNativeModule } from 'expo';

export interface NativeBankNotificationEvent {
  packageName: string;
  title: string;
  text: string;
  postedAt: number;
  key: string;
}

declare class FluxBankCaptureModuleClass extends NativeModule {
  isAvailable(): boolean;
  isAccessGranted(): boolean;
  openAccessSettings(): void;
  setAllowedPackages(patterns: string[]): void;
  drainEvents(): NativeBankNotificationEvent[];
}

export default requireNativeModule<FluxBankCaptureModuleClass>('FluxBankCapture');
