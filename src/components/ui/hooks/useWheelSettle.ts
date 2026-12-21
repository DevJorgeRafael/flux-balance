import { useCallback, type ComponentRef } from 'react';
import type { ScrollView } from 'react-native';
import {
  cancelAnimation,
  scrollTo,
  useAnimatedReaction,
  useSharedValue,
  withSpring,
  type AnimatedRef,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

/**
 * Spring that lands the wheel on a row, in the tab pill's family: it takes
 * over from the natural fling decay with the velocity the finger left, so the
 * wheel decelerates continuously and settles with a small rebound instead of
 * stopping dead at a native snap point.
 */
const WHEEL_SPRING = { duration: 350, dampingRatio: 0.72 } as const;

export interface WheelSettleOptions {
  /** The wheel's scroll view, addressed from the UI thread. */
  scrollRef: AnimatedRef<ComponentRef<typeof ScrollView>>;
  /** Skips the spring: the wheel jumps to the row, for Reduce Motion. */
  reduceMotion: boolean;
  /** Where the wheel is right now, as a content offset. */
  currentOffset: () => number;
  /** Current speed, in px/ms, handed over to the spring. */
  currentSpeed: () => number;
  /** Instant move used with Reduce Motion (and to keep the rows in sync). */
  onJump: (targetY: number) => void;
  /** Called on the JS thread once the spring lands on `index`. */
  onLanded: (index: number) => void;
}

/**
 * useWheelSettle
 * Owns the landing of a wheel: a shared value animated with `withSpring` and
 * written into the scroll view with `scrollTo` from the UI thread. The spring
 * and the scroll run on the UI thread; only the report when it lands crosses
 * back to JS. `settleTo` is idempotent: settling on the row the wheel is
 * already on finishes at once.
 */
export function useWheelSettle({
  scrollRef,
  reduceMotion,
  currentOffset,
  currentSpeed,
  onJump,
  onLanded,
}: WheelSettleOptions) {
  const settleOffset = useSharedValue(0);
  const settling = useSharedValue(false);

  /** The finger takes the wheel back: the spring stops owning the offset. */
  const cancelSettle = useCallback(() => {
    scheduleOnUI(() => {
      'worklet';
      settling.set(false);
      cancelAnimation(settleOffset);
    });
  }, [settleOffset, settling]);

  // Every step of the landing spring is written into the scroll view; the rows
  // keep following it through their own scroll interpolation.
  useAnimatedReaction(
    () => settleOffset.get(),
    (offset) => {
      if (!settling.get()) return;
      scrollTo(scrollRef, 0, offset, false);
    }
  );

  const settleTo = useCallback(
    (targetY: number, reportIndex?: number) => {
      const report = reportIndex ?? -1;
      if (reduceMotion) {
        cancelSettle();
        onJump(targetY);
        if (report >= 0) onLanded(report);
        return;
      }
      const startY = currentOffset();
      const entrySpeed = currentSpeed() * 1000;
      scheduleOnUI((start: number, target: number, velocity: number, index: number) => {
        'worklet';
        settleOffset.set(start);
        settling.set(true);
        settleOffset.set(
          withSpring(target, { ...WHEEL_SPRING, velocity }, (finished) => {
            settling.set(false);
            if (finished && index >= 0) scheduleOnRN(onLanded, index);
          })
        );
      }, startY, targetY, entrySpeed, report);
    },
    [reduceMotion, currentOffset, currentSpeed, onJump, onLanded, settleOffset, settling, cancelSettle]
  );

  return { settleTo, cancelSettle };
}
