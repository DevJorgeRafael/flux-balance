import test from 'node:test';
import assert from 'node:assert/strict';

import { UndoToastStore } from './undoToastStore.ts';

function createStore() {
  let now = 1000;
  const timers = new Map();

  const store = new UndoToastStore({
    now: () => now,
    setTimeoutFn: (callback, delayMs) => {
      const handle = { callback, delayMs, cleared: false };
      timers.set(handle, handle);
      return handle;
    },
    clearTimeoutFn: (handle) => {
      const entry = timers.get(handle);
      if (entry) entry.cleared = true;
      timers.delete(handle);
    },
  });

  return {
    store,
    advance(ms) {
      now += ms;
    },
    pendingCount() {
      return timers.size;
    },
    fireTimers() {
      const pending = [...timers.values()];
      timers.clear();
      pending.filter((entry) => !entry.cleared).forEach((entry) => entry.callback());
    },
  };
}

test('al vencer el tiempo la acción se confirma y la notificación desaparece', () => {
  const { store, fireTimers } = createStore();
  let commits = 0;

  store.show({
    message: 'Movimiento eliminado',
    actionLabel: 'Deshacer',
    onCommit: () => {
      commits += 1;
    },
  });
  assert.notEqual(store.getSnapshot(), null);

  fireTimers();

  assert.equal(commits, 1);
  assert.equal(store.getSnapshot(), null);
});

test('deshacer ejecuta la restauración y no confirma', () => {
  const { store, fireTimers } = createStore();
  let undos = 0;
  let commits = 0;

  store.show({
    message: 'Movimiento eliminado',
    actionLabel: 'Deshacer',
    onUndo: () => {
      undos += 1;
    },
    onCommit: () => {
      commits += 1;
    },
  });

  store.undo();
  fireTimers();

  assert.equal(undos, 1);
  assert.equal(commits, 0);
  assert.equal(store.getSnapshot(), null);
});

test('mostrar otra notificación confirma la anterior de inmediato', () => {
  const { store } = createStore();
  let firstCommits = 0;

  store.show({
    message: 'Primero',
    actionLabel: 'Deshacer',
    onCommit: () => {
      firstCommits += 1;
    },
  });
  store.show({ message: 'Segundo', actionLabel: 'Deshacer' });

  assert.equal(firstCommits, 1);
  assert.equal(store.getSnapshot().message, 'Segundo');
});

test('pausar detiene el temporizador y reanudar conserva el tiempo restante', () => {
  const { store, advance, pendingCount, fireTimers } = createStore();
  let commits = 0;

  store.show({
    message: 'Movimiento eliminado',
    actionLabel: 'Deshacer',
    durationMs: 5000,
    onCommit: () => {
      commits += 1;
    },
  });

  advance(2000);
  store.pause();
  assert.equal(pendingCount(), 0);
  assert.equal(store.getRemainingMs(), 3000);

  advance(60000);
  store.resume();
  assert.equal(pendingCount(), 1);
  assert.equal(store.getRemainingMs(), 3000);

  advance(1000);
  assert.equal(store.getRemainingMs(), 2000);

  fireTimers();
  assert.equal(commits, 1);
});

test('dismiss confirma al instante (arrastre para cerrar)', () => {
  const { store } = createStore();
  let commits = 0;

  store.show({
    message: 'Movimiento eliminado',
    actionLabel: 'Deshacer',
    onCommit: () => {
      commits += 1;
    },
  });

  store.dismiss();

  assert.equal(commits, 1);
  assert.equal(store.getSnapshot(), null);
});
