import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CustomerSession {
  sessionToken: string;
  customerId: string;
  fullName: string;
  email: string;
  phone: string;
  defaultAddress: string | null;
}

interface CustomerAuthState {
  bySlug: Record<string, CustomerSession>;
  setSession: (slug: string, session: CustomerSession) => void;
  clearSession: (slug: string) => void;
}

export const useCustomerAuthStore = create<CustomerAuthState>()(
  persist(
    (set) => ({
      bySlug: {},
      setSession: (slug, session) =>
        set((state) => ({
          bySlug: {
            ...state.bySlug,
            [slug]: session,
          },
        })),
      clearSession: (slug) =>
        set((state) => {
          const next = { ...state.bySlug };
          delete next[slug];
          return { bySlug: next };
        }),
    }),
    {
      name: 'hps-customer-auth',
    },
  ),
);
