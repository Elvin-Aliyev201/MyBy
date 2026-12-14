import { create } from 'zustand';

interface LiveTourState {
  active: boolean;
  stepIndex: number;
  autoPlay: boolean;
  tenantId: string | null;
  startTour: (tenantId?: string | null, startAt?: number) => void;
  stopTour: () => void;
  setStepIndex: (index: number) => void;
  toggleAutoPlay: () => void;
}

export const useLiveTourStore = create<LiveTourState>((set) => ({
  active: false,
  stepIndex: 0,
  autoPlay: true,
  tenantId: null,
  startTour: (tenantId = null, startAt = 0) =>
    set({
      active: true,
      stepIndex: startAt,
      autoPlay: true,
      tenantId: tenantId ?? null,
    }),
  stopTour: () => set({ active: false }),
  setStepIndex: (stepIndex) => set({ stepIndex }),
  toggleAutoPlay: () => set((s) => ({ autoPlay: !s.autoPlay })),
}));
