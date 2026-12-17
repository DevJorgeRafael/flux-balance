import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import CreditCard from 'lucide-react-native/icons/credit-card';
import Plus from 'lucide-react-native/icons/plus';
import { FieldError } from '@/components/ui/FieldError';
import { OptionChips } from '@/components/ui/OptionChips';
import { SelectField } from '@/components/ui/SelectField';
import { startAccountCreationFromTransaction } from '@/components/dashboard/accountCreationHandoff';
import { AccountSelectField } from '@/components/transactions/AccountSelectField';
import { CategorySelectField } from '@/components/transactions/CategorySelectField';
import { TransactionDateField } from '@/components/transactions/TransactionDateField';
import { SegmentedTypeControl } from '@/components/ui/SegmentedTypeControl';
import { fontSize, fontWeight, radius, spacing, useColors } from '@/components/ui/theme';
import { MAX_ACCOUNT_CHIPS } from '@/core/constants/formOptions';
import { MAX_TRANSACTION_DESCRIPTION_LENGTH } from '@/core/constants/inputLimits';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { Category } from '@/core/models/category';
import type { TransactionType } from '@/core/models/transaction';
import {
  resolveTransactionFormSelection,
  type TransactionAccountOption,
  type TransactionFormErrors,
  type TransactionFormField,
  type TransactionFormValues,
} from './transactionFormState';

interface TransactionFormFieldsProps {
  values: TransactionFormValues;
  errors?: TransactionFormErrors;
  onChange: (field: TransactionFormField, value: string) => void;
  onDateChange: (value: string) => void;
  onTypeChange: (type: TransactionType) => void;
  accounts: TransactionAccountOption[];
  categories: Category[];
  autoFocusAmount?: boolean;
  fallbackToFirstCategory?: boolean;
  allowEmptyCategory?: boolean;
  categoryEmptyLabel?: string;
  hideTypeControl?: boolean;
  allowTransfer?: boolean;
  hideDateField?: boolean;
  allowAccountCreation?: boolean;
}

export function TransactionFormFields({
  values,
  errors,
  onChange,
  onDateChange,
  onTypeChange,
  accounts,
  categories,
  autoFocusAmount = true,
  fallbackToFirstCategory = true,
  allowEmptyCategory = false,
  categoryEmptyLabel,
  hideTypeControl = false,
  allowTransfer = true,
  hideDateField = false,
  allowAccountCreation = false,
}: TransactionFormFieldsProps) {
  const colors = useColors();
  const { currency, format } = useCurrency();
  const { t } = useTranslation();
  const selection = resolveTransactionFormSelection(values, accounts, categories, {
    fallbackToFirstCategory,
  });
  const useAccountChips = accounts.length <= MAX_ACCOUNT_CHIPS;

  return (
    <>
      {!hideTypeControl ? (
        <SegmentedTypeControl
          value={values.type}
          expandOnSelect
          options={[
            {
              value: 'INCOME',
              label: t('addIncome'),
              color: colors.successSoft,
              textColor: colors.successText,
            },
            {
              value: 'EXPENSE',
              label: t('addExpense'),
              color: colors.expenseSoft,
              textColor: colors.expenseText,
            },
            ...(allowTransfer
              ? [
                  {
                    value: 'TRANSFER' as const,
                    label: t('transfer'),
                    shortLabel: t('transferShort'),
                    expandedLabel: t('transfer'),
                    color: colors.primarySoft,
                    textColor: colors.primaryText,
                  },
                ]
              : []),
          ]}
          onChange={onTypeChange}
        />
      ) : null}

      {!hideDateField ? (
        <TransactionDateField value={values.date} onChange={onDateChange} error={errors?.date} />
      ) : null}

      <Text style={[styles.formLabel, { color: colors.textLight }]}>
        {t('amount', { currency })}
      </Text>
      <TextInput
        style={[
          styles.largeAmountInput,
          {
            color: colors.text,
            backgroundColor: colors.inputBackground,
            borderColor: errors?.amount ? colors.errorText : colors.border,
          },
        ]}
        placeholder={format(0, { showCurrency: false })}
        placeholderTextColor={colors.textLight}
        keyboardType="decimal-pad"
        value={values.amount}
        onChangeText={(value) => onChange('amount', value)}
        autoFocus={autoFocusAmount}
      />
      <FieldError message={errors?.amount} />

      <Text style={[styles.formLabel, { color: colors.textLight, marginTop: 14 }]}>
        {t('description')}
      </Text>
      <TextInput
        style={[
          styles.standardInput,
          {
            color: colors.text,
            backgroundColor: colors.inputBackground,
          },
          errors?.description ? { borderWidth: 1, borderColor: colors.errorText } : null,
        ]}
        placeholder={t('descriptionPlaceholder')}
        placeholderTextColor={colors.textLight}
        value={values.description}
        onChangeText={(value) => onChange('description', value)}
        maxLength={MAX_TRANSACTION_DESCRIPTION_LENGTH}
      />
      <FieldError message={errors?.description} />

      {accounts.length === 0 && allowAccountCreation ? (
        <View style={[styles.accountEmpty, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
          <View style={[styles.accountEmptyIcon, { backgroundColor: colors.primarySoft }]}>
            <CreditCard size={20} color={colors.primaryText} strokeWidth={2} />
          </View>
          <View style={styles.accountEmptyText}>
            <Text style={[styles.accountEmptyTitle, { color: colors.text }]}>
              {t('noAccounts')}
            </Text>
            <Text style={[styles.accountEmptyHint, { color: colors.textLight }]}>
              {t('noAccountsHint')}
            </Text>
          </View>
          <Pressable
            onPress={() => startAccountCreationFromTransaction('first')}
            accessibilityRole="button"
            accessibilityLabel={t('createFirstAccount')}
            style={({ pressed }) => [
              styles.accountEmptyAction,
              pressed && styles.pressed,
            ]}
          >
            <Plus size={17} color={colors.primaryText} strokeWidth={2.4} />
            <Text style={[styles.accountEmptyActionText, { color: colors.primaryText }]}>
              {t('createFirstAccount')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {accounts.length > 0 &&
        (useAccountChips ? (
          <View>
            <Text
              style={[
                styles.formLabel,
                styles.fieldLabel,
                { color: colors.textLight },
              ]}
            >
              {values.type === 'TRANSFER' ? t('sourceAccount') : t('destinationAccount')}
            </Text>
            <OptionChips
              options={accounts.map((account) => ({
                id: account.id,
                label: account.name,
              }))}
              selectedId={selection.effectiveAccountId}
              onSelect={(id) => onChange('accountId', id)}
              error={errors?.accountId}
            />
          </View>
        ) : allowAccountCreation ? (
          <AccountSelectField
            compact
            target="source"
            label={values.type === 'TRANSFER' ? t('sourceAccount') : t('destinationAccount')}
            title={t('account')}
            emptyLabel={t('reminderNoAccount')}
            accessibilityLabel={`${t('account')}: ${
              selection.selectedAccount?.name ?? t('reminderNoAccount')
            }`}
            options={accounts}
            selectedId={selection.effectiveAccountId}
            onSelect={(id) => onChange('accountId', id)}
            allowEmpty={false}
            error={errors?.accountId}
          />
        ) : (
          <SelectField
            compact
            label={values.type === 'TRANSFER' ? t('sourceAccount') : t('destinationAccount')}
            title={t('account')}
            emptyLabel={t('reminderNoAccount')}
            accessibilityLabel={`${t('account')}: ${
              selection.selectedAccount?.name ?? t('reminderNoAccount')
            }`}
            options={accounts}
            selectedId={selection.effectiveAccountId}
            onSelect={(id) => onChange('accountId', id)}
            allowEmpty={false}
            error={errors?.accountId}
          />
        ))}

      <View style={styles.fieldReveal}>
        {values.type === 'TRANSFER' && accounts.length > 0 ? (
          <View>
            {useAccountChips ? (
              <View style={styles.fieldLabel}>
                <Text style={[styles.formLabel, { color: colors.textLight }]}>
                  {t('destinationAccount')}
                </Text>
                {accounts.length < 2 && allowAccountCreation ? (
                  <View style={styles.destinationAction}>
                    <Text style={[styles.destinationHint, { color: colors.textLight }]}>
                      {t('transferSecondAccountHint')}
                    </Text>
                    <Pressable
                      onPress={() => startAccountCreationFromTransaction('destination')}
                      accessibilityRole="button"
                      accessibilityLabel={t('newAccount')}
                      style={({ pressed }) => [
                        styles.destinationActionButton,
                        { backgroundColor: colors.inputBackground, borderColor: colors.border },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Plus size={18} color={colors.primaryText} strokeWidth={2.4} />
                      <Text style={[styles.destinationActionText, { color: colors.primaryText }]}>
                        {t('newAccount')}
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <OptionChips
                    options={accounts
                      .filter((account) => account.id !== selection.effectiveAccountId)
                      .map((account) => ({ id: account.id, label: account.name }))}
                    selectedId={values.destinationAccountId}
                    onSelect={(id) => onChange('destinationAccountId', id)}
                  />
                )}
                <FieldError message={errors?.destinationAccountId} />
              </View>
            ) : allowAccountCreation ? (
              <AccountSelectField
                compact
                target="destination"
                label={t('destinationAccount')}
                title={t('account')}
                emptyLabel={t('reminderNoAccount')}
                accessibilityLabel={`${t('destinationAccount')}: ${
                  accounts.find((account) => account.id === values.destinationAccountId)?.name ??
                  t('reminderNoAccount')
                }`}
                options={accounts.filter(
                  (account) => account.id !== selection.effectiveAccountId
                )}
                selectedId={values.destinationAccountId}
                onSelect={(id) => onChange('destinationAccountId', id)}
                allowEmpty={false}
                error={errors?.destinationAccountId}
              />
            ) : (
              <SelectField
                compact
                label={t('destinationAccount')}
                title={t('account')}
                emptyLabel={t('reminderNoAccount')}
                accessibilityLabel={`${t('destinationAccount')}: ${
                  accounts.find((account) => account.id === values.destinationAccountId)?.name ??
                  t('reminderNoAccount')
                }`}
                options={accounts.filter(
                  (account) => account.id !== selection.effectiveAccountId
                )}
                selectedId={values.destinationAccountId}
                onSelect={(id) => onChange('destinationAccountId', id)}
                allowEmpty={false}
                error={errors?.destinationAccountId}
              />
            )}
          </View>
        ) : null}

        {values.type !== 'TRANSFER' && selection.typeCategories.length > 0 ? (
          <View>
            <CategorySelectField
              compact
              type={values.type}
              label={t('category')}
              title={t('category')}
              emptyLabel={categoryEmptyLabel ?? t('reminderNoCategory')}
              accessibilityLabel={`${t('category')}: ${
                selection.selectedCategory?.name ??
                categoryEmptyLabel ??
                t('reminderNoCategory')
              }`}
              options={selection.typeCategories.map((category) => ({
                id: category.id,
                name: category.name,
                color: category.color,
              }))}
              selectedId={selection.activeCategoryId}
              onSelect={(id) => onChange('categoryId', id)}
              allowEmpty={allowEmptyCategory}
              error={errors?.categoryId}
              showColor
              searchable
              searchPlaceholder={t('reminderSearch')}
              noResultsLabel={t('reminderNoCategoriesFound')}
            />
          </View>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  fieldLabel: {
    marginTop: 18,
  },
  fieldReveal: {
    overflow: 'hidden',
  },
  largeAmountInput: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  standardInput: {
    minHeight: 52,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  accountEmpty: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginTop: 18,
    gap: 12,
  },
  accountEmptyIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountEmptyText: {
    gap: 4,
  },
  accountEmptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  accountEmptyHint: {
    fontSize: 13,
    lineHeight: 18,
  },
  accountEmptyAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  accountEmptyActionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  destinationAction: {
    gap: 8,
  },
  destinationHint: {
    fontSize: 13,
    lineHeight: 18,
  },
  destinationActionButton: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  destinationActionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
});
