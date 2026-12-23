import React, { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import { Button } from '@/components/ui/atoms/Button';
import { FieldError } from '@/components/ui/FieldError';
import { DatePicker } from '@/components/ui/organisms/DatePicker';
import { radius, useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import { isTodayLocalDateKey } from '@/core/services/transactionDate';
import {
  localDateFromReminderDate,
  reminderDateFromLocalDate,
} from '@/core/services/reminder-schedule';

interface TransactionDateFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function TransactionDateField({ value, onChange, error }: TransactionDateFieldProps) {
  const colors = useColors();
  const { language, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [draftDate, setDraftDate] = useState(() => localDateFromReminderDate(value) ?? new Date());

  const toggle = () => {
    Keyboard.dismiss();
    setDraftDate(localDateFromReminderDate(value) ?? new Date());
    setIsOpen((open) => !open);
  };

  const confirm = () => {
    onChange(reminderDateFromLocalDate(draftDate));
    setIsOpen(false);
  };

  const parsed = localDateFromReminderDate(value) ?? new Date();
  const locale = language === 'es' ? 'es' : 'en';
  const label = isTodayLocalDateKey(value)
    ? t('today')
    : new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(parsed);

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textLight }]}>{t('date')}</Text>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={`${t('date')}: ${label}`}
        accessibilityHint={t('selectDate')}
        accessibilityState={{ expanded: isOpen }}
        style={({ pressed }) => [
          styles.fieldRow,
          { backgroundColor: colors.inputBackground },
          error ? { borderWidth: 1, borderColor: colors.errorText } : null,
          pressed && styles.pressed,
        ]}
      >
        <CalendarDays size={18} color={colors.textLight} strokeWidth={2.2} />
        <Text style={[styles.fieldText, { color: colors.text }]}>{label}</Text>
      </Pressable>

      <FieldError message={error} />

      {isOpen && (
        <View
          style={[
            styles.pickerWrap,
            { backgroundColor: colors.surfaceRaised, borderColor: colors.border },
          ]}
        >
          <DatePicker
            value={draftDate}
            onChange={setDraftDate}
            firstDayOfWeek={language === 'es' ? 1 : 0}
          />
          <Button title={t('done')} onPress={confirm} style={styles.confirmButton} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginTop: 14,
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  fieldRow: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fieldText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
  pickerWrap: {
    marginTop: 10,
    padding: 12,
    borderRadius: radius.card,
    borderWidth: 1,
  },
  confirmButton: {
    marginTop: 12,
  },
});
