import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DiscoveryProductResponse } from '@/types/api';

const MAX_COMPARE_ITEMS = 4;

interface CompareState {
  bySlug: Record<string, DiscoveryProductResponse[]>;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  toggleItem: (
    storeSlug: string,
    product: DiscoveryProductResponse,
  ) => 'added' | 'removed' | 'limit';
  removeItem: (storeSlug: string, productId: string) => void;
  clearStore: (storeSlug: string) => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      bySlug: {},
      isModalOpen: false,
      openModal: () => set({ isModalOpen: true }),
      closeModal: () => set({ isModalOpen: false }),
      toggleItem: (storeSlug, product) => {
        const current = get().bySlug[storeSlug] ?? [];
        const exists = current.some((existing) => existing.id === product.id);
        if (exists) {
          set((state) => ({
            bySlug: {
              ...state.bySlug,
              [storeSlug]: current.filter((item) => item.id !== product.id),
            },
          }));
          return 'removed';
        }

        if (current.length >= MAX_COMPARE_ITEMS) {
          return 'limit';
        }

        set((state) => ({
          bySlug: {
            ...state.bySlug,
            [storeSlug]: [...current, product],
          },
        }));
        return 'added';
      },
      removeItem: (storeSlug, productId) => {
        const current = get().bySlug[storeSlug] ?? [];
        const nextList = current.filter((item) => item.id !== productId);
        set((state) => ({
          bySlug: {
            ...state.bySlug,
            [storeSlug]: nextList,
          },
          isModalOpen: nextList.length === 0 ? false : state.isModalOpen,
        }));
      },
      clearStore: (storeSlug) =>
        set((state) => {
          const next = { ...state.bySlug };
          delete next[storeSlug];
          return { bySlug: next, isModalOpen: false };
        }),
    }),
    {
      name: 'hps-compare-storage',
      partialize: (state) => ({ bySlug: state.bySlug }),
    },
  ),
);
