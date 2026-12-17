import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/ui/atoms/Button';
import { Card } from '@/components/ui/Card';
import { FieldError } from '@/components/ui/FieldError';
import { HelpButton } from '@/components/ui/HelpButton';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { spacing, useColors, useInsets } from '@/components/ui/theme';
import { getCurrencyDecimals } from '@/core/constants/currencies';
import {
  MAX_AMOUNT,
  MAX_ANNUAL_RATE_PERCENT,
  MAX_SIMULATION_MONTHS,
} from '@/core/constants/inputLimits';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import { getAmountInputErrorKey } from '@/core/i18n/validationMessages';
import { simulateSavings } from '@/core/services/financial-twin';
import { parseAmountInput } from '@/core/utils/money';

type SimulatorField = 'initial' | 'monthly' | 'rate' | 'months' | 'form';
type SimulatorErrors = Partial<Record<SimulatorField, string>>;

export default function SimulatorScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const { currency, format, locale } = useCurrency();
  const decimals = getCurrencyDecimals(currency);
  const [initial, setInitial] = useState('0');
  const [monthly, setMonthly] = useState('');
  const [rate, setRate] = useState('');
  const [months, setMonths] = useState('12');
  const [errors, setErrors] = useState<SimulatorErrors>({});
  const [result, setResult] = useState<ReturnType<typeof simulateSavings> | null>(null);

  const clearError = (...fields: SimulatorField[]) => {
    setErrors((current) => {
      if (!fields.some((field) => current[field])) return current;
      const next = { ...current };
      fields.forEach((field) => delete next[field]);
      return next;
    });
  };

  const updateField = (
    field: Exclude<SimulatorField, 'form'>,
    setter: (value: string) => void
  ) => (value: string) => {
    setter(value);
    if (field === 'initial' || field === 'monthly') {
      clearError(field, 'form');
    } else {
      clearError(field);
    }
  };

  const handleCalculate = () => {
    const nextErrors: SimulatorErrors = {};
    const parsedInitial = parseAmountInput(
      initial.trim() === '' ? '0' : initial,
      locale,
      decimals,
      { allowZero: true }
    );
    if (!parsedInitial.ok) {
      nextErrors.initial = t(getAmountInputErrorKey(parsedInitial.error), {
        decimals,
        max: format(MAX_AMOUNT, { showCurrency: false }),
      });
    }
    const parsedMonthly = parseAmountInput(
      monthly.trim() === '' ? '0' : monthly,
      locale,
      decimals,
      { allowZero: true }
    );
    if (!parsedMonthly.ok) {
      nextErrors.monthly = t(getAmountInputErrorKey(parsedMonthly.error), {
        decimals,
        max: format(MAX_AMOUNT, { showCurrency: false }),
      });
    }
    const parsedRate =
      rate.trim() === '' ? 0 : Number(rate.trim().replace(',', '.'));
    if (
      !Number.isFinite(parsedRate) ||
      parsedRate < 0 ||
      parsedRate > MAX_ANNUAL_RATE_PERCENT
    ) {
      nextErrors.rate = t('simulatorRateInvalid', {
        max: MAX_ANNUAL_RATE_PERCENT,
      });
    }
    const parsedMonths =
      months.trim() === '' ? NaN : Number(months.trim().replace(',', '.'));
    if (
      !Number.isInteger(parsedMonths) ||
      parsedMonths < 1 ||
      parsedMonths > MAX_SIMULATION_MONTHS
    ) {
      nextErrors.months = t('simulatorMonthsInvalid', {
        max: MAX_SIMULATION_MONTHS,
      });
    }
    if (
      parsedInitial.ok &&
      parsedMonthly.ok &&
      parsedInitial.value === 0 &&
      parsedMonthly.value === 0
    ) {
      nextErrors.form = t('simulatorAmountRequired');
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    if (!parsedInitial.ok || !parsedMonthly.ok) return;
    setErrors({});
    setResult(
      simulateSavings({
        initialBalance: parsedInitial.value,
        monthlyContribution: parsedMonthly.value,
        annualRate: parsedRate / 100,
        months: parsedMonths,
      })
    );
  };

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <ScreenHeader title={t('simulator')} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.intro, { color: colors.textLight }]}>
          {t('simulatorIntro')}
        </Text>

        <FormField
          label={`${t('simulatorInitial')} (${currency})`}
          value={initial}
          onChange={updateField('initial', setInitial)}
          placeholder="0"
          error={errors.initial}
        />
        <FormField
          label={`${t('simulatorMonthly')} (${currency})`}
          value={monthly}
          onChange={updateField('monthly', setMonthly)}
          placeholder="100"
          error={errors.monthly}
        />
        <FormField
          label={t('simulatorRate')}
          value={rate}
          onChange={updateField('rate', setRate)}
          placeholder="5"
          help={{ title: t('helpTnaTitle'), message: t('helpTnaMessage') }}
          error={errors.rate}
        />
        <FormField
          label={t('simulatorMonths')}
          value={months}
          onChange={updateField('months', setMonths)}
          placeholder="12"
          error={errors.months}
          keyboardType="number-pad"
        />

        <FieldError message={errors.form} style={styles.formError} />
        <Button title={t('simulatorCalculate')} onPress={handleCalculate} />

        {result ? (
          <Card style={styles.resultCard}>
            <Text style={[styles.resultTitle, { color: colors.text }]}>
              {t('simulatorResult')}
            </Text>
            <ResultRow
              label={t('simulatorFinal')}
              value={format(result.finalBalance, { showCurrency: true })}
            />
            <ResultRow
              label={t('simulatorContributed')}
              value={format(result.totalContributed, { showCurrency: true })}
            />
            <ResultRow
              label={t('simulatorInterest')}
              value={format(result.totalInterest, { showCurrency: true })}
            />
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}

function FormField({
  label,
  value,
  onChange,
  placeholder,
  help,
  error,
  keyboardType = 'decimal-pad',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  help?: { title: string; message: string };
  error?: string;
  keyboardType?: 'decimal-pad' | 'number-pad';
}) {
  const colors = useColors();
  return (
    <View style={styles.fieldGroup}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.textLight }]}>{label}</Text>
        {help ? <HelpButton title={help.title} message={help.message} /> : null}
      </View>
      <TextInput
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.inputBackground },
          error ? { borderWidth: 1, borderColor: colors.errorText } : null,
        ]}
        keyboardType={keyboardType}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textLight}
      />
      <FieldError message={error} />
    </View>
  );
}

function ResultRow({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={styles.resultRow}>
      <Text style={[styles.resultLabel, { color: colors.textLight }]}>{label}</Text>
      <Text style={[styles.resultValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md },
  intro: { fontSize: 13 },
  fieldGroup: {},
  labelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  formError: { marginBottom: spacing.sm },
  label: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  input: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  resultCard: { padding: spacing.md, gap: spacing.sm },
  resultTitle: { fontSize: 16, fontWeight: '800', marginBottom: spacing.sm },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultLabel: { fontSize: 13 },
  resultValue: { fontSize: 14, fontWeight: '800' },
});
