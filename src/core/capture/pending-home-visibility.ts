export interface PendingHomeVisibilityInput {
  isEnabled: boolean;
  isLoading: boolean;
  count: number;
}

export function shouldShowPendingHomeCard({
  isEnabled,
  isLoading,
  count,
}: PendingHomeVisibilityInput): boolean {
  return isEnabled && !isLoading && count > 0;
}
