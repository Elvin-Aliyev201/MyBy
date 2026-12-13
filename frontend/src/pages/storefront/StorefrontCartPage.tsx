import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ordersApi } from '@/api/ordersApi';
import { storefrontApi } from '@/api/storefrontApi';
import { useStorefrontTheme } from '@/hooks/useStorefrontTheme';
import { useTranslation } from '@/i18n/useTranslation';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { EmptyState } from '@/components/ui/Primitives';
import { extractProblemMessage, formatCurrency } from '@/lib/format';

export function StorefrontCartPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();

  const configQuery = useQuery({
    queryKey: ['storefront', 'config', slug],
    queryFn: () => storefrontApi.getConfig(slug!),
    enabled: Boolean(slug),
    retry: false,
  });
  const cartEnabled = Boolean(configQuery.data?.config.modules?.cart);

  const cartQuery = useQuery({
    queryKey: ['cart', slug],
    queryFn: () => ordersApi.getCart(slug!),
    enabled: Boolean(slug && cartEnabled),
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
    }) => ordersApi.updateCartItem(slug!, productId, quantity, variantId),
    onSuccess: (updated) => queryClient.setQueryData(['cart', slug], updated),
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const removeMutation = useMutation({
    mutationFn: ({
      productId,
      variantId,
    }: {
      productId: string;
      variantId?: string | null;
    }) => ordersApi.removeCartItem(slug!, productId, variantId),
    onSuccess: (updated) => queryClient.setQueryData(['cart', slug], updated),
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const isMutating = updateMutation.isPending || removeMutation.isPending;

  const cart = cartQuery.data;
  const items = cart?.items ?? [];
  const currency = cart?.currency ?? items[0]?.currency ?? 'AZN';
  const themeEngine = useStorefrontTheme(configQuery.data?.config.theme);

  return (
    <div
      className="min-h-screen flex flex-col text-on-surface"
      style={themeEngine.containerStyle}
      {...themeEngine.dataAttributes}
    >
      <header className="sticky top-0 z-20 glass-bar border-b border-outline px-6 h-16 flex items-center justify-between">
        <Link
          to={`/s/${slug}`}
          className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.cart.continueShopping}</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[12px] text-on-surface-variant uppercase hidden sm:inline">
            {t.cart.sessionLabel}
          </span>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-6 flex flex-col gap-6">
        <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em]">
          {t.cart.pageTitle}
        </h1>

        {configQuery.isLoading || (cartEnabled && cartQuery.isLoading) ? (
          <div className="h-64 glass-surface border border-outline rounded-xl animate-pulse" />
        ) : configQuery.data && !cartEnabled ? (
          <EmptyState
            icon={<ShoppingBag className="w-5 h-5" />}
            title={locale === 'en' ? 'Cart Disabled' : 'Səbət Modulu Söndürülüb'}
            description={
              locale === 'en'
                ? 'This storefront currently has the shopping cart module turned off.'
                : 'Bu mağaza hazırda səbət modulunu söndürüb.'
            }
            action={
              <Link
                to={`/s/${slug}`}
                className="sf-btn-primary px-4 py-2 font-label text-[13px] font-medium"
              >
                {t.cart.browseStorefront}
              </Link>
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="w-5 h-5" />}
            title={t.cart.emptyTitle}
            description={t.cart.emptyPageDesc}
            action={
              <Link
                to={`/s/${slug}`}
                className="sf-btn-primary px-4 py-2 font-label text-[13px] font-medium"
              >
                {t.cart.browseStorefront}
              </Link>
            }
          />
        ) : (
          <div className="glass-surface border border-outline rounded-xl p-6 flex flex-col gap-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline last:border-b-0"
              >
                <div>
                  <p className="font-label text-[14px] font-medium text-on-surface">
                    {item.productTitleSnapshot}
                  </p>
                  {item.variantNameSnapshot ? (
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[11px] text-on-surface-variant">
                      {item.variantNameSnapshot}
                    </span>
                  ) : null}
                  <p className="font-mono text-[12px] text-on-surface-variant mt-0.5">
                    {item.skuSnapshot} · {formatCurrency(item.unitPriceSnapshot, item.currency)}
                  </p>
                </div>

                <div className="flex items-center gap-4">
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
                      className="w-8 h-8 flex items-center justify-center hover:bg-surface-container disabled:opacity-40"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center font-mono text-[13px] tabular-nums">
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
                      className="w-8 h-8 flex items-center justify-center hover:bg-surface-container disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="font-mono text-[14px] font-medium tabular-nums min-w-24 text-right">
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
                    className="p-1.5 text-on-surface-variant hover:text-status-error disabled:opacity-40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-outline">
              <div>
                <span className="font-body text-[13px] text-on-surface-variant block">
                  {t.cart.totalAmount}
                </span>
                <span className="font-mono text-[20px] font-semibold tabular-nums">
                  {formatCurrency(cart?.totalAmount ?? 0, currency)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/s/${slug}/checkout`)}
                className="sf-btn-primary px-6 py-3 font-label text-[13px] font-medium hover:opacity-90"
              >
                {t.cart.proceedToCheckout}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
