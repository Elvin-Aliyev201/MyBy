import { NavLink, useLocation } from 'react-router-dom';
import { ArrowLeft, Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Menu } from '@/components/ui/Menu';
import type { ShellNavItem } from './nav';

export interface ShellStoreSummary {
  id: string;
  name: string;
  slug: string;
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
  footerCard?: React.ReactNode;
}

function isNavItemActive(
  item: ShellNavItem,
  pathname: string,
  search: string,
): boolean {
  const [itemPath, itemSearch] = item.to.split('?');
  if (itemSearch) {
    const currentParams = new URLSearchParams(search);
    const targetParams = new URLSearchParams(itemSearch);
    const currentSection = currentParams.get('section') || 'layout';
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
  onNavigate,
}: {
  item: ShellNavItem;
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
  return (
    <Menu
      align="start"
      className="studio-switcher"
      heading="Mağaza seç"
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
          <span className="studio-switcher__text">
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
  backLabel = 'Bütün mağazalar',
  footerCard,
}: SidebarProps) {
  return (
    <nav
      className="sidebar"
      aria-label={
        variant === 'studio'
          ? 'Visual Studio bölmələri'
          : variant === 'storeAdmin'
            ? 'Mağaza idarəetməsi'
            : 'Əsas naviqasiya'
      }
    >
      {variant !== 'platform' && activeStore && (
        <div className="sidebar__studio-head">
          <NavLink to={backTo} className="sidebar__back" onClick={onNavigate}>
            <ArrowLeft size={15} aria-hidden /> {backLabel}
          </NavLink>
          <StoreSwitcher
            stores={stores}
            activeStore={activeStore}
            onSelectStore={onSelectStore}
          />
        </div>
      )}

      <div className="sidebar__group">
        {items.map((item) => (
          <SideLink key={item.to} item={item} onNavigate={onNavigate} />
        ))}
      </div>

      {footerCard}
    </nav>
  );
}
