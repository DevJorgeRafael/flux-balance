import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import X from 'lucide-react-native/icons/x';
import { appAlert } from '@/components/ui/alert/appAlert';
import { Button } from '@/components/ui/atoms/Button';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { TransactionFormFields } from '@/components/transactions/TransactionFormFields';
import {
  resolveTransactionFormSelection,
  type TransactionFormValues,
} from '@/components/transactions/transactionFormState';
import { spacing, useColors } from '@/components/ui/theme';
import { MAX_AMOUNT } from '@/core/constants/inputLimits';
import { getCurrencyDecimals } from '@/core/constants/currencies';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import { getAmountInputErrorKey } from '@/core/i18n/validationMessages';
import type { CapturedMovement } from '@/core/models/capturedMovement';
import type { CreateTransactionDTO, TransactionType } from '@/core/models/transaction';
import { isoFromLocalDateKey, localDateKeyFromIso } from '@/core/services/transactionDate';
import { parseAmountInput } from '@/core/utils/money';
import { useDashboard } from '@/context/DashboardContext';
import { SqliteCapturedTransactionRepository } from '@/infrastructure/repositories';
import { useDashboardStore } from '@/store/dashboardStore';

interface ConfirmPendingSheetProps {
  pending: CapturedMovement | null;
  visible: boolean;
  onClose: () => void;
  onConfirmed: () => void;
}

const pendingRepo = new SqliteCapturedTransactionRepository();

function initialValues(pending: CapturedMovement, formattedAmount: string): TransactionFormValues {
  return {
    type: pending.type ?? 'EXPENSE',
    date: localDateKeyFromIso(pending.date ?? new Date().toISOString()),
    amount: formattedAmount,
    description: pending.description ?? '',
    accountId: '',
    destinationAccountId: '',
    categoryId: '',
  };
}

export function ConfirmPendingSheet({
  pending,
  visible,
  onClose,
  onConfirmed,
}: ConfirmPendingSheetProps) {
  const colors = useColors();
  const { t } = useTranslation();
  const { currency, locale, format } = useCurrency();
  const { refreshData } = useDashboard();
  const accounts = useDashboardStore((state) => state.accounts);
  const categories = useDashboardStore((state) => state.categories);
  const [values, setValues] = useState<TransactionFormValues | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [appliedPendingId, setAppliedPendingId] = useState<string | null>(null);

  if (pending?.id !== appliedPendingId) {
    setAppliedPendingId(pending?.id ?? null);
    setValues(
      pending
        ? initialValues(
            pending,
            pending.amount == null
              ? ''
              : format(pending.amount, { showCurrency: false })
          )
        : null
    );
  }

  const updateField = useCallback(
    (
      field: 'date' | 'amount' | 'description' | 'accountId' | 'destinationAccountId' | 'categoryId',
      value: string
    ) => {
      setValues((current) => (current ? { ...current, [field]: value } : current));
    },
    []
  );

  const handleTypeChange = useCallback((type: TransactionType) => {
    if (type === 'TRANSFER') return;
    setValues((current) =>
      current ? { ...current, type, categoryId: '' } : current
    );
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!pending || !values || submitting) return;

    const decimals = getCurrencyDecimals(currency);
    const parsed = parseAmountInput(values.amount, locale, decimals);
    if (!parsed.ok) {
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t(getAmountInputErrorKey(parsed.error), {
          decimals,
          max: format(MAX_AMOUNT, { showCurrency: false }),
        }),
        buttons: [{ text: t('accept') }],
      });
      return;
    }
    if (values.type === 'TRANSFER') return;

    const selection = resolveTransactionFormSelection(
      values,
      accounts.map((account) => ({ id: account.id, name: account.name })),
      categories
    );
    if (!selection.effectiveAccountId) {
      void appAlert({
        type: 'warning',
        title: t('error'),
        message: t('noAccountsForMovement'),
        buttons: [{ text: t('accept') }],
      });
      return;
    }

    const draft: CreateTransactionDTO = {
      type: values.type,
      totalAmount: parsed.value,
      description: values.description.trim() || undefined,
      date: isoFromLocalDateKey(values.date),
      splits: [
        {
          accountId: selection.effectiveAccountId,
          categoryId: selection.activeCategoryId,
          amount: parsed.value,
        },
      ],
    };

    setSubmitting(true);
    try {
      await pendingRepo.confirm(pending.id, draft);
      await refreshData();
      onConfirmed();
      onClose();
    } catch (error) {
      console.error('Error al confirmar pendiente:', error);
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('confirmPendingError'),
        buttons: [{ text: t('accept') }],
      });
    } finally {
      setSubmitting(false);
    }
  }, [
    accounts,
    categories,
    currency,
    format,
    locale,
    onClose,
    onConfirmed,
    pending,
    refreshData,
    submitting,
    t,
    values,
  ]);

  return (
    <BottomSheetModal visible={visible} onClose={onClose} bottomPaddingExtra={16}>
      <View style={styles.topBar}>
        <Text style={[styles.heading, { color: colors.text }]}>
          {t('confirmPendingTitle')}
        </Text>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('close')}>
          <X size={22} color={colors.textLight} strokeWidth={2} />
        </Pressable>
      </View>
      {values ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.form}>
          <TransactionFormFields
            values={values}
            onChange={updateField}
            onDateChange={(value) => updateField('date', value)}
            onTypeChange={handleTypeChange}
            accounts={accounts.map((account) => ({ id: account.id, name: account.name }))}
            categories={categories}
            autoFocusAmount={false}
          />
          <Button
            title={t('confirmPending')}
            onPress={handleConfirm}
            loading={submitting}
            style={styles.confirm}
          />
        </ScrollView>
      ) : null}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  heading: { fontSize: 18, fontWeight: '800' },
  form: { paddingBottom: spacing.xl },
  confirm: { marginTop: spacing.lg },
});
