import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Package, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { ordersApi } from '@/api/ordersApi';
import { storefrontApi } from '@/api/storefrontApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { resolveSemanticLayout } from '@/lib/semanticLayout';
import { storefrontProductPath } from '@/lib/routes';
import { extractProblemMessage, formatCurrency, resolveMediaUrl } from '@/lib/format';
import type { SemanticBlockConfig } from '@/types/api';

interface CartDrawerProps {
  slug: string;
  storeName?: string;
}

function isBlockVisible(block: SemanticBlockConfig): boolean {
  return Boolean(block.enabled && (block.visibleDesktop || block.visibleMobile));
}

function blockVisibilityClass(block: SemanticBlockConfig): string {
  return [
    !block.visibleDesktop ? 'sf-hide-desktop' : '',
    !block.visibleMobile ? 'sf-hide-mobile' : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function CartDrawer({ slug, storeName }: CartDrawerProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { isOpen, closeDrawer } = useCartUiStore();

  const configQuery = useQuery({
    queryKey: ['storefront', 'config', slug],
    queryFn: () => storefrontApi.getConfig(slug),
    enabled: Boolean(slug && isOpen),
    staleTime: 60_000,
    retry: false,
  });

  const cartQuery = useQuery({
    queryKey: ['cart', slug],
    queryFn: () => ordersApi.getCart(slug),
    enabled: Boolean(slug),
  });

  const effectiveStoreName = configQuery.data?.storeName ?? storeName;
  const semantic = useMemo(
    () => resolveSemanticLayout(configQuery.data?.config, effectiveStoreName),
    [configQuery.data?.config, effectiveStoreName],
  );

  const cartDrawerBlocks = semantic.aside.cartDrawerBlocks;
  const upsellBlockEnabled = Boolean(
    configQuery.data?.config.modules.products !== false &&
      cartDrawerBlocks.some(
        (b) => b.type === 'cart_upsell_strip' && isBlockVisible(b),
      ),
  );

  const upsellQuery = useQuery({
    queryKey: ['storefront', 'cart-upsell', slug],
    queryFn: () => storefrontApi.searchDiscovery(slug, { page: 1, pageSize: 4 }),
    enabled: Boolean(slug && isOpen && upsellBlockEnabled),
    retry: false,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      productId,
      quantity,
      variantId,
    }: {
      productId: string;
      quantity: number;
      variantId?: string | null;
    }) => ordersApi.updateCartItem(slug, productId, quantity, variantId),
    onSuccess: (updated) => {
      queryClient.setQueryData(['cart', slug], updated);
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const removeMutation = useMutation({
    mutationFn: ({
      productId,
      variantId,
    }: {
      productId: string;
      variantId?: string | null;
    }) => ordersApi.removeCartItem(slug, productId, variantId),
    onSuccess: (updated) => {
      queryClient.setQueryData(['cart', slug], updated);
      toast.success(t.cart.removedToast);
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const upsellAddMutation = useMutation({
    mutationFn: (productId: string) =>
      ordersApi.addCartItem(slug, { productId, quantity: 1 }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['cart', slug], updated);
      toast.success(t.storefront.addedToCart);
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const isMutating =
    updateMutation.isPending ||
    removeMutation.isPending ||
    upsellAddMutation.isPending;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeDrawer]);

  if (!isOpen) return null;

  const cart = cartQuery.data;
  const items = cart?.items ?? [];
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const currency = cart?.currency ?? items[0]?.currency ?? 'AZN';

  const cartProductIds = new Set(items.map((item) => item.productId));
  const upsellItems = (upsellQuery.data?.products ?? [])
    .filter((p) => !cartProductIds.has(p.id) && p.stockQuantity > 0)
    .slice(0, 2);

  const lowestShippingFreeOver = (configQuery.data?.config.shippingMethods ?? [])
    .filter(
      (m) => m.enabled && typeof m.freeOverAmount === 'number' && m.freeOverAmount > 0,
    )
    .map((m) => m.freeOverAmount as number)
    .sort((a, b) => a - b)[0];

  const bodyBlocks = cartDrawerBlocks.filter(
    (b) => b.type !== 'cart_summary_footer' && isBlockVisible(b),
  );
  const summaryFooterBlock = cartDrawerBlocks.find(
    (b) => b.type === 'cart_summary_footer',
  );
  const showSummaryFooter = !summaryFooterBlock || isBlockVisible(summaryFooterBlock);

  function renderBodyBlock(block: SemanticBlockConfig) {
    const visClass = blockVisibilityClass(block);

    switch (block.type) {
      case 'cart_free_shipping_bar': {
        const threshold = block.thresholdAmount ?? lowestShippingFreeOver ?? 150;
        const current = cart?.totalAmount ?? 0;
        const remaining = Math.max(0, threshold - current);
        const pct =
          threshold > 0
            ? Math.min(100, Math.round((current / threshold) * 100))
            : 100;

        const statusText =
          remaining <= 0
            ? tr(
                locale,
                'Pulsuz çatdırılma qazandınız!',
                'You have unlocked free shipping!',
                'Вы получили бесплатную доставку!',
              )
            : tr(
                locale,
                `Pulsuz çatdırılma üçün ${formatCurrency(remaining, currency)} qaldı`,
                `${formatCurrency(remaining, currency)} away from free shipping`,
                `До бесплатной доставки осталось ${formatCurrency(remaining, currency)}`,
              );

        return (
          <div
            key={block.id}
            className={`p-3.5 border flex flex-col gap-2 ${visClass}`.trim()}
            style={{
              borderColor: 'var(--sf-border, var(--border))',
              background: 'var(--sf-surface-muted, var(--surface-2))',
              borderRadius: 'var(--sf-radius-control, var(--r-control))',
            }}
          >
            <div className="flex items-center justify-between gap-2 text-[12px] font-medium">
              <span
                className="inline-flex items-center gap-1.5"
                style={{ color: 'var(--sf-text, var(--text))' }}
              >
                <Truck
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: 'var(--sf-primary, var(--blue-600))' }}
                />
                <span>{statusText}</span>
              </span>
              <span
                className="font-mono text-[11px] tabular-nums shrink-0"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              >
                {pct}%
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full overflow-hidden"
              style={{ background: 'var(--sf-border, var(--border))' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pct}%`,
                  background: 'var(--sf-primary, var(--blue-600))',
                }}
              />
            </div>
          </div>
        );
      }

      case 'cart_items_list': {
        return (
          <div key={block.id} className={`flex flex-col gap-4 ${visClass}`.trim()}>
            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-12">
                <ShoppingBag
                  className="w-8 h-8"
                  style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                />
                <p
                  className="text-[15px] font-semibold"
                  style={{ color: 'var(--sf-text, var(--text))' }}
                >
                  {t.cart.emptyTitle}
                </p>
                <p
                  className="text-[13px] max-w-xs"
                  style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                >
                  {effectiveStoreName ? `${effectiveStoreName} — ` : ''}
                  {t.cart.emptyDrawerDesc}
                </p>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 pb-4 border-b last:border-b-0"
                  style={{ borderColor: 'var(--sf-border, var(--border))' }}
                >
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-[13px] font-semibold truncate"
                      style={{ color: 'var(--sf-text, var(--text))' }}
                    >
                      {item.productTitleSnapshot}
                    </p>
                    {item.variantNameSnapshot ? (
                      <span
                        className="sf-chip inline-block mt-1 font-mono text-[10px]"
                        style={{
                          borderColor: 'var(--sf-border, var(--border))',
                          color: 'var(--sf-text-muted, var(--text-2))',
                        }}
                      >
                        {item.variantNameSnapshot}
                      </span>
                    ) : null}
                    <p
                      className="font-mono text-[11px] mt-0.5"
                      style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                    >
                      {item.skuSnapshot}
                    </p>

                    <div className="flex items-center justify-between mt-3">
                      <div
                        className="inline-flex items-center border"
                        style={{
                          borderColor: 'var(--sf-border, var(--border))',
                          background: 'var(--sf-surface, var(--surface))',
                          borderRadius: 'var(--sf-radius-control, var(--r-control))',
                        }}
                      >
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() =>
                            item.quantity <= 1
                              ? removeMutation.mutate({
                                  productId: item.productId,
                                  variantId: item.variantId,
                                })
                              : updateMutation.mutate({
                                  productId: item.productId,
                                  quantity: item.quantity - 1,
                                  variantId: item.variantId,
                                })
                          }
                          className="w-7 h-7 flex items-center justify-center hover:opacity-75 disabled:opacity-40"
                          aria-label={tr(locale, 'Miqdarı azalt', 'Decrease quantity', 'Уменьшить количество')}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center font-mono text-[12px] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() =>
                            updateMutation.mutate({
                              productId: item.productId,
                              quantity: item.quantity + 1,
                              variantId: item.variantId,
                            })
                          }
                          className="w-7 h-7 flex items-center justify-center hover:opacity-75 disabled:opacity-40"
                          aria-label={tr(locale, 'Miqdarı artır', 'Increase quantity', 'Увеличить количество')}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono text-[13px] font-semibold tabular-nums"
                          style={{ color: 'var(--sf-text, var(--text))' }}
                        >
                          {formatCurrency(item.lineTotal, item.currency)}
                        </span>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() =>
                            removeMutation.mutate({
                              productId: item.productId,
                              variantId: item.variantId,
                            })
                          }
                          className="p-1.5 rounded-[var(--sf-radius-control,var(--r-small))] hover:opacity-75 disabled:opacity-40 transition-opacity"
                          style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                          aria-label={tr(locale, 'Məhsulu sil', 'Remove item', 'Удалить товар')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        );
      }

      case 'cart_coupon_hint': {
        const title =
          block.title?.trim() ||
          tr(locale, 'Promo kodunuz var?', 'Have a promo code?', 'Есть промокод?');
        const subtitle =
          block.subtitle?.trim() ||
          tr(
            locale,
            'Sifariş rəsmiləşdirmə mərhələsində endirim kodunu tətbiq edə bilərsiniz.',
            'Apply your discount code during checkout.',
            'Вы сможете применить промокод при оформлении заказа.',
          );

        return (
          <div
            key={block.id}
            className={`p-3 border flex items-start gap-2.5 ${visClass}`.trim()}
            style={{
              background: 'var(--sf-surface-muted, var(--surface-2))',
              borderColor: 'var(--sf-border, var(--border))',
              borderRadius: 'var(--sf-radius-control, var(--r-control))',
            }}
          >
            <Tag
              className="w-4 h-4 mt-0.5 shrink-0"
              style={{ color: 'var(--sf-primary, var(--blue-600))' }}
            />
            <div className="min-w-0">
              <p
                className="text-[12px] font-semibold"
                style={{ color: 'var(--sf-text, var(--text))' }}
              >
                {title}
              </p>
              <p
                className="text-[11px] leading-snug mt-0.5"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              >
                {subtitle}
              </p>
            </div>
          </div>
        );
      }

      case 'cart_upsell_strip': {
        if (!upsellBlockEnabled || upsellItems.length === 0) return null;
        const heading =
          block.title?.trim() ||
          tr(locale, 'Səbətinizə uyğun əlavələr', 'Add to your order', 'Добавьте к заказу');

        return (
          <div
            key={block.id}
            className={`flex flex-col gap-2.5 pt-2 ${visClass}`.trim()}
          >
            <p
              className="text-[12px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
            >
              {heading}
            </p>
            <div className="flex flex-col gap-2">
              {upsellItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2.5 border"
                  style={{
                    borderColor: 'var(--sf-border, var(--border))',
                    background: 'var(--sf-surface, var(--surface))',
                    borderRadius: 'var(--sf-radius-control, var(--r-control))',
                  }}
                >
                  <Link
                    to={storefrontProductPath(slug, item.slug)}
                    onClick={closeDrawer}
                    className="w-11 h-11 shrink-0 flex items-center justify-center overflow-hidden border"
                    style={{
                      borderColor: 'var(--sf-border, var(--border))',
                      background: 'var(--sf-surface-muted, var(--surface-2))',
                      borderRadius: 'var(--sf-radius-control, var(--r-small))',
                    }}
                  >
                    {item.imageUrls[0] ? (
                      <img
                        src={resolveMediaUrl(item.imageUrls[0])}
                        alt={item.title}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Package
                        className="w-4 h-4"
                        style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                      />
                    )}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link
                      to={storefrontProductPath(slug, item.slug)}
                      onClick={closeDrawer}
                      className="text-[12px] font-semibold truncate block hover:underline"
                      style={{ color: 'var(--sf-text, var(--text))' }}
                    >
                      {item.title}
                    </Link>
                    <span
                      className="font-mono text-[12px] tabular-nums"
                      style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                    >
                      {formatCurrency(item.price, item.currency)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isMutating}
                    onClick={() => upsellAddMutation.mutate(item.id)}
                    aria-label={tr(
                      locale,
                      `${item.title} əlavə et`,
                      `Add ${item.title}`,
                      `Добавить ${item.title}`,
                    )}
                    className="sf-btn sf-btn--outline w-8 h-8 p-0 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  }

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
          maxWidth: semantic.aside.cartDrawerWidthPx
            ? `${semantic.aside.cartDrawerWidthPx}px`
            : undefined,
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
              {t.cart.title}
            </h2>
            <span
              className="sf-chip font-mono text-[11px] tabular-nums"
              style={{
                borderColor: 'var(--sf-border, var(--border))',
                color: 'var(--sf-text-muted, var(--text-2))',
              }}
            >
              {totalCount} {totalCount === 1 ? t.cart.itemSingular : t.cart.itemPlural}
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
          {bodyBlocks.map((block) => renderBodyBlock(block))}
        </div>

        {showSummaryFooter ? (
          <div
            className={`p-6 border-t flex flex-col gap-3 ${
              summaryFooterBlock ? blockVisibilityClass(summaryFooterBlock) : ''
            }`.trim()}
            style={{
              borderColor: 'var(--sf-border, var(--border))',
              background:
                'color-mix(in srgb, var(--sf-surface-muted, var(--surface-2)) 68%, transparent)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[13px]"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              >
                {t.cart.subtotal}
              </span>
              <span
                className="font-mono text-[13px] tabular-nums"
                style={{ color: 'var(--sf-text, var(--text))' }}
              >
                {formatCurrency(cart?.totalAmount ?? 0, currency)}
              </span>
            </div>
            <div
              className="flex items-center justify-between pt-2 border-t"
              style={{ borderColor: 'var(--sf-border, var(--border))' }}
            >
              <span
                className="text-[15px] font-semibold"
                style={{ color: 'var(--sf-text, var(--text))' }}
              >
                {t.cart.total}
              </span>
              <span
                className="font-mono text-[18px] font-semibold tabular-nums"
                style={{ color: 'var(--sf-text, var(--text))' }}
              >
                {formatCurrency(cart?.totalAmount ?? 0, currency)}
              </span>
            </div>
            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => {
                closeDrawer();
                navigate(`/s/${slug}/checkout`);
              }}
              className="sf-btn sf-btn--primary sf-btn--block"
            >
              {t.cart.proceedToCheckout}
            </button>
            <Link
              to={`/s/${slug}/cart`}
              onClick={closeDrawer}
              className="text-center text-[12px] font-medium hover:underline"
              style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
            >
              {t.cart.openFullCart}
            </Link>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
