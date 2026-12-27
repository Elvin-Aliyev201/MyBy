import { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { tr, useTranslation } from '@/i18n/useTranslation';

const TERM_OPTIONS = [3, 6, 12, 18] as const;

interface InstallmentCalculatorCardProps {
  price: number;
  currency: string;
  defaultMonths?: number | null;
}

export function InstallmentCalculatorCard({
  price,
  currency,
  defaultMonths,
}: InstallmentCalculatorCardProps) {
  const { locale } = useTranslation();

  const resolveInitialMonths = (value: number | null | undefined): number => {
    if (typeof value === 'number' && TERM_OPTIONS.includes(value as (typeof TERM_OPTIONS)[number])) {
      return value;
    }
    return 12;
  };

  const [months, setMonths] = useState<number>(() => resolveInitialMonths(defaultMonths));

  useEffect(() => {
    setMonths(resolveInitialMonths(defaultMonths));
  }, [defaultMonths]);

  if (!Number.isFinite(price) || price <= 0) {
    return null;
  }

  const monthlyPayment = price / months;

  return (
    <div
      className="mt-2 p-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface-muted)] flex flex-col gap-2.5"
      aria-label={tr(
        locale,
        'Taksit kalkulyatoru',
        'Installment calculator',
        'Калькулятор рассрочки',
      )}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--sf-text)]">
          <CalendarClock className="w-3.5 h-3.5 text-[var(--sf-primary)]" aria-hidden />
          {tr(
            locale,
            'Hissə-hissə ödəniş (0%)',
            'Monthly installment (0%)',
            'Рассрочка (0%)',
          )}
        </span>
        <span className="text-[12px] text-[var(--sf-text-muted)] tabular-nums">
          {tr(
            locale,
            `Cəmi: ${formatCurrency(price, currency)}`,
            `Total: ${formatCurrency(price, currency)}`,
            `Итого: ${formatCurrency(price, currency)}`,
          )}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" role="group">
        {TERM_OPTIONS.map((term) => {
          const isActive = months === term;
          return (
            <button
              key={term}
              type="button"
              aria-pressed={isActive}
              onClick={() => setMonths(term)}
              className="h-8 px-2 rounded-[var(--sf-radius-control)] text-[12px] font-semibold tabular-nums transition-colors cursor-pointer"
              style={{
                background: isActive ? 'var(--sf-primary)' : 'var(--sf-surface)',
                color: isActive ? 'var(--sf-on-primary)' : 'var(--sf-text)',
                border: `1px solid ${isActive ? 'var(--sf-primary)' : 'var(--sf-border)'}`,
              }}
            >
              {tr(locale, `${term} ay`, `${term} mo`, `${term} мес`)}
            </button>
          );
        })}
      </div>

      <div className="flex items-baseline justify-between gap-2 pt-0.5">
        <span className="text-[12px] text-[var(--sf-text-muted)]">
          {tr(
            locale,
            'Aylıq ödəniş',
            'Monthly payment',
            'Ежемесячный платёж',
          )}
        </span>
        <span className="text-[16px] font-bold text-[var(--sf-primary)] tabular-nums">
          {tr(
            locale,
            `${months} ay × ${formatCurrency(monthlyPayment, currency)}/ay`,
            `${months} mo × ${formatCurrency(monthlyPayment, currency)}/mo`,
            `${months} мес × ${formatCurrency(monthlyPayment, currency)}/мес`,
          )}
        </span>
      </div>
    </div>
  );
}
