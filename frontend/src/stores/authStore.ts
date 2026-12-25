import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AuthUser {
  userId: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  platformRole?: number | string | null;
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
  updateUser: (patch: Partial<AuthUser>) => void;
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
        set((state) => ({
          user,
          accessToken,
          refreshToken,
          activeTenantId: state.user?.userId === user.userId ? state.activeTenantId : null,
        })),
      updateUser: (patch) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...patch } : null,
        })),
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
