import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { storefrontApi } from '@/api/storefrontApi';
import { ordersApi } from '@/api/ordersApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import {
  themeConfigToTokens,
  themeDataAttributes,
  themeToCssVars,
} from '@/lib/themeVars';
import { useTranslation } from '@/i18n/useTranslation';
import { useStorefrontBranding } from '@/hooks/useStorefrontTheme';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { StorefrontBrandMark, StorefrontNavItems } from '@/components/storefront/StorefrontNavItems';
import { ErrorState } from '@/components/ui/ErrorState';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Skeleton } from '@/components/ui/Skeleton';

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

  const themeTokens = themeConfigToTokens(configQuery.data?.config.theme);
  const sfStyle = themeToCssVars(themeTokens);
  const sfAttrs = themeDataAttributes(themeTokens);
  const storeTitle = configQuery.data?.storeName ?? slug ?? 'M';

  useStorefrontBranding(
    configQuery.data?.storeName,
    configQuery.data?.faviconUrl,
    configQuery.data?.logoUrl,
  );

  return (
    <div
      className="sf sf--live"
      style={{ ...sfStyle, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
      {...sfAttrs}
    >
      <header className="sf-header" style={{ width: '100%' }}>
        <div className="sf-header__bar">
          <Link to={`/s/${slug}`} className="sf-brand">
            <StorefrontBrandMark name={storeTitle} logoUrl={configQuery.data?.logoUrl} />
            <span className="sf-brand__name">{storeTitle}</span>
          </Link>

          <nav
            aria-label={t.storefront.catalog}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              flexWrap: 'wrap',
            }}
          >
            {headerNavs.length > 0 && slug ? (
              <StorefrontNavItems slug={slug} items={headerNavs} className="sf-cats__item" />
            ) : (
              <>
                <Link
                  to={`/s/${slug}`}
                  className="sf-cats__item"
                  style={{ display: 'inline-flex', alignItems: 'center' }}
                >
                  {t.storefront.catalog}
                </Link>
                <Link
                  to={`/s/${slug}/track`}
                  className="sf-cats__item"
                  style={{ display: 'inline-flex', alignItems: 'center' }}
                >
                  {t.storefront.trackOrder}
                </Link>
              </>
            )}
          </nav>

          <div className="sf-header__actions" style={{ marginLeft: 'auto' }}>
            <HelpTriggerButton />
            <LanguageSwitcher />
            {cartEnabled ? (
              <button
                type="button"
                onClick={openDrawer}
                className="sf-btn sf-btn--primary sf-cart-btn"
              >
                <ShoppingBag aria-hidden="true" />
                <span className="sf-cart-btn__label">{t.cart.title}</span>
                <span className="sf-cart-btn__count tabular">{cartCount}</span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main
        className="sf-page"
        style={{ width: '100%', maxWidth: '920px', flex: 1 }}
      >
        <Link
          to={`/s/${slug}`}
          className="sf-btn sf-btn--outline"
          style={{ alignSelf: 'flex-start' }}
        >
          <ArrowLeft aria-hidden="true" />
          <span>{t.storefront.backToCatalog}</span>
        </Link>

        {configQuery.isLoading ? (
          <div
            className="sf-card"
            style={{ border: 'var(--sf-border-width) solid var(--sf-border)' }}
          >
            <div className="sf-card__body" style={{ padding: '28px 32px', gap: '16px' }}>
              <Skeleton width={160} height={14} />
              <Skeleton width="55%" height={32} />
              <Skeleton width="100%" height={18} />
              <Skeleton width="92%" height={18} />
              <Skeleton width="78%" height={18} />
            </div>
          </div>
        ) : configQuery.isError ? (
          <ErrorState onRetry={() => configQuery.refetch()} />
        ) : (
          <article
            className="sf-card"
            style={{ border: 'var(--sf-border-width) solid var(--sf-border)' }}
          >
            <div className="sf-card__body" style={{ padding: '28px 32px', gap: '16px' }}>
              <span
                style={{
                  color: 'var(--sf-text-muted)',
                  fontSize: '12px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                /s/{slug}/page/{pageSlug}
              </span>
              <h1
                style={{
                  fontSize: '28px',
                  fontWeight: 750,
                  letterSpacing: '-0.025em',
                  lineHeight: 1.2,
                }}
              >
                {activePage?.pageTitle || activePage?.label || pageSlug}
              </h1>
              <div
                style={{
                  paddingTop: '16px',
                  borderTop: '1px solid var(--sf-border)',
                  color: 'var(--sf-text-muted)',
                  fontSize: '15px',
                  lineHeight: 1.65,
                  whiteSpace: 'pre-line',
                }}
              >
                {activePage?.pageContent || t.about.heroSubtitle}
              </div>
            </div>
          </article>
        )}
      </main>

      <footer className="sf-footer" style={{ width: '100%' }}>
        <span>
          © {new Date().getFullYear()} {storeTitle}
        </span>
        <span>HPS</span>
      </footer>

      {slug && cartEnabled ? <CartDrawer slug={slug} storeName={configQuery.data?.storeName} /> : null}
    </div>
  );
}
