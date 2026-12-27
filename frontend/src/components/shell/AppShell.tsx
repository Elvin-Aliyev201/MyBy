import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { TopBar, type TopBarProps } from './TopBar';
import { Sidebar, type SidebarProps } from './Sidebar';
import { CommandPalette } from './CommandPalette';

const MemarCompanionWidget = lazy(() => import('@/components/ai/MemarCompanionWidget'));

export interface ShellContext {
  search: string;
}

interface AppShellProps {
  topBar: Omit<TopBarProps, 'onOpenNav' | 'searchValue' | 'onSearchChange'>;
  sidebar: Omit<SidebarProps, 'onNavigate'>;
  mobilePlatformNav?: Omit<SidebarProps, 'onNavigate' | 'footerCard'>;
  children: (context: ShellContext) => ReactNode;
}

const ADMIN_SIDEBAR_COLLAPSED_KEY = 'hps.adminSidebarCollapsed';
const STUDIO_SIDEBAR_EXPANDED_KEY = 'hps.studioSidebarExpanded';

function readStoredFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeStoredFlag(key: string, value: boolean): void {
  try {
    window.localStorage.setItem(key, value ? '1' : '0');
  } catch {
    return;
  }
}

export function AppShell({
  topBar,
  sidebar,
  mobilePlatformNav,
  children,
}: AppShellProps) {
  const location = useLocation();
  const { tenantId } = useParams<{ tenantId?: string }>();
  const { locale } = useTranslation();
  const [navOpen, setNavOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [adminCollapsed, setAdminCollapsed] = useState<boolean>(() =>
    readStoredFlag(ADMIN_SIDEBAR_COLLAPSED_KEY),
  );
  const [studioExpanded, setStudioExpanded] = useState<boolean>(() =>
    readStoredFlag(STUDIO_SIDEBAR_EXPANDED_KEY),
  );
  const isStudio = sidebar.variant === 'studio';
  const isRail = isStudio ? !studioExpanded : adminCollapsed;

  const toggleSidebar = () => {
    if (isStudio) {
      setStudioExpanded((prev) => {
        const next = !prev;
        writeStoredFlag(STUDIO_SIDEBAR_EXPANDED_KEY, next);
        return next;
      });
      return;
    }
    setAdminCollapsed((prev) => {
      const next = !prev;
      writeStoredFlag(ADMIN_SIDEBAR_COLLAPSED_KEY, next);
      return next;
    });
  };

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNavOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen]);

  return (
    <div className={cn('shell', isStudio && 'shell--studio', isRail && 'shell--rail')}>
      <a href="#main" className="skip-link">
        {tr(locale, 'Əsas məzmuna keç', 'Skip to main content', 'Перейти к основному содержанию')}
      </a>
      <TopBar
        {...topBar}
        onOpenNav={() => setNavOpen(true)}
        searchValue={search}
        onSearchChange={setSearch}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
      />
      <div className="shell__body">
        <aside className="shell__sidebar">
          <Sidebar
            {...sidebar}
            compactRail={isRail}
            onToggleRail={toggleSidebar}
          />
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

      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />

      <Suspense fallback={null}>
        <MemarCompanionWidget tenantId={tenantId} />
      </Suspense>
    </div>
  );
}
