import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Check from 'lucide-react-native/icons/check';
import Trash from 'lucide-react-native/icons/trash';
import { Button } from '@/components/ui/atoms/Button';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { Card } from '@/components/ui/Card';
import { useColors, spacing } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { CapturedMovement } from '@/core/models/capturedMovement';
import { PendingTransactionRow } from './PendingTransactionRow';

interface PendingTransactionListProps {
  movements: readonly CapturedMovement[];
  hasMore: boolean;
  onConfirm: (movement: CapturedMovement) => void;
  onDiscard: (movement: CapturedMovement) => void;
  onLoadMore: () => void;
}

export function PendingTransactionList({
  movements,
  hasMore,
  onConfirm,
  onDiscard,
  onLoadMore,
}: PendingTransactionListProps) {
  const colors = useColors();
  const { t } = useTranslation();

  if (movements.length === 0) {
    return (
      <Card style={styles.emptyCard}>
        <Text style={[styles.emptyHint, { color: colors.textLight }]}>
          {t('pendingEmptyHint')}
        </Text>
      </Card>
    );
  }

  return (
    <>
      <Card style={styles.card}>
        {movements.map((movement, index) => (
          <View key={movement.id}>
            {index > 0 ? (
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${movement.description ?? t('pendingMovements')}: ${t('confirmPending')}`}
              onPress={() => onConfirm(movement)}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              <PendingTransactionRow movement={movement} />
              <View style={styles.actions}>
                <IconButton
                  icon={<Check size={20} color={colors.successText} strokeWidth={2.4} />}
                  accessibilityLabel={t('confirmPending')}
                  onPress={(event) => {
                    event.stopPropagation();
                    onConfirm(movement);
                  }}
                />
                <IconButton
                  icon={<Trash size={20} color={colors.errorText} strokeWidth={2.4} />}
                  accessibilityLabel={t('discardPending')}
                  onPress={(event) => {
                    event.stopPropagation();
                    onDiscard(movement);
                  }}
                />
              </View>
            </Pressable>
          </View>
        ))}
      </Card>
      {hasMore ? (
        <Button
          title={t('moreMovements')}
          variant="secondary"
          onPress={onLoadMore}
          style={styles.loadMore}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.lg },
  emptyCard: { marginBottom: spacing.lg, padding: spacing.lg },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  divider: { height: StyleSheet.hairlineWidth },
  actions: { flexDirection: 'row', gap: spacing.xxs },
  pressed: { opacity: 0.7 },
  empty: { fontSize: 15, fontWeight: '700' },
  hint: { fontSize: 13, marginTop: spacing.xs },
  emptyHint: { fontSize: 14, lineHeight: 20 },
  loadMore: { marginBottom: spacing.lg },
});
