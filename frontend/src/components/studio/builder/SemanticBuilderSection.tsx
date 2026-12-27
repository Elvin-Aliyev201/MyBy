import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { catalogApi } from '@/api/catalogApi';
import { brandsApi } from '@/api/brandsApi';
import { BuilderImageUploadField } from '@/components/studio/builder/BuilderImageUploadField';
import { BuilderInlineWidgets } from '@/components/studio/builder/BuilderInlineWidgets';
import { DividerPickerField, IconPickerField, LottiePickerField, StockVideoPickerField } from '@/components/studio/builder/StudioAssetPickers';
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
  Award,
  BookOpen,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Filter,
  Focus,
  GalleryHorizontalEnd,
  Globe,
  GripVertical,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Lock,
  Mail,
  Maximize2,
  Menu,
  MessageSquare,
  Monitor,
  MousePointerClick,
  Play,
  Plus,
  Quote,
  Redo2,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Store,
  Table2,
  Tablet,
  Tag,
  Trash2,
  Truck,
  Undo2,
  User,
  Columns2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ColorField, Switch } from '@/components/ui/Controls';
import { ExternalIcon } from '@/components/ui/ExternalIcon';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { LottiePlayer } from '@/components/ui/LottiePlayer';
import { Modal } from '@/components/ui/Modal';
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
import {
  resolveSectionStyleVars,
  themeConfigToTokens,
  themeDataAttributes,
  themeToCssVars,
} from '@/lib/themeVars';
import { loadThemeFonts } from '@/lib/googleFontLoader';
import { ALLOWED_THEME_FONTS } from '@/lib/themeTokens';
import { resolveThemeColorSchemes } from '@/lib/colorSchemes';
import { tr } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';
import type {
  FilterLayoutArchetype,
  FooterLayoutArchetype,
  FooterToneOption,
  HeaderHeightOption,
  HeaderLayoutVariant,
  PdpGalleryLayout,
  PdpLayoutArchetype,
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
type InspectorTab = 'content' | 'design' | 'visibility';

interface ZoneMeta {
  key: SemanticZoneKey;
  az: string;
  en: string;
  ru: string;
}

const ZONE_TABS: readonly ZoneMeta[] = [
  { key: 'header', az: 'Başlıq', en: 'Header', ru: 'Шапка' },
  { key: 'main', az: 'Ana səhifə', en: 'Home page', ru: 'Главная' },
  { key: 'pdp', az: 'Məhsul səhifəsi', en: 'Product page', ru: 'Страница товара' },
  { key: 'sidebar', az: 'Yan panel', en: 'Sidebar', ru: 'Боковая панель' },
  { key: 'cart_drawer', az: 'Səbət', en: 'Cart', ru: 'Корзина' },
  { key: 'footer', az: 'Alt hissə', en: 'Footer', ru: 'Подвал' },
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
  { key: 'leftBlocks', az: 'Sol', en: 'Left', ru: 'Слева', shortAz: 'Sol', shortEn: 'Left', shortRu: 'Лев.' },
  { key: 'centerBlocks', az: 'Mərkəz', en: 'Center', ru: 'Центр', shortAz: 'Mərkəz', shortEn: 'Center', shortRu: 'Центр' },
  { key: 'rightBlocks', az: 'Sağ', en: 'Right', ru: 'Справа', shortAz: 'Sağ', shortEn: 'Right', shortRu: 'Прав.' },
];

const MAX_WIDTH_PRESETS = [1200, 1280, 1440, 1920] as const;

function getBlockIcon(type: string, size = 14): ReactNode {
  switch (type) {
    case 'logo':
      return <Store size={size} aria-hidden />;
    case 'catalog_button':
      return <LayoutGrid size={size} aria-hidden />;
    case 'search_bar':
    case 'sidebar_search':
      return <Search size={size} aria-hidden />;
    case 'cta_button':
      return <MousePointerClick size={size} aria-hidden />;
    case 'nav_links':
    case 'footer_nav_column':
      return <Menu size={size} aria-hidden />;
    case 'header_filters':
    case 'filter_group':
      return <Filter size={size} aria-hidden />;
    case 'help_trigger':
    case 'faq_accordion':
      return <HelpCircle size={size} aria-hidden />;
    case 'language_switcher':
      return <Globe size={size} aria-hidden />;
    case 'account_trigger':
      return <User size={size} aria-hidden />;
    case 'wishlist_trigger':
      return <Heart size={size} aria-hidden />;
    case 'cart_trigger':
    case 'cart_items_list':
      return <ShoppingCart size={size} aria-hidden />;
    case 'hero_slider':
      return <GalleryHorizontalEnd size={size} aria-hidden />;
    case 'video_hero':
      return <Play size={size} aria-hidden />;
    case 'split_editorial':
      return <Columns2 size={size} aria-hidden />;
    case 'tabbed_products':
      return <Layers size={size} aria-hidden />;
    case 'testimonials_strip':
      return <Quote size={size} aria-hidden />;
    case 'hero_banner':
    case 'promo_split':
    case 'sidebar_promo_card':
      return <ImageIcon size={size} aria-hidden />;
    case 'category_bento':
      return <LayoutGrid size={size} aria-hidden />;
    case 'brand_marquee':
      return <Award size={size} aria-hidden />;
    case 'trust_badges':
    case 'trust_strip':
      return <ShieldCheck size={size} aria-hidden />;
    case 'featured_products':
    case 'related_products':
    case 'cart_upsell_strip':
      return <Sparkles size={size} aria-hidden />;
    case 'catalog_explorer':
      return <SlidersHorizontal size={size} aria-hidden />;
    case 'newsletter_cta':
      return <Mail size={size} aria-hidden />;
    case 'breadcrumb_trail':
      return <List size={size} aria-hidden />;
    case 'product_summary':
      return <FileText size={size} aria-hidden />;
    case 'variant_selector':
      return <Layers size={size} aria-hidden />;
    case 'buy_actions':
    case 'cart_summary_footer':
      return <ShoppingBag size={size} aria-hidden />;
    case 'spec_table':
      return <Table2 size={size} aria-hidden />;
    case 'usage_guide':
      return <BookOpen size={size} aria-hidden />;
    case 'reviews_section':
      return <MessageSquare size={size} aria-hidden />;
    case 'cart_free_shipping_bar':
      return <Truck size={size} aria-hidden />;
    case 'cart_coupon_hint':
      return <Tag size={size} aria-hidden />;
    case 'brand_about_column':
      return <Store size={size} aria-hidden />;
    case 'contact_hours_column':
      return <Clock size={size} aria-hidden />;
    case 'payment_badges_column':
      return <CreditCard size={size} aria-hidden />;
    default:
      return <Layers size={size} aria-hidden />;
  }
}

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
  videoUrl: boolean;
  lottieUrl: boolean;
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
  videoUrl: false,
  lottieUrl: false,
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

  hero_slider: fields({ slides: true, lottieUrl: true }),
  video_hero: fields({
    title: true,
    subtitle: true,
    badgeText: true,
    ctaLabel: true,
    ctaUrl: true,
    imageUrl: true,
    videoUrl: true,
    lottieUrl: true,
  }),
  split_editorial: fields({
    title: true,
    subtitle: true,
    badgeText: true,
    bodyText: true,
    ctaLabel: true,
    ctaUrl: true,
    imageUrl: true,
    lottieUrl: true,
  }),
  tabbed_products: fields({
    title: true,
    subtitle: true,
    columns: true,
  }),
  story_strip: fields({ title: true, lottieUrl: true }),
  flash_deal_carousel: fields({ title: true, lottieUrl: true }),
  horizontal_product_rail: fields({ title: true, lottieUrl: true }),
  promo_bento_grid: fields({ title: true, subtitle: true, slides: true, lottieUrl: true }),
  recently_viewed: fields({ title: true }),
  testimonials_strip: fields({
    title: true,
    subtitle: true,
    columns: true,
    lottieUrl: true,
  }),
  hero_banner: fields({
    title: true,
    subtitle: true,
    badgeText: true,
    bodyText: true,
    ctaLabel: true,
    ctaUrl: true,
    imageUrl: true,
    lottieUrl: true,
  }),
  promo_split: fields({
    title: true,
    subtitle: true,
    badgeText: true,
    bodyText: true,
    ctaLabel: true,
    ctaUrl: true,
    imageUrl: true,
    lottieUrl: true,
  }),
  category_bento: fields({ title: true, subtitle: true, columns: true, lottieUrl: true }),
  brand_marquee: fields({ title: true, lottieUrl: true }),
  trust_badges: fields({ title: true, subtitle: true, columns: true, lottieUrl: true }),
  featured_products: fields({ title: true, subtitle: true, columns: true }),
  catalog_explorer: fields({ columns: true }),
  faq_accordion: fields({ title: true, subtitle: true, lottieUrl: true }),
  newsletter_cta: fields({
    title: true,
    subtitle: true,
    badgeText: true,
    ctaLabel: true,
    lottieUrl: true,
  }),

  breadcrumb_trail: NO_EXTRA_FIELDS,
  product_summary: NO_EXTRA_FIELDS,
  variant_selector: fields({ title: true }),
  buy_actions: fields({ ctaLabel: true }),
  trust_strip: fields({ title: true, subtitle: true, lottieUrl: true }),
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
    lottieUrl: true,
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

interface AutoGrowTextareaProps {
  id?: string;
  value: string;
  placeholder?: string;
  minRows?: number;
  maxLength?: number;
  onChange: (next: string) => void;
}

function AutoGrowTextarea({
  id,
  value,
  placeholder,
  minRows = 1,
  maxLength,
  onChange,
}: AutoGrowTextareaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(36, el.scrollHeight)}px`;
  }, [value]);

  return (
    <div>
      <textarea
        ref={ref}
        id={id}
        rows={minRows}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        className="builder-textarea"
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="builder-field-counter">
        {value.length}
        {maxLength ? `/${maxLength}` : ''}
      </div>
    </div>
  );
}

interface InlineEditableTextProps {
  value: string;
  placeholder?: string;
  multiline?: boolean;
  className?: string;
  onCommit: (next: string) => void;
}

function InlineEditableText({
  value,
  placeholder,
  multiline = false,
  className,
  onCommit,
}: InlineEditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!editing) {
      setDraft(value);
    }
  }, [value, editing]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    setEditing(false);
    if (draft !== value) {
      onCommit(draft);
    }
  };

  const cancel = () => {
    setEditing(false);
    setDraft(value);
  };

  if (editing) {
    if (multiline) {
      return (
        <textarea
          ref={(el) => {
            inputRef.current = el;
          }}
          rows={2}
          value={draft}
          className={cn('builder-inline-edit-input', className)}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              cancel();
            } else if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.stopPropagation();
              commit();
            }
          }}
        />
      );
    }

    return (
      <input
        ref={(el) => {
          inputRef.current = el;
        }}
        type="text"
        value={draft}
        className={cn('builder-inline-edit-input', className)}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            cancel();
          } else if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            commit();
          }
        }}
      />
    );
  }

  return (
    <span
      className={cn('builder-inline-editable', className)}
      title={placeholder}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setDraft(value);
        setEditing(true);
      }}
    >
      {value || placeholder}
    </span>
  );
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
  presets?: readonly number[];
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
  presets,
  onChange,
}: ZoneDimensionSliderProps) {
  const isCustom = typeof value === 'number' && Number.isFinite(value);
  const effectiveValue = isCustom ? value : defaultValue;

  const snapAndClamp = (raw: number) => {
    const snapped = Math.round(raw / step) * step;
    return Math.min(max, Math.max(min, snapped));
  };

  return (
    <div className="builder-dim-control">
      <div className="builder-dim-control__head">
        <span className="builder-dim-control__label-row">
          <span className="builder-dim-control__label">{label}</span>
          {isCustom ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              title={tr(locale, 'Varsayılana qaytar', 'Reset to default', 'Сбросить')}
              aria-label={tr(locale, 'Varsayılana qaytar', 'Reset to default', 'Сбросить')}
              className="p-0.5 rounded hover:bg-[var(--surface-2)] transition-colors"
              style={{ color: 'var(--text-2)', border: 0, background: 'transparent', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
            >
              <RotateCcw size={11} aria-hidden />
            </button>
          ) : null}
        </span>
        <div className="builder-dim-control__inputs">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={effectiveValue}
            aria-label={label}
            className="builder-dim-num"
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (Number.isFinite(parsed)) {
                onChange(snapAndClamp(parsed));
              }
            }}
          />
          <span className="builder-dim-unit">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={effectiveValue}
        onChange={(e) => onChange(snapAndClamp(Number(e.target.value)))}
        className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)]"
        aria-label={label}
      />
      {presets && presets.length > 0 ? (
        <div className="builder-dim-presets">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              className={cn('builder-dim-preset', effectiveValue === preset && 'is-active')}
              onClick={() => onChange(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
      ) : null}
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
  onMoveHeaderSubZone?: (target: HeaderSubZone) => void;
}

function SortableLayerCard({
  block,
  locale,
  isSelected,
  headerSubZone,
  onSelect,
  onToggleEnabled,
  onMoveHeaderSubZone,
}: SortableLayerCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
  });

  const catalogItem = getCatalogMeta(block.type);
  const typeTitle = catalogItem ? catalogItem[locale].title : block.type;
  const label = block.title?.trim() || typeTitle;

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
          <GripVertical size={14} aria-hidden />
        </button>

        <span className="builder-layer__icon">{getBlockIcon(block.type, 13)}</span>

        <button
          type="button"
          className="builder-layer__select"
          onClick={onSelect}
        >
          <span className="builder-layer__title">{label}</span>
        </button>

        <div className="builder-layer__actions">
          <button
            type="button"
            className={cn('builder-layer__icon-btn', !block.enabled && 'is-hidden')}
            aria-label={
              block.enabled
                ? tr(locale, 'Görünür', 'Visible', 'Видим')
                : tr(locale, 'Gizli', 'Hidden', 'Скрыт')
            }
            title={
              block.enabled
                ? tr(locale, 'Görünür — gizlətmək üçün kliklə', 'Visible — click to hide', 'Видим — нажмите, чтобы скрыть')
                : tr(locale, 'Gizli — göstərmək üçün kliklə', 'Hidden — click to show', 'Скрыт — нажмите, чтобы показать')
            }
            onClick={onToggleEnabled}
          >
            {block.enabled ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
          </button>
        </div>
      </div>

      {headerSubZone && onMoveHeaderSubZone ? (
        <div
          className="builder-layer__move-row"
          role="group"
          aria-label={tr(locale, 'Başlıq mövqeyi', 'Header position', 'Позиция в шапке')}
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
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('content');
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [gradColor1, setGradColor1] = useState('#0f172a');
  const [gradColor2, setGradColor2] = useState('#1e3a8a');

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
      }, 850);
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

      const containerRect = container.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      const isVisible = rect.top >= containerRect.top + 12 && rect.bottom <= containerRect.bottom - 12;

      if (force || !isVisible) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    });
  }

  function handleZoneChange(zone: SemanticZoneKey) {
    setActiveZone(zone);
    setSelectedBlockId(null);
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
        `«${getBlockHumanTitle(moving)}» → ${getZoneLabel('header')} (${getHeaderSubZoneLabel(to)})`,
        `Moved "${getBlockHumanTitle(moving)}" to ${getZoneLabel('header')} (${getHeaderSubZoneLabel(to)})`,
        `«${getBlockHumanTitle(moving)}» → ${getZoneLabel('header')} (${getHeaderSubZoneLabel(to)})`,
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
    toast(tr(locale, 'Blok silindi', 'Block deleted', 'Блок удалён'), {
      action: {
        label: tr(locale, 'Geri al', 'Undo', 'Отменить'),
        onClick: () => history.undo(),
      },
    });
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
    setCatalogOpen(false);
    setSelectedBlockId(newBlock.id);
    setInspectorTab('content');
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

  function handleUpdateBlock(
    zone: SemanticZoneKey,
    blockId: string,
    patch: Partial<SemanticBlockConfig>,
    headerSubZone?: HeaderSubZone,
  ) {
    updateZoneBlocks(
      zone,
      (blocks) => blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
      headerSubZone,
    );
  }

  function handleUpdateSelectedBlock(patch: Partial<SemanticBlockConfig>) {
    if (!selectedEntry) return;
    handleUpdateBlock(selectedEntry.zone, selectedEntry.block.id, patch, selectedEntry.subZone);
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
  const colorSchemes = useMemo(() => resolveThemeColorSchemes(doc.theme), [doc.theme]);

  useEffect(() => {
    loadThemeFonts(doc.theme);
  }, [doc.theme?.typography]);

  const activeZoneBlocks = getZoneBlockList(semantic, activeZone);
  const allowedZoneTypes = SEMANTIC_ZONE_BLOCK_TYPES[activeZone];

  const selectedCatalog = selectedEntry ? getCatalogMeta(selectedEntry.block.type) : undefined;
  const sidebarPos = semantic.aside.sidebarPosition;

  const targetZoneHint =
    activeZone === 'header'
      ? tr(
          locale,
          `Hədəf zona: ${getZoneLabel('header')} → ${getHeaderSubZoneLabel(targetHeaderSubZone)}`,
          `Target zone: ${getZoneLabel('header')} → ${getHeaderSubZoneLabel(targetHeaderSubZone)}`,
          `Целевая зона: ${getZoneLabel('header')} → ${getHeaderSubZoneLabel(targetHeaderSubZone)}`,
        )
      : activeZone === 'main'
        ? tr(
            locale,
            `Hədəf zona: ${getZoneLabel('main')} (Hero yuxarıya, digərləri aşağıya əlavə olunur)`,
            `Target zone: ${getZoneLabel('main')} (Hero added at top, others at bottom)`,
            `Целевая зона: ${getZoneLabel('main')} (Hero вверх, остальное вниз)`,
          )
        : tr(
            locale,
            `Hədəf zona: ${getZoneLabel(activeZone)}`,
            `Target zone: ${getZoneLabel(activeZone)}`,
            `Целевая зона: ${getZoneLabel(activeZone)}`,
          );

  const renderZoneSettingsContent = () => {
    if (activeZone === 'header') {
      const headerArchetypes: Array<{
        id: HeaderLayoutVariant;
        label: string;
        desc: string;
        wire: ReactNode;
      }> = [
        {
          id: 'retail_marketplace',
          label: tr(locale, 'Retail Marketplace', 'Retail Marketplace', 'Retail Marketplace'),
          desc: tr(
            locale,
            'Kataloq, axtarış və əsas ikonlar',
            'Catalog trigger, search bar, and utility icons',
            'Каталог, поиск и основные иконки',
          ),
          wire: (
            <div className="h-8 rounded-sm border border-current/20 p-1 flex flex-col justify-center gap-0.5">
              <div className="flex items-center gap-1">
                <div className="h-2 w-4 rounded-sm bg-current opacity-50" />
                <div className="h-2 w-3 rounded-sm bg-current opacity-30" />
                <div className="h-2 flex-1 rounded-sm bg-current opacity-20" />
                <div className="h-2 w-2 rounded-full bg-current opacity-35" />
                <div className="h-2 w-2 rounded-full bg-current opacity-35" />
              </div>
              <div className="h-1 w-full rounded-full bg-current opacity-15" />
            </div>
          ),
        },
        {
          id: 'luxury_editorial',
          label: tr(locale, 'Lüks Editorial', 'Luxury Editorial', 'Люкс Эдиториал'),
          desc: tr(
            locale,
            'Mərkəzdə loqo, yanlarda zərif menyu',
            'Centered logo with balanced minimal links',
            'Лого по центру и минималистичные ссылки',
          ),
          wire: (
            <div className="h-8 rounded-sm border border-current/20 p-1 flex items-center justify-between gap-1">
              <div className="flex gap-0.5">
                <div className="h-1.5 w-3 rounded-full bg-current opacity-25" />
                <div className="h-1.5 w-3 rounded-full bg-current opacity-25" />
              </div>
              <div className="h-2.5 w-6 rounded-sm bg-current opacity-50" />
              <div className="flex gap-0.5">
                <div className="h-2 w-2 rounded-full bg-current opacity-30" />
                <div className="h-2 w-2 rounded-full bg-current opacity-30" />
              </div>
            </div>
          ),
        },
        {
          id: 'floating_pill',
          label: tr(locale, 'Üzən Kapsul', 'Floating Pill', 'Парящая капсула'),
          desc: tr(
            locale,
            'Şəffaf fon üzərində yuvarlaq panel',
            'Elevated rounded bar with soft inset spacing',
            'Приподнятая скруглённая панель с отступами',
          ),
          wire: (
            <div className="h-8 rounded-sm border border-dashed border-current/20 p-1 flex items-center justify-center">
              <div className="h-5 w-[92%] rounded-full border border-current/30 bg-current/10 px-1.5 flex items-center justify-between gap-1">
                <div className="h-1.5 w-4 rounded-full bg-current opacity-50" />
                <div className="h-1.5 w-8 rounded-full bg-current opacity-25" />
                <div className="h-1.5 w-3 rounded-full bg-current opacity-40" />
              </div>
            </div>
          ),
        },
        {
          id: 'double_deck',
          label: tr(locale, 'İki Mərtəbəli', 'Double Deck', 'Двухуровневая'),
          desc: tr(
            locale,
            'Üst əsas zolaq + alt naviqasiya xətti',
            'Top utility/search row with bottom nav strip',
            'Верхняя строка поиска и нижняя навигация',
          ),
          wire: (
            <div className="h-8 rounded-sm border border-current/20 p-1 flex flex-col justify-between gap-0.5">
              <div className="flex items-center gap-1">
                <div className="h-2 w-4 rounded-sm bg-current opacity-50" />
                <div className="h-2 flex-1 rounded-sm bg-current opacity-20" />
                <div className="h-2 w-3 rounded-sm bg-current opacity-35" />
              </div>
              <div className="flex items-center gap-1 pt-0.5 border-t border-current/15">
                <div className="h-1 w-4 rounded-full bg-current opacity-30" />
                <div className="h-1 w-4 rounded-full bg-current opacity-30" />
                <div className="h-1 w-4 rounded-full bg-current opacity-30" />
                <div className="h-1 w-4 rounded-full bg-current opacity-30" />
              </div>
            </div>
          ),
        },
      ];
      const currentHeaderVariant = semantic.header.layoutVariant ?? 'retail_marketplace';
      const isLegacyHeaderVariant = !headerArchetypes.some((opt) => opt.id === currentHeaderVariant);
      return (
        <div className="builder-options-stack">
          <div className="space-y-2">
            <span className="block text-[12px] font-semibold text-[var(--text-1)]">
              {tr(locale, 'Header arxetipi', 'Header archetype', 'Архетип шапки')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {headerArchetypes.map((opt) => {
                const active = currentHeaderVariant === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      commitSemantic({
                        ...semantic,
                        header: {
                          ...semantic.header,
                          layoutVariant: opt.id,
                        },
                      });
                      scrollCanvasToTarget({ zone: 'header' });
                    }}
                    className={`rounded-lg border p-2 text-left transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-[var(--border)] bg-transparent text-[var(--text-2)] hover:border-blue-300'
                    }`}
                  >
                    {opt.wire}
                    <div className="mt-1.5 text-[11px] font-semibold truncate">{opt.label}</div>
                    <div className="mt-0.5 text-[10px] leading-tight opacity-75 line-clamp-2">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
            {isLegacyHeaderVariant ? (
              <div className="rounded-md border border-amber-300/70 bg-amber-50/70 px-2.5 py-1.5 text-[11px] text-amber-800">
                {tr(
                  locale,
                  `Köhnə düzülüş aktivdir (${currentHeaderVariant}). Yeniləmək üçün yuxarıdakı 4 arxetipdən birini seçin.`,
                  `Legacy layout active (${currentHeaderVariant}). Pick one of the 4 archetypes above to upgrade.`,
                  `Активен устаревший макет (${currentHeaderVariant}). Выберите один из 4 архетипов выше для обновления.`,
                )}
              </div>
            ) : null}
          </div>

          <Switch
            checked={Boolean(semantic.header.transparentOverlay)}
            onChange={(checked) => {
              commitSemantic({
                ...semantic,
                header: { ...semantic.header, transparentOverlay: checked },
              });
              scrollCanvasToTarget({ zone: 'header' });
            }}
            label={tr(locale, 'Şəffaf Overlay', 'Transparent overlay', 'Прозрачный оверлей')}
          />

          <Switch
            checked={Boolean(semantic.header.enableMegaMenu)}
            onChange={(checked) => {
              commitSemantic({
                ...semantic,
                header: { ...semantic.header, enableMegaMenu: checked },
              });
            }}
            label={tr(locale, 'Mega Menu', 'Mega Menu', 'Мега-меню')}
          />
          {semantic.header.enableMegaMenu ? (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2,rgba(0,0,0,0.02))] p-3 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
                {tr(locale, 'Mega Menu Promo Kartı', 'Mega Menu Promo Card', 'Промо-карта Мега-меню')}
              </div>
              <Field label={tr(locale, 'Promo başlıq', 'Promo title', 'Заголовок промо')}>
                {(id) => (
                  <TextInput
                    id={id}
                    value={semantic.header.megaMenuPromoTitle ?? ''}
                    placeholder={tr(locale, 'Mövsüm endirimləri', 'Seasonal Offers', 'Сезонные скидки')}
                    onChange={(e) =>
                      commitSemantic({
                        ...semantic,
                        header: { ...semantic.header, megaMenuPromoTitle: e.target.value },
                      })
                    }
                  />
                )}
              </Field>
              <Field label={tr(locale, 'Qısa mətn', 'Subtitle', 'Подзаголовок')}>
                {(id) => (
                  <TextInput
                    id={id}
                    value={semantic.header.megaMenuPromoSubtitle ?? ''}
                    placeholder={tr(locale, 'Seçilmiş məhsullarda 30%-dək endirim', 'Up to 30% off selected picks', 'Скидки до 30%')}
                    onChange={(e) =>
                      commitSemantic({
                        ...semantic,
                        header: { ...semantic.header, megaMenuPromoSubtitle: e.target.value },
                      })
                    }
                  />
                )}
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label={tr(locale, 'Düymə', 'CTA', 'Кнопка')}>
                  {(id) => (
                    <TextInput
                      id={id}
                      value={semantic.header.megaMenuPromoCtaLabel ?? ''}
                      placeholder={tr(locale, 'Bax', 'Explore', 'Смотреть')}
                      onChange={(e) =>
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, megaMenuPromoCtaLabel: e.target.value },
                        })
                      }
                    />
                  )}
                </Field>
                <Field label={tr(locale, 'Keçid URL', 'URL', 'Ссылка')}>
                  {(id) => (
                    <TextInput
                      id={id}
                      value={semantic.header.megaMenuPromoCtaUrl ?? ''}
                      placeholder="#catalog"
                      onChange={(e) =>
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, megaMenuPromoCtaUrl: e.target.value },
                        })
                      }
                    />
                  )}
                </Field>
              </div>
            </div>
          ) : null}

          <Switch
            checked={Boolean(semantic.header.utilityBarEnabled)}
            onChange={(checked) => {
              commitSemantic({
                ...semantic,
                header: { ...semantic.header, utilityBarEnabled: checked },
              });
              scrollCanvasToTarget({ zone: 'header' });
            }}
            label={tr(locale, 'Üst Utilit Zolağı (2-mərtəbəli Header)', 'Top Utility Bar', 'Верхняя утилитарная панель')}
          />
          {semantic.header.utilityBarEnabled ? (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2,rgba(0,0,0,0.02))] p-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <Field label={tr(locale, 'Şəhər / Ünvan', 'City / Location', 'Город / Адрес')}>
                  {(id) => (
                    <TextInput
                      id={id}
                      value={semantic.header.utilityLocation ?? ''}
                      placeholder="Bakı, Azərbaycan"
                      onChange={(e) =>
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, utilityLocation: e.target.value },
                        })
                      }
                    />
                  )}
                </Field>
                <Field label={tr(locale, 'Qaynar xətt', 'Phone', 'Телефон')}>
                  {(id) => (
                    <TextInput
                      id={id}
                      value={semantic.header.utilityPhone ?? ''}
                      placeholder="*6060"
                      onChange={(e) =>
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, utilityPhone: e.target.value },
                        })
                      }
                    />
                  )}
                </Field>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
                    {tr(locale, 'Keçidlər', 'Links', 'Ссылки')}
                  </span>
                  {(semantic.header.utilityLinks ?? []).length < 5 ? (
                    <button
                      type="button"
                      className="text-[11px] font-semibold text-blue-600 hover:underline"
                      onClick={() =>
                        commitSemantic({
                          ...semantic,
                          header: {
                            ...semantic.header,
                            utilityLinks: [
                              ...(semantic.header.utilityLinks ?? []),
                              { label: tr(locale, 'Kampaniyalar', 'Campaigns', 'Акции'), url: '#catalog' },
                            ],
                          },
                        })
                      }
                    >
                      + {tr(locale, 'Əlavə et', 'Add', 'Добавить')}
                    </button>
                  ) : null}
                </div>
                {(semantic.header.utilityLinks ?? []).map((link, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center">
                    <TextInput
                      value={link.label}
                      placeholder={tr(locale, 'Ad', 'Label', 'Название')}
                      onChange={(e) => {
                        const next = [...(semantic.header.utilityLinks ?? [])];
                        next[idx] = { ...next[idx], label: e.target.value };
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, utilityLinks: next },
                        });
                      }}
                    />
                    <TextInput
                      value={link.url}
                      placeholder="#catalog"
                      onChange={(e) => {
                        const next = [...(semantic.header.utilityLinks ?? [])];
                        next[idx] = { ...next[idx], url: e.target.value };
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, utilityLinks: next },
                        });
                      }}
                    />
                    <button
                      type="button"
                      aria-label={tr(locale, 'Sil', 'Remove', 'Удалить')}
                      className="h-8 w-8 rounded border border-[var(--border)] text-[var(--text-2)] hover:text-red-600 hover:border-red-300 text-xs"
                      onClick={() => {
                        const next = (semantic.header.utilityLinks ?? []).filter((_, i) => i !== idx);
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, utilityLinks: next },
                        });
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2,rgba(0,0,0,0.02))] p-3 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
              {tr(locale, 'Header Arxa Fon Mediası', 'Header Background Media', 'Фоновое медиа шапки')}
            </div>
            <BuilderImageUploadField
              tenantId={tenantId ?? ''}
              label={tr(locale, 'Arxa fon şəkli', 'Background image', 'Фоновое изображение')}
              value={semantic.header.backgroundImageUrl}
              locale={locale}
              onChange={(url) =>
                commitSemantic({
                  ...semantic,
                  header: { ...semantic.header, backgroundImageUrl: url },
                })
              }
            />
            <StockVideoPickerField
              label={tr(locale, 'Arxa fon videosu (MP4)', 'Background video (MP4)', 'Фоновое видео (MP4)')}
              value={semantic.header.backgroundVideoUrl}
              locale={locale}
              onChange={(url) =>
                commitSemantic({
                  ...semantic,
                  header: { ...semantic.header, backgroundVideoUrl: url },
                })
              }
            />
            {(semantic.header.backgroundImageUrl || semantic.header.backgroundVideoUrl) ? (
              <div className="builder-dim-control">
                <div className="builder-dim-control__head">
                  <span className="builder-dim-control__label">
                    {tr(locale, 'Overlay tündlüyü', 'Overlay darkness', 'Затемнение')}
                  </span>
                  <span className="builder-dim-unit tabular">
                    {semantic.header.backgroundOverlayOpacity ?? 45}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={semantic.header.backgroundOverlayOpacity ?? 45}
                  className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)]"
                  onChange={(e) =>
                    commitSemantic({
                      ...semantic,
                      header: {
                        ...semantic.header,
                        backgroundOverlayOpacity: Math.round(Number(e.target.value)),
                      },
                    })
                  }
                />
              </div>
            ) : null}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
              {tr(locale, 'Müstəqil Stil və Xətt', 'Independent Style & Divider', 'Независимый стиль и линия')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <ColorField
                label={tr(locale, 'Fon rəngi', 'Background', 'Фон')}
                value={semantic.header.backgroundColor ?? ''}
                onChange={(val) =>
                  commitSemantic({
                    ...semantic,
                    header: { ...semantic.header, backgroundColor: val || null },
                  })
                }
              />
              <ColorField
                label={tr(locale, 'Mətn rəngi', 'Text', 'Текст')}
                value={semantic.header.textColor ?? ''}
                onChange={(val) =>
                  commitSemantic({
                    ...semantic,
                    header: { ...semantic.header, textColor: val || null },
                  })
                }
              />
              <ColorField
                label={tr(locale, 'Vurğu rəngi', 'Accent', 'Акцент')}
                value={semantic.header.accentColor ?? ''}
                onChange={(val) =>
                  commitSemantic({
                    ...semantic,
                    header: { ...semantic.header, accentColor: val || null },
                  })
                }
              />
              <ColorField
                label={tr(locale, 'Çərçivə rəngi', 'Border', 'Рамка')}
                value={semantic.header.borderColor ?? ''}
                onChange={(val) =>
                  commitSemantic({
                    ...semantic,
                    header: { ...semantic.header, borderColor: val || null },
                  })
                }
              />
            </div>
            <Field label={tr(locale, 'Gradient (CSS)', 'Gradient (CSS)', 'Градиент (CSS)')}>
              {(id) => (
                <TextInput
                  id={id}
                  placeholder="linear-gradient(90deg, #0f172a 0%, #1e3a8a 100%)"
                  value={semantic.header.backgroundGradient ?? ''}
                  onChange={(e) =>
                    commitSemantic({
                      ...semantic,
                      header: { ...semantic.header, backgroundGradient: e.target.value || null },
                    })
                  }
                />
              )}
            </Field>
            <DividerPickerField
              label={tr(locale, 'Başlıq alt xətti / keçidi', 'Header bottom divider', 'Нижняя линия шапки')}
              value={semantic.header.dividerBottom}
              color={semantic.header.dividerColor}
              locale={locale}
              onChange={(nextId) =>
                commitSemantic({
                  ...semantic,
                  header: { ...semantic.header, dividerBottom: nextId },
                })
              }
            />
            {semantic.header.dividerBottom && semantic.header.dividerBottom !== 'none' ? (
              <div className="grid grid-cols-2 gap-2">
                <ColorField
                  label={tr(locale, 'Xətt rəngi', 'Divider color', 'Цвет линии')}
                  value={semantic.header.dividerColor ?? ''}
                  onChange={(val) =>
                    commitSemantic({
                      ...semantic,
                      header: { ...semantic.header, dividerColor: val || null },
                    })
                  }
                />
                <Field label={`${tr(locale, 'Hündürlük', 'Height', 'Высота')} (${semantic.header.dividerHeightPx ?? 24}px)`}>
                  {(id) => (
                    <input
                      id={id}
                      type="range"
                      min={4}
                      max={120}
                      step={2}
                      value={semantic.header.dividerHeightPx ?? 24}
                      className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                      onChange={(e) =>
                        commitSemantic({
                          ...semantic,
                          header: { ...semantic.header, dividerHeightPx: Number(e.target.value) },
                        })
                      }
                    />
                  )}
                </Field>
              </div>
            ) : null}
          </div>

          <Switch
            checked={semantic.header.announcementEnabled}
            onChange={(checked) => {
              commitSemantic({
                ...semantic,
                header: { ...semantic.header, announcementEnabled: checked },
              });
              scrollCanvasToTarget({ zone: 'header' });
            }}
            label={tr(locale, 'Elan zolağı', 'Announcement bar', 'Полоса объявления')}
          />
          {semantic.header.announcementEnabled ? (
            <>
              <Field label={tr(locale, 'Elan mətni', 'Announcement text', 'Текст объявления')}>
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
                    }}
                  />
                )}
              </Field>
              <Field
                label={tr(
                  locale,
                  'Elan mesajları (hər sətirdə 1, maks. 5)',
                  'Rotating announcements (1 per line, max 5)',
                  'Сменяемые объявления (1 на строку, макс. 5)',
                )}
              >
                {(id) => (
                  <textarea
                    id={id}
                    rows={3}
                    className="builder-textarea"
                    placeholder={tr(
                      locale,
                      'Pulsuz çatdırılma 100₼+\nYeni kolleksiya gəldi',
                      'Free delivery over $100\nNew collection is live',
                      'Бесплатная доставка от 100₼\nНовая коллекция в продаже',
                    )}
                    value={(semantic.header.announcementMessages ?? []).join('\n')}
                    onChange={(e) => {
                      const lines = e.target.value
                        .split('\n')
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .slice(0, 5);
                      commitSemantic({
                        ...semantic,
                        header: {
                          ...semantic.header,
                          announcementMessages: lines.length > 0 ? lines : null,
                        },
                      });
                    }}
                  />
                )}
              </Field>
              <Field
                label={`${tr(locale, 'Keçid intervalı', 'Rotation interval', 'Интервал смены')} (${semantic.header.announcementIntervalSec ?? 5}s)`}
              >
                {(id) => (
                  <input
                    id={id}
                    type="range"
                    min={3}
                    max={10}
                    step={1}
                    value={semantic.header.announcementIntervalSec ?? 5}
                    className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)]"
                    onChange={(e) => {
                      commitSemantic({
                        ...semantic,
                        header: {
                          ...semantic.header,
                          announcementIntervalSec: Number(e.target.value),
                        },
                      });
                    }}
                  />
                )}
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label={tr(locale, 'Düymə mətni', 'Button label', 'Текст кнопки')}>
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
                      }}
                    />
                  )}
                </Field>
                <Field label={tr(locale, 'Düymə linki', 'Button URL', 'Ссылка кнопки')}>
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
                      }}
                    />
                  )}
                </Field>
              </div>
            </>
          ) : null}

          <Field label={tr(locale, 'Başlıq hündürlüyü', 'Header height', 'Высота шапки')}>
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
            }}
            label={tr(locale, 'Sabit başlıq', 'Sticky header', 'Фиксированная шапка')}
          />
          <Switch
            checked={semantic.header.glass}
            onChange={(checked) => {
              commitSemantic({
                ...semantic,
                header: { ...semantic.header, glass: checked },
              });
            }}
            label={tr(locale, 'Şüşə effekti', 'Glass surface', 'Стеклянный эффект')}
          />
          <Switch
            checked={semantic.header.showCategoryRibbon}
            onChange={(checked) => {
              commitSemantic({
                ...semantic,
                header: { ...semantic.header, showCategoryRibbon: checked },
              });
            }}
            label={tr(locale, 'Kateqoriya zolağı', 'Category ribbon', 'Лента категорий')}
          />

          <div
            className="pt-2 flex flex-col gap-3"
            style={{ borderTop: '1px solid var(--border)' }}
          >
            <ZoneDimensionSlider
              label={tr(locale, 'Dəqiq hündürlük', 'Exact height', 'Точная высота')}
              value={semantic.header.heightPx}
              defaultValue={ZONE_DIMENSION_BOUNDS.headerHeightPx.defaultPx}
              min={ZONE_DIMENSION_BOUNDS.headerHeightPx.min}
              max={ZONE_DIMENSION_BOUNDS.headerHeightPx.max}
              step={4}
              unit="px"
              locale={locale}
              onChange={(next) => {
                commitSemantic({
                  ...semantic,
                  header: { ...semantic.header, heightPx: next },
                });
              }}
            />
            <ZoneDimensionSlider
              label={tr(locale, 'Konteyner eni', 'Container width', 'Ширина контейнера')}
              value={semantic.header.maxWidthPx}
              defaultValue={ZONE_DIMENSION_BOUNDS.headerMaxWidthPx.defaultPx}
              min={ZONE_DIMENSION_BOUNDS.headerMaxWidthPx.min}
              max={ZONE_DIMENSION_BOUNDS.headerMaxWidthPx.max}
              step={8}
              unit="px"
              locale={locale}
              presets={MAX_WIDTH_PRESETS}
              onChange={(next) => {
                commitSemantic({
                  ...semantic,
                  header: { ...semantic.header, maxWidthPx: next },
                });
              }}
            />
            <ZoneDimensionSlider
              label={tr(locale, 'Üfüqi daxili boşluq', 'Horizontal padding', 'Боковой внутренний отступ')}
              value={semantic.header.paddingX}
              defaultValue={ZONE_DIMENSION_BOUNDS.headerPaddingX.defaultPx}
              min={ZONE_DIMENSION_BOUNDS.headerPaddingX.min}
              max={ZONE_DIMENSION_BOUNDS.headerPaddingX.max}
              step={4}
              unit="px"
              locale={locale}
              onChange={(next) => {
                commitSemantic({
                  ...semantic,
                  header: { ...semantic.header, paddingX: next },
                });
              }}
            />
          </div>
        </div>
      );
    }

    if (activeZone === 'main') {
      return (
        <div className="builder-options-stack">
          <ZoneDimensionSlider
            label={tr(locale, 'Konteyner eni', 'Container width', 'Ширина контейнера')}
            value={semantic.main.maxWidthPx}
            defaultValue={ZONE_DIMENSION_BOUNDS.mainMaxWidthPx.defaultPx}
            min={ZONE_DIMENSION_BOUNDS.mainMaxWidthPx.min}
            max={ZONE_DIMENSION_BOUNDS.mainMaxWidthPx.max}
            step={8}
            unit="px"
            locale={locale}
            presets={MAX_WIDTH_PRESETS}
            onChange={(next) => {
              commitSemantic({
                ...semantic,
                main: { ...semantic.main, maxWidthPx: next },
              });
            }}
          />
          <ZoneDimensionSlider
            label={tr(locale, 'Bölmələr arası məsafə', 'Section gap', 'Отступ между секциями')}
            value={semantic.main.sectionGapPx}
            defaultValue={ZONE_DIMENSION_BOUNDS.mainSectionGapPx.defaultPx}
            min={ZONE_DIMENSION_BOUNDS.mainSectionGapPx.min}
            max={ZONE_DIMENSION_BOUNDS.mainSectionGapPx.max}
            step={4}
            unit="px"
            locale={locale}
            onChange={(next) => {
              commitSemantic({
                ...semantic,
                main: { ...semantic.main, sectionGapPx: next },
              });
            }}
          />
          <ZoneDimensionSlider
            label={tr(locale, 'Şaquli daxili boşluq', 'Vertical padding', 'Вертикальный внутренний отступ')}
            value={semantic.main.paddingY}
            defaultValue={ZONE_DIMENSION_BOUNDS.mainPaddingY.defaultPx}
            min={ZONE_DIMENSION_BOUNDS.mainPaddingY.min}
            max={ZONE_DIMENSION_BOUNDS.mainPaddingY.max}
            step={4}
            unit="px"
            locale={locale}
            onChange={(next) => {
              commitSemantic({
                ...semantic,
                main: { ...semantic.main, paddingY: next },
              });
            }}
          />
        </div>
      );
    }

    if (activeZone === 'pdp') {
      const pdpArchetypes: Array<{
        id: PdpLayoutArchetype;
        label: string;
        desc: string;
        wire: ReactNode;
      }> = [
        {
          id: 'retail_classic',
          label: tr(locale, 'Retail Klassik', 'Retail Classic', 'Retail Классика'),
          desc: tr(
            locale,
            'Sol qalereya, sağ məlumat paneli',
            'Balanced gallery left with buy box right',
            'Галерея слева и панель покупки справа',
          ),
          wire: (
            <div className="grid grid-cols-[1.1fr_1fr] gap-1 h-7">
              <div className="rounded-sm bg-current opacity-35" />
              <div className="flex flex-col gap-0.5 justify-center">
                <div className="h-1.5 w-full rounded-full bg-current opacity-40" />
                <div className="h-1 w-3/4 rounded-full bg-current opacity-20" />
                <div className="h-2 w-full rounded-sm bg-current opacity-35 mt-0.5" />
              </div>
            </div>
          ),
        },
        {
          id: 'luxury_sticky_stack',
          label: tr(locale, 'Yapışqan Stek', 'Sticky Stack', 'Липкий стек'),
          desc: tr(
            locale,
            'Geniş şaquli qalereya + sabit məlumat',
            'Tall stacked imagery with sticky details',
            'Вертикальная галерея и липкая карточка',
          ),
          wire: (
            <div className="grid grid-cols-[1.35fr_1fr] gap-1 h-7">
              <div className="grid grid-rows-2 gap-0.5">
                <div className="rounded-sm bg-current opacity-40" />
                <div className="rounded-sm bg-current opacity-25" />
              </div>
              <div className="rounded-sm border border-current/25 bg-current/10 p-0.5 flex flex-col justify-center gap-0.5">
                <div className="h-1 w-full rounded-full bg-current opacity-40" />
                <div className="h-1.5 w-2/3 rounded-sm bg-current opacity-30" />
              </div>
            </div>
          ),
        },
        {
          id: 'centered_showcase',
          label: tr(locale, 'Mərkəzi Vitrin', 'Centered Showcase', 'Центральная витрина'),
          desc: tr(
            locale,
            'Mərkəzləşdirilmiş böyük şəkil və alt blok',
            'Full-focus centered media over specs',
            'Крупный медиаблок по центру над описанием',
          ),
          wire: (
            <div className="flex flex-col items-center justify-center gap-0.5 h-7">
              <div className="h-4 w-3/4 rounded-sm bg-current opacity-40" />
              <div className="h-1 w-1/2 rounded-full bg-current opacity-25" />
              <div className="h-1 w-1/3 rounded-full bg-current opacity-35" />
            </div>
          ),
        },
      ];
      const currentPdpVariant = semantic.pdp.layoutVariant ?? 'retail_classic';
      return (
        <div className="builder-options-stack">
          <div className="space-y-2">
            <span className="block text-[12px] font-semibold text-[var(--text-1)]">
              {tr(locale, 'PDP arxetipi', 'PDP archetype', 'Архетип карточки товара')}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {pdpArchetypes.map((opt) => {
                const active = currentPdpVariant === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      commitSemantic({
                        ...semantic,
                        pdp: {
                          ...semantic.pdp,
                          layoutVariant: opt.id,
                        },
                      });
                    }}
                    className={`rounded-lg border p-2 text-left transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-[var(--border)] bg-transparent text-[var(--text-2)] hover:border-blue-300'
                    }`}
                  >
                    {opt.wire}
                    <div className="mt-1.5 text-[10px] font-semibold leading-tight">
                      {opt.label}
                    </div>
                    <div className="mt-0.5 text-[9.5px] leading-tight opacity-75 line-clamp-2">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <Field label={tr(locale, 'Qalereya düzülüşü', 'Gallery layout', 'Макет галереи')}>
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
                        ? tr(locale, 'Şaquli sıra', 'Vertical stack', 'Вертикальный стек')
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
                }}
              />
            )}
          </Field>
          <ZoneDimensionSlider
            label={tr(locale, 'Konteyner eni', 'Container width', 'Ширина контейнера')}
            value={semantic.pdp.maxWidthPx}
            defaultValue={ZONE_DIMENSION_BOUNDS.pdpMaxWidthPx.defaultPx}
            min={ZONE_DIMENSION_BOUNDS.pdpMaxWidthPx.min}
            max={ZONE_DIMENSION_BOUNDS.pdpMaxWidthPx.max}
            step={8}
            unit="px"
            locale={locale}
            presets={MAX_WIDTH_PRESETS}
            onChange={(next) => {
              commitSemantic({
                ...semantic,
                pdp: { ...semantic.pdp, maxWidthPx: next },
              });
            }}
          />
          <ZoneDimensionSlider
            label={tr(locale, 'Qalereya eni', 'Gallery width', 'Ширина галереи')}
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
            }}
          />
        </div>
      );
    }

    if (activeZone === 'sidebar') {
      const filterArchetypes: Array<{
        id: FilterLayoutArchetype;
        label: string;
        desc: string;
        wire: ReactNode;
      }> = [
        {
          id: 'left_sidebar',
          label: tr(locale, 'Sol Panel', 'Left Sidebar', 'Боковая панель'),
          desc: tr(
            locale,
            'Kataloqun solunda sabit filtr sütunu',
            'Classic docked filter column beside grid',
            'Фиксированная колонка фильтров слева',
          ),
          wire: (
            <div className="grid grid-cols-[1fr_2fr] gap-1 h-7">
              <div className="rounded-sm bg-current opacity-40" />
              <div className="grid grid-cols-2 gap-0.5">
                <div className="rounded-sm bg-current opacity-20" />
                <div className="rounded-sm bg-current opacity-20" />
                <div className="rounded-sm bg-current opacity-20" />
                <div className="rounded-sm bg-current opacity-20" />
              </div>
            </div>
          ),
        },
        {
          id: 'top_drawer',
          label: tr(locale, 'Üst Çəkməcə', 'Top Drawer', 'Верхняя панель'),
          desc: tr(
            locale,
            'Yuxarıdan açılan yığcam filtr çubuğu',
            'Collapsible filter toolbar above products',
            'Раскрывающаяся панель фильтров сверху',
          ),
          wire: (
            <div className="flex flex-col gap-1 h-7">
              <div className="h-2 w-full rounded-sm bg-current opacity-40" />
              <div className="grid grid-cols-3 gap-0.5 flex-1">
                <div className="rounded-sm bg-current opacity-20" />
                <div className="rounded-sm bg-current opacity-20" />
                <div className="rounded-sm bg-current opacity-20" />
              </div>
            </div>
          ),
        },
        {
          id: 'inline_pills',
          label: tr(locale, 'Sətir Pilləri', 'Inline Pills', 'Строчные пилюли'),
          desc: tr(
            locale,
            'Məhsulların üstündə üfüqi filtr pilləri',
            'Horizontal quick-filter chips above grid',
            'Горизонтальные чипы фильтров над сеткой',
          ),
          wire: (
            <div className="flex flex-col gap-1 h-7">
              <div className="flex gap-0.5">
                <div className="h-1.5 flex-1 rounded-full bg-current opacity-40" />
                <div className="h-1.5 flex-1 rounded-full bg-current opacity-30" />
                <div className="h-1.5 flex-1 rounded-full bg-current opacity-25" />
              </div>
              <div className="grid grid-cols-3 gap-0.5 flex-1">
                <div className="rounded-sm bg-current opacity-20" />
                <div className="rounded-sm bg-current opacity-20" />
                <div className="rounded-sm bg-current opacity-20" />
              </div>
            </div>
          ),
        },
      ];
      const currentFilterVariant = semantic.aside.filterLayoutVariant ?? 'left_sidebar';
      return (
        <div className="builder-options-stack">
          <div className="space-y-2">
            <span className="block text-[12px] font-semibold text-[var(--text-1)]">
              {tr(locale, 'Filtr düzülüşü', 'Filter layout', 'Макет фильтров')}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {filterArchetypes.map((opt) => {
                const active = currentFilterVariant === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      commitSemantic({
                        ...semantic,
                        aside: {
                          ...semantic.aside,
                          filterLayoutVariant: opt.id,
                        },
                      });
                    }}
                    className={`rounded-lg border p-2 text-left transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-[var(--border)] bg-transparent text-[var(--text-2)] hover:border-blue-300'
                    }`}
                  >
                    {opt.wire}
                    <div className="mt-1.5 text-[10px] font-semibold leading-tight">
                      {opt.label}
                    </div>
                    <div className="mt-0.5 text-[9.5px] leading-tight opacity-75 line-clamp-2">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <Field
            label={tr(locale, 'Yan panel mövqeyi', 'Sidebar position', 'Положение боковой панели')}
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
                }}
              />
            )}
          </Field>
          <ZoneDimensionSlider
            label={tr(locale, 'Yan panel eni', 'Sidebar width', 'Ширина панели')}
            value={semantic.aside.sidebarWidthPx}
            defaultValue={ZONE_DIMENSION_BOUNDS.sidebarWidthPx.defaultPx}
            min={ZONE_DIMENSION_BOUNDS.sidebarWidthPx.min}
            max={ZONE_DIMENSION_BOUNDS.sidebarWidthPx.max}
            step={8}
            unit="px"
            locale={locale}
            onChange={(next) => {
              commitSemantic({
                ...semantic,
                aside: { ...semantic.aside, sidebarWidthPx: next },
              });
            }}
          />
        </div>
      );
    }

    if (activeZone === 'cart_drawer') {
      return (
        <div className="builder-options-stack">
          <ZoneDimensionSlider
            label={tr(locale, 'Səbət eni', 'Cart width', 'Ширина корзины')}
            value={semantic.aside.cartDrawerWidthPx}
            defaultValue={ZONE_DIMENSION_BOUNDS.cartDrawerWidthPx.defaultPx}
            min={ZONE_DIMENSION_BOUNDS.cartDrawerWidthPx.min}
            max={ZONE_DIMENSION_BOUNDS.cartDrawerWidthPx.max}
            step={8}
            unit="px"
            locale={locale}
            onChange={(next) => {
              commitSemantic({
                ...semantic,
                aside: { ...semantic.aside, cartDrawerWidthPx: next },
              });
            }}
          />
        </div>
      );
    }

    const footerArchetypes: Array<{
      id: FooterLayoutArchetype;
      label: string;
      desc: string;
      wire: ReactNode;
    }> = [
      {
        id: 'multi_column_retail',
        label: tr(locale, 'Çoxsütunlu', 'Multi-Column', 'Многоколоночный'),
        desc: tr(
          locale,
          'Linklər və kontaktlar üçün klassik şəbəkə',
          'Structured columns for links and info',
          'Структурированные колонки ссылок и контактов',
        ),
        wire: (
          <div className="flex flex-col gap-1 h-7 justify-center">
            <div className="grid grid-cols-4 gap-0.5 h-3.5">
              <div className="rounded-sm bg-current opacity-40" />
              <div className="rounded-sm bg-current opacity-25" />
              <div className="rounded-sm bg-current opacity-25" />
              <div className="rounded-sm bg-current opacity-25" />
            </div>
            <div className="h-1 w-full rounded-full bg-current opacity-15" />
          </div>
        ),
      },
      {
        id: 'minimal_editorial',
        label: tr(locale, 'Minimal Editorial', 'Minimal Editorial', 'Минимал Эдиториал'),
        desc: tr(
          locale,
          'Tək sətirli sadə loqo və linklər',
          'Clean single-band brand mark and links',
          'Лаконичная строка с лого и ссылками',
        ),
        wire: (
          <div className="flex flex-col items-center justify-center gap-1 h-7">
            <div className="h-1.5 w-8 rounded-full bg-current opacity-45" />
            <div className="flex gap-1">
              <div className="h-1 w-4 rounded-full bg-current opacity-25" />
              <div className="h-1 w-4 rounded-full bg-current opacity-25" />
              <div className="h-1 w-4 rounded-full bg-current opacity-25" />
            </div>
          </div>
        ),
      },
      {
        id: 'newsletter_split',
        label: tr(locale, 'Abunə Bölməli', 'Newsletter Split', 'С подпиской'),
        desc: tr(
          locale,
          'Böyük abunə bloku + sağda link sütunları',
          'Featured newsletter CTA beside link grid',
          'Блок подписки слева и колонки ссылок справа',
        ),
        wire: (
          <div className="grid grid-cols-[1.3fr_1fr] gap-1 h-7 items-center">
            <div className="flex flex-col gap-0.5">
              <div className="h-1.5 w-3/4 rounded-full bg-current opacity-40" />
              <div className="h-2.5 w-full rounded-sm border border-current/25 bg-current/15" />
            </div>
            <div className="grid grid-cols-2 gap-0.5 h-5">
              <div className="rounded-sm bg-current opacity-25" />
              <div className="rounded-sm bg-current opacity-25" />
            </div>
          </div>
        ),
      },
    ];
    const currentFooterVariant = semantic.footer.layoutVariant ?? 'multi_column_retail';

    return (
      <div className="builder-options-stack">
        <div className="space-y-2">
          <span className="block text-[12px] font-semibold text-[var(--text-1)]">
            {tr(locale, 'Footer arxetipi', 'Footer archetype', 'Архетип подвала')}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {footerArchetypes.map((opt) => {
              const active = currentFooterVariant === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    commitSemantic({
                      ...semantic,
                      footer: {
                        ...semantic.footer,
                        layoutVariant: opt.id,
                      },
                    });
                  }}
                  className={`rounded-lg border p-2 text-left transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-[var(--border)] bg-transparent text-[var(--text-2)] hover:border-blue-300'
                  }`}
                >
                  {opt.wire}
                  <div className="mt-1.5 text-[10px] font-semibold leading-tight">
                    {opt.label}
                  </div>
                  <div className="mt-0.5 text-[9.5px] leading-tight opacity-75 line-clamp-2">
                    {opt.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label={tr(locale, 'Sütun sayı', 'Columns', 'Колонки')}>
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
                }}
              />
            )}
          </Field>
          <Field label={tr(locale, 'Ton', 'Tone', 'Тон')}>
            {(id) => (
              <Select
                id={id}
                value={semantic.footer.tone}
                options={ALLOWED_FOOTER_TONES.map((tone) => ({
                  value: tone,
                  label:
                    tone === 'dark'
                      ? tr(locale, 'Tünd', 'Dark', 'Тёмный')
                      : tone === 'glass'
                        ? tr(locale, 'Şüşə', 'Glass', 'Стекло')
                        : tr(locale, 'Açıq', 'Light', 'Светлый'),
                }))}
                onChange={(e) => {
                  commitSemantic({
                    ...semantic,
                    footer: {
                      ...semantic.footer,
                      tone: e.target.value as FooterToneOption,
                    },
                  });
                }}
              />
            )}
          </Field>
        </div>
        <Field label={tr(locale, 'Müəllif hüququ', 'Copyright text', 'Текст копирайта')}>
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
          }}
          label={tr(locale, 'Powered by HPS etiketi', 'Show Powered by HPS', 'Показать Powered by HPS')}
        />
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2,rgba(0,0,0,0.02))] p-3 space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
            {tr(locale, 'Footer Arxa Fon Mediası', 'Footer Background Media', 'Фоновое медиа подвала')}
          </div>
          <BuilderImageUploadField
            tenantId={tenantId ?? ''}
            label={tr(locale, 'Arxa fon şəkli', 'Background image', 'Фоновое изображение')}
            value={semantic.footer.backgroundImageUrl}
            locale={locale}
            onChange={(url) =>
              commitSemantic({
                ...semantic,
                footer: { ...semantic.footer, backgroundImageUrl: url },
              })
            }
          />
          <StockVideoPickerField
            label={tr(locale, 'Arxa fon videosu (MP4)', 'Background video (MP4)', 'Фоновое видео (MP4)')}
            value={semantic.footer.backgroundVideoUrl}
            locale={locale}
            onChange={(url) =>
              commitSemantic({
                ...semantic,
                footer: { ...semantic.footer, backgroundVideoUrl: url },
              })
            }
          />
          {(semantic.footer.backgroundImageUrl || semantic.footer.backgroundVideoUrl) ? (
            <div className="builder-dim-control">
              <div className="builder-dim-control__head">
                <span className="builder-dim-control__label">
                  {tr(locale, 'Overlay tündlüyü', 'Overlay darkness', 'Затемнение')}
                </span>
                <span className="builder-dim-unit tabular">
                  {semantic.footer.backgroundOverlayOpacity ?? 45}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                value={semantic.footer.backgroundOverlayOpacity ?? 45}
                className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)]"
                onChange={(e) =>
                  commitSemantic({
                    ...semantic,
                    footer: {
                      ...semantic.footer,
                      backgroundOverlayOpacity: Math.round(Number(e.target.value)),
                    },
                  })
                }
              />
            </div>
          ) : null}
        </div>
        <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
            {tr(locale, 'Müstəqil Stil və Xətt', 'Independent Style & Divider', 'Независимый стиль и линия')}
          </span>
          <div className="grid grid-cols-2 gap-2">
            <ColorField
              label={tr(locale, 'Fon rəngi', 'Background', 'Фон')}
              value={semantic.footer.backgroundColor ?? ''}
              onChange={(val) =>
                commitSemantic({
                  ...semantic,
                  footer: { ...semantic.footer, backgroundColor: val || null },
                })
              }
            />
            <ColorField
              label={tr(locale, 'Mətn rəngi', 'Text', 'Текст')}
              value={semantic.footer.textColor ?? ''}
              onChange={(val) =>
                commitSemantic({
                  ...semantic,
                  footer: { ...semantic.footer, textColor: val || null },
                })
              }
            />
            <ColorField
              label={tr(locale, 'Vurğu rəngi', 'Accent', 'Акцент')}
              value={semantic.footer.accentColor ?? ''}
              onChange={(val) =>
                commitSemantic({
                  ...semantic,
                  footer: { ...semantic.footer, accentColor: val || null },
                })
              }
            />
            <ColorField
              label={tr(locale, 'Çərçivə rəngi', 'Border', 'Рамка')}
              value={semantic.footer.borderColor ?? ''}
              onChange={(val) =>
                commitSemantic({
                  ...semantic,
                  footer: { ...semantic.footer, borderColor: val || null },
                })
              }
            />
          </div>
          <Field label={tr(locale, 'Gradient (CSS)', 'Gradient (CSS)', 'Градиент (CSS)')}>
            {(id) => (
              <TextInput
                id={id}
                placeholder="linear-gradient(135deg, #0f172a 0%, #1e293b 100%)"
                value={semantic.footer.backgroundGradient ?? ''}
                onChange={(e) =>
                  commitSemantic({
                    ...semantic,
                    footer: { ...semantic.footer, backgroundGradient: e.target.value || null },
                  })
                }
              />
            )}
          </Field>
          <DividerPickerField
            label={tr(locale, 'Alt hissə üst xətti / keçidi', 'Footer top divider', 'Верхняя линия подвала')}
            value={semantic.footer.dividerTop}
            color={semantic.footer.dividerColor}
            locale={locale}
            onChange={(nextId) =>
              commitSemantic({
                ...semantic,
                footer: { ...semantic.footer, dividerTop: nextId },
              })
            }
          />
          {semantic.footer.dividerTop && semantic.footer.dividerTop !== 'none' ? (
            <div className="grid grid-cols-2 gap-2">
              <ColorField
                label={tr(locale, 'Xətt rəngi', 'Divider color', 'Цвет линии')}
                value={semantic.footer.dividerColor ?? ''}
                onChange={(val) =>
                  commitSemantic({
                    ...semantic,
                    footer: { ...semantic.footer, dividerColor: val || null },
                  })
                }
              />
              <Field label={`${tr(locale, 'Hündürlük', 'Height', 'Высота')} (${semantic.footer.dividerHeightPx ?? 32}px)`}>
                {(id) => (
                  <input
                    id={id}
                    type="range"
                    min={4}
                    max={120}
                    step={2}
                    value={semantic.footer.dividerHeightPx ?? 32}
                    className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                    onChange={(e) =>
                      commitSemantic({
                        ...semantic,
                        footer: { ...semantic.footer, dividerHeightPx: Number(e.target.value) },
                      })
                    }
                  />
                )}
              </Field>
            </div>
          ) : null}
        </div>
        <div
          className="pt-2 flex flex-col gap-3"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          <ZoneDimensionSlider
            label={tr(locale, 'Konteyner eni', 'Container width', 'Ширина контейнера')}
            value={semantic.footer.maxWidthPx}
            defaultValue={ZONE_DIMENSION_BOUNDS.footerMaxWidthPx.defaultPx}
            min={ZONE_DIMENSION_BOUNDS.footerMaxWidthPx.min}
            max={ZONE_DIMENSION_BOUNDS.footerMaxWidthPx.max}
            step={8}
            unit="px"
            locale={locale}
            presets={MAX_WIDTH_PRESETS}
            onChange={(next) => {
              commitSemantic({
                ...semantic,
                footer: { ...semantic.footer, maxWidthPx: next },
              });
            }}
          />
          <ZoneDimensionSlider
            label={tr(locale, 'Şaquli daxili boşluq', 'Vertical padding', 'Вертикальный внутренний отступ')}
            value={semantic.footer.paddingY}
            defaultValue={ZONE_DIMENSION_BOUNDS.footerPaddingY.defaultPx}
            min={ZONE_DIMENSION_BOUNDS.footerPaddingY.min}
            max={ZONE_DIMENSION_BOUNDS.footerPaddingY.max}
            step={4}
            unit="px"
            locale={locale}
            onChange={(next) => {
              commitSemantic({
                ...semantic,
                footer: { ...semantic.footer, paddingY: next },
              });
            }}
          />
        </div>
      </div>
    );
  };

  const renderCanvasBlock = (
    block: SemanticBlockConfig,
    zone: SemanticZoneKey,
    content: ReactNode,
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
    const typeName = getCatalogMeta(block.type)?.[locale].title ?? block.type;
    const secStyle = zone === 'main' ? block.sectionStyle : undefined;
    const secVars = resolveSectionStyleVars(doc.theme, secStyle);
    const secOverlay =
      secStyle &&
      (block.type === 'hero_banner' ||
        block.type === 'hero_slider' ||
        block.type === 'video_hero' ||
        block.type === 'promo_split')
        ? typeof secStyle.overlayOpacity === 'number' && secStyle.overlayOpacity > 0
          ? secStyle.overlayOpacity > 1
            ? Math.min(0.9, secStyle.overlayOpacity / 100)
            : Math.min(0.9, secStyle.overlayOpacity)
          : 0
        : 0;
    const blockWrapperStyle: CSSProperties | undefined = secVars
      ? ({
          ...secVars,
          position: secOverlay > 0 ? 'relative' : undefined,
        } as CSSProperties)
      : secOverlay > 0
        ? { position: 'relative' }
        : undefined;

    return (
      <div
        key={block.id}
        data-canvas-block-id={block.id}
        role="button"
        tabIndex={0}
        style={blockWrapperStyle}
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
          secStyle?.width && `sf-section--${secStyle.width}`,
          secStyle?.paddingY && `sf-section--pad-${secStyle.paddingY}`,
        )}
      >
        {secOverlay > 0 ? (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: `rgba(0, 0, 0, ${secOverlay})`,
              pointerEvents: 'none',
              zIndex: 1,
              borderRadius: 'inherit',
            }}
          />
        ) : null}
        {isSelected ? (
          <div
            className="builder-sf-block__toolbar"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="builder-sf-block__toolbar-name">{typeName}</span>
            <button
              type="button"
              className="builder-sf-block__tool-btn"
              disabled={isFirst}
              aria-label={tr(locale, 'Yuxarı', 'Move up', 'Вверх')}
              title={tr(locale, 'Yuxarı', 'Move up', 'Вверх')}
              onClick={() => handleMoveBlockOrder(zone, block.id, -1, subZone)}
            >
              <ArrowUp size={13} aria-hidden />
            </button>
            <button
              type="button"
              className="builder-sf-block__tool-btn"
              disabled={isLast}
              aria-label={tr(locale, 'Aşağı', 'Move down', 'Вниз')}
              title={tr(locale, 'Aşağı', 'Move down', 'Вниз')}
              onClick={() => handleMoveBlockOrder(zone, block.id, 1, subZone)}
            >
              <ArrowDown size={13} aria-hidden />
            </button>
            <button
              type="button"
              className="builder-sf-block__tool-btn"
              aria-label={
                block.enabled
                  ? tr(locale, 'Görünür', 'Visible', 'Видим')
                  : tr(locale, 'Gizli', 'Hidden', 'Скрыт')
              }
              title={
                block.enabled
                  ? tr(locale, 'Görünür', 'Visible', 'Видим')
                  : tr(locale, 'Gizli', 'Hidden', 'Скрыт')
              }
              onClick={() => handleToggleBlock(zone, block.id, subZone)}
            >
              {block.enabled ? <Eye size={13} aria-hidden /> : <EyeOff size={13} aria-hidden />}
            </button>
            {!isRequired ? (
              <>
                <span className="builder-sf-block__toolbar-sep" aria-hidden />
                <button
                  type="button"
                  className="builder-sf-block__tool-btn builder-sf-block__tool-btn--danger"
                  aria-label={tr(locale, 'Bloku sil', 'Delete block', 'Удалить блок')}
                  title={tr(locale, 'Bloku sil', 'Delete block', 'Удалить блок')}
                  onClick={() => handleRemoveBlock(zone, block, subZone)}
                >
                  <Trash2 size={13} aria-hidden />
                </button>
              </>
            ) : null}
          </div>
        ) : null}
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
    if (block.type === 'video_hero') {
      return (
        <div className="builder-sf-section-card builder-sf-section-card--hero">
          <div className="flex items-center justify-between gap-2 w-full">
            <Badge tone="info">
              {block.iconId ? (
                <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1 align-text-bottom" />
              ) : null}
              {block.badgeText?.trim() || tr(locale, 'VİDEO HERO', 'VIDEO HERO', 'ВИДЕО HERO')}
            </Badge>
            <span className="builder-canvas-meta inline-flex items-center gap-1">
              <Play size={11} aria-hidden />
              {block.videoUrl ? 'MP4' : tr(locale, 'Video yoxdur', 'No video', 'Нет видео')}
            </span>
          </div>
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={88} /> : null}
          <strong className="text-[18px] leading-snug">
            <InlineEditableText
              value={title}
              placeholder={tr(locale, 'Başlıq', 'Title', 'Заголовок')}
              onCommit={(next) => handleUpdateBlock('main', block.id, { title: next || null })}
            />
          </strong>
          {block.subtitle ? (
            <p className="text-[13px]" style={{ color: 'var(--text-2)', margin: 0 }}>
              <InlineEditableText
                value={block.subtitle}
                placeholder={tr(locale, 'Alt başlıq', 'Subtitle', 'Подзаголовок')}
                multiline
                onCommit={(next) => handleUpdateBlock('main', block.id, { subtitle: next || null })}
              />
            </p>
          ) : null}
          {block.ctaLabel ? (
            <div className="pt-1">
              <span className="builder-sf-pill builder-sf-pill--primary">{block.ctaLabel}</span>
            </div>
          ) : null}
        </div>
      );
    }

    if (block.type === 'split_editorial') {
      const img = resolveMediaUrl(block.imageUrl);
      return (
        <div className="builder-sf-section-card">
          <div
            className="grid gap-3 items-center"
            style={{
              gridTemplateColumns: viewport === 'mobile' ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 1fr)',
            }}
          >
            <div className="flex flex-col gap-1.5 min-w-0">
              {block.badgeText || block.iconId ? (
                <Badge tone="neutral">
                  {block.iconId ? (
                    <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1 align-text-bottom" />
                  ) : null}
                  {block.badgeText ?? ''}
                </Badge>
              ) : null}
              <strong className="text-[15px] leading-snug">
                <InlineEditableText
                  value={title}
                  placeholder={tr(locale, 'Başlıq', 'Title', 'Заголовок')}
                  onCommit={(next) => handleUpdateBlock('main', block.id, { title: next || null })}
                />
              </strong>
              {block.subtitle ? (
                <p className="text-[12px]" style={{ color: 'var(--text-2)', margin: 0 }}>
                  {block.subtitle}
                </p>
              ) : null}
              {block.ctaLabel ? (
                <div className="pt-1">
                  <span className="builder-sf-pill builder-sf-pill--primary">{block.ctaLabel}</span>
                </div>
              ) : null}
            </div>
            {block.lottieUrl ? (
              <LottiePlayer src={block.lottieUrl} height={88} />
            ) : img ? (
              <img
                src={img}
                alt={title}
                className="w-full h-[96px] object-cover rounded-lg border"
                style={{ borderColor: 'var(--border)' }}
              />
            ) : (
              <div
                className="w-full h-[96px] rounded-lg border flex items-center justify-center"
                style={{
                  borderColor: 'var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text-3)',
                }}
              >
                <ImageIcon size={20} aria-hidden />
              </div>
            )}
          </div>
        </div>
      );
    }

    if (block.type === 'tabbed_products') {
      const cols =
        viewport === 'mobile'
          ? block.columnsMobile
          : viewport === 'tablet'
            ? block.columnsTablet
            : block.columnsDesktop;
      const safeCols = Math.max(1, Math.min(4, cols || 3));
      return (
        <div className="builder-sf-section-card">
          <div className="flex items-center justify-between gap-2">
            <strong className="text-[14px] inline-flex items-center gap-1.5">
              {block.iconId ? <ExternalIcon iconId={block.iconId} size={16} /> : null}
              <InlineEditableText
                value={title}
                placeholder={tr(locale, 'Başlıq', 'Title', 'Заголовок')}
                onCommit={(next) => handleUpdateBlock('main', block.id, { title: next || null })}
              />
            </strong>
            <div className="flex items-center gap-1">
              <span className="builder-sf-pill builder-sf-pill--primary">
                {tr(locale, 'Yeni', 'New', 'Новое')}
              </span>
              <span className="builder-sf-pill">
                {tr(locale, 'Endirim', 'Sale', 'Скидки')}
              </span>
            </div>
          </div>
          <div
            className="builder-sf-mini-grid"
            style={{ gridTemplateColumns: `repeat(${safeCols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: Math.max(2, safeCols) }).map((_, idx) => (
              <div key={idx} className="builder-sf-mini-card">
                <div className="builder-sf-mini-thumb" />
                <span className="text-[11px] font-semibold">
                  {tr(locale, 'Məhsul', 'Product', 'Товар')} #{idx + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (block.type === 'testimonials_strip') {
      const cols =
        viewport === 'mobile'
          ? block.columnsMobile
          : viewport === 'tablet'
            ? block.columnsTablet
            : block.columnsDesktop;
      const safeCols = Math.max(1, Math.min(4, cols || 3));
      return (
        <div className="builder-sf-section-card">
          <strong className="text-[14px] inline-flex items-center gap-1.5">
            {block.iconId ? <ExternalIcon iconId={block.iconId} size={16} /> : null}
            <InlineEditableText
              value={title}
              placeholder={tr(locale, 'Başlıq', 'Title', 'Заголовок')}
              onCommit={(next) => handleUpdateBlock('main', block.id, { title: next || null })}
            />
          </strong>
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={88} /> : null}
          {block.subtitle ? (
            <p className="text-[12px]" style={{ color: 'var(--text-2)', margin: 0 }}>
              {block.subtitle}
            </p>
          ) : null}
          <div
            className="builder-sf-mini-grid"
            style={{ gridTemplateColumns: `repeat(${safeCols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: safeCols }).map((_, idx) => (
              <div key={idx} className="builder-sf-mini-card">
                <Quote size={12} style={{ color: 'var(--text-3)' }} aria-hidden />
                <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
                  {tr(locale, 'Müştəri rəyi', 'Customer review', 'Отзыв клиента')} #{idx + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (block.type === 'hero_banner' || block.type === 'promo_split') {
      return (
        <div className="builder-sf-section-card builder-sf-section-card--hero">
          {block.badgeText || block.iconId ? (
            <Badge tone="info">
              {block.iconId ? (
                <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1 align-text-bottom" />
              ) : null}
              {block.badgeText ?? ''}
            </Badge>
          ) : null}
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={88} /> : null}
          <strong className="text-[18px] leading-snug">
            <InlineEditableText
              value={title}
              placeholder={tr(locale, 'Başlıq', 'Title', 'Заголовок')}
              onCommit={(next) => handleUpdateBlock('main', block.id, { title: next || null })}
            />
          </strong>
          {block.subtitle ? (
            <p className="text-[13px]" style={{ color: 'var(--text-2)', margin: 0 }}>
              <InlineEditableText
                value={block.subtitle}
                placeholder={tr(locale, 'Alt başlıq', 'Subtitle', 'Подзаголовок')}
                multiline
                onCommit={(next) => handleUpdateBlock('main', block.id, { subtitle: next || null })}
              />
            </p>
          ) : null}
          {block.ctaLabel ? (
            <div className="pt-1">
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

      const commitSlideField = (patch: Partial<SemanticSlideConfig>) => {
        if (!currentSlide) return;
        handleUpdateBlock('main', block.id, {
          slides: slides.map((s) => (s.id === currentSlide.id ? { ...s, ...patch } : s)),
        });
      };

      return (
        <div className="builder-sf-section-card builder-sf-section-card--hero">
          <div className="flex items-center justify-between gap-2 w-full">
            <Badge tone="info">
              {block.iconId ? (
                <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1 align-text-bottom" />
              ) : null}
              {currentSlide?.badgeText?.trim() ||
                tr(locale, 'SLAYDER', 'SLIDER', 'СЛАЙДЕР')}
            </Badge>
            <span className="builder-canvas-meta">
              {slides.length > 0
                ? `${safeSlideIdx + 1}/${slides.length}`
                : `0 ${tr(locale, 'slayd', 'slides', 'слайд.')}`}
            </span>
          </div>
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={88} /> : null}
          <div className="flex items-start justify-between gap-3 w-full">
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <strong className="text-[18px] leading-snug">
                <InlineEditableText
                  value={currentSlide?.title?.trim() || title}
                  placeholder={tr(locale, 'Slayd başlığı', 'Slide title', 'Заголовок слайда')}
                  onCommit={(next) =>
                    currentSlide
                      ? commitSlideField({ title: next || null })
                      : handleUpdateBlock('main', block.id, { title: next || null })
                  }
                />
              </strong>
              {currentSlide?.subtitle ? (
                <p className="text-[13px]" style={{ color: 'var(--text-2)', margin: 0 }}>
                  <InlineEditableText
                    value={currentSlide.subtitle}
                    placeholder={tr(locale, 'Alt başlıq', 'Subtitle', 'Подзаголовок')}
                    multiline
                    onCommit={(next) => commitSlideField({ subtitle: next || null })}
                  />
                </p>
              ) : null}
            </div>
            {slideImage ? (
              <img
                src={slideImage}
                alt={currentSlide?.title?.trim() || title}
                style={{
                  width: 84,
                  height: 58,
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
            <strong className="text-[14px] inline-flex items-center gap-1.5">
              {block.iconId ? <ExternalIcon iconId={block.iconId} size={16} /> : null}
              <InlineEditableText
                value={title}
                placeholder={tr(locale, 'Başlıq', 'Title', 'Заголовок')}
                onCommit={(next) => handleUpdateBlock('main', block.id, { title: next || null })}
              />
            </strong>
            <span className="builder-canvas-meta">
              {safeCols} {tr(locale, 'sütun', 'cols', 'кол.')}
            </span>
          </div>
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={88} /> : null}
          {block.subtitle ? (
            <p className="text-[12px]" style={{ color: 'var(--text-2)', margin: 0 }}>
              <InlineEditableText
                value={block.subtitle}
                placeholder={tr(locale, 'Alt başlıq', 'Subtitle', 'Подзаголовок')}
                onCommit={(next) => handleUpdateBlock('main', block.id, { subtitle: next || null })}
              />
            </p>
          ) : null}
          <div
            className="builder-sf-mini-grid"
            style={{ gridTemplateColumns: `repeat(${safeCols}, minmax(0, 1fr))` }}
          >
            {block.type === 'category_bento' && realCategories.length > 0
              ? realCategories.slice(0, Math.max(safeCols, 4)).map((cat) => (
                  <div key={cat.id} className="builder-sf-mini-card">
                    <span className="text-[12px] font-semibold truncate">{cat.displayName}</span>
                    <span className="text-[11px] truncate" style={{ color: 'var(--text-2)' }}>
                      /{cat.slug}
                    </span>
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
                        <span className="text-[12px] font-semibold truncate">{prod.title}</span>
                        <span className="font-mono text-[11px] tabular" style={{ color: 'var(--text-2)' }}>
                          {formatCurrency(prod.price, prod.currency)}
                        </span>
                      </div>
                    );
                  })
                : Array.from({ length: itemsCount }).map((_, idx) => (
                    <div key={idx} className="builder-sf-mini-card">
                      <div className="builder-sf-mini-thumb" />
                      <span className="text-[12px] font-semibold">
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
          <strong className="text-[14px] inline-flex items-center gap-1.5">
            {block.iconId ? <ExternalIcon iconId={block.iconId} size={16} /> : null}
            <InlineEditableText
              value={title}
              placeholder={tr(locale, 'Başlıq', 'Title', 'Заголовок')}
              onCommit={(next) => handleUpdateBlock('main', block.id, { title: next || null })}
            />
          </strong>
          {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={88} /> : null}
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
        {block.badgeText || block.iconId ? (
          <Badge tone="neutral">
            {block.iconId ? (
              <ExternalIcon iconId={block.iconId} size={16} className="inline-block mr-1 align-text-bottom" />
            ) : null}
            {block.badgeText ?? ''}
          </Badge>
        ) : null}
        {block.lottieUrl ? <LottiePlayer src={block.lottieUrl} height={88} /> : null}
        <strong className="text-[14px]">
          <InlineEditableText
            value={title}
            placeholder={tr(locale, 'Başlıq', 'Title', 'Заголовок')}
            onCommit={(next) => handleUpdateBlock('main', block.id, { title: next || null })}
          />
        </strong>
        {block.subtitle ? (
          <p className="text-[12px]" style={{ color: 'var(--text-2)', margin: 0 }}>
            <InlineEditableText
              value={block.subtitle}
              placeholder={tr(locale, 'Alt başlıq', 'Subtitle', 'Подзаголовок')}
              multiline
              onCommit={(next) => handleUpdateBlock('main', block.id, { subtitle: next || null })}
            />
          </p>
        ) : null}
        {block.bodyText ? (
          <p className="text-[12px]" style={{ color: 'var(--text-2)', margin: 0 }}>
            {block.bodyText}
          </p>
        ) : null}
      </div>
    );
  };

  const renderSidebarBlocks = () => (
    <aside
      data-canvas-zone="sidebar"
      aria-label={tr(locale, 'Yan panel', 'Sidebar', 'Боковая панель')}
      className={cn(
        'builder-sf-aside builder-zone-box',
        canvasMode === 'full' && activeZone !== 'sidebar' && 'is-zone-dimmed',
        pulsedKey === 'zone:sidebar' && 'is-focus-pulsed',
      )}
      onClick={() => setActiveZone('sidebar')}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="builder-canvas-meta uppercase tracking-wide">
          {tr(locale, 'Yan panel', 'Sidebar', 'Боковая панель')}
        </span>
      </div>
      {semantic.aside.sidebarBlocks.map((block) =>
        renderCanvasBlock(
          block,
          'sidebar',
          <div className="builder-sf-mini-card">
            {block.badgeText ? <Badge tone="info">{block.badgeText}</Badge> : null}
            <strong className="text-[12px]">
              <InlineEditableText
                value={block.title?.trim() || getCatalogMeta(block.type)?.[locale].title || block.type}
                onCommit={(next) => handleUpdateBlock('sidebar', block.id, { title: next || null })}
              />
            </strong>
            <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
              {block.subtitle?.trim() ||
                (block.type === 'filter_group'
                  ? `${doc.filters.filter((f) => f.enabled).length} ${tr(locale, 'aktiv filtr', 'active filters', 'активных фильтров')}`
                  : block.type)}
            </span>
          </div>,
        ),
      )}
    </aside>
  );

  return (
    <div className="builder-shell">
      <div className="builder-bar">
        <div
          className="builder-zone-tabs"
          role="tablist"
          aria-label={tr(locale, 'Səhifə zonaları', 'Page zones', 'Зоны страницы')}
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
      </div>

      <div className="builder-layout">
        <aside className="builder-left">
          <div className="builder-panel-head">
            <div className="builder-panel-head-row">
              <h3 className="builder-panel-title">
                {tr(locale, 'Səhifə blokları', 'Page blocks', 'Блоки страницы')}
              </h3>
              <span className="builder-help-icon" title={targetZoneHint} aria-label={targetZoneHint}>
                <HelpCircle size={13} aria-hidden />
              </span>
            </div>
            <span className="builder-zone-tab__count">{activeZoneBlocks.length}</span>
          </div>

          <div className="builder-left-blocks">
            {activeZone === 'header' ? (
              <div className="flex flex-col gap-4">
                {HEADER_SUBZONES.map((sz) => {
                  const list = semantic.header[sz.key];
                  return (
                    <div key={sz.key}>
                      <div className="builder-subzone-title">
                        <span>{sz[locale]}</span>
                        <span>{list.length}</span>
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
                                {tr(locale, 'Bu hissədə blok yoxdur', 'No blocks in this slot', 'В этом слоте нет блоков')}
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
                        />
                      ))
                    )}
                  </div>
                </SortableContext>
              </DndContext>
            )}

            <button
              type="button"
              className="builder-add-btn"
              onClick={() => setCatalogOpen(true)}
            >
              <Plus size={15} aria-hidden />
              <span>{tr(locale, 'Blok əlavə et', 'Add block', 'Добавить блок')}</span>
            </button>
          </div>

          <div className="builder-left-footer">
            <button
              type="button"
              className={cn('builder-zone-settings-btn', !selectedEntry && 'is-active')}
              onClick={() => setSelectedBlockId(null)}
            >
              <SlidersHorizontal size={13} aria-hidden />
              <span>{tr(locale, 'Zona ayarları', 'Zone settings', 'Настройки зоны')}</span>
            </button>
          </div>
        </aside>

        <div className="builder-center" ref={canvasRef} onClick={() => setSelectedBlockId(null)}>
          <div className="builder-canvas-bar" onClick={(e) => e.stopPropagation()}>
            <div
              className="builder-device-group"
              role="group"
              aria-label={tr(locale, 'Ekran ölçüsü', 'Viewport size', 'Размер экрана')}
            >
              <button
                type="button"
                className={cn('builder-tool-btn', viewport === 'desktop' && 'is-active')}
                onClick={() => setViewport('desktop')}
                title={tr(locale, 'Masaüstü', 'Desktop', 'Десктоп')}
                aria-label={tr(locale, 'Masaüstü', 'Desktop', 'Десктоп')}
              >
                <Monitor size={14} aria-hidden />
              </button>
              <button
                type="button"
                className={cn('builder-tool-btn', viewport === 'tablet' && 'is-active')}
                onClick={() => setViewport('tablet')}
                title={tr(locale, 'Planşet (768px)', 'Tablet (768px)', 'Планшет (768px)')}
                aria-label={tr(locale, 'Planşet (768px)', 'Tablet (768px)', 'Планшет (768px)')}
              >
                <Tablet size={14} aria-hidden />
              </button>
              <button
                type="button"
                className={cn('builder-tool-btn', viewport === 'mobile' && 'is-active')}
                onClick={() => setViewport('mobile')}
                title={tr(locale, 'Mobil (390px)', 'Mobile (390px)', 'Моб. (390px)')}
                aria-label={tr(locale, 'Mobil (390px)', 'Mobile (390px)', 'Моб. (390px)')}
              >
                <Smartphone size={14} aria-hidden />
              </button>
            </div>

            <span className="builder-toolbar-divider" aria-hidden />

            <div className="builder-history-group">
              <button
                type="button"
                className="builder-tool-btn"
                disabled={!history.canUndo}
                onClick={history.undo}
                title={tr(locale, 'Geri al (Ctrl+Z)', 'Undo (Ctrl+Z)', 'Отменить (Ctrl+Z)')}
                aria-label={tr(locale, 'Geri al (Ctrl+Z)', 'Undo (Ctrl+Z)', 'Отменить (Ctrl+Z)')}
              >
                <Undo2 size={14} aria-hidden />
              </button>
              <button
                type="button"
                className="builder-tool-btn"
                disabled={!history.canRedo}
                onClick={history.redo}
                title={tr(locale, 'İrəli al (Ctrl+Y)', 'Redo (Ctrl+Y)', 'Повторить (Ctrl+Y)')}
                aria-label={tr(locale, 'İrəli al (Ctrl+Y)', 'Redo (Ctrl+Y)', 'Повторить (Ctrl+Y)')}
              >
                <Redo2 size={14} aria-hidden />
              </button>
            </div>

            <span className="builder-toolbar-divider" aria-hidden />

            <button
              type="button"
              className={cn('builder-tool-btn', canvasMode === 'focus' && 'is-active')}
              onClick={() => setCanvasMode((prev) => (prev === 'focus' ? 'full' : 'focus'))}
              title={
                canvasMode === 'focus'
                  ? tr(locale, 'Fokus rejimi (Tam səhifəyə keç)', 'Focus mode (Switch to full page)', 'Режим фокуса (Вся страница)')
                  : tr(locale, 'Tam səhifə (Fokus rejiminə keç)', 'Full page (Switch to focus mode)', 'Вся страница (Режим фокуса)')
              }
            >
              {canvasMode === 'focus' ? <Focus size={14} aria-hidden /> : <Maximize2 size={14} aria-hidden />}
              <span>
                {canvasMode === 'focus'
                  ? tr(locale, 'Fokus', 'Focus', 'Фокус')
                  : tr(locale, 'Tam səhifə', 'Full page', 'Вся страница')}
              </span>
            </button>
          </div>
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
                          tr(locale, 'Mağaza elanı', 'Store announcement', 'Объявление магазина')}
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
                      canvasMode === 'full' && activeZone !== 'header' && 'is-zone-dimmed',
                      pulsedKey === 'zone:header' && 'is-focus-pulsed',
                    )}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveZone('header');
                      setSelectedBlockId(null);
                    }}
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
                        aria-label={tr(locale, 'Kateqoriya zolağı', 'Category ribbon', 'Лента категорий')}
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
                              {tr(locale, 'Bütün kateqoriyalar', 'All categories', 'Все категории')}
                            </span>
                            <span className="builder-sf-pill">
                              {tr(locale, 'Seçilmişlər', 'Featured', 'Избранное')}
                            </span>
                            <span className="builder-sf-pill">
                              {tr(locale, 'Yeni gələnlər', 'New arrivals', 'Новинки')}
                            </span>
                          </>
                        )}
                      </nav>
                    ) : null}
                  </header>
                </>
              )}

              {activeZone === 'pdp' ? (
                <main
                  data-canvas-zone="pdp"
                  className={cn(
                    'builder-sf-pdp-grid builder-zone-box',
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
                      {tr(locale, 'Məhsul qalereyası', 'Product gallery', 'Галерея товара')}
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
                            <InlineEditableText
                              value={
                                block.title?.trim() ||
                                getCatalogMeta(block.type)?.[locale].title ||
                                block.type
                              }
                              onCommit={(next) =>
                                handleUpdateBlock('pdp', block.id, { title: next || null })
                              }
                            />
                          </strong>
                          {block.subtitle || block.bodyText ? (
                            <p className="text-[12px]" style={{ color: 'var(--text-2)', margin: 0 }}>
                              {block.subtitle || block.bodyText}
                            </p>
                          ) : null}
                        </div>,
                      ),
                    )}
                  </div>
                </main>
              ) : activeZone === 'cart_drawer' ? (
                <main className="p-4">
                  <aside
                    data-canvas-zone="cart_drawer"
                    aria-label={tr(locale, 'Səbət', 'Cart', 'Корзина')}
                    className={cn(
                      'builder-sf-drawer-shell builder-zone-box',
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
                        {tr(locale, 'Səbətiniz', 'Shopping cart', 'Корзина')}
                      </strong>
                      <span className="builder-canvas-meta">{storeSlug || doc.storeId}</span>
                    </div>
                    {semantic.aside.cartDrawerBlocks.map((block) =>
                      renderCanvasBlock(
                        block,
                        'cart_drawer',
                        <div className="builder-sf-mini-card">
                          <strong className="text-[12px]">
                            <InlineEditableText
                              value={
                                block.title?.trim() ||
                                getCatalogMeta(block.type)?.[locale].title ||
                                block.type
                              }
                              onCommit={(next) =>
                                handleUpdateBlock('cart_drawer', block.id, { title: next || null })
                              }
                            />
                          </strong>
                          {block.type === 'cart_free_shipping_bar' ? (
                            <>
                              <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
                                {tr(locale, 'Hədəf', 'Threshold', 'Порог')}:{' '}
                                {block.thresholdAmount ?? 150} AZN
                              </span>
                              <div className="builder-sf-progress">
                                <span />
                              </div>
                            </>
                          ) : block.subtitle ? (
                            <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
                              {block.subtitle}
                            </span>
                          ) : null}
                        </div>,
                      ),
                    )}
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
                      'flex flex-col min-w-0 builder-zone-box',
                      pulsedKey === 'zone:main' && 'is-focus-pulsed',
                    )}
                    style={{
                      gap: semantic.main.sectionGapPx
                        ? `${Math.max(8, Math.round(semantic.main.sectionGapPx * 0.45))}px`
                        : '12px',
                    }}
                  >
                    {semantic.main.sections.map((block) =>
                      renderCanvasBlock(block, 'main', renderMainBlockPreview(block)),
                    )}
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
                      'flex flex-col min-w-0 builder-zone-box',
                      activeZone !== 'main' && 'is-zone-dimmed',
                      pulsedKey === 'zone:main' && 'is-focus-pulsed',
                    )}
                    style={{
                      gap: semantic.main.sectionGapPx
                        ? `${Math.max(8, Math.round(semantic.main.sectionGapPx * 0.45))}px`
                        : '12px',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveZone('main');
                      setSelectedBlockId(null);
                    }}
                  >
                    {semantic.main.sections.map((block) =>
                      renderCanvasBlock(block, 'main', renderMainBlockPreview(block)),
                    )}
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
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveZone('footer');
                    setSelectedBlockId(null);
                  }}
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
                            <InlineEditableText
                              value={
                                block.title?.trim() ||
                                getCatalogMeta(block.type)?.[locale].title ||
                                block.type
                              }
                              onCommit={(next) =>
                                handleUpdateBlock('footer', block.id, { title: next || null })
                              }
                            />
                          </strong>
                          {block.bodyText ? (
                            <span className="text-[11px]" style={{ opacity: 0.85 }}>
                              {block.bodyText}
                            </span>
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
                </footer>
              )}
            </div>
          </div>
        </div>

        <aside className="builder-inspector">
          <div className="builder-panel-head builder-panel-head--stack">
            <h3 className="builder-panel-title">
              {selectedEntry
                ? tr(locale, 'Blok xüsusiyyətləri', 'Block properties', 'Свойства блока')
                : getZoneLabel(activeZone)}
            </h3>
            {selectedEntry ? (
              <Badge tone="info">
                {selectedCatalog?.[locale].title ?? selectedEntry.block.type}
              </Badge>
            ) : (
              <span className="builder-canvas-meta">
                {tr(locale, 'Zona ayarları', 'Zone settings', 'Настройки зоны')}
              </span>
            )}
          </div>

          {selectedEntry ? (
            <>
              <div className="builder-inspector-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorTab === 'content'}
                  className={cn('builder-inspector-tab', inspectorTab === 'content' && 'is-active')}
                  onClick={() => setInspectorTab('content')}
                >
                  {tr(locale, 'Məzmun', 'Content', 'Контент')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorTab === 'design'}
                  className={cn('builder-inspector-tab', inspectorTab === 'design' && 'is-active')}
                  onClick={() => setInspectorTab('design')}
                >
                  {tr(locale, 'Dizayn', 'Design', 'Дизайн')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorTab === 'visibility'}
                  className={cn('builder-inspector-tab', inspectorTab === 'visibility' && 'is-active')}
                  onClick={() => setInspectorTab('visibility')}
                >
                  {tr(locale, 'Görünmə', 'Visibility', 'Видимость')}
                </button>
              </div>

              <div className="builder-inspector-body">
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

                  if (inspectorTab === 'content') {
                    return (
                      <div className="builder-options-stack">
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
                                    ctaLabel: tr(locale, 'Kataloqa bax', 'Browse', 'В каталог'),
                                    ctaUrl: '#catalog',
                                    imageUrl: null,
                                  };
                                  handleUpdateSelectedBlock({
                                    slides: [...slidesArr, newSlide],
                                  });
                                  setActiveSlideIndex(slidesArr.length);
                                }}
                              >
                                {tr(locale, 'Əlavə et', 'Add', 'Добавить')}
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
                                <Field label={tr(locale, 'Etiket', 'Badge', 'Метка')}>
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
                                <Field label={tr(locale, 'Slayd başlığı', 'Slide title', 'Заголовок слайда')}>
                                  {(id) => (
                                    <AutoGrowTextarea
                                      id={id}
                                      value={activeSlide.title ?? ''}
                                      onChange={(val) =>
                                        updateSlide(activeSlide.id, { title: val || null })
                                      }
                                    />
                                  )}
                                </Field>
                                <Field label={tr(locale, 'Alt başlıq', 'Subtitle', 'Подзаголовок')}>
                                  {(id) => (
                                    <AutoGrowTextarea
                                      id={id}
                                      value={activeSlide.subtitle ?? ''}
                                      onChange={(val) =>
                                        updateSlide(activeSlide.id, { subtitle: val || null })
                                      }
                                    />
                                  )}
                                </Field>
                                <BuilderImageUploadField
                                  tenantId={effectiveTenantId}
                                  label={tr(locale, 'Slayd şəkli', 'Slide image', 'Изображение слайда')}
                                  value={activeSlide.imageUrl}
                                  locale={locale}
                                  onChange={(url) => updateSlide(activeSlide.id, { imageUrl: url })}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <Field label={tr(locale, 'Düymə mətni', 'Button label', 'Текст кнопки')}>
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
                                  <Field label={tr(locale, 'Düymə linki', 'Button URL', 'Ссылка кнопки')}>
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
                              <AutoGrowTextarea
                                id={id}
                                value={selectedEntry.block.title ?? ''}
                                onChange={(val) =>
                                  handleUpdateSelectedBlock({ title: val || null })
                                }
                              />
                            )}
                          </Field>
                        ) : null}

                        {fieldVis.subtitle ? (
                          <Field label={tr(locale, 'Alt başlıq', 'Subtitle', 'Подзаголовок')}>
                            {(id) => (
                              <AutoGrowTextarea
                                id={id}
                                value={selectedEntry.block.subtitle ?? ''}
                                onChange={(val) =>
                                  handleUpdateSelectedBlock({ subtitle: val || null })
                                }
                              />
                            )}
                          </Field>
                        ) : null}

                        {fieldVis.badgeText ? (
                          <Field label={tr(locale, 'Etiket', 'Badge', 'Метка')}>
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
                          <Field label={tr(locale, 'Mətn', 'Body text', 'Текст')}>
                            {(id) => (
                              <AutoGrowTextarea
                                id={id}
                                minRows={3}
                                value={selectedEntry.block.bodyText ?? ''}
                                onChange={(val) =>
                                  handleUpdateSelectedBlock({ bodyText: val || null })
                                }
                              />
                            )}
                          </Field>
                        ) : null}

                        {fieldVis.ctaLabel || fieldVis.ctaUrl ? (
                          <div className={fieldVis.ctaLabel && fieldVis.ctaUrl ? 'grid grid-cols-2 gap-2' : undefined}>
                            {fieldVis.ctaLabel ? (
                              <Field label={tr(locale, 'Düymə mətni', 'Button label', 'Текст кнопки')}>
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
                              <Field label={tr(locale, 'Düymə linki', 'Button URL', 'Ссылка кнопки')}>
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

                        {fieldVis.videoUrl ? (
                          <StockVideoPickerField
                            label={tr(locale, 'Video (Stock / MP4 URL)', 'Video (Stock / MP4 URL)', 'Видео (Stock / MP4 URL)')}
                            value={selectedEntry.block.videoUrl}
                            locale={locale}
                            onChange={(nextUrl) =>
                              handleUpdateSelectedBlock({ videoUrl: nextUrl })
                            }
                          />
                        ) : null}

                        <div
                          className="rounded-md px-2.5 py-1.5 text-[11px] font-medium"
                          style={{
                            border: '1px solid var(--border)',
                            background: 'var(--surface-2, rgba(0,0,0,0.02))',
                            color: 'var(--text-2)',
                          }}
                        >
                          {tr(
                            locale,
                            'Xarici kitabxanalar aktivdir: Iconify · Stock Şəkil · Stock Video · Lottie',
                            'External libraries active: Iconify · Stock Photos · Stock Videos · Lottie',
                            'Внешние библиотеки: Iconify · Сток-фото · Сток-видео · Lottie',
                          )}
                        </div>

                        <IconPickerField
                          label={tr(locale, 'Xarici ikon (Iconify)', 'External icon (Iconify)', 'Внешняя иконка (Iconify)')}
                          value={selectedEntry.block.iconId}
                          locale={locale}
                          onChange={(nextIconId) =>
                            handleUpdateSelectedBlock({ iconId: nextIconId })
                          }
                        />

                        {fieldVis.lottieUrl ? (
                          <LottiePickerField
                            label={tr(locale, 'Lottie animasiyası', 'Lottie animation', 'Lottie анимация')}
                            value={selectedEntry.block.lottieUrl}
                            locale={locale}
                            onChange={(nextUrl) =>
                              handleUpdateSelectedBlock({ lottieUrl: nextUrl })
                            }
                          />
                        ) : null}

                        <BuilderInlineWidgets
                          doc={doc}
                          blockType={selectedEntry.block.type}
                          locale={locale}
                          onChangeDoc={(next) => {
                            history.pushSnapshot(doc, next);
                            onChangeDoc(next);
                          }}
                        />
                      </div>
                    );
                  }

                  if (inspectorTab === 'design') {
                    return (
                      <div className="builder-options-stack">
                        {selectedEntry.zone === 'header' && selectedEntry.subZone ? (
                          <Field label={tr(locale, 'Başlıq mövqeyi', 'Header position', 'Позиция в шапке')}>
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

                        {fieldVis.variantStyle && selectedEntry.block.type === 'section_divider' ? (
                          <div className="space-y-2.5">
                            <DividerPickerField
                              label={tr(locale, 'Xətt / Forma seçimi (API)', 'Line / Shape (API)', 'Линия / Форма (API)')}
                              value={selectedEntry.block.variantStyle}
                              color={selectedEntry.block.sectionStyle?.borderColor}
                              locale={locale}
                              defaultCategory="line"
                              onChange={(nextId) =>
                                handleUpdateSelectedBlock({ variantStyle: nextId || 'hairline' })
                              }
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <ColorField
                                label={tr(locale, 'Xətt rəngi', 'Line color', 'Цвет линии')}
                                value={selectedEntry.block.sectionStyle?.borderColor ?? ''}
                                onChange={(val) =>
                                  handleUpdateSelectedBlock({
                                    sectionStyle: {
                                      ...(selectedEntry.block.sectionStyle ?? {}),
                                      borderColor: val || null,
                                    },
                                  })
                                }
                              />
                              <Field label={`${tr(locale, 'Qalınlıq', 'Stroke', 'Толщина')} (${selectedEntry.block.sectionStyle?.dividerStrokeWidth ?? 2}px)`}>
                                {(id) => (
                                  <input
                                    id={id}
                                    type="range"
                                    min={1}
                                    max={8}
                                    step={1}
                                    value={selectedEntry.block.sectionStyle?.dividerStrokeWidth ?? 2}
                                    className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                                    onChange={(e) =>
                                      handleUpdateSelectedBlock({
                                        sectionStyle: {
                                          ...(selectedEntry.block.sectionStyle ?? {}),
                                          dividerStrokeWidth: Number(e.target.value),
                                        },
                                      })
                                    }
                                  />
                                )}
                              </Field>
                            </div>
                          </div>
                        ) : fieldVis.variantStyle ? (
                          <Field label={tr(locale, 'Düymə stili', 'Button style', 'Стиль кнопки')}>
                            {(id) => (
                              <Select
                                id={id}
                                value={selectedEntry.block.variantStyle === 'primary' ? 'primary' : ''}
                                options={[
                                  {
                                    value: '',
                                    label: tr(locale, 'Kontur', 'Outline', 'Контур'),
                                  },
                                  {
                                    value: 'primary',
                                    label: tr(locale, 'Əsas', 'Primary', 'Основной'),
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

                        {fieldVis.columns ? (
                          <div className="builder-inspector__grid">
                            <Field label={tr(locale, 'Masaüstü', 'Desktop', 'Десктоп')}>
                              {(id) => (
                                <Select
                                  id={id}
                                  value={String(selectedEntry.block.columnsDesktop)}
                                  options={[1, 2, 3, 4].map((n) => ({
                                    value: String(n),
                                    label: `${n}`,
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
                                    label: `${n}`,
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
                                    label: `${n}`,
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

                        {selectedEntry.zone === 'main' ? (
                          <div
                            className="flex flex-col gap-3 pt-2"
                            style={{ borderTop: '1px solid var(--border)' }}
                          >
                            <span
                              style={{
                                fontSize: 'var(--fs-12)',
                                fontWeight: 700,
                                color: 'var(--text)',
                              }}
                            >
                              {tr(locale, 'Bölmə Stili', 'Section Style', 'Стиль секции')}
                            </span>

                            <div className="flex flex-col gap-1.5">
                              <span
                                style={{
                                  fontSize: 'var(--fs-11)',
                                  fontWeight: 600,
                                  color: 'var(--text-2)',
                                }}
                              >
                                {tr(locale, 'Rəng sxemi', 'Color scheme', 'Цветовая схема')}
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  className={cn(
                                    'flex items-center gap-2 px-2 py-1.5 rounded border text-[11px] font-medium text-left transition-colors',
                                    !selectedEntry.block.sectionStyle?.colorSchemeId &&
                                      'ring-2 ring-[var(--blue-600)]',
                                  )}
                                  style={{
                                    borderColor: 'var(--border)',
                                    background: 'var(--surface)',
                                    color: 'var(--text)',
                                  }}
                                  onClick={() => {
                                    const nextStyle = {
                                      ...(selectedEntry.block.sectionStyle ?? {}),
                                      colorSchemeId: undefined,
                                    };
                                    handleUpdateSelectedBlock({ sectionStyle: nextStyle });
                                  }}
                                >
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border shrink-0"
                                    style={{
                                      background: themeTokens.colors.background,
                                      borderColor: themeTokens.colors.primary,
                                    }}
                                  />
                                  <span className="truncate">
                                    {tr(locale, 'Varsayılan', 'Default', 'По умолчанию')}
                                  </span>
                                </button>
                                {colorSchemes.map((scheme) => {
                                  const active =
                                    selectedEntry.block.sectionStyle?.colorSchemeId === scheme.id;
                                  return (
                                    <button
                                      key={scheme.id}
                                      type="button"
                                      className={cn(
                                        'flex items-center gap-2 px-2 py-1.5 rounded border text-[11px] font-medium text-left transition-colors',
                                        active && 'ring-2 ring-[var(--blue-600)]',
                                      )}
                                      style={{
                                        borderColor: 'var(--border)',
                                        background: scheme.background,
                                        color: scheme.textPrimary,
                                      }}
                                      onClick={() => {
                                        handleUpdateSelectedBlock({
                                          sectionStyle: {
                                            ...(selectedEntry.block.sectionStyle ?? {}),
                                            colorSchemeId: scheme.id,
                                          },
                                        });
                                      }}
                                    >
                                      <span
                                        className="w-3.5 h-3.5 rounded-full border shrink-0"
                                        style={{
                                          background: scheme.primary,
                                          borderColor: scheme.border,
                                        }}
                                      />
                                      <span className="truncate">{scheme.name}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {(() => {
                              const currentStyle = selectedEntry.block.sectionStyle ?? {};
                              const colorFields: Array<{
                                key:
                                  | 'backgroundColor'
                                  | 'surfaceColor'
                                  | 'textColor'
                                  | 'accentColor'
                                  | 'borderColor';
                                label: string;
                                fallback: string;
                              }> = [
                                {
                                  key: 'backgroundColor',
                                  label: tr(locale, 'Fon', 'Background', 'Фон'),
                                  fallback: themeTokens.colors.background,
                                },
                                {
                                  key: 'surfaceColor',
                                  label: tr(locale, 'Kart / Səth', 'Card / Surface', 'Карточка / Поверхность'),
                                  fallback: themeTokens.colors.surface,
                                },
                                {
                                  key: 'textColor',
                                  label: tr(locale, 'Mətn', 'Text', 'Текст'),
                                  fallback: themeTokens.colors.textPrimary,
                                },
                                {
                                  key: 'accentColor',
                                  label: tr(locale, 'Düymə / Vurğu', 'Button / Accent', 'Кнопка / Акцент'),
                                  fallback: themeTokens.colors.primary,
                                },
                                {
                                  key: 'borderColor',
                                  label: tr(locale, 'Sərhəd', 'Border', 'Граница'),
                                  fallback: themeTokens.colors.border,
                                },
                              ];
                              const hasCustomColors = Boolean(
                                currentStyle.backgroundColor ||
                                  currentStyle.surfaceColor ||
                                  currentStyle.textColor ||
                                  currentStyle.accentColor ||
                                  currentStyle.borderColor ||
                                  currentStyle.backgroundGradient,
                              );
                              const toSafePickerHex = (val: string | null | undefined, fallback: string) => {
                                const trimmed = val?.trim() ?? '';
                                if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
                                if (/^#[0-9a-fA-F]{6}$/.test(fallback)) return fallback;
                                return '#000000';
                              };
                              return (
                                <div
                                  className="rounded-lg border p-2.5 flex flex-col gap-2.5"
                                  style={{
                                    borderColor: 'var(--border)',
                                    background: 'var(--surface-2, rgba(0, 0, 0, 0.02))',
                                  }}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      style={{
                                        fontSize: 'var(--fs-11)',
                                        fontWeight: 700,
                                        color: 'var(--text)',
                                      }}
                                    >
                                      {tr(
                                        locale,
                                        'Müstəqil Rənglər',
                                        'Independent Colors',
                                        'Независимые цвета',
                                      )}
                                    </span>
                                    {hasCustomColors ? (
                                      <button
                                        type="button"
                                        className="text-[10.5px] font-medium px-1.5 py-0.5 rounded border transition-colors hover:bg-[var(--surface)]"
                                        style={{
                                          borderColor: 'var(--border)',
                                          color: 'var(--text-2)',
                                          background: 'transparent',
                                          cursor: 'pointer',
                                        }}
                                        onClick={() =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...currentStyle,
                                              backgroundColor: null,
                                              surfaceColor: null,
                                              textColor: null,
                                              accentColor: null,
                                              borderColor: null,
                                              backgroundGradient: null,
                                            },
                                          })
                                        }
                                      >
                                        {tr(
                                          locale,
                                          'Fərdi rəngləri sıfırla',
                                          'Reset custom colors',
                                          'Сбросить свои цвета',
                                        )}
                                      </button>
                                    ) : null}
                                  </div>

                                  <div className="flex flex-col gap-1.5">
                                    {colorFields.map((cf) => {
                                      const rawVal = currentStyle[cf.key] ?? '';
                                      return (
                                        <div
                                          key={cf.key}
                                          className="flex items-center justify-between gap-2"
                                        >
                                          <span
                                            className="text-[11px] font-medium truncate"
                                            style={{ color: 'var(--text-2)' }}
                                          >
                                            {cf.label}
                                          </span>
                                          <div className="flex items-center gap-1.5 shrink-0">
                                            <input
                                              type="color"
                                              aria-label={cf.label}
                                              value={toSafePickerHex(rawVal, cf.fallback)}
                                              onChange={(e) =>
                                                handleUpdateSelectedBlock({
                                                  sectionStyle: {
                                                    ...currentStyle,
                                                    [cf.key]: e.target.value,
                                                  },
                                                })
                                              }
                                              className="w-6 h-6 p-0 rounded border cursor-pointer shrink-0"
                                              style={{ borderColor: 'var(--border)', background: 'transparent' }}
                                            />
                                            <input
                                              type="text"
                                              aria-label={`${cf.label} hex`}
                                              placeholder={cf.fallback}
                                              value={rawVal}
                                              onChange={(e) =>
                                                handleUpdateSelectedBlock({
                                                  sectionStyle: {
                                                    ...currentStyle,
                                                    [cf.key]: e.target.value || null,
                                                  },
                                                })
                                              }
                                              className="w-[84px] h-6 px-1.5 rounded border text-[11px] font-mono bg-[var(--surface)]"
                                              style={{
                                                borderColor: 'var(--border)',
                                                color: 'var(--text)',
                                              }}
                                            />
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  <div
                                    className="flex flex-col gap-1.5 pt-2"
                                    style={{ borderTop: '1px solid var(--border)' }}
                                  >
                                    <span
                                      style={{
                                        fontSize: 'var(--fs-11)',
                                        fontWeight: 600,
                                        color: 'var(--text-2)',
                                      }}
                                    >
                                      {tr(locale, 'Qradient Fon', 'Gradient Background', 'Градиентный фон')}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <label className="flex items-center gap-1 text-[10.5px]" style={{ color: 'var(--text-2)' }}>
                                        <input
                                          type="color"
                                          aria-label={tr(locale, '1-ci rəng', 'Color 1', 'Цвет 1')}
                                          value={gradColor1}
                                          onChange={(e) => setGradColor1(e.target.value)}
                                          className="w-6 h-6 p-0 rounded border cursor-pointer"
                                          style={{ borderColor: 'var(--border)', background: 'transparent' }}
                                        />
                                        <span>{tr(locale, '1-ci rəng', 'Color 1', 'Цвет 1')}</span>
                                      </label>
                                      <label className="flex items-center gap-1 text-[10.5px]" style={{ color: 'var(--text-2)' }}>
                                        <input
                                          type="color"
                                          aria-label={tr(locale, '2-ci rəng', 'Color 2', 'Цвет 2')}
                                          value={gradColor2}
                                          onChange={(e) => setGradColor2(e.target.value)}
                                          className="w-6 h-6 p-0 rounded border cursor-pointer"
                                          style={{ borderColor: 'var(--border)', background: 'transparent' }}
                                        />
                                        <span>{tr(locale, '2-ci rəng', 'Color 2', 'Цвет 2')}</span>
                                      </label>
                                      <button
                                        type="button"
                                        className="ml-auto px-2 h-6 rounded border text-[10.5px] font-semibold transition-colors"
                                        style={{
                                          borderColor: 'var(--border)',
                                          background: 'var(--surface)',
                                          color: 'var(--text)',
                                          cursor: 'pointer',
                                        }}
                                        onClick={() =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...currentStyle,
                                              backgroundGradient: `linear-gradient(135deg, ${gradColor1}, ${gradColor2})`,
                                            },
                                          })
                                        }
                                      >
                                        {tr(locale, 'Qradient tətbiq et', 'Apply gradient', 'Применить')}
                                      </button>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        aria-label={tr(locale, 'CSS qradient', 'CSS gradient', 'CSS градиент')}
                                        placeholder="linear-gradient(135deg, #0f172a, #1e3a8a)"
                                        value={currentStyle.backgroundGradient ?? ''}
                                        onChange={(e) =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...currentStyle,
                                              backgroundGradient: e.target.value || null,
                                            },
                                          })
                                        }
                                        className="flex-1 min-w-0 h-7 px-2 rounded border text-[11px] font-mono bg-[var(--surface)]"
                                        style={{
                                          borderColor: 'var(--border)',
                                          color: 'var(--text)',
                                        }}
                                      />
                                      {currentStyle.backgroundGradient ? (
                                        <button
                                          type="button"
                                          className="px-2 h-7 rounded border text-[10.5px] font-medium shrink-0"
                                          style={{
                                            borderColor: 'var(--border)',
                                            background: 'transparent',
                                            color: 'var(--text-2)',
                                            cursor: 'pointer',
                                          }}
                                          onClick={() =>
                                            handleUpdateSelectedBlock({
                                              sectionStyle: {
                                                ...currentStyle,
                                                backgroundGradient: null,
                                              },
                                            })
                                          }
                                        >
                                          {tr(locale, 'Təmizlə', 'Clear', 'Очистить')}
                                        </button>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}

                            <Field label={tr(locale, 'Bölmə eni', 'Section width', 'Ширина секции')}>
                              {(id) => (
                                <Select
                                  id={id}
                                  value={selectedEntry.block.sectionStyle?.width ?? 'boxed'}
                                  options={[
                                    {
                                      value: 'full',
                                      label: tr(locale, 'Tam en', 'Full width', 'Полная ширина'),
                                    },
                                    {
                                      value: 'boxed',
                                      label: tr(locale, 'Konteyner', 'Boxed', 'Контейнер'),
                                    },
                                    {
                                      value: 'narrow',
                                      label: tr(locale, 'Dar', 'Narrow', 'Узкая'),
                                    },
                                  ]}
                                  onChange={(e) =>
                                    handleUpdateSelectedBlock({
                                      sectionStyle: {
                                        ...(selectedEntry.block.sectionStyle ?? {}),
                                        width: e.target.value as 'full' | 'boxed' | 'narrow',
                                      },
                                    })
                                  }
                                />
                              )}
                            </Field>

                            <Field label={tr(locale, 'Şaquli boşluq', 'Vertical padding', 'Вертикальный отступ')}>
                              {(id) => (
                                <Select
                                  id={id}
                                  value={selectedEntry.block.sectionStyle?.paddingY ?? 'md'}
                                  options={[
                                    { value: 'none', label: tr(locale, 'Yox', 'None', 'Нет') },
                                    { value: 'sm', label: tr(locale, 'Kiçik', 'Small', 'Малый') },
                                    { value: 'md', label: tr(locale, 'Orta', 'Medium', 'Средний') },
                                    { value: 'lg', label: tr(locale, 'Böyük', 'Large', 'Большой') },
                                    { value: 'xl', label: tr(locale, 'Geniş', 'Extra large', 'Очень большой') },
                                  ]}
                                  onChange={(e) =>
                                    handleUpdateSelectedBlock({
                                      sectionStyle: {
                                        ...(selectedEntry.block.sectionStyle ?? {}),
                                        paddingY: e.target.value as 'none' | 'sm' | 'md' | 'lg' | 'xl',
                                      },
                                    })
                                  }
                                />
                              )}
                            </Field>

                            {selectedEntry.block.type === 'hero_banner' ? (
                              <div className="space-y-2">
                                <span className="block text-[12px] font-semibold text-[var(--text-1)]">
                                  {tr(locale, 'Hero Kompozisiyası', 'Hero Layout', 'Композиция Hero')}
                                </span>
                                <div className="grid grid-cols-2 gap-2">
                                  {[
                                    {
                                      id: 'split_classic',
                                      label: tr(locale, 'Klassik 50/50', 'Split 50/50', 'Классика 50/50'),
                                      wire: (
                                        <div className="grid grid-cols-2 gap-1 h-7">
                                          <div className="rounded-sm bg-current opacity-20" />
                                          <div className="rounded-sm bg-current opacity-40" />
                                        </div>
                                      ),
                                    },
                                    {
                                      id: 'marketplace_triad',
                                      label: tr(locale, 'Triad + Taymer', 'Triad + Deal', 'Триада + Таймер'),
                                      wire: (
                                        <div className="grid grid-cols-[1fr_2.2fr_1.1fr] gap-1 h-7">
                                          <div className="rounded-sm bg-current opacity-25" />
                                          <div className="rounded-sm bg-current opacity-45" />
                                          <div className="rounded-sm bg-current opacity-25" />
                                        </div>
                                      ),
                                    },
                                    {
                                      id: 'editorial_fullbleed',
                                      label: tr(locale, 'Tam ekran', 'Full-Bleed', 'Во всю ширину'),
                                      wire: (
                                        <div className="h-7 rounded-sm bg-current opacity-45 flex items-end p-1">
                                          <div className="h-1.5 w-8 rounded-full bg-white/80" />
                                        </div>
                                      ),
                                    },
                                    {
                                      id: 'promo_mosaic',
                                      label: tr(locale, 'Promo Mozaika', 'Promo Mosaic', 'Промо мозаика'),
                                      desc: tr(locale, 'Böyük slayd + 2 yan kart', 'Lead banner + 2 side cards', 'Главный баннер + 2 карточки'),
                                      wire: (
                                        <div className="grid grid-cols-[2fr_1fr] gap-1 h-7">
                                          <div className="rounded-sm bg-current opacity-45" />
                                          <div className="grid grid-rows-2 gap-0.5">
                                            <div className="rounded-sm bg-current opacity-25" />
                                            <div className="rounded-sm bg-current opacity-25" />
                                          </div>
                                        </div>
                                      ),
                                    },
                                    {
                                      id: 'split_magazine',
                                      label: tr(locale, 'Jurnal 45/55', 'Split Magazine', 'Журнал 45/55'),
                                      desc: tr(locale, 'Geniş mətn + editorial foto', 'Bold headline + editorial frame', 'Заголовок + журнальное фото'),
                                      wire: (
                                        <div className="grid grid-cols-[1fr_1.25fr] gap-1 h-7">
                                          <div className="flex flex-col justify-center gap-0.5 px-0.5">
                                            <div className="h-1.5 w-full rounded-full bg-current opacity-45" />
                                            <div className="h-1 w-3/4 rounded-full bg-current opacity-20" />
                                            <div className="h-1.5 w-1/2 rounded-sm bg-current opacity-35 mt-0.5" />
                                          </div>
                                          <div className="rounded-sm bg-current opacity-40" />
                                        </div>
                                      ),
                                    },
                                    {
                                      id: 'bento_showcase',
                                      label: tr(locale, 'Bento Vitrin', 'Bento Showcase', 'Бенто-витрина'),
                                      desc: tr(locale, 'Asimmetrik bento kart qutuları', 'Asymmetric showcase tile grid', 'Асимметричная сетка бенто-плиток'),
                                      wire: (
                                        <div className="grid grid-cols-[1.6fr_1fr] gap-1 h-7">
                                          <div className="rounded-sm bg-current opacity-45" />
                                          <div className="grid grid-cols-2 grid-rows-2 gap-0.5">
                                            <div className="rounded-sm bg-current opacity-30" />
                                            <div className="rounded-sm bg-current opacity-20" />
                                            <div className="col-span-2 rounded-sm bg-current opacity-30" />
                                          </div>
                                        </div>
                                      ),
                                    },
                                  ].map((opt) => {
                                    const active =
                                      (selectedEntry.block.variantStyle ?? 'split_classic') === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() =>
                                          updateZoneBlocks(selectedEntry.zone, (blocks) =>
                                            blocks.map((b) =>
                                              b.id === selectedEntry.block.id
                                                ? { ...b, variantStyle: opt.id }
                                                : b,
                                            ),
                                          )
                                        }
                                        className={`rounded-lg border p-2 text-left transition-colors ${
                                          active
                                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                                            : 'border-[var(--border)] bg-transparent text-[var(--text-2)] hover:border-blue-300'
                                        }`}
                                      >
                                        {opt.wire}
                                        <div className="mt-1.5 text-[11px] font-semibold truncate">
                                          {opt.label}
                                        </div>
                                        {'desc' in opt && opt.desc ? (
                                          <div className="mt-0.5 text-[9.5px] leading-tight opacity-75 line-clamp-2">
                                            {opt.desc}
                                          </div>
                                        ) : null}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : null}

                            {selectedEntry.block.type === 'category_bento' ? (
                              <div className="space-y-2">
                                <span className="block text-[12px] font-semibold text-[var(--text-1)]">
                                  {tr(locale, 'Kateqoriya görünüşü', 'Category style', 'Стиль категорий')}
                                </span>
                                <div className="grid grid-cols-3 gap-1.5">
                                  {[
                                    {
                                      id: 'bento_mosaic',
                                      label: tr(locale, 'Bento Mozaika', 'Bento Mosaic', 'Бенто-мозаика'),
                                      desc: tr(locale, 'Fərqli ölçülü kartlar', 'Varied feature tiles', 'Разновеликие плитки'),
                                      wire: (
                                        <div className="grid grid-cols-[1.4fr_1fr] gap-0.5 h-7">
                                          <div className="rounded-sm bg-current opacity-40" />
                                          <div className="grid grid-rows-2 gap-0.5">
                                            <div className="rounded-sm bg-current opacity-25" />
                                            <div className="rounded-sm bg-current opacity-30" />
                                          </div>
                                        </div>
                                      ),
                                    },
                                    {
                                      id: 'circle_strip',
                                      label: tr(locale, 'Dairəvi Zolaq', 'Circle Strip', 'Круглая лента'),
                                      desc: tr(locale, 'Sətirdə yumru ikonlar', 'Clean circular row', 'Ряд круглых иконок'),
                                      wire: (
                                        <div className="flex items-center justify-around gap-0.5 h-7">
                                          <div className="h-4 w-4 rounded-full bg-current opacity-35" />
                                          <div className="h-4 w-4 rounded-full bg-current opacity-25" />
                                          <div className="h-4 w-4 rounded-full bg-current opacity-35" />
                                        </div>
                                      ),
                                    },
                                    {
                                      id: 'editorial_cards',
                                      label: tr(locale, 'Editorial Kart', 'Editorial Cards', 'Карточки'),
                                      desc: tr(locale, 'Şaquli başlıqlı kartlar', 'Tall titled posters', 'Высокие карточки'),
                                      wire: (
                                        <div className="grid grid-cols-3 gap-0.5 h-7">
                                          <div className="rounded-sm bg-current opacity-35 flex items-end p-0.5">
                                            <div className="h-1 w-full rounded-full bg-white/75" />
                                          </div>
                                          <div className="rounded-sm bg-current opacity-25 flex items-end p-0.5">
                                            <div className="h-1 w-full rounded-full bg-white/75" />
                                          </div>
                                          <div className="rounded-sm bg-current opacity-35 flex items-end p-0.5">
                                            <div className="h-1 w-full rounded-full bg-white/75" />
                                          </div>
                                        </div>
                                      ),
                                    },
                                  ].map((opt) => {
                                    const active =
                                      (selectedEntry.block.variantStyle ?? 'bento_mosaic') === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() =>
                                          updateZoneBlocks(selectedEntry.zone, (blocks) =>
                                            blocks.map((b) =>
                                              b.id === selectedEntry.block.id
                                                ? { ...b, variantStyle: opt.id }
                                                : b,
                                            ),
                                          )
                                        }
                                        className={`rounded-lg border p-2 text-left transition-colors ${
                                          active
                                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                                            : 'border-[var(--border)] bg-transparent text-[var(--text-2)] hover:border-blue-300'
                                        }`}
                                      >
                                        {opt.wire}
                                        <div className="mt-1.5 text-[10px] font-semibold leading-tight">
                                          {opt.label}
                                        </div>
                                        <div className="mt-0.5 text-[9.5px] leading-tight opacity-75 line-clamp-2">
                                          {opt.desc}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : null}

                            {(selectedEntry.block.type === 'hero_banner' ||
                              selectedEntry.block.type === 'hero_slider' ||
                              selectedEntry.block.type === 'video_hero' ||
                              selectedEntry.block.type === 'promo_split') ? (
                              <div className="builder-dim-control">
                                <div className="builder-dim-control__head">
                                  <span className="builder-dim-control__label">
                                    {tr(locale, 'Overlay tündlüyü', 'Overlay darkness', 'Затемнение оверлея')}
                                  </span>
                                  <span className="builder-dim-unit tabular">
                                    {Math.round(
                                      ((selectedEntry.block.sectionStyle?.overlayOpacity ?? 0) > 1
                                        ? selectedEntry.block.sectionStyle!.overlayOpacity!
                                        : (selectedEntry.block.sectionStyle?.overlayOpacity ?? 0) * 100),
                                    )}
                                    %
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={90}
                                  step={5}
                                  value={Math.round(
                                    ((selectedEntry.block.sectionStyle?.overlayOpacity ?? 0) > 1
                                      ? selectedEntry.block.sectionStyle!.overlayOpacity!
                                      : (selectedEntry.block.sectionStyle?.overlayOpacity ?? 0) * 100),
                                  )}
                                  className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)]"
                                  aria-label={tr(locale, 'Overlay tündlüyü', 'Overlay darkness', 'Затемнение оверлея')}
                                  onChange={(e) =>
                                    handleUpdateSelectedBlock({
                                      sectionStyle: {
                                        ...(selectedEntry.block.sectionStyle ?? {}),
                                        overlayOpacity: Math.round(Number(e.target.value)),
                                      },
                                    })
                                  }
                                />
                              </div>
                            ) : null}

                            <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
                                {tr(locale, 'Fon Pattern & SVG Keçidlər', 'Background Pattern & SVG Dividers', 'Фон и SVG-разделители')}
                              </span>
                              <Field label={tr(locale, 'Fon Pattern', 'Background pattern', 'Фоновый узор')}>
                                {(id) => (
                                  <select
                                    id={id}
                                    className="w-full h-9 px-2.5 rounded-md border text-[13px] bg-transparent"
                                    value={selectedEntry.block.sectionStyle?.backgroundPattern ?? 'none'}
                                    onChange={(e) =>
                                      handleUpdateSelectedBlock({
                                        sectionStyle: {
                                          ...(selectedEntry.block.sectionStyle ?? {}),
                                          backgroundPattern: e.target.value as 'none' | 'mesh_glow' | 'dots' | 'grid_subtle',
                                        },
                                      })
                                    }
                                  >
                                    <option value="none">{tr(locale, 'Yoxdur', 'None', 'Нет')}</option>
                                    <option value="mesh_glow">{tr(locale, 'Mesh Glow (Gradient)', 'Mesh Glow', 'Свечение Mesh')}</option>
                                    <option value="dots">{tr(locale, 'Nöqtəli (Dots)', 'Dots', 'Точки')}</option>
                                    <option value="grid_subtle">{tr(locale, 'Zərif Tor (Grid)', 'Subtle Grid', 'Тонкая сетка')}</option>
                                  </select>
                                )}
                              </Field>
                              <div className="space-y-2.5">
                                <DividerPickerField
                                  label={tr(locale, 'Üst keçid / xətt (API)', 'Top divider (API)', 'Верхний разделитель (API)')}
                                  value={selectedEntry.block.sectionStyle?.dividerTop}
                                  color={selectedEntry.block.sectionStyle?.dividerTopColor}
                                  locale={locale}
                                  onChange={(nextId) =>
                                    handleUpdateSelectedBlock({
                                      sectionStyle: {
                                        ...(selectedEntry.block.sectionStyle ?? {}),
                                        dividerTop: nextId,
                                      },
                                    })
                                  }
                                />
                                {selectedEntry.block.sectionStyle?.dividerTop &&
                                selectedEntry.block.sectionStyle.dividerTop !== 'none' ? (
                                  <ColorField
                                    label={tr(locale, 'Üst keçid rəngi', 'Top divider color', 'Цвет верхнего разделителя')}
                                    value={selectedEntry.block.sectionStyle?.dividerTopColor ?? ''}
                                    onChange={(val) =>
                                      handleUpdateSelectedBlock({
                                        sectionStyle: {
                                          ...(selectedEntry.block.sectionStyle ?? {}),
                                          dividerTopColor: val || null,
                                        },
                                      })
                                    }
                                  />
                                ) : null}
                                <DividerPickerField
                                  label={tr(locale, 'Alt keçid / xətt (API)', 'Bottom divider (API)', 'Нижний разделитель (API)')}
                                  value={selectedEntry.block.sectionStyle?.dividerBottom}
                                  color={selectedEntry.block.sectionStyle?.dividerBottomColor}
                                  locale={locale}
                                  onChange={(nextId) =>
                                    handleUpdateSelectedBlock({
                                      sectionStyle: {
                                        ...(selectedEntry.block.sectionStyle ?? {}),
                                        dividerBottom: nextId,
                                      },
                                    })
                                  }
                                />
                                {selectedEntry.block.sectionStyle?.dividerBottom &&
                                selectedEntry.block.sectionStyle.dividerBottom !== 'none' ? (
                                  <ColorField
                                    label={tr(locale, 'Alt keçid rəngi', 'Bottom divider color', 'Цвет нижнего разделителя')}
                                    value={selectedEntry.block.sectionStyle?.dividerBottomColor ?? ''}
                                    onChange={(val) =>
                                      handleUpdateSelectedBlock({
                                        sectionStyle: {
                                          ...(selectedEntry.block.sectionStyle ?? {}),
                                          dividerBottomColor: val || null,
                                        },
                                      })
                                    }
                                  />
                                ) : null}
                                <div className="grid grid-cols-2 gap-2">
                                  <Field label={`${tr(locale, 'Keçid hündürlüyü', 'Divider height', 'Высота')} (${selectedEntry.block.sectionStyle?.dividerHeightPx ?? 40}px)`}>
                                    {(id) => (
                                      <input
                                        id={id}
                                        type="range"
                                        min={4}
                                        max={120}
                                        step={2}
                                        value={selectedEntry.block.sectionStyle?.dividerHeightPx ?? 40}
                                        className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                                        onChange={(e) =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...(selectedEntry.block.sectionStyle ?? {}),
                                              dividerHeightPx: Number(e.target.value),
                                            },
                                          })
                                        }
                                      />
                                    )}
                                  </Field>
                                  <Field label={`${tr(locale, 'Xətt qalınlığı', 'Stroke width', 'Толщина')} (${selectedEntry.block.sectionStyle?.dividerStrokeWidth ?? 2}px)`}>
                                    {(id) => (
                                      <input
                                        id={id}
                                        type="range"
                                        min={1}
                                        max={8}
                                        step={1}
                                        value={selectedEntry.block.sectionStyle?.dividerStrokeWidth ?? 2}
                                        className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                                        onChange={(e) =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...(selectedEntry.block.sectionStyle ?? {}),
                                              dividerStrokeWidth: Number(e.target.value),
                                            },
                                          })
                                        }
                                      />
                                    )}
                                  </Field>
                                </div>
                              </div>

                              <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
                                  {tr(locale, 'Müstəqil Boşluq və Çərçivə', 'Independent Spacing & Border', 'Отступы и рамка')}
                                </span>
                                <Field label={`${tr(locale, 'Şaquli boşluq', 'Custom Padding Y', 'Отступ Y')} (${selectedEntry.block.sectionStyle?.paddingYCustomPx ?? 0}px)`}>
                                  {(id) => (
                                    <input
                                      id={id}
                                      type="range"
                                      min={0}
                                      max={160}
                                      step={4}
                                      value={selectedEntry.block.sectionStyle?.paddingYCustomPx ?? 0}
                                      className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-1"
                                      onChange={(e) =>
                                        handleUpdateSelectedBlock({
                                          sectionStyle: {
                                            ...(selectedEntry.block.sectionStyle ?? {}),
                                            paddingYCustomPx: Number(e.target.value) === 0 ? null : Number(e.target.value),
                                          },
                                        })
                                      }
                                    />
                                  )}
                                </Field>
                                <div className="grid grid-cols-2 gap-2">
                                  <Field label={tr(locale, 'Çərçivə stili', 'Border style', 'Стиль рамки')}>
                                    {(id) => (
                                      <select
                                        id={id}
                                        className="w-full h-9 px-2 rounded-md border text-[13px] bg-transparent"
                                        value={selectedEntry.block.sectionStyle?.borderStyle ?? 'none'}
                                        onChange={(e) =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...(selectedEntry.block.sectionStyle ?? {}),
                                              borderStyle: e.target.value as 'none' | 'solid' | 'dashed' | 'dotted' | 'double',
                                            },
                                          })
                                        }
                                      >
                                        <option value="none">{tr(locale, 'Yox', 'None', 'Нет')}</option>
                                        <option value="solid">{tr(locale, 'Bütöv', 'Solid', 'Сплошная')}</option>
                                        <option value="dashed">{tr(locale, 'Qırıq', 'Dashed', 'Пунктир')}</option>
                                        <option value="dotted">{tr(locale, 'Nöqtəli', 'Dotted', 'Точечная')}</option>
                                        <option value="double">{tr(locale, 'Cüt', 'Double', 'Двойная')}</option>
                                      </select>
                                    )}
                                  </Field>
                                  <Field label={tr(locale, 'Kölgə', 'Shadow', 'Тень')}>
                                    {(id) => (
                                      <select
                                        id={id}
                                        className="w-full h-9 px-2 rounded-md border text-[13px] bg-transparent"
                                        value={selectedEntry.block.sectionStyle?.shadowPreset ?? ''}
                                        onChange={(e) =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...(selectedEntry.block.sectionStyle ?? {}),
                                              shadowPreset: (e.target.value || null) as 'none' | 'soft' | 'medium' | 'hard' | null,
                                            },
                                          })
                                        }
                                      >
                                        <option value="">{tr(locale, 'Temadan al', 'Inherit', 'Из темы')}</option>
                                        <option value="none">{tr(locale, 'Yox', 'None', 'Нет')}</option>
                                        <option value="soft">{tr(locale, 'Yumşaq', 'Soft', 'Мягкая')}</option>
                                        <option value="medium">{tr(locale, 'Orta', 'Medium', 'Средняя')}</option>
                                        <option value="hard">{tr(locale, 'Sərt', 'Hard', 'Жесткая')}</option>
                                      </select>
                                    )}
                                  </Field>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <Field label={`${tr(locale, 'Çərçivə qalınlığı', 'Border width', 'Толщина')} (${selectedEntry.block.sectionStyle?.borderWidthPx ?? 0}px)`}>
                                    {(id) => (
                                      <input
                                        id={id}
                                        type="range"
                                        min={0}
                                        max={8}
                                        step={1}
                                        value={selectedEntry.block.sectionStyle?.borderWidthPx ?? 0}
                                        className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                                        onChange={(e) =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...(selectedEntry.block.sectionStyle ?? {}),
                                              borderWidthPx: Number(e.target.value),
                                            },
                                          })
                                        }
                                      />
                                    )}
                                  </Field>
                                  <Field label={`${tr(locale, 'Künc radiusu', 'Border radius', 'Скругление')} (${selectedEntry.block.sectionStyle?.borderRadiusPx ?? 0}px)`}>
                                    {(id) => (
                                      <input
                                        id={id}
                                        type="range"
                                        min={0}
                                        max={48}
                                        step={2}
                                        value={selectedEntry.block.sectionStyle?.borderRadiusPx ?? 0}
                                        className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                                        onChange={(e) =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...(selectedEntry.block.sectionStyle ?? {}),
                                              borderRadiusPx: Number(e.target.value),
                                            },
                                          })
                                        }
                                      />
                                    )}
                                  </Field>
                                </div>
                              </div>

                              <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
                                  {tr(locale, 'Müstəqil Şrift (Tipoqrafiya)', 'Independent Typography', 'Независимые шрифты')}
                                </span>
                                <div className="grid grid-cols-2 gap-2">
                                  <Field label={tr(locale, 'Başlıq şrifti', 'Heading font', 'Шрифт заголовка')}>
                                    {(id) => (
                                      <select
                                        id={id}
                                        className="w-full h-9 px-2 rounded-md border text-[13px] bg-transparent"
                                        value={selectedEntry.block.sectionStyle?.headingFont ?? ''}
                                        onChange={(e) =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...(selectedEntry.block.sectionStyle ?? {}),
                                              headingFont: e.target.value || null,
                                            },
                                          })
                                        }
                                      >
                                        <option value="">{tr(locale, 'Temadan al', 'Inherit', 'Из темы')}</option>
                                        {ALLOWED_THEME_FONTS.map((f) => (
                                          <option key={f} value={f}>{f}</option>
                                        ))}
                                      </select>
                                    )}
                                  </Field>
                                  <Field label={tr(locale, 'Mətn şrifti', 'Body font', 'Шрифт текста')}>
                                    {(id) => (
                                      <select
                                        id={id}
                                        className="w-full h-9 px-2 rounded-md border text-[13px] bg-transparent"
                                        value={selectedEntry.block.sectionStyle?.bodyFont ?? ''}
                                        onChange={(e) =>
                                          handleUpdateSelectedBlock({
                                            sectionStyle: {
                                              ...(selectedEntry.block.sectionStyle ?? {}),
                                              bodyFont: e.target.value || null,
                                            },
                                          })
                                        }
                                      >
                                        <option value="">{tr(locale, 'Temadan al', 'Inherit', 'Из темы')}</option>
                                        {ALLOWED_THEME_FONTS.map((f) => (
                                          <option key={f} value={f}>{f}</option>
                                        ))}
                                      </select>
                                    )}
                                  </Field>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
                                {tr(locale, 'Bölmə Arxa Fon Şəkli / Videosu', 'Section Background Media', 'Фоновое медиа секции')}
                              </span>
                              <BuilderImageUploadField
                                tenantId={tenantId ?? ''}
                                label={tr(locale, 'Arxa fon şəkli', 'Background image', 'Фоновое изображение')}
                                value={selectedEntry.block.sectionStyle?.backgroundImageUrl}
                                locale={locale}
                                onChange={(url) =>
                                  handleUpdateSelectedBlock({
                                    sectionStyle: {
                                      ...(selectedEntry.block.sectionStyle ?? {}),
                                      backgroundImageUrl: url,
                                    },
                                  })
                                }
                              />
                              <StockVideoPickerField
                                label={tr(locale, 'Arxa fon videosu (MP4)', 'Background video (MP4)', 'Фоновое видео (MP4)')}
                                value={selectedEntry.block.sectionStyle?.backgroundVideoUrl}
                                locale={locale}
                                onChange={(url) =>
                                  handleUpdateSelectedBlock({
                                    sectionStyle: {
                                      ...(selectedEntry.block.sectionStyle ?? {}),
                                      backgroundVideoUrl: url,
                                    },
                                  })
                                }
                              />
                            </div>
                          </div>
                        ) : null}

                        {!fieldVis.variantStyle &&
                        !fieldVis.columns &&
                        selectedEntry.zone !== 'main' &&
                        !(selectedEntry.zone === 'header' && selectedEntry.subZone) ? (
                          <p className="text-[12px]" style={{ color: 'var(--text-2)', margin: 0 }}>
                            {tr(
                              locale,
                              'Bu blok üçün əlavə dizayn ayarı yoxdur. Ümumi ölçüləri sol paneldən tənzimləyə bilərsiniz.',
                              'No extra design options for this block. Adjust overall dimensions in the left panel.',
                              'Для этого блока нет дополнительных настроек дизайна. Общие размеры можно изменить слева.',
                            )}
                          </p>
                        ) : null}
                      </div>
                    );
                  }

                  return (
                    <div className="builder-options-stack flex-1">
                      <Switch
                        checked={selectedEntry.block.enabled}
                        onChange={(checked) => handleUpdateSelectedBlock({ enabled: checked })}
                        label={tr(locale, 'Görünür', 'Visible', 'Видим')}
                      />

                      <Switch
                        checked={selectedEntry.block.visibleDesktop}
                        onChange={(checked) =>
                          handleUpdateSelectedBlock({ visibleDesktop: checked })
                        }
                        label={tr(locale, 'Masaüstündə göstər', 'Show on desktop', 'Показывать на десктопе')}
                      />
                      <Switch
                        checked={selectedEntry.block.visibleMobile}
                        onChange={(checked) =>
                          handleUpdateSelectedBlock({ visibleMobile: checked })
                        }
                        label={tr(locale, 'Mobildə göstər', 'Show on mobile', 'Показывать на мобильных')}
                      />

                      {fieldVis.thresholdAmount ? (
                        <Field
                          label={tr(
                            locale,
                            'Pulsuz çatdırılma hədəfi (AZN)',
                            'Free shipping threshold (AZN)',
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

                      {selectedCatalog?.required ? (
                        <div className="builder-required-note">
                          <Lock size={14} aria-hidden />
                          <span>
                            {tr(
                              locale,
                              'Əsas blok silinə bilməz',
                              'Core block cannot be deleted',
                              'Обязательный блок нельзя удалить',
                            )}
                          </span>
                        </div>
                      ) : null}

                      <div className="builder-inspector-danger">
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
                            ? tr(locale, 'Əsas blok kilidlidir', 'Core block locked', 'Обязательный блок')
                            : tr(locale, 'Bloku sil', 'Delete block', 'Удалить блок')}
                        </Button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </>
          ) : (
            <div className="builder-inspector-body">
              {renderZoneSettingsContent()}
            </div>
          )}
        </aside>
      </div>

      <Modal
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        size="md"
        title={tr(locale, 'Blok əlavə et', 'Add block', 'Добавить блок')}
        description={targetZoneHint}
      >
        {activeZone === 'header' ? (
          <div className="builder-catalog-subzones" role="group">
            {HEADER_SUBZONES.map((sz) => (
              <button
                key={sz.key}
                type="button"
                className={cn(
                  'builder-slot-chip',
                  targetHeaderSubZone === sz.key && 'is-current',
                )}
                onClick={() => setTargetHeaderSubZone(sz.key)}
              >
                {sz[locale]}
              </button>
            ))}
          </div>
        ) : null}

        <div className="builder-catalog-grid">
          {allowedZoneTypes.map((type) => {
            const meta = getCatalogMeta(type);
            const alreadyExists = activeZoneBlocks.some((b) => b.type === type);
            const isDisabled = Boolean(meta?.singleton && alreadyExists);

            return (
              <button
                key={type}
                type="button"
                className="builder-catalog-card"
                disabled={isDisabled}
                onClick={() => handleAddBlock(type)}
              >
                <span className="builder-catalog-card__icon">{getBlockIcon(type, 18)}</span>
                <span className="builder-catalog-card__body">
                  <span className="builder-catalog-card__title">
                    {meta ? meta[locale].title : type}
                  </span>
                  <span className="builder-catalog-card__desc">
                    {meta ? meta[locale].description : ''}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
