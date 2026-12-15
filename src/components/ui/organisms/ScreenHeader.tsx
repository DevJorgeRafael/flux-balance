import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { IconButton } from '../atoms/IconButton';
import { fontSize, fontWeight, spacing, useColors } from '../theme';
import { useTranslation } from '@/core/i18n/useTranslation';

interface ScreenHeaderProps {
  title: string;
  right?: React.ReactNode;
  onBack?: () => void;
}

export function ScreenHeader({ title, right, onBack = () => router.back() }: ScreenHeaderProps) {
  const colors = useColors();
  const { t } = useTranslation();

  return (
    <View style={styles.header}>
      <IconButton
        icon={<ChevronLeft size={22} color={colors.text} strokeWidth={2.2} />}
        accessibilityLabel={t('goBack')}
        onPress={onBack}
      />
      <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.extraBold,
    letterSpacing: -0.3,
    textAlign: 'center',
    marginHorizontal: spacing.md,
  },
  right: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
