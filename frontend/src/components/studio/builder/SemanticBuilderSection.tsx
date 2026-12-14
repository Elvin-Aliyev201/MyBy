import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useQuery } from '@tanstack/react-query';
import { catalogApi } from '@/api/catalogApi';
import { brandsApi } from '@/api/brandsApi';
import { BuilderImageUploadField } from '@/components/studio/builder/BuilderImageUploadField';
import { BuilderInlineWidgets } from '@/components/studio/builder/BuilderInlineWidgets';
import { formatCurrency, resolveMediaUrl } from '@/lib/format';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Lock,
  Monitor,
  Plus,
  Redo2,
  RotateCcw,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { toast } from 'sonner';
import { useBuilderHistory } from '@/hooks/useBuilderHistory';
import { cn } from '@/lib/cn';
import {
  ALLOWED_FOOTER_TONES,
  ALLOWED_HEADER_HEIGHTS,
  ALLOWED_PDP_GALLERY_LAYOUTS,
  ALLOWED_SIDEBAR_POSITIONS,
  SEMANTIC_BLOCK_CATALOG,
  SEMANTIC_ZONE_BLOCK_TYPES,
  ZONE_DIMENSION_BOUNDS,
  createSemanticBlock,
  resolveSemanticLayout,
  type SemanticBlockCatalogItem,
} from '@/lib/semanticLayout';
import { themeConfigToTokens, themeDataAttributes, themeToCssVars } from '@/lib/themeVars';
import { tr } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';
import type {
  FooterToneOption,
  HeaderHeightOption,
  PdpGalleryLayout,
  SemanticBlockConfig,
  SemanticLayoutConfig,
  SemanticSlideConfig,
  SemanticZoneKey,
  SidebarPositionOption,
  StoreConfigDocument,
} from '@/types/api';

interface SemanticBuilderSectionProps {
  tenantId?: string;
  doc: StoreConfigDocument;
  storeName: string;
  storeSlug: string;
  locale: Locale;
  onChangeDoc: (next: StoreConfigDocument) => void;
}

type ViewportSize = 'desktop' | 'tablet' | 'mobile';
type HeaderSubZone = 'leftBlocks' | 'centerBlocks' | 'rightBlocks';

interface ZoneMeta {
  key: SemanticZoneKey;
  az: string;
  en: string;
  ru: string;
}

const ZONE_TABS: readonly ZoneMeta[] = [
  { key: 'header', az: 'Header & Nav', en: 'Header & Nav', ru: 'Шапка и меню' },
  { key: 'main', az: 'Ana Səhifə', en: 'Home Page', ru: 'Главная' },
  { key: 'pdp', az: 'PDP', en: 'PDP', ru: 'Карточка товара' },
  { key: 'sidebar', az: 'Yan Panel', en: 'Sidebar', ru: 'Боковая панель' },
  { key: 'cart_drawer', az: 'Səbət Drawer', en: 'Cart Drawer', ru: 'Корзина (Drawer)' },
  { key: 'footer', az: 'Footer', en: 'Footer', ru: 'Подвал (Footer)' },
];

const HEADER_SUBZONES: readonly {
  key: HeaderSubZone;
  az: string;
  en: string;
  ru: string;
  shortAz: string;
  shortEn: string;
  shortRu: string;
}[] = [
  { key: 'leftBlocks', az: 'Sol Zona', en: 'Left Zone', ru: 'Левая зона', shortAz: 'Sol', shortEn: 'Left', shortRu: 'Лев.' },
  { key: 'centerBlocks', az: 'Mərkəz Zona', en: 'Center Zone', ru: 'Центр. зона', shortAz: 'Mərkəz', shortEn: 'Center', shortRu: 'Центр' },
  { key: 'rightBlocks', az: 'Sağ Zona', en: 'Right Zone', ru: 'Правая зона', shortAz: 'Sağ', shortEn: 'Right', shortRu: 'Прав.' },
];

function getCatalogMeta(type: string): SemanticBlockCatalogItem | undefined {
  return SEMANTIC_BLOCK_CATALOG.find((item) => item.type === type);
}

interface BlockFieldVisibility {
  title: boolean;
  subtitle: boolean;
  badgeText: boolean;
  bodyText: boolean;
  ctaLabel: boolean;
  ctaUrl: boolean;
  imageUrl: boolean;
  variantStyle: boolean;
  columns: boolean;
  thresholdAmount: boolean;
  slides: boolean;
}

const NO_EXTRA_FIELDS: BlockFieldVisibility = {
  title: false,
  subtitle: false,
  badgeText: false,
  bodyText: false,
  ctaLabel: false,
  ctaUrl: false,
  imageUrl: false,
  variantStyle: false,
  columns: false,
  thresholdAmount: false,
  slides: false,
};

function fields(overrides: Partial<BlockFieldVisibility>): BlockFieldVisibility {
  return { ...NO_EXTRA_FIELDS, ...overrides };
}

const BLOCK_FIELD_VISIBILITY: Record<string, BlockFieldVisibility> = {
  logo: fields({ title: true, imageUrl: true }),
  catalog_button: fields({ ctaLabel: true }),
  search_bar: fields({ subtitle: true }),
  cta_button: fields({ ctaLabel: true, ctaUrl: true, variantStyle: true }),
  nav_links: NO_EXTRA_FIELDS,
  header_filters: NO_EXTRA_FIELDS,
  help_trigger: NO_EXTRA_FIELDS,
  language_switcher: NO_EXTRA_FIELDS,
  account_trigger: NO_EXTRA_FIELDS,
  wishlist_trigger: NO_EXTRA_FIELDS,
  cart_trigger: NO_EXTRA_FIELDS,

  hero_slider: fields({ slides: true }),
  hero_banner: fields({
    title: true,
    subtitle: true,
    badgeText: true,
    bodyText: true,
    ctaLabel: true,
    ctaUrl: true,
    imageUrl: true,
  }),
  promo_split: fields({
    title: true,
    subtitle: true,
    badgeText: true,
    bodyText: true,
    ctaLabel: true,
    ctaUrl: true,
    imageUrl: true,
  }),
  category_bento: fields({ title: true, subtitle: true, columns: true }),
  brand_marquee: fields({ title: true }),
  trust_badges: fields({ title: true, subtitle: true, columns: true }),
  featured_products: fields({ title: true, subtitle: true, columns: true }),
  catalog_explorer: fields({ columns: true }),
  faq_accordion: fields({ title: true, subtitle: true }),
  newsletter_cta: fields({ title: true, subtitle: true, badgeText: true, ctaLabel: true }),

  breadcrumb_trail: NO_EXTRA_FIELDS,
  product_summary: NO_EXTRA_FIELDS,
  variant_selector: fields({ title: true }),
  buy_actions: fields({ ctaLabel: true }),
  trust_strip: fields({ title: true, subtitle: true }),
  spec_table: fields({ title: true }),
  usage_guide: fields({ title: true, subtitle: true, bodyText: true }),
  reviews_section: NO_EXTRA_FIELDS,
  related_products: fields({ title: true }),

  sidebar_search: fields({ title: true, subtitle: true }),
  filter_group: NO_EXTRA_FIELDS,
  sidebar_promo_card: fields({
    title: true,
    subtitle: true,
    badgeText: true,
    bodyText: true,
    ctaLabel: true,
    ctaUrl: true,
    imageUrl: true,
  }),

  cart_free_shipping_bar: fields({ thresholdAmount: true }),
  cart_items_list: NO_EXTRA_FIELDS,
  cart_coupon_hint: fields({ title: true, subtitle: true }),
  cart_upsell_strip: fields({ title: true }),
  cart_summary_footer: NO_EXTRA_FIELDS,

  brand_about_column: fields({ title: true, subtitle: true, bodyText: true }),
  footer_nav_column: fields({ title: true }),
  contact_hours_column: fields({ title: true, bodyText: true }),
  payment_badges_column: fields({ title: true, bodyText: true }),
};

function getBlockFieldVisibility(type: string): BlockFieldVisibility {
  return BLOCK_FIELD_VISIBILITY[type] ?? NO_EXTRA_FIELDS;
}

function getZoneBlockList(
  semantic: SemanticLayoutConfig,
  zone: SemanticZoneKey,
): SemanticBlockConfig[] {
  switch (zone) {
    case 'header':
      return [
        ...semantic.header.leftBlocks,
        ...semantic.header.centerBlocks,
        ...semantic.header.rightBlocks,
      ];
    case 'main':
      return semantic.main.sections;
    case 'pdp':
      return semantic.pdp.blocks;
    case 'sidebar':
      return semantic.aside.sidebarBlocks;
    case 'cart_drawer':
      return semantic.aside.cartDrawerBlocks;
    case 'footer':
      return semantic.footer.blocks;
  }
}

function findBlockWithLocation(
  semantic: SemanticLayoutConfig,
  blockId: string | null,
): { zone: SemanticZoneKey; subZone?: HeaderSubZone; block: SemanticBlockConfig } | null {
  if (!blockId) return null;

  for (const subZone of HEADER_SUBZONES) {
    const match = semantic.header[subZone.key].find((b) => b.id === blockId);
    if (match) return { zone: 'header', subZone: subZone.key, block: match };
  }

  const mainMatch = semantic.main.sections.find((b) => b.id === blockId);
  if (mainMatch) return { zone: 'main', block: mainMatch };

  const pdpMatch = semantic.pdp.blocks.find((b) => b.id === blockId);
  if (pdpMatch) return { zone: 'pdp', block: pdpMatch };

  const sidebarMatch = semantic.aside.sidebarBlocks.find((b) => b.id === blockId);
  if (sidebarMatch) return { zone: 'sidebar', block: sidebarMatch };

  const drawerMatch = semantic.aside.cartDrawerBlocks.find((b) => b.id === blockId);
  if (drawerMatch) return { zone: 'cart_drawer', block: drawerMatch };

  const footerMatch = semantic.footer.blocks.find((b) => b.id === blockId);
  if (footerMatch) return { zone: 'footer', block: footerMatch };

  return null;
}

interface ZoneDimensionSliderProps {
  label: string;
  value: number | null | undefined;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  unit: 'px' | '%';
  locale: Locale;
  onChange: (next: number | null) => void;
}

function ZoneDimensionSlider({
  label,
  value,
  defaultValue,
  min,
  max,
  step,
  unit,
  locale,
  onChange,
}: ZoneDimensionSliderProps) {
  const isCustom = typeof value === 'number' && Number.isFinite(value);
  const effectiveValue = isCustom ? value : defaultValue;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium" style={{ color: 'var(--text)' }}>
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className="font-mono text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded"
            style={{
              background: isCustom
                ? 'color-mix(in srgb, var(--accent) 12%, transparent)'
                : 'var(--surface-2)',
              color: isCustom ? 'var(--accent)' : 'var(--text-2)',
              border: '1px solid var(--border)',
            }}
          >
            {effectiveValue}
            {unit}
          </span>
          {isCustom ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              title={tr(locale, 'Varsayılana qaytar', 'Reset to default', 'Сбросить')}
              aria-label={tr(locale, 'Varsayılana qaytar', 'Reset to default', 'Сбросить')}
              className="p-1 rounded hover:bg-[var(--surface-2)] transition-colors"
              style={{ color: 'var(--text-2)' }}
            >
              <RotateCcw size={11} aria-hidden />
            </button>
          ) : null}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={effectiveValue}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--accent)]"
        aria-label={label}
      />
    </div>
  );
}

interface SortableLayerCardProps {
  block: SemanticBlockConfig;
  locale: Locale;
  isSelected: boolean;
  headerSubZone?: HeaderSubZone;
  onSelect: () => void;
  onToggleEnabled: () => void;
  onRemove: () => void;
  onMoveHeaderSubZone?: (target: HeaderSubZone) => void;
}

function SortableLayerCard({
  block,
  locale,
  isSelected,
  headerSubZone,
  onSelect,
  onToggleEnabled,
  onRemove,
  onMoveHeaderSubZone,
}: SortableLayerCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
  });

  const catalogItem = getCatalogMeta(block.type);
  const typeTitle = catalogItem ? catalogItem[locale].title : block.type;
  const label = block.title?.trim() || typeTitle;
  const isRequired = Boolean(catalogItem?.required);

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'builder-layer',
        isSelected && 'is-selected',
        !block.enabled && 'is-disabled',
        isDragging && 'is-dragging',
      )}
    >
      <div className="builder-layer__row">
        <button
          type="button"
          className="builder-layer__handle"
          aria-label={tr(locale, `${label} sürüklə`, `Drag ${label}`, `Перетащить ${label}`)}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={15} aria-hidden />
        </button>

        <button
          type="button"
          className="builder-layer__select"
          onClick={onSelect}
        >
          <span className="builder-layer__title">{label}</span>
          <span className="builder-layer__meta">
            {label !== typeTitle ? <span>{typeTitle}</span> : null}
            {isRequired ? (
              <Badge tone="info">{tr(locale, 'Əsas', 'Core', 'Базовый')}</Badge>
            ) : null}
            {!block.enabled ? (
              <Badge tone="neutral">{tr(locale, 'Gizlidir', 'Hidden', 'Скрыт')}</Badge>
            ) : null}
          </span>
        </button>

        <div className="builder-layer__actions">
          <button
            type="button"
            className="builder-layer__icon-btn"
            aria-label={
              block.enabled
                ? tr(locale, 'Bloku gizlət', 'Disable block', 'Отключить блок')
                : tr(locale, 'Bloku aktiv et', 'Enable block', 'Включить блок')
            }
            title={
              block.enabled
                ? tr(locale, 'Bloku gizlət', 'Hide block', 'Скрыть блок')
                : tr(locale, 'Bloku göstər', 'Show block', 'Показать блок')
            }
            onClick={onToggleEnabled}
          >
            {block.enabled ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
          </button>

          <button
            type="button"
            className="builder-layer__icon-btn builder-layer__icon-btn--danger"
            disabled={isRequired}
            aria-label={
              isRequired
                ? tr(locale, 'Əsas blok silinə bilməz', 'Required core block cannot be removed', 'Обязательный базовый блок нельзя удалить')
                : tr(locale, 'Bloku sil', 'Remove block', 'Удалить блок')
            }
            title={
              isRequired
                ? tr(locale, 'Əsas blok silinə bilməz', 'Core required block', 'Обязательный блок')
                : tr(locale, 'Bloku sil', 'Remove block', 'Удалить блок')
            }
            onClick={onRemove}
          >
            {isRequired ? <Lock size={13} aria-hidden /> : <Trash2 size={14} aria-hidden />}
          </button>
        </div>
      </div>

      {headerSubZone && onMoveHeaderSubZone ? (
        <div
          className="builder-layer__move-row"
          role="group"
          aria-label={tr(locale, 'Header zona mövqeyi', 'Header zone position', 'Позиция в шапке')}
        >
          {HEADER_SUBZONES.map((sz) => (
            <button
              key={sz.key}
              type="button"
              className={cn('builder-slot-chip', headerSubZone === sz.key && 'is-current')}
              onClick={() => onMoveHeaderSubZone(sz.key)}
            >
              {tr(locale, sz.shortAz, sz.shortEn, sz.shortRu)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SemanticBuilderSection({
  tenantId,
  doc,
  storeName,
  storeSlug,
  locale,
  onChangeDoc,
}: SemanticBuilderSectionProps) {
  const effectiveTenantId = tenantId || doc.storeId;
  const [activeZone, setActiveZone] = useState<SemanticZoneKey>('main');
  const [canvasMode, setCanvasMode] = useState<'focus' | 'full'>('focus');
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [targetHeaderSubZone, setTargetHeaderSubZone] = useState<HeaderSubZone>('centerBlocks');

  const productsQuery = useQuery({
    queryKey: ['builder-preview-products', effectiveTenantId],
    queryFn: () => catalogApi.getProducts(effectiveTenantId, { page: 1, pageSize: 4 }),
    enabled: Boolean(effectiveTenantId),
    staleTime: 60_000,
  });

  const categoriesQuery = useQuery({
    queryKey: ['builder-preview-categories', effectiveTenantId],
    queryFn: () => catalogApi.getCategories(effectiveTenantId),
    enabled: Boolean(effectiveTenantId),
    staleTime: 60_000,
  });

  const brandsQuery = useQuery({
    queryKey: ['builder-preview-brands', effectiveTenantId],
    queryFn: () => brandsApi.getAdminBrands(effectiveTenantId),
    enabled: Boolean(effectiveTenantId),
    staleTime: 60_000,
  });

  const realProducts = useMemo(
    () => (productsQuery.data?.items ?? []).slice(0, 4),
    [productsQuery.data],
  );
  const realCategories = useMemo(
    () => (categoriesQuery.data ?? []).filter((c) => c.isActive).slice(0, 6),
    [categoriesQuery.data],
  );
  const realBrands = useMemo(
    () => (brandsQuery.data ?? []).filter((b) => b.isActive).slice(0, 6),
    [brandsQuery.data],
  );

  useEffect(() => {
    setActiveSlideIndex(0);
  }, [selectedBlockId]);

  const semantic = useMemo(
    () => resolveSemanticLayout(doc, storeName, locale),
    [doc, storeName, locale],
  );
  const history = useBuilderHistory(doc, onChangeDoc);
  const prevStoreIdRef = useRef(doc.storeId);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const [pulsedKey, setPulsedKey] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  function scrollCanvasToTarget(
    target: { blockId?: string | null; zone?: SemanticZoneKey },
    force = false,
  ) {
    const pulseId = target.blockId || (target.zone ? `zone:${target.zone}` : null);
    if (pulseId) {
      setPulsedKey(pulseId);
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
      pulseTimerRef.current = window.setTimeout(() => {
        setPulsedKey(null);
        pulseTimerRef.current = null;
      }, 950);
    }

    window.requestAnimationFrame(() => {
      const container = canvasRef.current;
      if (!container) return;

      const byBlock = target.blockId
        ? Array.from(container.querySelectorAll<HTMLElement>('[data-canvas-block-id]')).find(
            (node) => node.dataset.canvasBlockId === target.blockId,
          )
        : undefined;
      const byZone = target.zone
        ? Array.from(container.querySelectorAll<HTMLElement>('[data-canvas-zone]')).find(
            (node) => node.dataset.canvasZone === target.zone,
          )
        : undefined;
      const el = byBlock ?? byZone;
      if (!el) return;

      const studioHeadBottom =
        document.querySelector('.studio-head')?.getBoundingClientRect().bottom ?? 180;
      const rect = el.getBoundingClientRect();
      const isVisible =
        rect.top >= studioHeadBottom + 12 && rect.bottom <= window.innerHeight - 20;

      if (force || !isVisible) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    });
  }

  function handleZoneChange(zone: SemanticZoneKey) {
    setActiveZone(zone);
    scrollCanvasToTarget({ zone }, true);
  }

  function handleSelectLayer(blockId: string) {
    setSelectedBlockId(blockId);
    scrollCanvasToTarget({ blockId }, true);
  }

  useEffect(() => {
    if (prevStoreIdRef.current !== doc.storeId) {
      prevStoreIdRef.current = doc.storeId;
      history.resetHistory(doc);
    }
  }, [doc, history]);

  const selectedEntry = useMemo(
    () => findBlockWithLocation(semantic, selectedBlockId),
    [semantic, selectedBlockId],
  );

  useEffect(() => {
    if (selectedEntry) return;
    const zoneBlocks = getZoneBlockList(semantic, activeZone);
    if (zoneBlocks.length > 0) {
      setSelectedBlockId(zoneBlocks[0].id);
    } else {
      setSelectedBlockId(null);
    }
  }, [activeZone, selectedEntry, semantic]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function commitSemantic(
    nextSemantic: SemanticLayoutConfig,
    nextSidebarPos?: SidebarPositionOption,
  ) {
    const pos = nextSidebarPos ?? nextSemantic.aside.sidebarPosition;
    const currentSlots = [...(doc.layout.activeSlots ?? [])];

    const slotHasEnabledWidgets = (slotKey: string) =>
      doc.filters.some((f) => f.enabled && f.placementSlot === slotKey) ||
      doc.search.some((s) => s.enabled && s.placementSlot === slotKey) ||
      (doc.banners ?? []).some((b) => b.enabled && b.placementSlot === slotKey) ||
      (doc.navigation ?? []).some((n) => n.enabled && n.placementSlot === slotKey);

    let nextSlots = currentSlots;

    if (pos === 'left' || pos === 'both') {
      if (!nextSlots.includes('left_sidebar')) {
        nextSlots = [...nextSlots, 'left_sidebar'];
      }
    } else if (nextSidebarPos !== undefined && !slotHasEnabledWidgets('left_sidebar')) {
      nextSlots = nextSlots.filter((s) => s !== 'left_sidebar');
    }

    if (pos === 'right' || pos === 'both') {
      if (!nextSlots.includes('right_sidebar')) {
        nextSlots = [...nextSlots, 'right_sidebar'];
      }
    } else if (nextSidebarPos !== undefined && !slotHasEnabledWidgets('right_sidebar')) {
      nextSlots = nextSlots.filter((s) => s !== 'right_sidebar');
    }

    const nextDoc: StoreConfigDocument = {
      ...doc,
      schemaVersion: '2.0',
      semanticLayout: nextSemantic,
      layout: {
        ...doc.layout,
        activeSlots: nextSlots,
      },
    };

    history.pushSnapshot(doc, nextDoc);
    onChangeDoc(nextDoc);
  }

  function updateZoneBlocks(
    zone: SemanticZoneKey,
    updater: (blocks: SemanticBlockConfig[]) => SemanticBlockConfig[],
    headerSubZone?: HeaderSubZone,
  ) {
    if (zone === 'header') {
      const target = headerSubZone ?? 'centerBlocks';
      commitSemantic({
        ...semantic,
        header: {
          ...semantic.header,
          [target]: updater(semantic.header[target]),
        },
      });
      return;
    }
    if (zone === 'main') {
      commitSemantic({
        ...semantic,
        main: { ...semantic.main, sections: updater(semantic.main.sections) },
      });
      return;
    }
    if (zone === 'pdp') {
      commitSemantic({
        ...semantic,
        pdp: { ...semantic.pdp, blocks: updater(semantic.pdp.blocks) },
      });
      return;
    }
    if (zone === 'sidebar') {
      commitSemantic({
        ...semantic,
        aside: { ...semantic.aside, sidebarBlocks: updater(semantic.aside.sidebarBlocks) },
      });
      return;
    }
    if (zone === 'cart_drawer') {
      commitSemantic({
        ...semantic,
        aside: {
          ...semantic.aside,
          cartDrawerBlocks: updater(semantic.aside.cartDrawerBlocks),
        },
      });
      return;
    }
    commitSemantic({
      ...semantic,
      footer: { ...semantic.footer, blocks: updater(semantic.footer.blocks) },
    });
  }

  function handleSortEnd(
    zone: SemanticZoneKey,
    event: DragEndEvent,
    headerSubZone?: HeaderSubZone,
  ) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    updateZoneBlocks(
      zone,
      (blocks) => {
        const oldIndex = blocks.findIndex((b) => b.id === active.id);
        const newIndex = blocks.findIndex((b) => b.id === over.id);
        if (oldIndex < 0 || newIndex < 0) return blocks;
        return arrayMove(blocks, oldIndex, newIndex);
      },
      headerSubZone,
    );
    scrollCanvasToTarget({ blockId: String(active.id), zone }, true);
  }

  function getZoneLabel(zone: SemanticZoneKey): string {
    return ZONE_TABS.find((z) => z.key === zone)?.[locale] ?? zone;
  }

  function getHeaderSubZoneLabel(subZone: HeaderSubZone): string {
    return HEADER_SUBZONES.find((h) => h.key === subZone)?.[locale] ?? subZone;
  }

  function getBlockHumanTitle(block: SemanticBlockConfig): string {
    return block.title?.trim() || getCatalogMeta(block.type)?.[locale].title || block.type;
  }

  function handleMoveHeaderBlock(blockId: string, from: HeaderSubZone, to: HeaderSubZone) {
    if (from === to) return;
    const moving = semantic.header[from].find((b) => b.id === blockId);
    if (!moving) return;

    commitSemantic({
      ...semantic,
      header: {
        ...semantic.header,
        [from]: semantic.header[from].filter((b) => b.id !== blockId),
        [to]: [...semantic.header[to], moving],
      },
    });
    setSelectedBlockId(blockId);
    setTargetHeaderSubZone(to);
    scrollCanvasToTarget({ blockId, zone: 'header' }, true);
    toast.success(
      tr(
        locale,
        `«${getBlockHumanTitle(moving)}» → Header (${getHeaderSubZoneLabel(to)})`,
        `Moved "${getBlockHumanTitle(moving)}" to Header (${getHeaderSubZoneLabel(to)})`,
        `«${getBlockHumanTitle(moving)}» → Шапка (${getHeaderSubZoneLabel(to)})`,
      ),
    );
  }

  function handleToggleBlock(
    zone: SemanticZoneKey,
    blockId: string,
    headerSubZone?: HeaderSubZone,
  ) {
    updateZoneBlocks(
      zone,
      (blocks) => blocks.map((b) => (b.id === blockId ? { ...b, enabled: !b.enabled } : b)),
      headerSubZone,
    );
    scrollCanvasToTarget({ blockId, zone });
  }

  function handleRemoveBlock(
    zone: SemanticZoneKey,
    block: SemanticBlockConfig,
    headerSubZone?: HeaderSubZone,
  ) {
    const catalog = getCatalogMeta(block.type);
    if (catalog?.required) return;
    updateZoneBlocks(
      zone,
      (blocks) => blocks.filter((b) => b.id !== block.id),
      headerSubZone,
    );
    if (selectedBlockId === block.id) {
      setSelectedBlockId(null);
    }
    scrollCanvasToTarget({ zone });
    toast.info(
      tr(
        locale,
        `«${getBlockHumanTitle(block)}» ${getZoneLabel(zone)} zonasından silindi`,
        `Removed "${getBlockHumanTitle(block)}" from ${getZoneLabel(zone)}`,
        `«${getBlockHumanTitle(block)}» удалён из зоны «${getZoneLabel(zone)}»`,
      ),
      {
        action: {
          label: tr(locale, 'Geri al', 'Undo', 'Отменить'),
          onClick: () => history.undo(),
        },
      },
    );
  }

  function handleAddBlock(type: string, zoneOverride?: SemanticZoneKey) {
    const targetZone = zoneOverride ?? activeZone;
    const catalog = getCatalogMeta(type);
    const zoneBlocks = getZoneBlockList(semantic, targetZone);
    if (catalog?.singleton && zoneBlocks.some((b) => b.type === type)) {
      return;
    }

    if (zoneOverride && zoneOverride !== activeZone) {
      setActiveZone(zoneOverride);
    }

    const newBlock = createSemanticBlock(type, undefined, locale);
    if (targetZone === 'header') {
      updateZoneBlocks(
        'header',
        (blocks) => [...blocks, newBlock],
        targetHeaderSubZone,
      );
    } else if (targetZone === 'main' && (type === 'hero_slider' || type === 'hero_banner')) {
      updateZoneBlocks('main', (blocks) => [newBlock, ...blocks]);
    } else {
      updateZoneBlocks(targetZone, (blocks) => [...blocks, newBlock]);
    }
    setSelectedBlockId(newBlock.id);
    scrollCanvasToTarget({ blockId: newBlock.id, zone: targetZone }, true);
    const destLabel =
      targetZone === 'header'
        ? `${getZoneLabel('header')} (${getHeaderSubZoneLabel(targetHeaderSubZone)})`
        : getZoneLabel(targetZone);
    toast.success(
      tr(
        locale,
        `«${getBlockHumanTitle(newBlock)}» əlavə edildi → ${destLabel}`,
        `Added "${getBlockHumanTitle(newBlock)}" → ${destLabel}`,
        `Добавлено «${getBlockHumanTitle(newBlock)}» → ${destLabel}`,
      ),
      {
        action: {
          label: tr(locale, 'Geri al', 'Undo', 'Отменить'),
          onClick: () => history.undo(),
        },
      },
    );
  }

  function handleUpdateSelectedBlock(patch: Partial<SemanticBlockConfig>) {
    if (!selectedEntry) return;
    const { zone, subZone, block } = selectedEntry;
    updateZoneBlocks(
      zone,
      (blocks) => blocks.map((b) => (b.id === block.id ? { ...b, ...patch } : b)),
      subZone,
    );
    scrollCanvasToTarget({ blockId: block.id, zone });
  }

  function handleSelectFromCanvas(zone: SemanticZoneKey, blockId: string) {
    setActiveZone(zone);
    setSelectedBlockId(blockId);
  }

  function handleMoveBlockOrder(
    zone: SemanticZoneKey,
    blockId: string,
    delta: -1 | 1,
    headerSubZone?: HeaderSubZone,
  ) {
    updateZoneBlocks(
      zone,
      (blocks) => {
        const idx = blocks.findIndex((b) => b.id === blockId);
        const targetIdx = idx + delta;
        if (idx < 0 || targetIdx < 0 || targetIdx >= blocks.length) return blocks;
        return arrayMove(blocks, idx, targetIdx);
      },
      headerSubZone,
    );
    scrollCanvasToTarget({ blockId, zone });
  }

  const themeTokens = useMemo(() => themeConfigToTokens(doc.theme), [doc.theme]);
  const themeVars = useMemo(() => themeToCssVars(themeTokens), [themeTokens]);
  const themeAttrs = useMemo(() => themeDataAttributes(themeTokens), [themeTokens]);

  const activeZoneBlocks = getZoneBlockList(semantic, activeZone);
  const allowedZoneTypes = SEMANTIC_ZONE_BLOCK_TYPES[activeZone];

  const selectedCatalog = selectedEntry ? getCatalogMeta(selectedEntry.block.type) : undefined;
  const sidebarPos = semantic.aside.sidebarPosition;

  const renderCanvasBlock = (
    block: SemanticBlockConfig,
    zone: SemanticZoneKey,
    content: React.ReactNode,
    subZone?: HeaderSubZone,
  ) => {
    const list =
      zone === 'header' && subZone
        ? semantic.header[subZone]
        : zone === 'main'
          ? semantic.main.sections
          : zone === 'pdp'
            ? semantic.pdp.blocks
            : zone === 'sidebar'
              ? semantic.aside.sidebarBlocks
              : zone === 'cart_drawer'
                ? semantic.aside.cartDrawerBlocks
                : semantic.footer.blocks;
    const blockIdx = list.findIndex((b) => b.id === block.id);
    const isFirst = blockIdx <= 0;
    const isLast = blockIdx < 0 || blockIdx >= list.length - 1;
    const isRequired = Boolean(getCatalogMeta(block.type)?.required);
    const isSelected = selectedBlockId === block.id;

    return (
      <div
        key={block.id}
        data-canvas-block-id={block.id}
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation();
          handleSelectFromCanvas(zone, block.id);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            handleSelectFromCanvas(zone, block.id);
          }
        }}
        className={cn(
          'builder-sf-block',
          isSelected && 'is-selected',
          pulsedKey === block.id && 'is-focus-pulsed',
          !block.enabled && 'is-muted',
        )}
      >
        {isSelected ? (
          <div
            className="builder-sf-block__toolbar"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="builder-sf-block__tool-btn"
              disabled={isFirst}
              aria-label={tr(locale, 'Yuxarı', 'Move up', 'Вверх')}
              title={tr(locale, 'Yuxarı daşı', 'Move up', 'Переместить вверх')}
              onClick={() => handleMoveBlockOrder(zone, block.id, -1, subZone)}
            >
              <ArrowUp size={13} aria-hidden />
            </button>
            <button
              type="button"
              className="builder-sf-block__tool-btn"
              disabled={isLast}
              aria-label={tr(locale, 'Aşağı', 'Move down', 'Вниз')}
              title={tr(locale, 'Aşağı daşı', 'Move down', 'Переместить вниз')}
              onClick={() => handleMoveBlockOrder(zone, block.id, 1, subZone)}
            >
              <ArrowDown size={13} aria-hidden />
            </button>
            <button
              type="button"
              className="builder-sf-block__tool-btn"
              aria-label={
                block.enabled
                  ? tr(locale, 'Gizlət', 'Hide', 'Скрыть')
                  : tr(locale, 'Göstər', 'Show', 'Показать')
              }
              title={
                block.enabled
                  ? tr(locale, 'Bloku gizlət', 'Hide block', 'Скрыть блок')
                  : tr(locale, 'Bloku göstər', 'Show block', 'Показать блок')
              }
              onClick={() => handleToggleBlock(zone, block.id, subZone)}
            >
              {block.enabled ? <Eye size={13} aria-hidden /> : <EyeOff size={13} aria-hidden />}
            </button>
            {!isRequired ? (
              <button
                type="button"
                className="builder-sf-block__tool-btn builder-sf-block__tool-btn--danger"
                aria-label={tr(locale, 'Bloku sil', 'Remove block', 'Удалить блок')}
                title={tr(locale, 'Bloku sil', 'Remove block', 'Удалить блок')}
                onClick={() => handleRemoveBlock(zone, block, subZone)}
              >
                <Trash2 size={13} aria-hidden />
              </button>
            ) : null}
          </div>
        ) : (
          <span className="builder-sf-block__tag">
            {getCatalogMeta(block.type)?.[locale].title ?? block.type}
          </span>
        )}
        {content}
      </div>
    );
  };

  const renderHeaderPillContent = (block: SemanticBlockConfig) => {
    const label = block.title?.trim() || getCatalogMeta(block.type)?.[locale].title || block.type;
    if (block.type === 'logo') {
      const logoImg = resolveMediaUrl(block.imageUrl);
      const brandText = block.title?.trim() || storeName || doc.storeId;
      return (
        <span className="inline-flex items-center gap-2 font-bold">
          {logoImg ? (
            <img
              src={logoImg}
              alt={brandText}
              style={{
                width: 22,
                height: 22,
                objectFit: 'cover',
                borderRadius: 'var(--r-small)',
                border: '1px solid var(--sf-border)',
              }}
            />
          ) : (
            <span className="builder-sf-pill builder-sf-pill--primary">
              {brandText.slice(0, 1).toUpperCase() || 'H'}
            </span>
          )}
          <span>{brandText}</span>
        </span>
      );
    }
    if (block.type === 'catalog_button') {
      return (
        <span className="builder-sf-pill">
          {block.ctaLabel?.trim() || label}
        </span>
      );
    }
    if (block.type === 'search_bar') {
      return (
        <span className="builder-sf-pill">
          {block.subtitle?.trim() || tr(locale, 'Məhsul axtar...', 'Search catalog...', 'Поиск в каталоге...')}
        </span>
      );
    }
    if (block.type === 'cta_button') {
      return (
        <span className="builder-sf-pill builder-sf-pill--primary">
          {block.ctaLabel?.trim() || label}
        </span>
      );
    }
    if (block.type === 'cart_trigger') {
      return (
        <span className="builder-sf-pill builder-sf-pill--primary">
          {label} (2)
        </span>
      );
    }
    return <span className="builder-sf-pill">{label}</span>;
  };

  const renderMainBlockPreview = (block: SemanticBlockConfig) => {
    const title = block.title?.trim() || getCatalogMeta(block.type)?.[locale].title || block.type;
    if (block.type === 'hero_banner' || block.type === 'promo_split') {
      return (
        <div className="builder-sf-section-card builder-sf-section-card--hero">
          {block.badgeText ? <Badge tone="info">{block.badgeText}</Badge> : null}
          <strong className="text-[16px] leading-snug">{title}</strong>
          {block.subtitle ? <p className="text-[12px] opacity-80">{block.subtitle}</p> : null}
          {block.ctaLabel ? (
            <div>
              <span className="builder-sf-pill builder-sf-pill--primary">{block.ctaLabel}</span>
            </div>
          ) : null}
        </div>
      );
    }

    if (block.type === 'hero_slider') {
      const slides = block.slides ?? [];
      const isSelectedSlider = selectedBlockId === block.id;
      const safeSlideIdx =
        isSelectedSlider && activeSlideIndex >= 0 && activeSlideIndex < slides.length
          ? activeSlideIndex
          : 0;
      const currentSlide = slides[safeSlideIdx];
      const slideImage = resolveMediaUrl(currentSlide?.imageUrl);
      return (
        <div className="builder-sf-section-card builder-sf-section-card--hero">
          <div className="flex items-center justify-between gap-2 w-full">
            <Badge tone="info">
              {currentSlide?.badgeText?.trim() ||
                tr(locale, 'SLAYDER', 'SLIDER', 'СЛАЙДЕР')}
            </Badge>
            <span className="text-[11px] opacity-75">
              {slides.length > 0
                ? `${safeSlideIdx + 1}/${slides.length}`
                : `0 ${tr(locale, 'slayd', 'slides', 'слайд.')}`}
            </span>
          </div>
          <div className="flex items-start justify-between gap-3 w-full">
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <strong className="text-[16px] leading-snug">
                {currentSlide?.title?.trim() || title}
              </strong>
              {currentSlide?.subtitle ? (
                <p className="text-[12px] opacity-80">{currentSlide.subtitle}</p>
              ) : null}
            </div>
            {slideImage ? (
              <img
                src={slideImage}
                alt={currentSlide?.title?.trim() || title}
                style={{
                  width: 68,
                  height: 48,
                  objectFit: 'cover',
                  borderRadius: 'var(--r-small)',
                  border: '1px solid var(--border)',
                  flexShrink: 0,
                }}
              />
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-2 w-full pt-1">
            {currentSlide?.ctaLabel ? (
              <span className="builder-sf-pill builder-sf-pill--primary">
                {currentSlide.ctaLabel}
              </span>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-1.5">
              {slides.slice(0, 10).map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`${tr(locale, 'Slayd', 'Slide', 'Слайд')} ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectFromCanvas('main', block.id);
                    setActiveSlideIndex(idx);
                  }}
                  style={{
                    width: idx === safeSlideIdx ? 16 : 7,
                    height: 7,
                    borderRadius: 999,
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    background: 'currentColor',
                    opacity: idx === safeSlideIdx ? 0.95 : 0.35,
                    transition: 'width 160ms ease, opacity 160ms ease',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (
      block.type === 'catalog_explorer' ||
      block.type === 'featured_products' ||
      block.type === 'category_bento'
    ) {
      const cols =
        viewport === 'mobile'
          ? block.columnsMobile
          : viewport === 'tablet'
            ? block.columnsTablet
            : block.columnsDesktop;
      const safeCols = Math.max(1, Math.min(4, cols || 3));
      const itemsCount = block.type === 'category_bento' ? safeCols : Math.max(3, safeCols);

      return (
        <div className="builder-sf-section-card">
          <div className="flex items-center justify-between gap-2">
            <strong className="text-[14px]">{title}</strong>
            <span className="text-[11px] opacity-75">
              {safeCols} {tr(locale, 'sütun', 'cols', 'кол.')}
            </span>
          </div>
          {block.subtitle ? <p className="text-[12px] opacity-75">{block.subtitle}</p> : null}
          <div
            className="builder-sf-mini-grid"
            style={{ gridTemplateColumns: `repeat(${safeCols}, minmax(0, 1fr))` }}
          >
            {block.type === 'category_bento' && realCategories.length > 0
              ? realCategories.slice(0, Math.max(safeCols, 4)).map((cat) => (
                  <div key={cat.id} className="builder-sf-mini-card">
                    <span className="text-[11px] font-semibold truncate">{cat.displayName}</span>
                    <span className="text-[10px] opacity-65 truncate">/{cat.slug}</span>
                  </div>
                ))
              : block.type !== 'category_bento' && realProducts.length > 0
                ? realProducts.slice(0, Math.min(realProducts.length, Math.max(safeCols, 4))).map((prod) => {
                    const img = resolveMediaUrl(prod.imageUrls[0]);
                    return (
                      <div key={prod.id} className="builder-sf-mini-card">
                        {img ? (
                          <img
                            src={img}
                            alt={prod.title}
                            className="builder-sf-mini-thumb-img"
                          />
                        ) : (
                          <div className="builder-sf-mini-thumb" />
                        )}
                        <span className="text-[11px] font-semibold truncate">{prod.title}</span>
                        <span className="font-mono text-[10px] opacity-80 tabular">
                          {formatCurrency(prod.price, prod.currency)}
                        </span>
                      </div>
                    );
                  })
                : Array.from({ length: itemsCount }).map((_, idx) => (
                    <div key={idx} className="builder-sf-mini-card">
                      <div className="builder-sf-mini-thumb" />
                      <span className="text-[11px] font-semibold">
                        {block.type === 'category_bento'
                          ? `${tr(locale, 'Kateqoriya', 'Category', 'Категория')} ${idx + 1}`
                          : `${tr(locale, 'Məhsul', 'Product', 'Товар')} #${idx + 1}`}
                      </span>
                    </div>
                  ))}
          </div>
        </div>
      );
    }

    if (block.type === 'brand_marquee' && realBrands.length > 0) {
      return (
        <div className="builder-sf-section-card">
          <strong className="text-[13px]">{title}</strong>
          <div className="flex flex-wrap gap-1.5">
            {realBrands.map((b) => (
              <span key={b.id} className="builder-sf-pill">
                {b.name}
              </span>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="builder-sf-section-card">
        {block.badgeText ? <Badge tone="neutral">{block.badgeText}</Badge> : null}
        <strong className="text-[13px]">{title}</strong>
        {block.subtitle ? <p className="text-[12px] opacity-75">{block.subtitle}</p> : null}
        {block.bodyText ? <p className="text-[11px] opacity-75">{block.bodyText}</p> : null}
      </div>
    );
  };

  const renderCanvasQuickAdd = (zone: SemanticZoneKey) => {
    const zoneTypes = SEMANTIC_ZONE_BLOCK_TYPES[zone];
    const zoneBlocks = getZoneBlockList(semantic, zone);
    return (
      <div
        className="builder-canvas-quickadd"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="builder-canvas-quickadd__label">
          {zone === 'header'
            ? tr(
                locale,
                `+ Header (${getHeaderSubZoneLabel(targetHeaderSubZone)}) zonasına əlavə et:`,
                `+ Add to Header (${getHeaderSubZoneLabel(targetHeaderSubZone)}):`,
                `+ Добавить в Шапку (${getHeaderSubZoneLabel(targetHeaderSubZone)}):`,
              )
            : tr(locale, `+ ${getZoneLabel(zone)} zonasına əlavə et:`, `+ Add to ${getZoneLabel(zone)}:`, `+ Добавить в «${getZoneLabel(zone)}»:`)}
        </span>
        <div className="builder-palette">
          {zoneTypes.map((type) => {
            const meta = getCatalogMeta(type);
            const alreadyExists = zoneBlocks.some((b) => b.type === type);
            const isDisabled = Boolean(meta?.singleton && alreadyExists);
            return (
              <button
                key={type}
                type="button"
                className="builder-palette__chip"
                disabled={isDisabled}
                title={meta ? meta[locale].description : type}
                onClick={() => handleAddBlock(type, zone)}
              >
                <Plus size={13} aria-hidden />
                <span>{meta ? meta[locale].title : type}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSidebarBlocks = () => (
    <aside
      data-canvas-zone="sidebar"
      aria-label={tr(locale, 'Vitrin Yan Paneli', 'Storefront Sidebar', 'Боковая панель витрины')}
      className={cn(
        'builder-sf-aside builder-zone-box',
        activeZone === 'sidebar' && 'is-zone-active',
        canvasMode === 'full' && activeZone !== 'sidebar' && 'is-zone-dimmed',
        pulsedKey === 'zone:sidebar' && 'is-focus-pulsed',
      )}
      onClick={() => setActiveZone('sidebar')}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wide opacity-75">
          {tr(locale, 'Yan Panel', 'Sidebar', 'Боковая панель')}
        </span>
        {activeZone === 'sidebar' ? (
          <span className="builder-zone-badge">{tr(locale, 'Aktiv', 'Active', 'Активно')}</span>
        ) : null}
      </div>
      {semantic.aside.sidebarBlocks.map((block) =>
        renderCanvasBlock(
          block,
          'sidebar',
          <div className="builder-sf-mini-card">
            {block.badgeText ? <Badge tone="info">{block.badgeText}</Badge> : null}
            <strong className="text-[12px]">
              {block.title?.trim() || getCatalogMeta(block.type)?.[locale].title || block.type}
            </strong>
            <span className="text-[11px] opacity-75">
              {block.subtitle?.trim() ||
                (block.type === 'filter_group'
                  ? `${doc.filters.filter((f) => f.enabled).length} ${tr(locale, 'aktiv filtr', 'active filters', 'активных фильтров')}`
                  : block.type)}
            </span>
          </div>,
        ),
      )}
      {activeZone === 'sidebar' ? renderCanvasQuickAdd('sidebar') : null}
    </aside>
  );

  return (
    <div className="builder-shell">
      <div className="builder-bar">
        <div
          className="builder-zone-tabs"
          role="tablist"
          aria-label={tr(locale, 'Semantik Zonalar', 'Semantic Zones', 'Семантические зоны')}
        >
          {ZONE_TABS.map((zone) => {
            const count = getZoneBlockList(semantic, zone.key).length;
            const isActive = activeZone === zone.key;
            return (
              <button
                key={zone.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={cn('builder-zone-tab', isActive && 'is-active')}
                onClick={() => handleZoneChange(zone.key)}
              >
                <span>{zone[locale]}</span>
                <span className="builder-zone-tab__count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="builder-bar__tools">
          <div
            className="segmented segmented--sm"
            role="group"
            aria-label={tr(locale, 'Ekran ölçüsü', 'Viewport size', 'Размер экрана')}
          >
            <button
              type="button"
              className={cn('segmented__item', viewport === 'desktop' && 'is-selected')}
              onClick={() => setViewport('desktop')}
            >
              <Monitor size={14} aria-hidden />
              <span>{tr(locale, 'Masaüstü', 'Desktop', 'Десктоп')}</span>
            </button>
            <button
              type="button"
              className={cn('segmented__item', viewport === 'tablet' && 'is-selected')}
              onClick={() => setViewport('tablet')}
            >
              <Tablet size={14} aria-hidden />
              <span>{tr(locale, 'Planşet 768px', 'Tablet 768px', 'Планшет 768px')}</span>
            </button>
            <button
              type="button"
              className={cn('segmented__item', viewport === 'mobile' && 'is-selected')}
              onClick={() => setViewport('mobile')}
            >
              <Smartphone size={14} aria-hidden />
              <span>{tr(locale, 'Mobil 390px', 'Mobile 390px', 'Моб. 390px')}</span>
            </button>
          </div>

          <div className="builder-history-group">
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Undo2 size={15} />}
              disabled={!history.canUndo}
              onClick={history.undo}
              title="Ctrl+Z / Cmd+Z"
            >
              {tr(locale, 'Geri', 'Undo', 'Назад')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Redo2 size={15} />}
              disabled={!history.canRedo}
              onClick={history.redo}
              title="Ctrl+Y / Cmd+Shift+Z"
            >
              {tr(locale, 'İrəli', 'Redo', 'Повтор')}
            </Button>
            <span className="builder-history-meta">
              {history.historyIndex + 1}/{history.historyLength}
            </span>
          </div>
        </div>
      </div>

      <div className="builder-layout">
        <div className="builder-left">
          <Panel
            title={tr(
              locale,
              `${ZONE_TABS.find((z) => z.key === activeZone)?.az} Ayarları`,
              `${ZONE_TABS.find((z) => z.key === activeZone)?.en} Settings`,
              `Настройки: ${ZONE_TABS.find((z) => z.key === activeZone)?.ru}`,
            )}
          >
            <PanelSection>
              {activeZone === 'header' ? (
                <div className="builder-options-stack">
                  <Switch
                    checked={semantic.header.announcementEnabled}
                    onChange={(checked) => {
                      commitSemantic({
                        ...semantic,
                        header: { ...semantic.header, announcementEnabled: checked },
                      });
                      scrollCanvasToTarget({ zone: 'header' });
                    }}
                    label={tr(locale, 'Elan Zolağı (Topbar)', 'Announcement Bar', 'Полоса объявления')}
                  />
                  {semantic.header.announcementEnabled ? (
                    <>
                      <Field label={tr(locale, 'Elan Mətni', 'Announcement Text', 'Текст объявления')}>
                        {(id) => (
                          <TextInput
                            id={id}
                            value={semantic.header.announcementText ?? ''}
                            onChange={(e) => {
                              commitSemantic({
                                ...semantic,
                                header: {
                                  ...semantic.header,
                                  announcementText: e.target.value || null,
                                },
                              });
                              scrollCanvasToTarget({ zone: 'header' });
                            }}
                          />
                        )}
                      </Field>
                      <div className="grid grid-cols-2 gap-2">
                        <Field label={tr(locale, 'CTA Mətni', 'CTA Label', 'Текст кнопки CTA')}>
                          {(id) => (
                            <TextInput
                              id={id}
                              value={semantic.header.announcementCtaLabel ?? ''}
                              onChange={(e) => {
                                commitSemantic({
                                  ...semantic,
                                  header: {
                                    ...semantic.header,
                                    announcementCtaLabel: e.target.value || null,
                                  },
                                });
                                scrollCanvasToTarget({ zone: 'header' });
                              }}
                            />
                          )}
                        </Field>
                        <Field label={tr(locale, 'CTA Link', 'CTA URL', 'Ссылка CTA')}>
                          {(id) => (
                            <TextInput
                              id={id}
                              value={semantic.header.announcementCtaUrl ?? ''}
                              onChange={(e) => {
                                commitSemantic({
                                  ...semantic,
                                  header: {
                                    ...semantic.header,
                                    announcementCtaUrl: e.target.value || null,
                                  },
                                });
                                scrollCanvasToTarget({ zone: 'header' });
                              }}
                            />
                          )}
                        </Field>
                      </div>
                    </>
                  ) : null}

                  <Field label={tr(locale, 'Başlıq Hündürlüyü', 'Header Height', 'Высота шапки')}>
                    {(id) => (
                      <Select
                        id={id}
                        value={semantic.header.height}
                        options={ALLOWED_HEADER_HEIGHTS.map((h) => ({
                          value: h,
                          label:
                            h === 'compact'
                              ? tr(locale, 'Kompakt', 'Compact', 'Компактная')
                              : h === 'tall'
                                ? tr(locale, 'Hündür', 'Tall', 'Высокая')
                                : tr(locale, 'Standart', 'Standard', 'Стандартная'),
                        }))}
                        onChange={(e) => {
                          commitSemantic({
                            ...semantic,
                            header: {
                              ...semantic.header,
                              height: e.target.value as HeaderHeightOption,
                            },
                          });
                          scrollCanvasToTarget({ zone: 'header' });
                        }}
                      />
                    )}
                  </Field>

                  <Switch
                    checked={semantic.header.sticky}
                    onChange={(checked) => {
                      commitSemantic({
                        ...semantic,
                        header: { ...semantic.header, sticky: checked },
                      });
                      scrollCanvasToTarget({ zone: 'header' });
                    }}
                    label={tr(locale, 'Sabit Başlıq (Sticky)', 'Sticky Header', 'Фиксированная шапка (Sticky)')}
                  />
                  <Switch
                    checked={semantic.header.glass}
                    onChange={(checked) => {
                      commitSemantic({
                        ...semantic,
                        header: { ...semantic.header, glass: checked },
                      });
                      scrollCanvasToTarget({ zone: 'header' });
                    }}
                    label={tr(locale, 'Şüşə (Glass) Başlıq', 'Glass Header Surface', 'Стеклянная шапка (Glass)')}
                  />
                  <Switch
                    checked={semantic.header.showCategoryRibbon}
                    onChange={(checked) => {
                      commitSemantic({
                        ...semantic,
                        header: { ...semantic.header, showCategoryRibbon: checked },
                      });
                      scrollCanvasToTarget({ zone: 'header' });
                    }}
                    label={tr(locale, 'Kateqoriya Zolağı', 'Category Ribbon', 'Лента категорий')}
                  />

                  <div
                    className="pt-2 mt-1 flex flex-col gap-2.5"
                    style={{ borderTop: '1px solid var(--border)' }}
                  >
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wide"
                      style={{ color: 'var(--text-2)' }}
                    >
                      {tr(locale, 'Zona Ölçüləri', 'Zone Dimensions', 'Размеры зоны')}
                    </span>
                    <ZoneDimensionSlider
                      label={tr(locale, 'Dəqiq Hündürlük (px)', 'Exact Height (px)', 'Точная высота (px)')}
                      value={semantic.header.heightPx}
                      defaultValue={ZONE_DIMENSION_BOUNDS.headerHeightPx.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.headerHeightPx.min}
                      max={ZONE_DIMENSION_BOUNDS.headerHeightPx.max}
                      step={ZONE_DIMENSION_BOUNDS.headerHeightPx.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, heightPx: next },
                        });
                        scrollCanvasToTarget({ zone: 'header' });
                      }}
                    />
                    <ZoneDimensionSlider
                      label={tr(locale, 'Konteyner Eni (px)', 'Container Width (px)', 'Ширина контейнера (px)')}
                      value={semantic.header.maxWidthPx}
                      defaultValue={ZONE_DIMENSION_BOUNDS.headerMaxWidthPx.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.headerMaxWidthPx.min}
                      max={ZONE_DIMENSION_BOUNDS.headerMaxWidthPx.max}
                      step={ZONE_DIMENSION_BOUNDS.headerMaxWidthPx.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, maxWidthPx: next },
                        });
                        scrollCanvasToTarget({ zone: 'header' });
                      }}
                    />
                    <ZoneDimensionSlider
                      label={tr(locale, 'Üfüqi Boşluq / Padding (px)', 'Horizontal Padding (px)', 'Боковой отступ (px)')}
                      value={semantic.header.paddingX}
                      defaultValue={ZONE_DIMENSION_BOUNDS.headerPaddingX.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.headerPaddingX.min}
                      max={ZONE_DIMENSION_BOUNDS.headerPaddingX.max}
                      step={ZONE_DIMENSION_BOUNDS.headerPaddingX.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, paddingX: next },
                        });
                        scrollCanvasToTarget({ zone: 'header' });
                      }}
                    />
                  </div>
                </div>
              ) : null}

              {activeZone === 'main' ? (
                <div className="builder-options-stack">
                  <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                    {tr(
                      locale,
                      'Ana səhifə bölmələrinin ardıcıllığını sürükləyərək dəyişin.',
                      'Drag sections to reorder your storefront home layout.',
                      'Перетащите секции, чтобы изменить порядок на главной странице.',
                    )}
                  </p>
                  <div
                    className="pt-2 flex flex-col gap-2.5"
                    style={{ borderTop: '1px solid var(--border)' }}
                  >
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wide"
                      style={{ color: 'var(--text-2)' }}
                    >
                      {tr(locale, 'Zona Ölçüləri', 'Zone Dimensions', 'Размеры зоны')}
                    </span>
                    <ZoneDimensionSlider
                      label={tr(locale, 'Konteyner Eni (px)', 'Container Width (px)', 'Ширина контейнера (px)')}
                      value={semantic.main.maxWidthPx}
                      defaultValue={ZONE_DIMENSION_BOUNDS.mainMaxWidthPx.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.mainMaxWidthPx.min}
                      max={ZONE_DIMENSION_BOUNDS.mainMaxWidthPx.max}
                      step={ZONE_DIMENSION_BOUNDS.mainMaxWidthPx.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          main: { ...semantic.main, maxWidthPx: next },
                        });
                        scrollCanvasToTarget({ zone: 'main' });
                      }}
                    />
                    <ZoneDimensionSlider
                      label={tr(locale, 'Bölmələr Arası Məsafə (px)', 'Section Gap (px)', 'Отступ между секциями (px)')}
                      value={semantic.main.sectionGapPx}
                      defaultValue={ZONE_DIMENSION_BOUNDS.mainSectionGapPx.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.mainSectionGapPx.min}
                      max={ZONE_DIMENSION_BOUNDS.mainSectionGapPx.max}
                      step={ZONE_DIMENSION_BOUNDS.mainSectionGapPx.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          main: { ...semantic.main, sectionGapPx: next },
                        });
                        scrollCanvasToTarget({ zone: 'main' });
                      }}
                    />
                    <ZoneDimensionSlider
                      label={tr(locale, 'Şaquli Boşluq / Padding (px)', 'Vertical Padding (px)', 'Вертикальный отступ (px)')}
                      value={semantic.main.paddingY}
                      defaultValue={ZONE_DIMENSION_BOUNDS.mainPaddingY.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.mainPaddingY.min}
                      max={ZONE_DIMENSION_BOUNDS.mainPaddingY.max}
                      step={ZONE_DIMENSION_BOUNDS.mainPaddingY.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          main: { ...semantic.main, paddingY: next },
                        });
                        scrollCanvasToTarget({ zone: 'main' });
                      }}
                    />
                  </div>
                </div>
              ) : null}

              {activeZone === 'pdp' ? (
                <div className="builder-options-stack">
                  <Field label={tr(locale, 'Qalereya Düzülüşü', 'Gallery Layout', 'Макет галереи')}>
                    {(id) => (
                      <Select
                        id={id}
                        value={semantic.pdp.galleryLayout}
                        options={ALLOWED_PDP_GALLERY_LAYOUTS.map((opt) => ({
                          value: opt,
                          label:
                            opt === 'thumbnails_left'
                              ? tr(locale, 'Miniatürlər solda', 'Thumbnails left', 'Миниатюры слева')
                              : opt === 'stack'
                                ? tr(locale, 'Şaquli sıra (Stack)', 'Vertical stack', 'Вертикальный стек')
                                : tr(locale, 'Miniatürlər aşağıda', 'Thumbnails bottom', 'Миниатюры снизу'),
                        }))}
                        onChange={(e) => {
                          commitSemantic({
                            ...semantic,
                            pdp: {
                              ...semantic.pdp,
                              galleryLayout: e.target.value as PdpGalleryLayout,
                            },
                          });
                          scrollCanvasToTarget({ zone: 'pdp' });
                        }}
                      />
                    )}
                  </Field>

                  <div
                    className="pt-2 flex flex-col gap-2.5"
                    style={{ borderTop: '1px solid var(--border)' }}
                  >
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wide"
                      style={{ color: 'var(--text-2)' }}
                    >
                      {tr(locale, 'Zona Ölçüləri', 'Zone Dimensions', 'Размеры зоны')}
                    </span>
                    <ZoneDimensionSlider
                      label={tr(locale, 'Konteyner Eni (px)', 'Container Width (px)', 'Ширина контейнера (px)')}
                      value={semantic.pdp.maxWidthPx}
                      defaultValue={ZONE_DIMENSION_BOUNDS.pdpMaxWidthPx.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.pdpMaxWidthPx.min}
                      max={ZONE_DIMENSION_BOUNDS.pdpMaxWidthPx.max}
                      step={ZONE_DIMENSION_BOUNDS.pdpMaxWidthPx.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          pdp: { ...semantic.pdp, maxWidthPx: next },
                        });
                        scrollCanvasToTarget({ zone: 'pdp' });
                      }}
                    />
                    <ZoneDimensionSlider
                      label={tr(locale, 'Qalereya Eni (%)', 'Gallery Width (%)', 'Ширина галереи (%)')}
                      value={semantic.pdp.galleryWidthPercent}
                      defaultValue={ZONE_DIMENSION_BOUNDS.pdpGalleryWidthPercent.defaultPct}
                      min={ZONE_DIMENSION_BOUNDS.pdpGalleryWidthPercent.min}
                      max={ZONE_DIMENSION_BOUNDS.pdpGalleryWidthPercent.max}
                      step={ZONE_DIMENSION_BOUNDS.pdpGalleryWidthPercent.step}
                      unit="%"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          pdp: { ...semantic.pdp, galleryWidthPercent: next },
                        });
                        scrollCanvasToTarget({ zone: 'pdp' });
                      }}
                    />
                  </div>
                </div>
              ) : null}

              {activeZone === 'sidebar' ? (
                <div className="builder-options-stack">
                  <Field
                    label={tr(locale, 'Yan Panel Mövqeyi', 'Sidebar Position', 'Положение боковой панели')}
                    hint={tr(
                      locale,
                      'Uyğun sidebar slotlarını avtomatik aktivləşdirir.',
                      'Automatically syncs active sidebar layout slots.',
                      'Автоматически синхронизирует активные слоты боковых панелей.',
                    )}
                  >
                    {(id) => (
                      <Select
                        id={id}
                        value={semantic.aside.sidebarPosition}
                        options={ALLOWED_SIDEBAR_POSITIONS.map((opt) => ({
                          value: opt,
                          label:
                            opt === 'left'
                              ? tr(locale, 'Sol', 'Left', 'Слева')
                              : opt === 'right'
                                ? tr(locale, 'Sağ', 'Right', 'Справа')
                                : opt === 'both'
                                  ? tr(locale, 'Hər iki tərəf', 'Both sides', 'С обеих сторон')
                                  : tr(locale, 'Yoxdur', 'None', 'Нет'),
                        }))}
                        onChange={(e) => {
                          const pos = e.target.value as SidebarPositionOption;
                          commitSemantic(
                            {
                              ...semantic,
                              aside: { ...semantic.aside, sidebarPosition: pos },
                            },
                            pos,
                          );
                          scrollCanvasToTarget({ zone: 'sidebar' });
                        }}
                      />
                    )}
                  </Field>

                  <div
                    className="pt-2 flex flex-col gap-2.5"
                    style={{ borderTop: '1px solid var(--border)' }}
                  >
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wide"
                      style={{ color: 'var(--text-2)' }}
                    >
                      {tr(locale, 'Zona Ölçüləri', 'Zone Dimensions', 'Размеры зоны')}
                    </span>
                    <ZoneDimensionSlider
                      label={tr(locale, 'Yan Panel Eni (px)', 'Sidebar Width (px)', 'Ширина панели (px)')}
                      value={semantic.aside.sidebarWidthPx}
                      defaultValue={ZONE_DIMENSION_BOUNDS.sidebarWidthPx.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.sidebarWidthPx.min}
                      max={ZONE_DIMENSION_BOUNDS.sidebarWidthPx.max}
                      step={ZONE_DIMENSION_BOUNDS.sidebarWidthPx.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          aside: { ...semantic.aside, sidebarWidthPx: next },
                        });
                        scrollCanvasToTarget({ zone: 'sidebar' });
                      }}
                    />
                  </div>
                </div>
              ) : null}

              {activeZone === 'cart_drawer' ? (
                <div className="builder-options-stack">
                  <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                    {tr(
                      locale,
                      'Səbət drawer bloklarını və pulsuz çatdırılma limitini tənzimləyin.',
                      'Configure slide-over cart drawer blocks and free-shipping threshold.',
                      'Настройте блоки выдвижной корзины и порог бесплатной доставки.',
                    )}
                  </p>
                  <div
                    className="pt-2 flex flex-col gap-2.5"
                    style={{ borderTop: '1px solid var(--border)' }}
                  >
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wide"
                      style={{ color: 'var(--text-2)' }}
                    >
                      {tr(locale, 'Zona Ölçüləri', 'Zone Dimensions', 'Размеры зоны')}
                    </span>
                    <ZoneDimensionSlider
                      label={tr(locale, 'Drawer Eni (px)', 'Drawer Width (px)', 'Ширина корзины (px)')}
                      value={semantic.aside.cartDrawerWidthPx}
                      defaultValue={ZONE_DIMENSION_BOUNDS.cartDrawerWidthPx.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.cartDrawerWidthPx.min}
                      max={ZONE_DIMENSION_BOUNDS.cartDrawerWidthPx.max}
                      step={ZONE_DIMENSION_BOUNDS.cartDrawerWidthPx.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          aside: { ...semantic.aside, cartDrawerWidthPx: next },
                        });
                        scrollCanvasToTarget({ zone: 'cart_drawer' });
                      }}
                    />
                  </div>
                </div>
              ) : null}

              {activeZone === 'footer' ? (
                <div className="builder-options-stack">
                  <div className="grid grid-cols-2 gap-2">
                    <Field label={tr(locale, 'Desktop Sütunlar', 'Desktop Columns', 'Колонки (Desktop)')}>
                      {(id) => (
                        <Select
                          id={id}
                          value={String(semantic.footer.columnsDesktop)}
                          options={[1, 2, 3, 4].map((n) => ({
                            value: String(n),
                            label: `${n}`,
                          }))}
                          onChange={(e) => {
                            commitSemantic({
                              ...semantic,
                              footer: {
                                ...semantic.footer,
                                columnsDesktop: Number(e.target.value),
                              },
                            });
                            scrollCanvasToTarget({ zone: 'footer' });
                          }}
                        />
                      )}
                    </Field>
                    <Field label={tr(locale, 'Footer Tonu', 'Footer Tone', 'Тон подвала')}>
                      {(id) => (
                        <Select
                          id={id}
                          value={semantic.footer.tone}
                          options={ALLOWED_FOOTER_TONES.map((tone) => ({
                            value: tone,
                            label:
                              tone === 'dark'
                                ? tr(locale, 'Tünd (Dark)', 'Dark', 'Тёмная')
                                : tone === 'glass'
                                  ? tr(locale, 'Şüşə (Glass)', 'Glass', 'Стекло')
                                  : tr(locale, 'Açıq səth (Surface)', 'Light surface', 'Светлая поверхность'),
                          }))}
                          onChange={(e) => {
                            commitSemantic({
                              ...semantic,
                              footer: {
                                ...semantic.footer,
                                tone: e.target.value as FooterToneOption,
                              },
                            });
                            scrollCanvasToTarget({ zone: 'footer' });
                          }}
                        />
                      )}
                    </Field>
                  </div>
                  <Field label={tr(locale, 'Müəllif Hüququ Mətni', 'Copyright Text', 'Текст копирайта')}>
                    {(id) => (
                      <TextInput
                        id={id}
                        placeholder={`© ${new Date().getFullYear()} ${storeName}`}
                        value={semantic.footer.copyrightText ?? ''}
                        onChange={(e) => {
                          commitSemantic({
                            ...semantic,
                            footer: {
                              ...semantic.footer,
                              copyrightText: e.target.value || null,
                            },
                          });
                          scrollCanvasToTarget({ zone: 'footer' });
                        }}
                      />
                    )}
                  </Field>
                  <Switch
                    checked={semantic.footer.showPoweredBy}
                    onChange={(checked) => {
                      commitSemantic({
                        ...semantic,
                        footer: { ...semantic.footer, showPoweredBy: checked },
                      });
                      scrollCanvasToTarget({ zone: 'footer' });
                    }}
                    label={tr(locale, 'Powered by HPS nişanı', 'Show Powered by HPS', 'Показать Powered by HPS')}
                  />
                  <div
                    className="pt-2 flex flex-col gap-2.5"
                    style={{ borderTop: '1px solid var(--border)' }}
                  >
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wide"
                      style={{ color: 'var(--text-2)' }}
                    >
                      {tr(locale, 'Zona Ölçüləri', 'Zone Dimensions', 'Размеры зоны')}
                    </span>
                    <ZoneDimensionSlider
                      label={tr(locale, 'Konteyner Eni (px)', 'Container Width (px)', 'Ширина контейнера (px)')}
                      value={semantic.footer.maxWidthPx}
                      defaultValue={ZONE_DIMENSION_BOUNDS.footerMaxWidthPx.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.footerMaxWidthPx.min}
                      max={ZONE_DIMENSION_BOUNDS.footerMaxWidthPx.max}
                      step={ZONE_DIMENSION_BOUNDS.footerMaxWidthPx.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          footer: { ...semantic.footer, maxWidthPx: next },
                        });
                        scrollCanvasToTarget({ zone: 'footer' });
                      }}
                    />
                    <ZoneDimensionSlider
                      label={tr(locale, 'Şaquli Boşluq / Padding (px)', 'Vertical Padding (px)', 'Вертикальный отступ (px)')}
                      value={semantic.footer.paddingY}
                      defaultValue={ZONE_DIMENSION_BOUNDS.footerPaddingY.defaultPx}
                      min={ZONE_DIMENSION_BOUNDS.footerPaddingY.min}
                      max={ZONE_DIMENSION_BOUNDS.footerPaddingY.max}
                      step={ZONE_DIMENSION_BOUNDS.footerPaddingY.step}
                      unit="px"
                      locale={locale}
                      onChange={(next) => {
                        commitSemantic({
                          ...semantic,
                          footer: { ...semantic.footer, paddingY: next },
                        });
                        scrollCanvasToTarget({ zone: 'footer' });
                      }}
                    />
                  </div>
                </div>
              ) : null}
            </PanelSection>
          </Panel>

          <Panel
            title={tr(locale, 'Zona Blokları (Drag & Drop)', 'Zone Blocks (Drag & Drop)', 'Блоки зоны (Drag & Drop)')}
            actions={<Badge tone="neutral">{activeZoneBlocks.length}</Badge>}
          >
            <PanelSection
              title={tr(locale, '+ Blok Əlavə Et', '+ Add Block', '+ Добавить блок')}
            >
              <div className="builder-target-banner" role="status">
                <span>
                  {activeZone === 'header'
                    ? tr(
                        locale,
                        `Hədəf zona: Header & Nav → ${getHeaderSubZoneLabel(targetHeaderSubZone)}`,
                        `Target zone: Header & Nav → ${getHeaderSubZoneLabel(targetHeaderSubZone)}`,
                        `Целевая зона: Шапка → ${getHeaderSubZoneLabel(targetHeaderSubZone)}`,
                      )
                    : activeZone === 'main'
                      ? tr(
                          locale,
                          `Hədəf zona: ${getZoneLabel(activeZone)} (Hero yuxarıya, digərləri aşağıya)`,
                          `Target zone: ${getZoneLabel(activeZone)} (Hero top, others bottom)`,
                          `Целевая зона: ${getZoneLabel(activeZone)} (Hero вверх, остальное вниз)`,
                        )
                      : tr(
                          locale,
                          `Hədəf zona: ${getZoneLabel(activeZone)}`,
                          `Target zone: ${getZoneLabel(activeZone)}`,
                          `Целевая зона: ${getZoneLabel(activeZone)}`,
                        )}
                </span>
              </div>

              {activeZone === 'header' ? (
                <div className="mb-3">
                  <Field label={tr(locale, 'Hədəf Header Zonası', 'Target Header Slot', 'Целевая зона шапки')}>
                    {(id) => (
                      <Select
                        id={id}
                        value={targetHeaderSubZone}
                        options={HEADER_SUBZONES.map((sz) => ({
                          value: sz.key,
                          label: sz[locale],
                        }))}
                        onChange={(e) => setTargetHeaderSubZone(e.target.value as HeaderSubZone)}
                      />
                    )}
                  </Field>
                </div>
              ) : null}

              <div className="builder-palette">
                {allowedZoneTypes.map((type) => {
                  const meta = getCatalogMeta(type);
                  const alreadyExists = activeZoneBlocks.some((b) => b.type === type);
                  const isDisabled = Boolean(meta?.singleton && alreadyExists);

                  return (
                    <button
                      key={type}
                      type="button"
                      className="builder-palette__chip"
                      disabled={isDisabled}
                      title={meta ? meta[locale].description : type}
                      onClick={() => handleAddBlock(type)}
                    >
                      <Plus size={13} aria-hidden />
                      <span>{meta ? meta[locale].title : type}</span>
                    </button>
                  );
                })}
              </div>
            </PanelSection>

            <PanelSection
              title={tr(locale, 'Mövcud Sıra', 'Current Order', 'Текущий порядок')}
            >
              {activeZone === 'header' ? (
                <div className="flex flex-col gap-4">
                  {HEADER_SUBZONES.map((sz) => {
                    const list = semantic.header[sz.key];
                    return (
                      <div key={sz.key}>
                        <div className="builder-subzone-title">
                          <span>{sz[locale]}</span>
                          <Badge tone="neutral">{list.length}</Badge>
                        </div>
                        <DndContext
                          sensors={sensors}
                          collisionDetection={closestCenter}
                          onDragEnd={(event) => handleSortEnd('header', event, sz.key)}
                        >
                          <SortableContext
                            items={list.map((b) => b.id)}
                            strategy={verticalListSortingStrategy}
                          >
                            <div className="builder-layers">
                              {list.length === 0 ? (
                                <div className="builder-empty-zone">
                                  {tr(locale, 'Bu zonada blok yoxdur', 'No blocks in this slot', 'В этом слоте нет блоков')}
                                </div>
                              ) : (
                                list.map((block) => (
                                  <SortableLayerCard
                                    key={block.id}
                                    block={block}
                                    locale={locale}
                                    isSelected={selectedBlockId === block.id}
                                    headerSubZone={sz.key}
                                    onSelect={() => handleSelectLayer(block.id)}
                                    onToggleEnabled={() =>
                                      handleToggleBlock('header', block.id, sz.key)
                                    }
                                    onRemove={() => handleRemoveBlock('header', block, sz.key)}
                                    onMoveHeaderSubZone={(target) =>
                                      handleMoveHeaderBlock(block.id, sz.key, target)
                                    }
                                  />
                                ))
                              )}
                            </div>
                          </SortableContext>
                        </DndContext>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(event) => handleSortEnd(activeZone, event)}
                >
                  <SortableContext
                    items={activeZoneBlocks.map((b) => b.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="builder-layers">
                      {activeZoneBlocks.length === 0 ? (
                        <div className="builder-empty-zone">
                          {tr(locale, 'Hələ blok əlavə edilməyib', 'No blocks yet', 'Блоков пока нет')}
                        </div>
                      ) : (
                        activeZoneBlocks.map((block) => (
                          <SortableLayerCard
                            key={block.id}
                            block={block}
                            locale={locale}
                            isSelected={selectedBlockId === block.id}
                            onSelect={() => handleSelectLayer(block.id)}
                            onToggleEnabled={() => handleToggleBlock(activeZone, block.id)}
                            onRemove={() => handleRemoveBlock(activeZone, block)}
                          />
                        ))
                      )}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </PanelSection>
          </Panel>
        </div>

        <div className="builder-center">
          <div className="builder-canvas-panel">
            <div className="builder-canvas-head">
              <div className="builder-canvas-head__info">
                <span>
                  {tr(locale, 'Canlı Kanvas', 'Live Canvas', 'Холст')}
                </span>
                <Badge tone="info">
                  {ZONE_TABS.find((z) => z.key === activeZone)?.[locale] ?? activeZone}
                </Badge>
                <Badge tone="neutral">{storeSlug || doc.storeId}</Badge>
              </div>
              <div
                className="builder-mode-switch"
                role="group"
                aria-label={tr(locale, 'Görünüş rejimi', 'Canvas view mode', 'Режим отображения')}
              >
                <button
                  type="button"
                  className={cn('builder-mode-switch__btn', canvasMode === 'focus' && 'is-active')}
                  onClick={() => setCanvasMode('focus')}
                >
                  {tr(locale, 'Fokus Rejimi', 'Focus Zone', 'Фокус зоны')}
                </button>
                <button
                  type="button"
                  className={cn('builder-mode-switch__btn', canvasMode === 'full' && 'is-active')}
                  onClick={() => setCanvasMode('full')}
                >
                  {tr(locale, 'Tam Səhifə', 'Full Page', 'Вся страница')}
                </button>
              </div>
            </div>

            <div className="builder-canvas-stage" ref={canvasRef}>
              <div
                className={cn(
                  'builder-canvas-frame',
                  `builder-canvas-frame--${viewport}`,
                )}
              >
                <div
                  className="sf builder-canvas-root"
                  style={themeVars}
                  {...themeAttrs}
                >
                  {(canvasMode === 'full' || activeZone === 'header') && (
                    <>
                      {semantic.header.announcementEnabled ? (
                        <div className="builder-sf-announcement">
                          <span>
                            {semantic.header.announcementText ||
                              tr(locale, 'Mağaza Elanı', 'Store Announcement', 'Объявление магазина')}
                          </span>
                          {semantic.header.announcementCtaLabel ? (
                            <span className="underline">{semantic.header.announcementCtaLabel}</span>
                          ) : null}
                        </div>
                      ) : null}

                      <header
                        data-canvas-zone="header"
                        className={cn(
                          'builder-sf-header builder-zone-box',
                          semantic.header.glass && 'is-glass',
                          activeZone === 'header' && 'is-zone-active',
                          canvasMode === 'full' && activeZone !== 'header' && 'is-zone-dimmed',
                          pulsedKey === 'zone:header' && 'is-focus-pulsed',
                        )}
                        onClick={() => setActiveZone('header')}
                      >
                        <div
                          className={cn(
                            'builder-sf-header__bar',
                            semantic.header.height === 'compact' && 'builder-sf-header__bar--compact',
                            semantic.header.height === 'tall' && 'builder-sf-header__bar--tall',
                          )}
                          style={{
                            minHeight: semantic.header.heightPx
                              ? `${Math.max(40, Math.round(semantic.header.heightPx * 0.85))}px`
                              : undefined,
                            paddingLeft: semantic.header.paddingX
                              ? `${Math.max(8, Math.round(semantic.header.paddingX * 0.65))}px`
                              : undefined,
                            paddingRight: semantic.header.paddingX
                              ? `${Math.max(8, Math.round(semantic.header.paddingX * 0.65))}px`
                              : undefined,
                          }}
                        >
                          {HEADER_SUBZONES.map((sz) => {
                            const isTarget = activeZone === 'header' && targetHeaderSubZone === sz.key;
                            const slotBlocks = semantic.header[sz.key];
                            return (
                              <div
                                key={sz.key}
                                className={cn(
                                  'builder-sf-header__slot',
                                  sz.key === 'centerBlocks' && 'builder-sf-header__slot--center',
                                  activeZone === 'header' && 'builder-sf-header__slot--editable',
                                  isTarget && 'is-subzone-target',
                                )}
                                onClick={(e) => {
                                  if (activeZone !== 'header') return;
                                  e.stopPropagation();
                                  setActiveZone('header');
                                  setTargetHeaderSubZone(sz.key);
                                }}
                              >
                                {activeZone === 'header' ? (
                                  <span className="builder-sf-header__slot-label">
                                    {tr(locale, sz.shortAz, sz.shortEn, sz.shortRu)}
                                  </span>
                                ) : null}
                                {slotBlocks.map((b) =>
                                  renderCanvasBlock(b, 'header', renderHeaderPillContent(b), sz.key),
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {semantic.header.showCategoryRibbon ? (
                          <nav
                            className="builder-sf-ribbon"
                            aria-label={tr(locale, 'Kateqoriya Zolağı', 'Category Ribbon', 'Лента категорий')}
                          >
                            {realCategories.length > 0 ? (
                              realCategories.slice(0, 5).map((cat) => (
                                <span key={cat.id} className="builder-sf-pill">
                                  {cat.displayName}
                                </span>
                              ))
                            ) : (
                              <>
                                <span className="builder-sf-pill">
                                  {tr(locale, 'Bütün Kateqoriyalar', 'All Categories', 'Все категории')}
                                </span>
                                <span className="builder-sf-pill">
                                  {tr(locale, 'Seçilmişlər', 'Featured', 'Избранное')}
                                </span>
                                <span className="builder-sf-pill">
                                  {tr(locale, 'Yeni Gələnlər', 'New Arrivals', 'Новинки')}
                                </span>
                              </>
                            )}
                          </nav>
                        ) : null}

                        {activeZone === 'header' ? (
                          <div className="p-3">{renderCanvasQuickAdd('header')}</div>
                        ) : null}
                      </header>
                    </>
                  )}

                  {activeZone === 'pdp' ? (
                    <main
                      data-canvas-zone="pdp"
                      className={cn(
                        'builder-sf-pdp-grid builder-zone-box',
                        'is-zone-active',
                        pulsedKey === 'zone:pdp' && 'is-focus-pulsed',
                      )}
                      style={{
                        gridTemplateColumns:
                          viewport !== 'mobile' && semantic.pdp.galleryWidthPercent
                            ? `${semantic.pdp.galleryWidthPercent}% minmax(0, ${100 - semantic.pdp.galleryWidthPercent}%)`
                            : undefined,
                      }}
                    >
                      <div
                        className={cn(
                          'builder-sf-gallery-box',
                          semantic.pdp.galleryLayout === 'thumbnails_left' &&
                            'builder-sf-gallery-box--left',
                        )}
                      >
                        <div className="builder-sf-gallery-main">
                          {tr(locale, 'Məhsul Qalereyası', 'Product Gallery', 'Галерея товара')} (
                          {semantic.pdp.galleryLayout})
                        </div>
                        {semantic.pdp.galleryLayout !== 'stack' ? (
                          <div className="builder-sf-gallery-thumbs">
                            <div className="builder-sf-gallery-thumb" />
                            <div className="builder-sf-gallery-thumb" />
                            <div className="builder-sf-gallery-thumb" />
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-col gap-2">
                        {semantic.pdp.blocks.map((block) =>
                          renderCanvasBlock(
                            block,
                            'pdp',
                            <div className="builder-sf-section-card">
                              <strong className="text-[13px]">
                                {block.title?.trim() ||
                                  getCatalogMeta(block.type)?.[locale].title ||
                                  block.type}
                              </strong>
                              {block.subtitle || block.bodyText ? (
                                <p className="text-[11px] opacity-75">
                                  {block.subtitle || block.bodyText}
                                </p>
                              ) : null}
                            </div>,
                          ),
                        )}
                        {renderCanvasQuickAdd('pdp')}
                      </div>
                    </main>
                  ) : activeZone === 'cart_drawer' ? (
                    <main className="p-4">
                      <aside
                        data-canvas-zone="cart_drawer"
                        aria-label={tr(locale, 'Səbət Drawer', 'Cart Drawer', 'Выдвижная корзина')}
                        className={cn(
                          'builder-sf-drawer-shell builder-zone-box is-zone-active',
                          pulsedKey === 'zone:cart_drawer' && 'is-focus-pulsed',
                        )}
                        style={{
                          maxWidth: semantic.aside.cartDrawerWidthPx
                            ? `${semantic.aside.cartDrawerWidthPx}px`
                            : undefined,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-[14px]">
                            {tr(locale, 'Səbətiniz', 'Shopping Cart', 'Корзина')}
                          </strong>
                          <span className="builder-zone-badge">
                            {tr(locale, 'Drawer', 'Drawer', 'Панель')}
                          </span>
                        </div>
                        {semantic.aside.cartDrawerBlocks.map((block) =>
                          renderCanvasBlock(
                            block,
                            'cart_drawer',
                            <div className="builder-sf-mini-card">
                              <strong className="text-[12px]">
                                {block.title?.trim() ||
                                  getCatalogMeta(block.type)?.[locale].title ||
                                  block.type}
                              </strong>
                              {block.type === 'cart_free_shipping_bar' ? (
                                <>
                                  <span className="text-[11px] opacity-75">
                                    {tr(locale, 'Hədəf', 'Threshold', 'Порог')}:{' '}
                                    {block.thresholdAmount ?? 150} AZN
                                  </span>
                                  <div className="builder-sf-progress">
                                    <span />
                                  </div>
                                </>
                              ) : block.subtitle ? (
                                <span className="text-[11px] opacity-75">{block.subtitle}</span>
                              ) : null}
                            </div>,
                          ),
                        )}
                        {renderCanvasQuickAdd('cart_drawer')}
                      </aside>
                    </main>
                  ) : canvasMode === 'focus' && activeZone === 'sidebar' ? (
                    <div className="builder-canvas-focus-wrap builder-canvas-focus-wrap--narrow">
                      {renderSidebarBlocks()}
                    </div>
                  ) : canvasMode === 'focus' && activeZone === 'main' ? (
                    <div
                      className="builder-canvas-focus-wrap"
                      style={{
                        paddingTop: semantic.main.paddingY
                          ? `${Math.max(8, Math.round(semantic.main.paddingY * 0.6))}px`
                          : undefined,
                        paddingBottom: semantic.main.paddingY
                          ? `${Math.max(8, Math.round(semantic.main.paddingY * 0.6))}px`
                          : undefined,
                      }}
                    >
                      <main
                        data-canvas-zone="main"
                        className={cn(
                          'flex flex-col gap-3 min-w-0 builder-zone-box is-zone-active',
                          pulsedKey === 'zone:main' && 'is-focus-pulsed',
                        )}
                        style={{
                          gap: semantic.main.sectionGapPx
                            ? `${Math.max(8, Math.round(semantic.main.sectionGapPx * 0.45))}px`
                            : undefined,
                        }}
                      >
                        {semantic.main.sections.map((block) =>
                          renderCanvasBlock(block, 'main', renderMainBlockPreview(block)),
                        )}
                        {renderCanvasQuickAdd('main')}
                      </main>
                    </div>
                  ) : canvasMode === 'full' ? (
                    <div
                      className={cn(
                        'builder-sf-main-layout',
                        sidebarPos === 'left' && 'builder-sf-main-layout--left',
                        sidebarPos === 'right' && 'builder-sf-main-layout--right',
                        sidebarPos === 'both' && 'builder-sf-main-layout--both',
                      )}
                      style={(() => {
                        const scaledSidebar = semantic.aside.sidebarWidthPx
                          ? Math.max(130, Math.round(semantic.aside.sidebarWidthPx * 0.66))
                          : null;
                        const gridTemplateColumns =
                          viewport === 'mobile' || !scaledSidebar
                            ? undefined
                            : sidebarPos === 'left'
                              ? `${scaledSidebar}px minmax(0, 1fr)`
                              : sidebarPos === 'right'
                                ? `minmax(0, 1fr) ${scaledSidebar}px`
                                : sidebarPos === 'both'
                                  ? `${scaledSidebar}px minmax(0, 1fr) ${scaledSidebar}px`
                                  : undefined;
                        return {
                          gridTemplateColumns,
                          paddingTop: semantic.main.paddingY
                            ? `${Math.max(8, Math.round(semantic.main.paddingY * 0.6))}px`
                            : undefined,
                          paddingBottom: semantic.main.paddingY
                            ? `${Math.max(8, Math.round(semantic.main.paddingY * 0.6))}px`
                            : undefined,
                        };
                      })()}
                    >
                      {(sidebarPos === 'left' || sidebarPos === 'both') && renderSidebarBlocks()}

                      <main
                        data-canvas-zone="main"
                        className={cn(
                          'flex flex-col gap-3 min-w-0 builder-zone-box',
                          activeZone === 'main' && 'is-zone-active',
                          activeZone !== 'main' && 'is-zone-dimmed',
                          pulsedKey === 'zone:main' && 'is-focus-pulsed',
                        )}
                        style={{
                          gap: semantic.main.sectionGapPx
                            ? `${Math.max(8, Math.round(semantic.main.sectionGapPx * 0.45))}px`
                            : undefined,
                        }}
                        onClick={() => setActiveZone('main')}
                      >
                        {semantic.main.sections.map((block) =>
                          renderCanvasBlock(block, 'main', renderMainBlockPreview(block)),
                        )}
                        {activeZone === 'main' ? renderCanvasQuickAdd('main') : null}
                      </main>

                      {(sidebarPos === 'right' || sidebarPos === 'both') && renderSidebarBlocks()}
                    </div>
                  ) : null}

                  {(canvasMode === 'full' || activeZone === 'footer') && (
                    <footer
                      data-canvas-zone="footer"
                      className={cn(
                        'builder-sf-footer builder-zone-box',
                        semantic.footer.tone === 'dark' && 'builder-sf-footer--dark',
                        semantic.footer.tone === 'glass' && 'builder-sf-footer--glass',
                        activeZone === 'footer' && 'is-zone-active',
                        canvasMode === 'full' && activeZone !== 'footer' && 'is-zone-dimmed',
                        pulsedKey === 'zone:footer' && 'is-focus-pulsed',
                      )}
                      style={{
                        paddingTop: semantic.footer.paddingY
                          ? `${Math.max(10, Math.round(semantic.footer.paddingY * 0.6))}px`
                          : undefined,
                        paddingBottom: semantic.footer.paddingY
                          ? `${Math.max(10, Math.round(semantic.footer.paddingY * 0.6))}px`
                          : undefined,
                      }}
                      onClick={() => setActiveZone('footer')}
                    >
                      <div
                        className="builder-sf-footer__cols"
                        style={{
                          gridTemplateColumns:
                            viewport === 'mobile'
                              ? 'minmax(0, 1fr)'
                              : `repeat(${Math.max(1, Math.min(4, semantic.footer.columnsDesktop))}, minmax(0, 1fr))`,
                        }}
                      >
                        {semantic.footer.blocks.map((block) =>
                          renderCanvasBlock(
                            block,
                            'footer',
                            <div className="p-2 flex flex-col gap-1">
                              <strong className="text-[12px]">
                                {block.title?.trim() ||
                                  getCatalogMeta(block.type)?.[locale].title ||
                                  block.type}
                              </strong>
                              {block.bodyText ? (
                                <span className="text-[11px] opacity-80">{block.bodyText}</span>
                              ) : null}
                            </div>,
                          ),
                        )}
                      </div>
                      <div className="builder-sf-footer__bottom">
                        <span>
                          {semantic.footer.copyrightText?.trim() ||
                            `© ${new Date().getFullYear()} ${storeName}`}
                        </span>
                        {semantic.footer.showPoweredBy ? <span>Powered by HPS</span> : null}
                      </div>
                      {activeZone === 'footer' ? (
                        <div className="pt-3">{renderCanvasQuickAdd('footer')}</div>
                      ) : null}
                    </footer>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="builder-inspector">
          <Panel
            title={tr(locale, 'Blok Xüsusiyyətləri', 'Block Inspector', 'Свойства блока')}
            actions={
              selectedEntry ? (
                <Badge tone="info">
                  {selectedCatalog?.[locale].title ?? selectedEntry.block.type}
                </Badge>
              ) : null
            }
          >
            {selectedEntry ? (
              <PanelSection>
                <div className="builder-options-stack">
                  <div className="builder-inspector__location">
                    <strong>{getBlockHumanTitle(selectedEntry.block)}</strong>
                    <span>
                      {selectedEntry.zone === 'header' && selectedEntry.subZone
                        ? `${getZoneLabel('header')} · ${getHeaderSubZoneLabel(selectedEntry.subZone)}`
                        : getZoneLabel(selectedEntry.zone)}
                    </span>
                  </div>

                  {selectedEntry.zone === 'header' && selectedEntry.subZone ? (
                    <Field label={tr(locale, 'Header Zolağı', 'Header Position', 'Позиция в шапке')}>
                      {(id) => (
                        <Select
                          id={id}
                          value={selectedEntry.subZone}
                          options={HEADER_SUBZONES.map((sz) => ({
                            value: sz.key,
                            label: sz[locale],
                          }))}
                          onChange={(e) => {
                            if (!selectedEntry.subZone) return;
                            handleMoveHeaderBlock(
                              selectedEntry.block.id,
                              selectedEntry.subZone,
                              e.target.value as HeaderSubZone,
                            );
                          }}
                        />
                      )}
                    </Field>
                  ) : null}

                  {selectedCatalog?.required ? (
                    <div className="builder-required-note">
                      <Lock size={14} aria-hidden />
                      <span>
                        {tr(
                          locale,
                          'Əsas məcburi blok (silinə bilməz)',
                          'Core required block (cannot be deleted)',
                          'Обязательный базовый блок (нельзя удалить)',
                        )}
                      </span>
                    </div>
                  ) : null}

                  <Switch
                    checked={selectedEntry.block.enabled}
                    onChange={(checked) => handleUpdateSelectedBlock({ enabled: checked })}
                    label={tr(locale, 'Blok Aktivdir', 'Block Enabled', 'Блок включен')}
                  />

                  {(() => {
                    const fieldVis = getBlockFieldVisibility(selectedEntry.block.type);
                    const slidesArr = selectedEntry.block.slides ?? [];
                    const clampedSlideIdx =
                      slidesArr.length > 0
                        ? Math.min(Math.max(0, activeSlideIndex), slidesArr.length - 1)
                        : 0;
                    const activeSlide = slidesArr[clampedSlideIdx];

                    const updateSlide = (slideId: string, patch: Partial<SemanticSlideConfig>) => {
                      handleUpdateSelectedBlock({
                        slides: slidesArr.map((s) =>
                          s.id === slideId ? { ...s, ...patch } : s,
                        ),
                      });
                    };

                    const moveSlide = (sIdx: number, delta: number) => {
                      const targetIdx = sIdx + delta;
                      if (targetIdx < 0 || targetIdx >= slidesArr.length) return;
                      const copy = [...slidesArr];
                      const [moved] = copy.splice(sIdx, 1);
                      copy.splice(targetIdx, 0, moved);
                      handleUpdateSelectedBlock({ slides: copy });
                      setActiveSlideIndex(targetIdx);
                    };

                    const removeSlide = (sIdx: number, slideId: string) => {
                      handleUpdateSelectedBlock({
                        slides: slidesArr.filter((s) => s.id !== slideId),
                      });
                      setActiveSlideIndex(Math.max(0, Math.min(sIdx, slidesArr.length - 2)));
                    };

                    return (
                      <>
                        {fieldVis.slides ? (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                              padding: 10,
                              borderRadius: 'var(--r-control)',
                              border: '1px solid var(--border)',
                              background: 'var(--surface-2)',
                            }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <strong style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
                                {tr(locale, 'Slaydlar', 'Slides', 'Слайды')} ({slidesArr.length}/10)
                              </strong>
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                disabled={slidesArr.length >= 10}
                                leadingIcon={<Plus size={14} />}
                                onClick={() => {
                                  const nextIdx = slidesArr.length + 1;
                                  const newSlide: SemanticSlideConfig = {
                                    id: `${selectedEntry.block.id}-slide-${Date.now().toString(36)}`,
                                    badgeText: tr(locale, 'YENİ', 'NEW', 'НОВОЕ'),
                                    title: tr(
                                      locale,
                                      `Slayd ${nextIdx}`,
                                      `Slide ${nextIdx}`,
                                      `Слайд ${nextIdx}`,
                                    ),
                                    subtitle: tr(
                                      locale,
                                      'Qısa kampaniya təsviri əlavə edin.',
                                      'Add a short campaign description.',
                                      'Добавьте краткое описание акции.',
                                    ),
                                    ctaLabel: tr(locale, 'Kataloqa Bax', 'Browse', 'В каталог'),
                                    ctaUrl: '#catalog',
                                    imageUrl: null,
                                  };
                                  handleUpdateSelectedBlock({
                                    slides: [...slidesArr, newSlide],
                                  });
                                  setActiveSlideIndex(slidesArr.length);
                                }}
                              >
                                {tr(locale, 'Slayd əlavə et', 'Add slide', 'Добавить слайд')}
                              </Button>
                            </div>

                            <Field label={tr(locale, 'Avto-keçid sürəti', 'Autoplay interval', 'Автопрокрутка')}>
                              {(id) => (
                                <Select
                                  id={id}
                                  value={String(selectedEntry.block.autoplayIntervalMs ?? 5000)}
                                  options={[
                                    { value: '0', label: tr(locale, 'Söndürülüb', 'Off', 'Выкл.') },
                                    { value: '3000', label: tr(locale, '3 saniyə', '3 seconds', '3 секунды') },
                                    { value: '5000', label: tr(locale, '5 saniyə', '5 seconds', '5 секунд') },
                                    { value: '8000', label: tr(locale, '8 saniyə', '8 seconds', '8 секунд') },
                                    { value: '12000', label: tr(locale, '12 saniyə', '12 seconds', '12 секунд') },
                                  ]}
                                  onChange={(e) =>
                                    handleUpdateSelectedBlock({
                                      autoplayIntervalMs: Number(e.target.value),
                                    })
                                  }
                                />
                              )}
                            </Field>

                            {slidesArr.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5" role="tablist">
                                {slidesArr.map((s, sIdx) => {
                                  const isSelectedTab = sIdx === clampedSlideIdx;
                                  return (
                                    <Button
                                      key={s.id}
                                      type="button"
                                      size="sm"
                                      role="tab"
                                      aria-selected={isSelectedTab}
                                      variant={isSelectedTab ? 'primary' : 'secondary'}
                                      onClick={() => setActiveSlideIndex(sIdx)}
                                    >
                                      #{sIdx + 1}
                                    </Button>
                                  );
                                })}
                              </div>
                            ) : null}

                            {activeSlide ? (
                              <div
                                key={activeSlide.id}
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 8,
                                  padding: 10,
                                  borderRadius: 'var(--r-small)',
                                  border: '1px solid var(--border)',
                                  background: 'var(--surface)',
                                }}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span style={{ fontSize: 'var(--fs-12)', fontWeight: 700, color: 'var(--text)' }}>
                                    #{clampedSlideIdx + 1}{' '}
                                    {activeSlide.title?.trim() || tr(locale, 'Slayd', 'Slide', 'Слайд')}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      disabled={clampedSlideIdx === 0}
                                      onClick={() => moveSlide(clampedSlideIdx, -1)}
                                      aria-label={tr(locale, 'Yuxarı', 'Move up', 'Вверх')}
                                      leadingIcon={<ArrowUp size={13} />}
                                    />
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      disabled={clampedSlideIdx === slidesArr.length - 1}
                                      onClick={() => moveSlide(clampedSlideIdx, 1)}
                                      aria-label={tr(locale, 'Aşağı', 'Move down', 'Вниз')}
                                      leadingIcon={<ArrowDown size={13} />}
                                    />
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      disabled={slidesArr.length <= 1}
                                      onClick={() => removeSlide(clampedSlideIdx, activeSlide.id)}
                                      aria-label={tr(locale, 'Slaydı sil', 'Remove slide', 'Удалить слайд')}
                                      leadingIcon={<Trash2 size={13} />}
                                    />
                                  </div>
                                </div>
                                <Field label={tr(locale, 'Nişan (Badge)', 'Badge', 'Бейдж')}>
                                  {(id) => (
                                    <TextInput
                                      id={id}
                                      value={activeSlide.badgeText ?? ''}
                                      onChange={(e) =>
                                        updateSlide(activeSlide.id, { badgeText: e.target.value || null })
                                      }
                                    />
                                  )}
                                </Field>
                                <Field label={tr(locale, 'Slayd Başlığı', 'Slide Title', 'Заголовок слайда')}>
                                  {(id) => (
                                    <TextInput
                                      id={id}
                                      value={activeSlide.title ?? ''}
                                      onChange={(e) =>
                                        updateSlide(activeSlide.id, { title: e.target.value || null })
                                      }
                                    />
                                  )}
                                </Field>
                                <Field label={tr(locale, 'Alt Başlıq', 'Subtitle', 'Подзаголовок')}>
                                  {(id) => (
                                    <TextInput
                                      id={id}
                                      value={activeSlide.subtitle ?? ''}
                                      onChange={(e) =>
                                        updateSlide(activeSlide.id, { subtitle: e.target.value || null })
                                      }
                                    />
                                  )}
                                </Field>
                                <BuilderImageUploadField
                                  tenantId={effectiveTenantId}
                                  label={tr(locale, 'Slayd Şəkli', 'Slide Image', 'Изображение слайда')}
                                  value={activeSlide.imageUrl}
                                  locale={locale}
                                  onChange={(url) => updateSlide(activeSlide.id, { imageUrl: url })}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <Field label={tr(locale, 'CTA Mətn', 'CTA Label', 'Текст CTA')}>
                                    {(id) => (
                                      <TextInput
                                        id={id}
                                        value={activeSlide.ctaLabel ?? ''}
                                        onChange={(e) =>
                                          updateSlide(activeSlide.id, { ctaLabel: e.target.value || null })
                                        }
                                      />
                                    )}
                                  </Field>
                                  <Field label={tr(locale, 'CTA Link', 'CTA URL', 'Ссылка CTA')}>
                                    {(id) => (
                                      <TextInput
                                        id={id}
                                        value={activeSlide.ctaUrl ?? ''}
                                        onChange={(e) =>
                                          updateSlide(activeSlide.id, { ctaUrl: e.target.value || null })
                                        }
                                      />
                                    )}
                                  </Field>
                                </div>
                              </div>
                            ) : null}
                          </div>
                        ) : null}

                        {fieldVis.title ? (
                          <Field label={tr(locale, 'Başlıq', 'Title', 'Заголовок')}>
                            {(id) => (
                              <TextInput
                                id={id}
                                value={selectedEntry.block.title ?? ''}
                                onChange={(e) =>
                                  handleUpdateSelectedBlock({ title: e.target.value || null })
                                }
                              />
                            )}
                          </Field>
                        ) : null}

                        {fieldVis.subtitle ? (
                          <Field label={tr(locale, 'Alt Başlıq', 'Subtitle', 'Подзаголовок')}>
                            {(id) => (
                              <TextInput
                                id={id}
                                value={selectedEntry.block.subtitle ?? ''}
                                onChange={(e) =>
                                  handleUpdateSelectedBlock({ subtitle: e.target.value || null })
                                }
                              />
                            )}
                          </Field>
                        ) : null}

                        {fieldVis.badgeText ? (
                          <Field label={tr(locale, 'Nişan (Badge)', 'Badge Text', 'Текст бейджа')}>
                            {(id) => (
                              <TextInput
                                id={id}
                                value={selectedEntry.block.badgeText ?? ''}
                                onChange={(e) =>
                                  handleUpdateSelectedBlock({ badgeText: e.target.value || null })
                                }
                              />
                            )}
                          </Field>
                        ) : null}

                        {fieldVis.bodyText ? (
                          <Field label={tr(locale, 'Mətn', 'Body Text', 'Текст')}>
                            {(id) => (
                              <textarea
                                id={id}
                                className="builder-textarea"
                                value={selectedEntry.block.bodyText ?? ''}
                                onChange={(e) =>
                                  handleUpdateSelectedBlock({ bodyText: e.target.value || null })
                                }
                              />
                            )}
                          </Field>
                        ) : null}

                        {fieldVis.ctaLabel || fieldVis.ctaUrl ? (
                          <div className={fieldVis.ctaLabel && fieldVis.ctaUrl ? 'grid grid-cols-2 gap-2' : undefined}>
                            {fieldVis.ctaLabel ? (
                              <Field label={tr(locale, 'CTA Düymə', 'CTA Label', 'Кнопка CTA')}>
                                {(id) => (
                                  <TextInput
                                    id={id}
                                    value={selectedEntry.block.ctaLabel ?? ''}
                                    onChange={(e) =>
                                      handleUpdateSelectedBlock({ ctaLabel: e.target.value || null })
                                    }
                                  />
                                )}
                              </Field>
                            ) : null}
                            {fieldVis.ctaUrl ? (
                              <Field label={tr(locale, 'CTA Link', 'CTA URL', 'Ссылка CTA')}>
                                {(id) => (
                                  <TextInput
                                    id={id}
                                    value={selectedEntry.block.ctaUrl ?? ''}
                                    onChange={(e) =>
                                      handleUpdateSelectedBlock({ ctaUrl: e.target.value || null })
                                    }
                                  />
                                )}
                              </Field>
                            ) : null}
                          </div>
                        ) : null}

                        {fieldVis.imageUrl ? (
                          <BuilderImageUploadField
                            tenantId={effectiveTenantId}
                            label={tr(locale, 'Şəkil', 'Image', 'Изображение')}
                            value={selectedEntry.block.imageUrl}
                            locale={locale}
                            onChange={(url) => handleUpdateSelectedBlock({ imageUrl: url })}
                          />
                        ) : null}

                        {fieldVis.variantStyle ? (
                          <Field label={tr(locale, 'Düymə Stili', 'Button Style', 'Стиль кнопки')}>
                            {(id) => (
                              <Select
                                id={id}
                                value={selectedEntry.block.variantStyle === 'primary' ? 'primary' : ''}
                                options={[
                                  {
                                    value: '',
                                    label: tr(locale, 'Kontur (Standart)', 'Outline (Default)', 'Контур (по умолч.)'),
                                  },
                                  {
                                    value: 'primary',
                                    label: tr(locale, 'Əsas (Dolğu)', 'Primary (Filled)', 'Основная (заливка)'),
                                  },
                                ]}
                                onChange={(e) =>
                                  handleUpdateSelectedBlock({
                                    variantStyle: e.target.value || null,
                                  })
                                }
                              />
                            )}
                          </Field>
                        ) : null}

                        {fieldVis.thresholdAmount ? (
                          <Field
                            label={tr(
                              locale,
                              'Pulsuz Çatdırılma Hədəfi (AZN)',
                              'Free Shipping Threshold (AZN)',
                              'Порог бесплатной доставки (AZN)',
                            )}
                          >
                            {(id) => (
                              <TextInput
                                id={id}
                                type="number"
                                min={0}
                                step={1}
                                value={
                                  selectedEntry.block.thresholdAmount !== null &&
                                  selectedEntry.block.thresholdAmount !== undefined
                                    ? String(selectedEntry.block.thresholdAmount)
                                    : ''
                                }
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  handleUpdateSelectedBlock({
                                    thresholdAmount: raw === '' ? null : Math.max(0, Number(raw) || 0),
                                  });
                                }}
                              />
                            )}
                          </Field>
                        ) : null}

                        {fieldVis.columns ? (
                          <div className="builder-inspector__grid">
                            <Field label={tr(locale, 'Masaüstü', 'Desktop', 'Десктоп')}>
                              {(id) => (
                                <Select
                                  id={id}
                                  value={String(selectedEntry.block.columnsDesktop)}
                                  options={[1, 2, 3, 4].map((n) => ({
                                    value: String(n),
                                    label: `${n} ${tr(locale, 'sütun', 'col', 'кол.')}`,
                                  }))}
                                  onChange={(e) =>
                                    handleUpdateSelectedBlock({
                                      columnsDesktop: Number(e.target.value),
                                    })
                                  }
                                />
                              )}
                            </Field>
                            <Field label={tr(locale, 'Planşet', 'Tablet', 'Планшет')}>
                              {(id) => (
                                <Select
                                  id={id}
                                  value={String(selectedEntry.block.columnsTablet)}
                                  options={[1, 2].map((n) => ({
                                    value: String(n),
                                    label: `${n} ${tr(locale, 'sütun', 'col', 'кол.')}`,
                                  }))}
                                  onChange={(e) =>
                                    handleUpdateSelectedBlock({
                                      columnsTablet: Number(e.target.value),
                                    })
                                  }
                                />
                              )}
                            </Field>
                            <Field label={tr(locale, 'Mobil', 'Mobile', 'Моб.')}>
                              {(id) => (
                                <Select
                                  id={id}
                                  value={String(selectedEntry.block.columnsMobile)}
                                  options={[1, 2].map((n) => ({
                                    value: String(n),
                                    label: `${n} ${tr(locale, 'sütun', 'col', 'кол.')}`,
                                  }))}
                                  onChange={(e) =>
                                    handleUpdateSelectedBlock({
                                      columnsMobile: Number(e.target.value),
                                    })
                                  }
                                />
                              )}
                            </Field>
                          </div>
                        ) : null}
                      </>
                    );
                  })()}

                  <BuilderInlineWidgets
                    doc={doc}
                    blockType={selectedEntry.block.type}
                    locale={locale}
                    onChangeDoc={(next) => {
                      history.pushSnapshot(doc, next);
                      onChangeDoc(next);
                    }}
                  />

                  <Switch
                    checked={selectedEntry.block.visibleDesktop}
                    onChange={(checked) =>
                      handleUpdateSelectedBlock({ visibleDesktop: checked })
                    }
                    label={tr(locale, 'Desktop-da Göstər', 'Visible on Desktop', 'Показывать на Desktop')}
                  />
                  <Switch
                    checked={selectedEntry.block.visibleMobile}
                    onChange={(checked) =>
                      handleUpdateSelectedBlock({ visibleMobile: checked })
                    }
                    label={tr(locale, 'Mobildə Göstər', 'Visible on Mobile', 'Показывать на мобильных')}
                  />

                  <Button
                    variant="danger"
                    size="sm"
                    block
                    leadingIcon={selectedCatalog?.required ? <Lock size={14} /> : <Trash2 size={14} />}
                    disabled={Boolean(selectedCatalog?.required)}
                    onClick={() =>
                      handleRemoveBlock(
                        selectedEntry.zone,
                        selectedEntry.block,
                        selectedEntry.subZone,
                      )
                    }
                  >
                    {selectedCatalog?.required
                      ? tr(locale, 'Əsas Blok Kilidlidir', 'Required Block Locked', 'Обязательный блок')
                      : tr(locale, 'Bloku Sil', 'Remove Block', 'Удалить блок')}
                  </Button>
                </div>
              </PanelSection>
            ) : (
              <PanelSection>
                <p className="text-[13px]" style={{ color: 'var(--text-2)' }}>
                  {tr(
                    locale,
                    'Sol qat ağacından və ya kanvasdan bir blok seçin.',
                    'Select a block from the left layer tree or click a block on the canvas.',
                    'Выберите блок в дереве слоев слева или нажмите на блок на холсте.',
                  )}
                </p>
              </PanelSection>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
