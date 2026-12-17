import { MAX_AMOUNT, MAX_TRANSACTION_DESCRIPTION_LENGTH } from '@/core/constants/inputLimits';
import type { FormatAmountOptions } from '@/core/currency/useCurrency';
import type { TranslationKey } from '@/core/i18n/translations';
import { getAmountInputErrorKey } from '@/core/i18n/validationMessages';
import type { Category } from '@/core/models/category';
import { validateTransferInput } from '@/core/services/transfer';
import { parseAmountInput } from '@/core/utils/money';
import { parseLedgerDate } from '@/core/utils/ledger-date';
import {
  resolveTransactionFormSelection,
  type TransactionAccountOption,
  type TransactionFormErrors,
  type TransactionFormValues,
  type TransactionFormSelection,
} from './transactionFormState';

interface ValidateTransactionFormOptions {
  values: TransactionFormValues;
  accounts: TransactionAccountOption[];
  categories: Category[];
  decimals: number;
  locale: string;
  format: (value: number, options?: FormatAmountOptions) => string;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

export interface TransactionFormValidation {
  errors: TransactionFormErrors;
  amount: number | null;
  selection: TransactionFormSelection;
}

export function validateTransactionForm({
  values,
  accounts,
  categories,
  decimals,
  locale,
  format,
  t,
}: ValidateTransactionFormOptions): TransactionFormValidation {
  const errors: TransactionFormErrors = {};
  const amountResult = parseAmountInput(values.amount, locale, decimals);
  const max = format(MAX_AMOUNT, { showCurrency: false });

  if (!amountResult.ok) {
    errors.amount = t(getAmountInputErrorKey(amountResult.error), { decimals, max });
  }

  const selection = resolveTransactionFormSelection(values, accounts, categories);
  if (!selection.effectiveAccountId) {
    errors.accountId = t('noAccountsForMovement');
  }
  if (!parseLedgerDate(values.date)) {
    errors.date = t('transactionDateInvalid');
  }
  if (values.description.trim().length > MAX_TRANSACTION_DESCRIPTION_LENGTH) {
    errors.description = t('transactionDescriptionTooLong', {
      max: MAX_TRANSACTION_DESCRIPTION_LENGTH,
    });
  }

  if (values.type === 'TRANSFER' && selection.effectiveAccountId) {
    const transferError = validateTransferInput({
      sourceAccountId: selection.effectiveAccountId,
      destinationAccountId: values.destinationAccountId,
      amount: amountResult.ok ? amountResult.value : 0,
      date: values.date,
      description: values.description,
    });
    if (transferError === 'invalidAccounts') {
      errors.destinationAccountId = t('transferInvalidAccounts');
    } else if (transferError === 'invalidAmount' && amountResult.ok) {
      errors.amount = t('transferInvalidAmount');
    }
  }

  return {
    errors,
    amount: amountResult.ok ? amountResult.value : null,
    selection,
  };
}

export function hasTransactionFormErrors(errors: TransactionFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
