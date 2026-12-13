import type { ReactNode } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { HpsLogo } from '@/components/brand/HpsLogo';
import { Badge } from '@/components/ui/Badge';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { useTranslation } from '@/i18n/useTranslation';

interface AuthLayoutProps {
  children?: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '32px 16px',
        background:
          'radial-gradient(60% 45% at 50% 0%, color-mix(in srgb, var(--cyan-400) 14%, transparent), transparent 70%), radial-gradient(50% 40% at 85% 20%, color-mix(in srgb, var(--blue-500) 16%, transparent), transparent 72%), linear-gradient(180deg, var(--navy-900), var(--navy-950))',
        color: 'var(--navy-text)',
      }}
    >
      <header
        style={{
          width: '100%',
          maxWidth: '1120px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <Badge tone="success" dot className="hidden sm:inline-flex">
          {t.auth.engineReady}
        </Badge>
        <Link
          to="/about"
          data-help-key="aboutLink"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 10px',
            borderRadius: 'var(--r-small)',
            border: '1px solid var(--navy-line)',
            background: 'color-mix(in srgb, var(--navy-850) 80%, transparent)',
            color: 'var(--navy-text)',
            fontSize: 'var(--fs-12)',
            fontWeight: 600,
          }}
        >
          <BookOpen size={16} aria-hidden style={{ color: 'var(--cyan-400)' }} />
          <span>{t.help.aboutLinkLabel}</span>
        </Link>
        <HelpTriggerButton />
        <LanguageSwitcher />
      </header>

      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 0',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '460px',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Link
              to="/admin/stores"
              aria-label={t.common.brandFull}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                borderRadius: 'var(--r-small)',
              }}
            >
              <span className="logo logo--dark" style={{ color: '#fff' }}>
                <HpsLogo size={46} tagline intro />
              </span>
            </Link>
          </div>

          <div style={{ color: 'var(--text)' }}>{children ?? <Outlet />}</div>
        </div>
      </main>

      <footer
        style={{
          width: '100%',
          maxWidth: '460px',
          margin: '0 auto',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          color: 'var(--navy-text-dim)',
          fontSize: 'var(--fs-11)',
        }}
      >
        <span>{t.auth.footerTagline}</span>
        <span>{t.auth.footerMeta}</span>
      </footer>
    </div>
  );
}
