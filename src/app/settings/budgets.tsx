import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Pencil from 'lucide-react-native/icons/pencil';
import Settings from 'lucide-react-native/icons/settings';
import Trash from 'lucide-react-native/icons/trash';
import { appAlert, appConfirm } from '@/components/ui/alert/appAlert';
import { Button } from '@/components/ui/atoms/Button';
import { FieldError } from '@/components/ui/FieldError';
import { HelpButton } from '@/components/ui/HelpButton';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { Card } from '@/components/ui/Card';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { SelectField } from '@/components/ui/SelectField';
import { SectionLabel } from '@/components/settings/SectionLabel';
import { fontWeight, spacing, useColors, useInsets } from '@/components/ui/theme';
import { getCurrencyDecimals } from '@/core/constants/currencies';
import { MAX_AMOUNT } from '@/core/constants/inputLimits';
import { useCurrency } from '@/core/currency/useCurrency';
import { useDashboard } from '@/context/DashboardContext';
import { useTranslation } from '@/core/i18n/useTranslation';
import { getAmountInputErrorKey } from '@/core/i18n/validationMessages';
import type { Budget } from '@/core/models/budget';
import { parseAmountInput } from '@/core/utils/money';
import {
  SqliteBudgetRepository,
} from '@/infrastructure/repositories';
import { useAnticipation } from '@/hooks/useAnticipation';

const repository = new SqliteBudgetRepository();

type BudgetFormErrors = Partial<Record<'categoryId' | 'amount', string>>;

export default function BudgetsScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const { currency, format, locale } = useCurrency();
  const { categories } = useDashboard();
  const { budgets, yearMonth, reload } = useAnticipation();
  const decimals = getCurrencyDecimals(currency);
  const expenseCategories = categories.filter((category) => category.type === 'EXPENSE');

  const [editing, setEditing] = useState<Budget | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<BudgetFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const errorBorder = { borderWidth: 1, borderColor: colors.errorText };

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  const clearError = (field: keyof BudgetFormErrors) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const openModal = (budget: Budget | null) => {
    setEditing(budget);
    setCategoryId(budget?.categoryId ?? expenseCategories[0]?.id ?? '');
    setAmount(
      budget ? format(budget.limitAmount, { showCurrency: false }) : ''
    );
    setErrors({});
    setIsModalVisible(true);
  };

  const handleSave = async () => {
    if (isSaving) return;
    const nextErrors: BudgetFormErrors = {};
    if (!categoryId.trim()) nextErrors.categoryId = t('budgetCategoryRequired');
    const parsed = parseAmountInput(amount, locale, decimals);
    if (!parsed.ok) {
      nextErrors.amount = t(getAmountInputErrorKey(parsed.error), {
        decimals,
        max: format(MAX_AMOUNT, { showCurrency: false }),
      });
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    if (!parsed.ok) return;

    setIsSaving(true);
    try {
      if (editing) {
        await repository.update(editing.id, { limitAmount: parsed.value });
      } else {
        await repository.create({
          categoryId,
          type: 'EXPENSE',
          yearMonth,
          limitAmount: parsed.value,
        });
      }
      setIsModalVisible(false);
      reload();
    } catch (error) {
      console.error('Error guardando el presupuesto:', error);
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('createTransactionError'),
        buttons: [{ text: t('accept') }],
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (budget: Budget) => {
    const confirmed = await appConfirm({
      title: t('deleteBudget'),
      message: categories.find((category) => category.id === budget.categoryId)?.name ?? '',
      confirmText: t('delete'),
      cancelText: t('cancel'),
      destructive: true,
    });
    if (!confirmed) return;

    await repository.delete(budget.id);
    reload();
  };

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <ScreenHeader
        title={t('budgets')}
        right={
          <IconButton
            icon={<Settings size={20} color={colors.text} strokeWidth={2.5} />}
            accessibilityLabel={t('customizeHome')}
            onPress={() => router.push('/settings/home')}
          />
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.introRow}>
          <Text style={[styles.intro, { color: colors.textLight }]}>
            {t('budgetsIntro')}
          </Text>
          <HelpButton
            title={t('helpAnticipationsTitle')}
            message={t('helpAnticipationsMessage')}
          />
        </View>

        <SectionLabel>{yearMonth}</SectionLabel>
        <Card style={styles.card}>
          {budgets.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textLight }]}>
              {t('noBudgets')}
            </Text>
          ) : (
            budgets.map((budget, index) => {
              const category = categories.find((item) => item.id === budget.categoryId);
              return (
                <View
                  key={budget.id}
                  style={[
                    styles.row,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.rowInfo}>
                    <Text style={[styles.rowLabel, { color: colors.text }]}>
                      {category?.name ?? budget.categoryId}
                    </Text>
                    <Text style={[styles.rowValue, { color: colors.textLight }]}>
                      {format(budget.limitAmount, { showCurrency: true })}
                    </Text>
                  </View>
                  <IconButton
                    icon={<Pencil size={18} color={colors.text} strokeWidth={2.2} />}
                    accessibilityLabel={t('editBudget')}
                    onPress={() => openModal(budget)}
                  />
                  <IconButton
                    icon={<Trash size={18} color={colors.errorText} strokeWidth={2.2} />}
                    accessibilityLabel={t('deleteBudget')}
                    onPress={() => handleDelete(budget)}
                  />
                </View>
              );
            })
          )}
        </Card>

        <Button
          title={t('newBudget')}
          onPress={() => openModal(null)}
          disabled={expenseCategories.length === 0}
        />
      </ScrollView>

      <BottomSheetModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        maxHeight="60%"
        bottomPaddingExtra={16}
      >
        <View style={styles.form}>
          <Text style={[styles.title, { color: colors.text }]}>
            {editing ? t('editBudget') : t('newBudget')}
          </Text>
          <SelectField
            label={t('category')}
            title={t('category')}
            emptyLabel={t('reminderNoCategory')}
            accessibilityLabel={`${t('category')}: ${
              expenseCategories.find((item) => item.id === categoryId)?.name ?? ''
            }`}
            options={expenseCategories.map((item) => ({
              id: item.id,
              name: item.name,
              color: item.color,
            }))}
            selectedId={categoryId}
            onSelect={(value) => {
              setCategoryId(value);
              clearError('categoryId');
            }}
            error={errors.categoryId}
            allowEmpty={false}
            showColor
            searchable
            searchPlaceholder={t('reminderSearch')}
            noResultsLabel={t('reminderNoCategoriesFound')}
          />
          <View>
            <Text style={[styles.formLabel, { color: colors.textLight }]}>
              {t('budgetLimit')} ({currency})
            </Text>
            <TextInput
              style={[
                styles.amountInput,
                {
                  color: colors.text,
                  backgroundColor: colors.inputBackground,
                },
                errors.amount ? errorBorder : null,
              ]}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={(value) => {
                setAmount(value);
                clearError('amount');
              }}
              placeholder={format(0, { showCurrency: false })}
              placeholderTextColor={colors.textLight}
            />
            <FieldError message={errors.amount} />
          </View>
          <Button
            title={t('accept')}
            onPress={() => void handleSave()}
            disabled={isSaving}
            loading={isSaving}
          />
        </View>
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 22, fontWeight: fontWeight.extraBold },
  intro: { fontSize: 13, flex: 1 },
  introRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  card: { paddingVertical: spacing.sm },
  empty: { fontSize: 13, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  rowInfo: { flex: 1 },
  rowLabel: { fontSize: 14, fontWeight: '700' },
  rowValue: { fontSize: 12 },
  form: { gap: spacing.md, paddingBottom: spacing.xl },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  amountInput: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 20,
    fontWeight: '700',
  },
});
