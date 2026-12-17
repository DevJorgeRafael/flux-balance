import { getAppSetting, setAppSetting } from '@/infrastructure/database/appSettings';
import {
  parseReminderDraft,
  serializeReminderDraft,
  type ReminderDraft,
} from './reminderDraft';

const NEW_REMINDER_DRAFT_KEY = 'reminderDraft:new';

function getReminderDraftKey(id?: string): string {
  return id ? `reminderDraft:edit:${id}` : NEW_REMINDER_DRAFT_KEY;
}

export async function loadReminderDraft(id?: string): Promise<ReminderDraft | null> {
  try {
    return parseReminderDraft(await getAppSetting(getReminderDraftKey(id)));
  } catch (error) {
    console.error('Error loading reminder draft:', error);
    return null;
  }
}

export async function saveReminderDraft(
  draft: ReminderDraft,
  id?: string
): Promise<void> {
  await setAppSetting(getReminderDraftKey(id), serializeReminderDraft(draft));
}

export async function clearReminderDraft(id?: string): Promise<void> {
  await setAppSetting(getReminderDraftKey(id), '');
}
