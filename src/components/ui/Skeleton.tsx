import React, { useEffect } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { radius, useColors, useReduceMotion } from './theme';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  cornerRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({
  width = '100%',
  height = 16,
  cornerRadius = radius.sm,
  style,
}: SkeletonProps) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      opacity.set(1);
      return;
    }

    opacity.set(
      withRepeat(
        withTiming(0.45, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      )
    );
  }, [opacity, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      style={[
        styles.block,
        {
          backgroundColor: colors.skeleton,
          width,
          height,
          borderRadius: cornerRadius,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  block: { flexShrink: 0 },
});
