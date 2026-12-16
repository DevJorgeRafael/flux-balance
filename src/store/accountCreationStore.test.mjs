import test from 'node:test';
import assert from 'node:assert/strict';

import { useAccountCreationStore } from './accountCreationStore.ts';

const account = {
  id: 'acc-1',
  name: 'Efectivo',
  type: 'CHECKING',
  balance: 0,
  currency: 'USD',
  isArchived: false,
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

function reset() {
  useAccountCreationStore.getState().clear();
}

test('registra la solicitud con el objetivo correcto', () => {
  reset();
  useAccountCreationStore.getState().requestAccount('destination');
  const state = useAccountCreationStore.getState();

  assert.equal(state.requestId, 1);
  assert.equal(state.target, 'destination');
  assert.equal(state.pending, true);
  assert.equal(state.result, null);
});

test('publica y consume el resultado una sola vez', () => {
  reset();
  useAccountCreationStore.getState().requestAccount('first');
  useAccountCreationStore.getState().setResult(account);

  const first = useAccountCreationStore.getState().consumeResult();
  const second = useAccountCreationStore.getState().consumeResult();

  assert.deepEqual(first, { account, target: 'first' });
  assert.equal(second, null);
  assert.equal(useAccountCreationStore.getState().pending, false);
});

test('cancelar descarta la solicitud pendiente', () => {
  reset();
  useAccountCreationStore.getState().requestAccount('source');
  useAccountCreationStore.getState().cancel();

  const state = useAccountCreationStore.getState();
  assert.equal(state.pending, false);
  assert.equal(state.target, null);
  assert.equal(state.result, null);
});

test('clear reinicia el correlativo', () => {
  reset();
  useAccountCreationStore.getState().requestAccount('first');
  useAccountCreationStore.getState().clear();

  assert.equal(useAccountCreationStore.getState().requestId, 0);
});
