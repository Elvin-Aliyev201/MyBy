import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { storefrontApi } from '@/api/storefrontApi';
import { ordersApi } from '@/api/ordersApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import { useStorefrontTheme } from '@/hooks/useStorefrontTheme';
import { useTranslation } from '@/i18n/useTranslation';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { StorefrontNavItems } from '@/components/storefront/StorefrontNavItems';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

export function StorefrontCustomPage() {
  const { slug, pageSlug } = useParams<{ slug: string; pageSlug: string }>();
  const { t } = useTranslation();
  const openDrawer = useCartUiStore((s) => s.openDrawer);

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

  const navItems = configQuery.data?.config.navigation ?? [];
  const headerNavs = navItems.filter((n) => n.placementSlot === 'header');
  const activePage = navItems.find(
    (n) =>
      n.targetType === 'page' &&
      (n.targetValue === pageSlug || n.id === pageSlug),
  );

  const cartCount = (cartQuery.data?.items ?? []).reduce((s, i) => s + i.quantity, 0);

  const themeEngine = useStorefrontTheme(configQuery.data?.config.theme);

  return (
    <div
      className="min-h-screen flex flex-col text-on-surface"
      style={themeEngine.containerStyle}
      {...themeEngine.dataAttributes}
    >
      <header className="sticky top-0 z-30 glass-bar border-b border-outline px-6 h-16 flex items-center justify-between gap-4">
        <Link
          to={`/s/${slug}`}
          className="font-headline text-[16px] font-bold text-on-surface tracking-tight uppercase shrink-0"
        >
          {configQuery.data?.storeName ?? slug}
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {headerNavs.length > 0 && slug ? (
            <StorefrontNavItems slug={slug} items={headerNavs} />
          ) : (
            <>
              <Link
                to={`/s/${slug}`}
                className="font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
              >
                {t.storefront.catalog}
              </Link>
              <Link
                to={`/s/${slug}/track`}
                className="font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
              >
                {t.storefront.trackOrder}
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <HelpTriggerButton />
          <LanguageSwitcher />
          {cartEnabled ? (
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline bg-surface hover:bg-surface-container transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-on-surface" />
              <span className="font-mono text-[12px] text-on-surface tabular-nums">
                ({cartCount})
              </span>
            </button>
          ) : null}
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-6 flex flex-col gap-6">
        <Link
          to={`/s/${slug}`}
          className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.storefront.backToCatalog}</span>
        </Link>

        {configQuery.isLoading ? (
          <div className="h-64 glass-surface border border-outline rounded-xl animate-pulse" />
        ) : (
          <article className="glass-surface border border-outline rounded-xl p-8 flex flex-col gap-5">
            <span className="font-mono text-[11px] text-on-surface-variant uppercase">
              /s/{slug}/page/{pageSlug}
            </span>
            <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
              {activePage?.pageTitle || activePage?.label || pageSlug}
            </h1>
            <div className="pt-4 border-t border-outline font-body text-[15px] leading-[24px] text-on-surface-variant whitespace-pre-line">
              {activePage?.pageContent || t.about.heroSubtitle}
            </div>
          </article>
        )}
      </main>

      {slug && cartEnabled ? <CartDrawer slug={slug} storeName={configQuery.data?.storeName} /> : null}
    </div>
  );
}
