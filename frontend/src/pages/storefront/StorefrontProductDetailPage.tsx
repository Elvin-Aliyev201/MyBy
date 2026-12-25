import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronDown,
  Clock,
  Flame,
  Heart,
  MapPin,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
  ZoomIn,
} from 'lucide-react';
import { toast } from 'sonner';
import { storefrontApi } from '@/api/storefrontApi';
import { ordersApi } from '@/api/ordersApi';
import { variantsApi } from '@/api/variantsApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { useDynamicTranslations } from '@/hooks/useDynamicTranslations';
import { useStorefrontBranding } from '@/hooks/useStorefrontTheme';
import { useStorefrontSeo } from '@/hooks/useStorefrontSeo';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { InstallmentCalculatorCard } from '@/components/storefront/InstallmentCalculatorCard';
import { OneClickOrderModal } from '@/components/storefront/OneClickOrderModal';
import { ProductImageLightbox } from '@/components/storefront/ProductImageLightbox';
import { ProductReviewsSection } from '@/components/storefront/ProductReviewsSection';
import { StorefrontSemanticFooter } from '@/components/storefront/StorefrontSemanticFooter';
import { StorefrontSupportWidget } from '@/components/storefront/StorefrontSupportWidget';
import { StorefrontBrandMark } from '@/components/storefront/StorefrontNavItems';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Skeleton } from '@/components/ui/Skeleton';
import { resolveSemanticLayout } from '@/lib/semanticLayout';
import { recordRecentlyViewed } from '@/lib/recentlyViewed';
import {
  themeConfigToTokens,
  themeDataAttributes,
  themeToCssVars,
} from '@/lib/themeVars';
import {
  extractProblemMessage,
  formatAttributeValue,
  formatCurrency,
  resolveMediaUrl,
} from '@/lib/format';
import type {
  PdpLayoutArchetype,
  SemanticBlockConfig,
  ShippingMethodConfig,
} from '@/types/api';

type ExtendedShippingMethod = ShippingMethodConfig & {
  zone?: string | null;
  cutOffHour?: number | null;
  sameDayEligible?: boolean;
  isPickup?: boolean;
  pickupAddress?: string | null;
};

function getCutOffCountdown(
  cutOffHour: number | null | undefined,
  nowMs: number,
): { hours: number; minutes: number } | null {
  if (typeof cutOffHour !== 'number' || !Number.isFinite(cutOffHour)) return null;
  const hour = Math.floor(cutOffHour);
  if (hour < 0 || hour > 23) return null;
  const now = new Date(nowMs);
  const target = new Date(now);
  target.setHours(hour, 0, 0, 0);
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return null;
  const totalMinutes = Math.ceil(diffMs / 60000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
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

const RIGHT_COLUMN_BLOCK_TYPES = new Set([
  'product_summary',
  'variant_selector',
  'buy_actions',
  'trust_strip',
  'spec_table',
  'usage_guide',
]);

const BELOW_GRID_BLOCK_TYPES = new Set(['reviews_section', 'related_products']);

export function StorefrontProductDetailPage() {
  const { slug, productSlug } = useParams<{ slug: string; productSlug: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const openDrawer = useCartUiStore((s) => s.openDrawer);
  const wishlistBySlug = useWishlistStore((s) => s.bySlug);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);

  const [selectedImage, setSelectedImage] = useState(0);
  const [variantImageOverride, setVariantImageOverride] = useState<string | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [buyActionsInView, setBuyActionsInView] = useState(true);
  const [oneClickOpen, setOneClickOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const buyActionsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [productSlug]);

  useEffect(() => {
    setSelectedImage(0);
    setVariantImageOverride(null);
    setQuantity(1);
    setSelectedVariantId(null);
    setLightboxOpen(false);
    setLightboxIndex(0);
  }, [productSlug]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const configQuery = useQuery({
    queryKey: ['storefront', 'config', slug],
    queryFn: () => storefrontApi.getConfig(slug!),
    enabled: Boolean(slug),
    retry: false,
  });

  const modules = configQuery.data?.config.modules;
  const productsEnabled = Boolean(modules?.products);
  const cartEnabled = Boolean(modules?.cart);
  const wishlistEnabled = Boolean(modules?.wishlist);
  const reviewsEnabled = Boolean(modules?.reviews);
  const variantsEnabled = Boolean(modules?.variants);
  const supportEnabled = Boolean(modules?.support);

  const productQuery = useQuery({
    queryKey: ['storefront', 'product', slug, productSlug],
    queryFn: () => storefrontApi.getProductBySlug(slug!, productSlug!),
    enabled: Boolean(slug && productSlug && productsEnabled),
    retry: false,
  });

  const cartQuery = useQuery({
    queryKey: ['cart', slug],
    queryFn: () => ordersApi.getCart(slug!),
    enabled: Boolean(slug && cartEnabled),
    retry: false,
  });

  const addMutation = useMutation({
    mutationFn: () =>
      ordersApi.addCartItem(slug!, {
        productId: productQuery.data!.id,
        quantity,
        variantId: selectedVariant?.id ?? null,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['cart', slug], updated);
      toast.success(t.storefront.addedToCart);
      openDrawer();
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const product = productQuery.data;

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const base = product.imageUrls.filter(Boolean);
    if (variantImageOverride) {
      return [variantImageOverride, ...base.filter((url) => url !== variantImageOverride)];
    }
    return base;
  }, [product, variantImageOverride]);

  function openLightbox(index: number) {
    if (galleryImages.length === 0) return;
    const clamped = Math.max(0, Math.min(index, galleryImages.length - 1));
    setLightboxIndex(clamped);
    setLightboxOpen(true);
  }

  async function handleShare() {
    if (!product) return;
    const url = window.location.href;
    const title = trDyn(product.title);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(
        tr(locale, 'Link kopyalandı', 'Link copied', 'Ссылка скопирована'),
      );
    } catch {
      toast.error(
        tr(
          locale,
          'Linki kopyalamaq mümkün olmadı',
          'Could not copy link',
          'Не удалось скопировать ссылку',
        ),
      );
    }
  }

  useEffect(() => {
    if (!slug || !product) return;
    recordRecentlyViewed(slug, {
      id: product.id,
      slug: product.slug,
      title: product.title,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      currency: product.currency,
      imageUrl: product.imageUrls[0] ?? null,
    });
  }, [slug, product]);

  const variantsQuery = useQuery({
    queryKey: ['storefront', 'variants', slug, productSlug],
    queryFn: () => variantsApi.getStorefrontVariants(slug!, productSlug!),
    enabled: Boolean(slug && productSlug && variantsEnabled),
    retry: false,
  });

  const activeVariants = (variantsQuery.data ?? []).filter((v) => v.isActive);

  useEffect(() => {
    if (activeVariants.length === 0) {
      if (selectedVariantId !== null) setSelectedVariantId(null);
      return;
    }
    if (!selectedVariantId || !activeVariants.some((v) => v.id === selectedVariantId)) {
      setSelectedVariantId(activeVariants[0].id);
    }
  }, [activeVariants, selectedVariantId]);

  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ?? null;

  const displaySku = selectedVariant?.sku ?? product?.sku ?? '';
  const displayPrice = selectedVariant?.price ?? product?.price ?? 0;
  const displayCompareAtPrice = selectedVariant
    ? selectedVariant.compareAtPrice
    : product?.compareAtPrice;
  const displayStock = selectedVariant
    ? selectedVariant.stockQuantity
    : (product?.stockQuantity ?? 0);

  const wishlistItems = slug ? (wishlistBySlug[slug] ?? []) : [];
  const isWishlisted = product ? wishlistItems.some((item) => item.id === product.id) : false;
  const cartCount = (cartQuery.data?.items ?? []).reduce((s, i) => s + i.quantity, 0);

  const sfTokens = themeConfigToTokens(configQuery.data?.config.theme);
  const sfStyle = themeToCssVars(sfTokens);
  const sfAttrs = themeDataAttributes(sfTokens);
  const storeName = configQuery.data?.storeName ?? slug ?? '';

  useStorefrontBranding(
    configQuery.data?.storeName,
    configQuery.data?.faviconUrl,
    configQuery.data?.logoUrl,
  );

  const semantic = useMemo(
    () => resolveSemanticLayout(configQuery.data?.config, storeName),
    [configQuery.data?.config, storeName],
  );
  const pdpArch: PdpLayoutArchetype = semantic.pdp.layoutVariant ?? 'retail_classic';

  const hasRelatedBlock = semantic.pdp.blocks.some(
    (b) => isBlockVisible(b) && b.type === 'related_products',
  );

  const categoriesQuery = useQuery({
    queryKey: ['storefront', 'categories', slug],
    queryFn: () => storefrontApi.getCategories(slug!),
    enabled: Boolean(slug && productsEnabled),
    retry: false,
  });

  const productCategorySlug = useMemo(() => {
    if (!product?.categoryId || !categoriesQuery.data) return undefined;
    return categoriesQuery.data.find((c) => c.id === product.categoryId)?.slug;
  }, [product?.categoryId, categoriesQuery.data]);

  const relatedQuery = useQuery({
    queryKey: ['storefront', 'related', slug, product?.id, productCategorySlug ?? 'all'],
    queryFn: () =>
      storefrontApi.searchDiscovery(slug!, {
        categorySlug: productCategorySlug,
        page: 1,
        pageSize: 5,
      }),
    enabled: Boolean(slug && product && productsEnabled),
    retry: false,
  });

  useEffect(() => {
    const el = buyActionsRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setBuyActionsInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setBuyActionsInView(entry ? entry.isIntersecting : true);
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product?.id, cartEnabled, wishlistEnabled]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return (relatedQuery.data?.products ?? [])
      .filter((item) => item.id !== product.id)
      .slice(0, 4);
  }, [relatedQuery.data?.products, product]);

  const breadcrumbBlocks = semantic.pdp.blocks.filter(
    (b) => b.type === 'breadcrumb_trail' && isBlockVisible(b),
  );
  const rightColumnBlocks = semantic.pdp.blocks.filter(
    (b) => RIGHT_COLUMN_BLOCK_TYPES.has(b.type) && isBlockVisible(b),
  );
  const belowGridBlocks = semantic.pdp.blocks.filter(
    (b) => BELOW_GRID_BLOCK_TYPES.has(b.type) && isBlockVisible(b),
  );

  const activeShippingMethods = useMemo(
    () =>
      ((configQuery.data?.config.shippingMethods ?? []) as ExtendedShippingMethod[]).filter(
        (m) => m.enabled,
      ),
    [configQuery.data?.config.shippingMethods],
  );

  const shippingZones = useMemo(() => {
    const zones = new Set<string>();
    for (const m of activeShippingMethods) {
      const z = m.zone?.trim();
      if (z) zones.add(z);
    }
    return Array.from(zones);
  }, [activeShippingMethods]);

  useEffect(() => {
    if (shippingZones.length === 0) {
      if (selectedZone !== null) setSelectedZone(null);
      return;
    }
    if (!selectedZone || !shippingZones.includes(selectedZone)) {
      setSelectedZone(shippingZones[0]);
    }
  }, [shippingZones, selectedZone]);

  const visibleShippingMethods = useMemo(() => {
    if (shippingZones.length <= 1 || !selectedZone) return activeShippingMethods;
    return activeShippingMethods.filter((m) => !m.zone?.trim() || m.zone.trim() === selectedZone);
  }, [activeShippingMethods, shippingZones.length, selectedZone]);

  const dynamicTexts = useMemo(() => {
    const list: (string | null | undefined)[] = [];
    const cfg = configQuery.data?.config;

    if (product) {
      list.push(product.title, product.description);
      for (const attr of product.attributes) {
        list.push(attr.displayName);
      }
    }

    for (const v of variantsQuery.data ?? []) {
      if (v.isActive) {
        list.push(v.name);
      }
    }

    for (const b of semantic.pdp.blocks) {
      list.push(b.title, b.subtitle, b.bodyText, b.ctaLabel);
    }

    for (const m of activeShippingMethods) {
      list.push(m.name, m.description, m.estimatedDays, m.zone, m.pickupAddress);
    }

    for (const item of relatedProducts) {
      list.push(item.title);
    }

    for (const nav of cfg?.navigation ?? []) {
      list.push(nav.label);
    }
    list.push(cfg?.support?.workingHours);
    for (const b of semantic.footer.blocks) {
      list.push(b.title, b.subtitle, b.bodyText);
    }
    list.push(semantic.footer.copyrightText);

    return list;
  }, [
    configQuery.data?.config,
    product,
    variantsQuery.data,
    semantic,
    activeShippingMethods,
    relatedProducts,
  ]);

  const { tr: trDyn } = useDynamicTranslations(dynamicTexts, Boolean(configQuery.data));

  const productCategory = useMemo(() => {
    if (!product?.categoryId || !categoriesQuery.data) return undefined;
    return categoriesQuery.data.find((c) => c.id === product.categoryId);
  }, [product?.categoryId, categoriesQuery.data]);

  const seoProductTitle = product ? trDyn(product.title) : '';
  const seoProductDescription = useMemo(() => {
    if (!product?.description) return undefined;
    const text = trDyn(product.description).replace(/\s+/g, ' ').trim();
    return text ? text.slice(0, 160) : undefined;
  }, [product?.description, trDyn]);

  const seoPrimaryImage = useMemo(() => {
    const raw = variantImageOverride ?? product?.imageUrls[0] ?? null;
    return raw ? resolveMediaUrl(raw) : undefined;
  }, [variantImageOverride, product?.imageUrls]);

  const productSeoJsonLd = useMemo<Record<string, unknown>[] | undefined>(() => {
    if (!product || typeof window === 'undefined') return undefined;
    const origin = window.location.origin;
    const currentUrl = window.location.href;
    const storeUrl = slug ? `${origin}/s/${slug}` : origin;
    const absoluteImages = product.imageUrls
      .map((url) => resolveMediaUrl(url))
      .filter(Boolean)
      .map((url) => {
        try {
          return new URL(url, origin).href;
        } catch {
          return url;
        }
      });

    const productSchema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: seoProductTitle,
      ...(seoProductDescription ? { description: seoProductDescription } : {}),
      ...(displaySku ? { sku: displaySku } : {}),
      ...(absoluteImages.length > 0 ? { image: absoluteImages } : {}),
      offers: {
        '@type': 'Offer',
        price: displayPrice,
        priceCurrency: product.currency,
        availability:
          displayStock > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
        url: currentUrl,
      },
    };

    const breadcrumbItems: Record<string, unknown>[] = [
      {
        '@type': 'ListItem',
        position: 1,
        name: storeName,
        item: storeUrl,
      },
    ];
    if (productCategory) {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: trDyn(productCategory.displayName),
        item: `${storeUrl}?category=${encodeURIComponent(productCategory.slug)}`,
      });
    }
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: breadcrumbItems.length + 1,
      name: seoProductTitle,
      item: currentUrl,
    });

    const breadcrumbSchema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    };

    return [productSchema, breadcrumbSchema];
  }, [
    product,
    slug,
    storeName,
    productCategory,
    seoProductTitle,
    seoProductDescription,
    displaySku,
    displayPrice,
    displayStock,
    trDyn,
  ]);

  useStorefrontSeo({
    title: product && seoProductTitle ? `${seoProductTitle} | ${storeName}` : storeName || undefined,
    description: seoProductDescription,
    image: seoPrimaryImage,
    type: product ? 'product' : 'website',
    jsonLd: productSeoJsonLd,
  });

  function renderGallery() {
    if (!product) return null;
    const galleryLayout = semantic.pdp.galleryLayout;
    const images = product.imageUrls;
    const productTitle = trDyn(product.title);

    const activeGalleryUrl = variantImageOverride ?? images[selectedImage] ?? null;
    const activeLightboxIndex = variantImageOverride ? 0 : selectedImage;
    const zoomAriaLabel = tr(
      locale,
      'Şəkli tam ekranda aç',
      'Open image fullscreen',
      'Открыть изображение на весь экран',
    );

    if (pdpArch === 'luxury_sticky_stack') {
      const stackImages = galleryImages.length > 0 ? galleryImages : [null];
      const totalCount = stackImages.length;

      return (
        <div
          className="sf-pdp-luxury-stack"
          aria-label={tr(locale, 'Məhsul qalereyası', 'Product gallery', 'Галерея товара')}
        >
          {stackImages.map((url, idx) => (
            <figure
              key={url ?? `empty-${idx}`}
              className={`sf-pdp-luxury-stack__item${url ? '' : ' sf-pdp-luxury-stack__item--empty'}`}
            >
              {url ? (
                <button
                  type="button"
                  onClick={() => openLightbox(idx)}
                  className="sf-pdp-gallery-trigger"
                  aria-label={zoomAriaLabel}
                >
                  <img
                    src={resolveMediaUrl(url)}
                    alt={idx === 0 ? productTitle : `${productTitle} ${idx + 1}`}
                    className="sf-pdp-luxury-stack__img"
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                  <span className="sf-pdp-zoom-badge" aria-hidden="true">
                    <ZoomIn className="w-4 h-4" />
                  </span>
                </button>
              ) : (
                <div className="sf-visual sf-pdp-luxury-stack__placeholder">
                  <Package className="sf-visual__icon" aria-hidden />
                  <span className="text-[13px] font-medium text-[var(--sf-text-muted)]">
                    {tr(locale, 'Şəkil yoxdur', 'No image available', 'Изображение отсутствует')}
                  </span>
                </div>
              )}
              {totalCount > 1 && url ? (
                <figcaption className="sf-pdp-luxury-stack__index tabular-nums">
                  {String(idx + 1).padStart(2, '0')} / {String(totalCount).padStart(2, '0')}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      );
    }

    if (galleryLayout === 'stack') {
      const displayImages = galleryImages.length > 0 ? galleryImages : [null];
      return (
        <div className="flex flex-col gap-4">
          {displayImages.map((url, idx) => (
            <div key={url ?? `empty-${idx}`} className="sf-card">
              <div className="sf-card__media relative flex items-center justify-center p-6 bg-[var(--sf-surface-muted)]">
                {url ? (
                  <button
                    type="button"
                    onClick={() => openLightbox(idx)}
                    className="sf-pdp-gallery-trigger"
                    aria-label={zoomAriaLabel}
                  >
                    <img
                      src={resolveMediaUrl(url)}
                      alt={idx === 0 ? productTitle : `${productTitle} ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                    <span className="sf-pdp-zoom-badge" aria-hidden="true">
                      <ZoomIn className="w-4 h-4" />
                    </span>
                  </button>
                ) : (
                  <div className="sf-visual">
                    <Package className="sf-visual__icon" aria-hidden />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (galleryLayout === 'thumbnails_left') {
      return (
        <div className="flex flex-col sm:flex-row gap-3 items-start">
          {images.length > 1 ? (
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-visible order-2 sm:order-1 sm:w-20 shrink-0 w-full">
              {images.map((url, idx) => {
                const isActive = !variantImageOverride && selectedImage === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setVariantImageOverride(null);
                      setSelectedImage(idx);
                    }}
                    className={`w-16 h-16 sm:w-20 sm:h-20 p-1.5 border rounded-[var(--sf-radius-control)] bg-[var(--sf-surface)] transition-colors shrink-0 ${
                      isActive
                        ? 'border-[var(--sf-primary)] ring-2 ring-[var(--sf-primary-soft)]'
                        : 'border-[var(--sf-border)] hover:border-[var(--sf-text-muted)]'
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(url)}
                      alt=""
                      className="w-full h-full object-contain"
                    />
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="sf-card flex-1 min-w-0 w-full order-1 sm:order-2">
            <div className="sf-card__media relative flex items-center justify-center p-6 bg-[var(--sf-surface-muted)]">
              {activeGalleryUrl ? (
                <button
                  type="button"
                  onClick={() => openLightbox(activeLightboxIndex)}
                  className="sf-pdp-gallery-trigger"
                  aria-label={zoomAriaLabel}
                >
                  <img
                    src={resolveMediaUrl(activeGalleryUrl)}
                    alt={productTitle}
                    className="w-full h-full object-contain"
                  />
                  <span className="sf-pdp-zoom-badge" aria-hidden="true">
                    <ZoomIn className="w-4 h-4" />
                  </span>
                </button>
              ) : (
                <div className="sf-visual">
                  <Package className="sf-visual__icon" aria-hidden />
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3">
        <div className="sf-card">
          <div className="sf-card__media relative flex items-center justify-center p-6 bg-[var(--sf-surface-muted)]">
            {activeGalleryUrl ? (
              <button
                type="button"
                onClick={() => openLightbox(activeLightboxIndex)}
                className="sf-pdp-gallery-trigger"
                aria-label={zoomAriaLabel}
              >
                <img
                  src={resolveMediaUrl(activeGalleryUrl)}
                  alt={productTitle}
                  className="w-full h-full object-contain"
                />
                <span className="sf-pdp-zoom-badge" aria-hidden="true">
                  <ZoomIn className="w-4 h-4" />
                </span>
              </button>
            ) : (
              <div className="sf-visual">
                <Package className="sf-visual__icon" aria-hidden />
              </div>
            )}
          </div>
        </div>

        {images.length > 1 ? (
          <div className="flex flex-wrap gap-2.5">
            {images.map((url, idx) => {
              const isActive = !variantImageOverride && selectedImage === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setVariantImageOverride(null);
                    setSelectedImage(idx);
                  }}
                  className={`w-16 h-16 p-1.5 border rounded-[var(--sf-radius-control)] bg-[var(--sf-surface)] transition-colors ${
                    isActive
                      ? 'border-[var(--sf-primary)] ring-2 ring-[var(--sf-primary-soft)]'
                      : 'border-[var(--sf-border)] hover:border-[var(--sf-text-muted)]'
                  }`}
                >
                  <img
                    src={resolveMediaUrl(url)}
                    alt=""
                    className="w-full h-full object-contain"
                  />
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  }

  function renderRightColumnBlock(block: SemanticBlockConfig) {
    if (!product) return null;
    const visClass = blockVisibilityClass(block);

    switch (block.type) {
      case 'product_summary': {
        const hasDiscount = Boolean(
          displayCompareAtPrice && displayCompareAtPrice > displayPrice,
        );
        const discountPct =
          hasDiscount && displayCompareAtPrice
            ? Math.round(
                ((displayCompareAtPrice - displayPrice) / displayCompareAtPrice) * 100,
              )
            : 0;

        return (
          <section
            key={block.id}
            className={`sf-card p-6 gap-2.5 ${visClass}`.trim()}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[12px] text-[var(--sf-text-muted)] tabular-nums">
                {displaySku}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {displayStock > 0 && displayStock <= 5 ? (
                  <span className="sf-pdp-urgency">
                    <Flame className="w-3.5 h-3.5" aria-hidden />
                    <span>
                      {tr(
                        locale,
                        `Yalnız ${displayStock} ədəd qalıb`,
                        `Only ${displayStock} left`,
                        `Осталось ${displayStock} шт.`,
                      )}
                    </span>
                  </span>
                ) : null}
                <span className={`sf-flag ${displayStock > 0 ? '' : 'sf-flag--sale'}`}>
                  {displayStock > 0
                    ? `${t.statuses.inStock} (${displayStock})`
                    : t.statuses.outOfStock}
                </span>
              </div>
            </div>
            <h1 className="text-[28px] font-bold tracking-[-0.025em] leading-[1.15]">
              {trDyn(product.title)}
            </h1>
            <div className="sf-price pt-1">
              <span className="sf-price__now text-[24px] tabular-nums">
                {formatCurrency(displayPrice, product.currency)}
              </span>
              {hasDiscount && displayCompareAtPrice ? (
                <>
                  <span className="sf-price__was line-through tabular-nums">
                    {formatCurrency(displayCompareAtPrice, product.currency)}
                  </span>
                  {discountPct > 0 ? (
                    <span className="sf-flag sf-flag--sale">-{discountPct}%</span>
                  ) : null}
                </>
              ) : null}
            </div>
            <InstallmentCalculatorCard
              price={displayPrice}
              currency={product.currency}
              defaultMonths={configQuery.data?.config.theme?.productCard?.installmentMonths ?? 12}
            />
            {product.description ? (
              <p className="text-[14px] text-[var(--sf-text-muted)] leading-relaxed pt-1">
                {trDyn(product.description)}
              </p>
            ) : null}
          </section>
        );
      }

      case 'variant_selector': {
        if (!variantsEnabled || activeVariants.length === 0) return null;
        const hasSwatches = activeVariants.some((v) => Boolean(v.swatchHex?.trim()));
        return (
          <section
            key={block.id}
            className={`sf-card p-5 gap-3 ${visClass}`.trim()}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sf-text-muted)]">
                {block.title?.trim()
                  ? trDyn(block.title)
                  : tr(locale, 'Variant Seçimi', 'Select Variant', 'Выбор варианта')}
              </span>
              {selectedVariant ? (
                <span className="text-[12px] font-medium text-[var(--sf-text)]">
                  {trDyn(selectedVariant.name)}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {activeVariants.map((variant) => {
                const isSelected = selectedVariant?.id === variant.id;
                const outOfStock = variant.stockQuantity <= 0;
                const swatch = variant.swatchHex?.trim();

                const handleSelect = () => {
                  setSelectedVariantId(variant.id);
                  setQuantity((q) =>
                    Math.min(q, Math.max(1, variant.stockQuantity)),
                  );
                  if (variant.imageUrl?.trim()) {
                    setVariantImageOverride(variant.imageUrl.trim());
                  } else {
                    setVariantImageOverride(null);
                  }
                };

                if (hasSwatches && swatch) {
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={handleSelect}
                      title={variant.name || variant.sku}
                      aria-label={variant.name || variant.sku}
                      aria-pressed={isSelected}
                      className={`sf-pdp-swatch ${isSelected ? 'is-active' : ''} ${
                        outOfStock ? 'opacity-45' : ''
                      }`}
                      style={{ backgroundColor: swatch }}
                    />
                  );
                }

                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={handleSelect}
                    title={variant.name || variant.sku}
                    className={`sf-pill inline-flex items-center gap-2 ${
                      isSelected ? 'is-active' : ''
                    } ${outOfStock ? 'opacity-55' : ''}`}
                  >
                    <span>{trDyn(variant.name)}</span>
                    <span className="opacity-80 tabular-nums">
                      {formatCurrency(variant.price, product.currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      }

      case 'buy_actions': {
        return (
          <section
            key={block.id}
            ref={buyActionsRef}
            className={`sf-card p-5 gap-3 ${visClass}`.trim()}
          >
            <div className="flex flex-wrap items-center gap-3">
              {cartEnabled ? (
                <>
                  <div className="inline-flex items-center h-12 border border-[var(--sf-border)] rounded-[var(--sf-radius-control)] bg-[var(--sf-surface)]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-10 h-full flex items-center justify-center text-[var(--sf-text)] hover:bg-[var(--sf-surface-muted)] transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-[14px] font-semibold tabular-nums text-[var(--sf-text)]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(Math.max(1, displayStock), q + 1))
                      }
                      className="w-10 h-full flex items-center justify-center text-[var(--sf-text)] hover:bg-[var(--sf-surface-muted)] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={
                      displayStock <= 0 ||
                      addMutation.isPending ||
                      (variantsEnabled && variantsQuery.isLoading)
                    }
                    onClick={() => addMutation.mutate()}
                    className="sf-btn sf-btn--primary sf-btn--lg flex-1"
                  >
                    {addMutation.isPending
                      ? t.storefront.adding
                      : block.ctaLabel?.trim()
                        ? trDyn(block.ctaLabel)
                        : t.storefront.addToCart}
                  </button>

                  <button
                    type="button"
                    disabled={
                      displayStock <= 0 ||
                      (variantsEnabled && variantsQuery.isLoading)
                    }
                    onClick={() => setOneClickOpen(true)}
                    className="sf-btn sf-btn--outline sf-btn--lg"
                  >
                    <Zap className="w-4 h-4" aria-hidden />
                    <span>
                      {tr(locale, '1 kliklə sifariş', '1-Click Order', 'Заказ в 1 клик')}
                    </span>
                  </button>
                </>
              ) : null}

              {wishlistEnabled && slug ? (
                <button
                  type="button"
                  onClick={() =>
                    toggleWishlist(slug, {
                      id: product.id,
                      slug: product.slug,
                      title: product.title,
                      price: displayPrice,
                      currency: product.currency,
                      imageUrl: product.imageUrls[0] ?? null,
                    })
                  }
                  className={`sf-btn sf-btn--outline sf-btn--lg ${
                    isWishlisted
                      ? 'border-[var(--sf-primary)] bg-[var(--sf-primary-soft)] text-[var(--sf-primary)]'
                      : ''
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                  <span>
                    {isWishlisted
                      ? tr(locale, 'Çıxar', 'Remove', 'Удалить')
                      : tr(locale, 'Sevimlilərə at', 'Wishlist', 'В избранное')}
                  </span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={handleShare}
                className="sf-btn sf-btn--outline sf-btn--lg"
                aria-label={tr(locale, 'Məhsulu paylaş', 'Share product', 'Поделиться товаром')}
              >
                <Share2 className="w-4 h-4" aria-hidden />
                <span>{tr(locale, 'Paylaş', 'Share', 'Поделиться')}</span>
              </button>
            </div>
          </section>
        );
      }

      case 'trust_strip': {
        const headline = block.title?.trim()
          ? trDyn(block.title)
          : tr(
              locale,
              'Sürətli çatdırılma · Rəsmi zəmanət · Asan geri qaytarma',
              'Fast delivery · Official warranty · Easy returns',
              'Быстрая доставка · Официальная гарантия · Лёгкий возврат',
            );
        return (
          <section
            key={block.id}
            className={`sf-pdp-delivery ${visClass}`.trim()}
          >
            <div className="flex items-start gap-2.5 text-[13px] font-medium text-[var(--sf-text)]">
              <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-[var(--sf-primary)]" />
              <span>{headline}</span>
            </div>
            {shippingZones.length > 1 ? (
              <div className="sf-pdp-delivery__zones">
                {shippingZones.map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setSelectedZone(zone)}
                    className={`sf-pdp-delivery__zone-btn ${
                      selectedZone === zone ? 'is-active' : ''
                    }`}
                  >
                    {trDyn(zone)}
                  </button>
                ))}
              </div>
            ) : null}
            {visibleShippingMethods.length > 0 ? (
              <div className="flex flex-col gap-2 pt-2 border-t border-[var(--sf-border)]">
                {visibleShippingMethods.map((method) => {
                  const countdown = getCutOffCountdown(method.cutOffHour, nowMs);
                  const isFree = method.price === 0;
                  return (
                    <div key={method.id} className="sf-pdp-delivery__row">
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-start gap-1.5 min-w-0">
                          {method.isPickup ? (
                            <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--sf-primary)]" />
                          ) : (
                            <Truck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--sf-text-muted)]" />
                          )}
                          <span className="min-w-0">
                            <span className="font-medium text-[var(--sf-text)]">
                              {trDyn(method.name)}
                            </span>
                            {method.estimatedDays ? (
                              <span className="text-[var(--sf-text-muted)] ml-1.5">
                                ({trDyn(method.estimatedDays)})
                              </span>
                            ) : null}
                            {method.freeOverAmount && method.freeOverAmount > 0 && !isFree ? (
                              <span className="block text-[11px] text-[var(--sf-text-muted)]">
                                {tr(
                                  locale,
                                  `${formatCurrency(method.freeOverAmount, product.currency)} üzəri pulsuz`,
                                  `Free over ${formatCurrency(method.freeOverAmount, product.currency)}`,
                                  `Бесплатно от ${formatCurrency(method.freeOverAmount, product.currency)}`,
                                )}
                              </span>
                            ) : null}
                            {method.isPickup && method.pickupAddress ? (
                              <span className="block text-[11px] text-[var(--sf-text-muted)]">
                                {trDyn(method.pickupAddress)}
                              </span>
                            ) : null}
                          </span>
                        </span>
                        <span className="font-semibold text-[var(--sf-text)] tabular-nums shrink-0">
                          {isFree
                            ? tr(locale, 'Pulsuz', 'Free', 'Бесплатно')
                            : formatCurrency(method.price, product.currency)}
                        </span>
                      </div>
                      {countdown ? (
                        <div className="sf-pdp-delivery__cutoff">
                          <Clock className="w-3 h-3 shrink-0" aria-hidden />
                          <span>
                            {tr(
                              locale,
                              `${countdown.hours} saat ${countdown.minutes} dəq ərzində sifariş verin — bu gün göndərilir`,
                              `Order within ${countdown.hours}h ${countdown.minutes}m — ships today`,
                              `Закажите в течение ${countdown.hours} ч ${countdown.minutes} мин — отправим сегодня`,
                            )}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : block.subtitle?.trim() ? (
              <p className="text-[12px] text-[var(--sf-text-muted)] pl-6">
                {trDyn(block.subtitle.trim())}
              </p>
            ) : null}

            <details className="pt-2 mt-1 border-t border-[var(--sf-border)] group">
              <summary className="flex items-center justify-between gap-2 cursor-pointer list-none text-[12px] font-semibold text-[var(--sf-text)]">
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5 text-[var(--sf-text-muted)]" />
                  {tr(
                    locale,
                    'Çatdırılma və Qaytarma şərtləri',
                    'Delivery & Returns',
                    'Доставка и возврат',
                  )}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--sf-text-muted)] transition-transform group-open:rotate-180" />
              </summary>
              <p className="text-[12px] text-[var(--sf-text-muted)] leading-relaxed pt-2">
                {tr(
                  locale,
                  'İstifadə olunmamış məhsullar 14 gün ərzində orijinal qablaşdırmada qaytarıla və ya dəyişdirilə bilər.',
                  'Unused items can be returned or exchanged within 14 days in original packaging.',
                  'Неиспользованные товары можно вернуть или обменять в течение 14 дней в оригинальной упаковке.',
                )}
              </p>
            </details>
          </section>
        );
      }

      case 'spec_table': {
        if (product.attributes.length === 0) return null;
        return (
          <details
            key={block.id}
            open
            className={`sf-card p-6 group ${visClass}`.trim()}
          >
            <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-[16px] font-bold text-[var(--sf-text)]">
              <span>
                {block.title?.trim() ? trDyn(block.title) : t.storefront.specifications}
              </span>
              <ChevronDown className="w-4 h-4 text-[var(--sf-text-muted)] transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-3 border-t border-[var(--sf-border)] divide-y divide-[var(--sf-border)]">
              {product.attributes.map((attr) => (
                <div
                  key={attr.key}
                  className="py-2.5 flex items-center justify-between gap-4"
                >
                  <span className="text-[13px] text-[var(--sf-text-muted)]">
                    {trDyn(attr.displayName)}
                  </span>
                  <span className="text-[13px] font-medium text-[var(--sf-text)] text-right tabular-nums">
                    {formatAttributeValue(attr)}
                  </span>
                </div>
              ))}
            </div>
          </details>
        );
      }

      case 'usage_guide': {
        const body = block.bodyText?.trim()
          ? trDyn(block.bodyText)
          : block.subtitle?.trim()
            ? trDyn(block.subtitle)
            : tr(
                locale,
                'Məhsulun uzunömürlü olması üçün qablaşdırmadakı tövsiyələrə əməl edin.',
                'Follow packaging care guidelines and store in a dry place.',
                'Следуйте рекомендациям по уходу на упаковке и храните в сухом месте.',
              );
        return (
          <details
            key={block.id}
            className={`sf-card p-5 group ${visClass}`.trim()}
          >
            <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-[15px] font-semibold text-[var(--sf-text)]">
              <span>
                {block.title?.trim()
                  ? trDyn(block.title)
                  : tr(
                      locale,
                      'İstifadə və Qulluq Bələdçisi',
                      'Usage & Care Guide',
                      'Инструкция по уходу и использованию',
                    )}
              </span>
              <ChevronDown className="w-4 h-4 text-[var(--sf-text-muted)] transition-transform group-open:rotate-180" />
            </summary>
            <p className="text-[13px] text-[var(--sf-text-muted)] leading-relaxed pt-3 mt-3 border-t border-[var(--sf-border)] whitespace-pre-line">
              {body}
            </p>
          </details>
        );
      }

      default:
        return null;
    }
  }

  function renderBelowGridBlock(block: SemanticBlockConfig) {
    if (!product || !slug || !productSlug) return null;
    const visClass = blockVisibilityClass(block);

    if (block.type === 'reviews_section') {
      if (!reviewsEnabled) return null;
      return (
        <div
          key={block.id}
          className={`pt-4 border-t border-[var(--sf-border)] ${visClass}`.trim()}
        >
          <ProductReviewsSection slug={slug} productSlug={productSlug} />
        </div>
      );
    }

    if (block.type === 'related_products') {
      return renderRelatedSection(block.id, block.title, visClass);
    }

    return null;
  }

  function renderRelatedSection(
    key: string,
    title?: string | null,
    visClass = '',
  ) {
    if (!product || !slug || !productsEnabled || relatedProducts.length === 0) return null;
    return (
      <section
        key={key}
        className={`sf-pdp-related ${visClass}`.trim()}
      >
        <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--sf-text)]">
          {title?.trim()
            ? trDyn(title)
            : tr(locale, 'Oxşar məhsullar', 'Related products', 'Похожие товары')}
        </h2>
        <div className="sf-pdp-related__grid">
          {relatedProducts.map((item) => {
            const itemTitle = trDyn(item.title);
            const itemDiscount = Boolean(
              item.compareAtPrice && item.compareAtPrice > item.price,
            );
            return (
              <Link
                key={item.id}
                to={`/s/${slug}/p/${item.slug}`}
                className="sf-card group"
              >
                <div className="sf-card__media flex items-center justify-center p-4 bg-[var(--sf-surface-muted)]">
                  {item.imageUrls[0] ? (
                    <img
                      src={resolveMediaUrl(item.imageUrls[0])}
                      alt={itemTitle}
                      className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="sf-visual">
                      <Package className="sf-visual__icon" aria-hidden />
                    </div>
                  )}
                </div>
                <div className="sf-card__body">
                  <h3 className="sf-card__title line-clamp-2 text-[var(--sf-text)]">
                    {itemTitle}
                  </h3>
                  <div className="sf-price mt-auto pt-1">
                    <span className="sf-price__now text-[16px] tabular-nums">
                      {formatCurrency(item.price, item.currency)}
                    </span>
                    {itemDiscount && item.compareAtPrice ? (
                      <span className="sf-price__was line-through tabular-nums">
                        {formatCurrency(item.compareAtPrice, item.currency)}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div
      className="sf sf--live min-h-screen flex flex-col"
      style={sfStyle}
      {...sfAttrs}
    >
      <header
        className="sf-header"
        style={{
          ...(semantic.header.heightPx
            ? {
                '--sf-header-height': `${semantic.header.heightPx}px`,
                '--sf-header-py':
                  semantic.header.heightPx <= 58 ? '6px' : semantic.header.heightPx >= 92 ? '18px' : '12px',
              }
            : {}),
          ...(semantic.header.maxWidthPx
            ? { '--sf-header-max-width': `${semantic.header.maxWidthPx}px` }
            : {}),
          ...(semantic.header.paddingX
            ? { '--sf-header-px': `${semantic.header.paddingX}px` }
            : {}),
        } as CSSProperties}
      >
        <div className="sf-header__bar">
          <Link to={`/s/${slug}`} className="sf-brand">
            <StorefrontBrandMark name={storeName} logoUrl={configQuery.data?.logoUrl} />
            <span className="sf-brand__name">{storeName}</span>
          </Link>

          <div className="sf-header__actions ml-auto">
            <LanguageSwitcher />
            {cartEnabled ? (
              <button
                type="button"
                onClick={openDrawer}
                className="sf-btn sf-btn--primary sf-cart-btn"
              >
                <ShoppingBag aria-hidden />
                <span className="sf-cart-btn__label">{t.cart.title}</span>
                <span className="sf-cart-btn__count tabular-nums">{cartCount}</span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main
        className="sf-page flex-1 w-full"
        style={
          semantic.pdp.maxWidthPx
            ? ({ '--sf-main-max-width': `${semantic.pdp.maxWidthPx}px` } as CSSProperties)
            : undefined
        }
      >
        {breadcrumbBlocks.map((block) => (
          <nav
            key={block.id}
            aria-label="Breadcrumb"
            className={blockVisibilityClass(block)}
          >
            <Link
              to={`/s/${slug}`}
              className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{block.title?.trim() ? trDyn(block.title) : t.storefront.backToCatalog}</span>
            </Link>
          </nav>
        ))}

        {configQuery.isLoading || (productsEnabled && productQuery.isLoading) ? (
          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start"
            aria-busy="true"
            aria-label={tr(locale, 'Məhsul yüklənir', 'Loading product', 'Загрузка товара')}
          >
            <div className="lg:col-span-7 flex flex-col gap-3">
              <div className="sf-card p-6">
                <Skeleton className="w-full rounded-[var(--sf-radius-control)]" height={420} />
              </div>
              <div className="flex gap-2.5">
                {[0, 1, 2, 3].map((idx) => (
                  <Skeleton
                    key={idx}
                    width={64}
                    height={64}
                    className="rounded-[var(--sf-radius-control)] shrink-0"
                  />
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="sf-card p-6 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <Skeleton width={96} height={14} />
                  <Skeleton width={110} height={22} className="rounded-full" />
                </div>
                <Skeleton width="90%" height={28} />
                <Skeleton width="62%" height={28} />
                <div className="flex items-center gap-3 pt-1">
                  <Skeleton width={120} height={30} />
                  <Skeleton width={76} height={18} />
                </div>
                <Skeleton width="100%" height={44} className="rounded-[var(--sf-radius-control)]" />
                <div className="flex flex-col gap-2 pt-1">
                  <Skeleton width="100%" height={14} />
                  <Skeleton width="84%" height={14} />
                </div>
              </div>

              <div className="sf-card p-5 flex flex-wrap items-center gap-3">
                <Skeleton width={120} height={48} className="rounded-[var(--sf-radius-control)]" />
                <Skeleton height={48} className="flex-1 min-w-[160px] rounded-[var(--sf-radius-button)]" />
                <Skeleton width={48} height={48} className="rounded-[var(--sf-radius-button)]" />
              </div>

              <div className="sf-card p-6 flex flex-col gap-3">
                <Skeleton width={160} height={18} />
                <div className="flex flex-col gap-2.5 pt-2 border-t border-[var(--sf-border)]">
                  {[0, 1, 2, 3].map((idx) => (
                    <div key={idx} className="flex items-center justify-between gap-4">
                      <Skeleton width="38%" height={14} />
                      <Skeleton width="42%" height={14} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : configQuery.data && modules?.products === false ? (
          <div className="sf-empty">
            <Package aria-hidden />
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
            <Link to={`/s/${slug}`} className="sf-btn sf-btn--primary">
              {t.storefront.backToCatalog}
            </Link>
          </div>
        ) : !product ? (
          <div className="sf-empty">
            <Package aria-hidden />
            <h3>{t.storefront.productNotFound}</h3>
            <Link to={`/s/${slug}`} className="sf-btn sf-btn--primary">
              {t.storefront.backToCatalog}
            </Link>
          </div>
        ) : (
          <>
            <div
              className="sf-pdp-split"
              data-sf-pdp-arch={pdpArch}
              style={
                semantic.pdp.galleryWidthPercent
                  ? ({ '--sf-pdp-gallery-pct': `${semantic.pdp.galleryWidthPercent}%` } as CSSProperties)
                  : undefined
              }
            >
              {renderGallery()}

              <div className="sf-pdp-buy-col flex flex-col gap-4">
                {rightColumnBlocks.map((block) => renderRightColumnBlock(block))}
              </div>
            </div>

            {belowGridBlocks.map((block) => renderBelowGridBlock(block))}
            {!hasRelatedBlock ? renderRelatedSection('related-products-auto') : null}
          </>
        )}
      </main>

      {cartEnabled && product && !buyActionsInView ? (
        <div className="sf-pdp-sticky-bar" role="region" aria-label={trDyn(product.title)}>
          <div className="sf-pdp-sticky-bar__inner">
            <div className="sf-pdp-sticky-bar__product">
              {variantImageOverride || product.imageUrls[0] ? (
                <img
                  src={resolveMediaUrl(variantImageOverride ?? product.imageUrls[0])}
                  alt={trDyn(product.title)}
                  className="sf-pdp-sticky-bar__thumb"
                />
              ) : (
                <div className="sf-pdp-sticky-bar__thumb sf-visual">
                  <Package className="w-5 h-5" aria-hidden />
                </div>
              )}
              <div className="min-w-0">
                <div className="sf-pdp-sticky-bar__title">{trDyn(product.title)}</div>
                <div className="sf-pdp-sticky-bar__price tabular-nums">
                  {formatCurrency(displayPrice, product.currency)}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={
                displayStock <= 0 ||
                addMutation.isPending ||
                (variantsEnabled && variantsQuery.isLoading)
              }
              onClick={() => addMutation.mutate()}
              className="sf-btn sf-btn--primary shrink-0"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden />
              <span>{addMutation.isPending ? t.storefront.adding : t.storefront.addToCart}</span>
            </button>
          </div>
        </div>
      ) : null}

      <StorefrontSemanticFooter
        slug={slug}
        storeTitle={storeName}
        footer={semantic.footer}
        navigation={configQuery.data?.config.navigation}
        support={configQuery.data?.config.support}
        tr={trDyn}
      />

      {slug && cartEnabled ? <CartDrawer slug={slug} storeName={storeName} /> : null}
      {slug && product && cartEnabled ? (
        <OneClickOrderModal
          open={oneClickOpen}
          onClose={() => setOneClickOpen(false)}
          slug={slug}
          productId={product.id}
          productTitle={trDyn(product.title)}
          variantId={selectedVariant?.id ?? null}
          variantName={selectedVariant ? trDyn(selectedVariant.name) : null}
          quantity={quantity}
          unitPrice={displayPrice}
          currency={product.currency}
          imageUrl={variantImageOverride ?? product.imageUrls[0] ?? null}
        />
      ) : null}
      {product && galleryImages.length > 0 ? (
        <ProductImageLightbox
          open={lightboxOpen}
          images={galleryImages}
          initialIndex={lightboxIndex}
          alt={trDyn(product.title)}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={(idx) => {
            setLightboxIndex(idx);
            if (!variantImageOverride && idx < product.imageUrls.length) {
              setSelectedImage(idx);
            }
          }}
        />
      ) : null}
      {supportEnabled ? (
        <StorefrontSupportWidget support={configQuery.data?.config.support} />
      ) : null}
    </div>
  );
}
