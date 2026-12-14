import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as Notifications from 'expo-notifications';
import type {
  IPendingNotificationGateway,
  PendingNotificationPermission,
} from '@/core/notifications/IPendingNotificationGateway';

const CHANNEL_ID = 'pending';
const ANDROID_IMPORTANCE_DEFAULT = 5 as Notifications.AndroidImportance;
const ANDROID_VISIBILITY_PUBLIC = 1 as Notifications.AndroidNotificationVisibility;

function mapPermission(
  status: Notifications.NotificationPermissionsStatus
): PendingNotificationPermission {
  if (status.granted) return 'granted';
  return status.canAskAgain ? 'undetermined' : 'denied';
}

export class ExpoPendingNotificationGateway
  implements IPendingNotificationGateway
{
  async ensureChannel(name: string): Promise<void> {
    if (Platform.OS !== 'android') return;

    try {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name,
        importance: ANDROID_IMPORTANCE_DEFAULT,
        sound: null,
        enableVibrate: false,
        showBadge: false,
        bypassDnd: false,
        enableLights: false,
        lockscreenVisibility: ANDROID_VISIBILITY_PUBLIC,
      });
    } catch (error) {
      if (!isRunningInExpoGo()) throw error;
    }
  }

  async getPermissionStatus(): Promise<PendingNotificationPermission> {
    return mapPermission(await Notifications.getPermissionsAsync());
  }

  async requestPermission(): Promise<PendingNotificationPermission> {
    const status = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowSound: true,
        allowBadge: false,
      },
    });
    return mapPermission(status);
  }
}
