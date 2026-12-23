import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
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
import { useElasticIndicator, type SegmentFrame } from './hooks/useElasticIndicator';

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
  const [frames, setFrames] = useState<(SegmentFrame | null)[]>([]);

  const index = options.findIndex((option) => option.value === value);

  // Measured boxes, relative to the first segment (layout direction, so RTL
  // travels the right way): the shared elastic indicator springs between them.
  const normalizedFrames = useMemo<SegmentFrame[] | null>(() => {
    if (options.length === 0 || frames.length < options.length) return null;
    const boxes = frames.slice(0, options.length);
    if (boxes.some((box) => !box)) return null;
    const base = boxes[0]!.x;
    return boxes.map((box) => ({ x: box!.x - base, width: box!.width }));
  }, [frames, options.length]);

  // Each option paints its own colour; the indicator's colour is interpolated
  // along the travel, so income (green) turning into expense (red) washes
  // through instead of popping.
  const indicatorColors = useMemo(() => options.map((option) => option.color), [options]);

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

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.track,
        { backgroundColor: colors.controlTrack },
        style,
      ]}
    >
      {indicator.visible && (
        <Animated.View pointerEvents="none" style={[styles.indicator, indicator.style]} />
      )}
      {options.map((option, segmentIndex) => {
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
            onLayout={handleSegmentLayout(segmentIndex)}
            style={[
              styles.segment,
              expanded && styles.segmentExpanded,
              // Until the indicator is measured, the selected segment paints itself.
              selected && !indicator.visible && { backgroundColor: option.color },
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
  // The travelling pill: one shared indicator under every segment, anchored
  // at the first segment and sprung between the measured boxes.
  indicator: {
    position: 'absolute',
    top: spacing.xs,
    bottom: spacing.xs,
    start: spacing.xs,
    borderRadius: radius.lg,
    // Debajo de los segmentos: su pointerEvents="none" no basta en Android
    // (la vista animada igual intercepta toques sobre su área en pleno
    // viaje, y un tap rápido a otro segmento se perdía hasta que la
    // píldora se estacionaba). Los segmentos por encima reciben siempre
    // el toque donde el dedo apuntó, también a mitad del recorrido.
    zIndex: -1,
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
    zIndex: 1,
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
