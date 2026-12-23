import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheetModal, SheetScrollView } from '@/components/ui/BottomSheetModal';
import { SheetHeader } from '@/components/ui/organisms/SheetHeader';
import { fontSize, radius, spacing, useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useDashboard } from '@/context/DashboardContext';
import type { CategoryFilterOption } from '@/core/services/transaction-date-filter';

interface CategoryFilterSheetProps {
  visible: boolean;
  selectedCategoryId: string | null;
  categories: readonly CategoryFilterOption[];
  onClose: () => void;
  onSelect: (categoryId: string | null) => void;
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

export function CategoryFilterSheet({
  visible,
  selectedCategoryId,
  categories,
  onClose,
  onSelect,
}: CategoryFilterSheetProps) {
  const colors = useColors();
  const { t } = useTranslation();
  const { blurTarget } = useDashboard();

  const expenseCategories = categories.filter((category) => category.type === 'EXPENSE');
  const incomeCategories = categories.filter((category) => category.type === 'INCOME');

  const sections = [
    { title: t('expense'), options: expenseCategories },
    { title: t('income'), options: incomeCategories },
  ].filter((section) => section.options.length > 0);

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      blurTarget={blurTarget}
      maxHeight="90%"
      bottomPaddingExtra={16}
    >
      <SheetHeader title={t('category')} onClose={onClose} />

      <SheetScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <CategoryOptionRow
          label={t('allCategories')}
          selected={selectedCategoryId === null}
          onPress={() => onSelect(null)}
        />
        {sections.map((section) => (
          <View key={section.title}>
            <Text
              style={[styles.sectionTitle, { color: colors.textLight }]}
              numberOfLines={1}
            >
              {section.title}
            </Text>
            {section.options.map((category) => (
              <CategoryOptionRow
                key={category.id}
                label={category.name}
                count={category.count}
                selected={selectedCategoryId === category.id}
                onPress={() => onSelect(category.id)}
              />
            ))}
          </View>
        ))}
      </SheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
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
  pressed: {
    opacity: 0.7,
  },
});
