export type LockError = 'cancelled' | 'unavailable' | 'lockout' | 'failed' | 'unknown';

export function mapLockError(error: string | null | undefined): LockError {
  const normalized = typeof error === 'string' ? error.trim().toLowerCase() : '';

  if (
    normalized === 'user_cancel' ||
    normalized === 'system_cancel' ||
    normalized === 'app_cancel' ||
    normalized === 'user_fallback' ||
    normalized.includes('cancel')
  ) {
    return 'cancelled';
  }

  if (
    normalized === 'not_enrolled' ||
    normalized === 'not_available' ||
    normalized === 'passcode_not_set' ||
    normalized === 'no_space'
  ) {
    return 'unavailable';
  }

  if (normalized === 'lockout' || normalized.includes('lockout')) {
    return 'lockout';
  }

  if (normalized === 'authentication_failed' || normalized === 'timeout') {
    return 'failed';
  }

  return 'unknown';
}
