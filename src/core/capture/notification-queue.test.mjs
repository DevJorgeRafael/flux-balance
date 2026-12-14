import test from 'node:test';
import assert from 'node:assert/strict';

import { planCaptureAcknowledgements } from './notification-queue.ts';

test('sin entradas no hay ids para confirmar ni para reintentar', () => {
  assert.deepEqual(planCaptureAcknowledgements([]), { ackIds: [], retryIds: [] });
});

test('inserted se confirma', () => {
  assert.deepEqual(
    planCaptureAcknowledgements([{ id: 'a', outcome: 'inserted' }]),
    { ackIds: ['a'], retryIds: [] }
  );
});

test('linked se confirma', () => {
  assert.deepEqual(
    planCaptureAcknowledgements([{ id: 'b', outcome: 'linked' }]),
    { ackIds: ['b'], retryIds: [] }
  );
});

test('duplicate se confirma', () => {
  assert.deepEqual(
    planCaptureAcknowledgements([{ id: 'c', outcome: 'duplicate' }]),
    { ackIds: ['c'], retryIds: [] }
  );
});

test('discarded se confirma', () => {
  assert.deepEqual(
    planCaptureAcknowledgements([{ id: 'd', outcome: 'discarded' }]),
    { ackIds: ['d'], retryIds: [] }
  );
});

test('failed se reintenta', () => {
  assert.deepEqual(
    planCaptureAcknowledgements([{ id: 'e', outcome: 'failed' }]),
    { ackIds: [], retryIds: ['e'] }
  );
});

test('una mezcla separa los ids conservando el orden', () => {
  const plan = planCaptureAcknowledgements([
    { id: 'a', outcome: 'inserted' },
    { id: 'b', outcome: 'failed' },
    { id: 'c', outcome: 'duplicate' },
    { id: 'd', outcome: 'failed' },
    { id: 'e', outcome: 'linked' },
    { id: 'f', outcome: 'discarded' },
  ]);
  assert.deepEqual(plan, {
    ackIds: ['a', 'c', 'e', 'f'],
    retryIds: ['b', 'd'],
  });
});
