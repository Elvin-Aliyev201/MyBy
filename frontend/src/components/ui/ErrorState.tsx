import type { ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/cn';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { Button } from './Button';

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  actions?: ReactNode;
  className?: string;
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  actions,
  className,
}: ErrorStateProps) {
  const { locale } = useTranslation();
  const resolvedTitle =
    title ??
    tr(
      locale,
      'Məlumatı yükləmək mümkün olmadı',
      'Failed to load data',
      'Не удалось загрузить данные',
    );
  const resolvedDescription =
    description ??
    tr(
      locale,
      'Serverlə əlaqə və ya sorğu zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.',
      'An error occurred while communicating with the server. Please try again.',
      'Произошла ошибка при обращении к серверу. Пожалуйста, попробуйте ещё раз.',
    );
  const resolvedRetryLabel =
    retryLabel ?? tr(locale, 'Yenidən yoxla', 'Try again', 'Повторить');

  return (
    <div className={cn('panel empty error-state', className)} role="alert">
      <span className="empty__icon" aria-hidden>
        <AlertTriangle size={22} />
      </span>
      <h2 className="empty__title">{resolvedTitle}</h2>
      <p className="empty__text">{resolvedDescription}</p>
      {(onRetry || actions) && (
        <div className="empty__actions">
          {onRetry && (
            <Button
              variant="secondary"
              leadingIcon={<RefreshCw size={16} />}
              onClick={onRetry}
            >
              {resolvedRetryLabel}
            </Button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}
