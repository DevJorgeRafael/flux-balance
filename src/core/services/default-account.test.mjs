import test from 'node:test';
import assert from 'node:assert/strict';

import { selectDefaultAccountId } from './default-account.ts';

const accounts = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

test('elige la primera cuenta sin cuentas o sin historial', () => {
  assert.equal(selectDefaultAccountId([], []), '');
  assert.equal(selectDefaultAccountId(accounts, []), 'a');
});

test('elige la cuenta más usada contando una vez por transacción', () => {
  const transactions = [
    {
      date: '2026-12-01T10:00:00.000Z',
      splits: [{ accountId: 'a' }, { accountId: 'b' }, { accountId: 'b' }],
    },
    {
      date: '2026-12-02T10:00:00.000Z',
      splits: [{ accountId: 'b' }, { accountId: 'b' }],
    },
    {
      date: '2026-12-03T10:00:00.000Z',
      splits: [{ accountId: 'missing' }, { accountId: '' }],
    },
  ];

  assert.equal(selectDefaultAccountId(accounts, transactions), 'b');
});

test('cuenta las transferencias en origen y destino', () => {
  const transactions = [
    { splits: [{ accountId: 'a' }, { accountId: 'c' }] },
    { splits: [{ accountId: 'c' }] },
  ];

  assert.equal(selectDefaultAccountId(accounts, transactions), 'c');
});

test('desempata por uso más reciente y luego por orden de cuentas', () => {
  assert.equal(
    selectDefaultAccountId(accounts, [
      { date: '2026-12-01T10:00:00.000Z', splits: [{ accountId: 'a' }] },
      { date: '2026-12-05T10:00:00.000Z', splits: [{ accountId: 'c' }] },
    ]),
    'c'
  );
  assert.equal(
    selectDefaultAccountId(accounts, [
      { date: '2026-12-03T10:00:00.000Z', splits: [{ accountId: 'c' }] },
      { date: '2026-12-03T10:00:00.000Z', splits: [{ accountId: 'a' }] },
    ]),
    'a'
  );
});

test('usa createdAt si falta la fecha y cae al orden si ambas son inválidas', () => {
  assert.equal(
    selectDefaultAccountId(accounts, [
      {
        date: 'invalid',
        createdAt: '2026-12-05T10:00:00.000Z',
        splits: [{ accountId: 'b' }],
      },
      {
        date: '2026-12-01T10:00:00.000Z',
        splits: [{ accountId: 'a' }],
      },
    ]),
    'b'
  );
  assert.equal(
    selectDefaultAccountId(accounts, [
      { date: '2026-12-01', createdAt: '2026-12-05T10:00:00.000Z', splits: [{ accountId: 'a' }] },
    ]),
    'a'
  );
});
