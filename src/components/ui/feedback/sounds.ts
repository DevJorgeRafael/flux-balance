import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import destructiveAsset from '@/assets/sounds/destructive.wav';
import successAsset from '@/assets/sounds/success.wav';

let successPlayer: AudioPlayer | null = null;
let destructivePlayer: AudioPlayer | null = null;
let modeConfigured = false;

function ensureAudioMode(): void {
  if (modeConfigured) return;
  modeConfigured = true;
  // Sin sonido con el móvil en silencio (interruptor del sistema).
  void setAudioModeAsync({ playsInSilentMode: false }).catch(() => undefined);
}

function playFromStart(player: AudioPlayer): void {
  void player
    .seekTo(0)
    .then(() => player.play())
    .catch(() => undefined);
}

/** Un sonido por evento semántico, en el mismo frame que el cambio visual. */
export function playSuccessSound(): void {
  try {
    ensureAudioMode();
    successPlayer ??= createAudioPlayer(successAsset);
    playFromStart(successPlayer);
  } catch {
    // El sonido nunca debe romper el guardado.
  }
}

export function playDestructiveSound(): void {
  try {
    ensureAudioMode();
    destructivePlayer ??= createAudioPlayer(destructiveAsset);
    playFromStart(destructivePlayer);
  } catch {
    // El sonido nunca debe romper la eliminación.
  }
}
