import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { StatusPill } from '@/components/ui/Primitives';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col justify-between p-6 bg-surface-container-low text-on-surface subtle-grid-bg">
      <header className="flex items-center justify-between max-w-6xl w-full mx-auto">
        <Link to="/admin/stores" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center font-mono text-[11px] font-medium">
            HPS
          </div>
          <span className="font-headline text-[15px] font-semibold text-on-surface tracking-tight">
            HPS // Commerce
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <StatusPill tone="active" label="6-Slot Engine · Ready" breathe mono />
        </div>
      </header>

      <main className="flex items-center justify-center py-8">{children}</main>

      <footer className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-on-surface-variant">
        <span className="font-mono text-[11px]">HPS // CONFIGURABLE COMMERCE PLATFORM</span>
        <span className="font-mono text-[11px]">6-SLOT ENGINE · MODULAR MONOLITH</span>
      </footer>
    </div>
  );
}
