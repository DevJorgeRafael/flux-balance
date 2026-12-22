import {
  DEFAULT_FEEDBACK_PREFERENCE,
  type FeedbackPreference,
} from '@/core/preferences/preferences';
import { hapticDestructive, hapticSuccess } from './haptics';
import { playDestructiveSound, playSuccessSound } from './sounds';

let currentMode: FeedbackPreference = DEFAULT_FEEDBACK_PREFERENCE;

export function setFeedbackMode(mode: FeedbackPreference): void {
  currentMode = mode;
}

export function getFeedbackMode(): FeedbackPreference {
  return currentMode;
}

/** Éxito al guardar/editar/restaurar, según el modo elegido en Ajustes. */
export function feedbackSuccess(): void {
  if (currentMode === 'sound' || currentMode === 'both') {
    playSuccessSound();
  }
  if (currentMode === 'haptics' || currentMode === 'both') {
    hapticSuccess();
  }
}

/** Acción destructiva al eliminar, según el modo elegido en Ajustes. */
export function feedbackDestructive(): void {
  if (currentMode === 'sound' || currentMode === 'both') {
    playDestructiveSound();
  }
  if (currentMode === 'haptics' || currentMode === 'both') {
    hapticDestructive();
  }
}
