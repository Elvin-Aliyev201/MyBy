import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface FormSectionProps {
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  columns?: 1 | 2 | 3;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function FormSection({
  title,
  description,
  aside,
  columns = 2,
  footer,
  children,
  className,
}: FormSectionProps) {
  return (
    <section className={cn('form-section', className)}>
      <header className="form-section__head">
        <div>
          <h3 className="form-section__title">{title}</h3>
          {description && <p className="form-section__desc">{description}</p>}
        </div>
        {aside && <div>{aside}</div>}
      </header>
      <div
        className={cn(
          'form-section__grid',
          columns === 1 && 'form-section__grid--1',
          columns === 3 && 'form-section__grid--3',
        )}
      >
        {children}
      </div>
      {footer && <footer className="form-section__foot">{footer}</footer>}
    </section>
  );
}
