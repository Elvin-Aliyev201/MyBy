import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, X } from 'lucide-react';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useTranslation } from '@/i18n/useTranslation';
import { formatCurrency, resolveMediaUrl } from '@/lib/format';

interface WishlistDrawerProps {
  slug: string;
  onAddToCart?: (productId: string) => void;
}

export function WishlistDrawer({ slug, onAddToCart }: WishlistDrawerProps) {
  const { locale, t } = useTranslation();
  const isAz = locale === 'az';
  const isDrawerOpen = useWishlistStore((s) => s.isDrawerOpen);
  const closeDrawer = useWishlistStore((s) => s.closeDrawer);
  const bySlug = useWishlistStore((s) => s.bySlug);
  const removeItem = useWishlistStore((s) => s.removeItem);
  const clearStore = useWishlistStore((s) => s.clearStore);

  if (!isDrawerOpen) return null;

  const items = bySlug[slug] ?? [];

  const copy = {
    title: isAz ? 'Seçilmişlər' : 'Wishlist',
    emptyTitle: isAz ? 'Seçilmişlər siyahısı boşdur' : 'Your wishlist is empty',
    emptyDesc: isAz
      ? 'Bəyəndiyiniz məhsulları ürək işarəsi ilə bura əlavə edə bilərsiniz.'
      : 'Save products you love using the heart icon for quick access later.',
    addToCart: isAz ? 'Səbətə əlavə et' : 'Add to cart',
    remove: isAz ? 'Sil' : 'Remove',
    clearAll: isAz ? 'Hamısını təmizlə' : 'Clear all',
    itemSingular: isAz ? 'məhsul' : 'item',
    itemPlural: isAz ? 'məhsul' : 'items',
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-primary/30 backdrop-blur-sm transition-opacity"
        onClick={closeDrawer}
      />

      <aside className="relative z-10 w-full max-w-md glass-drawer border-l border-outline flex flex-col justify-between h-full">
        <div className="p-6 border-b border-outline flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="font-headline text-[18px] font-semibold text-on-surface">
              {copy.title}
            </h2>
            <span className="font-mono text-[11px] px-2.5 py-0.5 bg-surface-container border border-outline rounded-full tabular-nums">
              {items.length} {items.length === 1 ? copy.itemSingular : copy.itemPlural}
            </span>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={t.common.close}
            className="w-8 h-8 rounded border border-outline bg-surface flex items-center justify-center hover:bg-surface-container transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-16">
              <Heart className="w-8 h-8 text-on-surface-variant" />
              <p className="font-title text-[15px] font-semibold text-on-surface">
                {copy.emptyTitle}
              </p>
              <p className="font-body text-[13px] text-on-surface-variant max-w-xs">
                {copy.emptyDesc}
              </p>
            </div>
          ) : (
            items.map((item) => {
              const imageSrc = resolveMediaUrl(item.imageUrl);
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 pb-4 border-b border-outline last:border-b-0"
                >
                  <Link
                    to={`/s/${slug}/p/${item.slug}`}
                    onClick={closeDrawer}
                    className="w-16 h-16 rounded-lg overflow-hidden border border-outline bg-surface-container-low shrink-0 flex items-center justify-center"
                  >
                    {imageSrc ? (
                      <img
                        src={imageSrc}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <Heart className="w-5 h-5 text-on-surface-variant" />
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <Link
                      to={`/s/${slug}/p/${item.slug}`}
                      onClick={closeDrawer}
                      className="font-label text-[13px] font-medium text-on-surface hover:underline truncate"
                    >
                      {item.title}
                    </Link>

                    <span className="font-mono text-[13px] font-semibold text-on-surface tabular-nums">
                      {formatCurrency(item.price, item.currency)}
                    </span>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      {onAddToCart ? (
                        <button
                          type="button"
                          onClick={() => onAddToCart(item.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-[12px] font-medium hover:opacity-90 transition-opacity"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          {copy.addToCart}
                        </button>
                      ) : (
                        <span />
                      )}

                      <button
                        type="button"
                        onClick={() => removeItem(slug, item.id)}
                        aria-label={copy.remove}
                        className="text-on-surface-variant hover:text-status-error p-1.5 rounded hover:bg-surface-container transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 ? (
          <div className="p-6 border-t border-outline bg-surface flex items-center justify-between gap-3">
            <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
              {items.length} {items.length === 1 ? copy.itemSingular : copy.itemPlural}
            </span>
            <button
              type="button"
              onClick={() => clearStore(slug)}
              className="px-3 py-1.5 rounded border border-outline bg-surface-container-low font-label text-[12px] text-on-surface-variant hover:text-status-error hover:border-status-error/40 transition-colors"
            >
              {copy.clearAll}
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
