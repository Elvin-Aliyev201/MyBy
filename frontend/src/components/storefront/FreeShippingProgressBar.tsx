import { CheckCircle2, Truck } from 'lucide-react';
import { tr } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/cn';

interface FreeShippingProgressBarProps {
  subtotal: number;
  threshold?: number | null;
  currency?: string;
  locale: Locale;
  className?: string;
}

export function FreeShippingProgressBar({
  subtotal,
  threshold,
  currency = 'AZN',
  locale,
  className,
}: FreeShippingProgressBarProps) {
  if (!threshold || threshold <= 0) {
    return null;
  }

  const remaining = Math.max(0, threshold - subtotal);
  const isUnlocked = remaining <= 0;
  const pct = Math.min(100, Math.max(0, Math.round((subtotal / threshold) * 100)));

  const message = isUnlocked
    ? tr(
        locale,
        'Pulsuz çatdırılma aktivdir!',
        'Free shipping unlocked!',
        'Бесплатная доставка активна!',
      )
    : tr(
        locale,
        `Pulsuz çatdırılma üçün daha ${formatCurrency(remaining, currency)} əlavə edin`,
        `Add ${formatCurrency(remaining, currency)} more for free shipping`,
        `Добавьте ещё ${formatCurrency(remaining, currency)} для бесплатной доставки`,
      );

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'p-3.5 border flex flex-col gap-2 transition-colors',
        isUnlocked
          ? 'border-emerald-500/35 bg-emerald-500/10'
          : 'border-[var(--sf-border)] bg-[var(--sf-surface-muted)]',
        className,
      )}
      style={{
        borderRadius: 'var(--sf-radius-control, var(--r-control))',
      }}
    >
      <div className="flex items-center justify-between gap-2 text-[12px] font-medium">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 min-w-0',
            isUnlocked
              ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
              : 'text-[var(--sf-text)]',
          )}
        >
          {isUnlocked ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
          ) : (
            <Truck
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--sf-primary, var(--blue-600))' }}
              aria-hidden
            />
          )}
          <span className="truncate">{message}</span>
        </span>
        <span
          className={cn(
            'font-mono text-[11px] tabular-nums shrink-0',
            isUnlocked
              ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
              : 'text-[var(--sf-text-muted)]',
          )}
        >
          {pct}%
        </span>
      </div>

      <div
        className="w-full h-2 rounded-full overflow-hidden"
        style={{
          background: isUnlocked
            ? 'rgba(16, 185, 129, 0.2)'
            : 'var(--sf-border, var(--border))',
        }}
      >
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300',
            isUnlocked && 'bg-emerald-500',
          )}
          style={{
            width: `${pct}%`,
            background: isUnlocked ? undefined : 'var(--sf-primary, var(--blue-600))',
          }}
        />
      </div>
    </div>
  );
}
