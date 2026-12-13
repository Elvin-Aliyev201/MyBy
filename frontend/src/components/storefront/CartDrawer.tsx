import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { ordersApi } from '@/api/ordersApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import { useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, formatCurrency } from '@/lib/format';

interface CartDrawerProps {
  slug: string;
  storeName?: string;
}

export function CartDrawer({ slug, storeName }: CartDrawerProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { isOpen, closeDrawer } = useCartUiStore();

  const cartQuery = useQuery({
    queryKey: ['cart', slug],
    queryFn: () => ordersApi.getCart(slug),
    enabled: Boolean(slug),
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

  const isMutating = updateMutation.isPending || removeMutation.isPending;

  if (!isOpen) return null;

  const cart = cartQuery.data;
  const items = cart?.items ?? [];
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const currency = cart?.currency ?? items[0]?.currency ?? 'AZN';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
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
          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-16">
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
                {storeName ? `${storeName} — ` : ''}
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
                        aria-label="Decrease quantity"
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
                        aria-label="Increase quantity"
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
                        aria-label="Remove item"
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

        <div
          className="p-6 border-t flex flex-col gap-3"
          style={{
            borderColor: 'var(--sf-border, var(--border))',
            background: 'color-mix(in srgb, var(--sf-surface-muted, var(--surface-2)) 68%, transparent)',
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
      </aside>
    </div>
  );
}
