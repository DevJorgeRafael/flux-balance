import type { IPendingNotificationGateway } from './IPendingNotificationGateway';

export type PendingNotificationToggleResult =
  | 'enabled'
  | 'disabled'
  | 'denied';

export async function decidePendingNotificationToggle(
  enabled: boolean,
  gateway: IPendingNotificationGateway,
  channelName: string
): Promise<PendingNotificationToggleResult> {
  if (!enabled) return 'disabled';

  await gateway.ensureChannel(channelName);
  const status = await gateway.getPermissionStatus();
  if (status === 'granted') return 'enabled';
  if (status === 'denied') return 'denied';

  const requested = await gateway.requestPermission();
  return requested === 'granted' ? 'enabled' : 'denied';
}
