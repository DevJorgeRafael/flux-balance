import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';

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

const pendingRepo = new SqliteCapturedTransactionRepository();
const ruleRepo = new SqliteCaptureRuleRepository();
const transactionRepo = new SqliteTransactionRepository();
const accountRepo = new SqliteAccountRepository();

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

        const [transactions, accounts] = await Promise.all([
          transactionRepo.getAll(),
          accountRepo.getAll(),
        ]);
        let inserted = 0;
        let linked = 0;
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
          inserted += saved.inserted;
        }

        if (inserted + linked > 0) {
          useBankCaptureStore.getState().markPendingInserted();
        }
        if (__DEV__ && discarded > 0) {
          console.debug(`[flux-bank-capture] descartes=${discarded}`);
        }
        if (
          inserted + linked > 0 &&
          useBankCaptureStore.getState().notificationsEnabled
        ) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: t('newPendingNotificationTitle'),
              body: t('newPendingNotificationBody', { count: inserted + linked }),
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
