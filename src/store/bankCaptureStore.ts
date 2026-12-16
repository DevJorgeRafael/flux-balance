import { create } from 'zustand';

import { getAppSetting, setAppSetting } from '@/infrastructure/database/appSettings';
import {
  parsePendingNotificationEnabled,
  PENDING_NOTIFICATION_KEY,
} from '@/core/preferences/bankCapturePreferences';

interface BankCaptureState {
  notificationsEnabled: boolean;
  pendingRevision: number;
  load: () => Promise<void>;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
  markPendingInserted: () => void;
}

export const useBankCaptureStore = create<BankCaptureState>((set) => ({
  notificationsEnabled: false,
  pendingRevision: 0,

  load: async () => {
    const saved = await getAppSetting(PENDING_NOTIFICATION_KEY);
    set({ notificationsEnabled: parsePendingNotificationEnabled(saved) });
  },

  setNotificationsEnabled: async (enabled) => {
    await setAppSetting(PENDING_NOTIFICATION_KEY, enabled ? '1' : '0');
    set({ notificationsEnabled: enabled });
  },

  markPendingInserted: () =>
    set((state) => ({ pendingRevision: state.pendingRevision + 1 })),
}));
