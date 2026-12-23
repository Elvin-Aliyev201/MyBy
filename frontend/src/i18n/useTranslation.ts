import { az } from '@/i18n/az';
import { en } from '@/i18n/en';
import { ru } from '@/i18n/ru';
import { useLocaleStore } from '@/i18n/localeStore';
import type { Dictionary, Locale } from '@/i18n/types';

const DICTIONARIES: Record<Locale, Dictionary> = { az, en, ru };

export function tr<T>(locale: Locale, azValue: T, enValue: T, ruValue: T): T {
  return locale === 'en' ? enValue : locale === 'ru' ? ruValue : azValue;
}

export function getDictionary(locale?: Locale): Dictionary {
  const active = locale ?? useLocaleStore.getState().locale;
  return DICTIONARIES[active] ?? az;
}

export function useTranslation() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  return {
    t: DICTIONARIES[locale] ?? az,
    locale,
    setLocale,
  };
}
