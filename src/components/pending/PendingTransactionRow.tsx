import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { radius, useColors, spacing } from '@/components/ui/theme';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { CapturedMovement } from '@/core/models/capturedMovement';

interface PendingTransactionRowProps {
  movement: CapturedMovement;
}

export function PendingTransactionRow({ movement }: PendingTransactionRowProps) {
  const colors = useColors();
  const { locale, format } = useCurrency();
  const { t } = useTranslation();
  const isIncome = movement.type === 'INCOME';
  const isExpense = movement.type === 'EXPENSE';
  const isTransfer = movement.type === 'TRANSFER';
  const amountColor = isIncome
    ? colors.successText
    : isTransfer
      ? colors.primaryText
      : colors.text;
  const date = movement.date
    ? new Date(`${movement.date}T00:00:00`).toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
      })
    : '—';

  return (
    <View style={styles.row}>
      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={[styles.description, { color: colors.text }]} numberOfLines={1}>
            {movement.description || t('description')}
          </Text>
          {isTransfer ? (
            <View style={[styles.transferBadge, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.transferText, { color: colors.primaryText }]}>
                {t('transfer')}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.date, { color: colors.textLight }]}>{date}</Text>
        {movement.needsReview ? (
          <Text style={[styles.review, { color: colors.warningText }]}>{t('needsReview')}</Text>
        ) : null}
        {movement.possibleDuplicate ? (
          <Text style={[styles.review, { color: colors.errorText }]}>
            {t('possibleDuplicate')}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.amount, { color: amountColor }]}>
        {movement.amount == null
          ? '—'
          : format(isExpense ? -movement.amount : movement.amount, {
              showSign: isIncome,
              showCurrency: false,
            })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 64,
  },
  info: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  description: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  transferBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
    borderRadius: radius.md,
  },
  transferText: { fontSize: 11, fontWeight: '700' },
  date: { fontSize: 12, marginTop: 2 },
  review: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '800' },
});
