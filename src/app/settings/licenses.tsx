import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LicenseCatalog } from '@/components/settings/LicenseCatalog';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { useColors, useInsets } from '@/components/ui/theme';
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
      <ScreenHeader title={t('thirdPartyLicenses')} />

      <LicenseCatalog />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
