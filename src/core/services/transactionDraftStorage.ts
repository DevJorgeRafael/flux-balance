import { getAppSetting, setAppSetting } from '@/infrastructure/database/appSettings';
import {
  parseTransactionDraft,
  serializeTransactionDraft,
  type TransactionDraft,
} from './transactionDraft';

const TRANSACTION_DRAFT_KEY = 'transactionDraft';

function getTransactionDraftKey(id?: string): string {
  return id ? `transactionEditDraft:${id}` : TRANSACTION_DRAFT_KEY;
}

export async function loadTransactionDraft(id?: string): Promise<TransactionDraft | null> {
  try {
    return parseTransactionDraft(await getAppSetting(getTransactionDraftKey(id)));
  } catch (error) {
    console.error('Error loading transaction draft:', error);
    return null;
  }
}

export async function saveTransactionDraft(
  draft: TransactionDraft,
  id?: string
): Promise<void> {
  await setAppSetting(getTransactionDraftKey(id), serializeTransactionDraft(draft));
}

export async function clearTransactionDraft(id?: string): Promise<void> {
  await setAppSetting(getTransactionDraftKey(id), '');
}
