import { Heart, LayoutList, Search, ShoppingCart, User } from 'lucide-react';
import type { Category } from '@/types/catalog';
import { cn } from '@/lib/cn';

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
  return (
    <header className="sf-header">
      <div className="sf-header__bar">
        <a href="#sf-top" className="sf-brand" onClick={(e) => { e.preventDefault(); onCategoryChange(null); }}>
          <StoreMark name={storeName} />
          <span className="sf-brand__name">{storeName}</span>
        </a>

        <button type="button" className="sf-catalog-btn" onClick={() => onCategoryChange(null)}>
          <LayoutList aria-hidden />
          <span>Kataloq</span>
        </button>

        <form role="search" className="sf-search" onSubmit={(e) => e.preventDefault()}>
          <Search aria-hidden />
          <input
            type="search"
            aria-label="Mağazada axtar"
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </form>

        <div className="sf-header__actions">
          <span className="sf-lang" aria-label="Dil">
            <strong>AZ</strong>
            <span>EN</span>
          </span>
          <button type="button" className="sf-icon-action" aria-label={`Seçilmişlər, ${wishlistCount} məhsul`}>
            <Heart aria-hidden />
            {wishlistCount > 0 && <span className="sf-count tabular">{wishlistCount}</span>}
          </button>
          <button type="button" className="sf-account">
            <User aria-hidden />
            <span>Hesabım</span>
          </button>
          <button type="button" className="sf-btn sf-btn--primary sf-cart-btn" onClick={onCartClick} aria-label={`Səbət, ${cartCount} məhsul`}>
            <ShoppingCart aria-hidden />
            <span className="sf-cart-btn__label">Səbət</span>
            <span className="sf-cart-btn__count tabular">{cartCount}</span>
          </button>
        </div>
      </div>

      <nav className="sf-cats" aria-label="Kateqoriyalar">
        <button type="button" className={cn('sf-cats__item', activeCategory === null && 'is-active')} aria-current={activeCategory === null ? 'true' : undefined} onClick={() => onCategoryChange(null)}>
          Hamısı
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
