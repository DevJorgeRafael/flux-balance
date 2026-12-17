import { MAX_AMOUNT, MAX_REMINDER_TITLE_LENGTH, MAX_TRANSACTION_DESCRIPTION_LENGTH } from '@/core/constants/inputLimits';
import type { FormatAmountOptions } from '@/core/currency/useCurrency';
import type { TranslationKey } from '@/core/i18n/translations';
import { getAmountInputErrorKey } from '@/core/i18n/validationMessages';
import { parseReminderAmount } from '@/core/services/reminder-amount';
import {
  firstReminderOccurrence,
  isValidReminderDate,
  isValidReminderTime,
} from '@/core/services/reminder-schedule';
import { ReminderValidationError } from '@/infrastructure/repositories';
import type { ReminderFormErrors, ReminderFieldKey, ReminderFormValues } from './ReminderFormFields';

type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string;

export interface ReminderFormValidation {
  errors: ReminderFormErrors;
  amount: number | null;
}

export function validateReminderForm(
  values: ReminderFormValues,
  decimals: number,
  locale: string,
  format: (value: number, options?: FormatAmountOptions) => string,
  t: Translate,
  now: Date = new Date()
): ReminderFormValidation {
  const errors: ReminderFormErrors = {};
  const amountResult = parseReminderAmount(values.amount, locale, decimals);
  if (!amountResult.ok) {
    errors.amount = t(getAmountInputErrorKey(amountResult.error), {
      decimals,
      max: format(MAX_AMOUNT, { showCurrency: false }),
    });
  }

  const title = values.title.trim();
  if (!title) {
    errors.title = t('reminderTitleRequired');
  } else if (title.length > MAX_REMINDER_TITLE_LENGTH) {
    errors.title = t('reminderTitleTooLong', { max: MAX_REMINDER_TITLE_LENGTH });
  }
  if (values.description.trim().length > MAX_TRANSACTION_DESCRIPTION_LENGTH) {
    errors.description = t('reminderDescriptionTooLong', {
      max: MAX_TRANSACTION_DESCRIPTION_LENGTH,
    });
  }

  const validDate = isValidReminderDate(values.startDate);
  const validTime = isValidReminderTime(values.time);
  if (!validDate) errors.startDate = t('reminderDateInvalid');
  if (!validTime) errors.time = t('reminderTimeInvalid');
  if (validDate && validTime) {
    const first = firstReminderOccurrence({
      recurrence: values.recurrence,
      startDate: values.startDate,
      time: values.time,
    });
    if (first && first.getTime() <= now.getTime()) {
      errors.startDate = t('reminderDateInPast');
    }
  }

  return {
    errors,
    amount: amountResult.ok ? amountResult.value : null,
  };
}

export interface ReminderSaveError {
  field?: ReminderFieldKey;
  message: string;
}

export function getReminderSaveError(error: unknown, t: Translate): ReminderSaveError {
  if (!(error instanceof ReminderValidationError)) {
    return { message: t('errorSavingReminder') };
  }

  switch (error.code) {
    case 'TITLE_REQUIRED':
      return { field: 'title', message: t('reminderTitleRequired') };
    case 'TITLE_TOO_LONG':
      return {
        field: 'title',
        message: t('reminderTitleTooLong', { max: MAX_REMINDER_TITLE_LENGTH }),
      };
    case 'DESCRIPTION_TOO_LONG':
      return {
        field: 'description',
        message: t('reminderDescriptionTooLong', {
          max: MAX_TRANSACTION_DESCRIPTION_LENGTH,
        }),
      };
    case 'AMOUNT_INVALID':
      return { field: 'amount', message: t('reminderAmountInvalid') };
    case 'TIME_INVALID':
      return { field: 'time', message: t('reminderTimeInvalid') };
    case 'START_DATE_INVALID':
      return { field: 'startDate', message: t('reminderDateInvalid') };
    case 'START_DATE_IN_PAST':
      return { field: 'startDate', message: t('reminderDateInPast') };
    case 'ACCOUNT_NOT_FOUND':
      return { field: 'accountId', message: t('reminderAccountNotFound') };
    case 'CATEGORY_NOT_FOUND':
      return { field: 'categoryId', message: t('reminderCategoryNotFound') };
    default:
      return { message: t('errorSavingReminder') };
  }
}

export function hasReminderFormErrors(errors: ReminderFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
