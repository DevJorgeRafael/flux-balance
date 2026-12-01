import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import {
  resolveLockAvailability,
  type LockAvailability,
} from './lockAvailability';
import { mapLockError, type LockError } from './lockError';

const UNLOCK_TIMEOUT_MS = 30000;

export type UnlockResult = { ok: true } | { ok: false; error: LockError };

export async function getLockAvailability(): Promise<LockAvailability> {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return 'unsupported';

  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    return resolveLockAvailability(level, Platform.OS);
  } catch {
    return 'unsupported';
  }
}

export async function requestUnlock(
  promptMessage: string,
  cancelLabel: string
): Promise<UnlockResult> {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  try {
    const result = await Promise.race([
      LocalAuthentication.authenticateAsync({
        promptMessage,
        cancelLabel,
        disableDeviceFallback: false,
      }),
      new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(() => reject(new Error('timeout')), UNLOCK_TIMEOUT_MS);
      }),
    ]);

    if (result.success) return { ok: true };
    return { ok: false, error: mapLockError(result.error) };
  } catch (error) {
    if (Platform.OS === 'android') {
      void LocalAuthentication.cancelAuthenticate().catch(() => {});
    }
    return {
      ok: false,
      error: mapLockError(error instanceof Error ? error.message : undefined),
    };
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
