import { Heart, Star } from 'lucide-react';
import type { Product } from '@/types/catalog';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  wished: boolean;
  onToggleWish: () => void;
  onAddToCart: () => void;
  layout: 'grid' | 'list';
}

export function ProductCard({ product, wished, onToggleWish, onAddToCart, layout }: ProductCardProps) {
  const { locale } = useTranslation();
  const discount = product.compareAtPrice ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  const lowStock = product.stock > 0 && product.stock <= 4;
  return (
    <article className={cn('sf-card', layout === 'list' && 'sf-card--list')}>
      <div className="sf-card__media">
        <ProductVisual visual={product.visual} imageUrl={product.imageUrl} alt={product.title} />
        <div className="sf-card__flags">
          {product.isNew && <span className="sf-flag">{tr(locale, 'Yeni', 'New', 'Новинка')}</span>}
          {discount > 0 && <span className="sf-flag sf-flag--sale">−{discount}%</span>}
        </div>
        <button
          type="button"
          className={cn('sf-wish', wished && 'is-active')}
          aria-pressed={wished}
          aria-label={
            wished
              ? tr(
                  locale,
                  `${product.title} seçilmişlərdən çıxar`,
                  `Remove ${product.title} from wishlist`,
                  `Удалить ${product.title} из избранного`,
                )
              : tr(
                  locale,
                  `${product.title} seçilmişlərə əlavə et`,
                  `Add ${product.title} to wishlist`,
                  `Добавить ${product.title} в избранное`,
                )
          }
          onClick={onToggleWish}
        >
          <Heart aria-hidden />
        </button>
      </div>

      <div className="sf-card__body">
        <h3 className="sf-card__title">{product.title}</h3>
        <ul className="sf-chips" aria-label={tr(locale, 'Əsas xüsusiyyətlər', 'Key specifications', 'Основные характеристики')}>
          {product.chips.map((chip) => <li key={chip} className="sf-chip">{chip}</li>)}
        </ul>
        <div className="sf-card__meta">
          <p className="sf-price tabular">
            <span className="sf-price__now">{formatPrice(product.price)}</span>
            {product.compareAtPrice && <s className="sf-price__was">{formatPrice(product.compareAtPrice)}</s>}
          </p>
          <p
            className="sf-rating"
            aria-label={tr(
              locale,
              `Reytinq ${product.rating}, ${product.reviewCount} rəy`,
              `Rating ${product.rating}, ${product.reviewCount} reviews`,
              `Рейтинг ${product.rating}, ${product.reviewCount} отзывов`,
            )}
          >
            <Star aria-hidden />
            <span className="tabular">{product.rating.toFixed(1)}</span>
            <span className="sf-rating__count tabular">({product.reviewCount})</span>
          </p>
        </div>
        {lowStock && (
          <p className="sf-stock">
            {tr(
              locale,
              `Son ${product.stock} ədəd qalıb`,
              `Only ${product.stock} left`,
              `Осталось всего ${product.stock} шт.`,
            )}
          </p>
        )}
        <button type="button" className="sf-btn sf-btn--primary sf-btn--block sf-card__cta" onClick={onAddToCart}>
          {tr(locale, 'Səbətə əlavə et', 'Add to cart', 'В корзину')}
        </button>
      </div>
    </article>
  );
}
