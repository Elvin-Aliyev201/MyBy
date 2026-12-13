import type { ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/cn';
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
  title = 'Məlumatı yükləmək mümkün olmadı',
  description = 'Serverlə əlaqə və ya sorğu zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.',
  onRetry,
  retryLabel = 'Yenidən yoxla',
  actions,
  className,
}: ErrorStateProps) {
  return (
    <div className={cn('panel empty error-state', className)} role="alert">
      <span className="empty__icon" aria-hidden>
        <AlertTriangle size={22} />
      </span>
      <h2 className="empty__title">{title}</h2>
      <p className="empty__text">{description}</p>
      {(onRetry || actions) && (
        <div className="empty__actions">
          {onRetry && (
            <Button
              variant="secondary"
              leadingIcon={<RefreshCw size={16} />}
              onClick={onRetry}
            >
              {retryLabel}
            </Button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}
