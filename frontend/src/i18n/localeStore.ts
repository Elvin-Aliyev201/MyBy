import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Locale } from '@/i18n/types';

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'az',
      setLocale: (locale) => {
        if (typeof document !== 'undefined') {
          document.documentElement.lang = locale;
        }
        set({ locale });
      },
    }),
    {
      name: 'hps-locale-storage',
      onRehydrateStorage: () => (state) => {
        if (typeof document !== 'undefined' && state?.locale) {
          document.documentElement.lang = state.locale;
        }
      },
    },
  ),
);
