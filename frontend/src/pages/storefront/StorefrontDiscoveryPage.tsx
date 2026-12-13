import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, BookOpen, Heart, Package, Scale, Search, ShoppingBag, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { brandsApi } from '@/api/brandsApi';
import { storefrontApi } from '@/api/storefrontApi';
import { ordersApi } from '@/api/ordersApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import { useCustomerAuthStore } from '@/stores/customerAuthStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useCompareStore } from '@/stores/compareStore';
import { useStorefrontTheme } from '@/hooks/useStorefrontTheme';
import { useTranslation } from '@/i18n/useTranslation';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { WishlistDrawer } from '@/components/storefront/WishlistDrawer';
import { CompareBarAndModal } from '@/components/storefront/CompareBarAndModal';
import { StorefrontBannerSlot } from '@/components/storefront/StorefrontBannerSlot';
import { StorefrontSupportWidget } from '@/components/storefront/StorefrontSupportWidget';
import { DynamicFilterWidget } from '@/components/storefront/DynamicFilterWidget';
import { StorefrontNavItems } from '@/components/storefront/StorefrontNavItems';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { EmptyState } from '@/components/ui/Primitives';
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
          {layout?.storeName ?? slug}
        </Link>

        {headerSearchWidget ? (
          <div
            data-help-key="storefrontSearch"
            data-help-label={headerSearchWidget.displayName}
            className="flex-1 max-w-md relative flex items-center"
          >
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setActiveSearchId(headerSearchWidget.id);
                setSearchInput(e.target.value);
              }}
              placeholder={
                headerSearchWidget.placeholder || t.storefront.searchPlaceholder
              }
              className="w-full pl-9 pr-3 py-1.5 bg-surface-container-low border border-outline rounded-sm font-body text-[13px] text-on-surface placeholder:text-on-surface-variant focus:bg-surface focus:border-primary focus:outline-none"
            />
          </div>
        ) : null}

        {(headerSlot?.filterWidgets ?? []).map((fw) => (
          <div key={fw.id} className="hidden lg:block shrink-0">
            <DynamicFilterWidget
              widget={resolveWidget(fw.id, fw)}
              value={filterInputs[fw.id]}
              onChange={(next) => updateFilter(fw.id, next)}
              compact
            />
          </div>
        ))}

        <nav className="hidden md:flex items-center gap-6">
          {headerNavs.length > 0 && slug ? (
            <StorefrontNavItems slug={slug} items={headerNavs} />
          ) : (
            <>
              <Link to={`/s/${slug}`} className="font-label text-[13px] font-medium text-on-surface">
                {t.storefront.catalog}
              </Link>
              <Link
                to={`/s/${slug}/track`}
                className="font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
              >
                {t.storefront.trackOrder}
              </Link>
              <Link
                to="/about"
                data-help-key="aboutLink"
                className="inline-flex items-center gap-1 font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{t.help.aboutLinkLabel}</span>
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <HelpTriggerButton />
          <div data-help-key="languageSwitcher" data-help-label="AZ / EN">
            <LanguageSwitcher />
          </div>
          {customersEnabled && slug ? (
            <Link
              to={`/s/${slug}/account`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline bg-surface hover:bg-surface-container transition-colors shrink-0"
            >
              <User className="w-4 h-4 text-on-surface" />
              <span className="font-label text-[12px] font-medium text-on-surface hidden sm:inline">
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline bg-surface hover:bg-surface-container transition-colors shrink-0"
            >
              <Heart className="w-4 h-4 text-on-surface" />
              <span className="font-mono text-[12px] text-on-surface tabular-nums">
                ({wishlistItems.length})
              </span>
            </button>
          ) : null}
          {cartEnabled ? (
            <button
              type="button"
              onClick={openDrawer}
              data-help-key="storefrontCart"
              data-help-label={t.cart.title}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline bg-surface hover:bg-surface-container transition-colors shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-on-surface" />
              <span className="font-mono text-[12px] text-on-surface tabular-nums">
                ({cartItemCount})
              </span>
            </button>
          ) : null}
        </div>
      </header>

      {bannersEnabled && banners.some((b) => b.enabled && b.placementSlot === 'top_bar') ? (
        <div className="px-6 pt-3">
          <StorefrontBannerSlot banners={banners} slotKey="top_bar" />
        </div>
      ) : null}

      {topBarSlot || (categoriesEnabled && categories.length > 0) ? (
        <div className="border-b border-outline glass-bar px-6 py-3 flex items-center gap-3 overflow-x-auto">
          {topBarSlot ? (
            <span className="font-label text-[12px] font-medium text-on-surface-variant shrink-0">
              {topBarSlot.displayName}
            </span>
          ) : null}

          <div className="flex items-center gap-2 shrink-0">
            {categoriesEnabled ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setCategorySlug(null);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-full font-label text-[12px] border transition-colors ${
                    categorySlug === null
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface text-on-surface border-outline hover:border-primary'
                  }`}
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
                    className={`px-3 py-1 rounded-full font-label text-[12px] border transition-colors ${
                      categorySlug === cat.slug
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface text-on-surface border-outline hover:border-primary'
                    }`}
                  >
                    {cat.displayName}
                  </button>
                ))}
              </>
            ) : null}

            {(topBarSlot?.searchWidgets ?? []).map((sw) => (
              <div key={sw.id} className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setActiveSearchId(sw.id);
                    setSearchInput(e.target.value);
                  }}
                  placeholder={sw.placeholder || t.storefront.searchPlaceholder}
                  className="w-48 pl-8 pr-2.5 py-1 bg-surface-container-low border border-outline rounded-full font-body text-[12px] text-on-surface placeholder:text-on-surface-variant"
                />
              </div>
            ))}

            {(topBarSlot?.filterWidgets ?? []).map((fw) => (
              <DynamicFilterWidget
                key={fw.id}
                widget={resolveWidget(fw.id, fw)}
                value={filterInputs[fw.id]}
                onChange={(next) => updateFilter(fw.id, next)}
                compact
              />
            ))}

            {topBarNavs.length > 0 && slug ? (
              <div className="flex items-center gap-2 pl-2 border-l border-outline">
                <StorefrontNavItems
                  slug={slug}
                  items={topBarNavs}
                  className="px-3 py-1 rounded-full bg-surface border border-outline font-label text-[12px] text-on-surface hover:border-primary"
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex-1 flex flex-col lg:flex-row">
        {leftSidebarSlot &&
        (leftSidebarSlot.filterWidgets.length > 0 ||
          leftSidebarSlot.searchWidgets.length > 0) ? (
          <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-outline p-6 flex flex-col gap-5 glass-sidebar">
            <h2 className="font-headline text-[15px] font-semibold text-on-surface">
              {leftSidebarSlot.displayName}
            </h2>

            {leftSidebarSlot.searchWidgets.map((sw) => (
              <div key={sw.id} className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setActiveSearchId(sw.id);
                    setSearchInput(e.target.value);
                  }}
                  placeholder={sw.placeholder || t.storefront.searchPlaceholder}
                  className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline rounded-sm font-body text-[12px] text-on-surface placeholder:text-on-surface-variant"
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
          </aside>
        ) : null}

        <main className="flex-1 p-6 flex flex-col gap-6 bg-transparent min-w-0">
          {bannersEnabled ? (
            <StorefrontBannerSlot banners={banners} slotKey="category_header" />
          ) : null}

          {categoryHeaderSlot &&
          (categoryHeaderSlot.filterWidgets.length > 0 ||
            categoryHeaderSlot.searchWidgets.length > 0) ? (
            <section className="p-4 glass-surface border border-outline rounded-xl flex flex-wrap items-center justify-between gap-4">
              <span className="font-headline text-[14px] font-semibold text-on-surface">
                {categoryHeaderSlot.displayName}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {categoryHeaderSlot.searchWidgets.map((sw) => (
                  <div key={sw.id} className="relative flex items-center">
                    <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-2.5 pointer-events-none" />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => {
                        setActiveSearchId(sw.id);
                        setSearchInput(e.target.value);
                      }}
                      placeholder={sw.placeholder || t.storefront.searchPlaceholder}
                      className="w-52 pl-8 pr-3 py-1.5 bg-surface border border-outline rounded-sm font-body text-[12px] text-on-surface placeholder:text-on-surface-variant"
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
            <section className="glass-surface border border-outline rounded-xl px-4 py-3 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 pr-2 border-r border-outline shrink-0">
                <Award className="w-3.5 h-3.5 text-on-surface-variant" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                  {locale === 'en' ? 'Brands' : 'Brendlər'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {activeBrands.map((brand) => {
                  if (!canSearchByBrand || !activeAnySearchWidget) {
                    return (
                      <span
                        key={brand.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-outline bg-surface/85 text-on-surface font-label text-[12px] font-medium"
                      >
                        {brand.logoUrl ? (
                          <img
                            src={resolveMediaUrl(brand.logoUrl)}
                            alt={brand.name}
                            className="w-4 h-4 rounded-full object-contain bg-white"
                          />
                        ) : null}
                        <span>{brand.name}</span>
                      </span>
                    );
                  }
                  const isSelected =
                    debouncedSearch.toLowerCase() === brand.name.toLowerCase();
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
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-label text-[12px] font-medium transition-colors ${
                        isSelected
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface/85 text-on-surface border-outline hover:border-primary'
                      }`}
                    >
                      {brand.logoUrl ? (
                        <img
                          src={resolveMediaUrl(brand.logoUrl)}
                          alt={brand.name}
                          className="w-4 h-4 rounded-full object-contain bg-white"
                        />
                      ) : null}
                      <span>{brand.name}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-[13px] font-medium text-on-surface tabular-nums">
                {searchData?.totalCount ?? 0} {t.storefront.productsCountSuffix}
              </span>

              {(searchData?.appliedFilters ?? []).map((af) => (
                <button
                  key={af.filterId}
                  type="button"
                  onClick={() => updateFilter(af.filterId, null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container border border-outline font-mono text-[11px] text-on-surface hover:border-primary"
                >
                  <span>{af.displayName}</span>
                  <X className="w-3 h-3" />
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

            <div className="flex items-center gap-2">
              <span className="font-body text-[12px] text-on-surface-variant">
                {t.storefront.sortBy}
              </span>
              <select
                value={sortBy}
                data-help-key="storefrontSort"
                data-help-label={t.storefront.sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-1.5 bg-surface border border-outline rounded-sm font-label text-[12px] font-medium text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="newest">{t.storefront.sortNewest}</option>
                <option value="price_asc">{t.storefront.sortPriceAsc}</option>
                <option value="price_desc">{t.storefront.sortPriceDesc}</option>
                <option value="title_asc">{t.storefront.sortTitleAsc}</option>
              </select>
            </div>
          </div>

          {configQuery.isLoading || (productsEnabled && searchQuery.isLoading) ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-[3/4] bg-surface-container rounded-lg animate-pulse"
                />
              ))}
            </div>
          ) : configQuery.data && modules?.products === false ? (
            <EmptyState
              icon={<Package className="w-5 h-5" />}
              title={locale === 'en' ? 'Products Module Disabled' : 'Məhsullar Modulu Söndürülüb'}
              description={
                locale === 'en'
                  ? 'This storefront currently has the products catalog turned off.'
                  : 'Bu mağaza hazırda məhsullar kataloqunu söndürüb.'
              }
            />
          ) : (searchData?.products ?? []).length === 0 ? (
            <EmptyState
              icon={<Package className="w-5 h-5" />}
              title={t.storefront.emptyTitle}
              description={t.storefront.emptyDesc}
              action={
                filtersArray.length > 0 || debouncedSearch || categorySlug ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFilterInputs({});
                      setSearchInput('');
                      setDebouncedSearch('');
                      setCategorySlug(null);
                    }}
                    className="sf-btn-primary px-4 py-2 font-label text-[12px] font-medium"
                  >
                    {t.storefront.clearFilters}
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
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
                        ((product.compareAtPrice - product.price) /
                          product.compareAtPrice) *
                          100,
                      )
                    : 0;
                return (
                  <article
                    key={product.id}
                    className="product-card sf-card border border-outline overflow-hidden flex flex-col justify-between"
                  >
                    <Link to={`/s/${slug}/p/${product.slug}`} className="block flex-1">
                      <div className="sf-card-image relative bg-surface-container-low/60 p-4 flex items-center justify-center overflow-hidden">
                        {hasDiscount && discountPct > 0 ? (
                          <span className="sf-badge absolute top-2.5 left-2.5 z-10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-tight">
                            -{discountPct}%
                          </span>
                        ) : null}
                        {(wishlistEnabled || compareEnabled) && slug ? (
                          <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                            {wishlistEnabled ? (
                              <button
                                type="button"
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
                                aria-label={t.studio.modules.wishlist}
                                className={`w-8 h-8 rounded-full border flex items-center justify-center backdrop-blur-md transition-colors ${
                                  isWishlisted
                                    ? 'bg-primary text-on-primary border-primary'
                                    : 'bg-surface/85 text-on-surface-variant border-outline hover:text-on-surface hover:border-primary'
                                }`}
                              >
                                <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
                              </button>
                            ) : null}
                            {compareEnabled ? (
                              <button
                                type="button"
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
                                aria-label={t.studio.modules.compare}
                                className={`w-8 h-8 rounded-full border flex items-center justify-center backdrop-blur-md transition-colors ${
                                  isCompared
                                    ? 'bg-primary text-on-primary border-primary'
                                    : 'bg-surface/85 text-on-surface-variant border-outline hover:text-on-surface hover:border-primary'
                                }`}
                              >
                                <Scale className="w-3.5 h-3.5" />
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                        {thumb ? (
                          <img
                            src={resolveMediaUrl(thumb)}
                            alt={product.title}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Package className="w-10 h-10 text-on-surface-variant" />
                        )}
                        {cartEnabled ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              addToCartMutation.mutate(product.id);
                            }}
                            className="hover-cta sf-btn-primary absolute bottom-3 left-3 right-3 py-2 text-center font-label text-[12px] font-medium hover:opacity-95"
                          >
                            {t.storefront.addToCart}
                          </button>
                        ) : null}
                      </div>
                      <div className="p-3.5 flex flex-col gap-1">
                        <h3 className="font-title text-[14px] font-semibold text-on-surface truncate">
                          {product.title}
                        </h3>
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <p className="font-mono text-[13px] font-medium text-on-surface tabular-nums">
                            {formatCurrency(product.price, product.currency)}
                          </p>
                          {hasDiscount && product.compareAtPrice ? (
                            <span className="font-mono text-[11px] text-on-surface-variant line-through tabular-nums">
                              {formatCurrency(product.compareAtPrice, product.currency)}
                            </span>
                          ) : null}
                        </div>
                        {highlights.length > 0 ? (
                          <p className="font-mono text-[11px] text-on-surface-variant truncate">
                            {highlights
                              .map((a) => `${formatAttributeValue(a)} ${a.displayName}`)
                              .join(' · ')}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}

          {searchData && searchData.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-2 pt-4 border-t border-outline">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-outline rounded font-label text-[12px] disabled:opacity-40"
              >
                {t.common.previous}
              </button>
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                {t.storefront.pageLabel} {searchData.page} / {searchData.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= searchData.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 border border-outline rounded font-label text-[12px] disabled:opacity-40"
              >
                {t.common.next}
              </button>
            </div>
          ) : null}
        </main>

        {rightSidebarSlot &&
        (rightSidebarSlot.filterWidgets.length > 0 ||
          rightSidebarSlot.searchWidgets.length > 0) ? (
          <aside className="w-full lg:w-64 shrink-0 border-t lg:border-t-0 lg:border-l border-outline p-6 flex flex-col gap-5 glass-sidebar">
            <h2 className="font-headline text-[15px] font-semibold text-on-surface">
              {rightSidebarSlot.displayName}
            </h2>
            {rightSidebarSlot.searchWidgets.map((sw) => (
              <div key={sw.id} className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setActiveSearchId(sw.id);
                    setSearchInput(e.target.value);
                  }}
                  placeholder={sw.placeholder || t.storefront.searchPlaceholder}
                  className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline rounded-sm font-body text-[12px] text-on-surface placeholder:text-on-surface-variant"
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
        ) : null}
      </div>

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
