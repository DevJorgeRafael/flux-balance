export type LockAvailability = 'available' | 'not-enrolled' | 'unsupported';

export const DEVICE_SECURITY_LEVEL_NONE = 0;

export function resolveLockAvailability(
  securityLevel: number,
  platform: string
): LockAvailability {
  if (platform !== 'android' && platform !== 'ios') return 'unsupported';
  return securityLevel > DEVICE_SECURITY_LEVEL_NONE ? 'available' : 'not-enrolled';
}
