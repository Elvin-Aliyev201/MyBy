import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Folder, Loader2, Package, Search, Tag } from 'lucide-react';
import { storefrontApi } from '@/api/storefrontApi';
import { identityTranslate, type DynamicTranslateFn } from '@/hooks/useDynamicTranslations';
import { tr as localize, useTranslation } from '@/i18n/useTranslation';
import { cn } from '@/lib/cn';
import { formatPrice, resolveMediaUrl } from '@/lib/format';
import { storefrontProductPath } from '@/lib/routes';
import type {
  DiscoverySuggestBrandResponse,
  DiscoverySuggestCategoryResponse,
  DiscoverySuggestProductResponse,
  DiscoverySuggestResponse,
} from '@/types/api';

interface StorefrontPredictiveSearchProps {
  slug: string;
  value: string;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  dataHelpKey?: string;
  dataHelpLabel?: string;
  onChange: (nextValue: string) => void;
  onSelectCategory: (categorySlug: string | null) => void;
  onSubmitSearch?: () => void;
  tr?: DynamicTranslateFn;
}

type SuggestItem =
  | { kind: 'category'; item: DiscoverySuggestCategoryResponse }
  | { kind: 'brand'; item: DiscoverySuggestBrandResponse }
  | { kind: 'product'; item: DiscoverySuggestProductResponse }
  | { kind: 'footer' };

const EMPTY_RESULT: DiscoverySuggestResponse = {
  products: [],
  categories: [],
  brands: [],
};

export function StorefrontPredictiveSearch({
  slug,
  value,
  placeholder,
  ariaLabel,
  className,
  dataHelpKey,
  dataHelpLabel,
  onChange,
  onSelectCategory,
  onSubmitSearch,
  tr: trDyn = identityTranslate,
}: StorefrontPredictiveSearchProps) {
  const { locale, t } = useTranslation();
  const navigate = useNavigate();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const requestSeqRef = useRef(0);

  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<DiscoverySuggestResponse>(EMPTY_RESULT);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hasSearched, setHasSearched] = useState(false);

  const trimmed = value.trim();
  const canQuery = trimmed.length >= 2 && Boolean(slug);

  useEffect(() => {
    if (!canQuery) {
      requestSeqRef.current += 1;
      setIsLoading(false);
      setData(EMPTY_RESULT);
      setHasSearched(false);
      setActiveIndex(-1);
      return;
    }

    const seq = ++requestSeqRef.current;
    setIsLoading(true);
    const timer = window.setTimeout(() => {
      void storefrontApi
        .suggestDiscovery(slug, trimmed, 6)
        .then((res) => {
          if (requestSeqRef.current !== seq) return;
          setData({
            products: res.products ?? [],
            categories: res.categories ?? [],
            brands: res.brands ?? [],
          });
          setHasSearched(true);
          setActiveIndex(-1);
        })
        .catch(() => {
          if (requestSeqRef.current !== seq) return;
          setData(EMPTY_RESULT);
          setHasSearched(true);
          setActiveIndex(-1);
        })
        .finally(() => {
          if (requestSeqRef.current !== seq) return;
          setIsLoading(false);
        });
    }, 200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [slug, trimmed, canQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [isOpen]);

  const flatItems = useMemo<SuggestItem[]>(() => {
    const items: SuggestItem[] = [];
    for (const c of data.categories) {
      items.push({ kind: 'category', item: c });
    }
    for (const b of data.brands) {
      items.push({ kind: 'brand', item: b });
    }
    for (const p of data.products) {
      items.push({ kind: 'product', item: p });
    }
    if (canQuery) {
      items.push({ kind: 'footer' });
    }
    return items;
  }, [data, canQuery]);

  const totalCount =
    data.categories.length + data.brands.length + data.products.length;
  const showDropdown = isOpen && canQuery;

  function closeDropdown() {
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function handleSelectCategoryItem(categorySlug: string) {
    onSelectCategory(categorySlug);
    closeDropdown();
  }

  function handleSelectBrandItem(brandName: string) {
    onChange(brandName);
    closeDropdown();
    onSubmitSearch?.();
  }

  function handleSubmitAll() {
    closeDropdown();
    onSubmitSearch?.();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        closeDropdown();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      if (!canQuery) return;
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (flatItems.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      if (!canQuery || !isOpen || flatItems.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? flatItems.length - 1 : prev - 1,
      );
      return;
    }

    if (event.key === 'Enter') {
      if (isOpen && activeIndex >= 0 && activeIndex < flatItems.length) {
        event.preventDefault();
        const selected = flatItems[activeIndex];
        if (!selected) return;
        if (selected.kind === 'category') {
          handleSelectCategoryItem(selected.item.slug);
        } else if (selected.kind === 'brand') {
          handleSelectBrandItem(selected.item.name);
        } else if (selected.kind === 'product') {
          closeDropdown();
          navigate(storefrontProductPath(slug, selected.item.slug));
        } else {
          handleSubmitAll();
        }
        return;
      }
      if (trimmed.length > 0) {
        handleSubmitAll();
      }
    }
  }

  let runningIndex = -1;
  const categoriesLabel = localize(locale, 'Kateqoriyalar', 'Categories', 'Категории');
  const brandsLabel = localize(locale, 'Brendlər', 'Brands', 'Бренды');
  const productsLabel = localize(locale, 'Məhsullar', 'Products', 'Товары');
  const viewAllLabel = localize(
    locale,
    'Bütün nəticələrə bax',
    'View all results',
    'Посмотреть все результаты',
  );
  const emptyLabel = localize(
    locale,
    `"${trimmed}" üzrə nəticə tapılmadı`,
    `No results found for "${trimmed}"`,
    `По запросу «${trimmed}» ничего не найдено`,
  );
  const loadingLabel = localize(locale, 'Axtarılır...', 'Searching...', 'Поиск...');
  const inStockLabel = localize(locale, 'Anbarda var', 'In stock', 'В наличии');
  const outOfStockLabel = localize(locale, 'Bitib', 'Out of stock', 'Нет в наличии');

  return (
    <div
      ref={containerRef}
      data-help-key={dataHelpKey}
      data-help-label={dataHelpLabel}
      className={cn('sf-search sf-suggest-wrap', className)}
      style={{ position: 'relative' }}
    >
      <Search aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          showDropdown && activeIndex >= 0
            ? `${listboxId}-opt-${activeIndex}`
            : undefined
        }
        aria-label={ariaLabel || t.storefront.searchPlaceholder}
        value={value}
        onFocus={() => {
          if (canQuery) setIsOpen(true);
        }}
        onChange={(e) => {
          const next = e.target.value;
          onChange(next);
          if (next.trim().length >= 2) {
            setIsOpen(true);
          } else {
            closeDropdown();
          }
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder || t.storefront.searchPlaceholder}
      />

      {showDropdown ? (
        <div
          id={listboxId}
          role="listbox"
          className="sf-suggest-dropdown"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 60,
            background: 'var(--sf-surface, #fff)',
            border: '1px solid var(--sf-border, rgba(15, 23, 42, 0.12))',
            borderRadius: 'var(--sf-radius-lg, 14px)',
            boxShadow: 'var(--sf-shadow-lg, 0 18px 40px rgba(15, 23, 42, 0.14))',
            overflow: 'hidden',
            color: 'var(--sf-text, #0f172a)',
          }}
        >
          {isLoading ? (
            <div
              className="sf-suggest-loading"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '18px 16px',
                fontSize: 13,
                color: 'var(--sf-text-muted, #64748b)',
              }}
            >
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              <span>{loadingLabel}</span>
            </div>
          ) : hasSearched && totalCount === 0 ? (
            <div
              className="sf-suggest-empty"
              style={{
                padding: '18px 16px',
                textAlign: 'center',
                fontSize: 13,
                color: 'var(--sf-text-muted, #64748b)',
              }}
            >
              {emptyLabel}
            </div>
          ) : (
            <div
              className="sf-suggest-body"
              style={{ maxHeight: 420, overflowY: 'auto' }}
            >
              {data.categories.length > 0 ? (
                <div className="sf-suggest-group" style={{ padding: '8px 0' }}>
                  <div
                    className="sf-suggest-group__title"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 14px 6px',
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: 'var(--sf-text-muted, #64748b)',
                    }}
                  >
                    <Folder size={12} aria-hidden="true" />
                    <span>{categoriesLabel}</span>
                  </div>
                  {data.categories.map((cat) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isActive = activeIndex === idx;
                    return (
                      <button
                        key={cat.id}
                        id={`${listboxId}-opt-${idx}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className={cn(
                          'sf-suggest-item sf-suggest-item--category',
                          isActive && 'is-active',
                        )}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '8px 14px',
                          background: isActive
                            ? 'var(--sf-surface-2, rgba(15, 23, 42, 0.05))'
                            : 'transparent',
                          border: 0,
                          textAlign: 'left',
                          fontSize: 13,
                          fontWeight: 500,
                          color: 'var(--sf-text, #0f172a)',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelectCategoryItem(cat.slug)}
                      >
                        <span className="truncate">{trDyn(cat.name)}</span>
                        <ArrowRight
                          size={13}
                          style={{ color: 'var(--sf-text-muted, #64748b)', flexShrink: 0 }}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {data.brands.length > 0 ? (
                <div
                  className="sf-suggest-group"
                  style={{
                    padding: '8px 0',
                    borderTop:
                      data.categories.length > 0
                        ? '1px solid var(--sf-border, rgba(15, 23, 42, 0.08))'
                        : undefined,
                  }}
                >
                  <div
                    className="sf-suggest-group__title"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 14px 6px',
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: 'var(--sf-text-muted, #64748b)',
                    }}
                  >
                    <Tag size={12} aria-hidden="true" />
                    <span>{brandsLabel}</span>
                  </div>
                  {data.brands.map((brand) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isActive = activeIndex === idx;
                    const logoSrc = resolveMediaUrl(brand.logoUrl);
                    return (
                      <button
                        key={brand.id}
                        id={`${listboxId}-opt-${idx}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className={cn(
                          'sf-suggest-item sf-suggest-item--brand',
                          isActive && 'is-active',
                        )}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '8px 14px',
                          background: isActive
                            ? 'var(--sf-surface-2, rgba(15, 23, 42, 0.05))'
                            : 'transparent',
                          border: 0,
                          textAlign: 'left',
                          fontSize: 13,
                          fontWeight: 500,
                          color: 'var(--sf-text, #0f172a)',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelectBrandItem(brand.name)}
                      >
                        {logoSrc ? (
                          <img
                            src={logoSrc}
                            alt={brand.name}
                            className="sf-suggest-brand__logo"
                            style={{
                              width: 22,
                              height: 22,
                              objectFit: 'contain',
                              borderRadius: 4,
                              flexShrink: 0,
                            }}
                          />
                        ) : null}
                        <span className="truncate">{brand.name}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {data.products.length > 0 ? (
                <div
                  className="sf-suggest-group"
                  style={{
                    padding: '8px 0',
                    borderTop:
                      data.categories.length > 0 || data.brands.length > 0
                        ? '1px solid var(--sf-border, rgba(15, 23, 42, 0.08))'
                        : undefined,
                  }}
                >
                  <div
                    className="sf-suggest-group__title"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 14px 6px',
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: 'var(--sf-text-muted, #64748b)',
                    }}
                  >
                    <Package size={12} aria-hidden="true" />
                    <span>{productsLabel}</span>
                  </div>
                  {data.products.map((product) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isActive = activeIndex === idx;
                    const thumbSrc = resolveMediaUrl(product.thumbnailUrl);
                    const inStock = product.stockQuantity > 0;
                    const hasCompare =
                      product.compareAtPrice != null &&
                      product.compareAtPrice > product.price;

                    return (
                      <Link
                        key={product.id}
                        id={`${listboxId}-opt-${idx}`}
                        to={storefrontProductPath(slug, product.slug)}
                        role="option"
                        aria-selected={isActive}
                        className={cn(
                          'sf-suggest-item sf-suggest-item--product',
                          isActive && 'is-active',
                        )}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          padding: '8px 14px',
                          background: isActive
                            ? 'var(--sf-surface-2, rgba(15, 23, 42, 0.05))'
                            : 'transparent',
                          textDecoration: 'none',
                          color: 'var(--sf-text, #0f172a)',
                        }}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => closeDropdown()}
                      >
                        <div
                          className="sf-suggest-product__thumb"
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 'var(--sf-radius-sm, 8px)',
                            overflow: 'hidden',
                            background: 'var(--sf-surface-2, rgba(15, 23, 42, 0.04))',
                            border: '1px solid var(--sf-border, rgba(15, 23, 42, 0.08))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {thumbSrc ? (
                            <img
                              src={thumbSrc}
                              alt={product.title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            <Package
                              size={16}
                              style={{ color: 'var(--sf-text-muted, #64748b)' }}
                              aria-hidden="true"
                            />
                          )}
                        </div>

                        <div
                          className="sf-suggest-product__info"
                          style={{ minWidth: 0, flex: 1 }}
                        >
                          <div
                            className="sf-suggest-product__title truncate"
                            style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}
                          >
                            {trDyn(product.title)}
                          </div>
                          <div
                            className="sf-suggest-product__meta"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              marginTop: 2,
                              fontSize: 11,
                              color: 'var(--sf-text-muted, #64748b)',
                            }}
                          >
                            <span className="truncate">{product.sku}</span>
                            <span
                              className={cn(
                                'sf-suggest-stock',
                                inStock ? 'is-in-stock' : 'is-out-of-stock',
                              )}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontWeight: 600,
                                color: inStock ? '#16a34a' : '#dc2626',
                                flexShrink: 0,
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: '999px',
                                  background: inStock ? '#16a34a' : '#dc2626',
                                }}
                              />
                              <span>{inStock ? inStockLabel : outOfStockLabel}</span>
                            </span>
                          </div>
                        </div>

                        <div
                          className="sf-suggest-product__price"
                          style={{
                            textAlign: 'right',
                            flexShrink: 0,
                            lineHeight: 1.25,
                          }}
                        >
                          <div
                            className="tabular"
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: 'var(--sf-text, #0f172a)',
                            }}
                          >
                            {formatPrice(product.price, product.currency)}
                          </div>
                          {hasCompare ? (
                            <div
                              className="tabular"
                              style={{
                                fontSize: 11,
                                color: 'var(--sf-text-muted, #64748b)',
                                textDecoration: 'line-through',
                              }}
                            >
                              {formatPrice(product.compareAtPrice!, product.currency)}
                            </div>
                          ) : null}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          )}

          <button
            id={`${listboxId}-opt-${flatItems.length - 1}`}
            type="button"
            role="option"
            aria-selected={activeIndex === flatItems.length - 1}
            className={cn(
              'sf-suggest-footer',
              activeIndex === flatItems.length - 1 && 'is-active',
            )}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '10px 14px',
              border: 0,
              borderTop: '1px solid var(--sf-border, rgba(15, 23, 42, 0.08))',
              background:
                activeIndex === flatItems.length - 1
                  ? 'var(--sf-surface-2, rgba(15, 23, 42, 0.06))'
                  : 'var(--sf-surface, #fff)',
              color: 'var(--sf-primary, #2563eb)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
            onMouseEnter={() => setActiveIndex(flatItems.length - 1)}
            onClick={handleSubmitAll}
          >
            <span>{viewAllLabel}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
