export const PENDING_NOTIFICATION_KEY = 'pendingNotificationEnabled';

export function parsePendingNotificationEnabled(value: string | null | undefined): boolean {
  const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'on';
}
