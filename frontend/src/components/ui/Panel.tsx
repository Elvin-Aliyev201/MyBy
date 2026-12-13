import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  flush?: boolean;
  as?: 'section' | 'aside' | 'div';
}

export function Panel({ title, description, actions, flush, as: Tag = 'section', className, children, ...rest }: PanelProps) {
  return (
    <Tag className={cn('panel', flush && 'panel--flush', className)} {...rest}>
      {(title || actions) && (
        <header className="panel__head">
          <div className="panel__titles">
            {title && <h2 className="panel__title">{title}</h2>}
            {description && <p className="panel__desc">{description}</p>}
          </div>
          {actions && <div className="panel__actions">{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  );
}

export function PanelSection({ title, children, className }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('panel__section', className)}>
      {title && <h3 className="panel__subtitle">{title}</h3>}
      {children}
    </div>
  );
}
