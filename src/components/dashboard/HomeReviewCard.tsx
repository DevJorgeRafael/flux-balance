import React, { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Bell from 'lucide-react-native/icons/bell';
import CalendarClock from 'lucide-react-native/icons/calendar-clock';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Inbox from 'lucide-react-native/icons/inbox';
import Target from 'lucide-react-native/icons/target';
import TrendingUp from 'lucide-react-native/icons/trending-up';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Wallet from 'lucide-react-native/icons/wallet';
import type { LucideIcon } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { radius, spacing, useColors } from '@/components/ui/theme';
import { useCurrency, type FormatAmountOptions } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { TranslationKey } from '@/core/i18n/translations';
import type { Goal } from '@/core/models/goal';
import type { Reminder } from '@/core/models/reminder';
import type { AnticipationEvent } from '@/core/services/anticipation';
import {
  getHomeReviewRoute,
  selectHomeReviewItems,
  type HomeReviewItem,
} from '@/core/services/home-review';
import { useAnticipationNotifications } from '@/context/AnticipationNotificationsProvider';
import { useDashboard } from '@/context/DashboardContext';
import {
  SqliteCapturedTransactionRepository,
  SqliteGoalRepository,
  SqliteReminderRepository,
} from '@/infrastructure/repositories';
import { useBankCaptureStore } from '@/store/bankCaptureStore';
import { useHomeCards } from '@/store/homeCardsStore';

interface ReviewRow {
  key: HomeReviewItem['kind'];
  icon: LucideIcon;
  iconColor: string;
  title: string;
  meta: string;
  onPress: () => void;
  accessibilityLabel: string;
}

type Translate = (
  key: TranslationKey,
  params?: Record<string, string | number>
) => string;

type Format = (value: number, options?: FormatAmountOptions) => string;

function formatNextRun(value: string | null | undefined, locale: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function eventIcon(event: AnticipationEvent): LucideIcon {
  switch (event.kind) {
    case 'DEPOSIT_MATURING':
      return CalendarClock;
    case 'LOW_BALANCE':
      return Wallet;
    case 'SPENDING_SPIKE':
      return TrendingUp;
    default:
      return TriangleAlert;
  }
}

function getAnticipationMessage(
  event: AnticipationEvent,
  t: Translate,
  format: Format,
  name: string,
  hidden: boolean
): string {
  switch (event.kind) {
    case 'BUDGET_WARNING':
      return t('anticipationBudgetWarning', {
        name,
        percent: Math.round((event.ratio ?? 0) * 100),
      });
    case 'BUDGET_EXCEEDED':
      return t('anticipationBudgetExceeded', { name });
    case 'DEPOSIT_MATURING':
      return t('anticipationDepositMaturing', { days: event.days ?? 0, name });
    case 'LOW_BALANCE':
      return t('anticipationLowBalance', { name });
    case 'SPENDING_SPIKE':
      return t('anticipationSpendingSpike', {
        amount: format(event.amount ?? 0, { showCurrency: false, hidden }),
        limit: format(event.limit ?? 0, { showCurrency: false, hidden }),
      });
  }
}

function joinMeta(parts: (string | null | undefined)[]): string {
  return parts.filter(Boolean).join(' · ');
}

const pendingRepo = new SqliteCapturedTransactionRepository();
const reminderRepo = new SqliteReminderRepository();
const goalRepo = new SqliteGoalRepository();

interface HomeReviewData {
  pending: { count: number; isLoading: boolean };
  reminders: { reminders: Reminder[]; isLoading: boolean };
  goals: { goals: Goal[]; isLoading: boolean };
}

const INITIAL_REVIEW_DATA: HomeReviewData = {
  pending: { count: 0, isLoading: true },
  reminders: { reminders: [], isLoading: true },
  goals: { goals: [], isLoading: true },
};

function useHomeReviewData(): HomeReviewData {
  const [data, setData] = useState<HomeReviewData>(INITIAL_REVIEW_DATA);
  const revision = useBankCaptureStore((store) => store.pendingRevision);
  const lastRevisionRef = useRef(revision);

  useFocusEffect(
    useCallback(() => {
      lastRevisionRef.current = revision;
      let active = true;

      const load = async () => {
        const [pendingCount, reminders, goals] = await Promise.all([
          pendingRepo.countPending().catch((error) => {
            console.error('Error al contar pendientes:', error);
            return 0;
          }),
          reminderRepo.getAll().catch((error) => {
            console.error('Error loading reminder overview:', error);
            return [] as Reminder[];
          }),
          goalRepo.getAll().catch((error) => {
            console.error('Error al cargar las metas:', error);
            return [] as Goal[];
          }),
        ]);
        if (!active) return;
        setData({
          pending: { count: pendingCount, isLoading: false },
          reminders: { reminders, isLoading: false },
          goals: { goals, isLoading: false },
        });
      };

      void load();
      return () => {
        active = false;
      };
    }, [revision])
  );

  return data;
}

export function HomeReviewCard() {
  const colors = useColors();
  const { t } = useTranslation();
  const { format, locale } = useCurrency();
  const { accounts, categories, isBalanceVisible } = useDashboard();
  const { visibility } = useHomeCards();
  const reviewData = useHomeReviewData();
  const anticipationOverview = useAnticipationNotifications();

  const items = selectHomeReviewItems({
    visibility,
    pending: reviewData.pending,
    reminders: reviewData.reminders,
    anticipations: {
      events: anticipationOverview.events,
      isLoading: anticipationOverview.isLoading,
    },
    goals: reviewData.goals,
    accounts,
    today: new Date(),
  });

  if (items.length === 0) return null;

  const rows: ReviewRow[] = items.map((item) => {
    switch (item.kind) {
      case 'pending': {
        const meta =
          item.count === 1
            ? t('pendingCountOne')
            : t('pendingCountMany', { count: item.count });
        const title = t('homeReviewPendingTitle');
        return {
          key: item.kind,
          icon: Inbox,
          iconColor: colors.primaryText,
          title,
          meta,
          onPress: () => router.push(getHomeReviewRoute(item)),
          accessibilityLabel: `${title}. ${meta}`,
        };
      }

      case 'reminder': {
        const when = formatNextRun(item.reminder.nextRunAt, locale);
        const extra =
          item.count > 1 ? t('homeReviewMore', { count: item.count - 1 }) : null;
        const meta = joinMeta([item.reminder.title, when, extra]);
        const title = t('reminders');
        return {
          key: item.kind,
          icon: Bell,
          iconColor: colors.primaryText,
          title,
          meta,
          onPress: () => router.push(getHomeReviewRoute(item)),
          accessibilityLabel: `${title}. ${meta}`,
        };
      }

      case 'anticipation': {
        const name =
          item.event.categoryId ?? item.event.accountId ?? '';
        const label =
          categories.find((category) => category.id === name)?.name ??
          accounts.find((account) => account.id === name)?.name ??
          name;
        const message = getAnticipationMessage(
          item.event,
          t,
          format,
          label,
          !isBalanceVisible
        );
        const extra =
          item.count > 1 ? t('homeReviewMore', { count: item.count - 1 }) : null;
        const meta = joinMeta([message, extra]);
        const title = t('anticipationTitle');
        const iconColor =
          item.event.severity === 'critical'
            ? colors.errorText
            : item.event.severity === 'warning'
              ? colors.warningText
              : colors.primaryText;
        return {
          key: item.kind,
          icon: eventIcon(item.event),
          iconColor,
          title,
          meta,
          onPress: () => router.push(getHomeReviewRoute(item)),
          accessibilityLabel: `${title}. ${meta}`,
        };
      }

      case 'goal': {
        const percent = Math.round(item.progress.ratio * 100);
        const extra =
          item.count > 1 ? t('homeReviewMore', { count: item.count - 1 }) : null;
        const detail = item.progress.reached
          ? t('goalReached')
          : `${percent}%`;
        const meta = joinMeta([item.goal.name, detail, extra]);
        const title = t('goals');
        return {
          key: item.kind,
          icon: Target,
          iconColor: colors.primaryText,
          title,
          meta,
          onPress: () => router.push(getHomeReviewRoute(item)),
          accessibilityLabel: `${title}. ${meta}`,
        };
      }
    }
  });

  const heading =
    items.length > 1
      ? t('homeReviewTitleCount', { count: items.length })
      : t('homeReviewTitle');

  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: colors.text }]}>{heading}</Text>

      <Card style={styles.card}>
        {rows.map((row, index) => {
          const Icon = row.icon;
          return (
            <Pressable
              key={row.key}
              onPress={row.onPress}
              accessibilityRole="button"
              accessibilityLabel={row.accessibilityLabel}
              style={({ pressed }) => [
                styles.row,
                index > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
                <Icon size={18} color={row.iconColor} strokeWidth={2.2} />
              </View>

              <View style={styles.copy}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={2}
                >
                  {row.title}
                </Text>
                <Text
                  style={[styles.meta, { color: colors.textLight }]}
                  numberOfLines={2}
                >
                  {row.meta}
                </Text>
              </View>

              <ChevronRight size={17} color={colors.textLight} strokeWidth={2.4} />
            </Pressable>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: spacing.lg,
  },
  card: {
    paddingHorizontal: spacing.md,
  },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
});
