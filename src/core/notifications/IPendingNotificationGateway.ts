export type PendingNotificationPermission =
  | 'granted'
  | 'denied'
  | 'undetermined';

export interface IPendingNotificationGateway {
  ensureChannel(name: string): Promise<void>;
  getPermissionStatus(): Promise<PendingNotificationPermission>;
  requestPermission(): Promise<PendingNotificationPermission>;
}
