import React from 'react';
import { StyleSheet } from 'react-native';
import Eye from 'lucide-react-native/icons/eye';
import Sparkles from 'lucide-react-native/icons/sparkles';
import { Card } from '@/components/ui/Card';
import { spacing } from '@/components/ui/theme';
import { IS_DEVELOPMENT_MODE } from '@/core/constants/environment';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useDashboard } from '@/context/DashboardContext';
import { useUiPreviewStore } from '@/store/uiPreviewStore';
import { SectionLabel } from './SectionLabel';
import { SettingsRow } from './SettingsRow';

export function DeveloperSection() {
  const { t } = useTranslation();
  const { handleSeedDemoData } = useDashboard();
  const showSkeleton = useUiPreviewStore((state) => state.showDashboardSkeleton);
  const setShowSkeleton = useUiPreviewStore(
    (state) => state.setShowDashboardSkeleton
  );

  if (!IS_DEVELOPMENT_MODE) return null;

  return (
    <>
      <SectionLabel>{t('developerMode')}</SectionLabel>
      <Card style={styles.card}>
        <SettingsRow
          icon={Sparkles}
          label={t('demoMode')}
          onPress={() => void handleSeedDemoData()}
        />
        <SettingsRow
          icon={Eye}
          label={t('demoShimmer')}
          value={t(showSkeleton ? 'demoShimmerOn' : 'demoShimmerOff')}
          isLast
          onPress={() => setShowSkeleton(!showSkeleton)}
        />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.lg,
  },
});
