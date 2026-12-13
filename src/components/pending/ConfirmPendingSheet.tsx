import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import X from 'lucide-react-native/icons/x';
import { appAlert, appConfirm } from '@/components/ui/alert/appAlert';
import { Button } from '@/components/ui/atoms/Button';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { SegmentedTypeControl } from '@/components/ui/SegmentedTypeControl';
import { DatePicker } from '@/components/ui/organisms/DatePicker';
import { TransactionFormFields } from '@/components/transactions/TransactionFormFields';
import { resolveTransactionFormSelection } from '@/components/transactions/transactionFormState';
import { spacing, useColors } from '@/components/ui/theme';
import { MAX_AMOUNT } from '@/core/constants/inputLimits';
import { getCurrencyDecimals } from '@/core/constants/currencies';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import { getAmountInputErrorKey } from '@/core/i18n/validationMessages';
import type { CapturedMovement } from '@/core/models/capturedMovement';
import type { CreateTransactionDTO } from '@/core/models/transaction';
import type { CategoryRule } from '@/core/services/category-rules';
import {
  isoFromLocalDateKey,
  localDateKeyFromIso,
} from '@/core/services/transactionDate';
import {
  canConfirmPending,
  createPendingFormValues,
  createReviewedState,
  resolvePendingCategoryId,
  type PendingFormValues,
  type PendingReviewState,
} from '@/core/capture/pending-form';
import {
  localDateFromReminderDate,
  reminderDateFromLocalDate,
} from '@/core/services/reminder-schedule';
import { parseAmountInput } from '@/core/utils/money';
import { useDashboard } from '@/context/DashboardContext';
import {
  SqliteCapturedTransactionRepository,
  SqliteCategoryRuleRepository,
} from '@/infrastructure/repositories';
import { useDashboardStore } from '@/store/dashboardStore';

interface ConfirmPendingSheetProps {
  pending: CapturedMovement | null;
  visible: boolean;
  onClose: () => void;
  onConfirmed: () => void;
}

const pendingRepo = new SqliteCapturedTransactionRepository();
const categoryRuleRepo = new SqliteCategoryRuleRepository();
const REVIEWED: PendingReviewState = { amount: true, type: true, date: true };

export function ConfirmPendingSheet({
  pending,
  visible,
  onClose,
  onConfirmed,
}: ConfirmPendingSheetProps) {
  const colors = useColors();
  const { language, t } = useTranslation();
  const { currency, locale, format } = useCurrency();
  const { refreshData } = useDashboard();
  const accounts = useDashboardStore((state) => state.accounts);
  const categories = useDashboardStore((state) => state.categories);
  const [form, setForm] = useState<PendingFormValues | null>(() =>
    pending
      ? createPendingFormValues(pending, (amount) =>
          format(amount, { showCurrency: false })
        )
      : null
  );
  const [reviewed, setReviewed] = useState<PendingReviewState>(() => {
    if (!pending) return REVIEWED;
    const values = createPendingFormValues(pending, (amount) =>
      format(amount, { showCurrency: false })
    );
    return createReviewedState(values, pending.needsReview);
  });
  const [accountId, setAccountId] = useState(() => pending?.accountId ?? '');
  const [categoryId, setCategoryId] = useState('');
  const [rules, setRules] = useState<CategoryRule[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [draftDate, setDraftDate] = useState(() => new Date());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    categoryRuleRepo
      .getAll()
      .then((all) => {
        if (active) setRules(all);
      })
      .catch((error) => {
        console.error('Error al cargar reglas de categoría:', error);
      });
    return () => {
      active = false;
    };
  }, []);

  const needsReview = pending?.needsReview ?? false;

  const updateField = useCallback(
    (
      field: 'date' | 'amount' | 'description' | 'accountId' | 'destinationAccountId' | 'categoryId',
      value: string
    ) => {
      if (field === 'accountId') {
        setAccountId(value);
        return;
      }
      if (field === 'categoryId') {
        setCategoryId(value);
        return;
      }
      if (field === 'destinationAccountId') return;
      if (field === 'amount') {
        setReviewed((state) => ({ ...state, amount: value.trim().length > 0 }));
      }
      if (field === 'date') {
        setReviewed((state) => ({ ...state, date: value.trim().length > 0 }));
      }
      setForm((current) => (current ? { ...current, [field]: value } : current));
    },
    []
  );

  const handleTypeChange = useCallback((type: 'INCOME' | 'EXPENSE') => {
    setForm((current) => (current ? { ...current, type, description: current.description } : current));
    setCategoryId('');
    setReviewed((state) => ({ ...state, type: true }));
  }, []);

  const confirmPickedDate = useCallback(() => {
    setForm((current) =>
      current ? { ...current, date: reminderDateFromLocalDate(draftDate) } : current
    );
    setReviewed((state) => ({ ...state, date: true }));
    setPickerOpen(false);
  }, [draftDate]);

  const canConfirm = form ? canConfirmPending(form, needsReview, reviewed) : false;
  const effectiveCategoryId = form
    ? resolvePendingCategoryId(
        categoryId,
        form.description,
        form.type,
        rules
      )
    : '';

  const handleConfirm = useCallback(async () => {
    if (!pending || !form || !canConfirm || submitting) return;
    if (form.type !== 'INCOME' && form.type !== 'EXPENSE') return;

    const decimals = getCurrencyDecimals(currency);
    const parsed = parseAmountInput(form.amount, locale, decimals);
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

    const selection = resolveTransactionFormSelection(
      {
        ...form,
        type: form.type,
        accountId,
        destinationAccountId: '',
        categoryId: effectiveCategoryId,
      },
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
      type: form.type,
      totalAmount: parsed.value,
      description: form.description.trim() || undefined,
      date: isoFromLocalDateKey(form.date),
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
    accountId,
    accounts,
    canConfirm,
    categories,
    currency,
    effectiveCategoryId,
    form,
    format,
    locale,
    onClose,
    onConfirmed,
    pending,
    refreshData,
    submitting,
    t,
  ]);

  const handleDiscard = useCallback(async () => {
    if (!pending || submitting) return;

    const confirmed = await appConfirm({
      title: t('discardPendingTitle'),
      message: t('discardPendingMessage'),
      confirmText: t('discardPending'),
      cancelText: t('cancel'),
      destructive: true,
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await pendingRepo.discard(pending.id);
      onConfirmed();
      onClose();
    } catch (error) {
      console.error('Error al descartar pendiente:', error);
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('confirmPendingError'),
        buttons: [{ text: t('accept') }],
      });
    } finally {
      setSubmitting(false);
    }
  }, [onClose, onConfirmed, pending, submitting, t]);

  const formValues = form
    ? {
        ...form,
        type: form.type || 'EXPENSE',
        date:
          form.date || localDateKeyFromIso(new Date().toISOString()),
        accountId,
        destinationAccountId: '',
        categoryId: effectiveCategoryId,
      }
    : null;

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
      {form && formValues ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.form}>
          {needsReview ? (
            <Text style={[styles.reviewHint, { color: colors.warningText }]}>
              {t('reviewRequired')}
            </Text>
          ) : null}
          {form && needsReview ? (
            <View style={styles.customFields}>
              <Text style={[styles.fieldLabel, { color: colors.textLight }]}>
                {t('selectType')}
              </Text>
              <SegmentedTypeControl<'INCOME' | 'EXPENSE' | ''>
                value={form.type}
                options={[
                  {
                    value: 'INCOME',
                    label: t('income'),
                    color: colors.successSoft,
                    textColor: colors.successText,
                  },
                  {
                    value: 'EXPENSE',
                    label: t('addExpense'),
                    color: colors.errorSoft,
                    textColor: colors.errorText,
                  },
                ]}
                onChange={(value) => {
                  if (value === 'INCOME' || value === 'EXPENSE') handleTypeChange(value);
                }}
              />
              <Text style={[styles.fieldLabel, { color: colors.textLight }]}>
                {t('date')}
              </Text>
              <Pressable
                onPress={() => {
                  setDraftDate(localDateFromReminderDate(form.date) ?? new Date());
                  setPickerOpen((open) => !open);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${t('date')}: ${form.date || t('selectDate')}`}
                style={[styles.dateRow, { backgroundColor: colors.inputBackground }]}
              >
                <Text style={[styles.dateText, { color: colors.text }]}>
                  {form.date || t('selectDate')}
                </Text>
              </Pressable>
              {pickerOpen ? (
                <View style={[styles.pickerWrap, { borderColor: colors.border }]}>
                  <DatePicker
                    value={draftDate}
                    onChange={setDraftDate}
                    firstDayOfWeek={language === 'es' ? 1 : 0}
                  />
                  <Button title={t('done')} onPress={confirmPickedDate} style={styles.pickerButton} />
                </View>
              ) : null}
            </View>
          ) : null}
          <TransactionFormFields
            values={formValues}
            onChange={updateField}
            onDateChange={(value) => updateField('date', value)}
            onTypeChange={(type) => {
              if (type === 'INCOME' || type === 'EXPENSE') handleTypeChange(type);
            }}
            accounts={accounts.map((account) => ({ id: account.id, name: account.name }))}
            categories={categories}
            autoFocusAmount={false}
            hideTypeControl={needsReview}
            hideDateField={needsReview}
            hideTransferOption
          />
          <View style={styles.footer}>
            <Button
              title={t('discardPending')}
              variant="destructive"
              onPress={handleDiscard}
              disabled={submitting}
              style={styles.footerButton}
            />
            <Button
              title={t('confirmPending')}
              onPress={handleConfirm}
              loading={submitting}
              disabled={!canConfirm}
              style={styles.footerButton}
            />
          </View>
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
  reviewHint: { fontSize: 13, fontWeight: '700', marginBottom: spacing.sm },
  customFields: { marginBottom: spacing.sm },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginTop: spacing.sm, marginBottom: spacing.xs },
  dateRow: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  dateText: { fontSize: 16, fontWeight: '600' },
  pickerWrap: { marginTop: spacing.sm, padding: spacing.sm, borderRadius: 16, borderWidth: 1 },
  pickerButton: { marginTop: spacing.sm },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  footerButton: { flex: 1 },
});
