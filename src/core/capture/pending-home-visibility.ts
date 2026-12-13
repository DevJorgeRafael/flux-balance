export interface PendingHomeVisibilityInput {
  isEnabled: boolean;
  isLoading: boolean;
  count: number;
}

export function shouldShowPendingHomeCard({
  isEnabled,
  isLoading,
}: PendingHomeVisibilityInput): boolean {
  return isEnabled && !isLoading;
}
