import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { StatusPill } from '@/components/ui/Primitives';
import { useTranslation } from '@/i18n/useTranslation';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex flex-col justify-between p-6 bg-surface-container-low text-on-surface subtle-grid-bg">
      <header className="flex items-center justify-between max-w-6xl w-full mx-auto gap-3">
        <Link to="/admin/stores" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center font-mono text-[11px] font-medium">
            {t.common.brandShort}
          </div>
          <span className="font-headline text-[15px] font-semibold text-on-surface tracking-tight">
            {t.common.brandFull}
          </span>
        </Link>
        <div className="flex items-center gap-2.5">
          <StatusPill tone="active" label={t.auth.engineReady} breathe mono className="hidden sm:inline-flex" />
          <Link
            to="/about"
            data-help-key="aboutLink"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-on-surface-variant" />
            <span>{t.help.aboutLinkLabel}</span>
          </Link>
          <HelpTriggerButton />
          <LanguageSwitcher />
        </div>
      </header>

      <main className="flex items-center justify-center py-8">{children}</main>

      <footer className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-on-surface-variant">
        <span className="font-mono text-[11px]">{t.auth.footerTagline}</span>
        <span className="font-mono text-[11px]">{t.auth.footerMeta}</span>
      </footer>
    </div>
  );
}
