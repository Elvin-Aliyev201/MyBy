import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ArrowLeft, Check, ChevronsUpDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/cn';
import { resolveMediaUrl } from '@/lib/format';
import { Menu } from '@/components/ui/Menu';
import { tr, useTranslation } from '@/i18n/useTranslation';
import type { ShellNavItem } from './nav';

export interface ShellStoreSummary {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
}

export interface SidebarProps {
  variant: 'platform' | 'storeAdmin' | 'studio';
  items: ShellNavItem[];
  stores: ShellStoreSummary[];
  activeStore: ShellStoreSummary | null;
  onSelectStore: (tenantId: string) => void;
  onNavigate?: () => void;
  backTo?: string;
  backLabel?: string;
  compactRail?: boolean;
  onToggleRail?: () => void;
  footerCard?: React.ReactNode;
}

function isNavItemActive(
  item: ShellNavItem,
  pathname: string,
  search: string,
): boolean {
  if (item.matchFn) {
    return item.matchFn(pathname);
  }
  const [itemPath, itemSearch] = item.to.split('?');
  if (itemSearch) {
    const currentParams = new URLSearchParams(search);
    const targetParams = new URLSearchParams(itemSearch);
    const rawSection = currentParams.get('section') || 'builder';
    const currentSection = rawSection === 'layout' ? 'builder' : rawSection;
    const targetSection = targetParams.get('section');
    return pathname === itemPath && currentSection === targetSection;
  }
  if (item.match) {
    return pathname.includes(item.match);
  }
  if (item.end) {
    return pathname === itemPath;
  }
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

function SideLink({
  item,
  compactRail,
  onNavigate,
}: {
  item: ShellNavItem;
  compactRail?: boolean;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const Icon = item.icon;
  const active = isNavItemActive(item, location.pathname, location.search);

  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      className={cn('side-link', active && 'is-active')}
      aria-current={active ? 'page' : undefined}
      title={compactRail ? item.label : undefined}
      aria-label={compactRail ? item.label : undefined}
    >
      <Icon className="side-link__icon" aria-hidden />
      <span className="side-link__label">{item.label}</span>
      {item.count !== undefined && (
        <span className="side-link__count tabular">{item.count}</span>
      )}
    </NavLink>
  );
}

function StoreSwitcher({
  stores,
  activeStore,
  onSelectStore,
}: {
  stores: ShellStoreSummary[];
  activeStore: ShellStoreSummary;
  onSelectStore: (tenantId: string) => void;
}) {
  const { locale } = useTranslation();
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setLogoError(false);
  }, [activeStore.logoUrl]);

  const resolvedLogo = activeStore.logoUrl ? resolveMediaUrl(activeStore.logoUrl) : '';

  return (
    <Menu
      align="start"
      className="studio-switcher"
      heading={tr(locale, 'Mağaza seç', 'Select store', 'Выберите магазин')}
      items={stores.map((store) => ({
        id: store.id,
        label: store.name,
        selected: store.id === activeStore.id,
        icon:
          store.id === activeStore.id ? (
            <Check />
          ) : (
            <span style={{ width: 16 }} />
          ),
        onSelect: () => onSelectStore(store.id),
      }))}
      trigger={({ open, toggle, menuId }) => (
        <button
          type="button"
          className="studio-switcher__trigger"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={toggle}
        >
          {resolvedLogo && !logoError ? (
            <img
              src={resolvedLogo}
              alt=""
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                objectFit: 'cover',
                flexShrink: 0,
              }}
              onError={() => setLogoError(true)}
            />
          ) : null}
          <span className="studio-switcher__text" style={{ flex: 1 }}>
            <span className="studio-switcher__name">{activeStore.name}</span>
            <span className="studio-switcher__slug">/s/{activeStore.slug}</span>
          </span>
          <ChevronsUpDown size={16} aria-hidden />
        </button>
      )}
    />
  );
}

export function Sidebar({
  variant,
  items,
  stores,
  activeStore,
  onSelectStore,
  onNavigate,
  backTo = '/admin/stores',
  backLabel,
  compactRail = false,
  onToggleRail,
  footerCard,
}: SidebarProps) {
  const { locale } = useTranslation();
  const resolvedBackLabel = backLabel ?? tr(locale, 'Bütün mağazalar', 'All stores', 'Все магазины');
  const toggleLabel = compactRail
    ? tr(locale, 'Yan paneli aç', 'Expand sidebar', 'Развернуть панель')
    : tr(locale, 'Yan paneli yığ', 'Collapse sidebar', 'Свернуть панель');

  return (
    <nav
      className={cn('sidebar', compactRail && 'sidebar--rail')}
      aria-label={
        variant === 'studio'
          ? tr(locale, 'Səhifə Redaktoru bölmələri', 'Store Studio sections', 'Разделы редактора сайта')
          : variant === 'storeAdmin'
            ? tr(locale, 'Mağaza idarəetməsi', 'Store administration', 'Управление магазином')
            : tr(locale, 'Əsas naviqasiya', 'Main navigation', 'Основная навигация')
      }
    >
      {variant !== 'platform' && activeStore && (
        <div className="sidebar__studio-head">
          {compactRail ? (
            <NavLink
              to={backTo}
              className="sidebar__back sidebar__back--rail"
              onClick={onNavigate}
              title={resolvedBackLabel}
              aria-label={resolvedBackLabel}
            >
              <ArrowLeft size={16} aria-hidden />
            </NavLink>
          ) : (
            <>
              <NavLink to={backTo} className="sidebar__back" onClick={onNavigate}>
                <ArrowLeft size={15} aria-hidden /> {resolvedBackLabel}
              </NavLink>
              <StoreSwitcher
                stores={stores}
                activeStore={activeStore}
                onSelectStore={onSelectStore}
              />
            </>
          )}
        </div>
      )}

      <div className="sidebar__group">
        {items.map((item) => (
          <SideLink
            key={item.id}
            item={item}
            compactRail={compactRail}
            onNavigate={onNavigate}
          />
        ))}
      </div>

      {!compactRail && footerCard}

      {onToggleRail ? (
        <button
          type="button"
          className="sidebar__rail-toggle"
          onClick={onToggleRail}
          title={toggleLabel}
          aria-label={toggleLabel}
        >
          {compactRail ? (
            <PanelLeftOpen size={17} aria-hidden />
          ) : (
            <>
              <PanelLeftClose size={16} aria-hidden />
              <span className="sidebar__rail-toggle-label">{toggleLabel}</span>
            </>
          )}
        </button>
      ) : null}
    </nav>
  );
}
