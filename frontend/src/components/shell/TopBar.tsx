import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ChevronDown,
  HelpCircle,
  LogOut,
  Menu as MenuIcon,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { resolveMediaUrl } from '@/lib/format';
import { IconButton } from '@/components/ui/Button';
import { Menu, type MenuItem } from '@/components/ui/Menu';
import { Logo } from './Logo';
import type { ShellNavItem } from './nav';
import type { Locale } from '@/i18n/types';
import { tr } from '@/i18n/useTranslation';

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
  onOpenCommandPalette?: () => void;
  helpItems?: MenuItem[];
  rightExtras?: ReactNode;
}

const LOCALE_OPTIONS: Array<{ code: Locale; label: string }> = [
  { code: 'az', label: 'Azərbaycan (AZ)' },
  { code: 'en', label: 'English (EN)' },
  { code: 'ru', label: 'Русский (RU)' },
];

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
  onOpenCommandPalette,
  helpItems,
  rightExtras,
}: TopBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const shortcutLabel =
    typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)
      ? '⌘K'
      : 'Ctrl K';

  useEffect(() => {
    setImgError(false);
  }, [userAvatarUrl]);

  const resolvedAvatarUrl = userAvatarUrl ? resolveMediaUrl(userAvatarUrl) : '';

  return (
    <header className="topbar glass glass--bar">
      <div className="topbar__brand">
        <IconButton
          label={tr(locale, 'Menyunu aç', 'Open menu', 'Открыть меню')}
          tone="dark"
          className="topbar__burger"
          onClick={onOpenNav}
        >
          <MenuIcon />
        </IconButton>
        <NavLink
          to="/admin/stores"
          className="topbar__home"
          aria-label={tr(locale, 'HPS ana səhifə', 'HPS home', 'Главная HPS')}
        >
          <Logo tone="dark" />
        </NavLink>
        <span className="topbar__divider" aria-hidden />
        <span className="topbar__product">{tr(locale, 'Admin Studiyası', 'Admin Studio', 'Админ-студия')}</span>
      </div>

      <div className="topbar__main">
        <nav className="topnav" aria-label={tr(locale, 'Bölmələr', 'Sections', 'Разделы')}>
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
                key={item.id}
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
              {tr(locale, 'Mağazalarda axtar', 'Search stores', 'Поиск по магазинам')}
            </label>
            <input
              id="global-search"
              type="search"
              placeholder={tr(locale, 'Mağazalarda axtar', 'Search stores', 'Поиск по магазинам')}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {onOpenCommandPalette ? (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title={tr(locale, 'Sürətli keçid', 'Quick jump', 'Быстрый переход')}
                aria-label={tr(locale, 'Əmrlər panelini aç', 'Open command palette', 'Открыть палитру команд')}
                className="hidden sm:inline-flex items-center shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold leading-none cursor-pointer transition-colors"
                style={{
                  background: 'var(--surface-2)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-2)',
                  fontFamily: 'inherit',
                }}
              >
                {shortcutLabel}
              </button>
            ) : null}
          </form>

          {rightExtras}

          <Menu
            className="lang-menu"
            heading={tr(locale, 'İnterfeys dili', 'Interface language', 'Язык интерфейса')}
            items={LOCALE_OPTIONS.map((option) => ({
              id: option.code,
              label: option.label,
              selected: locale === option.code,
              onSelect: () => onChangeLocale(option.code),
            }))}
            trigger={({ open, toggle, menuId }) => (
              <button
                type="button"
                className="lang-menu__trigger"
                aria-label={tr(locale, 'İnterfeys dili', 'Interface language', 'Язык интерфейса')}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={toggle}
              >
                <span>{locale.toUpperCase()}</span>
                <ChevronDown size={14} aria-hidden />
              </button>
            )}
          />

          <Menu
            className="help-menu"
            heading={tr(locale, 'Kömək və bələdçi', 'Help & Guide', 'Помощь и справка')}
            items={
              helpItems && helpItems.length > 0
                ? helpItems
                : [
                    {
                      id: 'about',
                      label: tr(locale, 'Haqqımızda', 'About', 'О платформе'),
                      icon: <BookOpen />,
                      onSelect: () => navigate('/about'),
                    },
                  ]
            }
            trigger={({ open, toggle, menuId }) => (
              <button
                type="button"
                className="help-menu__trigger"
                aria-label={tr(locale, 'Kömək menyusu', 'Help menu', 'Меню помощи')}
                title={tr(locale, 'Kömək', 'Help', 'Помощь')}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={toggle}
              >
                <HelpCircle size={17} aria-hidden />
              </button>
            )}
          />

          <Menu
            heading={userEmail}
            items={[
              {
                id: 'profile',
                label: tr(locale, 'Hesab və təhlükəsizlik', 'Account & Security', 'Аккаунт и безопасность'),
                icon: <ShieldCheck />,
                onSelect: onNavigateSecurity,
              },
              {
                id: 'stores',
                label: tr(locale, 'Mağazalarım', 'My Stores', 'Мои магазины'),
                icon: <User />,
                onSelect: () => navigate('/admin/stores'),
              },
              {
                id: 'about',
                label: tr(locale, 'Haqqımızda', 'About', 'О платформе'),
                icon: <BookOpen />,
                onSelect: () => navigate('/about'),
              },
              {
                id: 'logout',
                label: tr(locale, 'Çıxış', 'Sign out', 'Выйти'),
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
