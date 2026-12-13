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

      <aside className="relative z-10 w-full max-w-md glass-drawer border-l border-outline flex flex-col justify-between h-full">
        <div className="p-6 border-b border-outline flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="font-headline text-[18px] font-semibold text-on-surface">
              {t.cart.title}
            </h2>
            <span className="font-mono text-[11px] px-2.5 py-0.5 bg-surface-container border border-outline rounded-full tabular-nums">
              {totalCount} {totalCount === 1 ? t.cart.itemSingular : t.cart.itemPlural}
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
              <ShoppingBag className="w-8 h-8 text-on-surface-variant" />
              <p className="font-title text-[15px] font-semibold text-on-surface">
                {t.cart.emptyTitle}
              </p>
              <p className="font-body text-[13px] text-on-surface-variant max-w-xs">
                {storeName ? `${storeName} — ` : ''}
                {t.cart.emptyDrawerDesc}
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 pb-4 border-b border-outline last:border-b-0"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-label text-[13px] font-medium text-on-surface truncate">
                    {item.productTitleSnapshot}
                  </p>
                  {item.variantNameSnapshot ? (
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[10px] text-on-surface-variant">
                      {item.variantNameSnapshot}
                    </span>
                  ) : null}
                  <p className="font-mono text-[11px] text-on-surface-variant mt-0.5">
                    {item.skuSnapshot}
                  </p>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-outline rounded bg-surface">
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
                        className="w-7 h-7 flex items-center justify-center hover:bg-surface-container disabled:opacity-40"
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
                        className="w-7 h-7 flex items-center justify-center hover:bg-surface-container disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[13px] text-on-surface tabular-nums">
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
                        className="text-on-surface-variant hover:text-status-error p-1 disabled:opacity-40"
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

        <div className="p-6 border-t border-outline bg-surface flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-body text-[13px] text-on-surface-variant">
              {t.cart.subtotal}
            </span>
            <span className="font-mono text-[13px] text-on-surface tabular-nums">
              {formatCurrency(cart?.totalAmount ?? 0, currency)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-outline">
            <span className="font-title text-[15px] font-semibold text-on-surface">
              {t.cart.total}
            </span>
            <span className="font-mono text-[18px] font-semibold text-on-surface tabular-nums">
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
            className="sf-btn-primary w-full py-3 px-4 font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            {t.cart.proceedToCheckout}
          </button>
          <Link
            to={`/s/${slug}/cart`}
            onClick={closeDrawer}
            className="text-center font-label text-[12px] text-on-surface-variant hover:text-on-surface"
          >
            {t.cart.openFullCart}
          </Link>
        </div>
      </aside>
    </div>
  );
}
