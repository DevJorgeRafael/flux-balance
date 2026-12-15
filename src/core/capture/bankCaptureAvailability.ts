import type { NotificationRule } from './notification-rules';

export interface CaptureAvailabilityInput {
  rules: readonly NotificationRule[];
  nativeAvailable: boolean;
  accessGranted: boolean;
}

export function isCaptureEnabledInBuild(input: CaptureAvailabilityInput): boolean {
  if (!input.nativeAvailable || !input.accessGranted) return false;
  return input.rules.some((rule) => {
    if (!rule.enabled) return false;
    return rule.synthetic || rule.packagePattern.trim().length > 0;
  });
}
