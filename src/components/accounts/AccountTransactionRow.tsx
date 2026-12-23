import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import Minus from 'lucide-react-native/icons/minus';
import { fontSize, spacing, useColors } from '@/components/ui/theme';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { Transaction } from '@/core/models/transaction';

interface AccountTransactionRowProps {
  transaction: Transaction;
  /** Segunda línea sin fecha (categoría o cuenta destino/origen), resuelta por la lista. */
  metaLabel: string;
  /** Tipo efectivo en la cuenta mostrada: una transferencia entrante es ingreso, saliente es gasto. */
  isIncome: boolean;
  isBalanceVisible: boolean;
}

// Memoizada: las props son estables entre renders de la lista (mismo objeto
// de movimiento, meta ya resuelta), así abrir/cerrar sheets o re-renderizar
// el encabezado no repinta las filas visibles.
export const AccountTransactionRow = memo(function AccountTransactionRow({
  transaction: tx,
  metaLabel,
  isIncome,
  isBalanceVisible,
}: AccountTransactionRowProps) {
  const colors = useColors();
  const { format } = useCurrency();
  const { t } = useTranslation();

  return (
    <Pressable
      style={({ pressed }) => [styles.transactionItemRow, pressed && styles.pressed]}
      onPress={() => {
        router.push({
          pathname: '/transaction/[id]',
          params: { id: tx.id },
        });
      }}
    >
      <View
        style={[
          styles.transactionIconContainer,
          { backgroundColor: isIncome ? colors.successSoft : colors.expenseSoft },
        ]}
      >
        {isIncome ? (
          <Plus size={16} color={colors.successText} strokeWidth={2.5} />
        ) : (
          <Minus size={16} color={colors.expenseText} strokeWidth={2.5} />
        )}
      </View>

      <View style={styles.transactionDetails}>
        <Text style={[styles.transactionTitle, { color: colors.text }]} numberOfLines={1}>
          {tx.description || t(isIncome ? 'addIncome' : 'addExpense')}
        </Text>
        <Text
          style={[styles.transactionMeta, { color: colors.textLight }]}
          numberOfLines={1}
        >
          {metaLabel}
        </Text>
      </View>

      <View style={styles.transactionAmountColumn}>
        <Text
          style={[
            styles.transactionValue,
            { color: isIncome ? colors.successText : colors.expenseText },
          ]}
        >
          {format(isIncome ? tx.totalAmount : -tx.totalAmount, {
            showSign: isIncome,
            hidden: !isBalanceVisible,
          })}
        </Text>
        {tx.balanceAfter !== undefined ? (
          <Text
            style={[styles.transactionBalanceAfter, { color: colors.textLight }]}
            numberOfLines={1}
          >
            {format(tx.balanceAfter, { showCurrency: false, hidden: !isBalanceVisible })}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  transactionItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 12,
  },
  transactionIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionDetails: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  transactionMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  transactionAmountColumn: {
    alignItems: 'flex-end',
  },
  transactionValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  transactionBalanceAfter: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    marginTop: spacing.xxs,
  },
  pressed: {
    opacity: 0.85,
  },
});
