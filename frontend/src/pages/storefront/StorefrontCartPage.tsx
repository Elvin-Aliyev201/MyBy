import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ordersApi } from '@/api/ordersApi';
import { storefrontApi } from '@/api/storefrontApi';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { useStorefrontBranding } from '@/hooks/useStorefrontTheme';
import { StorefrontBrandMark } from '@/components/storefront/StorefrontNavItems';
import { FreeShippingProgressBar } from '@/components/storefront/FreeShippingProgressBar';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  themeConfigToTokens,
  themeDataAttributes,
  themeToCssVars,
} from '@/lib/themeVars';
import { extractProblemMessage, formatCurrency } from '@/lib/format';

export function StorefrontCartPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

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
  const lowestShippingFreeOver = (configQuery.data?.config.shippingMethods ?? [])
    .filter(
      (m) => m.enabled && typeof m.freeOverAmount === 'number' && m.freeOverAmount > 0,
    )
    .map((m) => m.freeOverAmount as number)
    .sort((a, b) => a - b)[0];
  const configuredFreeShippingThreshold =
    configQuery.data?.config.theme?.productCard?.freeShippingThreshold;
  const freeShippingThreshold =
    typeof configuredFreeShippingThreshold === 'number' &&
    configuredFreeShippingThreshold > 0
      ? configuredFreeShippingThreshold
      : lowestShippingFreeOver;
  const sfTokens = themeConfigToTokens(configQuery.data?.config.theme);
  const sfStyle = themeToCssVars(sfTokens);
  const sfAttrs = themeDataAttributes(sfTokens);
  const storeName = configQuery.data?.storeName ?? slug ?? '';

  useStorefrontBranding(
    configQuery.data?.storeName,
    configQuery.data?.faviconUrl,
    configQuery.data?.logoUrl,
  );

  return (
    <div
      className="sf sf--live min-h-screen flex flex-col"
      style={sfStyle}
      {...sfAttrs}
    >
      <header className="sf-header">
        <div className="sf-header__bar">
          <Link to={`/s/${slug}`} className="sf-brand">
            <StorefrontBrandMark name={storeName} logoUrl={configQuery.data?.logoUrl} />
            <span className="sf-brand__name">{storeName}</span>
          </Link>

          <div className="sf-header__actions ml-auto">
            <span className="hidden sm:inline text-[12px] uppercase tracking-wider text-[var(--sf-text-muted)] px-2">
              {t.cart.sessionLabel}
            </span>
            <LanguageSwitcher />
            <Link to={`/s/${slug}`} className="sf-btn sf-btn--outline">
              <ArrowLeft aria-hidden />
              <span>{t.cart.continueShopping}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="sf-page flex-1 w-full">
        <h1 className="text-[28px] font-bold tracking-[-0.025em]">
          {t.cart.pageTitle}
        </h1>

        {configQuery.isLoading || (cartEnabled && cartQuery.isLoading) ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 flex flex-col gap-3">
              <div className="sf-card p-5 flex items-center justify-between gap-4">
                <div className="flex flex-col gap-2 flex-1">
                  <Skeleton width="55%" height={18} />
                  <Skeleton width="35%" height={14} />
                </div>
                <div className="flex items-center gap-3">
                  <Skeleton width={96} height={36} />
                  <Skeleton width={72} height={20} />
                </div>
              </div>
              <div className="sf-card p-5 flex items-center justify-between gap-4">
                <div className="flex flex-col gap-2 flex-1">
                  <Skeleton width="48%" height={18} />
                  <Skeleton width="30%" height={14} />
                </div>
                <div className="flex items-center gap-3">
                  <Skeleton width={96} height={36} />
                  <Skeleton width={72} height={20} />
                </div>
              </div>
            </div>
            <div className="lg:col-span-4 sf-card p-6 flex flex-col gap-4">
              <Skeleton width="100%" height={56} />
              <div className="flex items-center justify-between">
                <Skeleton width="35%" height={16} />
                <Skeleton width="30%" height={24} />
              </div>
              <Skeleton width="100%" height={44} />
              <Skeleton width="100%" height={40} />
            </div>
          </div>
        ) : configQuery.data && !cartEnabled ? (
          <div className="sf-empty">
            <ShoppingBag aria-hidden />
            <h3>{tr(locale, 'Səbət Modulu Söndürülüb', 'Cart Disabled', 'Корзина отключена')}</h3>
            <p>
              {tr(
                locale,
                'Bu mağaza hazırda səbət modulunu söndürüb.',
                'This storefront currently has the shopping cart module turned off.',
                'На этой витрине модуль корзины сейчас отключён.',
              )}
            </p>
            <Link to={`/s/${slug}`} className="sf-btn sf-btn--primary">
              {t.cart.browseStorefront}
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="sf-empty">
            <ShoppingBag aria-hidden />
            <h3>{t.cart.emptyTitle}</h3>
            <p>{t.cart.emptyPageDesc}</p>
            <Link to={`/s/${slug}`} className="sf-btn sf-btn--primary">
              {t.cart.browseStorefront}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 flex flex-col gap-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="sf-card sf-card--row"
                >
                  <div className="min-w-0 flex-1 text-left">
                    <p className="text-[15px] font-semibold text-[var(--sf-text)]">
                      {item.productTitleSnapshot}
                    </p>
                    {item.variantNameSnapshot ? (
                      <span className="sf-chip inline-block mt-1">
                        {item.variantNameSnapshot}
                      </span>
                    ) : null}
                    <p className="text-[13px] text-[var(--sf-text-muted)] mt-1 tabular-nums">
                      {item.skuSnapshot} · {formatCurrency(item.unitPriceSnapshot, item.currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="inline-flex items-center h-9 border border-[var(--sf-border)] rounded-[var(--sf-radius-control)] bg-[var(--sf-surface)]">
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
                        className="w-8 h-full flex items-center justify-center text-[var(--sf-text)] hover:bg-[var(--sf-surface-muted)] disabled:opacity-40 transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-[13px] font-semibold tabular-nums text-[var(--sf-text)]">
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
                        className="w-8 h-full flex items-center justify-center text-[var(--sf-text)] hover:bg-[var(--sf-surface-muted)] disabled:opacity-40 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-[15px] font-bold tabular-nums text-[var(--sf-text)] min-w-24 text-right">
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
                      className="p-2 rounded-[var(--sf-radius-control)] text-[var(--sf-text-muted)] hover:text-rose-600 hover:bg-[var(--sf-surface-muted)] disabled:opacity-40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <aside className="lg:col-span-4 sf-card p-6 gap-4 lg:sticky lg:top-24">
              <FreeShippingProgressBar
                subtotal={cart?.totalAmount ?? 0}
                threshold={freeShippingThreshold}
                currency={currency}
                locale={locale}
              />
              <div className="flex items-center justify-between pb-3 border-b border-[var(--sf-border)]">
                <span className="text-[14px] text-[var(--sf-text-muted)]">
                  {t.cart.totalAmount}
                </span>
                <span className="text-[22px] font-bold tabular-nums text-[var(--sf-text)]">
                  {formatCurrency(cart?.totalAmount ?? 0, currency)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/s/${slug}/checkout`)}
                className="sf-btn sf-btn--primary sf-btn--block sf-btn--lg"
              >
                {t.cart.proceedToCheckout}
              </button>
              <Link
                to={`/s/${slug}`}
                className="sf-btn sf-btn--outline sf-btn--block"
              >
                {t.cart.continueShopping}
              </Link>
            </aside>
          </div>
        )}
      </main>

      <footer className="sf-footer w-full">
        <span>{storeName}</span>
        <span>{tr(locale, 'HPS Ticarət Platforması', 'Powered by HPS', 'На платформе HPS')}</span>
      </footer>
    </div>
  );
}
