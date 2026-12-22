import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ReminderScreenHeader } from '@/components/reminders/ReminderScreenHeader';
import { appAlert } from '@/components/ui/alert/appAlert';
import { playSuccessSound } from '@/components/ui/feedback/sounds';
import { Button } from '@/components/ui/atoms/Button';
import { useColors, useInsets } from '@/components/ui/theme';
import { TransactionFormFields } from '@/components/transactions/TransactionFormFields';
import {
  resolveTransactionFormSelection,
  type TransactionAccountOption,
  type TransactionFormErrors,
  type TransactionFormField,
  type TransactionFormValues,
} from '@/components/transactions/transactionFormState';
import {
  hasTransactionFormErrors,
  validateTransactionForm,
} from '@/components/transactions/transactionValidation';
import { getCurrencyDecimals } from '@/core/constants/currencies';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import {
  clearTransactionDraft,
  loadTransactionDraft,
  saveTransactionDraft,
} from '@/core/services/transactionDraftStorage';
import type {
  Transaction,
  TransactionType,
  UpdateTransactionDTO,
} from '@/core/models/transaction';
import {
  getTransactionEditBlockReason,
  validateTransactionUpdate,
  type TransactionEditBlockReason,
} from '@/core/services/transaction-edit';
import { isoFromLocalDateKey, localDateKeyFromIso } from '@/core/services/transactionDate';
import { useDashboard } from '@/context/DashboardContext';
import { SqliteTransactionRepository } from '@/infrastructure/repositories';

const transactionRepo = new SqliteTransactionRepository();

const EMPTY_VALUES: TransactionFormValues = {
  type: 'EXPENSE',
  date: '',
  amount: '',
  description: '',
  accountId: '',
  destinationAccountId: '',
  categoryId: '',
};

function blockReasonMessage(
  reason: TransactionEditBlockReason,
  t: ReturnType<typeof useTranslation>['t']
): string {
  switch (reason) {
    case 'TRANSFER':
      return t('movementTransferNotEditable');
    case 'MULTIPLE_SPLITS':
      return t('movementSplitNotEditable');
    default:
      return t('movementNotEditable');
  }
}

export default function EditTransactionScreen() {
  const rawParams = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(rawParams.id) ? rawParams.id[0] : rawParams.id;
  const colors = useColors();
  const insets = useInsets();
  const { currency, format, locale } = useCurrency();
  const { t } = useTranslation();
  const {
    accounts,
    categories,
    isLoading: isDashboardLoading,
    refreshData,
  } = useDashboard();

  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [values, setValues] = useState<TransactionFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<TransactionFormErrors>({});
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [notFound, setNotFound] = useState(!id);
  const [isDraftReady, setIsDraftReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!id) return;

    let isCancelled = false;

    Promise.all([transactionRepo.getById(id), loadTransactionDraft(id)])
      .then(([loaded, draft]) => {
        if (isCancelled) return;
        if (!loaded) {
          setNotFound(true);
          return;
        }

        setTransaction(loaded);
        const baseValues: TransactionFormValues = {
          type: loaded.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
          date: localDateKeyFromIso(loaded.date),
          amount: format(loaded.totalAmount, { showCurrency: false }),
          description: loaded.description ?? '',
          accountId: loaded.splits[0]?.accountId ?? '',
          destinationAccountId: '',
          categoryId: loaded.splits[0]?.categoryId ?? '',
        };
        setValues(draft && draft.type !== 'TRANSFER' ? draft : baseValues);
        setErrors({});
        setIsDraftReady(true);
      })
      .catch((error) => {
        console.error('Error loading transaction:', error);
        if (!isCancelled) setNotFound(true);
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [format, id]);

  const accountOptions = useMemo<TransactionAccountOption[]>(() => {
    const options = accounts.map((account) => ({
      id: account.id,
      name: account.name,
    }));
    const currentAccountId = transaction?.splits[0]?.accountId;

    if (
      currentAccountId &&
      !options.some((option) => option.id === currentAccountId)
    ) {
      options.push({
        id: currentAccountId,
        name: transaction?.splits[0]?.accountName ?? t('account'),
      });
    }

    return options;
  }, [accounts, t, transaction]);

  const selection = useMemo(
    () =>
      resolveTransactionFormSelection(values, accountOptions, categories, {
        fallbackToFirstCategory: false,
      }),
    [accountOptions, categories, values]
  );

  const originalAccountId = transaction?.splits[0]?.accountId;
  const isAccountChanged = Boolean(
    originalAccountId && selection.effectiveAccountId !== originalAccountId
  );
  const blockReason = transaction
    ? getTransactionEditBlockReason(transaction)
    : null;

  useEffect(() => {
    if (!id || !isDraftReady || isLoading || blockReason) return;
    void saveTransactionDraft(values, id);
  }, [blockReason, id, isDraftReady, isLoading, values]);

  const clearFieldErrors = (...fields: TransactionFormField[]) => {
    setErrors((current) => {
      if (!fields.some((field) => current[field])) return current;
      const next = { ...current };
      fields.forEach((field) => delete next[field]);
      return next;
    });
  };

  const updateField = (field: TransactionFormField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    clearFieldErrors(field);
  };

  const handleTypeChange = (type: TransactionType) => {
    setErrors({});
    setValues((current) => ({
      ...current,
      type,
      categoryId: categories.find((category) => category.type === type)?.id ?? '',
    }));
  };

  const handleSave = async () => {
    if (!transaction || submittingRef.current || blockReason) return;

    const validation = validateTransactionForm({
      values,
      accounts: accountOptions,
      categories,
      decimals: getCurrencyDecimals(currency),
      locale,
      format,
      t,
    });
    if (hasTransactionFormErrors(validation.errors)) {
      setErrors(validation.errors);
      return;
    }
    if (validation.amount === null) return;

    const selection = validation.selection;
    if (values.type !== 'INCOME' && values.type !== 'EXPENSE') {
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('transactionUpdateInvalid'),
        buttons: [{ text: t('accept') }],
      });
      return;
    }

    const payload: UpdateTransactionDTO = {
      type: values.type,
      totalAmount: validation.amount,
      description: values.description.trim() || null,
      date: isoFromLocalDateKey(values.date),
      splits: [
        {
          accountId: selection.effectiveAccountId,
          categoryId: selection.activeCategoryId,
          amount: validation.amount,
          notes: transaction.splits[0]?.notes ?? undefined,
        },
      ],
    };

    const updateValidation = validateTransactionUpdate(payload);
    if (!updateValidation.ok) {
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('transactionUpdateInvalid'),
        buttons: [{ text: t('accept') }],
      });
      return;
    }

    submittingRef.current = true;
    try {
      setIsSaving(true);
      await transactionRepo.updateWithSplits(transaction.id, payload);
      await clearTransactionDraft(transaction.id).catch((error) => {
        console.error('Error clearing transaction draft:', error);
      });
      refreshData();
      playSuccessSound();
      router.back();
    } catch (error) {
      console.error('Error updating transaction:', error);
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('updateTransactionError'),
        buttons: [{ text: t('accept') }],
      });
    } finally {
      submittingRef.current = false;
      setIsSaving(false);
    }
  };

  const isBusy = isLoading || isDashboardLoading;

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <ReminderScreenHeader
        title={t('editMovement')}
        onBack={() => router.back()}
      />

      {notFound ? (
        <View style={styles.centered}>
          <Text style={[styles.centeredText, { color: colors.textLight }]}>
            {t('movementNotFound')}
          </Text>
        </View>
      ) : isBusy ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : blockReason ? (
        <View style={styles.centered}>
          <Text style={[styles.centeredText, { color: colors.textLight }]}>
            {blockReasonMessage(blockReason, t)}
          </Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <TransactionFormFields
              values={values}
              errors={errors}
              onChange={updateField}
              onDateChange={(value) => updateField('date', value)}
              onTypeChange={handleTypeChange}
              accounts={accountOptions}
              categories={categories}
              autoFocusAmount={false}
              fallbackToFirstCategory={false}
              allowEmptyCategory
              categoryEmptyLabel={t('uncategorized')}
              allowTransfer={false}
            />

            {isAccountChanged ? (
              <Text style={[styles.accountHint, { color: colors.textLight }]}>
                {t('accountChangeHint')}
              </Text>
            ) : null}
          </ScrollView>

          <View
            style={[
              styles.footer,
              {
                backgroundColor: colors.background,
                paddingBottom: insets.bottom + 12,
              },
            ]}
          >
            <Button
              title={t('saveChanges')}
              onPress={handleSave}
              loading={isSaving}
              style={styles.actionButton}
            />
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  centeredText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 32,
  },
  accountHint: {
    marginTop: 14,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 17,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  actionButton: {
    width: '100%',
  },
});
