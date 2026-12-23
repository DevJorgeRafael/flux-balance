import React, { memo, useMemo, useState, type ReactNode } from 'react';
import {
  Text,
  TouchableOpacity,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { createStyles } from '../theme/createStyles';
import { useAllowFontScaling, useTheme } from '../theme/UIProvider';
import { useReduceMotion } from '../theme/useReduceMotion';
import { useElasticIndicator, type SegmentFrame } from '../hooks/useElasticIndicator';

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  /** Visible text. Kept to one line (ellipsized); screen readers get it whole. */
  label: string;
  /** Disables only this segment. */
  disabled?: boolean;
  icon?: ReactNode;
}

export interface SegmentedControlProps<T extends string = string> {
  /** The choices, all visible at once. Two to four read best (Hick); more belong in a Select. */
  options: SegmentedControlOption<T>[];
  /** The selected option's value. */
  value: T;
  /** Called with the new value; not called when pressing the segment already selected. */
  onChange: (value: T) => void;
  /** Disables the whole control. @default false */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Inset between the track and the segments. */
const TRACK_PADDING = 4;
/** Minimum touch target (Fitts) for each segment. */
const MIN_TOUCH = 44;
const DISABLED_OPACITY = 0.5;
const HIT_SLOP = { top: TRACK_PADDING, bottom: TRACK_PADDING };

const useStyles = createStyles((theme) => ({
  track: {
    flexDirection: 'row',
    backgroundColor: theme.colors.inputBackground,
    borderRadius: theme.tokens.radius.xl,
    padding: TRACK_PADDING,
  },
  segment: {
    flex: 1,
    minHeight: MIN_TOUCH - TRACK_PADDING * 2,
    paddingVertical: theme.tokens.spacing.sm,
    paddingHorizontal: theme.tokens.spacing.xs,
    borderRadius: theme.tokens.radius.lg,
    flexDirection: 'row',
    gap: theme.tokens.spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    // The indicator's elevation would otherwise paint over the labels on
    // Android, hiding the selected one in light mode.
    zIndex: 1,
  },
  // Light: a white segment with a shadow over the grey track. Dark: shadows
  // don't show and `surface` is darker than the track (the segment looked
  // sunken), so the selected one takes the soft accent fill instead.
  // One shared indicator slides under the segments; until the track is
  // measured, the selected segment paints this same fill itself.
  indicator: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    start: TRACK_PADDING,
    borderRadius: theme.tokens.radius.lg,
  },
  segmentActive:
    theme.scheme === 'dark'
      ? { backgroundColor: theme.colors.primarySoft }
      : { backgroundColor: theme.colors.surface, ...theme.tokens.shadow.sm },
  segmentDisabled: { opacity: DISABLED_OPACITY },
  label: {
    fontSize: theme.tokens.fontSize.md,
    lineHeight: theme.tokens.lineHeight.md,
    fontWeight: theme.tokens.fontWeight.medium,
    color: theme.colors.textLight,
  },
  labelActive: { color: theme.colors.primaryText, fontWeight: theme.tokens.fontWeight.semibold },
}));

/**
 * SegmentedControl
 * Picks one option among a few, all visible. It knows no global state:
 * it receives `value` and reports through `onChange`.
 *
 * Gestalt, common region: one track holds every segment, so they read as a
 * single question. Similarity: equal widths and one line each, so no option
 * looks more important. Figure-ground: the selected segment is raised (surface
 * + shadow) above the sunken track; in dark, where shadows vanish, it takes
 * the soft accent fill. Fitts: every segment reaches 44pt.
 *
 * Continuity: the selection is one indicator that slides from the old segment
 * to the new one with the app's elastic standard (see `useElasticIndicator`):
 * the same spring as the tab bar's pill, stretching like jelly and settling
 * with a small rebound, so the eye follows the change instead of seeing one
 * fill vanish and another appear. With Reduce Motion it jumps.
 */
function SegmentedControlInner<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  style,
  testID,
}: SegmentedControlProps<T>) {
  const styles = useStyles();
  const theme = useTheme();
  const allowFontScaling = useAllowFontScaling();
  const reduceMotion = useReduceMotion();
  const [frames, setFrames] = useState<(SegmentFrame | null)[]>([]);

  const index = options.findIndex((option) => option.value === value);

  // Measured boxes, relative to the first segment: the indicator anchors there
  // and springs between them, in whichever direction the layout runs (RTL too).
  const normalizedFrames = useMemo<SegmentFrame[] | null>(() => {
    if (options.length === 0 || frames.length < options.length) return null;
    const boxes = frames.slice(0, options.length);
    if (boxes.some((box) => !box)) return null;
    const base = boxes[0]!.x;
    return boxes.map((box) => ({ x: box!.x - base, width: box!.width }));
  }, [frames, options.length]);

  // One colour for every segment: the raised fill (soft accent in dark,
  // surface in light); the shadow stays on the indicator itself. Keyed by
  // length, not by the options array: callers rebuild it every render, and a
  // fresh array per render would re-register the indicator's animated style
  // mid-travel.
  const activeColor = theme.scheme === 'dark' ? theme.colors.primarySoft : theme.colors.surface;
  const optionsLength = options.length;
  const indicatorColors = useMemo(
    () => Array.from({ length: optionsLength }, () => activeColor),
    [optionsLength, activeColor]
  );

  const indicator = useElasticIndicator(index, normalizedFrames, indicatorColors, reduceMotion);

  const handleSegmentLayout = (segmentIndex: number) => (event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setFrames((current) => {
      if (current[segmentIndex]?.x === x && current[segmentIndex]?.width === width) return current;
      const next = [...current];
      next[segmentIndex] = { x, width };
      return next;
    });
  };

  const activeDisabled = disabled || !!options[index]?.disabled;

  return (
    <View style={[styles.track, style]} accessibilityRole="radiogroup" testID={testID}>
      {indicator.visible && (
        <Animated.View
          pointerEvents="none"
          testID={testID && `${testID}-indicator`}
          style={[
            styles.indicator,
            styles.segmentActive,
            activeDisabled && styles.segmentDisabled,
            indicator.style,
          ]}
        />
      )}
      {options.map((option, segmentIndex) => {
        const active = option.value === value;
        const isDisabled = disabled || !!option.disabled;
        return (
          <TouchableOpacity
            key={option.value}
            onLayout={handleSegmentLayout(segmentIndex)}
            style={[
              styles.segment,
              active && !indicator.visible && styles.segmentActive,
              isDisabled && styles.segmentDisabled,
            ]}
            onPress={() => {
              if (!active) onChange(option.value);
            }}
            disabled={isDisabled}
            hitSlop={HIT_SLOP}
            accessibilityRole="radio"
            accessibilityState={{ selected: active, checked: active, disabled: isDisabled }}
            accessibilityLabel={option.label}
            testID={testID && `${testID}-${option.value}`}
          >
            {option.icon}
            <Text
              allowFontScaling={allowFontScaling}
              numberOfLines={1}
              style={[styles.label, active && styles.labelActive]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// memo() loses generics when wrapping: the cast restores them so that
// `value` and `onChange` stay tied to the union of `options`.
export const SegmentedControl = memo(SegmentedControlInner) as typeof SegmentedControlInner;
