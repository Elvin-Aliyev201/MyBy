import { useState, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Layers,
  Mail,
  Package,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { formatCurrency, resolveMediaUrl } from '@/lib/format';
import { sanitizeHref } from '@/lib/safeUrl';
import { useTranslation } from '@/i18n/useTranslation';
import { StorefrontBannerSlot } from '@/components/storefront/StorefrontBannerSlot';
import { identityTranslate, type DynamicTranslateFn } from '@/hooks/useDynamicTranslations';
import type {
  BannerWidgetConfig,
  BrandResponse,
  CategoryResponse,
  DiscoveryProductResponse,
  SemanticBlockConfig,
  SupportConfig,
} from '@/types/api';

interface StorefrontMainSectionProps {
  slug: string;
  block: SemanticBlockConfig;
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

export function StorefrontMainSection({
  slug,
  block,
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
  tr = identityTranslate,
}: StorefrontMainSectionProps) {
  const { locale, t } = useTranslation();
  const isEn = locale === 'en';
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  if (!block.enabled || (!block.visibleDesktop && !block.visibleMobile)) {
    return null;
  }

  const vis = visibilityClass(block);

  switch (block.type) {
    case 'hero_banner': {
      const hasTopBarBanners =
        bannersEnabled && banners.some((b) => b.enabled && b.placementSlot === 'top_bar');
      if (hasTopBarBanners) {
        const translatedBanners = banners.map((b) => ({
          ...b,
          title: tr(b.title),
          subtitle: b.subtitle ? tr(b.subtitle) : b.subtitle,
          badgeText: b.badgeText ? tr(b.badgeText) : b.badgeText,
          ctaLabel: b.ctaLabel ? tr(b.ctaLabel) : b.ctaLabel,
        }));
        return (
          <div className={cn('sf-section', vis)}>
            <StorefrontBannerSlot banners={translatedBanners} slotKey="top_bar" />
          </div>
        );
      }

      const imageSrc = resolveMediaUrl(block.imageUrl);
      const heroTitle = tr(block.title);
      return (
        <section className={cn('sf-hero', vis)}>
          <div className="sf-hero__copy">
            {block.badgeText?.trim() ? (
              <span className="sf-chip sf-hero__badge">
                <Sparkles size={12} aria-hidden="true" />
                <span>{tr(block.badgeText)}</span>
              </span>
            ) : null}
            {block.title?.trim() ? <h1 className="sf-hero__title">{heroTitle}</h1> : null}
            {block.subtitle?.trim() ? <p className="sf-hero__text">{tr(block.subtitle)}</p> : null}
            {block.bodyText?.trim() ? <p className="sf-hero__text">{tr(block.bodyText)}</p> : null}
            <CtaButton
              label={block.ctaLabel?.trim() ? tr(block.ctaLabel) : block.ctaLabel}
              url={block.ctaUrl}
            />
          </div>

          {imageSrc ? (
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
      const promoTitle = tr(block.title);
      return (
        <section className={cn('sf-section sf-promo-split', vis)}>
          <div className="sf-promo-split__copy">
            {block.badgeText?.trim() ? (
              <span className="sf-chip sf-promo-split__badge">
                <Sparkles size={12} aria-hidden="true" />
                <span>{tr(block.badgeText)}</span>
              </span>
            ) : null}
            {block.title?.trim() ? (
              <h2 className="sf-section__title">{promoTitle}</h2>
            ) : null}
            {block.subtitle?.trim() ? (
              <p className="sf-section__subtitle">{tr(block.subtitle)}</p>
            ) : null}
            {block.bodyText?.trim() ? (
              <p className="sf-section__subtitle">{tr(block.bodyText)}</p>
            ) : null}
            <div className="sf-promo-split__cta">
              <CtaButton
                label={block.ctaLabel?.trim() ? tr(block.ctaLabel) : block.ctaLabel}
                url={block.ctaUrl}
              />
            </div>
          </div>

          <div className="sf-promo-split__media">
            {imageSrc ? (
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
      return (
        <section className={cn('sf-section', vis)}>
          {block.title?.trim() || block.subtitle?.trim() ? (
            <header className="sf-section__head">
              {block.title?.trim() ? <h2 className="sf-section__title">{tr(block.title)}</h2> : null}
              {block.subtitle?.trim() ? (
                <p className="sf-section__subtitle">{tr(block.subtitle)}</p>
              ) : null}
            </header>
          ) : null}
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
                <span className="sf-bento-card__label">{tr(cat.displayName)}</span>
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
            <Award size={14} aria-hidden="true" />
            <span>{block.title?.trim() ? tr(block.title) : isEn ? 'Brands' : 'Brendlər'}</span>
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
      const items = isEn
        ? [
            {
              icon: Truck,
              title: 'Fast Delivery',
              desc: 'Same-day or next-day courier across the city.',
            },
            {
              icon: ShieldCheck,
              title: 'Official Warranty',
              desc: 'Verified products with manufacturer guarantee.',
            },
            {
              icon: RotateCcw,
              title: 'Easy Returns',
              desc: '14-day hassle-free exchange and return support.',
            },
            {
              icon: CheckCircle2,
              title: 'Transparent Pricing',
              desc: 'Pay cash on delivery or direct bank transfer.',
            },
          ]
        : [
            {
              icon: Truck,
              title: 'Sürətli Çatdırılma',
              desc: 'Şəhərdaxili eyni gün və ya növbəti gün kuryer.',
            },
            {
              icon: ShieldCheck,
              title: 'Rəsmi Zəmanət',
              desc: 'Orijinal məhsullar və tam istehsalçı zəmanəti.',
            },
            {
              icon: RotateCcw,
              title: 'Asan Qaytarma',
              desc: '14 gün ərzində rahat dəyişdirmə və geri qaytarma.',
            },
            {
              icon: CheckCircle2,
              title: 'Şəffaf Ödəniş',
              desc: 'Qapıda nağd ödəniş və ya kartla köçürmə imkanı.',
            },
          ];

      return (
        <section className={cn('sf-section', vis)}>
          {block.title?.trim() || block.subtitle?.trim() ? (
            <header className="sf-section__head">
              {block.title?.trim() ? <h2 className="sf-section__title">{tr(block.title)}</h2> : null}
              {block.subtitle?.trim() ? (
                <p className="sf-section__subtitle">{tr(block.subtitle)}</p>
              ) : null}
            </header>
          ) : null}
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
            {block.title?.trim() ? <h2 className="sf-section__title">{tr(block.title)}</h2> : null}
            {block.subtitle?.trim() ? (
              <p className="sf-section__subtitle">{tr(block.subtitle)}</p>
            ) : null}
          </header>
          <div className="sf-semantic-grid" style={gridColsVars(block)}>
            {visibleProducts.map((product) => {
              const thumb = resolveMediaUrl(product.imageUrls[0]);
              const productTitle = tr(product.title);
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
          : isEn
            ? [
                {
                  id: 'faq-delivery',
                  question: 'How long does delivery take?',
                  answer:
                    'City orders are typically delivered within 24 hours; regional shipments arrive within 2-4 business days.',
                },
                {
                  id: 'faq-payment',
                  question: 'Which payment methods are accepted?',
                  answer:
                    'You can pay cash on delivery or via bank card transfer at checkout.',
                },
                {
                  id: 'faq-tracking',
                  question: 'How can I track my order?',
                  answer:
                    'Use your order number on the Track Order page in the top navigation to see real-time status updates.',
                },
              ]
            : [
                {
                  id: 'faq-delivery',
                  question: 'Çatdırılma nə qədər vaxt aparır?',
                  answer:
                    'Şəhərdaxili sifarişlər adətən 24 saat ərzində, regionlara isə 2-4 iş günü müddətində çatdırılır.',
                },
                {
                  id: 'faq-payment',
                  question: 'Hansı ödəniş üsulları mövcuddur?',
                  answer:
                    'Sifariş zamanı qapıda nağd ödəniş və ya kartla köçürmə üsulunu seçə bilərsiniz.',
                },
                {
                  id: 'faq-tracking',
                  question: 'Sifarişimi necə izləyə bilərəm?',
                  answer:
                    'Yuxarı menyudakı Sifarişi İzlə bölməsinə sifariş nömrənizi daxil edərək canlı statusu görə bilərsiniz.',
                },
              ];

      return (
        <section className={cn('sf-section', vis)}>
          {block.title?.trim() || block.subtitle?.trim() ? (
            <header className="sf-section__head">
              {block.title?.trim() ? <h2 className="sf-section__title">{tr(block.title)}</h2> : null}
              {block.subtitle?.trim() ? (
                <p className="sf-section__subtitle">{tr(block.subtitle)}</p>
              ) : null}
            </header>
          ) : null}
          <div className="sf-faq-list">
            {faqs.map((faq) => (
              <details key={faq.id} className="sf-faq-item">
                <summary className="sf-faq-item__q">
                  <span>{tr(faq.question)}</span>
                  <ChevronDown size={16} aria-hidden="true" className="sf-faq-item__chev" />
                </summary>
                <div className="sf-faq-item__a">{tr(faq.answer)}</div>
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
          isEn
            ? 'Subscribed! We will notify you about new drops and offers.'
            : 'Abunəlik qeydə alındı! Yeni məhsul və kampaniyalar barədə məlumat alacaqsınız.',
        );
      }

      return (
        <section className={cn('sf-section sf-newsletter', vis)}>
          <div className="sf-newsletter__copy">
            {block.badgeText?.trim() ? (
              <span className="sf-chip sf-newsletter__badge">
                <Mail size={12} aria-hidden="true" />
                <span>{tr(block.badgeText)}</span>
              </span>
            ) : null}
            {block.title?.trim() ? <h2 className="sf-section__title">{tr(block.title)}</h2> : null}
            {block.subtitle?.trim() ? (
              <p className="sf-section__subtitle">{tr(block.subtitle)}</p>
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
              placeholder={isEn ? 'Enter your email address' : 'E-poçt ünvanınızı daxil edin'}
              aria-label={isEn ? 'Email address' : 'E-poçt ünvanı'}
              className="sf-newsletter__input"
            />
            <button type="submit" className="sf-btn sf-btn--primary">
              <span>{block.ctaLabel?.trim() ? tr(block.ctaLabel) : isEn ? 'Subscribe' : 'Abunə Ol'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
            {subscribed ? (
              <span className="sf-newsletter__ok" role="status">
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>{isEn ? 'Confirmed' : 'Təsdiqləndi'}</span>
              </span>
            ) : null}
          </form>
        </section>
      );
    }

    default:
      return null;
  }
}
