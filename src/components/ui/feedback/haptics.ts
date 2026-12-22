import * as Haptics from 'expo-haptics';

/**
 * Un háptico por evento semántico, en el mismo frame que el cambio visual y
 * nunca como único feedback: el sistema siempre confirma también en pantalla.
 */
export function hapticSuccess(): void {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => undefined
  );
}

export function hapticDestructive(): void {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
}
