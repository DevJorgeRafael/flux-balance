import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

interface ReminderScreenHeaderProps {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
}

export function ReminderScreenHeader({
  title,
  onBack,
  right,
}: ReminderScreenHeaderProps) {
  const colors = useColors();
  const { t } = useTranslation();

  return (
    <View style={styles.topHeader}>
      <IconButton
        icon={<ChevronLeft size={22} color={colors.text} strokeWidth={2.2} />}
        accessibilityLabel={t('goBack')}
        onPress={onBack}
      />

      {right ? <View style={styles.headerAction}>{right}</View> : null}

      <View style={styles.titleLayer} pointerEvents="none">
        <Text
          style={[styles.headerTitle, { color: colors.text }]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 14,
  },
  titleLayer: {
    position: 'absolute',
    top: 12,
    right: 24,
    bottom: 14,
    left: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  headerTitle: {
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerAction: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
