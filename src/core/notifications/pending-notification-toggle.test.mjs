import test from 'node:test';
import assert from 'node:assert/strict';

import { decidePendingNotificationToggle } from './pending-notification-toggle.ts';

const CHANNEL_NAME = 'Pendientes';

function createGateway(status, requestedStatus = status) {
  const calls = [];
  return {
    calls,
    status,
    requestedStatus,
    async ensureChannel(name) {
      calls.push(['ensureChannel', name]);
    },
    async getPermissionStatus() {
      calls.push(['getPermissionStatus']);
      return status;
    },
    async requestPermission() {
      calls.push(['requestPermission']);
      return requestedStatus;
    },
  };
}

test('al desactivar no consulta ni pide permisos', async () => {
  const gateway = createGateway('granted');

  const result = await decidePendingNotificationToggle(
    false,
    gateway,
    CHANNEL_NAME
  );

  assert.equal(result, 'disabled');
  assert.deepEqual(gateway.calls, []);
});

test('con permiso concedido activa sin pedirlo de nuevo', async () => {
  const gateway = createGateway('granted');

  const result = await decidePendingNotificationToggle(
    true,
    gateway,
    CHANNEL_NAME
  );

  assert.equal(result, 'enabled');
  assert.deepEqual(gateway.calls, [
    ['ensureChannel', CHANNEL_NAME],
    ['getPermissionStatus'],
  ]);
});

test('sin permiso definido lo pide y activa si se concede', async () => {
  const gateway = createGateway('undetermined', 'granted');

  const result = await decidePendingNotificationToggle(
    true,
    gateway,
    CHANNEL_NAME
  );

  assert.equal(result, 'enabled');
  assert.deepEqual(gateway.calls, [
    ['ensureChannel', CHANNEL_NAME],
    ['getPermissionStatus'],
    ['requestPermission'],
  ]);
});

test('con permiso denegado sin posibilidad de preguntar rechaza la activación', async () => {
  const gateway = createGateway('denied');

  const result = await decidePendingNotificationToggle(
    true,
    gateway,
    CHANNEL_NAME
  );

  assert.equal(result, 'denied');
  assert.deepEqual(gateway.calls, [
    ['ensureChannel', CHANNEL_NAME],
    ['getPermissionStatus'],
  ]);
});

test('el canal se crea antes de pedir el permiso', async () => {
  const gateway = createGateway('undetermined', 'granted');

  await decidePendingNotificationToggle(true, gateway, CHANNEL_NAME);

  assert.deepEqual(
    gateway.calls.map(([name]) => name),
    ['ensureChannel', 'getPermissionStatus', 'requestPermission']
  );
});
