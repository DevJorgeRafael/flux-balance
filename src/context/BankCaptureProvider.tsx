import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';

import {
  bankCaptureModule,
  isFixtureEvent,
} from '@/infrastructure/capture/BankCaptureModule';
import {
  SqliteCapturedTransactionRepository,
  SqliteCaptureRuleRepository,
  SqliteTransactionRepository,
} from '@/infrastructure/repositories';
import { isRuleAvailableInBuild } from '@/core/capture/notification-rules';
import {
  createEventKey,
  runNotificationPipeline,
} from '@/core/capture/notification-pipeline';
import { isPossibleDuplicateWithPending } from '@/core/capture/duplicate-detection';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useBankCaptureStore } from '@/store/bankCaptureStore';
import type { CapturedMovementDraft } from '@/core/models/capturedMovement';

const pendingRepo = new SqliteCapturedTransactionRepository();
const ruleRepo = new SqliteCaptureRuleRepository();
const transactionRepo = new SqliteTransactionRepository();

export function BankCaptureProvider({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const processing = useRef(false);

  useEffect(() => {
    const processQueue = async () => {
      if (processing.current || !bankCaptureModule.isAvailable()) return;
      processing.current = true;
      try {
        await useBankCaptureStore.getState().load();
        const allRules = await ruleRepo.getAll();
        const rules = allRules.filter((rule) =>
          isRuleAvailableInBuild(rule, Boolean(__DEV__))
        );
        bankCaptureModule.setAllowedPackages(
          rules
            .filter((rule) => rule.enabled && rule.packagePattern)
            .map((rule) => rule.packagePattern)
        );

        const events = bankCaptureModule.drainEvents();
        if (events.length === 0) return;

        const [transactions, existingPending] = await Promise.all([
          transactionRepo.getAll(),
          pendingRepo.listPending({ limit: 100 }),
        ]);
        const drafts: CapturedMovementDraft[] = [];
        let discarded = 0;

        for (const event of events) {
          if (await pendingRepo.getByEventKey(createEventKey(event))) continue;

          const args = {
            event,
            rules,
            isFixture: isFixtureEvent(event),
            transactions,
          };
          let result = runNotificationPipeline({ ...args, occurrenceCount: 0 });
          if (result.discarded || !result.draft) {
            discarded += 1;
            continue;
          }

          let draft = result.draft;
          if (!draft.bankReference && draft.date && draft.amount != null && draft.description) {
            const count = await pendingRepo.countOccurrences({
              date: draft.date,
              amount: draft.amount,
              description: draft.description,
            });
            result = runNotificationPipeline({ ...args, occurrenceCount: count });
            if (result.draft) draft = result.draft;
          }
          drafts.push({
            ...draft,
            possibleDuplicate:
              draft.possibleDuplicate ||
              isPossibleDuplicateWithPending(draft, [...existingPending, ...drafts]),
          });
        }

        const inserted = await pendingRepo.insertMany(drafts);
        if (inserted.inserted > 0) {
          useBankCaptureStore.getState().markPendingInserted();
        }
        if (__DEV__ && discarded > 0) {
          console.debug(`[flux-bank-capture] descartes=${discarded}`);
        }
        if (
          inserted.inserted > 0 &&
          useBankCaptureStore.getState().notificationsEnabled
        ) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: t('newPendingNotificationTitle'),
              body: t('newPendingNotificationBody', { count: inserted.inserted }),
            },
            trigger: null,
          }).catch(() => {});
        }
      } catch (error) {
        console.error('Error al procesar notificaciones bancarias:', error);
      } finally {
        processing.current = false;
      }
    };

    void processQueue();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void processQueue();
    });
    return () => subscription.remove();
  }, [t]);

  return <>{children}</>;
}
