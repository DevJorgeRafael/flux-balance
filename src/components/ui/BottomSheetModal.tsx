import React, { useEffect, useState } from 'react';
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
  withTiming,
} from 'react-native-reanimated';
import { useColors, useInsets } from '@/components/ui/theme';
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

  const [isRendered, setIsRendered] = useState(false);
  const isAnimatingIn = visible && isRendered;
  const sheetProgress = useSharedValue(0);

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
      transform: [{ translateY: (1 - value) * 500 }],
    };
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
            {children}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
});

