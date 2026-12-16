import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { fontWeight, spacing, useColors, useInsets } from '@/components/ui/theme';
import { Card } from '@/components/ui/Card';
import { CURRENCIES } from '@/core/constants/currencies';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';

export default function CurrencySelectorScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { language, t } = useTranslation();
  const { currency, setCurrency } = useCurrency();

  const handleSelect = (code: string) => {
    setCurrency(code);
    router.back();
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t('currency')} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.infoText, { color: colors.textLight }]}>
          {t('currencyInfo')}
        </Text>

        <Card>
          {CURRENCIES.map((option) => {
            const isSelected = option.code === currency;

            return (
              <Pressable
                key={option.code}
                onPress={() => handleSelect(option.code)}
                accessibilityRole="button"
                accessibilityLabel={option.code}
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <Text style={[styles.code, { color: colors.text }]}>{option.code}</Text>

                <Text style={[styles.name, { color: colors.textLight }]} numberOfLines={1}>
                  {language === 'es' ? option.nameEs : option.nameEn}
                </Text>

                {isSelected ? (
                  <Check size={20} color={colors.primary} strokeWidth={2.8} />
                ) : (
                  <View style={styles.checkSpacer} />
                )}
              </Pressable>
            );
          })}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: spacing.md,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 19,
  },
  list: {},
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  code: {
    width: 52,
    fontSize: 15,
    fontWeight: fontWeight.extraBold,
    letterSpacing: -0.2,
  },
  name: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  checkSpacer: {
    width: 20,
    height: 20,
  },
  pressed: {
    opacity: 0.7,
  },
});
