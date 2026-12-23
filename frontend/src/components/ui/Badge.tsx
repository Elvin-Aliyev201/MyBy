import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'success' | 'info' | 'neutral' | 'warning' | 'danger';

interface BadgeProps {
  tone?: Tone;
  dot?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', dot, icon, children, className }: BadgeProps) {
  return (
    <span className={cn('badge', `badge--${tone}`, className)}>
      {dot && <span className="badge__dot" aria-hidden />}
      {icon && <span className="badge__icon" aria-hidden>{icon}</span>}
      {children}
    </span>
  );
}
