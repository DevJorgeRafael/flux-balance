import {
  isRuleAvailableInBuild,
  type NotificationRule,
} from './notification-rules';

export interface CaptureAvailabilityInput {
  rules: readonly NotificationRule[];
  isDebug: boolean;
  nativeAvailable: boolean;
  accessGranted: boolean;
}

export function isCaptureEnabledInBuild(input: CaptureAvailabilityInput): boolean {
  if (!input.nativeAvailable || !input.accessGranted) return false;
  return input.rules.some((rule) => {
    if (!rule.enabled || !isRuleAvailableInBuild(rule, input.isDebug)) return false;
    return input.isDebug && rule.synthetic
      ? true
      : rule.packagePattern.trim().length > 0;
  });
}
