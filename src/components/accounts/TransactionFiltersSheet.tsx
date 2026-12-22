import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/atoms/Button';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { DatePicker, type DateRange } from '@/components/ui/organisms/DatePicker';
import { SheetHeader } from '@/components/ui/organisms/SheetHeader';
import { radius, spacing, useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useDashboard } from '@/context/DashboardContext';

export interface TransactionFilters {
  range: DateRange | null;
  categoryId: string | null;
}

export interface TransactionFilterCategoryOption {
  id: string;
  name: string;
  count: number;
}

interface TransactionFiltersSheetProps {
  visible: boolean;
  range: DateRange | null;
  categoryId: string | null;
  categories: readonly TransactionFilterCategoryOption[];
  onClose: () => void;
  onApply: (filters: TransactionFilters) => void;
}

function CategoryOptionRow({
  label,
  count,
  selected,
  onPress,
}: {
  label: string;
  count?: number;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useColors();

  return (
    <Pressable
      style={({ pressed }) => [styles.categoryRow, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={count !== undefined ? `${label} (${count})` : label}
    >
      <View
        style={[
          styles.radioOuter,
          { borderColor: selected ? colors.primaryText : colors.border },
        ]}
      >
        {selected ? (
          <View style={[styles.radioInner, { backgroundColor: colors.primaryText }]} />
        ) : null}
      </View>
      <Text
        style={[
          styles.categoryLabel,
          { color: selected ? colors.text : colors.textLight },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {count !== undefined ? (
        <Text style={[styles.categoryCount, { color: colors.textLight }]}>{count}</Text>
      ) : null}
    </Pressable>
  );
}

export function TransactionFiltersSheet({
  visible,
  range,
  categoryId,
  categories,
  onClose,
  onApply,
}: TransactionFiltersSheetProps) {
  const colors = useColors();
  const { t, language } = useTranslation();
  const { blurTarget } = useDashboard();
  const [draftRange, setDraftRange] = useState<DateRange | null>(range);
  const [draftCategoryId, setDraftCategoryId] = useState<string | null>(categoryId);
  const today = useMemo(() => new Date(), []);

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      blurTarget={blurTarget}
      maxHeight="90%"
      bottomPaddingExtra={16}
    >
      <SheetHeader title={t('filters')} onClose={onClose} />

      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('dateRangeTitle')}
        </Text>
        <Text style={[styles.hint, { color: colors.textLight }]}>{t('dateRangeHint')}</Text>
        <DatePicker
          mode="range"
          range={draftRange ?? undefined}
          onRangeChange={setDraftRange}
          maxDate={today}
          firstDayOfWeek={language === 'es' ? 1 : 0}
        />

        <Text style={[styles.sectionTitle, styles.categorySectionTitle, { color: colors.text }]}>
          {t('category')}
        </Text>
        <CategoryOptionRow
          label={t('allCategories')}
          selected={draftCategoryId === null}
          onPress={() => setDraftCategoryId(null)}
        />
        {categories.map((category) => (
          <CategoryOptionRow
            key={category.id}
            label={category.name}
            count={category.count}
            selected={draftCategoryId === category.id}
            onPress={() => setDraftCategoryId(category.id)}
          />
        ))}
      </ScrollView>

      <View style={styles.actions}>
        <Button
          title={t('clearDateFilter')}
          variant="ghost"
          onPress={() => onApply({ range: null, categoryId: null })}
          style={styles.clearButton}
        />
        <Button
          title={t('applyDateFilter')}
          onPress={() => onApply({ range: draftRange, categoryId: draftCategoryId })}
          style={styles.applyButton}
        />
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: spacing.sm,
  },
  hint: {
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  categorySectionTitle: {
    marginTop: spacing.xl,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingVertical: spacing.xs,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
  categoryLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  categoryCount: {
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  clearButton: {
    flex: 1,
  },
  applyButton: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
