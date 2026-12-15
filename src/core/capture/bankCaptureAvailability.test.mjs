import test from 'node:test';
import assert from 'node:assert/strict';

import { isCaptureEnabledInBuild } from './bankCaptureAvailability.ts';

function rule(overrides = {}) {
  return {
    id: 'pichincha_compra',
    source: 'NOTIFICATION',
    bankId: 'pichincha',
    packagePattern: 'com\\.banco\\.pichincha',
    titlePattern: null,
    pattern: '(?<amount>\\d+)',
    flags: '',
    expectedType: 'EXPENSE',
    kind: null,
    amountFormat: 'es-ES',
    dateFormat: 'dd/MM',
    currencyHint: null,
    priority: 0,
    enabled: true,
    synthetic: false,
    version: 1,
    ...overrides,
  };
}

test('una regla sintética habilitada habilita la captura sin packagePattern', () => {
  assert.equal(
    isCaptureEnabledInBuild({
      rules: [rule({ synthetic: true, packagePattern: '' })],
      nativeAvailable: true,
      accessGranted: true,
    }),
    true
  );
});

test('una regla real habilitada habilita la captura', () => {
  assert.equal(
    isCaptureEnabledInBuild({
      rules: [rule()],
      nativeAvailable: true,
      accessGranted: true,
    }),
    true
  );
});

test('sin módulo nativo o sin acceso no se habilita la captura', () => {
  const input = { rules: [rule()] };
  assert.equal(
    isCaptureEnabledInBuild({
      ...input,
      nativeAvailable: false,
      accessGranted: true,
    }),
    false
  );
  assert.equal(
    isCaptureEnabledInBuild({
      ...input,
      nativeAvailable: true,
      accessGranted: false,
    }),
    false
  );
  assert.equal(
    isCaptureEnabledInBuild({
      ...input,
      nativeAvailable: false,
      accessGranted: false,
    }),
    false
  );
});

test('reglas deshabilitadas o sin paquete no habilitan la captura', () => {
  const base = {
    nativeAvailable: true,
    accessGranted: true,
  };
  assert.equal(
    isCaptureEnabledInBuild({ ...base, rules: [rule({ enabled: false })] }),
    false
  );
  assert.equal(
    isCaptureEnabledInBuild({ ...base, rules: [rule({ packagePattern: '' })] }),
    false
  );
  assert.equal(isCaptureEnabledInBuild({ ...base, rules: [] }), false);
});
