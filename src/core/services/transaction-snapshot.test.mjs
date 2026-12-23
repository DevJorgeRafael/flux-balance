import test from 'node:test';
import assert from 'node:assert/strict';

import { transactionToCreateDTO } from './transaction-snapshot.ts';

test('la copia conserva tipo, importe, fecha y el orden de las divisiones', () => {
  const snapshot = transactionToCreateDTO({
    id: 'tx-1',
    type: 'TRANSFER',
    totalAmount: 250,
    description: 'Entre cuentas',
    date: '2026-12-20',
    createdAt: '2026-12-20T10:00:00.000Z',
    splits: [
      {
        id: 'split-1',
        transactionId: 'tx-1',
        accountId: 'acc-origen',
        categoryId: '',
        amount: 250,
        notes: null,
      },
      {
        id: 'split-2',
        transactionId: 'tx-1',
        accountId: 'acc-destino',
        categoryId: '',
        amount: 250,
        notes: 'Traspaso',
      },
    ],
  });

  assert.deepEqual(snapshot, {
    type: 'TRANSFER',
    totalAmount: 250,
    description: 'Entre cuentas',
    date: '2026-12-20',
    splits: [
      { accountId: 'acc-origen', categoryId: undefined, amount: 250, notes: undefined },
      { accountId: 'acc-destino', categoryId: undefined, amount: 250, notes: 'Traspaso' },
    ],
  });
});

test('la copia de un gasto conserva su categoría', () => {
  const snapshot = transactionToCreateDTO({
    id: 'tx-2',
    type: 'EXPENSE',
    totalAmount: 40,
    description: null,
    date: '2026-12-19',
    createdAt: '2026-12-19T09:00:00.000Z',
    splits: [
      {
        id: 'split-3',
        transactionId: 'tx-2',
        accountId: 'acc-1',
        categoryId: 'cat_exp_food',
        amount: 40,
        notes: null,
      },
    ],
  });

  assert.equal(snapshot.description, undefined);
  assert.equal(snapshot.splits[0].categoryId, 'cat_exp_food');
});
