export const SECURITY_LOCK_PREFERENCE_KEY = 'securityLockEnabled';
export const SCREEN_CAPTURE_PROTECTION_KEY = 'screenCaptureProtectionEnabled';

export const DEFAULT_SECURITY_LOCK_ENABLED = false;
export const DEFAULT_SCREEN_CAPTURE_PROTECTION = false;

export function parseSecurityLockEnabled(value: string | null | undefined): boolean {
  const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return (
    normalized === '1' ||
    normalized === 'true' ||
    normalized === 'yes' ||
    normalized === 'on'
  );
}

export function serializeSecurityLockEnabled(enabled: boolean): string {
  return enabled ? '1' : '0';
}

export function parseScreenCaptureProtectionEnabled(
  value: string | null | undefined
): boolean {
  return parseSecurityLockEnabled(value);
}
