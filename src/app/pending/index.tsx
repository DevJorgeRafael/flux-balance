import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { appConfirm } from '@/components/ui/alert/appAlert';
import { Card } from '@/components/ui/Card';
import { BottomFade } from '@/components/ui/BottomFade';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { useColors, useInsets, spacing } from '@/components/ui/theme';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';
import { ConfirmPendingSheet } from '@/components/pending/ConfirmPendingSheet';
import { PendingTransactionList } from '@/components/pending/PendingTransactionList';
import { shouldRefreshPending } from '@/core/capture/pending-refresh';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { CapturedMovement } from '@/core/models/capturedMovement';
import { SqliteCapturedTransactionRepository } from '@/infrastructure/repositories';
import { useBankCaptureStore } from '@/store/bankCaptureStore';

const PAGE_SIZE = 20;
const pendingRepo = new SqliteCapturedTransactionRepository();

export default function PendingScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const [movements, setMovements] = useState<CapturedMovement[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [selected, setSelected] = useState<CapturedMovement | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const revision = useBankCaptureStore((store) => store.pendingRevision);
  const seenRevision = useRef(revision);

  const load = useCallback(async (nextOffset: number, replace: boolean) => {
    const page = await pendingRepo.listPending({ limit: PAGE_SIZE, offset: nextOffset });
    setMovements((current) => (replace ? page : [...current, ...page]));
    setOffset(nextOffset + page.length);
    setHasMore(page.length === PAGE_SIZE);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(0, true);
    }, [load])
  );

  useEffect(() => {
    if (!shouldRefreshPending(seenRevision.current, revision)) return;
    seenRevision.current = revision;
    void load(0, true);
  }, [load, revision]);

  const handleDiscard = useCallback(
    async (movement: CapturedMovement) => {
      const confirmed = await appConfirm({
        title: t('discardPendingTitle'),
        message: t('discardPendingMessage'),
        confirmText: t('discardPending'),
        cancelText: t('cancel'),
        destructive: true,
      });
      if (!confirmed) return;
      await pendingRepo.discard(movement.id);
      await load(0, true);
    },
    [load, t]
  );

  const handleConfirmed = useCallback(() => {
    setSelected(null);
    void load(0, true);
  }, [load]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom:
              insets.bottom + TAB_BAR_CONTENT_OFFSET + TAB_BAR_CONTENT_GAP,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContent>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('pendingMovements')}
          </Text>
          <Card style={styles.summary}>
            <Text style={[styles.summaryText, { color: colors.textLight }]}>
              {movements.length === 0
                ? t('pendingEmpty')
                : t('pendingCountMany', { count: movements.length })}
            </Text>
            <Text style={[styles.note, { color: colors.textLight }]}>
              {t('pendingBackupNote')}
            </Text>
          </Card>
          <PendingTransactionList
            movements={movements}
            hasMore={hasMore}
            onConfirm={(movement) => {
              setSelected(movement);
              setSheetVisible(true);
            }}
            onDiscard={handleDiscard}
            onLoadMore={() => void load(offset, false)}
          />
        </ResponsiveContent>
      </ScrollView>
      <BottomFade />
      <ConfirmPendingSheet
        key={selected?.id ?? 'none'}
        pending={selected}
        visible={sheetVisible}
        onClose={() => {
          setSheetVisible(false);
          setSelected(null);
        }}
        onConfirmed={handleConfirmed}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  title: { fontSize: 26, fontWeight: '800', marginBottom: spacing.md },
  summary: { marginBottom: spacing.md },
  summaryText: { fontSize: 13 },
  note: { fontSize: 12, marginTop: spacing.sm },
});
