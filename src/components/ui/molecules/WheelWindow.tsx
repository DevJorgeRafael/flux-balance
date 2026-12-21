import React, { useMemo } from 'react';
import { Animated } from 'react-native';
import { createStyles } from '../theme/createStyles';

/**
 * Deformation of the centre window while the wheel is between two rows: it
 * stretches across and squashes down, like the tab bar's pill while it
 * travels, and it is back at rest exactly when a row is centred.
 */
const WINDOW_STRETCH = 0.05;
const WINDOW_SQUASH = 0.08;

const useStyles = createStyles((theme) => ({
  // The center window: figure against the ground of options passing by.
  window: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.primarySoft,
  },
}));

export interface WheelWindowProps {
  /** Scroll offset of the wheel, in pixels. */
  scrollY: Animated.Value;
  optionCount: number;
  itemHeight: number;
  top: number;
  height: number;
  borderRadius: number;
  /** With Reduce Motion the window holds still: the deform is decoration. */
  reduceMotion: boolean;
  testID?: string;
}

/**
 * WheelWindow
 * The band that marks the centre row of a wheel. It is not a style on the row
 * (which would travel with it) but a still window on top of the list, and it
 * shares the rows' motion by deforming with the scroll.
 */
export function WheelWindow({
  scrollY,
  optionCount,
  itemHeight,
  top,
  height,
  borderRadius,
  reduceMotion,
  testID,
}: WheelWindowProps) {
  const styles = useStyles();

  // Animated can't compute a modulo, so the triangular wave (rest on each row
  // centre, most deformed halfway between two) is written out point by point.
  const deform = useMemo(() => {
    if (optionCount < 2) return undefined;
    const inputRange: number[] = [];
    const scaleX: number[] = [];
    const scaleY: number[] = [];
    for (let index = 0; index < optionCount; index += 1) {
      inputRange.push(index * itemHeight);
      scaleX.push(1);
      scaleY.push(1);
      if (index < optionCount - 1) {
        inputRange.push((index + 0.5) * itemHeight);
        scaleX.push(1 + WINDOW_STRETCH);
        scaleY.push(1 - WINDOW_SQUASH);
      }
    }
    return {
      scaleX: scrollY.interpolate({ inputRange, outputRange: scaleX, extrapolate: 'clamp' }),
      scaleY: scrollY.interpolate({ inputRange, outputRange: scaleY, extrapolate: 'clamp' }),
    };
  }, [optionCount, itemHeight, scrollY]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.window,
        { top, height, borderRadius },
        !reduceMotion && deform && { transform: [{ scaleX: deform.scaleX }, { scaleY: deform.scaleY }] },
      ]}
      testID={testID}
    />
  );
}
