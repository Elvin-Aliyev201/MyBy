import { useTranslation } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';

export function LanguageSwitcher() {
  const { locale, setLocale } = useTranslation();

  const options: { value: Locale; label: string }[] = [
    { value: 'az', label: 'AZ' },
    { value: 'en', label: 'EN' },
  ];

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="inline-flex items-center p-0.5 bg-surface-container border border-outline rounded shrink-0"
    >
      {options.map((opt) => {
        const active = locale === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setLocale(opt.value)}
            className={`px-2 py-0.5 rounded-xs font-mono text-[11px] font-medium transition-colors ${
              active
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
