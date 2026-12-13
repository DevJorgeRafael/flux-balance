import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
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

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load(0, true);
    });
    return () => subscription.remove();
  }, [load]);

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
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
          accessibilityRole="button"
          accessibilityLabel={t('goBack')}
          hitSlop={8}
          style={({ pressed }) => [
            styles.roundButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && styles.pressed,
          ]}
        >
          <ArrowLeft size={20} color={colors.text} strokeWidth={2.5} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {t('pendingMovements')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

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
          <Text style={[styles.intro, { color: colors.textLight }]}>
            {t('pendingInstructions')}
          </Text>
          <Card style={styles.summary}>
            <Text style={[styles.summaryText, { color: colors.text }]}>
              {t('pendingCountMany', { count: movements.length })}
            </Text>
          </Card>
          <Text style={[styles.noteBelow, { color: colors.textLight }]}>
            {t('pendingBackupNote')}
          </Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    marginHorizontal: spacing.md,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  headerSpacer: { width: 40 },
  pressed: { opacity: 0.7 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  intro: { fontSize: 14, lineHeight: 20, marginBottom: spacing.md },
  summary: { marginBottom: spacing.sm, padding: spacing.lg },
  summaryText: { fontSize: 15, fontWeight: '800' },
  noteBelow: { fontSize: 13, textAlign: 'center', marginBottom: spacing.lg },
});
