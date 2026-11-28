import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SECURITY_LOCK_ENABLED,
  parseScreenCaptureProtectionEnabled,
  parseSecurityLockEnabled,
  serializeSecurityLockEnabled,
} from './lockPreferences.ts';
import { resolveLockAvailability } from './lockAvailability.ts';
import { mapLockError } from './lockError.ts';
import { useLockStore } from '../../store/lockStore.ts';

test('la preferencia de bloqueo empieza desactivada y solo acepta valores activos', () => {
  assert.equal(DEFAULT_SECURITY_LOCK_ENABLED, false);
  assert.equal(parseSecurityLockEnabled(null), false);
  assert.equal(parseSecurityLockEnabled(''), false);
  assert.equal(parseSecurityLockEnabled('0'), false);
  assert.equal(parseSecurityLockEnabled('false'), false);
  assert.equal(parseSecurityLockEnabled(' YES '), true);
  assert.equal(parseSecurityLockEnabled('on'), true);
  assert.equal(parseSecurityLockEnabled('true'), true);
  assert.equal(parseSecurityLockEnabled('1'), true);
});

test('la protección anti-capturas es independiente y empieza desactivada', () => {
  assert.equal(parseScreenCaptureProtectionEnabled(null), false);
  assert.equal(parseScreenCaptureProtectionEnabled('1'), true);
  assert.equal(parseScreenCaptureProtectionEnabled('off'), false);
});

test('la preferencia se serializa como 1 o 0', () => {
  assert.equal(serializeSecurityLockEnabled(true), '1');
  assert.equal(serializeSecurityLockEnabled(false), '0');
});

test('la disponibilidad depende del nivel de seguridad y de la plataforma', () => {
  assert.equal(resolveLockAvailability(3, 'android'), 'available');
  assert.equal(resolveLockAvailability(1, 'ios'), 'available');
  assert.equal(resolveLockAvailability(0, 'android'), 'not-enrolled');
  assert.equal(resolveLockAvailability(0, 'ios'), 'not-enrolled');
  assert.equal(resolveLockAvailability(3, 'web'), 'unsupported');
  assert.equal(resolveLockAvailability(0, 'web'), 'unsupported');
});

test('los errores nativos se convierten a claves estables', () => {
  assert.equal(mapLockError('user_cancel'), 'cancelled');
  assert.equal(mapLockError('system_cancel'), 'cancelled');
  assert.equal(mapLockError('User canceled the authentication'), 'cancelled');
  assert.equal(mapLockError('not_enrolled'), 'unavailable');
  assert.equal(mapLockError('passcode_not_set'), 'unavailable');
  assert.equal(mapLockError('lockout'), 'lockout');
  assert.equal(mapLockError('authentication_failed'), 'failed');
  assert.equal(mapLockError('timeout'), 'failed');
  assert.equal(mapLockError(undefined), 'unknown');
});

beforeEach(() => {
  useLockStore.getState().hydrate(false);
});

test('hidratar conserva por separado el bloqueo y la protección anti-capturas', () => {
  useLockStore.getState().hydrate(true, true);

  assert.equal(useLockStore.getState().enabled, true);
  assert.equal(useLockStore.getState().captureProtection, true);
  assert.equal(useLockStore.getState().phase, 'locked');

  useLockStore.getState().setCaptureProtection(false);
  assert.equal(useLockStore.getState().enabled, true);
  assert.equal(useLockStore.getState().captureProtection, false);
});

test('hidratar con el bloqueo activo deja la app bloqueada', () => {
  useLockStore.getState().hydrate(true);

  assert.equal(useLockStore.getState().enabled, true);
  assert.equal(useLockStore.getState().phase, 'locked');
});

test('activar el bloqueo no bloquea la sesión actual, pero sí la siguiente', () => {
  useLockStore.getState().setEnabled(true);

  assert.equal(useLockStore.getState().phase, 'unlocked');

  useLockStore.getState().lock();
  assert.equal(useLockStore.getState().phase, 'locked');
});

test('desactivar el bloqueo impide volver a bloquear', () => {
  useLockStore.getState().hydrate(true);
  useLockStore.getState().setEnabled(false);
  useLockStore.getState().lock();

  assert.equal(useLockStore.getState().enabled, false);
  assert.equal(useLockStore.getState().phase, 'disabled');
});

test('desbloquear y reintentar limpia el error', () => {
  useLockStore.getState().hydrate(true);
  useLockStore.getState().fail('cancelled');
  assert.equal(useLockStore.getState().error, 'cancelled');

  useLockStore.getState().beginAuthenticating();
  assert.equal(useLockStore.getState().isAuthenticating, true);
  assert.equal(useLockStore.getState().error, null);

  useLockStore.getState().unlock();
  assert.equal(useLockStore.getState().phase, 'unlocked');
  assert.equal(useLockStore.getState().error, null);
});
