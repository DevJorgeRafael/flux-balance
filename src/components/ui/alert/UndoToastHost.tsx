import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeOut,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { undoToastStore } from './appUndoToast';
import { Card } from '../Card';
import { fontSize, radius, spacing, useColors, useInsets, useReduceMotion, useThemeMode, withAlpha } from '../theme';

const DISMISS_DISTANCE = 48;
const DISMISS_VELOCITY = 600;
const UPWARD_FRICTION = 0.35;
/** Alto sobre la barra flotante para no taparla. */
const TAB_BAR_CLEARANCE = 92;

/**
 * Mini-notificación global con acción Deshacer (patrón Sonner/Gmail): entra
 * con resorte corto, se puede arrastrar hacia abajo para confirmar ya y el
 * temporizador se pausa con la app en segundo plano.
 */
export function UndoToastHost() {
  const colors = useColors();
  const { isDark } = useThemeMode();
  const insets = useInsets();
  const reduceMotion = useReduceMotion();
  const toast = useSyncExternalStore(
    undoToastStore.subscribe,
    undoToastStore.getSnapshot,
    () => null
  );

  const dragY = useSharedValue(0);
  const enterProgress = useSharedValue(0);
  const barProgress = useSharedValue(1);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        setIsPaused(false);
        undoToastStore.resume();
      } else {
        setIsPaused(true);
        undoToastStore.pause();
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!toast) return;

    dragY.set(0);
    enterProgress.set(0);
    enterProgress.set(
      withSpring(1, { duration: 300, dampingRatio: 0.8, reduceMotion: ReduceMotion.System })
    );
  }, [toast, toast?.id, dragY, enterProgress]);

  useEffect(() => {
    if (!toast) return;

    if (isPaused) {
      cancelAnimation(barProgress);
      return;
    }

    const durationMs = Math.max(0, undoToastStore.getRemainingMs());
    barProgress.set(durationMs / toast.durationMs);
    barProgress.set(
      withTiming(0, {
        duration: durationMs,
        easing: Easing.linear,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [toast, toast?.id, toast?.durationMs, isPaused, barProgress]);

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      dragY.set(
        event.translationY >= 0
          ? event.translationY
          : event.translationY * UPWARD_FRICTION
      );
    })
    .onEnd((event) => {
      if (event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY) {
        scheduleOnRN(undoToastStore.dismiss);
      } else {
        dragY.set(
          withSpring(0, { duration: 300, dampingRatio: 0.8, reduceMotion: ReduceMotion.System })
        );
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    opacity: enterProgress.get(),
    transform: [
      { translateY: (1 - enterProgress.get()) * 16 + dragY.get() },
      { scale: reduceMotion ? 1 : 0.97 + enterProgress.get() * 0.03 },
    ],
  }));

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: barProgress.get() }],
  }));

  if (!toast) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { bottom: insets.bottom + TAB_BAR_CLEARANCE }]}
    >
      <GestureDetector gesture={panGesture}>
        <Animated.View exiting={FadeOut.duration(reduceMotion ? 120 : 180)} style={cardStyle}>
          {/* Fondo de tarjeta del tema en ambos modos con borde azul: el
              mismo criterio que ya funciona en claro; en oscuro el alfa
              sube para que el azul se lea sobre el marino. */}
          <Card
            variant="raised"
            shadowSize="md"
            backgroundColor={colors.surface}
            borderWidth={1}
            borderColor={withAlpha(colors.primary, isDark ? 0.5 : 0.35)}
            style={styles.card}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.message, { color: colors.text }]}
              numberOfLines={2}
            >
              {toast.message}
            </Text>
            <Pressable
              onPress={() => undoToastStore.undo()}
              accessibilityRole="button"
              accessibilityLabel={toast.actionLabel}
              hitSlop={12}
              style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
            >
              <Text style={[styles.actionLabel, { color: colors.primaryText }]}>
                {toast.actionLabel}
              </Text>
            </Pressable>
            <View style={[styles.barTrack, { backgroundColor: withAlpha(colors.primary, 0.2) }]}>
              <Animated.View
                style={[styles.barFill, barStyle, { backgroundColor: colors.primary }]}
              />
            </View>
          </Card>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 60,
  },
  card: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
  },
  message: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  action: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  actionPressed: {
    opacity: 0.65,
  },
  actionLabel: {
    fontSize: fontSize.md,
    fontWeight: '800',
  },
  barTrack: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.sm,
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    flex: 1,
    transformOrigin: 'left center',
  },
});
