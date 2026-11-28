import React, { useEffect } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useColors, useReduceMotion } from './theme';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  cornerRadius?: number;
  color?: string;
  minOpacity?: number;
  maxOpacity?: number;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({
  width = '100%',
  height = 16,
  cornerRadius,
  color,
  minOpacity = 0.18,
  maxOpacity = 0.32,
  style,
}: SkeletonProps) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue(minOpacity);
  const barColor = color ?? colors.textLight;
  const resolvedRadius = cornerRadius ?? height / 2;

  useEffect(() => {
    if (reduceMotion) {
      opacity.set((minOpacity + maxOpacity) / 2);
      return;
    }

    opacity.set(minOpacity);
    opacity.set(
      withRepeat(
        withTiming(maxOpacity, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      )
    );
  }, [maxOpacity, minOpacity, opacity, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      style={[
        styles.block,
        {
          backgroundColor: barColor,
          width,
          height,
          borderRadius: resolvedRadius,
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
