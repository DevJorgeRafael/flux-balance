import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { Button } from '@/components/ui/atoms/Button';
import { Card } from '@/components/ui/Card';
import { BottomFade } from '@/components/ui/BottomFade';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { useColors, useInsets, spacing } from '@/components/ui/theme';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';
import { DEFAULT_CSV_PROFILE, ImportMovementsError } from '@/core/capture/csv-profile';
import { importMovements } from '@/core/capture/import-movements';
import { markPossibleDuplicates } from '@/core/capture/duplicate-detection';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { TranslationKey } from '@/core/i18n/translations';
import { pickMovementFileBytes } from '@/infrastructure/capture/pendingFiles';
import {
  SqliteAccountRepository,
  SqliteCapturedTransactionRepository,
  SqliteTransactionRepository,
} from '@/infrastructure/repositories';

const pendingRepo = new SqliteCapturedTransactionRepository();
const transactionRepo = new SqliteTransactionRepository();
const accountRepo = new SqliteAccountRepository();

interface Summary {
  inserted: number;
  duplicates: number;
  ambiguous: number;
  possibleDuplicates: number;
}

export default function ImportMovementsScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const [loading, setLoading] = useState(false);

  const handlePick = async () => {
    if (loading) return;
    setLoading(true);
    setErrorKey(null);
    setSummary(null);
    try {
      const bytes = await pickMovementFileBytes();
      if (!bytes) return;

      const parsed = importMovements(bytes, DEFAULT_CSV_PROFILE);
      const [existing, accounts] = await Promise.all([
        transactionRepo.getAll(),
        accountRepo.getAll(),
      ]);
      const defaultAccountId = accounts.length === 1 ? accounts[0].id : null;
      const drafts = markPossibleDuplicates(parsed.drafts, existing).map((draft) => ({
        ...draft,
        accountId: defaultAccountId,
      }));
      const result = await pendingRepo.insertMany(drafts);
      setSummary({
        inserted: result.inserted,
        duplicates: result.duplicates,
        ambiguous: parsed.needsReviewCount,
        possibleDuplicates: drafts.filter((draft) => draft.possibleDuplicate).length,
      });
    } catch (error) {
      const code =
        error instanceof ImportMovementsError ? error.code : 'importError';
      setErrorKey(
        code === 'missingColumns'
          ? 'importMissingColumns'
          : code === 'emptyFile'
            ? 'importEmptyFile'
            : 'importError'
      );
    } finally {
      setLoading(false);
    }
  };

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
          {t('importMovementsTitle')}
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
          <Card style={styles.card}>
            <Text style={[styles.hint, { color: colors.textLight }]}>
              {t('importMovementsHint')}
            </Text>
            <Text style={[styles.hint, { color: colors.textLight }]}>
              {t('pendingBackupNote')}
            </Text>
            <Button
              title={t('importMovementsAction')}
              onPress={() => void handlePick()}
              loading={loading}
              style={styles.action}
            />
            {errorKey ? (
              <Text style={[styles.error, { color: colors.errorText }]}>{t(errorKey)}</Text>
            ) : null}
            {summary ? (
              <View style={styles.summary}>
                <Text style={[styles.summaryText, { color: colors.text }]}>
                  {t('importSuccess', { count: summary.inserted })}
                </Text>
                {summary.duplicates > 0 ? (
                  <Text style={[styles.summaryText, { color: colors.textLight }]}>
                    {t('importDuplicates', { count: summary.duplicates })}
                  </Text>
                ) : null}
                {summary.ambiguous > 0 ? (
                  <Text style={[styles.summaryText, { color: colors.warningText }]}>
                    {t('importNeedsReview', { count: summary.ambiguous })}
                  </Text>
                ) : null}
                {summary.possibleDuplicates > 0 ? (
                  <Text style={[styles.summaryText, { color: colors.warningText }]}>
                    {t('importPossibleDuplicates', { count: summary.possibleDuplicates })}
                  </Text>
                ) : null}
                <Button
                  title={t('viewPending')}
                  variant="secondary"
                  onPress={() => router.push('/pending')}
                  style={styles.action}
                />
              </View>
            ) : null}
          </Card>
        </ResponsiveContent>
      </ScrollView>
      <BottomFade />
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
  card: { marginBottom: spacing.lg, padding: spacing.lg },
  hint: { fontSize: 14, marginBottom: spacing.sm, lineHeight: 20 },
  action: { marginTop: spacing.md },
  error: { fontSize: 13, marginTop: spacing.md },
  summary: { marginTop: spacing.md },
  summaryText: { fontSize: 13, marginBottom: spacing.xs },
});
