import { Heart, Star } from 'lucide-react';
import type { Product } from '@/types/catalog';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  wished: boolean;
  onToggleWish: () => void;
  onAddToCart: () => void;
  layout: 'grid' | 'list';
}

export function ProductCard({ product, wished, onToggleWish, onAddToCart, layout }: ProductCardProps) {
  const discount = product.compareAtPrice ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  const lowStock = product.stock > 0 && product.stock <= 4;
  return (
    <article className={cn('sf-card', layout === 'list' && 'sf-card--list')}>
      <div className="sf-card__media">
        <ProductVisual visual={product.visual} imageUrl={product.imageUrl} alt={product.title} />
        <div className="sf-card__flags">
          {product.isNew && <span className="sf-flag">Yeni</span>}
          {discount > 0 && <span className="sf-flag sf-flag--sale">−{discount}%</span>}
        </div>
        <button
          type="button"
          className={cn('sf-wish', wished && 'is-active')}
          aria-pressed={wished}
          aria-label={wished ? `${product.title} seçilmişlərdən çıxar` : `${product.title} seçilmişlərə əlavə et`}
          onClick={onToggleWish}
        >
          <Heart aria-hidden />
        </button>
      </div>

      <div className="sf-card__body">
        <h3 className="sf-card__title">{product.title}</h3>
        <ul className="sf-chips" aria-label="Əsas xüsusiyyətlər">
          {product.chips.map((chip) => <li key={chip} className="sf-chip">{chip}</li>)}
        </ul>
        <div className="sf-card__meta">
          <p className="sf-price tabular">
            <span className="sf-price__now">{formatPrice(product.price)}</span>
            {product.compareAtPrice && <s className="sf-price__was">{formatPrice(product.compareAtPrice)}</s>}
          </p>
          <p className="sf-rating" aria-label={`Reytinq ${product.rating}, ${product.reviewCount} rəy`}>
            <Star aria-hidden />
            <span className="tabular">{product.rating.toFixed(1)}</span>
            <span className="sf-rating__count tabular">({product.reviewCount})</span>
          </p>
        </div>
        {lowStock && <p className="sf-stock">Son {product.stock} ədəd qalıb</p>}
        <button type="button" className="sf-btn sf-btn--primary sf-btn--block sf-card__cta" onClick={onAddToCart}>
          Səbətə əlavə et
        </button>
      </div>
    </article>
  );
}
