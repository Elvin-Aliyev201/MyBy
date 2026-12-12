import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AuthUser {
  userId: string;
  email: string;
  fullName: string;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  activeTenantId: string | null;
  setSession: (payload: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
  }) => void;
  setActiveTenantId: (tenantId: string | null) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      activeTenantId: null,
      setSession: ({ user, accessToken, refreshToken }) =>
        set({ user, accessToken, refreshToken }),
      setActiveTenantId: (activeTenantId) => set({ activeTenantId }),
      clearSession: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          activeTenantId: null,
        }),
    }),
    {
      name: 'hps-auth-storage',
    },
  ),
);
