import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useColors, useInsets, useReduceMotion } from '@/components/ui/theme';
import { BackdropBlur } from '@/components/ui/BackdropBlur';
import { markPerfEnd } from '@/components/navigation/performanceMetrics';

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  blurTarget?: React.RefObject<React.ComponentRef<typeof View> | null>;
  children: React.ReactNode;
  maxHeight?: DimensionValue;
  bottomPaddingExtra?: number;
  sheetStyle?: StyleProp<ViewStyle>;
}

const OPEN_DURATION = 300;
const CLOSE_DURATION = 220;
const OPEN_EASING = Easing.bezier(0.22, 1, 0.36, 1);
const CLOSE_EASING = Easing.bezier(0.4, 0, 1, 1);
/** Drag-to-dismiss: a flick (velocity) or a pull (distance) both close it. */
const DISMISS_DISTANCE = 110;
const DISMISS_VELOCITY = 600;
const OFFSCREEN_TRAVEL = 640;
/** Upward drags meet friction instead of a hard wall. */
const UPWARD_FRICTION = 0.35;

export function BottomSheetModal({
  visible,
  onClose,
  blurTarget,
  children,
  maxHeight,
  bottomPaddingExtra = 24,
  sheetStyle,
}: BottomSheetModalProps) {
  const colors = useColors();
  const insets = useInsets();
  const reduceMotion = useReduceMotion();

  const [isRendered, setIsRendered] = useState(false);
  const isAnimatingIn = visible && isRendered;
  const sheetProgress = useSharedValue(0);
  // Extra travel from dragging the sheet down by its handle.
  const dragY = useSharedValue(0);

  const closeFromGesture = useCallback(() => onClose(), [onClose]);

  // A fresh open never inherits the last drag.
  useEffect(() => {
    if (visible) dragY.set(0);
  }, [visible, dragY]);

  useEffect(() => {
    if (!isRendered) return;
    if (isAnimatingIn) markPerfEnd('transactionModalOpen');
    sheetProgress.set(
      withTiming(isAnimatingIn ? 1 : 0, {
        duration: isAnimatingIn ? OPEN_DURATION : CLOSE_DURATION,
        easing: isAnimatingIn ? OPEN_EASING : CLOSE_EASING,
      })
    );
  }, [isAnimatingIn, isRendered, sheetProgress]);

  const sheetAnimatedStyle = useAnimatedStyle(() => {
    const value = sheetProgress.get();
    return {
      opacity: value,
      transform: [{ translateY: (1 - value) * 500 + dragY.get() }],
    };
  });

  // The handle is the drag seam: pulling it down follows the finger 1:1, a
  // flick (velocity) closes even from a short pull, and releasing short
  // springs back with the velocity it had. Reduced motion skips the gesture.
  const dragGesture = Gesture.Pan()
    // Range form: activates on any downward move, and after 4px upward (the
    // upward travel then meets friction instead of a hard stop).
    .activeOffsetY([-4, 0])
    .onUpdate((event) => {
      const y = event.translationY;
      dragY.set(y >= 0 ? y : y * UPWARD_FRICTION);
    })
    .onEnd((event) => {
      const shouldDismiss = event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY;
      if (shouldDismiss) {
        dragY.set(
          withSpring(OFFSCREEN_TRAVEL, { duration: 300, dampingRatio: 1, velocity: event.velocityY }, (finished) => {
            if (finished) scheduleOnRN(closeFromGesture);
          })
        );
      } else {
        dragY.set(withSpring(0, { duration: 300, dampingRatio: 0.8, velocity: event.velocityY }));
      }
    });

  useEffect(() => {
    const timeout = setTimeout(
      () => setIsRendered(visible),
      visible ? 0 : CLOSE_DURATION
    );
    return () => clearTimeout(timeout);
  }, [visible]);

  const handleClose = () => onClose();

  if (!isRendered) return null;

  return (
    <Modal
      visible={isRendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      {/*
        A Modal lives in its own native hierarchy: the app-level
        GestureHandlerRootView does not reach inside, so the sheet brings
        its own root for the drag gesture.
      */}
      <GestureHandlerRootView style={styles.gestureRoot}>
        <KeyboardAvoidingView
          style={styles.keyboardAvoider}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
        <BackdropBlur visible={isAnimatingIn} onPress={handleClose} blurTarget={blurTarget} />

        <View style={styles.backdrop} pointerEvents="box-none">
          <Animated.View
            layout={LinearTransition.duration(OPEN_DURATION).easing(OPEN_EASING)}
            style={[
              styles.sheet,
              {
                backgroundColor: colors.modal,
                paddingBottom: insets.bottom + bottomPaddingExtra,
                maxHeight,
              },
              sheetStyle,
              sheetAnimatedStyle,
            ]}
          >
            {reduceMotion ? (
              <View style={styles.handleRow}>
                <View style={[styles.handle, { backgroundColor: colors.textLight }]} />
              </View>
            ) : (
              <GestureDetector gesture={dragGesture}>
                <View style={styles.handleRow}>
                  <View style={[styles.handle, { backgroundColor: colors.textLight }]} />
                </View>
              </GestureDetector>
            )}
            {children}
          </Animated.View>
        </View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
  },
  keyboardAvoider: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    position: 'relative',
    zIndex: 1,
    elevation: 1,
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
    zIndex: 1,
    elevation: 1,
  },
  handleRow: {
    height: 28,
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: -16,
    marginBottom: 2,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 9999,
    opacity: 0.45,
  },
});

