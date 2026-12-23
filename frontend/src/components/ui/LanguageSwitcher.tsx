import { cn } from '@/lib/cn';
import { useTranslation } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';

export function LanguageSwitcher() {
  const { locale, setLocale } = useTranslation();

  const options: { value: Locale; label: string }[] = [
    { value: 'az', label: 'AZ' },
    { value: 'en', label: 'EN' },
    { value: 'ru', label: 'RU' },
  ];

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="lang-switch"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '2px',
        padding: '2px',
        background: 'var(--sf-surface, var(--surface))',
        border: '1px solid var(--sf-border, var(--border))',
        borderRadius: 'var(--sf-radius-control, var(--r-small))',
        flexShrink: 0,
      }}
    >
      {options.map((opt) => {
        const active = locale === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setLocale(opt.value)}
            className={cn('lang-switch__item', active && 'is-active')}
            style={{
              padding: '4px 8px',
              borderLeft: 'none',
              borderRadius: 'calc(var(--sf-radius-control, var(--r-small)) - 2px)',
              fontSize: 'var(--fs-12)',
              lineHeight: 1.2,
              background: active ? 'var(--sf-primary, var(--blue-600))' : 'transparent',
              color: active
                ? 'var(--sf-on-primary, var(--surface))'
                : 'var(--sf-text-muted, var(--text-2))',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
