import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Calendar from 'lucide-react-native/icons/calendar';
import CreditCard from 'lucide-react-native/icons/credit-card';
import TrendingUp from 'lucide-react-native/icons/trending-up';
import { Card } from '@/components/ui/Card';
import { fontSize, fontWeight, spacing, useColors } from '@/components/ui/theme';
import type { AccountType } from '@/core/models/account';
import { useTranslation } from '@/core/i18n/useTranslation';

interface AccountTypeSelectorProps {
  value: AccountType;
  onChange: (type: AccountType) => void;
}

export function AccountTypeSelector({ value, onChange }: AccountTypeSelectorProps) {
  const colors = useColors();
  const { t } = useTranslation();

  return (
    <>
      <Text style={[styles.formLabel, { color: colors.textLight }]}>
        {t('accountType')}
      </Text>
      <View style={styles.row}>
        <Card
          backgroundColor={value === 'CHECKING' ? colors.primarySoft : colors.surfaceMuted}
          borderColor={value === 'CHECKING' ? colors.primary : colors.border}
          borderWidth={1.5}
          style={styles.option}
          onPress={() => onChange('CHECKING')}
          accessibilityLabel={`${t('checking')}, ${t('operations')}`}
          accessibilityState={{ selected: value === 'CHECKING' }}
        >
          <CreditCard size={18} color={value === 'CHECKING' ? colors.primaryText : colors.textLight} />
          <Text style={[styles.optionTitle, { color: value === 'CHECKING' ? colors.primaryText : colors.text }]}>
            {t('checking')}
          </Text>
          <Text style={[styles.optionDesc, { color: colors.textLight }]}>{t('operations')}</Text>
        </Card>

        <Card
          backgroundColor={value === 'FLEXIBLE_SAVINGS' ? colors.primarySoft : colors.surfaceMuted}
          borderColor={value === 'FLEXIBLE_SAVINGS' ? colors.primary : colors.border}
          borderWidth={1.5}
          style={styles.option}
          onPress={() => onChange('FLEXIBLE_SAVINGS')}
          accessibilityLabel={`${t('flexible')}, ${t('returnLabel')}`}
          accessibilityState={{ selected: value === 'FLEXIBLE_SAVINGS' }}
        >
          <TrendingUp size={18} color={value === 'FLEXIBLE_SAVINGS' ? colors.primaryText : colors.textLight} />
          <Text style={[styles.optionTitle, { color: value === 'FLEXIBLE_SAVINGS' ? colors.primaryText : colors.text }]}>
            {t('flexible')}
          </Text>
          <Text style={[styles.optionDesc, { color: colors.textLight }]}>{t('returnLabel')}</Text>
        </Card>

        <Card
          backgroundColor={value === 'FIXED_TERM' ? colors.warningSoft : colors.surfaceMuted}
          borderColor={value === 'FIXED_TERM' ? colors.warning : colors.border}
          borderWidth={1.5}
          style={styles.option}
          onPress={() => onChange('FIXED_TERM')}
          accessibilityLabel={`${t('fixedTerm')}, ${t('atTerm')}`}
          accessibilityState={{ selected: value === 'FIXED_TERM' }}
        >
          <Calendar size={18} color={value === 'FIXED_TERM' ? colors.warningText : colors.textLight} />
          <Text style={[styles.optionTitle, { color: value === 'FIXED_TERM' ? colors.warningText : colors.text }]}>
            {t('fixedTerm')}
          </Text>
          <Text style={[styles.optionDesc, { color: colors.textLight }]}>{t('atTerm')}</Text>
        </Card>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  formLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  option: {
    flex: 1,
    minHeight: spacing.xxxl * 3,
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  optionTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.extraBold,
  },
  optionDesc: {
    fontSize: fontSize.xs,
  },
});
