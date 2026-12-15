import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';
import {
  fontSize,
  fontWeight,
  lineHeight,
  radius,
  spacing,
  useColors,
  useReduceMotion,
} from '@/components/ui/theme';

export interface SegmentedTypeOption<T extends string> {
  value: T;
  label: string;
  color: string;
  textColor: string;
  shortLabel?: string;
  expandedLabel?: string;
}

interface SegmentedTypeControlProps<T extends string> {
  value: T;
  options: readonly SegmentedTypeOption<T>[];
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
  expandOnSelect?: boolean;
}

export function SegmentedTypeControl<T extends string>({
  value,
  options,
  onChange,
  style,
  expandOnSelect = false,
}: SegmentedTypeControlProps<T>) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.track,
        { backgroundColor: colors.controlTrack },
        style,
      ]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const shortLabel = option.shortLabel ?? option.label;
        const expandedLabel = option.expandedLabel ?? shortLabel;
        const canExpand = expandOnSelect && expandedLabel !== shortLabel;
        const expanded = canExpand && selected;
        const visibleLabel = expanded ? expandedLabel : shortLabel;

        return (
          <Animated.View
            key={option.value}
            layout={reduceMotion ? undefined : LinearTransition.duration(220)}
            style={[
              styles.segment,
              expanded && styles.segmentExpanded,
              selected && { backgroundColor: option.color },
            ]}
          >
            <Pressable
              onPress={() => onChange(option.value)}
              accessibilityRole="tab"
              accessibilityLabel={expandedLabel}
              accessibilityState={{ selected }}
              hitSlop={{ top: 2, bottom: 2 }}
              style={({ pressed }) => [styles.segmentPressable, pressed && styles.pressed]}
            >
              <View style={styles.labelSlot}>
                <Animated.Text
                  key={visibleLabel}
                  entering={reduceMotion ? undefined : FadeIn.duration(160)}
                  exiting={reduceMotion ? undefined : FadeOut.duration(120)}
                  numberOfLines={1}
                  style={[
                    styles.label,
                    styles.labelOverlay,
                    { color: selected ? option.textColor : colors.textLight },
                  ]}
                >
                  {visibleLabel}
                </Animated.Text>
              </View>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  segmentExpanded: {
    flexGrow: 1.55,
  },
  segmentPressable: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelSlot: {
    position: 'relative',
    width: '100%',
    minHeight: lineHeight.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    textAlign: 'center',
  },
  labelOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  pressed: {
    opacity: 0.85,
  },
});
