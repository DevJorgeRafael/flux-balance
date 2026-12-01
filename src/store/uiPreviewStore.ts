import { create } from 'zustand';

interface UiPreviewState {
  showDashboardSkeleton: boolean;
  setShowDashboardSkeleton: (visible: boolean) => void;
}

export const useUiPreviewStore = create<UiPreviewState>((set) => ({
  showDashboardSkeleton: false,
  setShowDashboardSkeleton: (visible) => set({ showDashboardSkeleton: visible }),
}));
