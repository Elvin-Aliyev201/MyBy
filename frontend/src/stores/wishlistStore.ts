import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface WishlistProductItem {
  id: string;
  slug: string;
  title: string;
  price: number;
  currency: string;
  imageUrl?: string | null;
}

interface WishlistState {
  bySlug: Record<string, WishlistProductItem[]>;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleItem: (storeSlug: string, item: WishlistProductItem) => boolean;
  removeItem: (storeSlug: string, productId: string) => void;
  clearStore: (storeSlug: string) => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      bySlug: {},
      isDrawerOpen: false,
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      toggleItem: (storeSlug, item) => {
        const current = get().bySlug[storeSlug] ?? [];
        const exists = current.some((existing) => existing.id === item.id);
        const nextList = exists
          ? current.filter((existing) => existing.id !== item.id)
          : [item, ...current];

        set((state) => ({
          bySlug: {
            ...state.bySlug,
            [storeSlug]: nextList,
          },
        }));

        return !exists;
      },
      removeItem: (storeSlug, productId) => {
        const current = get().bySlug[storeSlug] ?? [];
        set((state) => ({
          bySlug: {
            ...state.bySlug,
            [storeSlug]: current.filter((item) => item.id !== productId),
          },
        }));
      },
      clearStore: (storeSlug) =>
        set((state) => {
          const next = { ...state.bySlug };
          delete next[storeSlug];
          return { bySlug: next };
        }),
    }),
    {
      name: 'hps-wishlist-storage',
      partialize: (state) => ({ bySlug: state.bySlug }),
    },
  ),
);
