import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package, ShoppingBag, X } from 'lucide-react';
import { formatCurrency, resolveMediaUrl } from '@/lib/format';
import { recordRecentlyViewed } from '@/lib/recentlyViewed';
import { tr, useTranslation } from '@/i18n/useTranslation';
import type { DynamicTranslateFn } from '@/hooks/useDynamicTranslations';
import type { DiscoveryProductResponse, ThemeProductCardConfig } from '@/types/api';

interface ProductQuickViewModalProps {
  slug: string;
  product: DiscoveryProductResponse | null;
  productCardCfg?: ThemeProductCardConfig | null;
  cartEnabled: boolean;
  onClose: () => void;
  onAddToCart: (productId: string) => void;
  trDyn: DynamicTranslateFn;
}

export function ProductQuickViewModal({
  slug,
  product,
  productCardCfg,
  cartEnabled,
  onClose,
  onAddToCart,
  trDyn,
}: ProductQuickViewModalProps) {
  const { locale, t } = useTranslation();

  useEffect(() => {
    if (!product) return;
    recordRecentlyViewed(slug, {
      id: product.id,
      slug: product.slug,
      title: product.title,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      currency: product.currency,
      imageUrl: product.imageUrls[0] ?? null,
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, slug, onClose]);

  if (!product) return null;

  const title = trDyn(product.title);
  const thumb = product.imageUrls[0] ? resolveMediaUrl(product.imageUrls[0]) : null;
  const hasDiscount = Boolean(
    product.compareAtPrice && product.compareAtPrice > product.price,
  );
  const showInstallment = Boolean(productCardCfg?.showInstallmentBadge);
  const months = productCardCfg?.installmentMonths ?? 12;
  const monthly = months > 0 ? product.price / months : 0;

  return (
    <div
      className="sf-qv-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div className="sf-qv-dialog" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="sf-qv-close"
          onClick={onClose}
          aria-label={tr(locale, 'Bağla', 'Close', 'Закрыть')}
        >
          <X size={16} aria-hidden="true" />
        </button>

        <div className="sf-qv-media">
          {thumb ? (
            <img src={thumb} alt={title} />
          ) : (
            <Package size={48} aria-hidden="true" style={{ opacity: 0.4 }} />
          )}
        </div>

        <div className="sf-qv-body">
          <h2 style={{ fontSize: '20px', fontWeight: 700, lineHeight: 1.25, paddingRight: '28px' }}>
            {title}
          </h2>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
            <span className="sf-price__now tabular" style={{ fontSize: '22px' }}>
              {formatCurrency(product.price, product.currency)}
            </span>
            {hasDiscount && product.compareAtPrice ? (
              <s className="sf-price__was tabular">
                {formatCurrency(product.compareAtPrice, product.currency)}
              </s>
            ) : null}
          </div>

          {showInstallment && months >= 2 ? (
            <div className="sf-card__installment">
              {tr(
                locale,
                `0% · ${months} ay · ${formatCurrency(monthly, product.currency)}/ay`,
                `0% · ${months} mo · ${formatCurrency(monthly, product.currency)}/mo`,
                `0% · ${months} мес · ${formatCurrency(monthly, product.currency)}/мес`,
              )}
            </div>
          ) : null}

          {product.description ? (
            <p style={{ fontSize: '13px', color: 'var(--sf-text-muted)', lineHeight: 1.55 }}>
              {trDyn(product.description)}
            </p>
          ) : null}

          {product.attributes.length > 0 ? (
            <ul className="sf-chips" aria-label={t.storefront.specifications}>
              {product.attributes.slice(0, 4).map((a) => {
                const rawVal =
                  a.valueText ??
                  (a.valueNumber !== null ? `${a.valueNumber}${a.unit ? ` ${a.unit}` : ''}` : null) ??
                  (a.valueBoolean !== null ? (a.valueBoolean ? '✓' : '—') : null) ??
                  (a.valueArray?.length ? a.valueArray.join(', ') : '');
                return (
                  <li key={a.attributeDefinitionId} className="sf-chip">
                    {trDyn(a.displayName)}: {rawVal}
                  </li>
                );
              })}
            </ul>
          ) : null}

          <div style={{ fontSize: '12px', fontWeight: 600, color: product.stockQuantity > 0 ? 'var(--sf-text-muted)' : 'var(--danger, #dc2626)' }}>
            {product.stockQuantity > 0
              ? tr(locale, `Stokda: ${product.stockQuantity} ədəd`, `In stock: ${product.stockQuantity}`, `В наличии: ${product.stockQuantity}`)
              : tr(locale, 'Stokda yoxdur', 'Out of stock', 'Нет в наличии')}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '8px' }}>
            {cartEnabled ? (
              <button
                type="button"
                className="sf-btn sf-btn--primary"
                disabled={product.stockQuantity <= 0}
                onClick={() => {
                  onAddToCart(product.id);
                  onClose();
                }}
              >
                <ShoppingBag size={16} aria-hidden="true" />
                <span>{t.storefront.addToCart}</span>
              </button>
            ) : null}
            <Link
              to={`/s/${slug}/p/${product.slug}`}
              className="sf-btn sf-btn--outline"
              onClick={onClose}
            >
              <span>{tr(locale, 'Məhsula keç', 'View details', 'Подробнее')}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
