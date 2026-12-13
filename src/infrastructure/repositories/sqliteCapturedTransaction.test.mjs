import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { BASELINE_DDL } from '../database/migrations/001_baseline.ts';
import { CAPTURE_DDL } from '../database/migrations/007_capture.ts';
import { PENDING_REBUILD_DDL } from '../database/migrations/008_capture_rules.ts';
import { PENDING_TRANSFERS_DDL } from '../database/migrations/010_pending_transfers.ts';
import { SqliteTransactionRepository } from './SqliteTransactionRepository.ts';
import { SqliteCapturedTransactionRepository } from './SqliteCapturedTransactionRepository.ts';

function createDatabase() {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  raw.exec(BASELINE_DDL);
  raw.exec(CAPTURE_DDL);
  raw.exec(PENDING_REBUILD_DDL);
  raw.exec(PENDING_TRANSFERS_DDL);

  raw
    .prepare(
      `INSERT INTO accounts (id, name, type, balance, currency)
       VALUES ('acc_1', 'Cuenta', 'CHECKING', 100, 'USD')`
    )
     .run();
  raw
    .prepare(
      `INSERT INTO accounts (id, name, type, balance, currency)
       VALUES ('acc_2', 'Ahorros', 'FLEXIBLE_SAVINGS', 50, 'USD')`
    )
    .run();
  raw
    .prepare("INSERT INTO expense_categories (id, name) VALUES ('cat_exp_food', 'Comida')")
    .run();

  const createApi = () => ({
    async execAsync(sql) {
      raw.exec(sql);
    },
    async runAsync(sql, params = []) {
      const result = raw.prepare(sql).run(...params);
      return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
    },
    async getFirstAsync(sql, params = []) {
      return raw.prepare(sql).get(...params) ?? null;
    },
    async getAllAsync(sql, params = []) {
      return raw.prepare(sql).all(...params);
    },
  });

  const db = {
    ...createApi(),
    async withExclusiveTransactionAsync(task) {
      raw.exec('BEGIN EXCLUSIVE');
      try {
        await task(createApi());
        raw.exec('COMMIT');
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
  };

  const transactionRepo = new SqliteTransactionRepository(async () => db);
  const pendingRepo = new SqliteCapturedTransactionRepository(
    async () => db,
    transactionRepo
  );

  return { raw, pendingRepo };
}

function draft(overrides = {}) {
  return {
    id: 'cap_1',
    source: 'CSV',
    amount: 12.5,
    type: 'EXPENSE',
    description: 'Comercio anonimizado',
    date: '2026-12-07',
    dedupeKey: 'key-1',
    needsReview: false,
    possibleDuplicate: false,
    accountId: null,
    bankReference: null,
    destinationAccountId: null,
    transferRole: null,
    eventKey: null,
    ...overrides,
  };
}

function movementDraft(overrides = {}) {
  return {
    type: 'EXPENSE',
    totalAmount: 12.5,
    description: 'Comercio anonimizado',
    date: '2026-12-07',
    splits: [
      { accountId: 'acc_1', categoryId: 'cat_exp_food', amount: 12.5 },
    ],
    ...overrides,
  };
}

function balance(raw, accountId = 'acc_1') {
  return raw.prepare('SELECT balance FROM accounts WHERE id = ?').get(accountId).balance;
}

test('importar crea pendientes sin tocar movimientos ni saldos', async () => {
  const { raw, pendingRepo } = createDatabase();

  const result = await pendingRepo.insertMany([draft()]);
  assert.deepEqual(result, { inserted: 1, duplicates: 0 });
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM transactions').get().count,
    0
  );
  assert.equal(balance(raw), 100);
  assert.equal(await pendingRepo.countPending(), 1);
});

test('el repositorio conserva la marca de posible duplicado', async () => {
  const { pendingRepo } = createDatabase();
  await pendingRepo.insertMany([
    draft({ possibleDuplicate: true, dedupeKey: 'key-duplicate' }),
  ]);

  const pending = await pendingRepo.getById('cap_1');
  assert.equal(pending.possibleDuplicate, true);
});

test('un evento de notificación se guarda una sola vez por eventKey', async () => {
  const { pendingRepo } = createDatabase();
  const event = draft({
    id: 'cap_notif',
    source: 'NOTIFICATION',
    dedupeKey: 'notif-key',
    eventKey: 'pichincha|evt-1|1765000000000',
    bankReference: 'REF-N-1',
  });

  assert.deepEqual(await pendingRepo.insertMany([event]), { inserted: 1, duplicates: 0 });
  assert.equal(
    (await pendingRepo.getByEventKey(event.eventKey)).source,
    'NOTIFICATION'
  );
  assert.deepEqual(
    await pendingRepo.insertMany([{ ...event, id: 'cap_notif_2', dedupeKey: 'notif-key-2' }]),
    { inserted: 0, duplicates: 1 }
  );
});

test('drenar dos veces el mismo evento no crea un segundo pendiente', async () => {
  const { pendingRepo } = createDatabase();
  const event = draft({
    source: 'NOTIFICATION',
    dedupeKey: 'notif-drain',
    eventKey: 'pichincha|evt-drain|1796601600000',
  });

  assert.deepEqual(await pendingRepo.insertMany([event]), { inserted: 1, duplicates: 0 });
  assert.deepEqual(await pendingRepo.insertMany([event]), { inserted: 0, duplicates: 1 });
  assert.equal(await pendingRepo.countPending(), 1);
});

test('el contador de ocurrencias ignora descartes pero incluye confirmados', async () => {
  const { pendingRepo } = createDatabase();
  await pendingRepo.insertMany([
    draft({ id: 'cap_a', dedupeKey: 'key-a', source: 'NOTIFICATION' }),
    draft({ id: 'cap_b', dedupeKey: 'key-b', source: 'NOTIFICATION' }),
    draft({ id: 'cap_csv', dedupeKey: 'key-csv', source: 'CSV' }),
  ]);

  const query = { date: '2026-12-07', amount: 12.5, description: 'Comercio anonimizado' };
  assert.equal(await pendingRepo.countOccurrences(query), 2);

  await pendingRepo.discard('cap_a');
  assert.equal(await pendingRepo.countOccurrences(query), 1);

  await pendingRepo.confirm('cap_b', movementDraft());
  assert.equal(await pendingRepo.countOccurrences(query), 1);
});

test('tras insertar, el contador y la lista reflejan el pendiente sin recargar', async () => {
  const { pendingRepo } = createDatabase();
  assert.equal(await pendingRepo.countPending(), 0);
  assert.deepEqual(await pendingRepo.listPending(), []);

  await pendingRepo.insertMany([draft()]);

  assert.equal(await pendingRepo.countPending(), 1);
  const rows = await pendingRepo.listPending();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].description, 'Comercio anonimizado');
});

test('reimportar el mismo archivo no duplica pendientes', async () => {
  const { raw, pendingRepo } = createDatabase();
  const rows = [draft(), draft({ id: 'cap_2', dedupeKey: 'key-2' })];

  assert.deepEqual(await pendingRepo.insertMany(rows), { inserted: 2, duplicates: 0 });
  assert.deepEqual(await pendingRepo.insertMany(rows), { inserted: 0, duplicates: 2 });
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM pending_transactions').get().count,
    2
  );
});

test('confirmar crea un movimiento, cambia el saldo una vez y marca el pendiente', async () => {
  const { raw, pendingRepo } = createDatabase();
  await pendingRepo.insertMany([draft()]);

  const created = await pendingRepo.confirm('cap_1', movementDraft());

  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM transactions').get().count,
    1
  );
  assert.equal(balance(raw), 87.5);
  const pending = await pendingRepo.getById('cap_1');
  assert.equal(pending.status, 'CONFIRMED');
  assert.equal(pending.confirmedTransactionId, created.id);
  assert.equal(await pendingRepo.countPending(), 0);
  await assert.rejects(() => pendingRepo.confirm('cap_1', movementDraft()), /ya fue confirmado/);
  assert.equal(balance(raw), 87.5);
});

test('la confirmación descuenta del cuenta asociada al pendiente', async () => {
  const { raw, pendingRepo } = createDatabase();
  await pendingRepo.insertMany([draft({ accountId: 'acc_2' })]);

  await pendingRepo.confirm(
    'cap_1',
    movementDraft({ splits: [{ accountId: 'acc_2', categoryId: 'cat_exp_food', amount: 12.5 }] })
  );

  assert.equal(balance(raw, 'acc_1'), 100);
  assert.equal(balance(raw, 'acc_2'), 37.5);
  assert.equal((await pendingRepo.getById('cap_1')).accountId, 'acc_2');
});

test('si falla la creación, la confirmación no deja nada a medias', async () => {
  const { raw, pendingRepo } = createDatabase();
  await pendingRepo.insertMany([draft()]);

  await assert.rejects(
    () =>
      pendingRepo.confirm(
        'cap_1',
        movementDraft({
          splits: [{ accountId: 'acc_1', categoryId: 'cat_inexistente', amount: 12.5 }],
        })
      ),
    /no existe/
  );

  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM transactions').get().count,
    0
  );
  assert.equal(balance(raw), 100);
  const pending = await pendingRepo.getById('cap_1');
  assert.equal(pending.status, 'PENDING');
  assert.equal(pending.confirmedTransactionId, null);
});

test('descartar no crea movimiento ni cambia el saldo', async () => {
  const { raw, pendingRepo } = createDatabase();
  await pendingRepo.insertMany([draft()]);

  const discarded = await pendingRepo.discard('cap_1');
  assert.equal(discarded.status, 'DISCARDED');
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM transactions').get().count,
    0
  );
  assert.equal(balance(raw), 100);
  assert.equal(await pendingRepo.countPending(), 0);
});

test('listar pendientes pagina en bloques de 20', async () => {
  const { pendingRepo } = createDatabase();
  const rows = Array.from({ length: 25 }, (_, index) =>
    draft({ id: `cap_${index}`, dedupeKey: `key-${index}` })
  );
  await pendingRepo.insertMany(rows);

  assert.equal((await pendingRepo.listPending()).length, 20);
  assert.equal((await pendingRepo.listPending({ offset: 20 })).length, 5);
});

test('unir transferencia vincula ambos eventos y marca el pendiente como TRANSFER', async () => {
  const { pendingRepo } = createDatabase();
  await pendingRepo.insertMany([
    draft({
      id: 'cap_out',
      dedupeKey: 'key-out',
      type: 'EXPENSE',
      description: 'Ahorros',
      amount: 5,
      accountId: 'acc_2',
      transferRole: 'OUT',
      eventKey: 'evt-out',
    }),
  ]);

  const merged = await pendingRepo.mergeTransferEvent({
    pendingId: 'cap_out',
    eventKeys: ['evt-out', 'evt-in'],
    sourceAccountId: 'acc_2',
    destinationAccountId: 'acc_1',
    amount: 5,
    date: '2026-12-07',
    description: 'Ahorros',
  });

  assert.equal(merged.type, 'TRANSFER');
  assert.equal(merged.accountId, 'acc_2');
  assert.equal(merged.destinationAccountId, 'acc_1');
  assert.equal((await pendingRepo.getByEventKey('evt-in'))?.id, 'cap_out');
});

test('confirmar transferencia crea dos splits y conserva el saldo neto', async () => {
  const { raw, pendingRepo } = createDatabase();
  await pendingRepo.insertMany([
    draft({
      id: 'cap_transfer',
      dedupeKey: 'key-transfer',
      type: 'TRANSFER',
      description: 'Ahorros',
      amount: 5,
      accountId: 'acc_2',
      destinationAccountId: 'acc_1',
    }),
  ]);

  await pendingRepo.confirm('cap_transfer', {
    type: 'TRANSFER',
    totalAmount: 5,
    description: 'Ahorros',
    date: '2026-12-07',
    splits: [
      { accountId: 'acc_2', categoryId: '', amount: 5 },
      { accountId: 'acc_1', categoryId: '', amount: 5 },
    ],
  });

  assert.equal(balance(raw, 'acc_1'), 105);
  assert.equal(balance(raw, 'acc_2'), 45);
  assert.equal(
    raw.prepare('SELECT COUNT(*) AS count FROM transaction_splits').get().count,
    2
  );
});
