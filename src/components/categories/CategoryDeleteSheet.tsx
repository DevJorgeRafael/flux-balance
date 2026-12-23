import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Check from 'lucide-react-native/icons/check';
import Trash from 'lucide-react-native/icons/trash';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { Button } from '@/components/ui/atoms/Button';
import { BottomSheetModal, SheetScrollView } from '@/components/ui/BottomSheetModal';
import { Card } from '@/components/ui/Card';
import { SheetHeader } from '@/components/ui/organisms/SheetHeader';
import { fontSize, isHexColor, lineHeight, radius, spacing, useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { Category, CategoryDeletionMode } from '@/core/models/category';
import { useDashboard } from '@/context/DashboardContext';

type CategoryDeletionSelection =
  | { kind: 'uncategorize' }
  | { kind: 'deleteMovements' }
  | { kind: 'reassign'; targetCategoryId: string };

interface CategoryDeleteSheetProps {
  visible: boolean;
  category: Category;
  /** Categorías del mismo tipo, incluida la que se elimina. */
  categories: Category[];
  usageCount: number;
  onClose: () => void;
  onConfirm: (mode: CategoryDeletionMode) => Promise<boolean>;
}

export function CategoryDeleteSheet({
  visible,
  category,
  categories,
  usageCount,
  onClose,
  onConfirm,
}: CategoryDeleteSheetProps) {
  const colors = useColors();
  const { t } = useTranslation();
  const { blurTarget } = useDashboard();

  const [selection, setSelection] = useState<CategoryDeletionSelection>({
    kind: 'uncategorize',
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);

  // Cada apertura empieza con «Sin categoría», el destino histórico.
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setSelection({ kind: 'uncategorize' });
      setIsDeleting(false);
    }
  }

  const targets = categories.filter((item) => item.id !== category.id);
  const isDestructive = selection.kind === 'deleteMovements';
  const message =
    usageCount === 1
      ? t('deleteCategoryChooseOne')
      : t('deleteCategoryChooseOther', { count: usageCount });
  const confirmTitle = isDestructive
    ? usageCount === 1
      ? t('deleteCategoryDeleteMovementsOne')
      : t('deleteCategoryDeleteMovementsOther', { count: usageCount })
    : t('deleteCategory');

  const handleConfirm = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onConfirm(selection);
    } finally {
      setIsDeleting(false);
    }
  };

  const renderRadio = (selected: boolean) => (
    <View
      style={[
        styles.radio,
        {
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primary : 'transparent',
        },
      ]}
    >
      {selected ? <Check size={13} color={colors.onPrimary} strokeWidth={3.2} /> : null}
    </View>
  );

  const renderTargetRow = (item: Category, selected: boolean, last: boolean) => (
    <Pressable
      key={item.id}
      onPress={() => setSelection({ kind: 'reassign', targetCategoryId: item.id })}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={item.name}
      style={({ pressed }) => [
        styles.row,
        pressed && styles.rowPressed,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
      ]}
    >
      <View
        style={[
          styles.colorDot,
          { backgroundColor: isHexColor(item.color) ? item.color : colors.chartOther },
        ]}
      />
      <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
        {item.name}
      </Text>
      {renderRadio(selected)}
    </Pressable>
  );

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      blurTarget={blurTarget}
      maxHeight="90%"
      bottomPaddingExtra={16}
    >
      <SheetHeader title={t('deleteCategoryTitle')} onClose={onClose} />

      <SheetScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.warning}>
          <View style={[styles.iconCircle, { backgroundColor: colors.errorSoft }]}>
            <TriangleAlert size={20} color={colors.errorText} strokeWidth={2.2} />
          </View>
          <Text style={[styles.message, { color: colors.textLight }]}>{message}</Text>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textLight }]}>
          {t('deleteCategoryMoveToTitle')}
        </Text>
        <Card style={styles.optionsCard}>
          {targets.map((item, index) =>
            renderTargetRow(
              item,
              selection.kind === 'reassign' && selection.targetCategoryId === item.id,
              index === targets.length - 1
            )
          )}
          <Pressable
            onPress={() => setSelection({ kind: 'uncategorize' })}
            accessibilityRole="radio"
            accessibilityState={{ checked: selection.kind === 'uncategorize' }}
            accessibilityLabel={t('uncategorized')}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          >
            <View style={[styles.colorDot, { backgroundColor: colors.chartOther }]} />
            <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
              {t('uncategorized')}
            </Text>
            {renderRadio(selection.kind === 'uncategorize')}
          </Pressable>
        </Card>

        <Pressable
          onPress={() => setSelection({ kind: 'deleteMovements' })}
          accessibilityRole="radio"
          accessibilityState={{ checked: isDestructive }}
          accessibilityLabel={confirmTitle}
          style={({ pressed }) => [
            styles.destructiveRow,
            {
              backgroundColor: isDestructive ? colors.errorSoft : colors.inputBackground,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Trash size={17} color={colors.errorText} strokeWidth={2.4} />
          <Text style={[styles.destructiveLabel, { color: colors.errorText }]} numberOfLines={1}>
            {confirmTitle}
          </Text>
          {renderRadio(isDestructive)}
        </Pressable>
      </SheetScrollView>

      <View style={styles.actions}>
        <Button
          title={confirmTitle}
          variant={isDestructive ? 'destructive' : 'primary'}
          onPress={() => void handleConfirm()}
          disabled={isDeleting}
          loading={isDeleting}
          style={styles.actionButton}
        />
        <Button
          title={t('cancel')}
          variant="surfaceOutline"
          onPress={onClose}
          disabled={isDeleting}
          style={styles.actionButton}
        />
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xl,
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: '500',
    lineHeight: lineHeight.lg,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  optionsCard: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowPressed: {
    opacity: 0.7,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destructiveRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  destructiveLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  actions: {
    gap: spacing.md,
  },
  actionButton: {
    width: '100%',
  },
});
