import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Settings from 'lucide-react-native/icons/settings';
import { appConfirm } from '@/components/ui/alert/appAlert';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { Card } from '@/components/ui/Card';
import { BottomFade } from '@/components/ui/BottomFade';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { fontWeight, useColors, useInsets, spacing } from '@/components/ui/theme';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';
import { ConfirmPendingSheet } from '@/components/pending/ConfirmPendingSheet';
import { PendingEmptyState } from '@/components/pending/PendingEmptyState';
import { PendingOptionsSheet } from '@/components/pending/PendingOptionsSheet';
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
  const [optionsVisible, setOptionsVisible] = useState(false);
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

  const navigateAfterClose = useCallback((path: '/settings/import-movements' | '/settings/notification-capture') => {
    setOptionsVisible(false);
    setTimeout(() => router.push(path), 260);
  }, []);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader
        title={t('pendingMovements')}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
        right={
          <IconButton
            icon={<Settings size={20} color={colors.text} strokeWidth={2.5} />}
            accessibilityLabel={t('notificationCaptureTitle')}
            onPress={() => router.push('/settings/notification-capture')}
          />
        }
      />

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
          {movements.length === 0 ? (
            <PendingEmptyState
              onImport={() => navigateAfterClose('/settings/import-movements')}
              onCapture={() => navigateAfterClose('/settings/notification-capture')}
              onHelp={() => setOptionsVisible(true)}
            />
          ) : (
            <>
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
            </>
          )}
        </ResponsiveContent>
      </ScrollView>
      <BottomFade />
      <PendingOptionsSheet
        visible={optionsVisible}
        onClose={() => setOptionsVisible(false)}
        onImport={() => navigateAfterClose('/settings/import-movements')}
        onCapture={() => navigateAfterClose('/settings/notification-capture')}
      />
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
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  intro: { fontSize: 14, lineHeight: 20, marginBottom: spacing.md },
  summary: { marginBottom: spacing.sm, padding: spacing.lg },
  summaryText: { fontSize: 15, fontWeight: fontWeight.extraBold },
  noteBelow: { fontSize: 13, textAlign: 'center', marginBottom: spacing.lg },
});
