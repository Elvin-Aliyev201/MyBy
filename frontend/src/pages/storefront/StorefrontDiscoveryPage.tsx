import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import {
  ArrowRight,
  ChevronDown,
  Eye,
  Heart,
  LayoutGrid,
  List,
  Package,
  Scale,
  Search,
  SearchX,
  SlidersHorizontal,
  Truck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { brandsApi } from '@/api/brandsApi';
import { growthApi } from '@/api/growthApi';
import { storefrontApi } from '@/api/storefrontApi';
import { ordersApi } from '@/api/ordersApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import { useCustomerAuthStore } from '@/stores/customerAuthStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useCompareStore } from '@/stores/compareStore';
import { cn } from '@/lib/cn';
import { resolveSemanticLayout } from '@/lib/semanticLayout';
import { computeProductBadges } from '@/lib/productCardBadges';
import { sanitizeHref } from '@/lib/safeUrl';
import {
  themeConfigToTokens,
  themeDataAttributes,
  themeToCssVars,
} from '@/lib/themeVars';
import { loadThemeFonts } from '@/lib/googleFontLoader';
import { colorSchemeToCssVars, findColorScheme } from '@/lib/colorSchemes';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { useDynamicTranslations } from '@/hooks/useDynamicTranslations';
import { useStorefrontBranding } from '@/hooks/useStorefrontTheme';
import { useStorefrontSeo } from '@/hooks/useStorefrontSeo';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { WishlistDrawer } from '@/components/storefront/WishlistDrawer';
import { CompareBarAndModal } from '@/components/storefront/CompareBarAndModal';
import { StorefrontBannerSlot } from '@/components/storefront/StorefrontBannerSlot';
import { StorefrontCampaignBanner } from '@/components/storefront/StorefrontCampaignBanner';
import { StorefrontSupportWidget } from '@/components/storefront/StorefrontSupportWidget';
import { ProductQuickViewModal } from '@/components/storefront/ProductQuickViewModal';
import { StorefrontMobileBottomBar } from '@/components/storefront/StorefrontMobileBottomBar';
import { DynamicFilterWidget } from '@/components/storefront/DynamicFilterWidget';
import { StorefrontSemanticHeader } from '@/components/storefront/StorefrontSemanticHeader';
import { StorefrontSemanticFooter } from '@/components/storefront/StorefrontSemanticFooter';
import { StorefrontMainSection } from '@/components/storefront/StorefrontMainSections';
import { ErrorState } from '@/components/ui/ErrorState';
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
  DiscoverySearchWidgetResponse,
  DiscoveryProductResponse,
  DiscoverySlotResponse,
  FilterLayoutArchetype,
  SemanticBlockConfig,
} from '@/types/api';

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
}

function resolveSafeSidebarHref(
  rawUrl: string | null | undefined,
): { href: string; kind: 'hash' | 'internal' | 'external' } | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^#[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return { href: trimmed, kind: 'hash' };
  }
  const safe = sanitizeHref(trimmed);
  if (!safe) return null;
  if (safe.startsWith('/')) {
    return { href: safe, kind: 'internal' };
  }
  return { href: safe, kind: 'external' };
}

const FILTER_PARAM_PREFIX = 'f_';
const DEFAULT_SORT = 'newest';

function serializeFilterInput(input: DiscoveryFilterInput): string | null {
  if (input.values && input.values.length > 0) {
    return `v:${input.values.map((v) => encodeURIComponent(v)).join(',')}`;
  }
  if (typeof input.boolValue === 'boolean') {
    return `b:${input.boolValue ? '1' : '0'}`;
  }
  const hasMin = typeof input.min === 'number' && Number.isFinite(input.min);
  const hasMax = typeof input.max === 'number' && Number.isFinite(input.max);
  if (hasMin || hasMax) {
    return `r:${hasMin ? input.min : ''}:${hasMax ? input.max : ''}`;
  }
  return null;
}

function parseFilterParam(filterId: string, raw: string): DiscoveryFilterInput | null {
  if (!raw) return null;
  if (raw.startsWith('v:')) {
    const body = raw.slice(2);
    if (!body) return null;
    const values = body
      .split(',')
      .map((part) => {
        try {
          return decodeURIComponent(part);
        } catch {
          return part;
        }
      })
      .filter(Boolean);
    return values.length > 0 ? { filterId, values } : null;
  }
  if (raw.startsWith('b:')) {
    const flag = raw.slice(2);
    if (flag === '1' || flag === 'true') return { filterId, boolValue: true };
    if (flag === '0' || flag === 'false') return { filterId, boolValue: false };
    return null;
  }
  if (raw.startsWith('r:')) {
    const [minStr = '', maxStr = ''] = raw.slice(2).split(':');
    const min = minStr !== '' && Number.isFinite(Number(minStr)) ? Number(minStr) : null;
    const max = maxStr !== '' && Number.isFinite(Number(maxStr)) ? Number(maxStr) : null;
    if (min === null && max === null) return null;
    return { filterId, min, max };
  }
  return null;
}

function parseFiltersFromSearchParams(params: URLSearchParams): Record<string, DiscoveryFilterInput> {
  const result: Record<string, DiscoveryFilterInput> = {};
  params.forEach((value, key) => {
    if (!key.startsWith(FILTER_PARAM_PREFIX)) return;
    const filterId = key.slice(FILTER_PARAM_PREFIX.length);
    if (!filterId) return;
    const parsed = parseFilterParam(filterId, value);
    if (parsed) result[filterId] = parsed;
  });
  return result;
}

function parsePageParam(raw: string | null): number {
  if (!raw) return 1;
  const num = Number(raw);
  return Number.isInteger(num) && num >= 1 ? num : 1;
}

function buildDiscoverySearchParams(
  current: URLSearchParams,
  state: {
    categorySlug: string | null;
    searchTerm: string;
    sortBy: string;
    page: number;
    filterInputs: Record<string, DiscoveryFilterInput>;
  },
): URLSearchParams {
  const next = new URLSearchParams(current);
  next.delete('category');
  next.delete('q');
  next.delete('sort');
  next.delete('page');
  for (const key of Array.from(next.keys())) {
    if (key.startsWith(FILTER_PARAM_PREFIX)) {
      next.delete(key);
    }
  }

  if (state.categorySlug) next.set('category', state.categorySlug);
  if (state.searchTerm) next.set('q', state.searchTerm);
  if (state.sortBy && state.sortBy !== DEFAULT_SORT) next.set('sort', state.sortBy);
  if (state.page > 1) next.set('page', String(state.page));

  const sortedFilterIds = Object.keys(state.filterInputs).sort();
  for (const filterId of sortedFilterIds) {
    const serialized = serializeFilterInput(state.filterInputs[filterId]);
    if (serialized) {
      next.set(`${FILTER_PARAM_PREFIX}${filterId}`, serialized);
    }
  }

  return next;
}

export function StorefrontDiscoveryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const openDrawer = useCartUiStore((s) => s.openDrawer);
  const openWishlistDrawer = useWishlistStore((s) => s.openDrawer);
  const wishlistBySlug = useWishlistStore((s) => s.bySlug);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const compareBySlug = useCompareStore((s) => s.bySlug);
  const toggleCompare = useCompareStore((s) => s.toggleItem);

  const [categorySlug, setCategorySlug] = useState<string | null>(
    () => searchParams.get('category') || null,
  );
  const [searchInput, setSearchInput] = useState<string>(() => searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState<string>(
    () => (searchParams.get('q') ?? '').trim(),
  );
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null);
  const [filterInputs, setFilterInputs] = useState<Record<string, DiscoveryFilterInput>>(
    () => parseFiltersFromSearchParams(searchParams),
  );
  const [sortBy, setSortBy] = useState<string>(
    () => searchParams.get('sort') || DEFAULT_SORT,
  );
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<DiscoveryProductResponse | null>(null);
  const [page, setPage] = useState<number>(() => parsePageParam(searchParams.get('page')));

  const lastSearchStringRef = useRef<string>(searchParams.toString());

  useEffect(() => {
    const incomingStr = searchParams.toString();
    if (incomingStr === lastSearchStringRef.current) return;
    lastSearchStringRef.current = incomingStr;

    const nextCategory = searchParams.get('category') || null;
    const nextQ = searchParams.get('q') ?? '';
    const nextSort = searchParams.get('sort') || DEFAULT_SORT;
    const nextPage = parsePageParam(searchParams.get('page'));
    const nextFilters = parseFiltersFromSearchParams(searchParams);

    setCategorySlug(nextCategory);
    setSearchInput(nextQ);
    setDebouncedSearch(nextQ.trim());
    setSortBy(nextSort);
    setPage(nextPage);
    setFilterInputs(nextFilters);
  }, [searchParams]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  useEffect(() => {
    const nextParams = buildDiscoverySearchParams(searchParams, {
      categorySlug,
      searchTerm: debouncedSearch,
      sortBy,
      page,
      filterInputs,
    });
    const nextStr = nextParams.toString();
    const currentStr = searchParams.toString();
    if (nextStr === currentStr) return;
    lastSearchStringRef.current = nextStr;
    setSearchParams(nextParams, { replace: true });
  }, [categorySlug, debouncedSearch, sortBy, page, filterInputs, searchParams, setSearchParams]);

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
  const categoryNameBySlug = new Map(
    categories.map((c) => [c.slug.toLowerCase(), c.displayName]),
  );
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
    const resolved = facetsById.get(widgetId) ?? fallback;
    if (
      resolved.targetAttributes.includes('built_in:category') &&
      resolved.options.length > 0
    ) {
      return {
        ...resolved,
        options: resolved.options.map((opt) => {
          const catName = categoryNameBySlug.get(opt.value.toLowerCase());
          return {
            ...opt,
            label: catName ? trDyn(catName) : opt.label,
          };
        }),
      };
    }
    return resolved;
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

  const activeCampaignsQuery = useQuery({
    queryKey: ['storefront', 'campaigns', slug],
    queryFn: () => growthApi.getStorefrontActiveCampaigns(slug!),
    enabled: Boolean(slug && configQuery.data && modules?.orders !== false),
    retry: false,
  });
  const activeBrands = (brandsQuery.data ?? []).filter((b) => b.isActive);
  const wishlistItems = slug ? (wishlistBySlug[slug] ?? []) : [];
  const compareItems = slug ? (compareBySlug[slug] ?? []) : [];
  const configuredNavs = configQuery.data?.config.navigation ?? [];
  const headerNavs = configuredNavs.filter((n) => n.placementSlot === 'header');
  const topBarNavs = configuredNavs.filter((n) => n.placementSlot === 'top_bar');

  const themeTokens = themeConfigToTokens(configQuery.data?.config.theme);
  const productCardCfg = configQuery.data?.config.theme?.productCard ?? null;
  const cardArch = productCardCfg?.architecture ?? 'tech_spec_card';
  const showCardSpecs =
    cardArch !== 'editorial_poster' &&
    cardArch !== 'minimal_gallery' &&
    productCardCfg?.showKeySpecs !== false;
  const showCardInstallment =
    cardArch !== 'editorial_poster' &&
    cardArch !== 'minimal_gallery' &&
    productCardCfg?.showInstallmentBadge !== false;
  const showCardStock =
    cardArch !== 'editorial_poster' && productCardCfg?.showStockBadge !== false;
  const sfStyle = themeToCssVars(themeTokens, configQuery.data?.config.theme);
  const sfAttrs = themeDataAttributes(themeTokens, configQuery.data?.config.theme);

  useEffect(() => {
    loadThemeFonts(configQuery.data?.config.theme);
  }, [configQuery.data?.config.theme]);

  const storeTitle = layout?.storeName ?? configQuery.data?.storeName ?? slug ?? 'M';
  const storeInitial = storeTitle.trim().charAt(0).toUpperCase() || 'M';

  useStorefrontBranding(
    configQuery.data?.storeName,
    configQuery.data?.faviconUrl,
    configQuery.data?.logoUrl,
  );

  const semantic = useMemo(
    () => resolveSemanticLayout(configQuery.data?.config, storeTitle),
    [configQuery.data?.config, storeTitle],
  );
  const filterArch: FilterLayoutArchetype =
    semantic.aside.filterLayoutVariant ?? 'left_sidebar';

  const hasFeaturedSection = semantic.main.sections.some(
    (s) => s.enabled && (s.type === 'featured_products' || s.type === 'tabbed_products'),
  );
  const featuredQuery = useQuery({
    queryKey: ['storefront', 'featured', slug],
    queryFn: () =>
      storefrontApi.searchDiscovery(slug!, {
        page: 1,
        pageSize: 8,
        sortBy: 'newest',
      }),
    enabled: Boolean(slug && productsEnabled && hasFeaturedSection),
    retry: false,
  });
  const featuredProducts = featuredQuery.data?.products ?? searchData?.products ?? [];

  const dynamicTexts = useMemo(() => {
    const list: (string | null | undefined)[] = [];
    const cfg = configQuery.data?.config;

    list.push(semantic.header.announcementText, semantic.header.announcementCtaLabel);
    for (const b of [
      ...semantic.header.leftBlocks,
      ...semantic.header.centerBlocks,
      ...semantic.header.rightBlocks,
    ]) {
      list.push(b.title, b.subtitle, b.ctaLabel);
    }

    for (const slot of [
      headerSlot,
      topBarSlot,
      leftSidebarSlot,
      rightSidebarSlot,
      categoryHeaderSlot,
      aboveGridSlot,
    ]) {
      if (!slot) continue;
      list.push(slot.displayName);
      for (const fw of slot.filterWidgets) {
        list.push(fw.displayName);
      }
      for (const sw of slot.searchWidgets) {
        list.push(sw.displayName, sw.placeholder);
      }
    }

    for (const f of searchData?.facets ?? []) {
      list.push(f.displayName);
    }
    for (const af of searchData?.appliedFilters ?? []) {
      list.push(af.displayName);
    }

    for (const cat of categoriesQuery.data ?? []) {
      list.push(cat.displayName);
    }

    for (const banner of cfg?.banners ?? []) {
      list.push(banner.title, banner.subtitle, banner.badgeText, banner.ctaLabel);
    }

    for (const nav of cfg?.navigation ?? []) {
      list.push(nav.label);
    }

    for (const s of semantic.main.sections) {
      list.push(s.title, s.subtitle, s.badgeText, s.bodyText, s.ctaLabel);
      for (const slide of s.slides ?? []) {
        list.push(slide.badgeText, slide.title, slide.subtitle, slide.ctaLabel);
      }
    }

    for (const b of semantic.aside.sidebarBlocks) {
      list.push(b.title, b.subtitle, b.badgeText, b.bodyText, b.ctaLabel);
    }

    for (const faq of cfg?.support?.faqs ?? []) {
      list.push(faq.question, faq.answer);
    }
    list.push(cfg?.support?.workingHours);

    for (const b of semantic.footer.blocks) {
      list.push(b.title, b.subtitle, b.bodyText);
    }
    list.push(semantic.footer.copyrightText);

    for (const p of searchData?.products ?? []) {
      list.push(p.title, p.description);
      for (const attr of p.attributes) {
        list.push(attr.displayName);
      }
    }
    for (const p of featuredQuery.data?.products ?? []) {
      list.push(p.title, p.description);
    }

    for (const c of activeCampaignsQuery.data ?? []) {
      list.push(c.name, c.description, c.badgeText);
    }

    return list;
  }, [
    configQuery.data?.config,
    semantic,
    headerSlot,
    topBarSlot,
    leftSidebarSlot,
    rightSidebarSlot,
    categoryHeaderSlot,
    aboveGridSlot,
    searchData,
    featuredQuery.data?.products,
    categoriesQuery.data,
    activeCampaignsQuery.data,
  ]);

  const { tr: trDyn } = useDynamicTranslations(dynamicTexts, Boolean(configQuery.data));

  const translatedBanners = useMemo(
    () =>
      banners.map((b) => ({
        ...b,
        title: trDyn(b.title),
        subtitle: b.subtitle ? trDyn(b.subtitle) : b.subtitle,
        badgeText: b.badgeText ? trDyn(b.badgeText) : b.badgeText,
        ctaLabel: b.ctaLabel ? trDyn(b.ctaLabel) : b.ctaLabel,
      })),
    [banners, trDyn],
  );

  const matchedCategory = categories.find((c) => c.slug === categorySlug);
  const activeCategoryName = matchedCategory
    ? trDyn(matchedCategory.displayName)
    : t.storefront.catalog;

  const seoDescription = useMemo(() => {
    const firstBanner = translatedBanners[0];
    const raw =
      firstBanner?.subtitle?.trim() ||
      firstBanner?.title?.trim() ||
      `${storeTitle} - ${activeCategoryName}`;
    return raw.replace(/\s+/g, ' ').trim().slice(0, 160);
  }, [translatedBanners, storeTitle, activeCategoryName]);

  const seoImage = useMemo(() => {
    const raw = translatedBanners[0]?.imageUrl || configQuery.data?.logoUrl || null;
    return raw ? resolveMediaUrl(raw) : undefined;
  }, [translatedBanners, configQuery.data?.logoUrl]);

  const discoverySeoJsonLd = useMemo<Record<string, unknown>[] | undefined>(() => {
    if (!storeTitle || typeof window === 'undefined') return undefined;
    const origin = window.location.origin;
    const storeUrl = slug ? `${origin}/s/${slug}` : window.location.href;
    let absoluteImage: string | undefined;
    if (seoImage) {
      try {
        absoluteImage = new URL(seoImage, origin).href;
      } catch {
        absoluteImage = seoImage;
      }
    }
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: storeTitle,
        url: storeUrl,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Store',
        name: storeTitle,
        url: storeUrl,
        ...(absoluteImage ? { image: absoluteImage } : {}),
      },
    ];
  }, [storeTitle, slug, seoImage]);

  useStorefrontSeo({
    title: storeTitle,
    description: seoDescription,
    image: seoImage,
    type: 'website',
    jsonLd: discoverySeoJsonLd,
  });

  const hasTopBarExtras = Boolean(
    topBarSlot &&
      (topBarSlot.searchWidgets.length > 0 ||
        topBarSlot.filterWidgets.length > 0 ||
        topBarNavs.length > 0),
  );

  function renderSidebarBlock(
    block: SemanticBlockConfig,
    sideSearchWidgets: DiscoverySearchWidgetResponse[],
    sideFilterWidgets: DiscoveryFilterWidgetResponse[],
  ): React.ReactNode {
    if (!block.enabled || (!block.visibleDesktop && !block.visibleMobile)) {
      return null;
    }
    const vis = cn(
      !block.visibleDesktop && 'sf-hide-desktop',
      !block.visibleMobile && 'sf-hide-mobile',
    );

    switch (block.type) {
      case 'sidebar_search': {
        if (sideSearchWidgets.length > 0) {
          return (
            <div key={block.id} className={vis || undefined}>
              {sideSearchWidgets.map((sw) => (
                <div key={sw.id} className="sf-search" style={{ flex: 'none', marginTop: '12px' }}>
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    aria-label={trDyn(sw.displayName) || t.storefront.searchPlaceholder}
                    value={searchInput}
                    onChange={(e) => {
                      setActiveSearchId(sw.id);
                      setSearchInput(e.target.value);
                    }}
                    placeholder={trDyn(sw.placeholder) || t.storefront.searchPlaceholder}
                  />
                </div>
              ))}
            </div>
          );
        }
        if (!modules?.search || !activeAnySearchWidget) return null;
        return (
          <div key={block.id} className={cn('sf-search', vis)} style={{ flex: 'none', marginTop: '12px' }}>
            <Search aria-hidden="true" />
            <input
              type="search"
              aria-label={(block.title?.trim() ? trDyn(block.title) : '') || t.storefront.searchPlaceholder}
              value={searchInput}
              onChange={(e) => {
                setActiveSearchId(activeAnySearchWidget.id);
                setSearchInput(e.target.value);
              }}
              placeholder={(block.subtitle?.trim() ? trDyn(block.subtitle) : '') || t.storefront.searchPlaceholder}
            />
          </div>
        );
      }

      case 'filter_group': {
        if (sideFilterWidgets.length === 0) return null;
        return (
          <div key={block.id} className={vis || undefined}>
            {sideFilterWidgets.map((fw) => {
              const resolved = resolveWidget(fw.id, fw);
              return (
                <DynamicFilterWidget
                  key={fw.id}
                  widget={{ ...resolved, displayName: trDyn(resolved.displayName) }}
                  value={filterInputs[fw.id]}
                  onChange={(next) => updateFilter(fw.id, next)}
                />
              );
            })}
            {filtersArray.length > 0 ? (
              <button
                type="button"
                className="sf-btn sf-btn--outline sf-btn--block"
                style={{ marginTop: '12px' }}
                onClick={() => setFilterInputs({})}
              >
                {t.storefront.clearFilters}
              </button>
            ) : null}
          </div>
        );
      }

      case 'sidebar_promo_card': {
        const promoImg = resolveMediaUrl(block.imageUrl);
        const promoCta = resolveSafeSidebarHref(block.ctaUrl);
        const promoTitle = trDyn(block.title);
        const promoCtaLabel = trDyn(block.ctaLabel);
        return (
          <div key={block.id} className={cn('sf-sidebar-promo', vis)}>
            {block.badgeText?.trim() ? (
              <span className="sf-chip sf-sidebar-promo__badge">{trDyn(block.badgeText)}</span>
            ) : null}
            {promoImg ? (
              <img
                src={promoImg}
                alt={promoTitle || ''}
                className="sf-sidebar-promo__img"
                loading="lazy"
              />
            ) : null}
            {block.title?.trim() ? (
              <h3 className="sf-sidebar-promo__title">{promoTitle}</h3>
            ) : null}
            {block.subtitle?.trim() ? (
              <p className="sf-sidebar-promo__text">{trDyn(block.subtitle)}</p>
            ) : null}
            {block.bodyText?.trim() ? (
              <p className="sf-sidebar-promo__text">{trDyn(block.bodyText)}</p>
            ) : null}
            {block.ctaLabel?.trim() && promoCta ? (
              promoCta.kind === 'internal' ? (
                <Link to={promoCta.href} className="sf-btn sf-btn--outline sf-btn--block">
                  <span>{promoCtaLabel}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ) : promoCta.kind === 'hash' ? (
                <a
                  href={promoCta.href}
                  onClick={(e) => {
                    e.preventDefault();
                    document
                      .getElementById(promoCta.href.slice(1))
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="sf-btn sf-btn--outline sf-btn--block"
                >
                  <span>{promoCtaLabel}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              ) : (
                <a
                  href={promoCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sf-btn sf-btn--outline sf-btn--block"
                >
                  <span>{promoCtaLabel}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              )
            ) : null}
          </div>
        );
      }

      default:
        return null;
    }
  }

  function renderSidebar(side: 'left' | 'right'): React.ReactNode {
    const position = semantic.aside.sidebarPosition;
    if (position === 'none') return null;
    if (side === 'left' && position !== 'left' && position !== 'both') return null;
    if (side === 'right' && position !== 'right' && position !== 'both') return null;

    let sideSearchWidgets: DiscoverySearchWidgetResponse[];
    let sideFilterWidgets: DiscoveryFilterWidgetResponse[];
    let slotTitle: string | undefined;

    if (position === 'left') {
      sideSearchWidgets = dedupeById([
        ...(leftSidebarSlot?.searchWidgets ?? []),
        ...(rightSidebarSlot?.searchWidgets ?? []),
      ]);
      sideFilterWidgets = dedupeById([
        ...(leftSidebarSlot?.filterWidgets ?? []),
        ...(rightSidebarSlot?.filterWidgets ?? []),
      ]);
      slotTitle = leftSidebarSlot?.displayName ?? rightSidebarSlot?.displayName;
    } else if (position === 'right') {
      sideSearchWidgets = dedupeById([
        ...(rightSidebarSlot?.searchWidgets ?? []),
        ...(leftSidebarSlot?.searchWidgets ?? []),
      ]);
      sideFilterWidgets = dedupeById([
        ...(rightSidebarSlot?.filterWidgets ?? []),
        ...(leftSidebarSlot?.filterWidgets ?? []),
      ]);
      slotTitle = rightSidebarSlot?.displayName ?? leftSidebarSlot?.displayName;
    } else if (side === 'left') {
      sideSearchWidgets = leftSidebarSlot?.searchWidgets ?? [];
      sideFilterWidgets = leftSidebarSlot?.filterWidgets ?? [];
      slotTitle = leftSidebarSlot?.displayName;
    } else {
      sideSearchWidgets = rightSidebarSlot?.searchWidgets ?? [];
      sideFilterWidgets = rightSidebarSlot?.filterWidgets ?? [];
      slotTitle = rightSidebarSlot?.displayName;
    }

    const renderedBlocks = semantic.aside.sidebarBlocks
      .map((block) => renderSidebarBlock(block, sideSearchWidgets, sideFilterWidgets))
      .filter((node) => node !== null);

    if (renderedBlocks.length === 0) return null;

    const normalizedSlotTitle = slotTitle?.trim().toLowerCase();
    const isGenericSlotTitle =
      !normalizedSlotTitle ||
      normalizedSlotTitle === 'left sidebar' ||
      normalizedSlotTitle === 'right sidebar';

    const heading = !isGenericSlotTitle
      ? trDyn(slotTitle!)
      : side === 'left'
        ? tr(locale, 'Filtrlər', 'Filters', 'Фильтры')
        : tr(locale, 'Əlavə Seçim', 'Refinements', 'Дополнительно');

    return (
      <aside className="sf-filters" aria-label={heading}>
        <div className="sf-filters__head">
          <h2 className="sf-filters__title">{heading}</h2>
          {sideFilterWidgets.length > 0 && filtersArray.length > 0 ? (
            <span className="sf-filters__badge tabular">{filtersArray.length}</span>
          ) : null}
        </div>
        {renderedBlocks}
      </aside>
    );
  }

  const leftSidebarNode = renderSidebar('left');
  const rightSidebarNode = renderSidebar('right');
  const hasAnySidebar = Boolean(leftSidebarNode || rightSidebarNode);

  const combinedSideFilterWidgets = dedupeById([
    ...(leftSidebarSlot?.filterWidgets ?? []),
    ...(rightSidebarSlot?.filterWidgets ?? []),
  ]);
  const combinedSideSearchWidgets = dedupeById([
    ...(leftSidebarSlot?.searchWidgets ?? []),
    ...(rightSidebarSlot?.searchWidgets ?? []),
  ]);

  function renderResultsSection(catalogBlock: SemanticBlockConfig) {
    const desktopCols = Math.min(
      6,
      Math.max(
        1,
        productCardCfg?.desktopColumns ??
          (catalogBlock.columnsDesktop > 1 ? catalogBlock.columnsDesktop : 3),
      ),
    );
    const mobileCols = Math.min(
      3,
      Math.max(1, productCardCfg?.mobileColumns ?? (catalogBlock.columnsMobile || 2)),
    );
    const gridGapPx =
      typeof productCardCfg?.gridGapPx === 'number' && Number.isFinite(productCardCfg.gridGapPx)
        ? Math.min(48, Math.max(0, productCardCfg.gridGapPx))
        : null;

    const gridStyle = {
      '--sf-cols-d': desktopCols,
      '--sf-cols-t': Math.min(4, Math.max(1, catalogBlock.columnsTablet || 2)),
      '--sf-cols-m': mobileCols,
      '--sf-grid-cols-desktop': desktopCols,
      '--sf-grid-cols-mobile': mobileCols,
      ...(gridGapPx !== null ? { '--sf-grid-gap': `${gridGapPx}px` } : {}),
    } as CSSProperties;

    const cardImageFit = productCardCfg?.imageFit ?? 'cover';
    const cardImagePadPx =
      typeof productCardCfg?.imagePaddingPx === 'number' &&
      Number.isFinite(productCardCfg.imagePaddingPx)
        ? Math.min(40, Math.max(0, productCardCfg.imagePaddingPx))
        : 0;
    const cardHover = productCardCfg?.hoverEffect ?? 'zoom';
    const cardTextAlign = productCardCfg?.textAlign ?? 'left';
    const cardTitleMaxLines =
      typeof productCardCfg?.titleMaxLines === 'number' &&
      Number.isFinite(productCardCfg.titleMaxLines)
        ? Math.min(4, Math.max(1, Math.round(productCardCfg.titleMaxLines)))
        : 2;
    const cardBadgePos = productCardCfg?.badgePosition ?? 'top_left';
    const cardShowQuickAdd = productCardCfg?.showQuickAdd ?? true;

    return (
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
                <span>{trDyn(af.displayName)}</span>
                <X size={13} aria-hidden="true" />
              </button>
            ))}

            {aboveGridSlot?.filterWidgets.map((fw) => {
              const resolved = resolveWidget(fw.id, fw);
              return (
                <DynamicFilterWidget
                  key={fw.id}
                  widget={{ ...resolved, displayName: trDyn(resolved.displayName) }}
                  value={filterInputs[fw.id]}
                  onChange={(next) => updateFilter(fw.id, next)}
                  compact
                />
              );
            })}
          </div>

          <div className="sf-toolbar__controls">
            {filterArch === 'left_sidebar' && hasAnySidebar ? (
              <button
                type="button"
                className="sf-btn sf-btn--outline sf-filter-toggle"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((v) => !v)}
              >
                <SlidersHorizontal aria-hidden="true" />
                {tr(locale, 'Filtrlər', 'Filters', 'Фильтры')}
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
              aria-label={tr(locale, 'Görünüş', 'View', 'Вид')}
            >
              <button
                type="button"
                aria-pressed={layoutMode === 'grid'}
                aria-label={tr(locale, 'Şəbəkə görünüşü', 'Grid view', 'Сетка')}
                className={cn(layoutMode === 'grid' && 'is-active')}
                onClick={() => setLayoutMode('grid')}
              >
                <LayoutGrid aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={layoutMode === 'list'}
                aria-label={tr(locale, 'Siyahı görünüşü', 'List view', 'Список')}
                className={cn(layoutMode === 'list' && 'is-active')}
                onClick={() => setLayoutMode('list')}
              >
                <List aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {configQuery.isLoading || (productsEnabled && searchQuery.isLoading) ? (
          <div
            className={cn('sf-grid sf-grid--semantic', layoutMode === 'list' && 'sf-grid--list')}
            style={gridStyle}
          >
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
          isAxiosError(configQuery.error) && configQuery.error.response?.status === 404 ? (
            <ErrorState
              title={tr(
                locale,
                'Bu mağaza hələ canlı yayımlanmayıb',
                'Storefront not published yet',
                'Витрина ещё не опубликована',
              )}
              description={tr(
                locale,
                'Yeni yaratdığınız mağazanı müştərilərə açmaq üçün Vizual Studiyaya keçib "Canlı Yayımla" düyməsini sıxın.',
                'Open Visual Studio and click "Publish Live" to make your new storefront visible to shoppers.',
                'Откройте Визуальную студию и нажмите «Опубликовать», чтобы открыть витрину покупателям.',
              )}
              onRetry={() => configQuery.refetch()}
              actions={
                <Link to="/admin/stores" className="btn btn--primary">
                  {tr(locale, 'Studiyaya Keç', 'Open Studio', 'Открыть студию')}
                </Link>
              }
            />
          ) : (
            <ErrorState
              description={extractProblemMessage(configQuery.error)}
              onRetry={() => configQuery.refetch()}
            />
          )
        ) : configQuery.data && modules?.products === false ? (
          <div className="sf-empty">
            <Package aria-hidden="true" />
            <h3>
              {tr(
                locale,
                'Məhsullar Modulu Söndürülüb',
                'Products Module Disabled',
                'Модуль товаров отключён',
              )}
            </h3>
            <p>
              {tr(
                locale,
                'Bu mağaza hazırda məhsullar kataloqunu söndürüb.',
                'This storefront currently has the products catalog turned off.',
                'На этой витрине каталог товаров сейчас отключён.',
              )}
            </p>
          </div>
        ) : searchQuery.isError ? (
          <ErrorState
            description={extractProblemMessage(searchQuery.error)}
            onRetry={() => searchQuery.refetch()}
          />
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
          <div
            className={cn('sf-grid sf-grid--semantic', layoutMode === 'list' && 'sf-grid--list')}
            style={gridStyle}
          >
            {(searchData?.products ?? []).map((product) => {
              const thumb = product.imageUrls[0];
              const secondaryThumb =
                cardHover === 'second_image' && product.imageUrls.length > 1
                  ? product.imageUrls[1]
                  : null;
              const productTitle = trDyn(product.title);
              const highlights = product.attributes.slice(0, 3);
              const isWishlisted = wishlistItems.some((item) => item.id === product.id);
              const isCompared = compareItems.some((item) => item.id === product.id);
              const hasDiscount = Boolean(
                product.compareAtPrice && product.compareAtPrice > product.price,
              );
              const badges = computeProductBadges(product, productCardCfg, locale);
              const badgeNode =
                badges.length > 0 ? (
                  <div
                    className={cn(
                      'sf-card__flags',
                      cardBadgePos === 'top_right' && 'sf-card__flags--right',
                      cardBadgePos === 'inline' && 'sf-card__flags--below',
                    )}
                  >
                    {badges.map((b) => (
                      <span
                        key={b.kind}
                        className={cn(
                          'sf-flag',
                          b.kind === 'discount' && 'sf-flag--sale',
                          b.kind === 'out_of_stock' && 'sf-flag--oos',
                          b.kind === 'low_stock' && 'sf-flag--low',
                          b.kind === 'new' && 'sf-flag--new',
                        )}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                ) : null;
              return (
                <article
                  key={product.id}
                  className={cn(
                    'sf-card',
                    layoutMode === 'list' && 'sf-card--list',
                    cardHover !== 'none' && `sf-card--hover-${cardHover}`,
                    cardTextAlign === 'center' && 'sf-card--align-center',
                  )}
                >
                  <div
                    className={cn(
                      'sf-card__media',
                      cardImageFit === 'contain' && 'sf-card__media--contain',
                    )}
                    style={cardImagePadPx > 0 ? { padding: `${cardImagePadPx}px` } : undefined}
                  >
                    <Link
                      to={`/s/${slug}/p/${product.slug}`}
                      className="sf-card__media-link"
                    >
                      {thumb ? (
                        <>
                          <img
                            src={resolveMediaUrl(thumb)}
                            alt={productTitle}
                            className={cn(
                              'sf-visual sf-visual--image sf-card__img-primary',
                              cardImageFit === 'contain' && 'sf-visual--contain',
                            )}
                          />
                          {secondaryThumb ? (
                            <img
                              src={resolveMediaUrl(secondaryThumb)}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              className={cn(
                                'sf-visual sf-visual--image sf-card__img-secondary',
                                cardImageFit === 'contain' && 'sf-visual--contain',
                              )}
                            />
                          ) : null}
                        </>
                      ) : (
                        <div className="sf-visual">
                          <Package className="sf-visual__icon" aria-hidden="true" />
                        </div>
                      )}
                    </Link>
                    {cardBadgePos !== 'inline' ? badgeNode : null}
                    {productCardCfg?.showFreeShippingBadge &&
                    (!productCardCfg.freeShippingThreshold ||
                      product.price >= productCardCfg.freeShippingThreshold) ? (
                      <span className="sf-card__perk">
                        <Truck size={12} aria-hidden="true" />
                        <span>
                          {tr(locale, 'Pulsuz çatdırılma', 'Free shipping', 'Бесплатная доставка')}
                        </span>
                      </span>
                    ) : null}
                    {productCardCfg?.showQuickView !== false ? (
                      <button
                        type="button"
                        className="sf-card__quickview-btn"
                        aria-label={tr(locale, 'Sürətli baxış', 'Quick view', 'Быстрый просмотр')}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setQuickViewProduct(product);
                        }}
                      >
                        <Eye size={15} aria-hidden="true" />
                      </button>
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
                              tr(
                                locale,
                                'Ən çox 4 məhsulu müqayisə edə bilərsiniz',
                                'You can compare up to 4 products',
                                'Можно сравнить не более 4 товаров',
                              ),
                            );
                          }
                        }}
                      >
                        <Scale aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>

                  <div className="sf-card__body">
                    {cardBadgePos === 'inline' ? badgeNode : null}
                    <h3
                      className="sf-card__title sf-card__title--clamped"
                      style={{ '--sf-title-lines': cardTitleMaxLines } as CSSProperties}
                    >
                      <Link to={`/s/${slug}/p/${product.slug}`}>{productTitle}</Link>
                    </h3>
                    {showCardSpecs && highlights.length > 0 ? (
                      <ul className="sf-chips" aria-label={t.storefront.specifications}>
                        {highlights.map((a) => (
                          <li key={a.attributeDefinitionId} className="sf-chip">
                            {formatAttributeValue(a)} {trDyn(a.displayName)}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <div className="sf-card__meta flex flex-col items-start gap-1.5">
                      <p className="sf-price tabular whitespace-nowrap">
                        <span className="sf-price__now">
                          {formatCurrency(product.price, product.currency)}
                        </span>
                        {hasDiscount && product.compareAtPrice ? (
                          <s className="sf-price__was">
                            {formatCurrency(product.compareAtPrice, product.currency)}
                          </s>
                        ) : null}
                      </p>
                      {showCardInstallment || showCardStock ? (
                        <div className="flex flex-wrap items-center gap-1.5 w-full">
                          {showCardInstallment &&
                          product.price > 0 &&
                          (productCardCfg?.installmentMonths ?? 12) >= 2 ? (
                            <span className="sf-card__installment whitespace-nowrap">
                              {(() => {
                                const months = productCardCfg?.installmentMonths ?? 12;
                                const monthly = product.price / months;
                                return tr(
                                  locale,
                                  `${months} ay × ${formatCurrency(monthly, product.currency)}/ay`,
                                  `${months} mo × ${formatCurrency(monthly, product.currency)}/mo`,
                                  `${months} мес × ${formatCurrency(monthly, product.currency)}/мес`,
                                );
                              })()}
                            </span>
                          ) : null}
                          {showCardStock ? (
                            <span
                              className="sf-stock whitespace-nowrap shrink-0"
                              style={
                                product.stockQuantity <= 0
                                  ? { color: 'var(--danger, #dc2626)' }
                                  : product.stockQuantity > 4
                                    ? { color: 'var(--success, #16a34a)' }
                                    : undefined
                              }
                            >
                              {product.stockQuantity <= 0
                                ? tr(locale, 'Bitib', 'Out of stock', 'Нет в наличии')
                                : product.stockQuantity <= 4
                                  ? tr(
                                      locale,
                                      `Son ${product.stockQuantity} ədəd qalıb`,
                                      `Only ${product.stockQuantity} left`,
                                      `Осталось всего ${product.stockQuantity} шт.`,
                                    )
                                  : tr(locale, 'Stokda var', 'In stock', 'В наличии')}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    {cartEnabled && cardShowQuickAdd ? (
                      <button
                        type="button"
                        onClick={() => addToCartMutation.mutate(product.id)}
                        disabled={product.stockQuantity <= 0}
                        className="sf-btn sf-btn--primary sf-btn--block sf-card__cta"
                      >
                        {product.stockQuantity <= 0
                          ? tr(locale, 'Stokda yoxdur', 'Out of stock', 'Нет в наличии')
                          : t.storefront.addToCart}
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
  }

  function renderCatalogWorkspace(section: SemanticBlockConfig) {
    const vis = cn(
      !section.visibleDesktop && 'sf-hide-desktop',
      !section.visibleMobile && 'sf-hide-mobile',
    );

    const catalogGridClass = cn(
      'sf-catalog',
      leftSidebarNode && rightSidebarNode
        ? 'sf-catalog--both'
        : rightSidebarNode
          ? 'sf-catalog--right'
          : !leftSidebarNode && 'sf-catalog--none',
      filtersOpen && 'sf-catalog--filters-open',
    );

    const sectionStyle = section.sectionStyle;
    const widthClass = sectionStyle?.width ? `sf-section--${sectionStyle.width}` : undefined;
    const padClass = sectionStyle?.paddingY ? `sf-section--pad-${sectionStyle.paddingY}` : undefined;
    const scheme = sectionStyle?.colorSchemeId
      ? findColorScheme(configQuery.data?.config.theme, sectionStyle.colorSchemeId)
      : undefined;
    const schemeVars = scheme
      ? ({
          ...colorSchemeToCssVars(scheme),
          backgroundColor: 'var(--sf-bg)',
          color: 'var(--sf-text)',
        } as CSSProperties)
      : undefined;

    const drawerBlocks = semantic.aside.sidebarBlocks
      .map((block) =>
        renderSidebarBlock(block, combinedSideSearchWidgets, combinedSideFilterWidgets),
      )
      .filter((node) => node !== null);

    return (
      <section
        key={section.id}
        id="catalog"
        data-sf-filter-arch={filterArch}
        className={cn('sf-catalog-section scroll-mt-44', vis, widthClass, padClass)}
        style={schemeVars}
      >
        {bannersEnabled ? (
          <StorefrontBannerSlot banners={translatedBanners} slotKey="category_header" />
        ) : null}

        {categoryHeaderSlot &&
        (categoryHeaderSlot.filterWidgets.length > 0 ||
          categoryHeaderSlot.searchWidgets.length > 0) ? (
          <div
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
              {trDyn(categoryHeaderSlot.displayName)}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
              {categoryHeaderSlot.searchWidgets.map((sw) => (
                <div key={sw.id} className="sf-search" style={{ flex: '0 0 220px', height: '38px' }}>
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    aria-label={trDyn(sw.displayName) || t.storefront.searchPlaceholder}
                    value={searchInput}
                    onChange={(e) => {
                      setActiveSearchId(sw.id);
                      setSearchInput(e.target.value);
                    }}
                    placeholder={trDyn(sw.placeholder) || t.storefront.searchPlaceholder}
                  />
                </div>
              ))}
              {categoryHeaderSlot.filterWidgets.map((fw) => {
                const resolved = resolveWidget(fw.id, fw);
                return (
                  <DynamicFilterWidget
                    key={fw.id}
                    widget={{ ...resolved, displayName: trDyn(resolved.displayName) }}
                    value={filterInputs[fw.id]}
                    onChange={(next) => updateFilter(fw.id, next)}
                    compact
                  />
                );
              })}
            </div>
          </div>
        ) : null}

        {bannersEnabled ? (
          <StorefrontBannerSlot banners={translatedBanners} slotKey="above_product_grid" />
        ) : null}

        {filterArch === 'top_drawer' ? (
          <>
            <div className="sf-filter-bar">
              <button
                type="button"
                className="sf-filter-bar__trigger"
                aria-expanded={filterDrawerOpen}
                onClick={() => setFilterDrawerOpen(true)}
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span>{tr(locale, 'Filtrlər', 'Filters', 'Фильтры')}</span>
                {filtersArray.length > 0 ? (
                  <span className="sf-filter-bar__badge tabular">{filtersArray.length}</span>
                ) : null}
              </button>
              {filtersArray.length > 0 ? (
                <button
                  type="button"
                  className="sf-filter-bar__clear"
                  onClick={() => setFilterInputs({})}
                >
                  <X size={14} aria-hidden="true" />
                  <span>{tr(locale, 'Təmizlə', 'Reset', 'Сбросить')}</span>
                </button>
              ) : null}
            </div>

            <div className="sf-catalog sf-catalog--none">
              {renderResultsSection(section)}
            </div>

            {filterDrawerOpen ? (
              <>
                <div
                  className="sf-filter-drawer-backdrop"
                  aria-hidden="true"
                  onClick={() => setFilterDrawerOpen(false)}
                />
                <aside
                  className="sf-filter-drawer"
                  role="dialog"
                  aria-modal="true"
                  aria-label={tr(locale, 'Filtrlər', 'Filters', 'Фильтры')}
                >
                  <div className="sf-filter-drawer__head">
                    <h2>{tr(locale, 'Filtrlər', 'Filters', 'Фильтры')}</h2>
                    <button
                      type="button"
                      aria-label={tr(locale, 'Bağla', 'Close', 'Закрыть')}
                      onClick={() => setFilterDrawerOpen(false)}
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="sf-filter-drawer__body">
                    {drawerBlocks.length > 0 ? (
                      drawerBlocks
                    ) : combinedSideFilterWidgets.length > 0 ? (
                      combinedSideFilterWidgets.map((fw) => {
                        const resolved = resolveWidget(fw.id, fw);
                        return (
                          <DynamicFilterWidget
                            key={fw.id}
                            widget={{ ...resolved, displayName: trDyn(resolved.displayName) }}
                            value={filterInputs[fw.id]}
                            onChange={(next) => updateFilter(fw.id, next)}
                          />
                        );
                      })
                    ) : (
                      <p className="sf-text-muted" style={{ margin: '16px 0', fontSize: '13.5px' }}>
                        {tr(locale, 'Aktiv filtr yoxdur.', 'No filters configured.', 'Активных фильтров нет.')}
                      </p>
                    )}
                  </div>
                  <div className="sf-filter-drawer__foot">
                    {filtersArray.length > 0 ? (
                      <button
                        type="button"
                        className="sf-btn sf-btn--outline"
                        onClick={() => setFilterInputs({})}
                      >
                        {tr(locale, 'Təmizlə', 'Clear', 'Очистить')}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="sf-btn sf-btn--primary"
                      onClick={() => setFilterDrawerOpen(false)}
                    >
                      {tr(locale, 'Tətbiq et', 'Apply', 'Применить')}
                    </button>
                  </div>
                </aside>
              </>
            ) : null}
          </>
        ) : filterArch === 'inline_pills' ? (
          <>
            {combinedSideFilterWidgets.length > 0 || filtersArray.length > 0 ? (
              <div className="sf-filter-pills-bar">
                <div className="sf-filter-pills-bar__items">
                  {combinedSideFilterWidgets.map((fw) => {
                    const resolved = resolveWidget(fw.id, fw);
                    return (
                      <div key={fw.id} className="sf-filter-pills-bar__item">
                        <DynamicFilterWidget
                          widget={{ ...resolved, displayName: trDyn(resolved.displayName) }}
                          value={filterInputs[fw.id]}
                          onChange={(next) => updateFilter(fw.id, next)}
                          compact
                        />
                      </div>
                    );
                  })}
                  {filtersArray.length > 0 ? (
                    <button
                      type="button"
                      className="sf-filter-pills-bar__reset"
                      onClick={() => setFilterInputs({})}
                    >
                      <X size={13} aria-hidden="true" />
                      <span>{tr(locale, 'Təmizlə', 'Reset', 'Сбросить')}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className="sf-catalog sf-catalog--none">
              {renderResultsSection(section)}
            </div>
          </>
        ) : hasAnySidebar ? (
          <div
            className={catalogGridClass}
            style={
              semantic.aside.sidebarWidthPx
                ? ({ '--sf-sidebar-width': `${semantic.aside.sidebarWidthPx}px` } as CSSProperties)
                : undefined
            }
          >
            {leftSidebarNode}
            {renderResultsSection(section)}
            {rightSidebarNode}
          </div>
        ) : (
          renderResultsSection(section)
        )}
      </section>
    );
  }

  return (
    <div
      className="sf sf--live"
      style={{ ...sfStyle, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
      {...sfAttrs}
    >
      <StorefrontSemanticHeader
        slug={slug ?? ''}
        storeTitle={storeTitle}
        storeInitial={storeInitial}
        storeLogoUrl={configQuery.data?.logoUrl}
        header={semantic.header}
        headerSlot={headerSlot}
        topBarSlot={topBarSlot}
        headerSearchWidget={headerSearchWidget}
        headerNavs={headerNavs}
        topBarNavs={topBarNavs}
        categories={categories}
        categoriesEnabled={categoriesEnabled}
        customersEnabled={customersEnabled}
        wishlistEnabled={wishlistEnabled}
        cartEnabled={cartEnabled}
        hasTopBarExtras={hasTopBarExtras}
        categorySlug={categorySlug}
        searchInput={searchInput}
        filterInputs={filterInputs}
        cartItemCount={cartItemCount}
        wishlistCount={wishlistItems.length}
        customerFirstName={customerFirstName}
        hasCustomerSession={Boolean(customerSession)}
        resolveWidget={resolveWidget}
        onResetCatalog={() => {
          setCategorySlug(null);
          setPage(1);
        }}
        onSelectCategory={(nextSlug) => {
          setCategorySlug(nextSlug);
          setPage(1);
        }}
        onSearchChange={(sid, val) => {
          setActiveSearchId(sid);
          setSearchInput(val);
        }}
        onUpdateFilter={updateFilter}
        onOpenWishlist={openWishlistDrawer}
        onOpenCart={openDrawer}
        tr={trDyn}
      />

      <main
        className="sf-page"
        style={{
          width: '100%',
          flex: 1,
          ...(semantic.main.maxWidthPx
            ? { '--sf-main-max-width': `${semantic.main.maxWidthPx}px` }
            : {}),
          ...(semantic.main.sectionGapPx
            ? { '--sf-main-gap': `${semantic.main.sectionGapPx}px` }
            : {}),
          ...(semantic.main.paddingY
            ? { '--sf-main-py': `${semantic.main.paddingY}px` }
            : {}),
        } as CSSProperties}
      >
        {configQuery.data &&
        modules?.orders !== false &&
        (activeCampaignsQuery.data ?? []).length > 0 ? (
          <StorefrontCampaignBanner
            campaigns={activeCampaignsQuery.data ?? []}
            currency={
              searchData?.products[0]?.currency ??
              featuredProducts[0]?.currency ??
              'AZN'
            }
            trDyn={trDyn}
          />
        ) : null}

        {semantic.main.sections.map((section) => {
          if (!section.enabled || (!section.visibleDesktop && !section.visibleMobile)) {
            return null;
          }
          if (section.type === 'catalog_explorer') {
            return renderCatalogWorkspace(section);
          }
          return (
            <StorefrontMainSection
              key={section.id}
              slug={slug ?? ''}
              block={section}
              theme={configQuery.data?.config.theme}
              banners={banners}
              bannersEnabled={bannersEnabled}
              categories={categories}
              categoriesEnabled={categoriesEnabled}
              activeBrands={activeBrands}
              brandsEnabled={brandsEnabled}
              canSearchByBrand={canSearchByBrand}
              debouncedSearch={debouncedSearch}
              featuredProducts={featuredProducts}
              cartEnabled={cartEnabled}
              support={configQuery.data?.config.support}
              onSelectCategory={(nextSlug) => {
                setCategorySlug(nextSlug);
                setPage(1);
              }}
              onSelectBrand={(brandName) => {
                if (!activeAnySearchWidget) return;
                const isSelected = debouncedSearch.toLowerCase() === brandName.toLowerCase();
                if (isSelected) {
                  setSearchInput('');
                  setDebouncedSearch('');
                } else {
                  setActiveSearchId(activeAnySearchWidget.id);
                  setSearchInput(brandName);
                  setDebouncedSearch(brandName);
                }
                setPage(1);
              }}
              onAddToCart={(pid) => addToCartMutation.mutate(pid)}
              tr={trDyn}
            />
          );
        })}
      </main>

      <StorefrontSemanticFooter
        slug={slug}
        storeTitle={storeTitle}
        footer={semantic.footer}
        navigation={configQuery.data?.config.navigation}
        support={configQuery.data?.config.support}
        tr={trDyn}
      />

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
      {slug ? (
        <ProductQuickViewModal
          slug={slug}
          product={quickViewProduct}
          productCardCfg={productCardCfg}
          cartEnabled={cartEnabled}
          onClose={() => setQuickViewProduct(null)}
          onAddToCart={(pid) => addToCartMutation.mutate(pid)}
          trDyn={trDyn}
        />
      ) : null}
      {slug ? (
        <StorefrontMobileBottomBar
          slug={slug}
          cartItemCount={cartItemCount}
          cartEnabled={cartEnabled}
          customersEnabled={customersEnabled}
          hasAnySidebar={
            filterArch === 'top_drawer'
              ? combinedSideFilterWidgets.length > 0
              : filterArch === 'left_sidebar'
                ? hasAnySidebar
                : false
          }
          onResetHome={() => {
            setCategorySlug(null);
            setSearchInput('');
            setFilterInputs({});
            setPage(1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenFilters={() => {
            if (filterArch !== 'left_sidebar') {
              document
                .getElementById('catalog')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              if (filterArch === 'top_drawer') {
                setFilterDrawerOpen(true);
              }
            } else {
              setFiltersOpen(true);
            }
          }}
          onFocusSearch={() => {
            const input = document.querySelector<HTMLInputElement>('.sf-search__input');
            input?.focus();
            input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
          onOpenCart={openDrawer}
        />
      ) : null}
    </div>
  );
}
