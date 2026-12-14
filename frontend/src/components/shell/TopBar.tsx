import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LogOut,
  Menu as MenuIcon,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { resolveMediaUrl } from '@/lib/format';
import { IconButton } from '@/components/ui/Button';
import { Menu } from '@/components/ui/Menu';
import { Logo } from './Logo';
import type { ShellNavItem } from './nav';
import type { Locale } from '@/i18n/types';

export interface TopBarProps {
  onOpenNav: () => void;
  navItems: ShellNavItem[];
  searchValue: string;
  onSearchChange: (value: string) => void;
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  userName: string;
  userEmail: string;
  userInitials: string;
  userAvatarUrl?: string | null;
  onNavigateSecurity: () => void;
  onLogout: () => void;
  rightExtras?: ReactNode;
}

export function TopBar({
  onOpenNav,
  navItems,
  searchValue,
  onSearchChange,
  locale,
  onChangeLocale,
  userName,
  userEmail,
  userInitials,
  userAvatarUrl,
  onNavigateSecurity,
  onLogout,
  rightExtras,
}: TopBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [userAvatarUrl]);

  const resolvedAvatarUrl = userAvatarUrl ? resolveMediaUrl(userAvatarUrl) : '';

  return (
    <header className="topbar glass glass--bar">
      <div className="topbar__brand">
        <IconButton
          label="Menyunu aç"
          tone="dark"
          className="topbar__burger"
          onClick={onOpenNav}
        >
          <MenuIcon />
        </IconButton>
        <NavLink
          to="/admin/stores"
          className="topbar__home"
          aria-label="HPS ana səhifə"
        >
          <Logo tone="dark" />
        </NavLink>
        <span className="topbar__divider" aria-hidden />
        <span className="topbar__product">Admin Studiyası</span>
      </div>

      <div className="topbar__main">
        <nav className="topnav" aria-label="Bölmələr">
          {navItems.map((item) => {
            const active = item.matchFn
              ? item.matchFn(location.pathname)
              : item.match
                ? location.pathname.includes(item.match)
                : item.end
                  ? location.pathname === item.to
                  : location.pathname.startsWith(item.to.split('?')[0]!);
            return (
              <NavLink
                key={item.label}
                to={item.to}
                className={cn('topnav__item', active && 'is-active')}
                aria-current={active ? 'page' : undefined}
              >
                {active && <span className="topnav__dot" aria-hidden />}
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="topbar__tools">
          <form
            role="search"
            className="topbar__search"
            onSubmit={(event) => {
              event.preventDefault();
              if (location.pathname !== '/admin/stores') {
                navigate('/admin/stores');
              }
            }}
          >
            <Search size={18} aria-hidden />
            <label htmlFor="global-search" className="sr-only">
              Mağazalarda axtar
            </label>
            <input
              id="global-search"
              type="search"
              placeholder="Mağazalarda axtar"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </form>

          {rightExtras}

          <div className="lang-switch" role="group" aria-label="İnterfeys dili">
            {(['az', 'en', 'ru'] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={locale === code}
                className={cn('lang-switch__item', locale === code && 'is-active')}
                onClick={() => onChangeLocale(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          <Menu
            heading={userEmail}
            items={[
              {
                id: 'profile',
                label: 'Hesab və təhlükəsizlik',
                icon: <ShieldCheck />,
                onSelect: onNavigateSecurity,
              },
              {
                id: 'stores',
                label: 'Mağazalarım',
                icon: <User />,
                onSelect: () => navigate('/admin/stores'),
              },
              {
                id: 'logout',
                label: 'Çıxış',
                icon: <LogOut />,
                onSelect: onLogout,
              },
            ]}
            trigger={({ open, toggle, menuId }) => (
              <button
                type="button"
                className="user-chip"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={toggle}
              >
                <span className="user-chip__avatar" aria-hidden>
                  {resolvedAvatarUrl && !imgError ? (
                    <img
                      src={resolvedAvatarUrl}
                      alt=""
                      className="user-chip__avatar-img"
                      onError={() => setImgError(true)}
                    />
                  ) : (
                    userInitials
                  )}
                </span>
                <span className="user-chip__name">{userName}</span>
                <ChevronDown size={16} aria-hidden />
              </button>
            )}
          />
        </div>
      </div>
    </header>
  );
}
