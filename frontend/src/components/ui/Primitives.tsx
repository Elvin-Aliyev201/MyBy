import type { ReactNode } from 'react';

export type StatusTone = 'active' | 'draft' | 'error' | 'neutral';

const TONE_DOT_CLASS: Record<StatusTone, string> = {
  active: 'bg-status-active',
  draft: 'bg-status-draft',
  error: 'bg-status-error',
  neutral: 'bg-primary',
};

interface StatusPillProps {
  tone: StatusTone;
  label: string;
  breathe?: boolean;
  mono?: boolean;
  className?: string;
}

export function StatusPill({
  tone,
  label,
  breathe = false,
  mono = false,
  className = '',
}: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 bg-surface/85 backdrop-blur-md border border-outline rounded-full ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${TONE_DOT_CLASS[tone]} ${
          breathe ? 'dot-breathe' : ''
        }`}
      />
      <span
        className={`${
          mono ? 'font-mono text-[11px]' : 'font-label text-[11px] font-medium'
        } text-on-surface leading-none`}
      >
        {label}
      </span>
    </span>
  );
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="glass-surface border border-dashed border-outline-strong rounded-xl p-10 flex flex-col items-center justify-center text-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-surface-container border border-outline flex items-center justify-center text-on-surface-variant">
        {icon}
      </div>
      <div className="flex flex-col gap-1 max-w-md">
        <h3 className="font-headline text-[16px] font-semibold text-on-surface">{title}</h3>
        <p className="font-body text-[13px] text-on-surface-variant">{description}</p>
      </div>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-black/50 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] overflow-hidden glass-card border border-outline-strong rounded-2xl p-6 flex flex-col gap-5`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-start justify-between gap-4 pb-3 border-b border-outline">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-[18px] font-semibold text-on-surface tracking-tight">
              {title}
            </h2>
            {subtitle ? (
              <p className="font-body text-[13px] text-on-surface-variant">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded border border-outline bg-surface flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto pr-1 flex-1 min-h-0">{children}</div>
      </div>
    </div>
  );
}

export function LoadingCardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="glass-surface border border-outline rounded-xl p-6 flex flex-col gap-4 animate-pulse"
        >
          <div className="h-5 w-2/3 bg-surface-container rounded" />
          <div className="h-4 w-1/3 bg-surface-container rounded" />
          <div className="h-24 w-full bg-surface-container-low rounded-lg" />
          <div className="h-9 w-full bg-surface-container rounded" />
        </div>
      ))}
    </div>
  );
}
