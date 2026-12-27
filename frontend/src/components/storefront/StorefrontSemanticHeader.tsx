import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  Heart,
  LayoutList,
  MapPin,
  PackageSearch,
  Phone,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { resolveMediaUrl } from '@/lib/format';
import { sanitizeHref } from '@/lib/safeUrl';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { DynamicFilterWidget } from '@/components/storefront/DynamicFilterWidget';
import { StorefrontNavItems } from '@/components/storefront/StorefrontNavItems';
import { StorefrontPredictiveSearch } from '@/components/storefront/StorefrontPredictiveSearch';
import { ZoneBackgroundMedia } from '@/components/storefront/ZoneBackgroundMedia';
import { DynamicDividerSvg } from '@/lib/dividerCatalog';
import { resolveZoneStyleVars } from '@/lib/themeVars';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { identityTranslate, type DynamicTranslateFn } from '@/hooks/useDynamicTranslations';
import type {
  CategoryResponse,
  DiscoveryFilterInput,
  DiscoveryFilterWidgetResponse,
  DiscoverySearchWidgetResponse,
  DiscoverySlotResponse,
  HeaderLayoutVariant,
  HeaderZoneConfig,
  NavigationItemConfig,
  SemanticBlockConfig,
} from '@/types/api';

interface StorefrontSemanticHeaderProps {
  slug: string;
  storeTitle: string;
  storeInitial: string;
  storeLogoUrl?: string | null;
  header: HeaderZoneConfig;
  headerSlot?: DiscoverySlotResponse;
  topBarSlot?: DiscoverySlotResponse;
  headerSearchWidget?: DiscoverySearchWidgetResponse;
  headerNavs: NavigationItemConfig[];
  topBarNavs: NavigationItemConfig[];
  categories: CategoryResponse[];
  categoriesEnabled: boolean;
  customersEnabled: boolean;
  wishlistEnabled: boolean;
  cartEnabled: boolean;
  hasTopBarExtras: boolean;
  categorySlug: string | null;
  searchInput: string;
  filterInputs: Record<string, DiscoveryFilterInput>;
  cartItemCount: number;
  wishlistCount: number;
  customerFirstName: string;
  hasCustomerSession: boolean;
  resolveWidget: (
    widgetId: string,
    fallback: DiscoveryFilterWidgetResponse,
  ) => DiscoveryFilterWidgetResponse;
  onResetCatalog: () => void;
  onSelectCategory: (slug: string | null) => void;
  onSearchChange: (searchId: string, value: string) => void;
  onUpdateFilter: (filterId: string, next: DiscoveryFilterInput | null) => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  tr?: DynamicTranslateFn;
}

function resolveSafeHeaderLink(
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

type ResolvedHeaderArch =
  | 'luxury_editorial'
  | 'floating_pill'
  | 'double_deck'
  | 'retail_marketplace';

function resolveHeaderArch(
  variant: HeaderLayoutVariant | null | undefined,
): ResolvedHeaderArch {
  switch (variant) {
    case 'luxury_editorial':
    case 'centered_logo':
    case 'minimal':
      return 'luxury_editorial';
    case 'floating_pill':
      return 'floating_pill';
    case 'double_deck':
      return 'double_deck';
    case 'retail_marketplace':
    case 'retail_two_row':
    case 'classic':
    default:
      return 'retail_marketplace';
  }
}

function visibilityClass(block: SemanticBlockConfig): string {
  return cn(
    !block.visibleDesktop && 'sf-hide-desktop',
    !block.visibleMobile && 'sf-hide-mobile',
  );
}

function scrollToHash(href: string) {
  const id = href.slice(1);
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function StorefrontSemanticHeader({
  slug,
  storeTitle,
  storeInitial,
  storeLogoUrl,
  header,
  headerSlot,
  topBarSlot,
  headerSearchWidget,
  headerNavs,
  topBarNavs,
  categories,
  categoriesEnabled,
  customersEnabled,
  wishlistEnabled,
  cartEnabled,
  hasTopBarExtras,
  categorySlug,
  searchInput,
  filterInputs,
  cartItemCount,
  wishlistCount,
  customerFirstName,
  hasCustomerSession,
  resolveWidget,
  onResetCatalog,
  onSelectCategory,
  onSearchChange,
  onUpdateFilter,
  onOpenWishlist,
  onOpenCart,
  tr: trDyn = identityTranslate,
}: StorefrontSemanticHeaderProps) {
  const { t, locale } = useTranslation();

  const layoutVariant: HeaderLayoutVariant = header.layoutVariant ?? 'classic';
  const resolvedArch = resolveHeaderArch(header.layoutVariant);
  const isLuxuryEditorial = resolvedArch === 'luxury_editorial';
  const isFloatingPill = resolvedArch === 'floating_pill';
  const isDoubleDeck = resolvedArch === 'double_deck';
  const transparentOverlay = Boolean(header.transparentOverlay);
  const enableMegaMenu = Boolean(header.enableMegaMenu);

  const [isAtTop, setIsAtTop] = useState(true);
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [activeRootId, setActiveRootId] = useState<string | null>(null);
  const [isCompactViewport, setIsCompactViewport] = useState(false);
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const megaRef = useRef<HTMLDivElement | null>(null);
  const searchOverlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 720px)');
    const sync = () => setIsCompactViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!transparentOverlay) {
      setIsAtTop(false);
      return;
    }
    const handleScroll = () => {
      setIsAtTop(window.scrollY < 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [transparentOverlay]);

  const announcementMessages = useMemo(() => {
    const list = (header.announcementMessages ?? [])
      .map((msg) => msg.trim())
      .filter(Boolean);
    if (list.length > 0) return list;
    const single = header.announcementText?.trim();
    return single ? [single] : [];
  }, [header.announcementMessages, header.announcementText]);

  const announcementIntervalSec = Math.max(2, header.announcementIntervalSec ?? 4);

  useEffect(() => {
    setAnnouncementIdx(0);
  }, [announcementMessages.length]);

  useEffect(() => {
    if (announcementMessages.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % announcementMessages.length);
    }, announcementIntervalSec * 1000);
    return () => window.clearInterval(timer);
  }, [announcementMessages.length, announcementIntervalSec]);

  useEffect(() => {
    if (!megaOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMegaOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [megaOpen]);

  useEffect(() => {
    if (!isLuxuryEditorial && searchOverlayOpen) {
      setSearchOverlayOpen(false);
      return;
    }
    if (!searchOverlayOpen) return;
    const inputEl = searchOverlayRef.current?.querySelector('input');
    inputEl?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOverlayOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isLuxuryEditorial, searchOverlayOpen]);

  const categoryTree = useMemo(() => {
    const roots = categories.filter((c) => !c.parentId);
    const childrenByParent = new Map<string, CategoryResponse[]>();
    for (const c of categories) {
      if (!c.parentId) continue;
      const arr = childrenByParent.get(c.parentId) ?? [];
      arr.push(c);
      childrenByParent.set(c.parentId, arr);
    }
    const hasChildren = childrenByParent.size > 0;
    return { roots, childrenByParent, hasChildren };
  }, [categories]);

  useEffect(() => {
    if (!megaOpen) return;
    if (categoryTree.roots.length === 0) {
      setActiveRootId(null);
      return;
    }
    const selectedCategory = categorySlug
      ? categories.find((c) => c.slug === categorySlug)
      : undefined;
    const preferredRootId = selectedCategory
      ? (selectedCategory.parentId ?? selectedCategory.id)
      : undefined;
    if (preferredRootId && categoryTree.roots.some((r) => r.id === preferredRootId)) {
      setActiveRootId(preferredRootId);
      return;
    }
    setActiveRootId((prev) =>
      prev && categoryTree.roots.some((r) => r.id === prev)
        ? prev
        : categoryTree.roots[0].id,
    );
  }, [megaOpen, categoryTree.roots, categories, categorySlug]);

  const activeRoot = useMemo(
    () =>
      categoryTree.roots.find((r) => r.id === activeRootId) ??
      categoryTree.roots[0] ??
      null,
    [categoryTree.roots, activeRootId],
  );

  const activeRootChildren = useMemo(
    () => (activeRoot ? (categoryTree.childrenByParent.get(activeRoot.id) ?? []) : []),
    [activeRoot, categoryTree.childrenByParent],
  );

  const trackOrderHref = `/s/${slug}/track`;
  const hasUtilityTrackLink = useMemo(
    () =>
      (header.utilityLinks ?? []).some((item) => {
        const url = item.url?.trim().toLowerCase() ?? '';
        return url === trackOrderHref.toLowerCase() || url.endsWith('/track');
      }),
    [header.utilityLinks, trackOrderHref],
  );

  const activeAnnouncement =
    announcementMessages[announcementIdx % Math.max(1, announcementMessages.length)] ?? '';

  const announcementCta = resolveSafeHeaderLink(header.announcementCtaUrl);

  const allBarBlocks = [
    ...header.leftBlocks,
    ...header.centerBlocks,
    ...header.rightBlocks,
  ];
  const navBlock = allBarBlocks.find(
    (b) => b.enabled && b.type === 'nav_links' && (b.visibleDesktop || b.visibleMobile),
  );

  function renderHeaderBlock(block: SemanticBlockConfig): React.ReactNode {
    if (!block.enabled || (!block.visibleDesktop && !block.visibleMobile)) {
      return null;
    }
    const vis = visibilityClass(block);

    switch (block.type) {
      case 'logo': {
        const logoSrc = resolveMediaUrl(block.imageUrl || storeLogoUrl);
        const brandLabel = block.title?.trim() ? trDyn(block.title) : storeTitle;
        return (
          <Link key={block.id} to={`/s/${slug}`} className={cn('sf-brand', vis)}>
            {logoSrc ? (
              <img src={logoSrc} alt={brandLabel} className="sf-mark sf-mark--img" />
            ) : (
              <span className="sf-mark" aria-hidden="true">
                {storeInitial}
              </span>
            )}
            <span className="sf-brand__name">{brandLabel}</span>
          </Link>
        );
      }

      case 'catalog_button': {
        const showMega = enableMegaMenu && categoriesEnabled && categories.length > 0;
        if (!showMega) {
          return (
            <button
              key={block.id}
              type="button"
              className={cn('sf-catalog-btn', vis)}
              onClick={onResetCatalog}
            >
              <LayoutList aria-hidden="true" />
              <span>{block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : t.storefront.catalog}</span>
            </button>
          );
        }
        return (
          <div
            key={block.id}
            ref={megaRef}
            className={cn('sf-megamenu-wrap', vis)}
          >
            <button
              type="button"
              className="sf-catalog-btn"
              aria-expanded={megaOpen}
              aria-haspopup="true"
              onClick={() => setMegaOpen((prev) => !prev)}
            >
              <LayoutList aria-hidden="true" />
              <span>{block.ctaLabel?.trim() ? trDyn(block.ctaLabel) : t.storefront.catalog}</span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>
            {megaOpen ? (
              <div
                className="sf-megamenu"
                role="menu"
                style={{
                  minWidth: 0,
                  width: isCompactViewport
                    ? 'min(360px, calc(100vw - 24px))'
                    : 'min(780px, calc(100vw - 32px))',
                  maxWidth: 'calc(100vw - 24px)',
                  maxHeight: 'min(74vh, 560px)',
                  overflowY: 'auto',
                  overscrollBehavior: 'contain',
                  padding: isCompactViewport ? '14px' : '18px',
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isCompactViewport
                      ? 'minmax(0, 1fr)'
                      : 'minmax(200px, 240px) minmax(0, 1fr)',
                    gap: isCompactViewport ? '14px' : '20px',
                    alignItems: 'start',
                  }}
                >
                  <div
                    role="tablist"
                    aria-label={t.categories.title}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                      paddingRight: isCompactViewport ? 0 : '12px',
                      borderRight: isCompactViewport ? 'none' : '1px solid var(--sf-border)',
                      borderBottom: isCompactViewport ? '1px solid var(--sf-border)' : 'none',
                      paddingBottom: isCompactViewport ? '12px' : 0,
                      maxHeight: isCompactViewport ? '220px' : '380px',
                      overflowY: 'auto',
                    }}
                  >
                    {categoryTree.roots.map((root) => {
                      const kids = categoryTree.childrenByParent.get(root.id) ?? [];
                      const isFocused = activeRoot?.id === root.id;
                      const isCurrent = categorySlug === root.slug;
                      return (
                        <button
                          key={root.id}
                          type="button"
                          role="tab"
                          aria-selected={isFocused}
                          className={cn(
                            'sf-megamenu__heading',
                            (isCurrent || isFocused) && 'is-active',
                          )}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            width: '100%',
                            textAlign: 'left',
                            padding: '9px 10px',
                            borderRadius: '10px',
                            background: isFocused
                              ? 'color-mix(in srgb, var(--sf-primary, #111827) 8%, transparent)'
                              : 'transparent',
                            margin: 0,
                            fontSize: '13.5px',
                            fontWeight: isFocused || isCurrent ? 600 : 500,
                          }}
                          onMouseEnter={() => {
                            if (!isCompactViewport) setActiveRootId(root.id);
                          }}
                          onFocus={() => setActiveRootId(root.id)}
                          onClick={() => {
                            if (isCompactViewport && kids.length > 0 && !isFocused) {
                              setActiveRootId(root.id);
                              return;
                            }
                            onSelectCategory(root.slug);
                            setMegaOpen(false);
                          }}
                        >
                          <span
                            style={{
                              minWidth: 0,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {trDyn(root.displayName)}
                          </span>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              flexShrink: 0,
                              opacity: isFocused ? 0.9 : 0.45,
                            }}
                          >
                            {kids.length > 0 ? (
                              <span style={{ fontSize: '11px' }} className="tabular">
                                {kids.length}
                              </span>
                            ) : null}
                            <ChevronRight size={13} aria-hidden="true" />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    style={{
                      minWidth: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                    }}
                  >
                    {activeRoot ? (
                      <>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            paddingBottom: '10px',
                            borderBottom: '1px solid var(--sf-border)',
                          }}
                        >
                          <button
                            type="button"
                            className="sf-megamenu__heading"
                            style={{
                              margin: 0,
                              padding: 0,
                              fontSize: '15px',
                              fontWeight: 700,
                              textAlign: 'left',
                            }}
                            onClick={() => {
                              onSelectCategory(activeRoot.slug);
                              setMegaOpen(false);
                            }}
                          >
                            {trDyn(activeRoot.displayName)}
                          </button>
                          <button
                            type="button"
                            className="sf-megamenu__link"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '12px',
                              fontWeight: 600,
                              flexShrink: 0,
                              padding: '4px 8px',
                            }}
                            onClick={() => {
                              onSelectCategory(activeRoot.slug);
                              setMegaOpen(false);
                            }}
                          >
                            <span>{tr(locale, 'Hamısına bax', 'View all', 'Смотреть все')}</span>
                            <ArrowRight size={12} aria-hidden="true" />
                          </button>
                        </div>

                        {activeRootChildren.length > 0 ? (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: isCompactViewport
                                ? 'repeat(2, minmax(0, 1fr))'
                                : 'repeat(auto-fill, minmax(150px, 1fr))',
                              gap: '8px',
                            }}
                          >
                            {activeRootChildren.map((child) => (
                              <button
                                key={child.id}
                                type="button"
                                className={cn(
                                  'sf-megamenu__link',
                                  categorySlug === child.slug && 'is-active',
                                )}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '6px',
                                  width: '100%',
                                  padding: '8px 10px',
                                  borderRadius: '8px',
                                  border: '1px solid var(--sf-border)',
                                  textAlign: 'left',
                                  fontSize: '13px',
                                  minWidth: 0,
                                }}
                                onClick={() => {
                                  onSelectCategory(child.slug);
                                  setMegaOpen(false);
                                }}
                              >
                                <span
                                  style={{
                                    minWidth: 0,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {trDyn(child.displayName)}
                                </span>
                                <ChevronRight size={12} aria-hidden="true" style={{ flexShrink: 0, opacity: 0.4 }} />
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div
                            style={{
                              padding: '14px',
                              borderRadius: '10px',
                              border: '1px dashed var(--sf-border)',
                              fontSize: '13px',
                              color: 'var(--sf-text-muted)',
                            }}
                          >
                            {tr(
                              locale,
                              'Bu kateqoriyadakı bütün məhsullara baxmaq üçün klikləyin.',
                              'Click to browse all items in this category.',
                              'Нажмите, чтобы просмотреть все товары в этой категории.',
                            )}
                          </div>
                        )}
                      </>
                    ) : null}

                    {header.megaMenuPromoTitle?.trim() ? (
                      <div className="sf-mega__promo" style={{ marginTop: '4px' }}>
                        <span className="sf-mega__promo-title">
                          {trDyn(header.megaMenuPromoTitle)}
                        </span>
                        {header.megaMenuPromoSubtitle?.trim() ? (
                          <span className="sf-mega__promo-sub">
                            {trDyn(header.megaMenuPromoSubtitle)}
                          </span>
                        ) : null}
                        {header.megaMenuPromoCtaLabel?.trim() ? (
                          (() => {
                            const promoLink = resolveSafeHeaderLink(
                              header.megaMenuPromoCtaUrl || '#catalog',
                            );
                            if (!promoLink) return null;
                            if (promoLink.kind === 'internal') {
                              return (
                                <Link
                                  to={promoLink.href}
                                  className="sf-btn sf-btn--primary"
                                  onClick={() => setMegaOpen(false)}
                                >
                                  <span>{trDyn(header.megaMenuPromoCtaLabel)}</span>
                                  <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                              );
                            }
                            return (
                              <a
                                href={promoLink.href}
                                className="sf-btn sf-btn--primary"
                                onClick={(e) => {
                                  if (promoLink.kind === 'hash') {
                                    e.preventDefault();
                                    scrollToHash(promoLink.href);
                                  }
                                  setMegaOpen(false);
                                }}
                              >
                                <span>{trDyn(header.megaMenuPromoCtaLabel)}</span>
                                <ArrowRight size={14} aria-hidden="true" />
                              </a>
                            );
                          })()
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
                <div
                  className="sf-megamenu__footer"
                  style={{
                    marginTop: '14px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--sf-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    className="sf-btn sf-btn--primary"
                    onClick={() => {
                      onResetCatalog();
                      setMegaOpen(false);
                    }}
                  >
                    <span>{tr(locale, 'Bütün məhsullar', 'All Products', 'Все товары')}</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                  <span style={{ fontSize: '12px', color: 'var(--sf-text-muted)' }}>
                    {categoryTree.roots.length}{' '}
                    {tr(locale, 'kateqoriya', 'categories', 'категорий')}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        );
      }

      case 'search_bar':
        if (!headerSearchWidget) return null;
        if (isLuxuryEditorial) {
          return (
            <button
              key={block.id}
              type="button"
              className={cn(
                'sf-icon-action sf-header__search-toggle',
                searchOverlayOpen && 'is-active',
                vis,
              )}
              aria-label={
                trDyn(headerSearchWidget.displayName) ||
                tr(locale, 'Axtarış', 'Search', 'Поиск')
              }
              aria-expanded={searchOverlayOpen}
              aria-controls={`sf-search-overlay-${slug}`}
              data-help-key="storefrontSearch"
              data-help-label={trDyn(headerSearchWidget.displayName)}
              onClick={() => setSearchOverlayOpen((prev) => !prev)}
            >
              {searchOverlayOpen ? (
                <X aria-hidden="true" />
              ) : (
                <Search aria-hidden="true" />
              )}
            </button>
          );
        }
        return (
          <StorefrontPredictiveSearch
            key={block.id}
            slug={slug}
            value={searchInput}
            ariaLabel={trDyn(headerSearchWidget.displayName) || t.storefront.searchPlaceholder}
            placeholder={
              (block.subtitle?.trim() ? trDyn(block.subtitle) : '') ||
              trDyn(headerSearchWidget.placeholder) ||
              t.storefront.searchPlaceholder
            }
            dataHelpKey="storefrontSearch"
            dataHelpLabel={trDyn(headerSearchWidget.displayName)}
            className={vis}
            onChange={(nextValue) => onSearchChange(headerSearchWidget.id, nextValue)}
            onSelectCategory={onSelectCategory}
            tr={trDyn}
          />
        );

      case 'header_filters': {
        const widgets = headerSlot?.filterWidgets ?? [];
        if (widgets.length === 0) return null;
        return (
          <div key={block.id} className={cn('sf-header__filters', vis)}>
            {widgets.map((fw) => {
              const resolved = resolveWidget(fw.id, fw);
              return (
                <DynamicFilterWidget
                  key={fw.id}
                  widget={{ ...resolved, displayName: trDyn(resolved.displayName) }}
                  value={filterInputs[fw.id]}
                  onChange={(next) => onUpdateFilter(fw.id, next)}
                  compact
                />
              );
            })}
          </div>
        );
      }

      case 'nav_links':
        return null;

      case 'help_trigger':
        return (
          <div key={block.id} className={vis || undefined}>
            <HelpTriggerButton />
          </div>
        );

      case 'language_switcher':
        return (
          <div
            key={block.id}
            data-help-key="languageSwitcher"
            data-help-label="AZ / EN / RU"
            className={vis || undefined}
          >
            <LanguageSwitcher />
          </div>
        );

      case 'account_trigger':
        if (!customersEnabled || !slug) return null;
        return (
          <Link key={block.id} to={`/s/${slug}/account`} className={cn('sf-account', vis)}>
            <User aria-hidden="true" />
            <span>
              {hasCustomerSession
                ? customerFirstName
                : tr(locale, 'Hesabım', 'Account', 'Кабинет')}
            </span>
          </Link>
        );

      case 'wishlist_trigger':
        if (!wishlistEnabled) return null;
        return (
          <button
            key={block.id}
            type="button"
            onClick={onOpenWishlist}
            aria-label={t.studio.modules.wishlist}
            className={cn('sf-icon-action', vis)}
          >
            <Heart aria-hidden="true" />
            {wishlistCount > 0 ? (
              <span className="sf-count tabular">{wishlistCount}</span>
            ) : null}
          </button>
        );

      case 'cart_trigger':
        if (!cartEnabled) return null;
        return (
          <button
            key={block.id}
            type="button"
            onClick={onOpenCart}
            data-help-key="storefrontCart"
            data-help-label={t.cart.title}
            className={cn('sf-btn sf-btn--primary sf-cart-btn', vis)}
          >
            <ShoppingBag aria-hidden="true" />
            <span className="sf-cart-btn__label">{t.cart.title}</span>
            <span className="sf-cart-btn__count tabular">{cartItemCount}</span>
          </button>
        );

      case 'cta_button': {
        const rawLabel = block.ctaLabel?.trim() || block.title?.trim();
        if (!rawLabel) return null;
        const label = trDyn(rawLabel);
        const resolved = resolveSafeHeaderLink(block.ctaUrl || '#catalog');
        if (!resolved) return null;
        const btnClass = cn(
          'sf-btn sf-header__cta',
          block.variantStyle === 'primary' ? 'sf-btn--primary' : 'sf-btn--outline',
          vis,
        );
        if (resolved.kind === 'internal') {
          return (
            <Link key={block.id} to={resolved.href} className={btnClass}>
              <span>{label}</span>
            </Link>
          );
        }
        if (resolved.kind === 'hash') {
          return (
            <a
              key={block.id}
              href={resolved.href}
              onClick={(e) => {
                e.preventDefault();
                scrollToHash(resolved.href);
              }}
              className={btnClass}
            >
              <span>{label}</span>
            </a>
          );
        }
        return (
          <a
            key={block.id}
            href={resolved.href}
            target="_blank"
            rel="noopener noreferrer"
            className={btnClass}
          >
            <span>{label}</span>
          </a>
        );
      }

      default:
        return null;
    }
  }

  function renderGroup(
    blocks: SemanticBlockConfig[],
    groupClassName: string,
  ): React.ReactNode {
    const rendered = blocks
      .map((block) => renderHeaderBlock(block))
      .filter((node) => node !== null);
    if (rendered.length === 0) return null;
    return <div className={groupClassName}>{rendered}</div>;
  }

  const leftGroup = renderGroup(header.leftBlocks, 'sf-header__group sf-header__group--left');
  const centerGroup = renderGroup(header.centerBlocks, 'sf-header__group sf-header__group--center');
  const rightGroup = renderGroup(
    header.rightBlocks,
    'sf-header__group sf-header__group--right sf-header__actions',
  );

  const headerSizeStyle: CSSProperties = {
    width: '100%',
    ...(header.heightPx
      ? {
          '--sf-header-height': `${header.heightPx}px`,
          '--sf-header-py': header.heightPx <= 58 ? '6px' : header.heightPx >= 92 ? '18px' : '12px',
        }
      : {}),
    ...(header.maxWidthPx ? { '--sf-header-max-width': `${header.maxWidthPx}px` } : {}),
    ...(header.paddingX ? { '--sf-header-px': `${header.paddingX}px` } : {}),
    ...(resolveZoneStyleVars(header) ?? {}),
  } as CSSProperties;

  const showCategoryRibbon =
    !isLuxuryEditorial &&
    header.showCategoryRibbon &&
    ((categoriesEnabled && categories.length > 0) || hasTopBarExtras);

  const searchBarBlock = allBarBlocks.find(
    (b) => b.enabled && b.type === 'search_bar' && (b.visibleDesktop || b.visibleMobile),
  );

  const navRowContent = navBlock ? (
    <nav
      className={cn(
        'sf-header__nav',
        isDoubleDeck && 'sf-header__nav--contrast',
        visibilityClass(navBlock),
      )}
      aria-label={t.storefront.catalog}
    >
      {headerNavs.length > 0 && slug ? (
        <StorefrontNavItems
          slug={slug}
          items={headerNavs.map((item) => ({ ...item, label: trDyn(item.label) }))}
          className="sf-cats__item"
        />
      ) : (
        <>
          <Link to={`/s/${slug}`} className="sf-cats__item">
            {t.storefront.catalog}
          </Link>
          <Link to={`/s/${slug}/track`} className="sf-cats__item">
            {t.storefront.trackOrder}
          </Link>
          <Link to="/about" data-help-key="aboutLink" className="sf-cats__item">
            <BookOpen size={14} aria-hidden="true" />
            <span>{t.help.aboutLinkLabel}</span>
          </Link>
        </>
      )}
    </nav>
  ) : null;

  const categoryRibbonContent = showCategoryRibbon ? (
    <nav className="sf-cats" aria-label={t.categories.title}>
      {categoriesEnabled ? (
        <>
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            aria-current={categorySlug === null ? 'true' : undefined}
            className={cn('sf-cats__item', categorySlug === null && 'is-active')}
          >
            {t.storefront.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.slug)}
              aria-current={categorySlug === cat.slug ? 'true' : undefined}
              className={cn('sf-cats__item', categorySlug === cat.slug && 'is-active')}
            >
              {trDyn(cat.displayName)}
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
            aria-label={trDyn(sw.displayName) || t.storefront.searchPlaceholder}
            value={searchInput}
            onChange={(e) => onSearchChange(sw.id, e.target.value)}
            placeholder={trDyn(sw.placeholder) || t.storefront.searchPlaceholder}
          />
        </div>
      ))}

      {(topBarSlot?.filterWidgets ?? []).map((fw) => {
        const resolved = resolveWidget(fw.id, fw);
        return (
          <div key={fw.id} style={{ flexShrink: 0 }}>
            <DynamicFilterWidget
              widget={{ ...resolved, displayName: trDyn(resolved.displayName) }}
              value={filterInputs[fw.id]}
              onChange={(next) => onUpdateFilter(fw.id, next)}
              compact
            />
          </div>
        );
      })}

      {topBarNavs.length > 0 && slug ? (
        <div className="sf-cats__extra-nav">
          <StorefrontNavItems
            slug={slug}
            items={topBarNavs.map((item) => ({ ...item, label: trDyn(item.label) }))}
            className="sf-cats__item"
          />
        </div>
      ) : null}
    </nav>
  ) : null;

  return (
    <>
      {header.utilityBarEnabled ? (
        <div className="sf-utility">
          <div
            className="sf-utility__inner"
            style={header.maxWidthPx ? { maxWidth: `${header.maxWidthPx}px` } : undefined}
          >
            <div className="sf-utility__group">
              {header.utilityLocation?.trim() ? (
                <span className="sf-utility__item">
                  <MapPin size={12} aria-hidden="true" />
                  <span>{trDyn(header.utilityLocation)}</span>
                </span>
              ) : null}
              {header.utilityPhone?.trim() ? (
                <a
                  href={`tel:${header.utilityPhone.replace(/\s+/g, '')}`}
                  className="sf-utility__item"
                >
                  <Phone size={12} aria-hidden="true" />
                  <span>{header.utilityPhone}</span>
                </a>
              ) : null}
              {header.utilityHours?.trim() ? (
                <span className="sf-utility__item">
                  <Clock size={12} aria-hidden="true" />
                  <span>{trDyn(header.utilityHours)}</span>
                </span>
              ) : null}
            </div>
            <div className="sf-utility__group">
              {slug && !hasUtilityTrackLink ? (
                <Link to={trackOrderHref} className="sf-utility__item">
                  <PackageSearch size={12} aria-hidden="true" />
                  <span>{tr(locale, 'Sifariş izləmə', 'Track Order', 'Отследить заказ')}</span>
                </Link>
              ) : null}
              {(header.utilityLinks ?? []).slice(0, 5).map((item, idx) => {
                const safe = resolveSafeHeaderLink(item.url);
                if (!safe || !item.label?.trim()) return null;
                if (safe.kind === 'internal') {
                  return (
                    <Link key={`${item.label}-${idx}`} to={safe.href} className="sf-utility__item">
                      {trDyn(item.label)}
                    </Link>
                  );
                }
                return (
                  <a
                    key={`${item.label}-${idx}`}
                    href={safe.href}
                    className="sf-utility__item"
                    target={safe.kind === 'external' ? '_blank' : undefined}
                    rel={safe.kind === 'external' ? 'noopener noreferrer' : undefined}
                    onClick={
                      safe.kind === 'hash'
                        ? (e) => {
                            e.preventDefault();
                            scrollToHash(safe.href);
                          }
                        : undefined
                    }
                  >
                    {trDyn(item.label)}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {header.announcementEnabled && activeAnnouncement ? (
        <div
          className="sf-announcement"
          role="region"
          aria-label={tr(locale, 'Elanlar', 'Announcements', 'Объявления')}
        >
          <div
            className="sf-announcement__inner"
            style={
              header.maxWidthPx
                ? { maxWidth: `${header.maxWidthPx}px` }
                : undefined
            }
          >
            <Sparkles size={13} aria-hidden="true" />
            <span key={announcementIdx} className="sf-announcement__text">
              {trDyn(activeAnnouncement)}
            </span>
            {header.announcementCtaLabel?.trim() && announcementCta ? (
              announcementCta.kind === 'internal' ? (
                <Link to={announcementCta.href} className="sf-announcement__cta">
                  <span>{trDyn(header.announcementCtaLabel)}</span>
                  <ArrowRight size={12} aria-hidden="true" />
                </Link>
              ) : announcementCta.kind === 'hash' ? (
                <a
                  href={announcementCta.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToHash(announcementCta.href);
                  }}
                  className="sf-announcement__cta"
                >
                  <span>{trDyn(header.announcementCtaLabel)}</span>
                  <ArrowRight size={12} aria-hidden="true" />
                </a>
              ) : (
                <a
                  href={announcementCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sf-announcement__cta"
                >
                  <span>{trDyn(header.announcementCtaLabel)}</span>
                  <ArrowRight size={12} aria-hidden="true" />
                </a>
              )
            ) : null}
          </div>
        </div>
      ) : null}

      <header
        data-sf-header-arch={resolvedArch}
        className={cn(
          'sf-header',
          header.glass && 'sf-header--glass',
          !header.sticky && 'sf-header--static',
          `sf-header--${header.height}`,
          `sf-header--${layoutVariant}`,
          isFloatingPill && 'sf-header--floating-pill',
          isDoubleDeck && 'sf-header--double-deck',
          transparentOverlay && isAtTop && 'is-overlay',
          Boolean(header.backgroundImageUrl?.trim() || header.backgroundVideoUrl?.trim()) &&
            'sf-zone-has-media',
        )}
        style={headerSizeStyle}
      >
        <ZoneBackgroundMedia
          imageUrl={header.backgroundImageUrl}
          videoUrl={header.backgroundVideoUrl}
          overlayOpacity={header.backgroundOverlayOpacity}
        />

        {isDoubleDeck ? (
          <>
            <div className="sf-header__deck sf-header__deck--top" data-sf-header-deck="top">
              <div className="sf-header__bar">
                {leftGroup}
                {centerGroup}
                {rightGroup}
              </div>
            </div>
            {navRowContent || categoryRibbonContent ? (
              <div className="sf-header__deck sf-header__deck--nav" data-sf-header-deck="nav">
                {navRowContent}
                {categoryRibbonContent}
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div
              className={cn(
                'sf-header__bar',
                isFloatingPill && 'sf-header__bar--pill',
              )}
              data-sf-header-bar={resolvedArch}
            >
              {leftGroup}
              {centerGroup}
              {rightGroup}
            </div>

            {isLuxuryEditorial && searchOverlayOpen && headerSearchWidget ? (
              <div
                id={`sf-search-overlay-${slug}`}
                ref={searchOverlayRef}
                role="search"
                aria-label={
                  trDyn(headerSearchWidget.displayName) ||
                  tr(locale, 'Axtarış', 'Search', 'Поиск')
                }
                className="sf-header__search-overlay"
                style={{
                  borderTop: '1px solid var(--sf-border)',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                }}
              >
                <div style={{ width: '100%', maxWidth: '640px', minWidth: 0 }}>
                  <StorefrontPredictiveSearch
                    slug={slug}
                    value={searchInput}
                    ariaLabel={
                      trDyn(headerSearchWidget.displayName) ||
                      t.storefront.searchPlaceholder
                    }
                    placeholder={
                      (searchBarBlock?.subtitle?.trim()
                        ? trDyn(searchBarBlock.subtitle)
                        : '') ||
                      trDyn(headerSearchWidget.placeholder) ||
                      t.storefront.searchPlaceholder
                    }
                    dataHelpKey="storefrontSearch"
                    dataHelpLabel={trDyn(headerSearchWidget.displayName)}
                    onChange={(nextValue) =>
                      onSearchChange(headerSearchWidget.id, nextValue)
                    }
                    onSelectCategory={(nextSlug) => {
                      onSelectCategory(nextSlug);
                      setSearchOverlayOpen(false);
                    }}
                    tr={trDyn}
                  />
                </div>
                <button
                  type="button"
                  className="sf-icon-action sf-header__search-overlay__close"
                  aria-label={tr(locale, 'Bağla', 'Close', 'Закрыть')}
                  onClick={() => setSearchOverlayOpen(false)}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
            ) : null}

            {navRowContent}
            {categoryRibbonContent}
          </>
        )}
        {header.dividerBottom && header.dividerBottom !== 'none' ? (
          <DynamicDividerSvg
            dividerId={header.dividerBottom}
            color={header.dividerColor}
            heightPx={header.dividerHeightPx}
            position="bottom"
          />
        ) : null}
      </header>
    </>
  );
}
