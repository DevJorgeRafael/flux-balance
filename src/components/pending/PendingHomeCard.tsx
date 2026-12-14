import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Inbox from 'lucide-react-native/icons/inbox';
import { Card } from '@/components/ui/Card';
import { radius, spacing, useColors } from '@/components/ui/theme';
import { shouldShowPendingHomeCard } from '@/core/capture/pending-home-visibility';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useHomeCards } from '@/store/homeCardsStore';
import { usePendingCount } from '@/hooks/usePendingCount';

export function PendingHomeCard() {
  const colors = useColors();
  const { t } = useTranslation();
  const { isVisible } = useHomeCards();
  const { count, isLoading } = usePendingCount();

  if (!shouldShowPendingHomeCard({ isEnabled: isVisible('pendingMovements'), isLoading, count })) {
    return null;
  }

  return (
    <Card style={styles.card}>
      <Pressable
        onPress={() => router.push('/pending')}
        accessibilityRole="button"
        accessibilityLabel={t('pendingMovements')}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
          <Inbox size={18} color={colors.primaryText} strokeWidth={2.2} />
        </View>
        <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
          {t('pendingMovements')}
        </Text>
        <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
          <Text
            style={[styles.badgeText, { color: colors.primaryText }]}
            numberOfLines={1}
          >
            {t('pendingCountMany', { count })}
          </Text>
        </View>
        <ChevronRight size={17} color={colors.textLight} strokeWidth={2.4} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 64,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.7,
  },
});
