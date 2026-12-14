import { Heart, LayoutList, Search, ShoppingCart, User } from 'lucide-react';
import type { Category } from '@/types/catalog';
import { cn } from '@/lib/cn';
import { tr, useTranslation } from '@/i18n/useTranslation';

interface StorefrontHeaderProps {
  storeName: string;
  searchPlaceholder: string;
  query: string;
  onQueryChange: (value: string) => void;
  cartCount: number;
  wishlistCount: number;
  categories: Category[];
  activeCategory: string | null;
  onCategoryChange: (slug: string | null) => void;
  onCartClick: () => void;
}

function StoreMark({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || 'M';
  return <span className="sf-mark" aria-hidden>{initial}</span>;
}

export function StorefrontHeader({
  storeName,
  searchPlaceholder,
  query,
  onQueryChange,
  cartCount,
  wishlistCount,
  categories,
  activeCategory,
  onCategoryChange,
  onCartClick,
}: StorefrontHeaderProps) {
  const { locale } = useTranslation();
  return (
    <header className="sf-header">
      <div className="sf-header__bar">
        <a href="#sf-top" className="sf-brand" onClick={(e) => { e.preventDefault(); onCategoryChange(null); }}>
          <StoreMark name={storeName} />
          <span className="sf-brand__name">{storeName}</span>
        </a>

        <button type="button" className="sf-catalog-btn" onClick={() => onCategoryChange(null)}>
          <LayoutList aria-hidden />
          <span>{tr(locale, 'Kataloq', 'Catalog', 'Каталог')}</span>
        </button>

        <form role="search" className="sf-search" onSubmit={(e) => e.preventDefault()}>
          <Search aria-hidden />
          <input
            type="search"
            aria-label={tr(locale, 'Mağazada axtar', 'Search store', 'Поиск по магазину')}
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </form>

        <div className="sf-header__actions">
          <span className="sf-lang" aria-label={tr(locale, 'Dil', 'Language', 'Язык')}>
            <strong>AZ</strong>
            <span>EN</span>
          </span>
          <button
            type="button"
            className="sf-icon-action"
            aria-label={tr(
              locale,
              `Seçilmişlər, ${wishlistCount} məhsul`,
              `Wishlist, ${wishlistCount} items`,
              `Избранное, ${wishlistCount} товаров`,
            )}
          >
            <Heart aria-hidden />
            {wishlistCount > 0 && <span className="sf-count tabular">{wishlistCount}</span>}
          </button>
          <button type="button" className="sf-account">
            <User aria-hidden />
            <span>{tr(locale, 'Hesabım', 'Account', 'Кабинет')}</span>
          </button>
          <button
            type="button"
            className="sf-btn sf-btn--primary sf-cart-btn"
            onClick={onCartClick}
            aria-label={tr(
              locale,
              `Səbət, ${cartCount} məhsul`,
              `Cart, ${cartCount} items`,
              `Корзина, ${cartCount} товаров`,
            )}
          >
            <ShoppingCart aria-hidden />
            <span className="sf-cart-btn__label">{tr(locale, 'Səbət', 'Cart', 'Корзина')}</span>
            <span className="sf-cart-btn__count tabular">{cartCount}</span>
          </button>
        </div>
      </div>

      <nav className="sf-cats" aria-label={tr(locale, 'Kateqoriyalar', 'Categories', 'Категории')}>
        <button type="button" className={cn('sf-cats__item', activeCategory === null && 'is-active')} aria-current={activeCategory === null ? 'true' : undefined} onClick={() => onCategoryChange(null)}>
          {tr(locale, 'Hamısı', 'All', 'Все')}
        </button>
        {categories.map((category) => (
          <button
            key={category.slug}
            type="button"
            className={cn('sf-cats__item', activeCategory === category.slug && 'is-active')}
            aria-current={activeCategory === category.slug ? 'true' : undefined}
            onClick={() => onCategoryChange(category.slug)}
          >
            {category.name}
          </button>
        ))}
      </nav>
    </header>
  );
}
