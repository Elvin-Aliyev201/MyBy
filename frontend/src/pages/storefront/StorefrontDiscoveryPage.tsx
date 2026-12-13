import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  ChevronDown,
  Heart,
  LayoutGrid,
  LayoutList,
  List,
  Package,
  Scale,
  Search,
  SearchX,
  ShoppingBag,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { brandsApi } from '@/api/brandsApi';
import { storefrontApi } from '@/api/storefrontApi';
import { ordersApi } from '@/api/ordersApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import { useCustomerAuthStore } from '@/stores/customerAuthStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useCompareStore } from '@/stores/compareStore';
import { cn } from '@/lib/cn';
import {
  themeConfigToTokens,
  themeDataAttributes,
  themeToCssVars,
} from '@/lib/themeVars';
import { useTranslation } from '@/i18n/useTranslation';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { WishlistDrawer } from '@/components/storefront/WishlistDrawer';
import { CompareBarAndModal } from '@/components/storefront/CompareBarAndModal';
import { StorefrontBannerSlot } from '@/components/storefront/StorefrontBannerSlot';
import { StorefrontSupportWidget } from '@/components/storefront/StorefrontSupportWidget';
import { DynamicFilterWidget } from '@/components/storefront/DynamicFilterWidget';
import { StorefrontNavItems } from '@/components/storefront/StorefrontNavItems';
import { ErrorState } from '@/components/ui/ErrorState';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  extractProblemMessage,
  formatAttributeValue,
  formatCurrency,
  resolveMediaUrl,
} from '@/lib/format';
import type {
  DiscoveryFilterInput,
  DiscoveryFilterWidgetResponse,
  DiscoverySlotResponse,
} from '@/types/api';

export function StorefrontDiscoveryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const openDrawer = useCartUiStore((s) => s.openDrawer);
  const openWishlistDrawer = useWishlistStore((s) => s.openDrawer);
  const wishlistBySlug = useWishlistStore((s) => s.bySlug);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const compareBySlug = useCompareStore((s) => s.bySlug);
  const toggleCompare = useCompareStore((s) => s.toggleItem);

  const queryCategory = searchParams.get('category');
  const [categorySlug, setCategorySlug] = useState<string | null>(queryCategory);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null);
  const [filterInputs, setFilterInputs] = useState<Record<string, DiscoveryFilterInput>>({});
  const [sortBy, setSortBy] = useState<string>('newest');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setCategorySlug(queryCategory);
    setPage(1);
  }, [queryCategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const configQuery = useQuery({
    queryKey: ['storefront', 'config', slug],
    queryFn: () => storefrontApi.getConfig(slug!),
    enabled: Boolean(slug),
    retry: false,
  });

  const modules = configQuery.data?.config.modules;
  const productsEnabled = Boolean(modules?.products);
  const categoriesEnabled = Boolean(modules?.categories);
  const cartEnabled = Boolean(modules?.cart);

  const layoutQuery = useQuery({
    queryKey: ['storefront', 'layout', slug, categorySlug],
    queryFn: () => storefrontApi.getDiscoveryLayout(slug!, categorySlug),
    enabled: Boolean(slug && productsEnabled),
    retry: false,
  });

  const categoriesQuery = useQuery({
    queryKey: ['storefront', 'categories', slug],
    queryFn: () => storefrontApi.getCategories(slug!),
    enabled: Boolean(slug && categoriesEnabled),
    retry: false,
  });

  const cartQuery = useQuery({
    queryKey: ['cart', slug],
    queryFn: () => ordersApi.getCart(slug!),
    enabled: Boolean(slug && cartEnabled),
    retry: false,
  });

  const filtersArray = Object.values(filterInputs);

  const searchQuery = useQuery({
    queryKey: [
      'storefront',
      'search',
      slug,
      categorySlug,
      debouncedSearch,
      activeSearchId,
      filtersArray,
      sortBy,
      page,
    ],
    queryFn: () =>
      storefrontApi.searchDiscovery(slug!, {
        categorySlug,
        searchId: activeSearchId,
        searchTerm: debouncedSearch || null,
        filters: filtersArray.length > 0 ? filtersArray : null,
        sortBy,
        page,
        pageSize: 20,
      }),
    enabled: Boolean(slug && productsEnabled),
    retry: false,
  });

  const addToCartMutation = useMutation({
    mutationFn: (productId: string) =>
      ordersApi.addCartItem(slug!, { productId, quantity: 1 }),
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(['cart', slug], updatedCart);
      toast.success(t.storefront.addedToCart);
      openDrawer();
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const layout = layoutQuery.data;
  const searchData = searchQuery.data;
  const categories = categoriesQuery.data ?? [];
  const facetsById = new Map((searchData?.facets ?? []).map((f) => [f.id, f]));

  const slotsByKey = new Map<string, DiscoverySlotResponse>(
    (layout?.slots ?? []).map((s) => [s.slotKey, s]),
  );

  function updateFilter(filterId: string, next: DiscoveryFilterInput | null) {
    setPage(1);
    setFilterInputs((prev) => {
      const copy = { ...prev };
      if (!next) delete copy[filterId];
      else copy[filterId] = next;
      return copy;
    });
  }

  function resolveWidget(
    widgetId: string,
    fallback: DiscoveryFilterWidgetResponse,
  ): DiscoveryFilterWidgetResponse {
    return facetsById.get(widgetId) ?? fallback;
  }

  const headerSlot = slotsByKey.get('header');
  const topBarSlot = slotsByKey.get('top_bar');
  const leftSidebarSlot = slotsByKey.get('left_sidebar');
  const rightSidebarSlot = slotsByKey.get('right_sidebar');
  const categoryHeaderSlot = slotsByKey.get('category_header');
  const aboveGridSlot = slotsByKey.get('above_product_grid');

  const cartItemCount = (cartQuery.data?.items ?? []).reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const headerSearchWidget = headerSlot?.searchWidgets[0];
  const activeAnySearchWidget =
    headerSearchWidget ??
    (layout?.slots ?? []).flatMap((slot) => slot.searchWidgets)[0];
  const canSearchByBrand = Boolean(modules?.search) && Boolean(activeAnySearchWidget);
  const banners = configQuery.data?.config.banners ?? [];
  const bannersEnabled = Boolean(modules?.banners);
  const wishlistEnabled = Boolean(modules?.wishlist);
  const compareEnabled = Boolean(modules?.compare);
  const brandsEnabled = Boolean(modules?.brands);
  const customersEnabled = Boolean(modules?.customers);
  const supportEnabled = Boolean(modules?.support);
  const customerSession = useCustomerAuthStore((s) => (slug ? s.bySlug[slug] : undefined));
  const customerFirstName = customerSession?.fullName?.trim().split(/\s+/)[0] ?? '';
  const brandsQuery = useQuery({
    queryKey: ['storefront', 'brands', slug],
    queryFn: () => brandsApi.getStorefrontBrands(slug!),
    enabled: Boolean(slug && brandsEnabled),
    retry: false,
  });
  const activeBrands = (brandsQuery.data ?? []).filter((b) => b.isActive);
  const wishlistItems = slug ? (wishlistBySlug[slug] ?? []) : [];
  const compareItems = slug ? (compareBySlug[slug] ?? []) : [];
  const configuredNavs = configQuery.data?.config.navigation ?? [];
  const headerNavs = configuredNavs.filter((n) => n.placementSlot === 'header');
  const topBarNavs = configuredNavs.filter((n) => n.placementSlot === 'top_bar');

  const themeTokens = themeConfigToTokens(configQuery.data?.config.theme);
  const sfStyle = themeToCssVars(themeTokens);
  const sfAttrs = themeDataAttributes(themeTokens);

  const storeTitle = layout?.storeName ?? configQuery.data?.storeName ?? slug ?? 'M';
  const storeInitial = storeTitle.trim().charAt(0).toUpperCase() || 'M';
  const activeCategoryName =
    categories.find((c) => c.slug === categorySlug)?.displayName ?? t.storefront.catalog;
  const hasLeftSidebar = Boolean(
    leftSidebarSlot &&
      (leftSidebarSlot.filterWidgets.length > 0 || leftSidebarSlot.searchWidgets.length > 0),
  );
  const hasRightSidebar = Boolean(
    rightSidebarSlot &&
      (rightSidebarSlot.filterWidgets.length > 0 || rightSidebarSlot.searchWidgets.length > 0),
  );
  const hasTopBarExtras = Boolean(
    topBarSlot &&
      (topBarSlot.searchWidgets.length > 0 ||
        topBarSlot.filterWidgets.length > 0 ||
        topBarNavs.length > 0),
  );

  const renderResultsSection = () => (
    <section className="sf-results" aria-labelledby="sf-results-title">
      <div className="sf-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <h2 id="sf-results-title" className="sf-toolbar__title">
            {activeCategoryName}{' '}
            <span className="sf-toolbar__count tabular">
              ({searchData?.totalCount ?? 0} {t.storefront.productsCountSuffix})
            </span>
          </h2>

          {(searchData?.appliedFilters ?? []).map((af) => (
            <button
              key={af.filterId}
              type="button"
              onClick={() => updateFilter(af.filterId, null)}
              className="sf-pill"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <span>{af.displayName}</span>
              <X size={13} aria-hidden="true" />
            </button>
          ))}

          {aboveGridSlot?.filterWidgets.map((fw) => (
            <DynamicFilterWidget
              key={fw.id}
              widget={resolveWidget(fw.id, fw)}
              value={filterInputs[fw.id]}
              onChange={(next) => updateFilter(fw.id, next)}
              compact
            />
          ))}
        </div>

        <div className="sf-toolbar__controls">
          {hasLeftSidebar || hasRightSidebar ? (
            <button
              type="button"
              className="sf-btn sf-btn--outline sf-filter-toggle"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <SlidersHorizontal aria-hidden="true" />
              {locale === 'en' ? 'Filters' : 'Filtrlər'}
              {filtersArray.length > 0 ? ` (${filtersArray.length})` : ''}
            </button>
          ) : null}

          <label className="sf-sort">
            <span className="sf-sort__label">{t.storefront.sortBy}:</span>
            <select
              value={sortBy}
              data-help-key="storefrontSort"
              data-help-label={t.storefront.sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
            >
              <option value="newest">{t.storefront.sortNewest}</option>
              <option value="price_asc">{t.storefront.sortPriceAsc}</option>
              <option value="price_desc">{t.storefront.sortPriceDesc}</option>
              <option value="title_asc">{t.storefront.sortTitleAsc}</option>
            </select>
            <ChevronDown aria-hidden="true" />
          </label>

          <div
            className="sf-view"
            role="group"
            aria-label={locale === 'en' ? 'View' : 'Görünüş'}
          >
            <button
              type="button"
              aria-pressed={layoutMode === 'grid'}
              aria-label={locale === 'en' ? 'Grid view' : 'Şəbəkə görünüşü'}
              className={cn(layoutMode === 'grid' && 'is-active')}
              onClick={() => setLayoutMode('grid')}
            >
              <LayoutGrid aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={layoutMode === 'list'}
              aria-label={locale === 'en' ? 'List view' : 'Siyahı görünüşü'}
              className={cn(layoutMode === 'list' && 'is-active')}
              onClick={() => setLayoutMode('list')}
            >
              <List aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {configQuery.isLoading || (productsEnabled && searchQuery.isLoading) ? (
        <div className={cn('sf-grid', layoutMode === 'list' && 'sf-grid--list')}>
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="sf-card">
              <div className="sf-card__media">
                <Skeleton width="100%" height="100%" />
              </div>
              <div className="sf-card__body">
                <Skeleton width="78%" height={18} />
                <Skeleton width="52%" height={14} />
                <Skeleton width="100%" height={42} />
              </div>
            </div>
          ))}
        </div>
      ) : configQuery.isError ? (
        <ErrorState onRetry={() => configQuery.refetch()} />
      ) : configQuery.data && modules?.products === false ? (
        <div className="sf-empty">
          <Package aria-hidden="true" />
          <h3>
            {locale === 'en' ? 'Products Module Disabled' : 'Məhsullar Modulu Söndürülüb'}
          </h3>
          <p>
            {locale === 'en'
              ? 'This storefront currently has the products catalog turned off.'
              : 'Bu mağaza hazırda məhsullar kataloqunu söndürüb.'}
          </p>
        </div>
      ) : searchQuery.isError ? (
        <ErrorState onRetry={() => searchQuery.refetch()} />
      ) : (searchData?.products ?? []).length === 0 ? (
        <div className="sf-empty">
          <SearchX aria-hidden="true" />
          <h3>{t.storefront.emptyTitle}</h3>
          <p>{t.storefront.emptyDesc}</p>
          {filtersArray.length > 0 || debouncedSearch || categorySlug ? (
            <button
              type="button"
              className="sf-btn sf-btn--outline"
              onClick={() => {
                setFilterInputs({});
                setSearchInput('');
                setDebouncedSearch('');
                setCategorySlug(null);
              }}
            >
              {t.storefront.clearFilters}
            </button>
          ) : null}
        </div>
      ) : (
        <div className={cn('sf-grid', layoutMode === 'list' && 'sf-grid--list')}>
          {(searchData?.products ?? []).map((product) => {
            const thumb = product.imageUrls[0];
            const highlights = product.attributes.slice(0, 2);
            const isWishlisted = wishlistItems.some((item) => item.id === product.id);
            const isCompared = compareItems.some((item) => item.id === product.id);
            const hasDiscount = Boolean(
              product.compareAtPrice && product.compareAtPrice > product.price,
            );
            const discountPct =
              hasDiscount && product.compareAtPrice
                ? Math.round(
                    ((product.compareAtPrice - product.price) / product.compareAtPrice) * 100,
                  )
                : 0;
            return (
              <article
                key={product.id}
                className={cn('sf-card', layoutMode === 'list' && 'sf-card--list')}
              >
                <div className="sf-card__media">
                  <Link
                    to={`/s/${slug}/p/${product.slug}`}
                    style={{ display: 'block', width: '100%', height: '100%' }}
                  >
                    {thumb ? (
                      <img
                        src={resolveMediaUrl(thumb)}
                        alt={product.title}
                        className="sf-visual sf-visual--image"
                      />
                    ) : (
                      <div className="sf-visual">
                        <Package className="sf-visual__icon" aria-hidden="true" />
                      </div>
                    )}
                  </Link>
                  {hasDiscount && discountPct > 0 ? (
                    <div className="sf-card__flags">
                      <span className="sf-flag sf-flag--sale">-{discountPct}%</span>
                    </div>
                  ) : null}
                  {wishlistEnabled && slug ? (
                    <button
                      type="button"
                      className={cn('sf-wish', isWishlisted && 'is-active')}
                      aria-pressed={isWishlisted}
                      aria-label={t.studio.modules.wishlist}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleWishlist(slug, {
                          id: product.id,
                          slug: product.slug,
                          title: product.title,
                          price: product.price,
                          currency: product.currency,
                          imageUrl: product.imageUrls[0] ?? null,
                        });
                      }}
                    >
                      <Heart aria-hidden="true" />
                    </button>
                  ) : null}
                  {compareEnabled && slug ? (
                    <button
                      type="button"
                      className="sf-wish"
                      aria-pressed={isCompared}
                      aria-label={t.studio.modules.compare}
                      style={{
                        right: wishlistEnabled ? '50px' : '10px',
                        background: isCompared ? 'var(--sf-primary)' : undefined,
                        color: isCompared ? 'var(--sf-on-primary)' : undefined,
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const result = toggleCompare(slug, product);
                        if (result === 'limit') {
                          toast.info(
                            locale === 'en'
                              ? 'You can compare up to 4 products'
                              : 'Ən çox 4 məhsulu müqayisə edə bilərsiniz',
                          );
                        }
                      }}
                    >
                      <Scale aria-hidden="true" />
                    </button>
                  ) : null}
                </div>

                <div className="sf-card__body">
                  <h3 className="sf-card__title">
                    <Link to={`/s/${slug}/p/${product.slug}`}>{product.title}</Link>
                  </h3>
                  {highlights.length > 0 ? (
                    <ul className="sf-chips" aria-label={t.storefront.specifications}>
                      {highlights.map((a) => (
                        <li key={a.attributeDefinitionId} className="sf-chip">
                          {formatAttributeValue(a)} {a.displayName}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="sf-card__meta">
                    <p className="sf-price tabular">
                      <span className="sf-price__now">
                        {formatCurrency(product.price, product.currency)}
                      </span>
                      {hasDiscount && product.compareAtPrice ? (
                        <s className="sf-price__was">
                          {formatCurrency(product.compareAtPrice, product.currency)}
                        </s>
                      ) : null}
                    </p>
                    {product.stockQuantity > 0 && product.stockQuantity <= 4 ? (
                      <span className="sf-stock">
                        {locale === 'en'
                          ? `Only ${product.stockQuantity} left`
                          : `Son ${product.stockQuantity} ədəd qalıb`}
                      </span>
                    ) : null}
                  </div>
                  {cartEnabled ? (
                    <button
                      type="button"
                      onClick={() => addToCartMutation.mutate(product.id)}
                      className="sf-btn sf-btn--primary sf-btn--block sf-card__cta"
                    >
                      {t.storefront.addToCart}
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {searchData && searchData.totalPages > 1 ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            paddingTop: '16px',
            borderTop: '1px solid var(--sf-border)',
          }}
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="sf-btn sf-btn--outline"
          >
            {t.common.previous}
          </button>
          <span
            className="tabular"
            style={{ color: 'var(--sf-text-muted)', fontSize: '13px', fontWeight: 600 }}
          >
            {t.storefront.pageLabel} {searchData.page} / {searchData.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= searchData.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="sf-btn sf-btn--outline"
          >
            {t.common.next}
          </button>
        </div>
      ) : null}
    </section>
  );

  const renderRightSidebar = () =>
    hasRightSidebar && rightSidebarSlot ? (
      <aside
        className="sf-filters"
        style={{ flex: '1 1 260px', maxWidth: '100%' }}
      >
        <div className="sf-filters__head">
          <h2 className="sf-filters__title">{rightSidebarSlot.displayName}</h2>
        </div>

        {rightSidebarSlot.searchWidgets.map((sw) => (
          <div key={sw.id} className="sf-search" style={{ flex: 'none', marginTop: '12px' }}>
            <Search aria-hidden="true" />
            <input
              type="search"
              aria-label={sw.displayName || t.storefront.searchPlaceholder}
              value={searchInput}
              onChange={(e) => {
                setActiveSearchId(sw.id);
                setSearchInput(e.target.value);
              }}
              placeholder={sw.placeholder || t.storefront.searchPlaceholder}
            />
          </div>
        ))}

        {rightSidebarSlot.filterWidgets.map((fw) => (
          <DynamicFilterWidget
            key={fw.id}
            widget={resolveWidget(fw.id, fw)}
            value={filterInputs[fw.id]}
            onChange={(next) => updateFilter(fw.id, next)}
          />
        ))}
      </aside>
    ) : null;

  return (
    <div
      className="sf sf--live"
      style={{ ...sfStyle, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
      {...sfAttrs}
    >
      <header className="sf-header" style={{ width: '100%' }}>
        <div className="sf-header__bar">
          <Link to={`/s/${slug}`} className="sf-brand">
            <span className="sf-mark" aria-hidden="true">
              {storeInitial}
            </span>
            <span className="sf-brand__name">{storeTitle}</span>
          </Link>

          <button
            type="button"
            className="sf-catalog-btn"
            onClick={() => {
              setCategorySlug(null);
              setPage(1);
            }}
          >
            <LayoutList aria-hidden="true" />
            <span>{t.storefront.catalog}</span>
          </button>

          {headerSearchWidget ? (
            <div
              data-help-key="storefrontSearch"
              data-help-label={headerSearchWidget.displayName}
              className="sf-search"
            >
              <Search aria-hidden="true" />
              <input
                type="search"
                aria-label={headerSearchWidget.displayName || t.storefront.searchPlaceholder}
                value={searchInput}
                onChange={(e) => {
                  setActiveSearchId(headerSearchWidget.id);
                  setSearchInput(e.target.value);
                }}
                placeholder={headerSearchWidget.placeholder || t.storefront.searchPlaceholder}
              />
            </div>
          ) : null}

          {(headerSlot?.filterWidgets ?? []).map((fw) => (
            <div key={fw.id} style={{ flexShrink: 0 }}>
              <DynamicFilterWidget
                widget={resolveWidget(fw.id, fw)}
                value={filterInputs[fw.id]}
                onChange={(next) => updateFilter(fw.id, next)}
                compact
              />
            </div>
          ))}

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
              <StorefrontNavItems
                slug={slug}
                items={headerNavs}
                className="sf-cats__item"
              />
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
                <Link
                  to="/about"
                  data-help-key="aboutLink"
                  className="sf-cats__item"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <BookOpen size={14} aria-hidden="true" />
                  <span>{t.help.aboutLinkLabel}</span>
                </Link>
              </>
            )}
          </nav>

          <div className="sf-header__actions" style={{ marginLeft: 'auto' }}>
            <HelpTriggerButton />
            <div data-help-key="languageSwitcher" data-help-label="AZ / EN">
              <LanguageSwitcher />
            </div>
            {customersEnabled && slug ? (
              <Link to={`/s/${slug}/account`} className="sf-account">
                <User aria-hidden="true" />
                <span>
                  {customerSession
                    ? customerFirstName
                    : locale === 'en'
                      ? 'Account'
                      : 'Hesabım'}
                </span>
              </Link>
            ) : null}
            {wishlistEnabled ? (
              <button
                type="button"
                onClick={openWishlistDrawer}
                aria-label={t.studio.modules.wishlist}
                className="sf-icon-action"
              >
                <Heart aria-hidden="true" />
                {wishlistItems.length > 0 ? (
                  <span className="sf-count tabular">{wishlistItems.length}</span>
                ) : null}
              </button>
            ) : null}
            {cartEnabled ? (
              <button
                type="button"
                onClick={openDrawer}
                data-help-key="storefrontCart"
                data-help-label={t.cart.title}
                className="sf-btn sf-btn--primary sf-cart-btn"
              >
                <ShoppingBag aria-hidden="true" />
                <span className="sf-cart-btn__label">{t.cart.title}</span>
                <span className="sf-cart-btn__count tabular">{cartItemCount}</span>
              </button>
            ) : null}
          </div>
        </div>

        {(categoriesEnabled && categories.length > 0) || hasTopBarExtras ? (
          <nav className="sf-cats" aria-label={t.categories.title}>
            {categoriesEnabled ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setCategorySlug(null);
                    setPage(1);
                  }}
                  aria-current={categorySlug === null ? 'true' : undefined}
                  className={cn('sf-cats__item', categorySlug === null && 'is-active')}
                >
                  {t.storefront.allCategories}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategorySlug(cat.slug);
                      setPage(1);
                    }}
                    aria-current={categorySlug === cat.slug ? 'true' : undefined}
                    className={cn('sf-cats__item', categorySlug === cat.slug && 'is-active')}
                  >
                    {cat.displayName}
                  </button>
                ))}
              </>
            ) : null}

            {(topBarSlot?.searchWidgets ?? []).map((sw) => (
              <div
                key={sw.id}
                className="sf-search"
                style={{ flex: '0 0 220px', height: '36px' }}
              >
                <Search aria-hidden="true" />
                <input
                  type="search"
                  aria-label={sw.displayName || t.storefront.searchPlaceholder}
                  value={searchInput}
                  onChange={(e) => {
                    setActiveSearchId(sw.id);
                    setSearchInput(e.target.value);
                  }}
                  placeholder={sw.placeholder || t.storefront.searchPlaceholder}
                />
              </div>
            ))}

            {(topBarSlot?.filterWidgets ?? []).map((fw) => (
              <div key={fw.id} style={{ flexShrink: 0 }}>
                <DynamicFilterWidget
                  widget={resolveWidget(fw.id, fw)}
                  value={filterInputs[fw.id]}
                  onChange={(next) => updateFilter(fw.id, next)}
                  compact
                />
              </div>
            ))}

            {topBarNavs.length > 0 && slug ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  paddingLeft: '8px',
                  borderLeft: '1px solid var(--sf-border)',
                  flexShrink: 0,
                }}
              >
                <StorefrontNavItems slug={slug} items={topBarNavs} className="sf-cats__item" />
              </div>
            ) : null}
          </nav>
        ) : null}
      </header>

      <main className="sf-page" style={{ width: '100%', flex: 1 }}>
        {bannersEnabled && banners.some((b) => b.enabled && b.placementSlot === 'top_bar') ? (
          <StorefrontBannerSlot banners={banners} slotKey="top_bar" />
        ) : null}

        {bannersEnabled ? (
          <StorefrontBannerSlot banners={banners} slotKey="category_header" />
        ) : null}

        {categoryHeaderSlot &&
        (categoryHeaderSlot.filterWidgets.length > 0 ||
          categoryHeaderSlot.searchWidgets.length > 0) ? (
          <section
            className="sf-card"
            style={{
              padding: '16px 20px',
              border: 'var(--sf-border-width) solid var(--sf-border)',
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <span style={{ fontFamily: 'var(--sf-font-heading)', fontSize: '15px', fontWeight: 700 }}>
              {categoryHeaderSlot.displayName}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
              {categoryHeaderSlot.searchWidgets.map((sw) => (
                <div key={sw.id} className="sf-search" style={{ flex: '0 0 220px', height: '38px' }}>
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    aria-label={sw.displayName || t.storefront.searchPlaceholder}
                    value={searchInput}
                    onChange={(e) => {
                      setActiveSearchId(sw.id);
                      setSearchInput(e.target.value);
                    }}
                    placeholder={sw.placeholder || t.storefront.searchPlaceholder}
                  />
                </div>
              ))}
              {categoryHeaderSlot.filterWidgets.map((fw) => (
                <DynamicFilterWidget
                  key={fw.id}
                  widget={resolveWidget(fw.id, fw)}
                  value={filterInputs[fw.id]}
                  onChange={(next) => updateFilter(fw.id, next)}
                  compact
                />
              ))}
            </div>
          </section>
        ) : null}

        {bannersEnabled ? (
          <StorefrontBannerSlot banners={banners} slotKey="above_product_grid" />
        ) : null}

        {brandsEnabled && activeBrands.length > 0 ? (
          <section
            className="sf-card"
            style={{
              padding: '12px 18px',
              border: 'var(--sf-border-width) solid var(--sf-border)',
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                paddingRight: '10px',
                borderRight: '1px solid var(--sf-border)',
                color: 'var(--sf-text-muted)',
                fontSize: '12px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <Award size={14} aria-hidden="true" />
              <span>{locale === 'en' ? 'Brands' : 'Brendlər'}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              {activeBrands.map((brand) => {
                if (!canSearchByBrand || !activeAnySearchWidget) {
                  return (
                    <span
                      key={brand.id}
                      className="sf-chip"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      {brand.logoUrl ? (
                        <img
                          src={resolveMediaUrl(brand.logoUrl)}
                          alt={brand.name}
                          style={{ width: '16px', height: '16px', borderRadius: '50%', objectFit: 'contain' }}
                        />
                      ) : null}
                      <span>{brand.name}</span>
                    </span>
                  );
                }
                const isSelected = debouncedSearch.toLowerCase() === brand.name.toLowerCase();
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSearchInput('');
                        setDebouncedSearch('');
                      } else {
                        setActiveSearchId(activeAnySearchWidget.id);
                        setSearchInput(brand.name);
                        setDebouncedSearch(brand.name);
                      }
                      setPage(1);
                    }}
                    className={cn('sf-pill', isSelected && 'is-active')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    {brand.logoUrl ? (
                      <img
                        src={resolveMediaUrl(brand.logoUrl)}
                        alt={brand.name}
                        style={{ width: '16px', height: '16px', borderRadius: '50%', objectFit: 'contain' }}
                      />
                    ) : null}
                    <span>{brand.name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {hasLeftSidebar && leftSidebarSlot ? (
          <div className={cn('sf-catalog', filtersOpen && 'sf-catalog--filters-open')}>
            <aside className="sf-filters">
              <div className="sf-filters__head">
                <h2 className="sf-filters__title">{leftSidebarSlot.displayName}</h2>
                {filtersArray.length > 0 ? (
                  <span className="sf-filters__badge tabular">{filtersArray.length}</span>
                ) : null}
              </div>

              {leftSidebarSlot.searchWidgets.map((sw) => (
                <div key={sw.id} className="sf-search" style={{ flex: 'none', marginTop: '12px' }}>
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    aria-label={sw.displayName || t.storefront.searchPlaceholder}
                    value={searchInput}
                    onChange={(e) => {
                      setActiveSearchId(sw.id);
                      setSearchInput(e.target.value);
                    }}
                    placeholder={sw.placeholder || t.storefront.searchPlaceholder}
                  />
                </div>
              ))}

              {leftSidebarSlot.filterWidgets.map((fw) => (
                <DynamicFilterWidget
                  key={fw.id}
                  widget={resolveWidget(fw.id, fw)}
                  value={filterInputs[fw.id]}
                  onChange={(next) => updateFilter(fw.id, next)}
                />
              ))}

              {filtersArray.length > 0 ? (
                <button
                  type="button"
                  className="sf-btn sf-btn--outline sf-btn--block"
                  onClick={() => setFilterInputs({})}
                >
                  {t.storefront.clearFilters}
                </button>
              ) : null}
            </aside>

            {hasRightSidebar ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'flex-start',
                  gap: '24px',
                  minWidth: 0,
                }}
              >
                <div style={{ flex: '999 1 560px', minWidth: 0 }}>{renderResultsSection()}</div>
                {renderRightSidebar()}
              </div>
            ) : (
              renderResultsSection()
            )}
          </div>
        ) : hasRightSidebar ? (
          <div
            className={cn(filtersOpen && 'sf-catalog--filters-open')}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-start',
              gap: '24px',
            }}
          >
            <div style={{ flex: '999 1 560px', minWidth: 0 }}>{renderResultsSection()}</div>
            {renderRightSidebar()}
          </div>
        ) : (
          renderResultsSection()
        )}
      </main>

      <footer className="sf-footer" style={{ width: '100%' }}>
        <span>
          © {new Date().getFullYear()} {storeTitle}
        </span>
        <span>HPS</span>
      </footer>

      {slug && cartEnabled ? <CartDrawer slug={slug} storeName={layout?.storeName} /> : null}
      {slug && wishlistEnabled ? (
        <WishlistDrawer
          slug={slug}
          onAddToCart={cartEnabled ? (pid) => addToCartMutation.mutate(pid) : undefined}
        />
      ) : null}
      {slug && compareEnabled ? <CompareBarAndModal slug={slug} /> : null}
      {supportEnabled ? (
        <StorefrontSupportWidget support={configQuery.data?.config.support} />
      ) : null}
    </div>
  );
}
