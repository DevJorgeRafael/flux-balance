import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { fontSize, spacing, useColors } from '@/components/ui/theme';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import { getSplitBalanceDelta } from '@/core/services/transfer';
import type { Transaction } from '@/core/models/transaction';

interface TransactionSplitBreakdownProps {
  transaction: Transaction;
  hidden: boolean;
}

/**
 * Desglose por cuenta de un movimiento con más de un split: importe de cada
 * pierna con su signo real y, debajo, cuánto tiene esa cuenta después del
 * movimiento.
 */
export function TransactionSplitBreakdown({
  transaction,
  hidden,
}: TransactionSplitBreakdownProps) {
  const colors = useColors();
  const { format } = useCurrency();
  const { t } = useTranslation();

  if (!transaction.splits || transaction.splits.length <= 1) {
    return null;
  }

  return (
    <View style={{ marginTop: 24 }}>
      <Text style={[styles.sectionHeading, { color: colors.text }]}>
        {t('transactionBreakdown', { count: transaction.splits.length })}
      </Text>

      <Card style={styles.detailsGroupCard}>
        {transaction.splits.map((split, sIdx) => {
          const isLastSplit = sIdx === transaction.splits.length - 1;
          const splitDelta = getSplitBalanceDelta(transaction.type, sIdx, split.amount);

          return (
            <View key={split.id || sIdx}>
              <View style={styles.splitRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.splitCategory, { color: colors.text }]}>
                    {split.categoryName || t('general')}
                  </Text>
                  <Text style={[styles.splitAccount, { color: colors.textLight }]}>
                    {split.accountName || t('account')}
                  </Text>
                  {split.notes && (
                    <Text style={[styles.splitNotes, { color: colors.textLight }]}>
                      {split.notes}
                    </Text>
                  )}
                </View>
                <View style={styles.splitAmountColumn}>
                  <Text
                    style={[
                      styles.splitAmount,
                      {
                        color: splitDelta > 0 ? colors.successText : colors.expenseText,
                      },
                    ]}
                  >
                    {format(splitDelta, {
                      showSign: splitDelta > 0,
                      hidden,
                    })}
                  </Text>
                  {split.balanceAfter !== undefined ? (
                    <Text
                      style={[styles.splitBalanceAfter, { color: colors.textLight }]}
                      numberOfLines={1}
                    >
                      {format(split.balanceAfter, { showCurrency: false, hidden })}
                    </Text>
                  ) : null}
                </View>
              </View>
              {!isLastSplit && (
                <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
              )}
            </View>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
    letterSpacing: -0.2,
  },
  detailsGroupCard: {
    paddingVertical: 4,
  },
  rowDivider: {
    height: 1,
    marginLeft: 68,
  },
  splitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  splitCategory: {
    fontSize: 14,
    fontWeight: '800',
  },
  splitAccount: {
    fontSize: 12,
    marginTop: 2,
  },
  splitNotes: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 2,
  },
  splitAmountColumn: {
    alignItems: 'flex-end',
  },
  splitAmount: {
    fontSize: 16,
    fontWeight: '800',
  },
  splitBalanceAfter: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    marginTop: spacing.xxs,
  },
});
