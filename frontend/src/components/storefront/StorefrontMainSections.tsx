import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  Layers,
  Mail,
  MoveLeft,
  MoveRight,
  Package,
  Quote,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { resolveSectionStyleVars } from '@/lib/themeVars';
import { DynamicDividerSvg, findDividerById } from '@/lib/dividerCatalog';
import { ensureGoogleFontLoaded } from '@/lib/googleFontLoader';
import { formatCurrency, resolveMediaUrl } from '@/lib/format';
import { getRecentlyViewed } from '@/lib/recentlyViewed';
import { sanitizeHref } from '@/lib/safeUrl';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { ExternalIcon } from '@/components/ui/ExternalIcon';
import { LottiePlayer } from '@/components/ui/LottiePlayer';
import { StorefrontBannerSlot } from '@/components/storefront/StorefrontBannerSlot';
import { ZoneBackgroundMedia } from '@/components/storefront/ZoneBackgroundMedia';
import { identityTranslate, type DynamicTranslateFn } from '@/hooks/useDynamicTranslations';
import type {
  BannerWidgetConfig,
  BrandResponse,
  CategoryResponse,
  DiscoveryProductResponse,
  SemanticBlockConfig,
  SupportConfig,
  ThemeConfig,
} from '@/types/api';

interface StorefrontMainSectionProps {
  slug: string;
  block: SemanticBlockConfig;
  theme?: ThemeConfig | null;
  banners: BannerWidgetConfig[];
  bannersEnabled: boolean;
  categories: CategoryResponse[];
  categoriesEnabled: boolean;
  activeBrands: BrandResponse[];
  brandsEnabled: boolean;
  canSearchByBrand: boolean;
  debouncedSearch: string;
  featuredProducts: DiscoveryProductResponse[];
  cartEnabled: boolean;
  support?: SupportConfig | null;
  onSelectCategory: (categorySlug: string | null) => void;
  onSelectBrand: (brandName: string) => void;
  onAddToCart: (productId: string) => void;
  tr?: DynamicTranslateFn;
}

function resolveSafeCta(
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

function scrollToTarget(href: string) {
  const id = href.slice(1);
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function CtaButton({
  label,
  url,
  className = 'sf-btn sf-btn--primary',
}: {
  label?: string | null;
  url?: string | null;
  className?: string;
}) {
  if (!label?.trim()) return null;
  const safe = resolveSafeCta(url || '#catalog');
  if (!safe) return null;

  if (safe.kind === 'internal') {
    return (
      <Link to={safe.href} className={className}>
        <span>{label}</span>
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    );
  }
  if (safe.kind === 'hash') {
    return (
      <a
        href={safe.href}
        onClick={(e) => {
          e.preventDefault();
          scrollToTarget(safe.href);
        }}
        className={className}
      >
        <span>{label}</span>
        <ArrowRight size={16} aria-hidden="true" />
      </a>
    );
  }
  return (
    <a href={safe.href} target="_blank" rel="noopener noreferrer" className={className}>
      <span>{label}</span>
      <ArrowRight size={16} aria-hidden="true" />
    </a>
  );
}

function gridColsVars(block: SemanticBlockConfig): CSSProperties {
  return {
    '--sf-cols-d': Math.min(6, Math.max(1, block.columnsDesktop || 4)),
    '--sf-cols-t': Math.min(4, Math.max(1, block.columnsTablet || 2)),
    '--sf-cols-m': Math.min(3, Math.max(1, block.columnsMobile || 1)),
  } as CSSProperties;
}

function visibilityClass(block: SemanticBlockConfig): string {
  return cn(
    !block.visibleDesktop && 'sf-hide-desktop',
    !block.visibleMobile && 'sf-hide-mobile',
  );
}

function normalizeOverlayOpacity(raw?: number | null): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return 0;
  return raw > 1 ? Math.min(0.9, raw / 100) : Math.min(0.9, raw);
}

function SectionDividerSvg({
  kind,
  position,
  color,
  heightPx,
  strokeWidth,
}: {
  kind: string;
  position: 'top' | 'bottom';
  color?: string | null;
  heightPx?: number | null;
  strokeWidth?: number | null;
}) {
  return (
    <DynamicDividerSvg
      dividerId={kind}
      position={position}
      color={color}
      heightPx={heightPx}
      strokeWidth={strokeWidth}
      className={cn('sf-divider', position === 'top' ? 'sf-divider--top' : 'sf-divider--bottom')}
    />
  );
}

function wrapWithSectionStyle(
  node: React.ReactNode,
  block: SemanticBlockConfig,
  theme?: ThemeConfig | null,
): React.ReactNode {
  if (!node) return null;
  const styleCfg = block.sectionStyle;
  if (!styleCfg) return node;

  const widthClass = styleCfg.width ? `sf-section--${styleCfg.width}` : undefined;
  const padClass = styleCfg.paddingY ? `sf-section--pad-${styleCfg.paddingY}` : undefined;
  const patternKind =
    styleCfg.backgroundPattern && styleCfg.backgroundPattern !== 'none'
      ? styleCfg.backgroundPattern
      : undefined;
  const patternClass = patternKind ? `sf-pattern--${patternKind}` : undefined;
  const dividerTop =
    styleCfg.dividerTop && styleCfg.dividerTop !== 'none' ? styleCfg.dividerTop : undefined;
  const dividerBottom =
    styleCfg.dividerBottom && styleCfg.dividerBottom !== 'none'
      ? styleCfg.dividerBottom
      : undefined;
  const hasBgMedia = Boolean(
    styleCfg.backgroundImageUrl?.trim() || styleCfg.backgroundVideoUrl?.trim(),
  );
  const sectionVars = resolveSectionStyleVars(theme, styleCfg);
  const overlayOpacity =
    block.type === 'hero_banner' ||
    block.type === 'hero_slider' ||
    block.type === 'video_hero' ||
    block.type === 'promo_split' ||
    block.type === 'split_editorial'
      ? normalizeOverlayOpacity(styleCfg.overlayOpacity)
      : 0;

  const showExtraOverlay = !hasBgMedia && overlayOpacity > 0;

  if (!widthClass && !padClass && !sectionVars && !patternClass && !dividerTop && !dividerBottom && !hasBgMedia && !showExtraOverlay) {
    return node;
  }

  const inlineStyle: CSSProperties = {
    ...(sectionVars ?? {}),
    ...(showExtraOverlay ? { position: 'relative' } : {}),
  };

  return (
    <div
      className={cn(
        'sf-section-wrap',
        widthClass,
        padClass,
        patternClass,
        hasBgMedia && 'sf-zone-has-media',
      )}
      style={Object.keys(inlineStyle).length > 0 ? inlineStyle : undefined}
    >
      {hasBgMedia ? (
        <ZoneBackgroundMedia
          imageUrl={styleCfg.backgroundImageUrl}
          videoUrl={styleCfg.backgroundVideoUrl}
          overlayOpacity={styleCfg.overlayOpacity}
        />
      ) : null}
      {dividerTop ? (
        <SectionDividerSvg
          kind={dividerTop}
          position="top"
          color={styleCfg.dividerTopColor}
          heightPx={styleCfg.dividerHeightPx}
          strokeWidth={styleCfg.dividerStrokeWidth}
        />
      ) : null}
      {showExtraOverlay ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})`,
            pointerEvents: 'none',
            zIndex: 1,
            borderRadius: 'inherit',
          }}
        />
      ) : null}
      <div style={showExtraOverlay ? { position: 'relative', zIndex: 2 } : undefined}>
        {node}
      </div>
      {dividerBottom ? (
        <SectionDividerSvg
          kind={dividerBottom}
          position="bottom"
          color={styleCfg.dividerBottomColor}
          heightPx={styleCfg.dividerHeightPx}
          strokeWidth={styleCfg.dividerStrokeWidth}
        />
      ) : null}
    </div>
  );
}

function computeSecondsToMidnight(): number {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
}

function CountdownTimer({ label }: { label?: string }) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => computeSecondsToMidnight());

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft(computeSecondsToMidnight());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="sf-countdown" aria-label={label || 'Countdown'}>
      <span className="sf-countdown__unit">{hh}</span>
      <span className="sf-countdown__sep">:</span>
      <span className="sf-countdown__unit">{mm}</span>
      <span className="sf-countdown__sep">:</span>
      <span className="sf-countdown__unit">{ss}</span>
    </div>
  );
}

function HorizontalRailSection({
  slug,
  block,
  theme,
  products,
  cartEnabled,
  showCountdown,
  vis,
  trDyn,
  onAddToCart,
}: {
  slug: string;
  block: SemanticBlockConfig;
  theme?: ThemeConfig | null;
  products: DiscoveryProductResponse[];
  cartEnabled: boolean;
  showCountdown: boolean;
  vis: string;
  trDyn: DynamicTranslateFn;
  onAddToCart: (productId: string) => void;
}) {
  const { locale, t } = useTranslation();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const productCardCfg = theme?.productCard;
  const showInstallment = Boolean(productCardCfg?.showInstallmentBadge);
  const months = productCardCfg?.installmentMonths ?? 12;

  if (products.length === 0) return null;

  const scrollByAmount = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 300, behavior: 'smooth' });
  };

  const title = block.title?.trim()
    ? trDyn(block.title)
    : showCountdown
      ? tr(locale, 'Günün Təklifləri', 'Flash Deals', 'Горящие предложения')
      : tr(locale, 'Seçilmiş Məhsullar', 'Featured Rail', 'Популярные товары');

  return (
    <section className={cn('sf-section sf-rail', vis)}>
      <div className="sf-rail__head">
        <div className="sf-rail__head-left">
          {showCountdown ? (
            <Flame size={20} aria-hidden="true" style={{ color: 'var(--sf-primary)' }} />
          ) : null}
          <h2 className="sf-section__title" style={{ margin: 0 }}>
            {title}
          </h2>
          {showCountdown ? <CountdownTimer label={title} /> : null}
        </div>
        <div className="sf-rail__arrows">
          <button
            type="button"
            className="sf-rail__arrow"
            aria-label={tr(locale, 'Əvvəlki', 'Previous', 'Назад')}
            onClick={() => scrollByAmount(-1)}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="sf-rail__arrow"
            aria-label={tr(locale, 'Növbəti', 'Next', 'Далее')}
            onClick={() => scrollByAmount(1)}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={trackRef} className="sf-rail__track">
        {products.map((product) => {
          const thumb = product.imageUrls[0] ? resolveMediaUrl(product.imageUrls[0]) : null;
          const hasDiscount = Boolean(
            product.compareAtPrice && product.compareAtPrice > product.price,
          );
          const discountPct =
            hasDiscount && product.compareAtPrice
              ? Math.round(
                  ((product.compareAtPrice - product.price) / product.compareAtPrice) * 100,
                )
              : 0;
          const monthly = months > 0 ? product.price / months : 0;

          return (
            <article key={product.id} className="sf-card sf-rail__item">
              <div className="sf-card__media">
                <Link to={`/s/${slug}/p/${product.slug}`} className="sf-card__media-link">
                  {thumb ? (
                    <img src={thumb} alt={trDyn(product.title)} className="sf-visual sf-visual--image" />
                  ) : (
                    <div className="sf-visual">
                      <Package className="sf-visual__icon" aria-hidden="true" />
                    </div>
                  )}
                </Link>
                {discountPct > 0 ? (
                  <div className="sf-card__flags">
                    <span className="sf-flag sf-flag--sale">-{discountPct}%</span>
                  </div>
                ) : null}
              </div>
              <div className="sf-card__body">
                <h3 className="sf-card__title sf-card__title--clamped">
                  <Link to={`/s/${slug}/p/${product.slug}`}>{trDyn(product.title)}</Link>
                </h3>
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
                  {showInstallment && months >= 2 ? (
                    <span className="sf-card__installment">
                      {tr(
                        locale,
                        `0% · ${months} ay · ${formatCurrency(monthly, product.currency)}/ay`,
                        `0% · ${months} mo · ${formatCurrency(monthly, product.currency)}/mo`,
                        `0% · ${months} мес · ${formatCurrency(monthly, product.currency)}/мес`,
                      )}
                    </span>
                  ) : null}
                </div>
                {cartEnabled ? (
                  <button
                    type="button"
                    className="sf-btn sf-btn--primary sf-btn--block sf-card__cta"
                    disabled={product.stockQuantity <= 0}
                    onClick={() => onAddToCart(product.id)}
                  >
                    {t.storefront.addToCart}
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function SliderArrowIcon({
  direction,
  icon,
}: {
  direction: 'prev' | 'next';
  icon?: 'chevron' | 'arrow' | 'thin_arrow' | 'caret' | null;
}) {
  if (icon === 'arrow') {
    return direction === 'prev' ? (
      <ArrowLeft size={17} aria-hidden="true" />
    ) : (
      <ArrowRight size={17} aria-hidden="true" />
    );
  }
  if (icon === 'thin_arrow') {
    return direction === 'prev' ? (
      <MoveLeft size={18} strokeWidth={1.6} aria-hidden="true" />
    ) : (
      <MoveRight size={18} strokeWidth={1.6} aria-hidden="true" />
    );
  }
  if (icon === 'caret') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
        {direction === 'prev' ? <path d="M9.5 2.5L4.5 7l5 4.5V2.5z" /> : <path d="M4.5 2.5L9.5 7l-5 4.5V2.5z" />}
      </svg>
    );
  }
  return direction === 'prev' ? (
    <ChevronLeft size={18} aria-hidden="true" />
  ) : (
    <ChevronRight size={18} aria-hidden="true" />
  );
}

function HeroSliderSection({
  block,
  theme,
  vis,
  trDyn,
}: {
  block: SemanticBlockConfig;
  theme?: ThemeConfig | null;
  vis: string;
  trDyn: DynamicTranslateFn;
}) {
  const { locale } = useTranslation();
  const slides = (block.slides ?? []).length > 0
    ? block.slides!
    : [
        {
          id: `${block.id}-fallback`,
          badgeText: block.badgeText,
          title: block.title,
          subtitle: block.subtitle,
          imageUrl: block.imageUrl,
          ctaLabel: block.ctaLabel,
          ctaUrl: block.ctaUrl,
        },
      ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const safeIndex = activeIndex >= slides.length ? 0 : activeIndex;
  const intervalMs = block.autoplayIntervalMs ?? 5000;

  useEffect(() => {
    if (slides.length <= 1 || intervalMs <= 0 || paused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [slides.length, intervalMs, paused]);

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % slides.length);

  const slide = slides[safeIndex]!;
  const imageSrc = resolveMediaUrl(slide.imageUrl);

  return (
    <section
      className={cn('sf-slider', vis)}
      aria-roledescription="carousel"
      aria-label={
        block.title?.trim()
          ? trDyn(block.title)
          : tr(locale, 'Əsas slayder', 'Hero carousel', 'Главный слайдер')
      }
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          goNext();
        }
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) >= 40) {
          if (delta > 0) goPrev();
          else goNext();
        }
      }}
    >
      <div className="sf-slider__slide" key={slide.id}>
        <div className="sf-hero__copy">
          {slide.badgeText?.trim() || block.iconId ? (
            <span className="sf-chip sf-hero__badge">
              {block.iconId ? (
                <ExternalIcon iconId={block.iconId} size={16} />
              ) : (
                <Sparkles size={12} aria-hidden="true" />
              )}
              {slide.badgeText?.trim() ? <span>{trDyn(slide.badgeText)}</span> : null}
            </span>
          ) : null}
          {slide.title?.trim() ? <h2 className="sf-hero__title">{trDyn(slide.title)}</h2> : null}
          {slide.subtitle?.trim() ? <p className="sf-hero__text">{trDyn(slide.subtitle)}</p> : null}
          <CtaButton
            label={slide.ctaLabel?.trim() ? trDyn(slide.ctaLabel) : slide.ctaLabel}
            url={slide.ctaUrl}
          />
        </div>

        {block.lottieUrl ? (
          <div className="sf-slider__media">
            <LottiePlayer src={block.lottieUrl} height={160} />
          </div>
        ) : imageSrc ? (
          <div className="sf-slider__media">
            <img
              src={imageSrc}
              alt={slide.title?.trim() ? trDyn(slide.title) : ''}
              className="w-full h-full object-cover"
            />
          </div>
        ) : null}
      </div>

      {slides.length > 1 ? (
        <div className="sf-slider__controls">
          <div className="sf-slider__dots" role="tablist">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`${tr(locale, 'Slayd', 'Slide', 'Слайд')} ${idx + 1}`}
                className={cn('sf-slider__dot', idx === safeIndex && 'is-active')}
                onClick={() => setActiveIndex(idx)}
              />
            ))}
          </div>

          <div className="sf-slider__arrows">
            <span className="sf-slider__counter tabular">
              {safeIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              className="sf-slider__arrow"
              onClick={goPrev}
              aria-label={tr(locale, 'Əvvəlki slayd', 'Previous slide', 'Предыдущий слайд')}
            >
              <SliderArrowIcon direction="prev" icon={theme?.atoms?.carouselArrowIcon} />
            </button>
            <button
              type="button"
              className="sf-slider__arrow"
              onClick={goNext}
              aria-label={tr(locale, 'Növbəti slayd', 'Next slide', 'Следующий слайд')}
            >
              <SliderArrowIcon direction="next" icon={theme?.atoms?.carouselArrowIcon} />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function TabbedProductsSection({
  slug,
  block,
  vis,
  products,
  cartEnabled,
  onAddToCart,
  trDyn,
}: {
  slug: string;
  block: SemanticBlockConfig;
  vis: string;
  products: DiscoveryProductResponse[];
  cartEnabled: boolean;
  onAddToCart: (productId: string) => void;
  trDyn: DynamicTranslateFn;
}) {
  const { locale, t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'new' | 'sale' | 'all'>('new');

  const filtered = (() => {
    const limit = Math.max(1, block.columnsDesktop || 4);
    if (activeTab === 'sale') {
      return products
        .filter((p) => typeof p.compareAtPrice === 'number' && p.compareAtPrice > p.price)
        .slice(0, limit);
    }
    if (activeTab === 'new') {
      return [...products]
        .sort((a, b) => Date.parse(b.createdAtUtc || '') - Date.parse(a.createdAtUtc || ''))
        .slice(0, limit);
    }
    return products.slice(0, limit);
  })();

  if (products.length === 0) return null;

  const tabs: Array<{ id: 'new' | 'sale' | 'all'; label: string }> = [
    { id: 'new', label: tr(locale, 'Yeni gələnlər', 'New arrivals', 'Новинки') },
    { id: 'sale', label: tr(locale, 'Endirimdə', 'On sale', 'Скидки') },
    { id: 'all', label: tr(locale, 'Hamısı', 'All', 'Все') },
  ];

  return (
    <section className={cn('sf-section sf-tabbed-products', vis)}>
      <header className="sf-section__head sf-tabbed-products__head">
        <div>
          {block.title?.trim() ? (
            <h2 className="sf-section__title">
              {block.iconId ? (
                <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1.5 align-middle" />
              ) : null}
              {trDyn(block.title)}
            </h2>
          ) : null}
          {block.subtitle?.trim() ? (
            <p className="sf-section__subtitle">{trDyn(block.subtitle)}</p>
          ) : null}
        </div>
        <div className="sf-tabs" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={cn('sf-tab', activeTab === tab.id && 'is-active')}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {filtered.length === 0 ? (
        <p className="sf-section__subtitle">
          {tr(
            locale,
            'Bu kateqoriyada hazırda məhsul yoxdur.',
            'No products in this tab right now.',
            'В этой вкладке пока нет товаров.',
          )}
        </p>
      ) : (
        <div className="sf-semantic-grid" style={gridColsVars(block)}>
          {filtered.map((product) => {
            const thumb = resolveMediaUrl(product.imageUrls[0]);
            const productTitle = trDyn(product.title);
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
              <article key={product.id} className="sf-card">
                <div className="sf-card__media">
                  <Link
                    to={`/s/${slug}/p/${product.slug}`}
                    style={{ display: 'block', width: '100%', height: '100%' }}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={productTitle}
                        className="sf-visual sf-visual--image"
                        loading="lazy"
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
                </div>
                <div className="sf-card__body">
                  <h3 className="sf-card__title">
                    <Link to={`/s/${slug}/p/${product.slug}`}>{productTitle}</Link>
                  </h3>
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
                  </div>
                  {cartEnabled ? (
                    <button
                      type="button"
                      onClick={() => onAddToCart(product.id)}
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
    </section>
  );
}

export function StorefrontMainSection({
  slug,
  block,
  theme,
  banners,
  bannersEnabled,
  categories,
  categoriesEnabled,
  activeBrands,
  brandsEnabled,
  canSearchByBrand,
  debouncedSearch,
  featuredProducts,
  cartEnabled,
  support,
  onSelectCategory,
  onSelectBrand,
  onAddToCart,
  tr: trDyn = identityTranslate,
}: StorefrontMainSectionProps) {
  const { locale, t } = useTranslation();
  const navigate = useNavigate();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  if (!block.enabled || (!block.visibleDesktop && !block.visibleMobile)) {
    return null;
  }

  const vis = visibilityClass(block);

  const renderSection = (): React.ReactNode => {
  switch (block.type) {
    case 'video_hero': {
      const safeVideo = block.videoUrl ? sanitizeHref(resolveMediaUrl(block.videoUrl) ?? block.videoUrl) : null;
      const posterSrc = resolveMediaUrl(block.imageUrl);
      const videoTitle = trDyn(block.title);
      return (
        <section className={cn('sf-video-hero', vis)}>
          {safeVideo ? (
            <video
              className="sf-video-hero__media"
              src={safeVideo}
              poster={posterSrc || undefined}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
            />
          ) : posterSrc ? (
            <img
              className="sf-video-hero__media"
              src={posterSrc}
              alt=""
              aria-hidden="true"
            />
          ) : null}
          <div className="sf-video-hero__scrim" aria-hidden="true" />
          <div className="sf-video-hero__content">
            {block.badgeText?.trim() || block.iconId ? (
              <span className="sf-chip sf-hero__badge">
                {block.iconId ? (
                  <ExternalIcon iconId={block.iconId} size={16} />
                ) : (
                  <Sparkles size={12} aria-hidden="true" />
                )}
                {block.badgeText?.trim() ? <span>{trDyn(block.badgeText)}</span> : null}
              </span>
            ) : null}
            {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={160} /> : null}
            {block.title?.trim() ? <h2 className="sf-hero__title">{videoTitle}</h2> : null}
            {block.subtitle?.trim() ? <p className="sf-hero__text">{trDyn(block.subtitle)}</p> : null}
            <CtaButton
              label={block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : block.ctaLabel}
              url={block.ctaUrl}
            />
          </div>
        </section>
      );
    }

    case 'split_editorial': {
      const imageSrc = resolveMediaUrl(block.imageUrl);
      const edTitle = trDyn(block.title);
      return (
        <section className={cn('sf-section sf-split-editorial', vis)}>
          <div className="sf-split-editorial__media">
            {block.lottieUrl ? (
              <LottiePlayer src={block.lottieUrl} height={160} />
            ) : imageSrc ? (
              <img
                src={imageSrc}
                alt={edTitle || ''}
                className="sf-visual sf-visual--image"
                loading="lazy"
              />
            ) : (
              <div className="sf-visual sf-visual--tile" aria-hidden="true">
                <Sparkles className="sf-visual__icon" />
              </div>
            )}
          </div>
          <div className="sf-split-editorial__copy">
            {block.badgeText?.trim() || block.iconId ? (
              <span className="sf-chip sf-promo-split__badge">
                {block.iconId ? (
                  <ExternalIcon iconId={block.iconId} size={16} />
                ) : (
                  <Sparkles size={12} aria-hidden="true" />
                )}
                {block.badgeText?.trim() ? <span>{trDyn(block.badgeText)}</span> : null}
              </span>
            ) : null}
            {block.title?.trim() ? <h2 className="sf-section__title">{edTitle}</h2> : null}
            {block.subtitle?.trim() ? (
              <p className="sf-section__subtitle">{trDyn(block.subtitle)}</p>
            ) : null}
            {block.bodyText?.trim() ? (
              <p className="sf-split-editorial__body">{trDyn(block.bodyText)}</p>
            ) : null}
            <div className="sf-promo-split__cta">
              <CtaButton
                label={block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : block.ctaLabel}
                url={block.ctaUrl}
              />
            </div>
          </div>
        </section>
      );
    }

    case 'tabbed_products':
      return (
        <TabbedProductsSection
          slug={slug}
          block={block}
          vis={vis}
          products={featuredProducts}
          cartEnabled={cartEnabled}
          onAddToCart={onAddToCart}
          trDyn={trDyn}
        />
      );

    case 'testimonials_strip': {
      const items = (block.slides ?? [])
        .filter((s) => s.title?.trim() || s.subtitle?.trim())
        .map((s) => ({
          id: s.id,
          author: s.title?.trim() ? trDyn(s.title) : '',
          quote: s.subtitle?.trim() ? trDyn(s.subtitle) : '',
          badge: s.badgeText?.trim() ? trDyn(s.badgeText) : '',
          avatarUrl: s.imageUrl ? resolveMediaUrl(s.imageUrl) : null,
        }));
      if (items.length === 0) return null;
      return (
        <section className={cn('sf-section', vis)}>
          {block.title?.trim() || block.subtitle?.trim() || block.iconId ? (
            <header className="sf-section__head">
              {block.title?.trim() ? (
                <h2 className="sf-section__title">
                  {block.iconId ? (
                    <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1.5 align-middle" />
                  ) : null}
                  {trDyn(block.title)}
                </h2>
              ) : block.iconId ? (
                <ExternalIcon iconId={block.iconId} size={16} />
              ) : null}
              {block.subtitle?.trim() ? (
                <p className="sf-section__subtitle">{trDyn(block.subtitle)}</p>
              ) : null}
            </header>
          ) : null}
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={160} /> : null}
          <div className="sf-semantic-grid" style={gridColsVars(block)}>
            {items.map((item) => (
              <article key={item.id} className="sf-testimonial-card">
                <div className="sf-testimonial-card__stars" aria-hidden="true">
                  <Star size={14} fill="currentColor" />
                  <Star size={14} fill="currentColor" />
                  <Star size={14} fill="currentColor" />
                  <Star size={14} fill="currentColor" />
                  <Star size={14} fill="currentColor" />
                </div>
                <Quote size={16} className="sf-testimonial-card__quote-icon" aria-hidden="true" />
                {item.quote ? <p className="sf-testimonial-card__text">{item.quote}</p> : null}
                <div className="sf-testimonial-card__author" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {item.avatarUrl ? (
                    <img
                      src={item.avatarUrl}
                      alt={item.author}
                      style={{ width: 32, height: 32, borderRadius: '999px', objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : null}
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {item.author ? <strong>{item.author}</strong> : null}
                    {item.badge ? <span>{item.badge}</span> : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      );
    }

    case 'hero_slider':
      return <HeroSliderSection block={block} theme={theme} vis={vis} trDyn={trDyn} />;

    case 'story_strip': {
      if (!categoriesEnabled || categories.length === 0) return null;
      return (
        <section className={cn('sf-section', vis)}>
          {block.title?.trim() ? (
            <h2 className="sf-section__title" style={{ marginBottom: '12px' }}>
              {trDyn(block.title)}
            </h2>
          ) : null}
          <div className="sf-stories">
            {categories.slice(0, 12).map((cat) => {
              const label = trDyn(cat.displayName);
              const initial = label.trim().charAt(0).toUpperCase() || '•';
              return (
                <button
                  key={cat.id}
                  type="button"
                  className="sf-story"
                  onClick={() => onSelectCategory(cat.slug)}
                >
                  <span className="sf-story__ring">
                    <span className="sf-story__inner">{initial}</span>
                  </span>
                  <span className="sf-story__label">{label}</span>
                </button>
              );
            })}
          </div>
        </section>
      );
    }

    case 'flash_deal_carousel': {
      const discounted = featuredProducts.filter(
        (p) => p.compareAtPrice && p.compareAtPrice > p.price,
      );
      const list = discounted.length > 0 ? discounted : featuredProducts;
      return (
        <HorizontalRailSection
          slug={slug}
          block={block}
          theme={theme}
          products={list.slice(0, 10)}
          cartEnabled={cartEnabled}
          showCountdown
          vis={vis}
          trDyn={trDyn}
          onAddToCart={onAddToCart}
        />
      );
    }

    case 'promo_bento_grid': {
      const slideItems = (block.slides ?? []).filter((s) => s.title?.trim() || s.imageUrl?.trim());
      const cards =
        slideItems.length >= 2
          ? slideItems.slice(0, 3).map((s) => ({
              key: s.id,
              title: s.title ? trDyn(s.title) : '',
              subtitle: s.subtitle ? trDyn(s.subtitle) : '',
              imageUrl: s.imageUrl ? resolveMediaUrl(s.imageUrl) : null,
              onClick: () => {
                const safe = resolveSafeCta(s.ctaUrl || '#catalog');
                if (!safe) return;
                if (safe.kind === 'hash') {
                  scrollToTarget(safe.href);
                } else if (safe.kind === 'internal') {
                  navigate(safe.href);
                } else {
                  window.open(safe.href, '_blank', 'noopener,noreferrer');
                }
              },
            }))
          : categories.slice(0, 3).map((c) => ({
              key: c.id,
              title: trDyn(c.displayName),
              subtitle: tr(locale, 'Kolleksiyaya bax →', 'Shop collection →', 'Перейти →'),
              imageUrl: null as string | null,
              onClick: () => onSelectCategory(c.slug),
            }));

      if (cards.length === 0) return null;

      return (
        <section className={cn('sf-section', vis)}>
          {block.title?.trim() ? (
            <h2 className="sf-section__title" style={{ marginBottom: '14px' }}>
              {trDyn(block.title)}
            </h2>
          ) : null}
          <div className="sf-bento">
            {cards.map((card) => (
              <button
                key={card.key}
                type="button"
                className={cn('sf-bento__card', card.imageUrl && 'sf-bento__card--has-img')}
                onClick={card.onClick}
              >
                {card.imageUrl ? (
                  <>
                    <img src={card.imageUrl} alt={card.title} className="sf-bento__bg" />
                    <span className="sf-bento__scrim" aria-hidden="true" />
                  </>
                ) : null}
                <span className="sf-bento__copy">
                  <span className="sf-bento__title">{card.title}</span>
                  {card.subtitle ? <span className="sf-bento__sub">{card.subtitle}</span> : null}
                </span>
              </button>
            ))}
          </div>
        </section>
      );
    }

    case 'recently_viewed': {
      const recentItems = getRecentlyViewed(slug);
      if (recentItems.length === 0) return null;
      return (
        <section className={cn('sf-section sf-rail', vis)}>
          <div className="sf-rail__head">
            <h2 className="sf-section__title" style={{ margin: 0 }}>
              {block.title?.trim()
                ? trDyn(block.title)
                : tr(locale, 'Son baxdıqlarınız', 'Recently Viewed', 'Вы недавно смотрели')}
            </h2>
          </div>
          <div className="sf-rail__track">
            {recentItems.map((item) => (
              <article key={item.id} className="sf-card sf-rail__item">
                <div className="sf-card__media">
                  <Link to={`/s/${slug}/p/${item.slug}`} className="sf-card__media-link">
                    {item.imageUrl ? (
                      <img
                        src={resolveMediaUrl(item.imageUrl)}
                        alt={trDyn(item.title)}
                        className="sf-visual sf-visual--image"
                      />
                    ) : (
                      <div className="sf-visual">
                        <Package className="sf-visual__icon" aria-hidden="true" />
                      </div>
                    )}
                  </Link>
                </div>
                <div className="sf-card__body">
                  <h3 className="sf-card__title sf-card__title--clamped">
                    <Link to={`/s/${slug}/p/${item.slug}`}>{trDyn(item.title)}</Link>
                  </h3>
                  <div className="sf-card__meta">
                    <p className="sf-price tabular">
                      <span className="sf-price__now">
                        {formatCurrency(item.price, item.currency)}
                      </span>
                      {item.compareAtPrice && item.compareAtPrice > item.price ? (
                        <s className="sf-price__was">
                          {formatCurrency(item.compareAtPrice, item.currency)}
                        </s>
                      ) : null}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      );
    }

    case 'horizontal_product_rail': {
      return (
        <HorizontalRailSection
          slug={slug}
          block={block}
          theme={theme}
          products={featuredProducts.slice(0, 12)}
          cartEnabled={cartEnabled}
          showCountdown={false}
          vis={vis}
          trDyn={trDyn}
          onAddToCart={onAddToCart}
        />
      );
    }

    case 'hero_banner': {
      const variant = block.variantStyle ?? 'split_classic';
      const hasTopBarBanners =
        variant === 'split_classic' &&
        bannersEnabled &&
        banners.some((b) => b.enabled && b.placementSlot === 'top_bar');
      if (hasTopBarBanners) {
        const translatedBanners = banners.map((b) => ({
          ...b,
          title: trDyn(b.title),
          subtitle: b.subtitle ? trDyn(b.subtitle) : b.subtitle,
          badgeText: b.badgeText ? trDyn(b.badgeText) : b.badgeText,
          ctaLabel: b.ctaLabel ? trDyn(b.ctaLabel) : b.ctaLabel,
        }));
        return (
          <div className={cn('sf-section', vis)}>
            <StorefrontBannerSlot banners={translatedBanners} slotKey="top_bar" />
          </div>
        );
      }

      const imageSrc = resolveMediaUrl(block.imageUrl);
      const heroTitle = trDyn(block.title);

      if (variant === 'editorial_fullbleed') {
        return (
          <section className={cn('sf-hero--fullbleed', vis)} data-sf-hero-arch="editorial_fullbleed">
            {imageSrc ? (
              <img src={imageSrc} alt={heroTitle || ''} className="sf-hero__bg-img" />
            ) : null}
            <div className="sf-hero__scrim" aria-hidden="true" />
            <div className="sf-hero__copy">
              {block.badgeText?.trim() || block.iconId ? (
                <span className="sf-chip sf-hero__badge">
                  {block.iconId ? (
                    <ExternalIcon iconId={block.iconId} size={16} />
                  ) : (
                    <Sparkles size={12} aria-hidden="true" />
                  )}
                  {block.badgeText?.trim() ? <span>{trDyn(block.badgeText)}</span> : null}
                </span>
              ) : null}
              {block.title?.trim() ? <h1 className="sf-hero__title">{heroTitle}</h1> : null}
              {block.subtitle?.trim() ? <p className="sf-hero__text">{trDyn(block.subtitle)}</p> : null}
              <CtaButton
                label={block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : block.ctaLabel}
                url={block.ctaUrl}
              />
            </div>
          </section>
        );
      }

      if (variant === 'marketplace_triad') {
        const dealProduct =
          featuredProducts.find((p) => p.compareAtPrice && p.compareAtPrice > p.price) ??
          featuredProducts[0];
        const dealImg = dealProduct?.imageUrls[0]
          ? resolveMediaUrl(dealProduct.imageUrls[0])
          : null;
        return (
          <section className={cn('sf-hero--triad', vis)} data-sf-hero-arch="marketplace_triad">
            <aside className="sf-triad__cats" aria-label={tr(locale, 'Kateqoriyalar', 'Categories', 'Категории')}>
              <span className="sf-triad__cats-title">
                {tr(locale, 'Kateqoriyalar', 'Categories', 'Категории')}
              </span>
              {categories.slice(0, 8).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className="sf-triad__cat-btn"
                  onClick={() => onSelectCategory(cat.slug)}
                >
                  <span>{trDyn(cat.displayName)}</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              ))}
            </aside>

            <div className="sf-triad__main">
              {imageSrc ? (
                <img src={imageSrc} alt={heroTitle || ''} className="sf-triad__main-bg" />
              ) : null}
              <div className="sf-triad__main-overlay">
                {block.badgeText?.trim() ? (
                  <span className="sf-chip">{trDyn(block.badgeText)}</span>
                ) : null}
                {block.title?.trim() ? (
                  <h1 className="sf-hero__title" style={{ margin: 0 }}>
                    {heroTitle}
                  </h1>
                ) : null}
                {block.subtitle?.trim() ? (
                  <p className="sf-hero__text" style={{ margin: 0 }}>
                    {trDyn(block.subtitle)}
                  </p>
                ) : null}
                <CtaButton
                  label={block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : block.ctaLabel}
                  url={block.ctaUrl}
                />
              </div>
            </div>

            {dealProduct ? (
              <div className="sf-triad__deal">
                <div className="sf-triad__deal-head">
                  <span className="sf-triad__deal-label">
                    {tr(locale, 'Günün Təklifi', 'Daily Deal', 'Товар дня')}
                  </span>
                  <CountdownTimer />
                </div>
                {dealImg ? (
                  <Link to={`/s/${slug}/p/${dealProduct.slug}`}>
                    <img
                      src={dealImg}
                      alt={trDyn(dealProduct.title)}
                      className="sf-triad__deal-img"
                    />
                  </Link>
                ) : null}
                <Link
                  to={`/s/${slug}/p/${dealProduct.slug}`}
                  style={{ fontWeight: 600, fontSize: '14px', color: 'var(--sf-text)' }}
                >
                  {trDyn(dealProduct.title)}
                </Link>
                <div className="sf-price tabular">
                  <span className="sf-price__now">
                    {formatCurrency(dealProduct.price, dealProduct.currency)}
                  </span>
                  {dealProduct.compareAtPrice && dealProduct.compareAtPrice > dealProduct.price ? (
                    <s className="sf-price__was">
                      {formatCurrency(dealProduct.compareAtPrice, dealProduct.currency)}
                    </s>
                  ) : null}
                </div>
                <Link
                  to={`/s/${slug}/p/${dealProduct.slug}`}
                  className="sf-btn sf-btn--primary sf-btn--block"
                  style={{ marginTop: 'auto' }}
                >
                  {tr(locale, 'Təklifə bax', 'View deal', 'Смотреть')}
                </Link>
              </div>
            ) : null}
          </section>
        );
      }

      if (variant === 'promo_mosaic') {
        const sideCards = categories.slice(0, 2);
        return (
          <section className={cn('sf-hero--mosaic', vis)} data-sf-hero-arch="promo_mosaic">
            <div className="sf-triad__main">
              {imageSrc ? (
                <img src={imageSrc} alt={heroTitle || ''} className="sf-triad__main-bg" />
              ) : null}
              <div className="sf-triad__main-overlay">
                {block.badgeText?.trim() ? (
                  <span className="sf-chip">{trDyn(block.badgeText)}</span>
                ) : null}
                {block.title?.trim() ? (
                  <h1 className="sf-hero__title" style={{ margin: 0 }}>
                    {heroTitle}
                  </h1>
                ) : null}
                {block.subtitle?.trim() ? (
                  <p className="sf-hero__text" style={{ margin: 0 }}>
                    {trDyn(block.subtitle)}
                  </p>
                ) : null}
                <CtaButton
                  label={block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : block.ctaLabel}
                  url={block.ctaUrl}
                />
              </div>
            </div>
            <div className="sf-mosaic__side">
              {sideCards.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className="sf-mosaic__card"
                  onClick={() => onSelectCategory(cat.slug)}
                >
                  <span className="sf-mosaic__card-title">{trDyn(cat.displayName)}</span>
                  <span className="sf-mosaic__card-sub">
                    {tr(locale, 'Kolleksiyaya bax →', 'Shop collection →', 'Перейти →')}
                  </span>
                </button>
              ))}
            </div>
          </section>
        );
      }

      if (variant === 'split_magazine') {
        const slideItems = (block.slides ?? []).filter((s) => s.title?.trim() || s.imageUrl?.trim());
        const sideCards: Array<{
          key: string;
          eyebrow: string;
          title: string;
          imageUrl: string | null;
          onClick: () => void;
        }> =
          slideItems.length > 0
            ? slideItems.slice(0, 2).map((s, idx) => ({
                key: s.id,
                eyebrow: s.badgeText?.trim()
                  ? trDyn(s.badgeText)
                  : tr(locale, `Bölmə 0${idx + 1}`, `Feature 0${idx + 1}`, `Выпуск 0${idx + 1}`),
                title: s.title?.trim()
                  ? trDyn(s.title)
                  : tr(locale, 'Seçilmiş kolleksiya', 'Curated collection', 'Избранная коллекция'),
                imageUrl: s.imageUrl ? resolveMediaUrl(s.imageUrl) : null,
                onClick: () => {
                  const safe = resolveSafeCta(s.ctaUrl || '#catalog');
                  if (!safe) return;
                  if (safe.kind === 'hash') scrollToTarget(safe.href);
                  else if (safe.kind === 'internal') navigate(safe.href);
                  else window.open(safe.href, '_blank', 'noopener,noreferrer');
                },
              }))
            : featuredProducts.length > 0
              ? featuredProducts.slice(0, 2).map((p) => ({
                  key: p.id,
                  eyebrow: formatCurrency(p.price, p.currency),
                  title: trDyn(p.title),
                  imageUrl: p.imageUrls[0] ? resolveMediaUrl(p.imageUrls[0]) : null,
                  onClick: () => navigate(`/s/${slug}/p/${p.slug}`),
                }))
              : categories.slice(0, 2).map((c) => ({
                  key: c.id,
                  eyebrow: tr(locale, 'Kateqoriya', 'Category', 'Категория'),
                  title: trDyn(c.displayName),
                  imageUrl: null,
                  onClick: () => {
                    onSelectCategory(c.slug);
                    scrollToTarget('#catalog');
                  },
                }));

        const primaryImage =
          imageSrc ||
          (featuredProducts[0]?.imageUrls[0]
            ? resolveMediaUrl(featuredProducts[0].imageUrls[0])
            : null);

        const metaParts: string[] = [];
        if (categories.length > 0) {
          metaParts.push(
            tr(
              locale,
              `${categories.length} kateqoriya`,
              `${categories.length} categories`,
              `${categories.length} категорий`,
            ),
          );
        }
        if (featuredProducts.length > 0) {
          metaParts.push(
            tr(
              locale,
              `${featuredProducts.length} seçilmiş məhsul`,
              `${featuredProducts.length} curated items`,
              `${featuredProducts.length} избранных позиций`,
            ),
          );
        }

        return (
          <section className={cn('sf-hero-mag', vis)} data-sf-hero-arch="split_magazine">
            <article className="sf-hero-mag__primary">
              <div className="sf-hero-mag__content">
                {block.badgeText?.trim() || block.iconId ? (
                  <span className="sf-chip sf-hero__badge">
                    {block.iconId ? (
                      <ExternalIcon iconId={block.iconId} size={16} />
                    ) : (
                      <Sparkles size={12} aria-hidden="true" />
                    )}
                    {block.badgeText?.trim() ? <span>{trDyn(block.badgeText)}</span> : null}
                  </span>
                ) : null}
                {block.title?.trim() ? <h1 className="sf-hero__title">{heroTitle}</h1> : null}
                {block.subtitle?.trim() ? <p className="sf-hero__text">{trDyn(block.subtitle)}</p> : null}
                {block.bodyText?.trim() ? <p className="sf-hero__text">{trDyn(block.bodyText)}</p> : null}
                <CtaButton
                  label={block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : block.ctaLabel}
                  url={block.ctaUrl}
                />
                {metaParts.length > 0 ? (
                  <div className="sf-hero-mag__meta">
                    <span>{metaParts.join(' · ')}</span>
                  </div>
                ) : null}
              </div>

              <div className="sf-hero-mag__media">
                {block.lottieUrl ? (
                  <LottiePlayer src={block.lottieUrl} height={220} />
                ) : primaryImage ? (
                  <img
                    src={primaryImage}
                    alt={heroTitle || ''}
                    className="sf-visual sf-visual--image"
                  />
                ) : (
                  <div className="sf-visual sf-visual--tile" aria-hidden="true">
                    <Sparkles className="sf-visual__icon" />
                  </div>
                )}
              </div>
            </article>

            {sideCards.length > 0 ? (
              <div className="sf-hero-mag__side">
                {sideCards.map((card) => (
                  <button
                    key={card.key}
                    type="button"
                    className="sf-hero-mag__side-card"
                    onClick={card.onClick}
                  >
                    <div className="sf-hero-mag__media">
                      {card.imageUrl ? (
                        <img src={card.imageUrl} alt={card.title} className="sf-visual sf-visual--image" />
                      ) : (
                        <div className="sf-visual sf-visual--tile" aria-hidden="true">
                          <Layers className="sf-visual__icon" />
                        </div>
                      )}
                    </div>
                    <div className="sf-hero-mag__content">
                      <span className="sf-hero-mag__eyebrow">{card.eyebrow}</span>
                      <span className="sf-hero-mag__card-title">{card.title}</span>
                      <span className="sf-hero-mag__card-link">
                        {tr(locale, 'Ətraflı', 'Explore', 'Подробнее')}
                        <ArrowRight size={13} aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </section>
        );
      }

      if (variant === 'bento_showcase') {
        const slideItems = (block.slides ?? []).filter((s) => s.title?.trim() || s.imageUrl?.trim());
        const supportingTiles: Array<{
          key: string;
          eyebrow: string;
          title: string;
          imageUrl: string | null;
          onClick: () => void;
        }> = [];

        if (slideItems.length > 0) {
          for (const s of slideItems.slice(0, 3)) {
            supportingTiles.push({
              key: s.id,
              eyebrow: s.badgeText?.trim()
                ? trDyn(s.badgeText)
                : tr(locale, 'Seçim', 'Spotlight', 'Выбор'),
              title: s.title?.trim()
                ? trDyn(s.title)
                : tr(locale, 'Kolleksiyaya bax', 'View collection', 'Смотреть'),
              imageUrl: s.imageUrl ? resolveMediaUrl(s.imageUrl) : null,
              onClick: () => {
                const safe = resolveSafeCta(s.ctaUrl || '#catalog');
                if (!safe) return;
                if (safe.kind === 'hash') scrollToTarget(safe.href);
                else if (safe.kind === 'internal') navigate(safe.href);
                else window.open(safe.href, '_blank', 'noopener,noreferrer');
              },
            });
          }
        } else {
          for (const p of featuredProducts.slice(0, 2)) {
            supportingTiles.push({
              key: p.id,
              eyebrow: formatCurrency(p.price, p.currency),
              title: trDyn(p.title),
              imageUrl: p.imageUrls[0] ? resolveMediaUrl(p.imageUrls[0]) : null,
              onClick: () => navigate(`/s/${slug}/p/${p.slug}`),
            });
          }
          for (const c of categories) {
            if (supportingTiles.length >= 3) break;
            supportingTiles.push({
              key: c.id,
              eyebrow: tr(locale, 'Kateqoriya', 'Category', 'Категория'),
              title: trDyn(c.displayName),
              imageUrl: null,
              onClick: () => {
                onSelectCategory(c.slug);
                scrollToTarget('#catalog');
              },
            });
          }
        }

        const leadImage =
          imageSrc ||
          (featuredProducts[0]?.imageUrls[0]
            ? resolveMediaUrl(featuredProducts[0].imageUrls[0])
            : null);

        return (
          <section className={cn('sf-hero-bento', vis)} data-sf-hero-arch="bento_showcase">
            <article className="sf-hero-bento__lead">
              <div className="sf-hero-bento__tile-media">
                {block.lottieUrl ? (
                  <LottiePlayer src={block.lottieUrl} height={240} />
                ) : leadImage ? (
                  <img src={leadImage} alt={heroTitle || ''} className="sf-visual sf-visual--image" />
                ) : (
                  <div className="sf-visual sf-visual--tile" aria-hidden="true">
                    <Sparkles className="sf-visual__icon" />
                  </div>
                )}
              </div>
              <div className="sf-hero-bento__tile-body">
                {block.badgeText?.trim() || block.iconId ? (
                  <span className="sf-chip sf-hero__badge">
                    {block.iconId ? (
                      <ExternalIcon iconId={block.iconId} size={16} />
                    ) : (
                      <Sparkles size={12} aria-hidden="true" />
                    )}
                    {block.badgeText?.trim() ? <span>{trDyn(block.badgeText)}</span> : null}
                  </span>
                ) : null}
                {block.title?.trim() ? <h1 className="sf-hero__title">{heroTitle}</h1> : null}
                {block.subtitle?.trim() ? <p className="sf-hero__text">{trDyn(block.subtitle)}</p> : null}
                <CtaButton
                  label={block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : block.ctaLabel}
                  url={block.ctaUrl}
                />
              </div>
            </article>

            {supportingTiles.map((tile) => (
              <button
                key={tile.key}
                type="button"
                className="sf-hero-bento__tile"
                onClick={tile.onClick}
              >
                <div className="sf-hero-bento__tile-media">
                  {tile.imageUrl ? (
                    <img src={tile.imageUrl} alt={tile.title} className="sf-visual sf-visual--image" />
                  ) : (
                    <div className="sf-visual sf-visual--tile" aria-hidden="true">
                      <Package className="sf-visual__icon" />
                    </div>
                  )}
                </div>
                <div className="sf-hero-bento__tile-body">
                  <span className="sf-hero-bento__eyebrow">{tile.eyebrow}</span>
                  <span className="sf-hero-bento__title">{tile.title}</span>
                  <span className="sf-hero-bento__arrow" aria-hidden="true">
                    <ArrowRight size={14} />
                  </span>
                </div>
              </button>
            ))}
          </section>
        );
      }

      return (
        <section className={cn('sf-hero', vis)} data-sf-hero-arch={variant}>
          <div className="sf-hero__copy">
            {block.badgeText?.trim() || block.iconId ? (
              <span className="sf-chip sf-hero__badge">
                {block.iconId ? (
                  <ExternalIcon iconId={block.iconId} size={16} />
                ) : (
                  <Sparkles size={12} aria-hidden="true" />
                )}
                {block.badgeText?.trim() ? <span>{trDyn(block.badgeText)}</span> : null}
              </span>
            ) : null}
            {block.title?.trim() ? <h1 className="sf-hero__title">{heroTitle}</h1> : null}
            {block.subtitle?.trim() ? <p className="sf-hero__text">{trDyn(block.subtitle)}</p> : null}
            {block.bodyText?.trim() ? <p className="sf-hero__text">{trDyn(block.bodyText)}</p> : null}
            <CtaButton
              label={block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : block.ctaLabel}
              url={block.ctaUrl}
            />
          </div>

          {block.lottieUrl ? (
            <div className="sf-hero__media">
              <LottiePlayer src={block.lottieUrl} height={160} />
            </div>
          ) : imageSrc ? (
            <div className="sf-hero__media">
              <img src={imageSrc} alt={heroTitle || ''} className="sf-visual sf-visual--image" />
            </div>
          ) : (
            <div className="sf-hero__art" aria-hidden="true">
              <div className="sf-hero__tile sf-hero__tile--1">
                <div className="sf-visual sf-visual--tile">
                  <Package className="sf-visual__icon" />
                </div>
              </div>
              <div className="sf-hero__tile sf-hero__tile--2">
                <div className="sf-visual sf-visual--tile">
                  <Sparkles className="sf-visual__icon" />
                </div>
              </div>
              <div className="sf-hero__tile sf-hero__tile--4">
                <div className="sf-visual sf-visual--tile">
                  <Layers className="sf-visual__icon" />
                </div>
              </div>
            </div>
          )}
        </section>
      );
    }

    case 'promo_split': {
      const imageSrc = resolveMediaUrl(block.imageUrl);
      const promoTitle = trDyn(block.title);
      return (
        <section className={cn('sf-section sf-promo-split', vis)}>
          <div className="sf-promo-split__copy">
            {block.badgeText?.trim() || block.iconId ? (
              <span className="sf-chip sf-promo-split__badge">
                {block.iconId ? (
                  <ExternalIcon iconId={block.iconId} size={16} />
                ) : (
                  <Sparkles size={12} aria-hidden="true" />
                )}
                {block.badgeText?.trim() ? <span>{trDyn(block.badgeText)}</span> : null}
              </span>
            ) : null}
            {block.title?.trim() ? (
              <h2 className="sf-section__title">{promoTitle}</h2>
            ) : null}
            {block.subtitle?.trim() ? (
              <p className="sf-section__subtitle">{trDyn(block.subtitle)}</p>
            ) : null}
            {block.bodyText?.trim() ? (
              <p className="sf-section__subtitle">{trDyn(block.bodyText)}</p>
            ) : null}
            <div className="sf-promo-split__cta">
              <CtaButton
                label={block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : block.ctaLabel}
                url={block.ctaUrl}
              />
            </div>
          </div>

          <div className="sf-promo-split__media">
            {block.lottieUrl ? (
              <LottiePlayer src={block.lottieUrl} height={160} />
            ) : imageSrc ? (
              <img
                src={imageSrc}
                alt={promoTitle || ''}
                className="sf-visual sf-visual--image"
                loading="lazy"
              />
            ) : (
              <div className="sf-visual sf-visual--tile" aria-hidden="true">
                <Sparkles className="sf-visual__icon" />
              </div>
            )}
          </div>
        </section>
      );
    }

    case 'category_bento': {
      if (!categoriesEnabled || categories.length === 0) return null;
      const catVariant = block.variantStyle ?? 'bento_mosaic';
      const headerNode =
        block.title?.trim() || block.subtitle?.trim() || block.iconId ? (
          <header className="sf-section__head">
            {block.title?.trim() ? (
              <h2 className="sf-section__title">
                {block.iconId ? (
                  <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1.5 align-middle" />
                ) : null}
                {trDyn(block.title)}
              </h2>
            ) : block.iconId ? (
              <ExternalIcon iconId={block.iconId} size={16} />
            ) : null}
            {block.subtitle?.trim() ? (
              <p className="sf-section__subtitle">{trDyn(block.subtitle)}</p>
            ) : null}
          </header>
        ) : null;

      const resolveCategoryMeta = (cat: CategoryResponse) => {
        const matches = featuredProducts.filter(
          (p) => p.categoryId === cat.id || p.categorySlug === cat.slug,
        );
        const firstImg = matches.find((p) => p.imageUrls[0])?.imageUrls[0] ?? null;
        return {
          thumb: firstImg ? resolveMediaUrl(firstImg) : null,
          count: matches.length,
        };
      };

      if (catVariant === 'circle_strip') {
        return (
          <section className={cn('sf-section', vis)} data-sf-cat-arch="circle_strip">
            {headerNode}
            {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={160} /> : null}
            <div className="sf-cat-circle-strip">
              {categories.map((cat) => {
                const label = trDyn(cat.displayName);
                const { thumb, count } = resolveCategoryMeta(cat);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className="sf-cat-circle-item"
                    onClick={() => {
                      onSelectCategory(cat.slug);
                      scrollToTarget('#catalog');
                    }}
                  >
                    <span className="sf-cat-circle-avatar">
                      {thumb ? (
                        <img src={thumb} alt={label} loading="lazy" />
                      ) : (
                        <Layers size={22} aria-hidden="true" />
                      )}
                    </span>
                    <span className="sf-cat-circle-label">{label}</span>
                    {count > 0 ? (
                      <span className="sf-cat-circle-count tabular">
                        {tr(locale, `${count} məhsul`, `${count} items`, `${count} шт.`)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
        );
      }

      if (catVariant === 'editorial_cards') {
        return (
          <section className={cn('sf-section', vis)} data-sf-cat-arch="editorial_cards">
            {headerNode}
            {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={160} /> : null}
            <div className="sf-cat-editorial-grid" style={gridColsVars(block)}>
              {categories.map((cat) => {
                const label = trDyn(cat.displayName);
                const { thumb, count } = resolveCategoryMeta(cat);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className="sf-cat-editorial-card aspect-[3/4]"
                    onClick={() => {
                      onSelectCategory(cat.slug);
                      scrollToTarget('#catalog');
                    }}
                  >
                    <div className="sf-cat-editorial-media">
                      {thumb ? (
                        <img src={thumb} alt={label} loading="lazy" />
                      ) : (
                        <div className="sf-visual sf-visual--tile" aria-hidden="true">
                          <Layers className="sf-visual__icon" />
                        </div>
                      )}
                    </div>
                    <div className="sf-cat-editorial-overlay">
                      <span className="sf-cat-editorial-title">{label}</span>
                      {count > 0 ? (
                        <span className="sf-cat-editorial-count tabular">
                          {tr(locale, `${count} məhsul`, `${count} items`, `${count} шт.`)}
                        </span>
                      ) : null}
                      <span className="sf-cat-editorial-cta">
                        <span>{tr(locale, 'Kəşf et', 'Explore', 'Смотреть')}</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      }

      return (
        <section className={cn('sf-section', vis)} data-sf-cat-arch={catVariant}>
          {headerNode}
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={160} /> : null}
          <div className="sf-semantic-grid" style={gridColsVars(block)}>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="sf-bento-card"
                onClick={() => {
                  onSelectCategory(cat.slug);
                  scrollToTarget('#catalog');
                }}
              >
                <span className="sf-bento-card__icon" aria-hidden="true">
                  <Layers size={18} />
                </span>
                <span className="sf-bento-card__label">{trDyn(cat.displayName)}</span>
                <ArrowRight size={15} className="sf-bento-card__arrow" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      );
    }

    case 'brand_marquee': {
      if (!brandsEnabled || activeBrands.length === 0) return null;
      return (
        <section className={cn('sf-card sf-brand-strip', vis)}>
          <div className="sf-brand-strip__label">
            {block.iconId ? (
              <ExternalIcon iconId={block.iconId} size={16} />
            ) : (
              <Award size={14} aria-hidden="true" />
            )}
            <span>
              {block.title?.trim()
                ? trDyn(block.title)
                : tr(locale, 'Brendlər', 'Brands', 'Бренды')}
            </span>
          </div>
          <div className="sf-brand-strip__items">
            {activeBrands.map((brand) => {
              const logoSrc = resolveMediaUrl(brand.logoUrl);
              if (!canSearchByBrand) {
                return (
                  <span key={brand.id} className="sf-chip sf-brand-strip__item">
                    {logoSrc ? (
                      <img src={logoSrc} alt={brand.name} className="sf-brand-strip__logo" />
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
                  onClick={() => onSelectBrand(brand.name)}
                  className={cn('sf-pill sf-brand-strip__item', isSelected && 'is-active')}
                >
                  {logoSrc ? (
                    <img src={logoSrc} alt={brand.name} className="sf-brand-strip__logo" />
                  ) : null}
                  <span>{brand.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      );
    }

    case 'trust_badges': {
      const items = [
        {
          icon: Truck,
          title: tr(locale, 'Sürətli Çatdırılma', 'Fast Delivery', 'Быстрая доставка'),
          desc: tr(
            locale,
            'Şəhərdaxili eyni gün və ya növbəti gün kuryer.',
            'Same-day or next-day courier across the city.',
            'Курьерская доставка по городу в тот же или на следующий день.',
          ),
        },
        {
          icon: ShieldCheck,
          title: tr(locale, 'Rəsmi Zəmanət', 'Official Warranty', 'Официальная гарантия'),
          desc: tr(
            locale,
            'Orijinal məhsullar və tam istehsalçı zəmanəti.',
            'Verified products with manufacturer guarantee.',
            'Оригинальные товары с полной гарантией производителя.',
          ),
        },
        {
          icon: RotateCcw,
          title: tr(locale, 'Asan Qaytarma', 'Easy Returns', 'Лёгкий возврат'),
          desc: tr(
            locale,
            '14 gün ərzində rahat dəyişdirmə və geri qaytarma.',
            '14-day hassle-free exchange and return support.',
            'Удобный обмен и возврат в течение 14 дней.',
          ),
        },
        {
          icon: CheckCircle2,
          title: tr(locale, 'Şəffaf Ödəniş', 'Transparent Pricing', 'Прозрачная оплата'),
          desc: tr(
            locale,
            'Qapıda nağd ödəniş və ya kartla köçürmə imkanı.',
            'Pay cash on delivery or direct bank transfer.',
            'Оплата наличными при получении или банковским переводом.',
          ),
        },
      ];

      return (
        <section className={cn('sf-section', vis)}>
          {block.title?.trim() || block.subtitle?.trim() || block.iconId ? (
            <header className="sf-section__head">
              {block.title?.trim() ? (
                <h2 className="sf-section__title">
                  {block.iconId ? (
                    <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1.5 align-middle" />
                  ) : null}
                  {trDyn(block.title)}
                </h2>
              ) : block.iconId ? (
                <ExternalIcon iconId={block.iconId} size={16} />
              ) : null}
              {block.subtitle?.trim() ? (
                <p className="sf-section__subtitle">{trDyn(block.subtitle)}</p>
              ) : null}
            </header>
          ) : null}
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={160} /> : null}
          <div className="sf-semantic-grid" style={gridColsVars(block)}>
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="sf-trust-card">
                  <div className="sf-trust-card__icon" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <h3 className="sf-trust-card__title">{item.title}</h3>
                  <p className="sf-trust-card__desc">{item.desc}</p>
                </article>
              );
            })}
          </div>
        </section>
      );
    }

    case 'featured_products': {
      const limit = Math.max(1, block.columnsDesktop || 4);
      const visibleProducts = featuredProducts.slice(0, limit);
      if (visibleProducts.length === 0) return null;
      return (
        <section className={cn('sf-section', vis)}>
          <header className="sf-section__head">
            {block.title?.trim() ? (
              <h2 className="sf-section__title">
                {block.iconId ? (
                  <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1.5 align-middle" />
                ) : null}
                {trDyn(block.title)}
              </h2>
            ) : null}
            {block.subtitle?.trim() ? (
              <p className="sf-section__subtitle">{trDyn(block.subtitle)}</p>
            ) : null}
          </header>
          <div className="sf-semantic-grid" style={gridColsVars(block)}>
            {visibleProducts.map((product) => {
              const thumb = resolveMediaUrl(product.imageUrls[0]);
              const productTitle = trDyn(product.title);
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
                <article key={product.id} className="sf-card">
                  <div className="sf-card__media">
                    <Link
                      to={`/s/${slug}/p/${product.slug}`}
                      style={{ display: 'block', width: '100%', height: '100%' }}
                    >
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={productTitle}
                          className="sf-visual sf-visual--image"
                          loading="lazy"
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
                  </div>
                  <div className="sf-card__body">
                    <h3 className="sf-card__title">
                      <Link to={`/s/${slug}/p/${product.slug}`}>{productTitle}</Link>
                    </h3>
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
                    </div>
                    {cartEnabled ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(product.id)}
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
        </section>
      );
    }

    case 'faq_accordion': {
      const configuredFaqs = (support?.faqs ?? []).filter(
        (f) => f.question.trim() && f.answer.trim(),
      );
      const faqs =
        configuredFaqs.length > 0
          ? configuredFaqs
          : [
              {
                id: 'faq-delivery',
                question: tr(
                  locale,
                  'Çatdırılma nə qədər vaxt aparır?',
                  'How long does delivery take?',
                  'Сколько времени занимает доставка?',
                ),
                answer: tr(
                  locale,
                  'Şəhərdaxili sifarişlər adətən 24 saat ərzində, regionlara isə 2-4 iş günü müddətində çatdırılır.',
                  'City orders are typically delivered within 24 hours; regional shipments arrive within 2-4 business days.',
                  'Заказы по городу обычно доставляются в течение 24 часов, в регионы — за 2–4 рабочих дня.',
                ),
              },
              {
                id: 'faq-payment',
                question: tr(
                  locale,
                  'Hansı ödəniş üsulları mövcuddur?',
                  'Which payment methods are accepted?',
                  'Какие способы оплаты доступны?',
                ),
                answer: tr(
                  locale,
                  'Sifariş zamanı qapıda nağd ödəniş və ya kartla köçürmə üsulunu seçə bilərsiniz.',
                  'You can pay cash on delivery or via bank card transfer at checkout.',
                  'Вы можете оплатить наличными при получении или переводом на банковскую карту при оформлении заказа.',
                ),
              },
              {
                id: 'faq-tracking',
                question: tr(
                  locale,
                  'Sifarişimi necə izləyə bilərəm?',
                  'How can I track my order?',
                  'Как я могу отследить свой заказ?',
                ),
                answer: tr(
                  locale,
                  'Yuxarı menyudakı Sifarişi İzlə bölməsinə sifariş nömrənizi daxil edərək canlı statusu görə bilərsiniz.',
                  'Use your order number on the Track Order page in the top navigation to see real-time status updates.',
                  'Введите номер заказа на странице отслеживания в верхнем меню, чтобы увидеть актуальный статус.',
                ),
              },
            ];

      return (
        <section className={cn('sf-section', vis)}>
          {block.title?.trim() || block.subtitle?.trim() || block.iconId ? (
            <header className="sf-section__head">
              {block.title?.trim() ? (
                <h2 className="sf-section__title">
                  {block.iconId ? (
                    <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1.5 align-middle" />
                  ) : null}
                  {trDyn(block.title)}
                </h2>
              ) : block.iconId ? (
                <ExternalIcon iconId={block.iconId} size={16} />
              ) : null}
              {block.subtitle?.trim() ? (
                <p className="sf-section__subtitle">{trDyn(block.subtitle)}</p>
              ) : null}
            </header>
          ) : null}
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={160} /> : null}
          <div className="sf-faq-list">
            {faqs.map((faq) => (
              <details key={faq.id} className="sf-faq-item">
                <summary className="sf-faq-item__q">
                  <span>{configuredFaqs.length > 0 ? trDyn(faq.question) : faq.question}</span>
                  <ChevronDown size={16} aria-hidden="true" className="sf-faq-item__chev" />
                </summary>
                <div className="sf-faq-item__a">
                  {configuredFaqs.length > 0 ? trDyn(faq.answer) : faq.answer}
                </div>
              </details>
            ))}
          </div>
        </section>
      );
    }

    case 'newsletter_cta': {
      function handleSubscribe(e: FormEvent) {
        e.preventDefault();
        const email = newsletterEmail.trim();
        if (!email) return;
        setSubscribed(true);
        setNewsletterEmail('');
        toast.success(
          tr(
            locale,
            'Abunəlik qeydə alındı! Yeni məhsul və kampaniyalar barədə məlumat alacaqsınız.',
            'Subscribed! We will notify you about new drops and offers.',
            'Подписка оформлена! Мы сообщим вам о новинках и акциях.',
          ),
        );
      }

      return (
        <section className={cn('sf-section sf-newsletter', vis)}>
          <div className="sf-newsletter__copy">
            {block.badgeText?.trim() || block.iconId ? (
              <span className="sf-chip sf-newsletter__badge">
                {block.iconId ? (
                  <ExternalIcon iconId={block.iconId} size={16} />
                ) : (
                  <Mail size={12} aria-hidden="true" />
                )}
                {block.badgeText?.trim() ? <span>{trDyn(block.badgeText)}</span> : null}
              </span>
            ) : null}
            {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={160} /> : null}
            {block.title?.trim() ? <h2 className="sf-section__title">{trDyn(block.title)}</h2> : null}
            {block.subtitle?.trim() ? (
              <p className="sf-section__subtitle">{trDyn(block.subtitle)}</p>
            ) : null}
          </div>
          <form className="sf-newsletter__form" onSubmit={handleSubscribe}>
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => {
                setSubscribed(false);
                setNewsletterEmail(e.target.value);
              }}
              placeholder={tr(locale, 'E-poçt ünvanınızı daxil edin', 'Enter your email address', 'Введите ваш эл. адрес')}
              aria-label={tr(locale, 'E-poçt ünvanı', 'Email address', 'Эл. адрес')}
              className="sf-newsletter__input"
            />
            <button type="submit" className="sf-btn sf-btn--primary">
              <span>
                {block.ctaLabel?.trim()
                  ? trDyn(block.ctaLabel)
                  : tr(locale, 'Abunə Ol', 'Subscribe', 'Подписаться')}
              </span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
            {subscribed ? (
              <span className="sf-newsletter__ok" role="status">
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>{tr(locale, 'Təsdiqləndi', 'Confirmed', 'Подтверждено')}</span>
              </span>
            ) : null}
          </form>
        </section>
      );
    }

    case 'section_divider': {
      const dividerId = block.variantStyle || theme?.atoms?.dividerAssetId || theme?.atoms?.dividerStyle || 'hairline';
      const label = block.badgeText?.trim() ? trDyn(block.badgeText) : null;
      const customColor = block.sectionStyle?.borderColor || theme?.atoms?.dividerColor || null;
      const customStroke = block.sectionStyle?.dividerStrokeWidth ?? theme?.atoms?.dividerThicknessPx ?? null;
      const customHeight = block.sectionStyle?.dividerHeightPx ?? null;
      const svgAsset = findDividerById(dividerId);

      if (svgAsset) {
        return (
          <div
            className={cn('sf-divider', 'sf-divider--asset', vis)}
            role="separator"
            aria-hidden={!label}
          >
            {label ? (
              <>
                <DynamicDividerSvg
                  dividerId={dividerId}
                  position="inline"
                  color={customColor}
                  heightPx={customHeight}
                  strokeWidth={customStroke}
                  style={{ flex: 1, minWidth: 0 }}
                />
                <span className="sf-divider__label">{label}</span>
                <DynamicDividerSvg
                  dividerId={dividerId}
                  position="inline"
                  color={customColor}
                  heightPx={customHeight}
                  strokeWidth={customStroke}
                  style={{ flex: 1, minWidth: 0 }}
                />
              </>
            ) : (
              <DynamicDividerSvg
                dividerId={dividerId}
                position="inline"
                color={customColor}
                heightPx={customHeight}
                strokeWidth={customStroke}
              />
            )}
          </div>
        );
      }

      return (
        <div
          className={cn('sf-divider', vis)}
          data-sf-divider-style={dividerId}
          role="separator"
          aria-hidden={!label}
        >
          <span className="sf-divider__line" />
          {label ? <span className="sf-divider__label">{label}</span> : null}
          {label ? <span className="sf-divider__line" /> : null}
        </div>
      );
    }

    case 'section_spacer': {
      const size =
        block.variantStyle === 'xs' ||
        block.variantStyle === 'sm' ||
        block.variantStyle === 'md' ||
        block.variantStyle === 'lg' ||
        block.variantStyle === 'xl'
          ? block.variantStyle
          : 'md';
      return (
        <div
          className={cn('sf-spacer', vis)}
          data-sf-spacer-size={size}
          aria-hidden="true"
        />
      );
    }

    default:
      return null;
  }
  };

  if (block.sectionStyle?.headingFont) {
    ensureGoogleFontLoaded(block.sectionStyle.headingFont);
  }
  if (block.sectionStyle?.bodyFont) {
    ensureGoogleFontLoaded(block.sectionStyle.bodyFont);
  }

  return wrapWithSectionStyle(renderSection(), block, theme);
}
