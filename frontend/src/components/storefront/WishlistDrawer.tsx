import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, X } from 'lucide-react';
import { useWishlistStore } from '@/stores/wishlistStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { formatCurrency, resolveMediaUrl } from '@/lib/format';

interface WishlistDrawerProps {
  slug: string;
  onAddToCart?: (productId: string) => void;
}

export function WishlistDrawer({ slug, onAddToCart }: WishlistDrawerProps) {
  const { locale, t } = useTranslation();
  const isDrawerOpen = useWishlistStore((s) => s.isDrawerOpen);
  const closeDrawer = useWishlistStore((s) => s.closeDrawer);
  const bySlug = useWishlistStore((s) => s.bySlug);
  const removeItem = useWishlistStore((s) => s.removeItem);
  const clearStore = useWishlistStore((s) => s.clearStore);

  useEffect(() => {
    if (!isDrawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const items = bySlug[slug] ?? [];

  const copy = {
    title: tr(locale, 'Seçilmişlər', 'Wishlist', 'Избранное'),
    emptyTitle: tr(
      locale,
      'Seçilmişlər siyahısı boşdur',
      'Your wishlist is empty',
      'Список избранного пуст',
    ),
    emptyDesc: tr(
      locale,
      'Bəyəndiyiniz məhsulları ürək işarəsi ilə bura əlavə edə bilərsiniz.',
      'Save products you love using the heart icon for quick access later.',
      'Сохраняйте понравившиеся товары с помощью значка сердца для быстрого доступа.',
    ),
    addToCart: tr(locale, 'Səbətə əlavə et', 'Add to cart', 'В корзину'),
    remove: tr(locale, 'Sil', 'Remove', 'Удалить'),
    clearAll: tr(locale, 'Hamısını təmizlə', 'Clear all', 'Очистить всё'),
    itemSingular: tr(locale, 'məhsul', 'item', 'товар'),
    itemPlural: tr(locale, 'məhsul', 'items', 'товаров'),
  };

  return (
    <div className="fixed inset-0 z-[110] flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={closeDrawer}
      />

      <aside
        className="glass glass--strong relative z-10 w-full max-w-md border-l flex flex-col justify-between h-full"
        data-glass-pointer
        style={{
          background: 'color-mix(in srgb, var(--sf-surface, var(--surface)) 86%, transparent)',
          borderColor: 'var(--sf-border, var(--border))',
          color: 'var(--sf-text, var(--text))',
          fontFamily: 'var(--sf-font-body, var(--font-ui))',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        <div
          className="p-6 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--sf-border, var(--border))' }}
        >
          <div className="flex items-center gap-2.5">
            <h2
              className="text-[18px] font-semibold"
              style={{
                fontFamily: 'var(--sf-font-heading, var(--font-ui))',
                color: 'var(--sf-text, var(--text))',
              }}
            >
              {copy.title}
            </h2>
            <span
              className="sf-chip font-mono text-[11px] tabular-nums"
              style={{
                borderColor: 'var(--sf-border, var(--border))',
                color: 'var(--sf-text-muted, var(--text-2))',
              }}
            >
              {items.length} {items.length === 1 ? copy.itemSingular : copy.itemPlural}
            </span>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={t.common.close}
            className="sf-btn sf-btn--outline w-9 h-9 p-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-16">
              <Heart
                className="w-8 h-8"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              />
              <p
                className="text-[15px] font-semibold"
                style={{ color: 'var(--sf-text, var(--text))' }}
              >
                {copy.emptyTitle}
              </p>
              <p
                className="text-[13px] max-w-xs"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              >
                {copy.emptyDesc}
              </p>
            </div>
          ) : (
            items.map((item) => {
              const imageSrc = resolveMediaUrl(item.imageUrl);
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 pb-4 border-b last:border-b-0"
                  style={{ borderColor: 'var(--sf-border, var(--border))' }}
                >
                  <Link
                    to={`/s/${slug}/p/${item.slug}`}
                    onClick={closeDrawer}
                    className="w-16 h-16 overflow-hidden border shrink-0 flex items-center justify-center"
                    style={{
                      borderRadius: 'var(--sf-radius-media, var(--r-small))',
                      borderColor: 'var(--sf-border, var(--border))',
                      background: 'var(--sf-surface-muted, var(--surface-2))',
                    }}
                  >
                    {imageSrc ? (
                      <img
                        src={imageSrc}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <Heart
                        className="w-5 h-5"
                        style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                      />
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <Link
                      to={`/s/${slug}/p/${item.slug}`}
                      onClick={closeDrawer}
                      className="text-[13px] font-semibold hover:underline truncate"
                      style={{ color: 'var(--sf-text, var(--text))' }}
                    >
                      {item.title}
                    </Link>

                    <span
                      className="font-mono text-[13px] font-semibold tabular-nums"
                      style={{ color: 'var(--sf-text, var(--text))' }}
                    >
                      {formatCurrency(item.price, item.currency)}
                    </span>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      {onAddToCart ? (
                        <button
                          type="button"
                          onClick={() => onAddToCart(item.id)}
                          className="sf-btn sf-btn--primary h-8 px-3 text-[12px]"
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
                        className="sf-btn sf-btn--outline h-8 w-8 p-0"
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
          <div
            className="p-6 border-t flex items-center justify-between gap-3"
            style={{
              borderColor: 'var(--sf-border, var(--border))',
              background: 'color-mix(in srgb, var(--sf-surface-muted, var(--surface-2)) 68%, transparent)',
            }}
          >
            <span
              className="font-mono text-[12px] tabular-nums"
              style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
            >
              {items.length} {items.length === 1 ? copy.itemSingular : copy.itemPlural}
            </span>
            <button
              type="button"
              onClick={() => clearStore(slug)}
              className="sf-btn sf-btn--outline h-8 px-3 text-[12px]"
            >
              {copy.clearAll}
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
