import { cn } from '@/lib/cn';

export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={cn('logo-mark', className)} aria-hidden>
      <defs>
        <linearGradient id="hps-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38BDF8" />
          <stop offset="1" stopColor="#2E7BFF" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="12.5" height="12.5" rx="4" fill="url(#hps-a)" />
      <path d="M17.5 2h8.5a4 4 0 0 1 4 4v4.5a4 4 0 0 1-4 4h-8.5z" fill="#38BDF8" />
      <path d="M2 17.5h12.5V26a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" fill="#38BDF8" />
      <rect x="17.5" y="17.5" width="12.5" height="12.5" rx="4" fill="url(#hps-a)" />
    </svg>
  );
}

export function Logo({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <span className={cn('logo', `logo--${tone}`)}>
      <LogoMark />
      <span className="logo__word">HPS</span>
    </span>
  );
}
