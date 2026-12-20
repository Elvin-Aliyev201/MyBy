import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { TopBar, type TopBarProps } from './TopBar';
import { Sidebar, type SidebarProps } from './Sidebar';

export interface ShellContext {
  search: string;
}

interface AppShellProps {
  topBar: Omit<TopBarProps, 'onOpenNav' | 'searchValue' | 'onSearchChange'>;
  sidebar: Omit<SidebarProps, 'onNavigate'>;
  mobilePlatformNav?: Omit<SidebarProps, 'onNavigate' | 'footerCard'>;
  children: (context: ShellContext) => ReactNode;
}

export function AppShell({
  topBar,
  sidebar,
  mobilePlatformNav,
  children,
}: AppShellProps) {
  const location = useLocation();
  const { locale } = useTranslation();
  const [navOpen, setNavOpen] = useState(false);
  const [search, setSearch] = useState('');
  const isStudio = sidebar.variant === 'studio';

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNavOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen]);

  return (
    <div className={cn('shell', isStudio && 'shell--studio')}>
      <a href="#main" className="skip-link">
        {tr(locale, 'Əsas məzmuna keç', 'Skip to main content', 'Перейти к основному содержанию')}
      </a>
      <TopBar
        {...topBar}
        onOpenNav={() => setNavOpen(true)}
        searchValue={search}
        onSearchChange={setSearch}
      />
      <div className="shell__body">
        <aside className="shell__sidebar">
          <Sidebar {...sidebar} compactRail={isStudio} />
        </aside>
        <main id="main" className="shell__main" tabIndex={-1}>
          {children({ search })}
        </main>
      </div>

      {navOpen && (
        <div
          className="drawer"
          role="dialog"
          aria-modal="true"
          aria-label={tr(locale, 'Naviqasiya', 'Navigation', 'Навигация')}
        >
          <button
            type="button"
            className="drawer__scrim"
            aria-label={tr(locale, 'Menyunu bağla', 'Close menu', 'Закрыть меню')}
            onClick={() => setNavOpen(false)}
          />
          <div className="drawer__panel">
            <button
              type="button"
              className="drawer__close"
              onClick={() => setNavOpen(false)}
              aria-label={tr(locale, 'Menyunu bağla', 'Close menu', 'Закрыть меню')}
            >
              <X size={20} />
            </button>
            {mobilePlatformNav && sidebar.variant !== 'platform' && (
              <Sidebar
                {...mobilePlatformNav}
                onNavigate={() => setNavOpen(false)}
              />
            )}
            <div
              className={
                mobilePlatformNav && sidebar.variant !== 'platform'
                  ? 'drawer__studio'
                  : undefined
              }
            >
              <Sidebar {...sidebar} onNavigate={() => setNavOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
