import type { HomeCardKey } from '../preferences/preferences';
import type { Account } from '../models/account';
import type { Goal } from '../models/goal';
import type { Reminder } from '../models/reminder';
import type { AnticipationEvent } from './anticipation';
import { shouldShowPendingHomeCard } from '../capture/pending-home-visibility';
import { getGoalProgress, type GoalProgress } from './financial-twin';
import { selectUpcomingReminders } from './reminder-upcoming';

export type HomeReviewVisibility = Record<HomeCardKey, boolean>;

export interface HomeReviewInput {
  visibility: HomeReviewVisibility;
  pending: {
    count: number;
    isLoading: boolean;
  };
  reminders: {
    reminders: readonly Reminder[];
    isLoading: boolean;
  };
  anticipations: {
    events: readonly AnticipationEvent[];
    isLoading: boolean;
  };
  goals: {
    goals: readonly Goal[];
    isLoading: boolean;
  };
  accounts: readonly Account[];
  today?: Date;
}

export type HomeReviewItem =
  | { kind: 'pending'; count: number }
  | { kind: 'reminder'; reminder: Reminder; count: number }
  | { kind: 'anticipation'; event: AnticipationEvent; count: number }
  | { kind: 'goal'; goal: Goal; progress: GoalProgress; count: number };

export type HomeReviewRoute =
  | { pathname: '/pending' }
  | { pathname: '/reminders' }
  | { pathname: '/settings/goals' }
  | { pathname: '/settings/budgets' }
  | { pathname: '/stats' }
  | { pathname: '/accounts' }
  | { pathname: '/account/[id]'; params: { id: string } };

export function getHomeReviewRoute(item: HomeReviewItem): HomeReviewRoute {
  if (item.kind === 'pending') return { pathname: '/pending' };
  if (item.kind === 'reminder') return { pathname: '/reminders' };
  if (item.kind === 'goal') return { pathname: '/settings/goals' };

  const { event } = item;
  switch (event.kind) {
    case 'BUDGET_WARNING':
    case 'BUDGET_EXCEEDED':
      return { pathname: '/settings/budgets' };
    case 'DEPOSIT_MATURING':
    case 'LOW_BALANCE':
      return event.accountId
        ? { pathname: '/account/[id]', params: { id: event.accountId } }
        : { pathname: '/accounts' };
    case 'SPENDING_SPIKE':
      return { pathname: '/stats' };
  }
}

const SEVERITY_RANK: Record<AnticipationEvent['severity'], number> = {
  critical: 3,
  warning: 2,
  info: 1,
};

export function selectTopAnticipation(
  events: readonly AnticipationEvent[]
): AnticipationEvent | null {
  if (events.length === 0) return null;

  return events.reduce((top, event) =>
    SEVERITY_RANK[event.severity] > SEVERITY_RANK[top.severity] ? event : top
  );
}

export function selectHomeReviewItems(input: HomeReviewInput): HomeReviewItem[] {
  const { visibility } = input;
  const items: HomeReviewItem[] = [];

  if (
    shouldShowPendingHomeCard({
      isEnabled: visibility.pendingMovements,
      isLoading: input.pending.isLoading,
      count: input.pending.count,
    })
  ) {
    items.push({ kind: 'pending', count: input.pending.count });
  }

  if (visibility.upcomingReminders && !input.reminders.isLoading) {
    const active = input.reminders.reminders.filter((reminder) => !reminder.isArchived);
    const next = selectUpcomingReminders(active, 1)[0];
    if (next) {
      items.push({ kind: 'reminder', reminder: next, count: active.length });
    }
  }

  if (visibility.anticipations && !input.anticipations.isLoading) {
    const event = selectTopAnticipation(input.anticipations.events);
    if (event) {
      items.push({
        kind: 'anticipation',
        event,
        count: input.anticipations.events.length,
      });
    }
  }

  if (visibility.goals && !input.goals.isLoading && input.goals.goals.length > 0) {
    const goal = input.goals.goals[0];
    const account = input.accounts.find((item) => item.id === goal.accountId);
    const progress = getGoalProgress({
      targetAmount: goal.targetAmount,
      deadline: goal.deadline,
      currentBalance: account?.balance ?? 0,
      today: input.today ?? new Date(),
    });

    items.push({
      kind: 'goal',
      goal,
      progress,
      count: input.goals.goals.length,
    });
  }

  return items;
}
