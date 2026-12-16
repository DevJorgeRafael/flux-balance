import type { CapturedMovementDraft } from '../models/capturedMovement';
import type { Transaction } from '../models/transaction';
import { buildDedupeKey } from './dedupe';
import { isPossibleDuplicate } from './duplicate-detection';
import {
  matchRule,
  normalizeText,
  type NotificationRule,
} from './notification-rules';
import {
  parseNotificationAmount,
  isDateNearEvent,
  parseNotificationDate,
  parseNotificationDirection,
} from './parse-notification';

export interface CapturedNotificationEvent {
  packageName: string;
  title: string;
  text: string;
  postedAt: number;
  key: string;
}

export interface NotificationPipelineInput {
  event: CapturedNotificationEvent;
  rules: readonly NotificationRule[];
  isFixture: boolean;
  occurrenceCount: number;
  transactions: readonly Transaction[];
}

export interface NotificationPipelineResult {
  draft: CapturedMovementDraft | null;
  discarded: boolean;
}

export function createEventKey(event: CapturedNotificationEvent): string {
  return `${event.packageName}:${event.key}:${event.postedAt}`;
}

export function runNotificationPipeline(
  input: NotificationPipelineInput
): NotificationPipelineResult {
  const match = matchRule(input.event, input.rules, input.isFixture);
  if (!match) return { draft: null, discarded: true };

  const { rule, groups } = match;
  const description = normalizeText(groups.merchant ?? '') || null;
  const bankReference = normalizeText(groups.reference ?? '') || null;
  const amount = parseNotificationAmount(groups.amount, rule.amountFormat);
  const date = parseNotificationDate(groups.date, rule.dateFormat, input.event.postedAt);
  const type = parseNotificationDirection(rule, groups);
  const transferRole =
    rule.kind === 'transferencia_recibida'
      ? 'IN'
      : rule.kind === 'transferencia_enviada'
        ? 'OUT'
        : null;
  const needsReview =
    amount === null ||
    date === null ||
    type === null ||
    (date !== null && !isDateNearEvent(date, input.event.postedAt));
  const eventKey = createEventKey(input.event);

  const draft: CapturedMovementDraft = {
    id: `cap_n_${input.event.postedAt}_${eventKey.replace(/[^a-zA-Z0-9]/g, '').slice(-12)}`,
    source: 'NOTIFICATION',
    amount,
    type,
    description,
    date,
    dedupeKey: buildDedupeKey({
      source: 'NOTIFICATION',
      occurrence: bankReference ? 1 : input.occurrenceCount + 1,
      reference: bankReference,
      date: date ?? input.event.postedAt,
      amount: amount ?? groups.amount,
      description,
    }),
    needsReview,
    possibleDuplicate: false,
    accountId: null,
    destinationAccountId: null,
    transferRole,
    bankReference,
    eventKey,
  };

  return {
    draft: { ...draft, possibleDuplicate: isPossibleDuplicate(draft, input.transactions) },
    discarded: false,
  };
}
