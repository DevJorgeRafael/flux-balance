import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';

import { isCaptureEnabledInBuild } from '@/core/capture/bankCaptureAvailability';
import {
  planCaptureAcknowledgements,
  type CaptureOutcomeEntry,
} from '@/core/capture/notification-queue';
import {
  bankCaptureModule,
  isFixtureEvent,
} from '@/infrastructure/capture/BankCaptureModule';
import {
  SqliteAccountRepository,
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
import {
  findTransferPair,
  resolveOwnAccount,
} from '@/core/capture/transfer-pairing';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useBankCaptureStore } from '@/store/bankCaptureStore';
import type { CapturedMovementDraft } from '@/core/models/capturedMovement';
import { ExpoPendingNotificationGateway } from '@/infrastructure/notifications/ExpoPendingNotificationGateway';

const pendingRepo = new SqliteCapturedTransactionRepository();
const ruleRepo = new SqliteCaptureRuleRepository();
const transactionRepo = new SqliteTransactionRepository();
const accountRepo = new SqliteAccountRepository();
const pendingNotificationGateway = new ExpoPendingNotificationGateway();

export function BankCaptureProvider({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const processing = useRef(false);
  const rescanRequested = useRef(false);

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
        const captureEnabled = isCaptureEnabledInBuild({
          rules,
          isDebug: Boolean(__DEV__),
          nativeAvailable: bankCaptureModule.isAvailable(),
          accessGranted: bankCaptureModule.isAccessGranted(),
        });

        bankCaptureModule.setAllowedPackages(
          captureEnabled
            ? rules
                .filter((rule) => rule.enabled && rule.packagePattern)
                .map((rule) => rule.packagePattern)
            : []
        );
        if (!captureEnabled) return;

        const events = bankCaptureModule.peekEvents();
        if (events.length === 0) return;

        const [transactions, accounts] = await Promise.all([
          transactionRepo.getAll(),
          accountRepo.getAll(),
        ]);
        let inserted = 0;
        let linked = 0;
        let discarded = 0;
        const outcomes: CaptureOutcomeEntry[] = [];

        for (const event of events) {
          try {
            if (await pendingRepo.getByEventKey(createEventKey(event))) {
              outcomes.push({ id: event.id, outcome: 'duplicate' });
              continue;
            }

            const args = {
              event,
              rules,
              isFixture: isFixtureEvent(event),
              transactions,
            };
            let result = runNotificationPipeline({ ...args, occurrenceCount: 0 });
            if (result.discarded || !result.draft) {
              discarded += 1;
              outcomes.push({ id: event.id, outcome: 'discarded' });
              continue;
            }

            let draft: CapturedMovementDraft = result.draft;
            if (!draft.bankReference && draft.date && draft.amount != null && draft.description) {
              const count = await pendingRepo.countOccurrences({
                date: draft.date,
                amount: draft.amount,
                description: draft.description,
              });
              result = runNotificationPipeline({ ...args, occurrenceCount: count });
              if (result.draft) draft = result.draft;
            }

            const ownAccount = resolveOwnAccount(draft, accounts);
            if (ownAccount) {
              if (draft.transferRole === 'OUT') {
                draft = { ...draft, accountId: ownAccount.id };
              }
              if (draft.transferRole === 'IN') {
                draft = { ...draft, destinationAccountId: ownAccount.id };
              }

              const pair = findTransferPair(
                draft,
                accounts,
                await pendingRepo.listPending({ limit: 100 })
              );
              if (pair && draft.amount != null && draft.date) {
                await pendingRepo.mergeTransferEvent({
                  ...pair,
                  amount: draft.amount,
                  date: draft.date,
                  description: draft.description ?? '',
                });
                linked += 1;
                outcomes.push({ id: event.id, outcome: 'linked' });
                continue;
              }
            }

            const pendingNow = await pendingRepo.listPending({ limit: 100 });
            const saved = await pendingRepo.insertMany([
              {
                ...draft,
                possibleDuplicate:
                  draft.possibleDuplicate ||
                  isPossibleDuplicateWithPending(draft, pendingNow),
              },
            ]);
            if (saved.inserted > 0) inserted += saved.inserted;
            outcomes.push({
              id: event.id,
              outcome: saved.inserted > 0 ? 'inserted' : 'duplicate',
            });
          } catch (error) {
            outcomes.push({ id: event.id, outcome: 'failed' });
            console.error('Error al procesar una notificación bancaria:', error);
          }
        }

        const { ackIds, retryIds } = planCaptureAcknowledgements(outcomes);
        if (ackIds.length > 0) bankCaptureModule.ackEvents(ackIds);
        if (retryIds.length > 0) bankCaptureModule.recordFailedAttempts(retryIds);

        if (inserted + linked > 0) {
          useBankCaptureStore.getState().markPendingInserted();
        }
        if (__DEV__ && discarded > 0) {
          console.debug(`[flux-bank-capture] descartes=${discarded}`);
        }
        if (
          inserted + linked > 0 &&
          useBankCaptureStore.getState().notificationsEnabled &&
          (await pendingNotificationGateway.getPermissionStatus()) === 'granted'
        ) {
          await pendingNotificationGateway.ensureChannel(
            t('pendingNotificationChannelName')
          );
          await Notifications.scheduleNotificationAsync({
            content: {
              title: t('newPendingNotificationTitle'),
              body: t(
                inserted + linked === 1
                  ? 'newPendingNotificationBodyOne'
                  : 'newPendingNotificationBody',
                { count: inserted + linked }
              ),
            },
            trigger: { channelId: 'pending' },
          }).catch(() => {});
        }
      } catch (error) {
        console.error('Error al procesar notificaciones bancarias:', error);
      } finally {
        processing.current = false;
        if (rescanRequested.current) {
          rescanRequested.current = false;
          void processQueue();
        }
      }
    };

    void processQueue();
    const captureSubscription = bankCaptureModule.addCaptureQueuedListener(() => {
      if (processing.current) {
        rescanRequested.current = true;
        return;
      }
      void processQueue();
    });
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void processQueue();
    });
    return () => {
      captureSubscription();
      appStateSubscription.remove();
    };
  }, [t]);

  return <>{children}</>;
}
