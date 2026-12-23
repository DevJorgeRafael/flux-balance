import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { appAlert } from '@/components/ui/alert/appAlert';
import { feedbackSuccess } from '@/components/ui/feedback/feedback';
import { Button } from '@/components/ui/atoms/Button';
import { BottomSheetModal, SheetScrollView } from '@/components/ui/BottomSheetModal';
import { SheetHeader } from '@/components/ui/organisms/SheetHeader';
import { spacing } from '@/components/ui/theme';
import { TransactionFormFields } from '@/components/transactions/TransactionFormFields';
import type { TransactionFormErrors, TransactionFormField } from '@/components/transactions/transactionFormState';
import {
  hasTransactionFormErrors,
  validateTransactionForm,
} from '@/components/transactions/transactionValidation';
import { getCurrencyDecimals } from '@/core/constants/currencies';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import { selectDefaultAccountId } from '@/core/services/default-account';
import type { TransactionDraft } from '@/core/services/transactionDraft';
import {
  clearTransactionDraft,
  loadTransactionDraft,
  saveTransactionDraft,
} from '@/core/services/transactionDraftStorage';
import { buildTransferDraft } from '@/core/services/transfer';
import { isoFromLocalDateKey } from '@/core/services/transactionDate';
import { reminderDateFromLocalDate } from '@/core/services/reminder-schedule';
import {
  buildLearnedRules,
  suggestCategory,
  type CategoryRule,
} from '@/core/services/category-rules';
import type { Account } from '@/core/models/account';
import type { Category } from '@/core/models/category';
import type {
  Transaction,
  TransactionPrefill,
  TransactionType,
} from '@/core/models/transaction';
import {
  SqliteCategoryRuleRepository,
  SqliteTransactionRepository,
} from '@/infrastructure/repositories';
import { applyTransactionPrefill } from './transactionPrefill';
import { useCreatedAccountHandoff } from '@/components/transactions/useCreatedAccountHandoff';
import { startAccountCreationFromTransaction } from '@/components/dashboard/accountCreationHandoff';
import { useAccountCreationStore } from '@/store/accountCreationStore';
import { useCategoryCreationStore } from '@/store/categoryCreationStore';

interface CreateTransactionModalProps {
  visible: boolean;
  initialType?: TransactionType;
  initialPrefill?: TransactionPrefill | null;
  accounts: Account[];
  transactions: readonly Transaction[];
  categories: Category[];
  onClose: () => void;
  onTransactionCreated: () => void;
  blurTarget: React.RefObject<React.ComponentRef<typeof View> | null>;
}

const transactionRepo = new SqliteTransactionRepository();
const categoryRuleRepo = new SqliteCategoryRuleRepository();

export function CreateTransactionModal({
  visible,
  initialType = 'EXPENSE',
  initialPrefill = null,
  accounts,
  transactions,
  categories,
  onClose,
  onTransactionCreated,
  blurTarget,
}: CreateTransactionModalProps) {
  const { currency, format, locale } = useCurrency();
  const { t } = useTranslation();
  const submittingRef = useRef(false);
  const defaultAccountId = useMemo(
    () => selectDefaultAccountId(accounts, transactions),
    [accounts, transactions]
  );
  const defaultDestinationAccountId = useMemo(
    () => accounts.find((account) => account.id !== defaultAccountId)?.id ?? '',
    [accounts, defaultAccountId]
  );
  const rulesRef = useRef<CategoryRule[]>([]);
  const categoryTouchedRef = useRef(false);
  const accountHandoffActiveRef = useRef(false);
  const [preserveFormOnRestore, setPreserveFormOnRestore] = useState(false);
  const [errors, setErrors] = useState<TransactionFormErrors>({});

  useEffect(() => {
    return useAccountCreationStore.subscribe((state) => {
      if (state.pending) {
        accountHandoffActiveRef.current = true;
      } else if (accountHandoffActiveRef.current) {
        accountHandoffActiveRef.current = false;
        setPreserveFormOnRestore(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!visible) return;
    categoryTouchedRef.current = false;
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    categoryRuleRepo
      .getAll()
      .then((rules) => {
        rulesRef.current = rules;
      })
      .catch((error) => {
        console.error('Error cargando reglas de categoría:', error);
      });
  }, [visible]);

  const [formValues, setFormValues] = useState<TransactionDraft>(() => ({
    type: initialType,
    date: reminderDateFromLocalDate(new Date()),
    amount: '',
    description: '',
    accountId: defaultAccountId,
    destinationAccountId: defaultDestinationAccountId,
    categoryId: '',
  }));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [appliedPrefill, setAppliedPrefill] = useState<TransactionPrefill | null>(
    null
  );
  const draftLoadedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void loadTransactionDraft().then((draft) => {
      if (cancelled) return;
      if (draft) setFormValues(draft);
      draftLoadedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!draftLoadedRef.current || !visible) return;
    void saveTransactionDraft(formValues);
  }, [formValues, visible]);

  const clearFieldErrors = useCallback((...fields: TransactionFormField[]) => {
    setErrors((current) => {
      if (!fields.some((field) => current[field])) return current;
      const next = { ...current };
      fields.forEach((field) => delete next[field]);
      return next;
    });
  }, [setErrors]);

  const updateField = (field: TransactionFormField, value: string) => {
    setFormValues((current) => {
      if (field !== 'accountId' || current.type !== 'TRANSFER') {
        return { ...current, [field]: value };
      }
      const destinationAccountId =
        current.destinationAccountId === value || !current.destinationAccountId
          ? (accounts.find((account) => account.id !== value)?.id ?? '')
          : current.destinationAccountId;
      return { ...current, accountId: value, destinationAccountId };
    });
    clearFieldErrors(field, ...(field === 'accountId' ? (['destinationAccountId'] as const) : []));
  };

  const handleFieldChange = (field: TransactionFormField, value: string) => {
    if (field === 'categoryId') categoryTouchedRef.current = true;
    if (field === 'description') {
      const suggestion =
        !categoryTouchedRef.current && formValues.type !== 'TRANSFER'
          ? suggestCategory(value, rulesRef.current, formValues.type)
          : null;
      setFormValues((current) => ({
        ...current,
        description: value,
        categoryId: suggestion ? suggestion.categoryId : current.categoryId,
      }));
      clearFieldErrors(
        'description',
        ...(suggestion ? (['categoryId'] as const) : [])
      );
      return;
    }
    updateField(field, value);
  };

  const applyCreatedCategory = useCallback((categoryId: string) => {
    categoryTouchedRef.current = true;
    setFormValues((current) => ({ ...current, categoryId }));
    setErrors((current) => {
      if (!current.categoryId) return current;
      const next = { ...current };
      delete next.categoryId;
      return next;
    });
  }, [setErrors]);

  const applyCreatedAccount = useCallback(
    (account: Account, target: 'first' | 'source' | 'destination') => {
      setFormValues((current) => {
        if (target === 'destination') {
          return { ...current, destinationAccountId: account.id };
        }
        return { ...current, accountId: account.id };
      });
      clearFieldErrors(target === 'destination' ? 'destinationAccountId' : 'accountId');
    },
    [clearFieldErrors]
  );

  useCreatedAccountHandoff(applyCreatedAccount);

  useEffect(() => {
    return useCategoryCreationStore.subscribe((state) => {
      if (state.result && state.resultRequestId === state.requestId) {
        const created = useCategoryCreationStore.getState().consumeResult();
        if (created) applyCreatedCategory(created.id);
      }
    });
  }, [applyCreatedCategory]);

  const resetForm = () => {
    setFormValues((current) => ({
      ...current,
      date: reminderDateFromLocalDate(new Date()),
      amount: '',
      description: '',
      accountId: defaultAccountId,
      destinationAccountId: defaultDestinationAccountId,
      categoryId: '',
    }));
    setErrors({});
  };

  const handleTypeChange = (type: TransactionType) => {
    setErrors({});
    setFormValues((current) => ({
      ...current,
      type,
      categoryId: '',
      destinationAccountId:
        type === 'TRANSFER' && current.destinationAccountId === current.accountId
          ? (accounts.find((account) => account.id !== current.accountId)?.id ?? '')
          : current.destinationAccountId,
    }));
  };

  const applyPrefill = (prefill: TransactionPrefill, type: TransactionType) => {
    setAppliedPrefill(prefill);
    setErrors({});
    applyTransactionPrefill(
      prefill,
      type,
      accounts,
      categories,
      defaultAccountId,
      (value) => format(value, { showCurrency: false }),
      {
        amount: (value) => updateField('amount', value),
        description: (value) => updateField('description', value),
        accountId: (value) => updateField('accountId', value),
        categoryId: (value) => updateField('categoryId', value),
      }
    );
  };

  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) setErrors({});
    if (visible && !preserveFormOnRestore) {
      setFormValues((current) => ({ ...current, type: initialType }));
      if (initialPrefill) {
        applyPrefill(initialPrefill, initialType);
      } else if (appliedPrefill) {
        setAppliedPrefill(null);
        resetForm();
      } else if (accounts.length > 0 && !formValues.accountId) {
        setFormValues((current) => ({ ...current, accountId: defaultAccountId }));
      }
    } else if (visible && preserveFormOnRestore) {
      setPreserveFormOnRestore(false);
    }
  } else if (visible && initialPrefill && initialPrefill !== appliedPrefill) {
    setFormValues((current) => ({ ...current, type: initialType }));
    applyPrefill(initialPrefill, initialType);
  }

  const handleCreate = async () => {
    if (submittingRef.current) return;

    const decimals = getCurrencyDecimals(currency);
    const validationResult = validateTransactionForm({
      values: formValues,
      accounts,
      categories,
      decimals,
      locale,
      format,
      t,
    });
    if (hasTransactionFormErrors(validationResult.errors)) {
      setErrors(validationResult.errors);
      return;
    }
    const amountVal = validationResult.amount;
    if (amountVal === null) return;

    const transactionDate = isoFromLocalDateKey(formValues.date);
    const selection = validationResult.selection;
    const accountId = selection.effectiveAccountId;

    if (formValues.type === 'TRANSFER') {
      const input = {
        sourceAccountId: accountId,
        destinationAccountId: formValues.destinationAccountId,
        amount: amountVal,
        date: transactionDate,
        description: formValues.description,
      };
      const transfer = buildTransferDraft(input);
      if (!transfer.ok) return;

      submittingRef.current = true;
      try {
        setIsSubmitting(true);
        await transactionRepo.createWithSplits(transfer.draft);
        resetForm();
        await clearTransactionDraft();
        feedbackSuccess();
        onClose();
        onTransactionCreated();
      } catch (err: unknown) {
        console.error('Error creating transfer:', err);
        void appAlert({
          type: 'error',
          title: t('error'),
          message: t('createTransactionError'),
          buttons: [{ text: t('accept') }],
        });
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
      return;
    }

    if (formValues.type !== 'INCOME' && formValues.type !== 'EXPENSE') {
      return;
    }

    submittingRef.current = true;
    try {
      setIsSubmitting(true);
      await transactionRepo.createWithSplits({
        type: formValues.type,
        date: transactionDate,
        totalAmount: amountVal,
        description: formValues.description.trim() || undefined,
        splits: [
          {
            accountId,
            categoryId: selection.activeCategoryId,
            amount: amountVal,
          },
        ],
      });

      const learned = buildLearnedRules(
        formValues.description,
        selection.activeCategoryId,
        formValues.type,
        rulesRef.current
      );
      if (learned.length > 0) {
        await Promise.all(learned.map((draft) => categoryRuleRepo.create(draft))).catch(
          (error) => {
            console.error('Error aprendiendo reglas de categoría:', error);
          }
        );
        rulesRef.current = await categoryRuleRepo.getAll().catch(() => rulesRef.current);
      }

      resetForm();
      await clearTransactionDraft();
      feedbackSuccess();
      onClose();
      onTransactionCreated();
    } catch (err: unknown) {
      console.error('Error creating transaction:', err);
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('createTransactionError'),
        buttons: [{ text: t('accept') }],
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      blurTarget={blurTarget}
      maxHeight="92%"
      bottomPaddingExtra={16}
    >
      <SheetHeader
        title={
          formValues.type === 'INCOME'
            ? t('registerIncome')
            : formValues.type === 'TRANSFER'
              ? t('registerTransfer')
              : t('registerExpense')
        }
        onClose={onClose}
      />

      <SheetScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.form}
      >
        <TransactionFormFields
          values={formValues}
          errors={errors}
          onChange={handleFieldChange}
          onDateChange={(value) => updateField('date', value)}
          onTypeChange={handleTypeChange}
          accounts={accounts}
          categories={categories}
          autoFocusAmount
          fallbackToFirstCategory
          allowEmptyCategory={false}
          allowAccountCreation
        />

        <Button
          title={accounts.length === 0 ? t('createAccountToContinue') : t('saveMovement')}
          variant="primary"
          onPress={
            accounts.length === 0
              ? () => startAccountCreationFromTransaction('first')
              : handleCreate
          }
          loading={isSubmitting}
          style={styles.submitTransactionButton}
        />
      </SheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  form: {
    paddingBottom: spacing.xl,
  },
  submitTransactionButton: {
    marginTop: spacing.xl,
  },
});
