import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Heart, Minus, Package, Plus, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { storefrontApi } from '@/api/storefrontApi';
import { ordersApi } from '@/api/ordersApi';
import { variantsApi } from '@/api/variantsApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useStorefrontTheme } from '@/hooks/useStorefrontTheme';
import { useTranslation } from '@/i18n/useTranslation';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { ProductReviewsSection } from '@/components/storefront/ProductReviewsSection';
import { StorefrontSupportWidget } from '@/components/storefront/StorefrontSupportWidget';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { EmptyState, StatusPill } from '@/components/ui/Primitives';
import {
  extractProblemMessage,
  formatAttributeValue,
  formatCurrency,
  resolveMediaUrl,
} from '@/lib/format';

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
          className="inline-flex items-center gap-2 font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.storefront.backToCatalog}</span>
        </Link>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          {cartEnabled ? (
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline bg-surface hover:bg-surface-container"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="font-mono text-[12px] tabular-nums">({cartCount})</span>
            </button>
          ) : null}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-6">
        {configQuery.isLoading || (productsEnabled && productQuery.isLoading) ? (
          <div className="h-96 bg-surface-container rounded-xl animate-pulse" />
        ) : configQuery.data && modules?.products === false ? (
          <EmptyState
            icon={<Package className="w-5 h-5" />}
            title={locale === 'en' ? 'Products Module Disabled' : 'Məhsullar Modulu Söndürülüb'}
            description={
              locale === 'en'
                ? 'This storefront currently has the products catalog turned off.'
                : 'Bu mağaza hazırda məhsullar kataloqunu söndürüb.'
            }
            action={
              <Link
                to={`/s/${slug}`}
                className="sf-btn-primary px-4 py-2 font-label text-[13px] font-medium"
              >
                {t.storefront.backToCatalog}
              </Link>
            }
          />
        ) : !product ? (
          <div className="p-8 border border-outline rounded-xl text-center">
            <p className="font-headline text-[18px]">{t.storefront.productNotFound}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 flex flex-col gap-3">
              <div className="sf-card sf-card-image border border-outline p-8 flex items-center justify-center overflow-hidden">
                {product.imageUrls[selectedImage] ? (
                  <img
                    src={resolveMediaUrl(product.imageUrls[selectedImage])}
                    alt={product.title}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <Package className="w-16 h-16 text-on-surface-variant" />
                )}
              </div>

              {product.imageUrls.length > 1 ? (
                <div className="flex flex-wrap gap-2">
                  {product.imageUrls.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImage(idx)}
                      className={`w-16 h-16 rounded-lg border p-1 bg-surface-container ${
                        selectedImage === idx ? 'border-primary' : 'border-outline'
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

            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-on-surface-variant">
                    {displaySku}
                  </span>
                  <StatusPill
                    tone={displayStock > 0 ? 'active' : 'error'}
                    label={
                      displayStock > 0
                        ? `${t.statuses.inStock} (${displayStock})`
                        : t.statuses.outOfStock
                    }
                  />
                </div>
                <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
                  {product.title}
                </h1>
                {(() => {
                  const hasDiscount = Boolean(
                    displayCompareAtPrice && displayCompareAtPrice > displayPrice,
                  );
                  const discountPct =
                    hasDiscount && displayCompareAtPrice
                      ? Math.round(
                          ((displayCompareAtPrice - displayPrice) /
                            displayCompareAtPrice) *
                            100,
                        )
                      : 0;
                  return (
                    <div className="flex items-center gap-3 flex-wrap">
                      <p className="font-mono text-[22px] font-semibold text-on-surface tabular-nums">
                        {formatCurrency(displayPrice, product.currency)}
                      </p>
                      {hasDiscount && displayCompareAtPrice ? (
                        <>
                          <span className="font-mono text-[15px] text-on-surface-variant line-through tabular-nums">
                            {formatCurrency(displayCompareAtPrice, product.currency)}
                          </span>
                          {discountPct > 0 ? (
                            <span className="sf-badge px-2.5 py-0.5 font-mono text-[11px] font-semibold">
                              -{discountPct}%
                            </span>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  );
                })()}
                {product.description ? (
                  <p className="font-body text-[14px] text-on-surface-variant mt-2">
                    {product.description}
                  </p>
                ) : null}
              </div>

              {variantsEnabled && activeVariants.length > 0 ? (
                <section className="flex flex-col gap-2 pt-3 border-t border-outline">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                    {locale === 'en' ? 'Select Variant' : 'Variant Seçimi'}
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
                          className={`px-3 py-2 rounded-lg border text-left transition-all flex items-center gap-2 ${
                            isSelected
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface text-on-surface border-outline hover:border-primary'
                          } ${outOfStock ? 'opacity-55' : ''}`}
                        >
                          <span className="font-label text-[12px] font-medium">
                            {variant.name}
                          </span>
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              isSelected ? 'text-on-primary/85' : 'text-on-surface-variant'
                            }`}
                          >
                            {formatCurrency(variant.price, product.currency)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {cartEnabled || wishlistEnabled ? (
                <div className="flex items-center gap-3 pt-4 border-t border-outline">
                  {cartEnabled ? (
                    <>
                      <div className="inline-flex items-center border border-outline rounded bg-surface">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="w-10 h-10 flex items-center justify-center hover:bg-surface-container"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-10 text-center font-mono text-[13px] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(Math.max(1, displayStock), q + 1))
                          }
                          className="w-10 h-10 flex items-center justify-center hover:bg-surface-container"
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
                        className="sf-btn-primary flex-1 py-2.5 px-6 font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-40"
                      >
                        {addMutation.isPending ? t.storefront.adding : t.storefront.addToCart}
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
                      className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded border font-label text-[13px] font-medium transition-colors ${
                        isWishlisted
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface text-on-surface border-outline hover:border-primary'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                      <span>
                        {locale === 'en'
                          ? isWishlisted
                            ? 'Remove'
                            : 'Wishlist'
                          : isWishlisted
                            ? 'Çıxar'
                            : 'Sevimlilərə at'}
                      </span>
                    </button>
                  ) : null}
                </div>
              ) : null}

              {product.attributes.length > 0 ? (
                <section className="flex flex-col gap-3 pt-4 border-t border-outline">
                  <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                    {t.storefront.specifications}
                  </h2>
                  <div className="glass-surface border border-outline rounded-lg divide-y divide-outline overflow-hidden">
                    {product.attributes.map((attr) => (
                      <div
                        key={attr.key}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-4 bg-surface-container-low/60"
                      >
                        <span className="font-label text-[12px] text-on-surface-variant">
                          {attr.displayName}
                        </span>
                        <span className="font-mono text-[12px] text-on-surface text-right">
                          {formatAttributeValue(attr)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          </div>
        )}

        {product && reviewsEnabled && slug && productSlug ? (
          <div className="mt-10 pt-8 border-t border-outline">
            <ProductReviewsSection slug={slug} productSlug={productSlug} />
          </div>
        ) : null}
      </main>

      {slug && cartEnabled ? <CartDrawer slug={slug} /> : null}
      {supportEnabled ? (
        <StorefrontSupportWidget support={configQuery.data?.config.support} />
      ) : null}
    </div>
  );
}
