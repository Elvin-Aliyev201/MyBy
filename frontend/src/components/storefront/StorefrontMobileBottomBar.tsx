import { Link, useLocation } from 'react-router-dom';
import { Home, Search, ShoppingBag, SlidersHorizontal, User } from 'lucide-react';
import { cn } from '@/lib/cn';
import { tr, useTranslation } from '@/i18n/useTranslation';

interface StorefrontMobileBottomBarProps {
  slug: string;
  cartItemCount: number;
  cartEnabled: boolean;
  customersEnabled: boolean;
  hasAnySidebar: boolean;
  onResetHome: () => void;
  onOpenFilters: () => void;
  onFocusSearch: () => void;
  onOpenCart: () => void;
}

export function StorefrontMobileBottomBar({
  slug,
  cartItemCount,
  cartEnabled,
  customersEnabled,
  hasAnySidebar,
  onResetHome,
  onOpenFilters,
  onFocusSearch,
  onOpenCart,
}: StorefrontMobileBottomBarProps) {
  const { locale } = useTranslation();
  const { pathname } = useLocation();
  const basePath = `/s/${slug}`;
  const isHomeActive = pathname === basePath || pathname === `${basePath}/`;
  const isAccountActive = pathname === `${basePath}/account`;

  return (
    <nav
      className="sf-mobile-nav"
      aria-label={tr(locale, 'Mobil menyu', 'Mobile navigation', 'Мобильное меню')}
    >
      <button
        type="button"
        className={cn('sf-mobile-nav__item', isHomeActive && 'is-active')}
        onClick={onResetHome}
      >
        <Home size={19} aria-hidden="true" />
        <span>{tr(locale, 'Ana səhifə', 'Home', 'Главная')}</span>
      </button>

      <button
        type="button"
        className="sf-mobile-nav__item"
        onClick={hasAnySidebar ? onOpenFilters : onResetHome}
      >
        <SlidersHorizontal size={19} aria-hidden="true" />
        <span>{tr(locale, 'Kataloq', 'Catalog', 'Каталог')}</span>
      </button>

      <button type="button" className="sf-mobile-nav__item" onClick={onFocusSearch}>
        <Search size={19} aria-hidden="true" />
        <span>{tr(locale, 'Axtarış', 'Search', 'Поиск')}</span>
      </button>

      {cartEnabled ? (
        <button type="button" className="sf-mobile-nav__item" onClick={onOpenCart}>
          <ShoppingBag size={19} aria-hidden="true" />
          {cartItemCount > 0 ? (
            <span className="sf-mobile-nav__badge">{cartItemCount > 99 ? '99+' : cartItemCount}</span>
          ) : null}
          <span>{tr(locale, 'Səbət', 'Cart', 'Корзина')}</span>
        </button>
      ) : (
        <div className="sf-mobile-nav__item" aria-hidden="true" />
      )}

      {customersEnabled ? (
        <Link
          to={`${basePath}/account`}
          className={cn('sf-mobile-nav__item', isAccountActive && 'is-active')}
        >
          <User size={19} aria-hidden="true" />
          <span>{tr(locale, 'Hesab', 'Account', 'Аккаунт')}</span>
        </Link>
      ) : (
        <div className="sf-mobile-nav__item" aria-hidden="true" />
      )}
    </nav>
  );
}
