import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import CalendarRange from 'lucide-react-native/icons/calendar-range';
import ListFilter from 'lucide-react-native/icons/list-filter';
import X from 'lucide-react-native/icons/x';
import { SegmentedControl } from '@/components/ui/molecules/SegmentedControl';
import { radius, spacing, useColors, useReduceMotion } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

export type AccountFilterType = 'ALL' | 'INCOME' | 'EXPENSE';

interface AccountFilterPillsProps {
  filterType: AccountFilterType;
  onSelectType: (type: AccountFilterType) => void;
  allCount: number;
  incomeCount: number;
  expenseCount: number;
  dateLabel: string | null;
  hasDateFilter: boolean;
  onOpenDateFilter: () => void;
  selectedCategoryName?: string;
  hasCategoryFilter: boolean;
  onOpenCategoryFilter: () => void;
  hasSheetFilters: boolean;
  onClearSheetFilters: () => void;
}

// Sin arrastre: los tipos van en el mismo `SegmentedControl` de Stats
// (a ancho completo, con conteo, sin truncar) y Fecha/Categoría (cada una
// con su propio sheet) en mitades iguales abajo. Al aparecer la ✕, ambas
// se animan con la misma velocidad de layout de las tabs (220 ms).
export function AccountFilterPills({
  filterType,
  onSelectType,
  allCount,
  incomeCount,
  expenseCount,
  dateLabel,
  hasDateFilter,
  onOpenDateFilter,
  selectedCategoryName,
  hasCategoryFilter,
  onOpenCategoryFilter,
  hasSheetFilters,
  onClearSheetFilters,
}: AccountFilterPillsProps) {
  const colors = useColors();
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();

  return (
    <View style={styles.container}>
      <SegmentedControl
        value={filterType}
        onChange={onSelectType}
        options={[
          { value: 'ALL', label: `${t('allMovements')} (${allCount})` },
          { value: 'INCOME', label: `${t('income')} (${incomeCount})` },
          { value: 'EXPENSE', label: `${t('expense')} (${expenseCount})` },
        ]}
      />

      <View style={styles.row}>
        <Animated.View
          layout={reduceMotion ? undefined : LinearTransition.duration(220)}
          style={styles.filterPillFlex}
        >
        <Pressable
          style={({ pressed }) => [
            styles.filterPillBtn,
            styles.filterPillWithIcon,
            {
              backgroundColor: hasDateFilter ? colors.primarySoft : colors.surface,
              borderColor: hasDateFilter ? colors.primaryText : colors.border,
            },
            pressed && styles.pressed,
          ]}
          onPress={onOpenDateFilter}
          accessibilityRole="button"
          accessibilityLabel={t('filterByDate')}
          hitSlop={2}
        >
          <CalendarRange
            size={16}
            color={hasDateFilter ? colors.primaryText : colors.textLight}
            strokeWidth={2.2}
          />
          <Text
            style={[
              styles.filterPillText,
              { color: hasDateFilter ? colors.primaryText : colors.textLight },
            ]}
            numberOfLines={1}
          >
            {dateLabel ?? t('date')}
          </Text>
        </Pressable>
        </Animated.View>

        <Animated.View
          layout={reduceMotion ? undefined : LinearTransition.duration(220)}
          style={styles.filterPillFlex}
        >
        <Pressable
          style={({ pressed }) => [
            styles.filterPillBtn,
            styles.filterPillWithIcon,
            {
              backgroundColor: hasCategoryFilter ? colors.primarySoft : colors.surface,
              borderColor: hasCategoryFilter ? colors.primaryText : colors.border,
            },
            pressed && styles.pressed,
          ]}
          onPress={onOpenCategoryFilter}
          accessibilityRole="button"
          accessibilityLabel={
            selectedCategoryName ? `${t('category')}: ${selectedCategoryName}` : t('category')
          }
          hitSlop={2}
        >
          <ListFilter
            size={16}
            color={hasCategoryFilter ? colors.primaryText : colors.textLight}
            strokeWidth={2.2}
          />
          <Text
            style={[
              styles.filterPillText,
              { color: hasCategoryFilter ? colors.primaryText : colors.textLight },
            ]}
            numberOfLines={1}
          >
            {selectedCategoryName ?? t('category')}
          </Text>
        </Pressable>
        </Animated.View>

        {hasSheetFilters ? (
          <Animated.View
            entering={reduceMotion ? undefined : FadeIn.duration(160)}
            exiting={reduceMotion ? undefined : FadeOut.duration(120)}
          >
          <Pressable
            style={({ pressed }) => [
              styles.dateClearButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.pressed,
            ]}
            onPress={onClearSheetFilters}
            accessibilityRole="button"
            accessibilityLabel={t('clearDateFilter')}
            hitSlop={2}
          >
            <X size={15} color={colors.textLight} strokeWidth={2.2} />
          </Pressable>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  filterPillBtn: {
    minHeight: 44,
    flexShrink: 0,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
  filterPillFlex: {
    flex: 1,
  },
  filterPillWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  filterPillText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  dateClearButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.85,
  },
});
