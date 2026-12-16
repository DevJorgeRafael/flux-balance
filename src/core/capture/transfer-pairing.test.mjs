import test from 'node:test';
import assert from 'node:assert/strict';

import { findTransferPair, resolveOwnAccount } from './transfer-pairing.ts';

const accounts = [
  { id: 'acc_1', name: 'Cuenta Sueldo', type: 'CHECKING', balance: 0, currency: 'USD', isArchived: false, createdAt: '', updatedAt: '' },
  { id: 'acc_2', name: 'Fondo MercadoPago', type: 'FLEXIBLE_SAVINGS', balance: 0, currency: 'USD', isArchived: false, createdAt: '', updatedAt: '' },
];

function incoming(overrides = {}) {
  return {
    id: 'new',
    status: 'PENDING',
    source: 'NOTIFICATION',
    amount: 5,
    type: 'INCOME',
    description: 'Cuenta Sueldo',
    date: '2026-12-07',
    dedupeKey: 'new-key',
    needsReview: false,
    possibleDuplicate: false,
    accountId: null,
    destinationAccountId: 'acc_1',
    transferRole: 'IN',
    bankReference: null,
    eventKey: 'evt-in-new',
    ...overrides,
  };
}

const outgoing = {
  id: 'old',
  status: 'PENDING',
  source: 'NOTIFICATION',
  amount: 5,
  type: 'EXPENSE',
  description: 'Fondo MercadoPago',
  date: '2026-12-07',
  dedupeKey: 'old-key',
  needsReview: false,
  possibleDuplicate: false,
  accountId: 'acc_2',
  destinationAccountId: null,
  transferRole: 'OUT',
  bankReference: null,
  eventKey: 'evt-out-old',
};

test('solo une notificaciones cuando ambas son cuentas propias', () => {
  const draft = incoming();
  assert.equal(resolveOwnAccount(draft, accounts)?.id, 'acc_1');

  const pair = findTransferPair(draft, accounts, [outgoing]);
  assert.deepEqual(pair, {
    pendingId: 'old',
    sourceAccountId: 'acc_2',
    destinationAccountId: 'acc_1',
    eventKeys: ['evt-out-old', 'evt-in-new'],
  });
});

test('no une un movimiento externo', () => {
  const draft = incoming({ description: 'Juan Perez', destinationAccountId: null, transferRole: null });
  assert.equal(resolveOwnAccount(draft, accounts), null);
  assert.equal(findTransferPair(draft, accounts, [outgoing]), null);
});

test('no une importes distintos ni la misma cuenta', () => {
  assert.equal(
    findTransferPair(incoming(), accounts, [{ ...outgoing, amount: 6 }]),
    null
  );
  assert.equal(
    findTransferPair(incoming(), accounts, [{ ...outgoing, accountId: 'acc_1' }]),
    null
  );
});
