import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { LicenseCatalog } from '@/components/settings/LicenseCatalog';
import { spacing, useColors, useInsets } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

export default function ThirdPartyLicensesScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <View style={styles.topHeader}>
        <IconButton
          icon={<ChevronLeft size={22} color={colors.text} strokeWidth={2.2} />}
          accessibilityLabel={t('goBack')}
          onPress={() => router.back()}
        />

        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {t('thirdPartyLicenses')}
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      <LicenseCatalog />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    paddingBottom: 14,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginHorizontal: spacing.md,
  },
  headerSpacer: {
    width: 40,
  },
});
