export const CAPTURE_HELP_DISMISSED_KEY = 'notification_capture_help_dismissed_v1';

export function isCaptureHelpDismissed(value: string | null | undefined): boolean {
  return value === '1';
}
