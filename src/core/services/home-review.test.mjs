import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getHomeReviewRoute,
  selectHomeReviewItems,
  selectTopAnticipation,
} from './home-review.ts';

const visibility = {
  pendingMovements: true,
  upcomingReminders: true,
  anticipations: true,
  goals: true,
};

function makeInput(overrides = {}) {
  return {
    visibility,
    pending: { count: 0, isLoading: false },
    reminders: { reminders: [], isLoading: false },
    anticipations: { events: [], isLoading: false },
    goals: { goals: [], isLoading: false },
    accounts: [],
    today: new Date('2026-12-16T00:00:00.000Z'),
    ...overrides,
  };
}

function makeReminder(overrides = {}) {
  return {
    id: 'reminder-1',
    title: 'Renta',
    type: 'EXPENSE',
    recurrence: 'MONTHLY',
    time: '09:00',
    startDate: '2026-12-01',
    nextRunAt: '2026-12-20T09:00:00.000Z',
    isArchived: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeGoal(overrides = {}) {
  return {
    id: 'goal-1',
    name: 'Viaje',
    targetAmount: 1000,
    deadline: '2030-01-01',
    accountId: 'acc-1',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeEvent(overrides = {}) {
  return {
    id: 'event-1',
    kind: 'BUDGET_WARNING',
    severity: 'warning',
    categoryId: 'cat-1',
    ratio: 0.85,
    ...overrides,
  };
}

test('agrupa una fila por señal en orden de prioridad', () => {
  const items = selectHomeReviewItems(
    makeInput({
      pending: { count: 2, isLoading: false },
      reminders: {
        reminders: [
          makeReminder({ id: 'later', nextRunAt: '2026-12-25T09:00:00.000Z' }),
          makeReminder({ id: 'next', nextRunAt: '2026-12-20T09:00:00.000Z' }),
          makeReminder({ id: 'archived', isArchived: true }),
        ],
        isLoading: false,
      },
      anticipations: {
        events: [
          makeEvent({ id: 'warning', severity: 'warning' }),
          makeEvent({ id: 'critical', severity: 'critical', kind: 'BUDGET_EXCEEDED' }),
        ],
        isLoading: false,
      },
      goals: { goals: [makeGoal()], isLoading: false },
      accounts: [{ id: 'acc-1', balance: 400 }],
    })
  );

  assert.deepEqual(
    items.map((item) => item.kind),
    ['pending', 'reminder', 'anticipation', 'goal']
  );
  assert.equal(items[0].count, 2);
  assert.equal(items[1].reminder.id, 'next');
  assert.equal(items[1].count, 2);
  assert.equal(items[2].event.id, 'critical');
  assert.equal(items[2].count, 2);
  assert.equal(items[3].count, 1);
  assert.equal(items[3].progress.ratio, 0.4);
});

test('oculta señales vacías, desactivadas o cargando', () => {
  const items = selectHomeReviewItems(
    makeInput({
      visibility: {
        pendingMovements: true,
        upcomingReminders: false,
        anticipations: true,
        goals: true,
      },
      pending: { count: 0, isLoading: false },
      reminders: { reminders: [makeReminder()], isLoading: false },
      anticipations: { events: [makeEvent()], isLoading: true },
      goals: { goals: [makeGoal()], isLoading: true },
    })
  );

  assert.deepEqual(items, []);
});

test('elige la anticipación más severa', () => {
  const critical = makeEvent({ id: 'critical', severity: 'critical' });
  const warning = makeEvent({ id: 'warning', severity: 'warning' });
  const info = makeEvent({ id: 'info', severity: 'info' });

  assert.equal(selectTopAnticipation([warning, info, critical])?.id, 'critical');
  assert.equal(selectTopAnticipation([info, warning])?.id, 'warning');
  assert.equal(selectTopAnticipation([]), null);
});

test('calcula el avance de la meta con la cuenta asociada', () => {
  const items = selectHomeReviewItems(
    makeInput({
      goals: {
        goals: [
          makeGoal({ id: 'first', accountId: 'acc-1' }),
          makeGoal({ id: 'second', accountId: 'missing' }),
        ],
        isLoading: false,
      },
      accounts: [{ id: 'acc-1', balance: 750 }],
    })
  );

  assert.equal(items.length, 1);
  assert.equal(items[0].kind, 'goal');
  assert.equal(items[0].goal.id, 'first');
  assert.equal(items[0].progress.ratio, 0.75);
  assert.equal(items[0].count, 2);
});

test('resuelve la ruta de cada fila de revisión', () => {
  assert.deepEqual(getHomeReviewRoute({ kind: 'pending', count: 1 }), {
    pathname: '/pending',
  });
  assert.deepEqual(
    getHomeReviewRoute({ kind: 'reminder', reminder: makeReminder(), count: 1 }),
    { pathname: '/reminders' }
  );
  assert.deepEqual(
    getHomeReviewRoute({
      kind: 'goal',
      goal: makeGoal(),
      progress: { ratio: 0, remaining: 1000, daysLeft: 1, status: 'onTrack' },
      count: 1,
    }),
    { pathname: '/settings/goals' }
  );

  const anticipation = (event) =>
    getHomeReviewRoute({ kind: 'anticipation', event, count: 1 });

  assert.deepEqual(anticipation(makeEvent({ kind: 'BUDGET_WARNING' })), {
    pathname: '/settings/budgets',
  });
  assert.deepEqual(anticipation(makeEvent({ kind: 'BUDGET_EXCEEDED' })), {
    pathname: '/settings/budgets',
  });
  assert.deepEqual(
    anticipation(makeEvent({ kind: 'DEPOSIT_MATURING', accountId: 'acc-1' })),
    { pathname: '/account/[id]', params: { id: 'acc-1' } }
  );
  assert.deepEqual(anticipation(makeEvent({ kind: 'LOW_BALANCE' })), {
    pathname: '/accounts',
  });
  assert.deepEqual(anticipation(makeEvent({ kind: 'SPENDING_SPIKE' })), {
    pathname: '/stats',
  });
});
