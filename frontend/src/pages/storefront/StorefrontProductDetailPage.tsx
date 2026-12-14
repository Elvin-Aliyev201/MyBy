import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronDown,
  Heart,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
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
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { ProductReviewsSection } from '@/components/storefront/ProductReviewsSection';
import { StorefrontSemanticFooter } from '@/components/storefront/StorefrontSemanticFooter';
import { StorefrontSupportWidget } from '@/components/storefront/StorefrontSupportWidget';
import { StorefrontBrandMark } from '@/components/storefront/StorefrontNavItems';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { resolveSemanticLayout } from '@/lib/semanticLayout';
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
import type { SemanticBlockConfig } from '@/types/api';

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
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    setSelectedVariantId(null);
  }, [productSlug]);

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

  const hasRelatedBlock = semantic.pdp.blocks.some(
    (b) => isBlockVisible(b) && b.type === 'related_products',
  );

  const relatedQuery = useQuery({
    queryKey: ['storefront', 'related', slug, product?.id],
    queryFn: () => storefrontApi.searchDiscovery(slug!, { page: 1, pageSize: 5 }),
    enabled: Boolean(slug && product && productsEnabled && hasRelatedBlock),
    retry: false,
  });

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
    () => (configQuery.data?.config.shippingMethods ?? []).filter((m) => m.enabled),
    [configQuery.data?.config.shippingMethods],
  );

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
      list.push(m.name, m.description, m.estimatedDays);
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

  function renderGallery() {
    if (!product) return null;
    const galleryLayout = semantic.pdp.galleryLayout;
    const images = product.imageUrls;
    const productTitle = trDyn(product.title);

    if (galleryLayout === 'stack') {
      const displayImages = images.length > 0 ? images : [null];
      return (
        <div className="flex flex-col gap-4">
          {displayImages.map((url, idx) => (
            <div key={url ?? `empty-${idx}`} className="sf-card">
              <div className="sf-card__media flex items-center justify-center p-6 bg-[var(--sf-surface-muted)]">
                {url ? (
                  <img
                    src={resolveMediaUrl(url)}
                    alt={idx === 0 ? productTitle : `${productTitle} ${idx + 1}`}
                    className="w-full h-full object-contain"
                  />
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
              {images.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 p-1.5 border rounded-[var(--sf-radius-control)] bg-[var(--sf-surface)] transition-colors shrink-0 ${
                    selectedImage === idx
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
              ))}
            </div>
          ) : null}

          <div className="sf-card flex-1 min-w-0 w-full order-1 sm:order-2">
            <div className="sf-card__media flex items-center justify-center p-6 bg-[var(--sf-surface-muted)]">
              {images[selectedImage] ? (
                <img
                  src={resolveMediaUrl(images[selectedImage])}
                  alt={productTitle}
                  className="w-full h-full object-contain"
                />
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
          <div className="sf-card__media flex items-center justify-center p-6 bg-[var(--sf-surface-muted)]">
            {images[selectedImage] ? (
              <img
                src={resolveMediaUrl(images[selectedImage])}
                alt={productTitle}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="sf-visual">
                <Package className="sf-visual__icon" aria-hidden />
              </div>
            )}
          </div>
        </div>

        {images.length > 1 ? (
          <div className="flex flex-wrap gap-2.5">
            {images.map((url, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedImage(idx)}
                className={`w-16 h-16 p-1.5 border rounded-[var(--sf-radius-control)] bg-[var(--sf-surface)] transition-colors ${
                  selectedImage === idx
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
            ))}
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
              <span className={`sf-flag ${displayStock > 0 ? '' : 'sf-flag--sale'}`}>
                {displayStock > 0
                  ? `${t.statuses.inStock} (${displayStock})`
                  : t.statuses.outOfStock}
              </span>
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
        return (
          <section
            key={block.id}
            className={`sf-card p-5 gap-2.5 ${visClass}`.trim()}
          >
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sf-text-muted)]">
              {block.title?.trim()
                ? trDyn(block.title)
                : tr(locale, 'Variant Seçimi', 'Select Variant', 'Выбор варианта')}
            </span>
            <div className="flex flex-wrap gap-2">
              {activeVariants.map((variant) => {
                const isSelected = selectedVariant?.id === variant.id;
                const outOfStock = variant.stockQuantity <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQuantity((q) =>
                        Math.min(q, Math.max(1, variant.stockQuantity)),
                      );
                    }}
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
        if (!cartEnabled && !wishlistEnabled) return null;
        return (
          <section
            key={block.id}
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
            className={`border border-[var(--sf-border)] rounded-[var(--sf-radius-card)] bg-[var(--sf-surface-muted)] p-4 flex flex-col gap-2 ${visClass}`.trim()}
          >
            <div className="flex items-start gap-2.5 text-[13px] font-medium text-[var(--sf-text)]">
              <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-[var(--sf-primary)]" />
              <span>{headline}</span>
            </div>
            {activeShippingMethods.length > 0 ? (
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--sf-border)]">
                {activeShippingMethods.slice(0, 3).map((method) => (
                  <div
                    key={method.id}
                    className="flex items-center justify-between gap-2 text-[12px] text-[var(--sf-text-muted)]"
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                      <Truck className="w-3.5 h-3.5 shrink-0 text-[var(--sf-text-muted)]" />
                      <span className="truncate">{trDyn(method.name)}</span>
                      {method.estimatedDays ? (
                        <span className="opacity-80">({trDyn(method.estimatedDays)})</span>
                      ) : null}
                    </span>
                    <span className="font-medium text-[var(--sf-text)] tabular-nums shrink-0">
                      {method.price === 0
                        ? tr(locale, 'Pulsuz', 'Free', 'Бесплатно')
                        : formatCurrency(method.price, product.currency)}
                    </span>
                  </div>
                ))}
              </div>
            ) : block.subtitle?.trim() ? (
              <p className="text-[12px] text-[var(--sf-text-muted)] pl-6">
                {trDyn(block.subtitle.trim())}
              </p>
            ) : null}
          </section>
        );
      }

      case 'spec_table': {
        if (product.attributes.length === 0) return null;
        return (
          <section
            key={block.id}
            className={`sf-card p-6 gap-3 ${visClass}`.trim()}
          >
            <h2 className="text-[16px] font-bold">
              {block.title?.trim() ? trDyn(block.title) : t.storefront.specifications}
            </h2>
            <div className="border-t border-[var(--sf-border)] divide-y divide-[var(--sf-border)]">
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
          </section>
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
      if (!productsEnabled || relatedProducts.length === 0) return null;
      return (
        <section
          key={block.id}
          className={`pt-6 border-t border-[var(--sf-border)] flex flex-col gap-4 ${visClass}`.trim()}
        >
          <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--sf-text)]">
            {block.title?.trim()
              ? trDyn(block.title)
              : tr(locale, 'Oxşar Məhsullar', 'Related Products', 'Похожие товары')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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

    return null;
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-7 sf-card h-96 bg-[var(--sf-surface-muted)] animate-pulse" />
            <div className="lg:col-span-5 sf-card h-96 bg-[var(--sf-surface-muted)] animate-pulse" />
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
              style={
                semantic.pdp.galleryWidthPercent
                  ? ({ '--sf-pdp-gallery-pct': `${semantic.pdp.galleryWidthPercent}%` } as CSSProperties)
                  : undefined
              }
            >
              {renderGallery()}

              <div className="flex flex-col gap-4">
                {rightColumnBlocks.map((block) => renderRightColumnBlock(block))}
              </div>
            </div>

            {belowGridBlocks.map((block) => renderBelowGridBlock(block))}
          </>
        )}
      </main>

      <StorefrontSemanticFooter
        slug={slug}
        storeTitle={storeName}
        footer={semantic.footer}
        navigation={configQuery.data?.config.navigation}
        support={configQuery.data?.config.support}
        tr={trDyn}
      />

      {slug && cartEnabled ? <CartDrawer slug={slug} storeName={storeName} /> : null}
      {supportEnabled ? (
        <StorefrontSupportWidget support={configQuery.data?.config.support} />
      ) : null}
    </div>
  );
}
