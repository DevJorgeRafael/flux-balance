import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated from 'react-native-reanimated';
import { fontSize, fontWeight, radius, spacing, useColors, useReduceMotion } from '@/components/ui/theme';
import { useElasticIndicator, type SegmentFrame } from '@/components/ui/hooks/useElasticIndicator';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useCurrency } from '@/core/currency/useCurrency';
import type { StatsTransactionType } from '@/core/services/stats-breakdown';

interface StatsTypeSelectorProps {
  selectedType: StatsTransactionType;
  incomeTotal: number;
  expenseTotal: number;
  onChange: (type: StatsTransactionType) => void;
}

interface TypeOption {
  type: StatsTransactionType;
  label: string;
  total: number;
  color: string;
  softColor: string;
}

export function StatsTypeSelector({
  selectedType,
  incomeTotal,
  expenseTotal,
  onChange,
}: StatsTypeSelectorProps) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const { format } = useCurrency();
  const [frames, setFrames] = useState<(SegmentFrame | null)[]>([]);

  const options: TypeOption[] = [
    {
      type: 'INCOME',
      label: t('income'),
      total: incomeTotal,
      color: colors.successText,
      softColor: colors.successSoft,
    },
    {
      type: 'EXPENSE',
      label: t('expense'),
      total: expenseTotal,
      color: colors.expenseText,
      softColor: colors.expenseSoft,
    },
  ];

  const index = options.findIndex((option) => option.type === selectedType);

  // Measured boxes, relative to the first option (layout direction, so RTL
  // travels the right way): the shared elastic indicator springs between them.
  let normalizedFrames: SegmentFrame[] | null = null;
  if (options.length > 0 && frames.length >= options.length) {
    const boxes = frames.slice(0, options.length);
    if (!boxes.some((box) => !box)) {
      const base = boxes[0]!.x;
      normalizedFrames = boxes.map((box) => ({ x: box!.x - base, width: box!.width }));
    }
  }

  // Income is green, expense is red: the indicator's colour is interpolated
  // along the travel, so switching washes from one tint to the other.
  const indicatorColors = options.map((option) => option.softColor);

  const indicator = useElasticIndicator(index, normalizedFrames, indicatorColors, reduceMotion);

  const handleOptionLayout = (optionIndex: number) => (event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setFrames((current) => {
      if (current[optionIndex]?.x === x && current[optionIndex]?.width === width) return current;
      const next = [...current];
      next[optionIndex] = { x, width };
      return next;
    });
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.controlTrack },
      ]}
    >
      {indicator.visible && (
        <Animated.View pointerEvents="none" style={[styles.indicator, indicator.style]} />
      )}
      {options.map((option, optionIndex) => {
        const isSelected = selectedType === option.type;
        const formattedTotal = format(option.total);

        return (
          <Pressable
            key={option.type}
            onLayout={handleOptionLayout(optionIndex)}
            onPress={() => onChange(option.type)}
            accessibilityRole="button"
            accessibilityLabel={`${option.label} ${formattedTotal}`}
            accessibilityState={{ selected: isSelected }}
            style={({ pressed }) => [
              styles.option,
              // Until the indicator is measured, the selected option paints itself.
              isSelected && !indicator.visible && { backgroundColor: option.softColor },
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.optionLabel,
                { color: isSelected ? option.color : colors.textLight },
              ]}
            >
              {option.label}
            </Text>
            <Text
              style={[
                styles.optionAmount,
                { color: isSelected ? option.color : colors.textLight },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              {formattedTotal}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.xl,
    marginBottom: spacing.xl,
  },
  // The travelling pill: one shared indicator under both options, anchored at
  // the first and sprung between the measured boxes.
  indicator: {
    position: 'absolute',
    top: spacing.xs,
    bottom: spacing.xs,
    start: spacing.xs,
    borderRadius: radius.lg,
  },
  option: {
    flex: 1,
    minHeight: spacing.xxxl + spacing.xxl + spacing.xxs,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
  },
  optionLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
  optionAmount: {
    maxWidth: '100%',
    fontSize: fontSize.md,
    fontWeight: fontWeight.extraBold,
    letterSpacing: -0.2,
  },
  pressed: {
    opacity: 0.7,
  },
});
