import { UndoToastStore, type UndoToastRequest } from './undoToastStore';

/** Único almacén global de la mini-notificación con Deshacer. */
export const undoToastStore = new UndoToastStore();

export function showUndoToast(request: UndoToastRequest): number {
  return undoToastStore.show(request);
}

export type { UndoToastRequest, UndoToastState } from './undoToastStore';
