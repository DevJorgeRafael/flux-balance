import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/atoms/Button';
import { BottomSheetModal, SheetScrollView } from '@/components/ui/BottomSheetModal';
import { DatePicker, type DateRange } from '@/components/ui/organisms/DatePicker';
import { SheetHeader } from '@/components/ui/organisms/SheetHeader';
import { spacing, useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useDashboard } from '@/context/DashboardContext';

interface DateRangeFilterSheetProps {
  visible: boolean;
  range: DateRange | null;
  onClose: () => void;
  onApply: (range: DateRange | null) => void;
}

export function DateRangeFilterSheet({
  visible,
  range,
  onClose,
  onApply,
}: DateRangeFilterSheetProps) {
  const colors = useColors();
  const { t, language } = useTranslation();
  const { blurTarget } = useDashboard();
  const [draft, setDraft] = useState<DateRange | null>(range);
  const today = useMemo(() => new Date(), []);

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      blurTarget={blurTarget}
      maxHeight="90%"
      bottomPaddingExtra={16}
    >
      <SheetHeader title={t('dateRangeTitle')} onClose={onClose} />

      <SheetScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={[styles.hint, { color: colors.textLight }]}>{t('dateRangeHint')}</Text>
        <DatePicker
          mode="range"
          range={draft ?? undefined}
          onRangeChange={setDraft}
          maxDate={today}
          firstDayOfWeek={language === 'es' ? 1 : 0}
        />
      </SheetScrollView>

      <View style={styles.actions}>
        <Button
          title={t('clearDateFilter')}
          variant="ghost"
          onPress={() => onApply(null)}
          style={styles.clearButton}
        />
        <Button
          title={t('applyDateFilter')}
          onPress={() => onApply(draft)}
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
  hint: {
    fontSize: 13,
    marginBottom: spacing.sm,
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
});
