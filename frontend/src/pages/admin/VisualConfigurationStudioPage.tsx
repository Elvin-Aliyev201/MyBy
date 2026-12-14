import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Blocks,
  CheckCircle2,
  ChevronDown,
  Code2,
  ExternalLink,
  FileCode2,
  LayoutGrid,
  Lightbulb,
  Link2,
  Megaphone,
  MoreHorizontal,
  Pencil,
  Plus,
  Rocket,
  Save,
  Search,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { configApi } from '@/api/configApi';
import { tr, useTranslation } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';
import { getErrorGuidance, getErrorHelpLabels } from '@/i18n/errorHelp';
import { VERTICAL_PRESETS } from '@/data/verticalPresets';
import { DEFAULT_THEME } from '@/lib/themeTokens';
import { cn } from '@/lib/cn';
import { SlotPlacementPreview } from '@/components/studio/SlotPlacementPreview';
import { ThemeEditorSection } from '@/components/studio/ThemeEditorSection';
import { SemanticBuilderSection } from '@/components/studio/builder/SemanticBuilderSection';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Switch } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Menu } from '@/components/ui/Menu';
import { Modal } from '@/components/ui/Modal';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  configStatusLabel,
  extractProblemMessage,
  extractProblemValidationErrors,
  formatDateTime,
  safeParseJson,
  tenantStatusLabel,
  type ProblemValidationError,
} from '@/lib/format';
import {
  ConfigVersionStatus,
  type AttributeDefinitionConfig,
  type BannerWidgetConfig,
  type ConfigAttributeDataType,
  type ConfigFilterType,
  type ConfigMatchStrategy,
  type ConfigPlacementSlot,
  type ConfigValidationErrorItem,
  type FilterWidgetConfig,
  type ModulesConfig,
  type NavigationItemConfig,
  type NavigationTargetType,
  type SearchWidgetConfig,
  type StoreConfigDocument,
  type StoreConfigVersionResponse,
  type TenantResponse,
} from '@/types/api';

function buildEmptyConfig(storeId: string, locale: Locale = 'az'): StoreConfigDocument {
  return {
    schemaVersion: '1.0',
    storeId,
    theme: structuredClone(DEFAULT_THEME),
    modules: {
      products: true,
      categories: true,
      brands: false,
      attributes: true,
      filters: true,
      search: true,
      cart: true,
      orders: true,
      banners: false,
      wishlist: false,
      compare: false,
      reviews: false,
      coupons: false,
      shipping: false,
      variants: false,
      customers: false,
      support: false,
    },
    attributes: [],
    filters: [],
    search: [
      {
        id: 'main-search',
        displayName: tr(locale, 'Kataloq Axtarışı', 'Catalog Search', 'Поиск по каталогу'),
        placeholder: tr(locale, 'Məhsul axtar...', 'Search products...', 'Поиск товаров...'),
        builtInFields: ['title', 'sku', 'description'],
        targetAttributes: [],
        placementSlot: 'header',
        matchStrategy: 'contains',
        minChars: 2,
        sortOrder: 1,
        enabled: true,
      },
    ],
    navigation: [
      {
        id: 'nav-home',
        label: tr(locale, 'Ana Səhifə', 'Home', 'Главная'),
        targetType: 'home',
        targetValue: '',
        placementSlot: 'header',
        sortOrder: 1,
        enabled: true,
      },
      {
        id: 'nav-track',
        label: tr(locale, 'Sifarişi İzlə', 'Track Order', 'Отследить заказ'),
        targetType: 'track_order',
        targetValue: '',
        placementSlot: 'header',
        sortOrder: 2,
        enabled: true,
      },
    ],
    banners: [],
    shippingMethods: [],
    support: {
      whatsAppPhone: '+994 55 892 32 81',
      supportPhone: '+994 55 892 32 81',
      workingHours: tr(
        locale,
        'Hər gün 09:00 – 21:00',
        'Daily 09:00 – 21:00',
        'Ежедневно 09:00 – 21:00',
      ),
      faqs: [],
    },
    layout: {
      activeSlots: ['header', 'left_sidebar', 'above_product_grid'],
      slotTitles: {
        left_sidebar: tr(locale, 'Filtrlər', 'Filters', 'Фильтры'),
      },
    },
  };
}

const MODULE_ITEMS: { key: keyof ModulesConfig; label: string }[] = [
  { key: 'products', label: 'Products' },
  { key: 'categories', label: 'Categories' },
  { key: 'attributes', label: 'Attributes' },
  { key: 'filters', label: 'Filter Widgets' },
  { key: 'search', label: 'Search' },
  { key: 'cart', label: 'Cart' },
  { key: 'orders', label: 'Orders' },
  { key: 'brands', label: 'Brands' },
  { key: 'banners', label: 'Banners' },
  { key: 'wishlist', label: 'Wishlist' },
  { key: 'compare', label: 'Compare' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'coupons', label: 'Coupons' },
  { key: 'shipping', label: 'Shipping' },
  { key: 'variants', label: 'Product Variants' },
  { key: 'customers', label: 'Customer Accounts' },
  { key: 'support', label: 'Support & FAQ' },
];

type StudioSection = 'builder' | 'layout' | 'theme' | 'modules' | 'attributes' | 'engine' | 'versions';

const MODULE_GROUPS: {
  id: string;
  titleAz: string;
  titleEn: string;
  titleRu: string;
  descAz: string;
  descEn: string;
  descRu: string;
  keys: (keyof ModulesConfig)[];
}[] = [
  {
    id: 'core',
    titleAz: 'Əsas Ticarət',
    titleEn: 'Core Commerce',
    titleRu: 'Базовая торговля',
    descAz: 'Məhsul kataloqu, kateqoriyalar, brendlər, səbət və sifariş axını.',
    descEn: 'Product catalog, categories, brands, cart, and checkout flow.',
    descRu: 'Каталог товаров, категории, бренды, корзина и оформление заказов.',
    keys: ['products', 'categories', 'brands', 'cart', 'orders'],
  },
  {
    id: 'discovery',
    titleAz: 'Kəşf & Dizayn',
    titleEn: 'Discovery & Layout',
    titleRu: 'Поиск и витрина',
    descAz: 'Dinamik atribut sxemi, filtr vidjetləri, axtarış və reklam bannerləri.',
    descEn: 'Dynamic attribute schema, filter widgets, search, and promotional banners.',
    descRu: 'Схема динамических атрибутов, фильтры, поиск и промо-баннеры.',
    keys: ['attributes', 'filters', 'search', 'banners'],
  },
  {
    id: 'conversion',
    titleAz: 'Konversiya & Marketinq',
    titleEn: 'Conversion & Marketing',
    titleRu: 'Конверсия и маркетинг',
    descAz: 'Məhsul variantları, seçilmişlər, müqayisə, rəylər və promo kuponlar.',
    descEn: 'Product variants, wishlist, compare, reviews, and promo coupons.',
    descRu: 'Варианты товаров, избранное, сравнение, отзывы и промокоды.',
    keys: ['variants', 'wishlist', 'compare', 'reviews', 'coupons'],
  },
  {
    id: 'operations',
    titleAz: 'Əməliyyat & Dəstək',
    titleEn: 'Operations & Support',
    titleRu: 'Доставка и поддержка',
    descAz: 'Çatdırılma tarifləri, müştəri kabineti və WhatsApp / FAQ dəstəyi.',
    descEn: 'Shipping rates, customer accounts, and WhatsApp / FAQ support.',
    descRu: 'Тарифы доставки, кабинет клиента и поддержка через WhatsApp / FAQ.',
    keys: ['shipping', 'customers', 'support'],
  },
];

const VERTICAL_PRESET_RU: Record<
  string,
  { name: string; description: string; strategyLabel: string }
> = {
  electronics: {
    name: 'Электроника и технологии',
    description:
      'Технический каталог со слайдером объёма RAM, фильтрами SSD, цветами корпуса и быстрой доставкой.',
    strategyLabel: 'Левая панель + Верхняя полоса',
  },
  fashion: {
    name: 'Одежда и мода',
    description:
      'Витрина одежды с фильтрами по размеру, палитре цветов, материалу, сезону и экспресс-доставке.',
    strategyLabel: 'Верхняя полоса + Заголовок категории + Правая панель',
  },
  barber: {
    name: 'Барбершоп и мужской уход',
    description:
      'Каталог мужского ухода с фильтрами по типу волос, фиксации, финишу, аромату и объёму.',
    strategyLabel: 'Левая панель + Верхняя полоса',
  },
  cosmetics: {
    name: 'Косметика и парфюмерия',
    description:
      'Бьюти-витрина с фильтрами по типу кожи, объёму (мл), уровню защиты SPF и органическому составу.',
    strategyLabel: 'Верхняя полоса + Левая панель',
  },
  furniture: {
    name: 'Мебель и интерьер',
    description:
      'Каталог мебели с диапазоном ширины (см), выбором материалов, цветовой палитрой и сборкой.',
    strategyLabel: 'Правая панель + Верхняя полоса',
  },
};

const DATA_TYPE_OPTIONS: { value: ConfigAttributeDataType; label: string }[] = [
  { value: 'select', label: 'select' },
  { value: 'multi-select', label: 'multi-select' },
  { value: 'range', label: 'range' },
  { value: 'boolean', label: 'boolean' },
  { value: 'text', label: 'text' },
];

const FILTER_TYPE_OPTIONS: { value: ConfigFilterType; label: string }[] = [
  { value: 'checkbox', label: 'checkbox' },
  { value: 'radio', label: 'radio' },
  { value: 'dropdown', label: 'dropdown' },
  { value: 'range_slider', label: 'range_slider' },
  { value: 'toggle', label: 'toggle' },
  { value: 'color_swatch', label: 'color_swatch' },
  { value: 'pill_select', label: 'pill_select' },
];

const PLACEMENT_SLOTS: ConfigPlacementSlot[] = [
  'header',
  'top_bar',
  'left_sidebar',
  'right_sidebar',
  'category_header',
  'above_product_grid',
];

const COMPATIBLE_FILTER_TYPES: Record<string, ConfigFilterType[]> = {
  range: ['range_slider'],
  category: ['checkbox', 'radio', 'dropdown', 'pill_select'],
  select: ['checkbox', 'radio', 'dropdown', 'pill_select', 'color_swatch'],
  'multi-select': ['checkbox', 'dropdown', 'pill_select', 'color_swatch'],
  boolean: ['radio', 'toggle'],
  text: [],
};

function resolveTargetDataType(
  attrKey: string,
  attributes: AttributeDefinitionConfig[],
): string | null {
  if (attrKey === 'built_in:price') return 'range';
  if (attrKey === 'built_in:category') return 'category';
  return attributes.find((a) => a.key === attrKey)?.dataType ?? null;
}

function getCompatibleFilterTypes(
  attrKey: string,
  slotAllowedMap: string[] | undefined,
  attributes: AttributeDefinitionConfig[],
): ConfigFilterType[] {
  const slotFilters = FILTER_TYPE_OPTIONS.map((o) => o.value).filter(
    (ft) => !slotAllowedMap || slotAllowedMap.includes(ft),
  );
  const dataType = resolveTargetDataType(attrKey, attributes);
  if (!dataType) return slotFilters;
  const byType = COMPATIBLE_FILTER_TYPES[dataType] ?? [];
  return slotFilters.filter((ft) => byType.includes(ft));
}

function extractValidationCode(
  err: ProblemValidationError | ConfigValidationErrorItem,
): string {
  if ('code' in err && err.code) return err.code;
  if ('Code' in err && err.Code) return err.Code;
  return 'VAL-ERR';
}

function resolveValidationTargetSection(code: string): StudioSection {
  if (code.startsWith('VAL-THM-')) return 'theme';
  if (code.startsWith('VAL-SEM-')) return 'builder';
  if (code.startsWith('VAL-MOD-')) return 'modules';
  if (code.startsWith('VAL-ATTR-')) return 'attributes';
  if (
    code.startsWith('VAL-FLT-') ||
    code.startsWith('VAL-SRC-') ||
    code.startsWith('VAL-SLT-') ||
    code.startsWith('VAL-BNR-')
  ) {
    return 'layout';
  }
  return 'versions';
}

export function VisualConfigurationStudioPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const helpLabels = getErrorHelpLabels(locale);
  const studioHeadRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = studioHeadRef.current;
    if (!node) return;
    const root = document.documentElement;
    const sync = () => root.style.setProperty('--studio-head-h', `${node.offsetHeight}px`);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--studio-head-h');
    };
  }, []);

  const rawSectionParam = searchParams.get('section');
  const activeSection: StudioSection =
    rawSectionParam === 'layout' ||
    rawSectionParam === 'builder' ||
    rawSectionParam === 'theme' ||
    rawSectionParam === 'modules' ||
    rawSectionParam === 'attributes' ||
    rawSectionParam === 'engine' ||
    rawSectionParam === 'versions'
      ? rawSectionParam
      : 'builder';

  const [doc, setDoc] = useState<StoreConfigDocument>(() =>
    buildEmptyConfig(tenantId ?? '', locale),
  );
  const [selectedVersion, setSelectedVersion] =
    useState<StoreConfigVersionResponse | null>(null);
  const [rawJson, setRawJson] = useState('');
  const [rawJsonDirty, setRawJsonDirty] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [pendingDiscardAction, setPendingDiscardAction] = useState<(() => void) | null>(null);
  const lastHydratedTenantRef = useRef<string | null>(null);
  const rawJsonRef = useRef<HTMLTextAreaElement | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [valPulse, setValPulse] = useState(false);
  const [liveValidationErrors, setLiveValidationErrors] = useState<ProblemValidationError[]>([]);

  useEffect(() => {
    if (!isDirty && !rawJsonDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, rawJsonDirty]);

  function slotTitle(slotKey: string): string {
    return t.slots[slotKey as ConfigPlacementSlot]?.title ?? slotKey;
  }

  function runWithDiscardGuard(action: () => void) {
    if (isDirty || rawJsonDirty) {
      setPendingDiscardAction(() => action);
      return;
    }
    action();
  }
  const [hoveredSlot, setHoveredSlot] = useState<ConfigPlacementSlot | null>(null);
  const [presetModalOpen, setPresetModalOpen] = useState(false);

  const [attrModalOpen, setAttrModalOpen] = useState(false);
  const [newAttrKey, setNewAttrKey] = useState('');
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrType, setNewAttrType] = useState<ConfigAttributeDataType>('select');
  const [newAttrUnit, setNewAttrUnit] = useState('');
  const [newAttrOptionsRaw, setNewAttrOptionsRaw] = useState(() =>
    tr(
      locale,
      's:Kiçik, m:Orta, l:Böyük',
      's:Small, m:Medium, l:Large',
      's:Малый, m:Средний, l:Большой',
    ),
  );
  const [newAttrMin, setNewAttrMin] = useState(0);
  const [newAttrMax, setNewAttrMax] = useState(100);
  const [newAttrStep, setNewAttrStep] = useState(1);

  const [widgetModalSlot, setWidgetModalSlot] = useState<ConfigPlacementSlot | null>(null);
  const [editingNavId, setEditingNavId] = useState<string | null>(null);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [widgetKind, setWidgetKind] = useState<'filter' | 'search' | 'nav' | 'banner'>('filter');
  const [widgetId, setWidgetId] = useState('');
  const [widgetDisplayName, setWidgetDisplayName] = useState('');
  const [widgetAttrKey, setWidgetAttrKey] = useState('');
  const [widgetFilterType, setWidgetFilterType] = useState<ConfigFilterType>('checkbox');
  const [widgetPlaceholder, setWidgetPlaceholder] = useState(() =>
    tr(locale, 'Kataloqda axtar...', 'Search catalog...', 'Поиск в каталоге...'),
  );
  const [widgetMatchStrategy, setWidgetMatchStrategy] =
    useState<ConfigMatchStrategy>('contains');
  const [navTargetType, setNavTargetType] = useState<NavigationTargetType>('page');
  const [navTargetValue, setNavTargetValue] = useState('haqqimizda');
  const [navPageTitle, setNavPageTitle] = useState('');
  const [navPageContent, setNavPageContent] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerBadgeText, setBannerBadgeText] = useState('');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [bannerCtaLabel, setBannerCtaLabel] = useState('');
  const [bannerCtaUrl, setBannerCtaUrl] = useState('');

  const slotsQuery = useQuery({
    queryKey: ['layout-slots'],
    queryFn: configApi.getLayoutSlots,
  });

  const versionsQuery = useQuery({
    queryKey: ['configs', tenantId],
    queryFn: () => configApi.getVersions(tenantId!),
    enabled: Boolean(tenantId),
  });

  useEffect(() => {
    if (!tenantId) return;
    const versions = versionsQuery.data;
    if (lastHydratedTenantRef.current !== tenantId) {
      if (versions === undefined) return;
      lastHydratedTenantRef.current = tenantId;
      setIsDirty(false);
      setRawJsonDirty(false);
      setLiveValidationErrors([]);
      if (versions.length === 0) {
        const empty = buildEmptyConfig(tenantId, locale);
        setSelectedVersion(null);
        setDoc(empty);
        setRawJson(JSON.stringify(empty, null, 2));
        return;
      }
      const latest = versions[0];
      setSelectedVersion(latest);
      const parsed = safeParseJson<StoreConfigDocument>(
        latest.configJson,
        buildEmptyConfig(tenantId, locale),
      );
      setDoc(parsed);
      setRawJson(JSON.stringify(parsed, null, 2));
      return;
    }

    if (!isDirty && !rawJsonDirty && versions && versions.length > 0) {
      setSelectedVersion((curr) => {
        if (!curr) return versions[0];
        return versions.find((v) => v.id === curr.id) ?? curr;
      });
    }
  }, [versionsQuery.data, tenantId, isDirty, rawJsonDirty]);

  const validationErrors = useMemo<ConfigValidationErrorItem[]>(() => {
    if (!selectedVersion?.validationErrorsJson) return [];
    return safeParseJson<ConfigValidationErrorItem[]>(
      selectedVersion.validationErrorsJson,
      [],
    );
  }, [selectedVersion]);

  const upsertMutation = useMutation({
    mutationFn: (payload: StoreConfigDocument) =>
      configApi.upsertDraft(tenantId!, payload),
    onSuccess: (saved) => {
      toast.success(`${t.studio.toastDraftSaved}: v${saved.versionNumber}`);
      setSelectedVersion(saved);
      setIsDirty(false);
      setLiveValidationErrors([]);
      queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function parseConfigJson(raw: string): StoreConfigDocument | null {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return null;
      }
      const candidate = parsed as Partial<StoreConfigDocument>;
      if (
        !candidate.modules ||
        typeof candidate.modules !== 'object' ||
        Array.isArray(candidate.modules) ||
        !Array.isArray(candidate.attributes) ||
        !Array.isArray(candidate.filters) ||
        !Array.isArray(candidate.search) ||
        !candidate.layout ||
        typeof candidate.layout !== 'object' ||
        Array.isArray(candidate.layout) ||
        !Array.isArray(candidate.layout.activeSlots)
      ) {
        return null;
      }
      return {
        ...(candidate as StoreConfigDocument),
        storeId: tenantId ?? candidate.storeId ?? '',
      };
    } catch {
      return null;
    }
  }

  function syncDoc(next: StoreConfigDocument, markDirty = true) {
    setDoc(next);
    setRawJson(JSON.stringify(next, null, 2));
    setRawJsonDirty(false);
    setIsDirty(markDirty);
  }

  function navigateSection(next: StudioSection) {
    if (activeSection === 'versions' && rawJsonDirty && next !== 'versions') {
      const parsed = parseConfigJson(rawJson);
      if (!parsed) {
        toast.error(t.studio.toastInvalidJson);
        return;
      }
      setDoc(parsed);
      setRawJson(JSON.stringify(parsed, null, 2));
      setRawJsonDirty(false);
    } else if (next === 'versions' && !rawJsonDirty) {
      setRawJson(JSON.stringify(doc, null, 2));
    }
    setSearchParams({ section: next }, { replace: true });
  }

  function handleToggleJsonSection() {
    if (activeSection === 'versions') {
      navigateSection('builder');
      return;
    }
    setRawJson(JSON.stringify(doc, null, 2));
    setRawJsonDirty(false);
    setSearchParams({ section: 'versions' }, { replace: true });
    requestAnimationFrame(() => rawJsonRef.current?.focus());
  }

  function handleApplyRawJson() {
    const parsed = parseConfigJson(rawJson);
    if (!parsed) {
      toast.error(t.studio.toastInvalidJson);
      return;
    }
    syncDoc(parsed);
    toast.success(
      tr(
        locale,
        'JSON vizual redaktora tətbiq edildi.',
        'JSON applied to visual editor.',
        'JSON применён к визуальному редактору.',
      ),
    );
  }

  function resolveCurrentPayload(): StoreConfigDocument | null {
    if (activeSection === 'versions' && rawJsonDirty) {
      const parsed = parseConfigJson(rawJson);
      if (!parsed) {
        toast.error(t.studio.toastInvalidJson);
        return null;
      }
      setDoc(parsed);
      setRawJson(JSON.stringify(parsed, null, 2));
      setRawJsonDirty(false);
      return parsed;
    }
    return { ...doc, storeId: tenantId! };
  }

  function handleSaveDraft(): StoreConfigDocument | null {
    const payload = resolveCurrentPayload();
    if (!payload) return null;
    upsertMutation.mutate(payload);
    return payload;
  }

  async function handleValidateNow() {
    if (isValidating || isPublishing) return;
    const payload = resolveCurrentPayload();
    if (!payload) return;
    setIsValidating(true);
    try {
      const saved = await configApi.upsertDraft(tenantId!, payload);
      setSelectedVersion(saved);
      setIsDirty(false);
      const validated = await configApi.validateVersion(tenantId!, saved.id);
      setSelectedVersion(validated);
      setLiveValidationErrors([]);
      setValPulse(false);
      requestAnimationFrame(() => setValPulse(true));
      queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
      if (validated.status === ConfigVersionStatus.Validated) {
        toast.success(`v${validated.versionNumber} ${t.studio.toastValPassed}`);
      } else {
        toast.error(t.studio.toastValIssues);
      }
    } catch (err) {
      const parsedErrors = extractProblemValidationErrors(err);
      setLiveValidationErrors(parsedErrors);
      queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
      toast.error(extractProblemMessage(err, t.studio.toastValIssues));
    } finally {
      setIsValidating(false);
    }
  }

  async function handlePublishNow() {
    if (isValidating || isPublishing) return;
    const payload = resolveCurrentPayload();
    if (!payload) return;
    setIsPublishing(true);
    try {
      const saved = await configApi.upsertDraft(tenantId!, payload);
      setSelectedVersion(saved);
      setIsDirty(false);
      const validated = await configApi.validateVersion(tenantId!, saved.id);
      setSelectedVersion(validated);
      setLiveValidationErrors([]);
      if (validated.status !== ConfigVersionStatus.Validated) {
        toast.error(t.studio.toastValIssues);
        queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
        return;
      }
      const published = await configApi.publishVersion(tenantId!, validated.id);
      setSelectedVersion(published);
      toast.success(`v${published.versionNumber} ${t.studio.toastPublished}`);
      queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['config', 'active', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['attributes', tenantId] });
    } catch (err) {
      const parsedErrors = extractProblemValidationErrors(err);
      if (parsedErrors.length > 0) setLiveValidationErrors(parsedErrors);
      queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
      toast.error(extractProblemMessage(err));
    } finally {
      setIsPublishing(false);
    }
  }

  function handleToggleModule(key: keyof ModulesConfig) {
    syncDoc({
      ...doc,
      modules: { ...doc.modules, [key]: !Boolean(doc.modules?.[key]) },
    });
  }

  function handleAddAttribute() {
    const cleanKey = newAttrKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');
    if (!cleanKey || !newAttrName.trim()) {
      toast.error(t.studio.toastAttrRequired);
      return;
    }

    const nextAttr: AttributeDefinitionConfig = {
      key: cleanKey,
      displayName: newAttrName.trim(),
      dataType: newAttrType,
      unit: newAttrUnit.trim() || null,
      required: false,
      filterable: true,
      searchable: true,
    };

    if (newAttrType === 'select' || newAttrType === 'multi-select') {
      nextAttr.options = newAttrOptionsRaw
        .split(',')
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .map((chunk) => {
          const [val, label] = chunk.split(':').map((s) => s.trim());
          return {
            value: val.toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
            label: label || val,
          };
        });
    } else if (newAttrType === 'range') {
      nextAttr.rangeBounds = {
        min: Number(newAttrMin),
        max: Number(newAttrMax),
        step: Number(newAttrStep) || 1,
      };
    }

    syncDoc({
      ...doc,
      attributes: [...doc.attributes.filter((a) => a.key !== cleanKey), nextAttr],
    });
    setNewAttrKey('');
    setNewAttrName('');
    setNewAttrUnit('');
    setAttrModalOpen(false);
    toast.success(`"${cleanKey}" ${t.studio.toastAttrAdded}`);
  }

  function handleRemoveAttribute(key: string) {
    syncDoc({
      ...doc,
      attributes: doc.attributes.filter((a) => a.key !== key),
    });
    toast.info(
      tr(locale, `«${key}» atributu silindi.`, `Removed attribute "${key}".`, `Атрибут «${key}» удалён.`),
    );
  }

  function handleToggleSlot(slotKey: string) {
    const exists = doc.layout.activeSlots.includes(slotKey);
    const activeSlots = exists
      ? doc.layout.activeSlots.filter((s) => s !== slotKey)
      : [...doc.layout.activeSlots, slotKey];
    syncDoc({
      ...doc,
      layout: { ...doc.layout, activeSlots },
    });
  }

  function closeWidgetModal() {
    setWidgetModalSlot(null);
    setEditingNavId(null);
    setEditingBannerId(null);
    setWidgetId('');
    setWidgetDisplayName('');
    setNavPageTitle('');
    setNavPageContent('');
    setBannerTitle('');
    setBannerSubtitle('');
    setBannerBadgeText('');
    setBannerImageUrl('');
    setBannerCtaLabel('');
    setBannerCtaUrl('');
  }

  function handleAddWidget() {
    if (!widgetModalSlot) return;

    const activeSlots = doc.layout.activeSlots.includes(widgetModalSlot)
      ? doc.layout.activeSlots
      : [...doc.layout.activeSlots, widgetModalSlot];

    if (widgetKind === 'banner') {
      if (!bannerTitle.trim()) {
        toast.error(
          tr(
            locale,
            'Banner başlığı tələb olunur',
            'Banner title is required',
            'Укажите заголовок баннера',
          ),
        );
        return;
      }
      const existingBanners = doc.banners ?? [];
      if (editingBannerId) {
        syncDoc({
          ...doc,
          banners: existingBanners.map((b) =>
            b.id === editingBannerId
              ? {
                  ...b,
                  title: bannerTitle.trim(),
                  subtitle: bannerSubtitle.trim() || null,
                  badgeText: bannerBadgeText.trim() || null,
                  imageUrl: bannerImageUrl.trim() || null,
                  ctaLabel: bannerCtaLabel.trim() || null,
                  ctaUrl: bannerCtaUrl.trim() || null,
                  placementSlot: widgetModalSlot,
                  enabled: true,
                }
              : b,
          ),
          layout: { ...doc.layout, activeSlots },
        });
        closeWidgetModal();
        toast.success(tr(locale, 'Banner yeniləndi.', 'Banner updated.', 'Баннер обновлён.'));
        return;
      }
      const cleanBannerId =
        widgetId.trim() ||
        `banner-${
          bannerTitle
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-+|-+$/g, '') || Date.now()
        }`;
      const nextBanner: BannerWidgetConfig = {
        id: cleanBannerId,
        title: bannerTitle.trim(),
        subtitle: bannerSubtitle.trim() || null,
        badgeText: bannerBadgeText.trim() || null,
        imageUrl: bannerImageUrl.trim() || null,
        ctaLabel: bannerCtaLabel.trim() || null,
        ctaUrl: bannerCtaUrl.trim() || null,
        placementSlot: widgetModalSlot,
        sortOrder: existingBanners.filter((b) => b.placementSlot === widgetModalSlot).length + 1,
        enabled: true,
      };
      syncDoc({
        ...doc,
        banners: [...existingBanners.filter((b) => b.id !== nextBanner.id), nextBanner],
        layout: { ...doc.layout, activeSlots },
      });
      closeWidgetModal();
      toast.success(
        tr(locale, 'Banner slota əlavə edildi.', 'Banner added to slot.', 'Баннер добавлен в слот.'),
      );
      return;
    }

    if (!widgetDisplayName.trim()) {
      toast.error(t.studio.toastWidgetNameReq);
      return;
    }
    const cleanId =
      widgetId.trim() ||
      widgetDisplayName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-');

    if (widgetKind === 'filter') {
      if (!widgetAttrKey) {
        toast.error(t.studio.toastSelectTargetAttr);
        return;
      }
      const allowed = slotDefs.find((s) => s.slotKey === widgetModalSlot)?.allowedWidgetTypes;
      const compat = getCompatibleFilterTypes(widgetAttrKey, allowed, doc.attributes);
      if (compat.length === 0 || !compat.includes(widgetFilterType)) {
        toast.error(t.studio.toastValIssues);
        return;
      }
      const nextFilter: FilterWidgetConfig = {
        id: cleanId,
        displayName: widgetDisplayName.trim(),
        targetAttributes: [widgetAttrKey],
        filterType: widgetFilterType,
        placementSlot: widgetModalSlot,
        sortOrder: doc.filters.filter((f) => f.placementSlot === widgetModalSlot).length + 1,
        collapsedByDefault: false,
        enabled: true,
      };
      syncDoc({
        ...doc,
        filters: [...doc.filters.filter((f) => f.id !== cleanId), nextFilter],
        layout: { ...doc.layout, activeSlots },
      });
      toast.success(
        tr(
          locale,
          `«${nextFilter.displayName}» → ${slotTitle(widgetModalSlot)}`,
          `Added "${nextFilter.displayName}" → ${slotTitle(widgetModalSlot)}`,
          `Фильтр «${nextFilter.displayName}» → ${slotTitle(widgetModalSlot)}`,
        ),
      );
    } else if (widgetKind === 'nav') {
      const existingNav = doc.navigation ?? [];
      if (editingNavId) {
        syncDoc({
          ...doc,
          navigation: existingNav.map((n) =>
            n.id === editingNavId
              ? {
                  ...n,
                  label: widgetDisplayName.trim(),
                  targetType: navTargetType,
                  targetValue: navTargetValue.trim(),
                  pageTitle:
                    navTargetType === 'page'
                      ? navPageTitle.trim() || widgetDisplayName.trim()
                      : null,
                  pageContent: navTargetType === 'page' ? navPageContent.trim() : null,
                  placementSlot: widgetModalSlot,
                  enabled: true,
                }
              : n,
          ),
          layout: { ...doc.layout, activeSlots },
        });
        closeWidgetModal();
        toast.success(
          tr(
            locale,
            'Naviqasiya elementi yeniləndi.',
            'Navigation item updated.',
            'Пункт навигации обновлён.',
          ),
        );
        return;
      }
      const nextNav: NavigationItemConfig = {
        id: cleanId || `nav-${Date.now()}`,
        label: widgetDisplayName.trim(),
        targetType: navTargetType,
        targetValue: navTargetValue.trim(),
        pageTitle: navTargetType === 'page' ? navPageTitle.trim() || widgetDisplayName.trim() : null,
        pageContent: navTargetType === 'page' ? navPageContent.trim() : null,
        placementSlot: widgetModalSlot,
        sortOrder: existingNav.filter((n) => n.placementSlot === widgetModalSlot).length + 1,
        enabled: true,
      };
      syncDoc({
        ...doc,
        navigation: [...existingNav.filter((n) => n.id !== nextNav.id), nextNav],
        layout: { ...doc.layout, activeSlots },
      });
      toast.success(`"${nextNav.label}" ${t.studio.navAddedToast}`);
    } else {
      const nextSearch: SearchWidgetConfig = {
        id: cleanId,
        displayName: widgetDisplayName.trim(),
        placeholder: widgetPlaceholder.trim() || tr(locale, 'Axtar...', 'Search...', 'Поиск...'),
        builtInFields: ['title', 'sku', 'description'],
        targetAttributes:
          widgetAttrKey && !widgetAttrKey.startsWith('built_in:') ? [widgetAttrKey] : [],
        placementSlot: widgetModalSlot,
        matchStrategy: widgetMatchStrategy,
        minChars: 2,
        sortOrder: doc.search.filter((s) => s.placementSlot === widgetModalSlot).length + 1,
        enabled: true,
      };
      syncDoc({
        ...doc,
        search: [...doc.search.filter((s) => s.id !== cleanId), nextSearch],
        layout: { ...doc.layout, activeSlots },
      });
      toast.success(
        tr(
          locale,
          `«${nextSearch.displayName}» → ${slotTitle(widgetModalSlot)}`,
          `Added "${nextSearch.displayName}" → ${slotTitle(widgetModalSlot)}`,
          `Поиск «${nextSearch.displayName}» → ${slotTitle(widgetModalSlot)}`,
        ),
      );
    }

    closeWidgetModal();
  }

  function handleMoveFilterSlot(filterId: string, targetSlot: ConfigPlacementSlot) {
    const activeSlots = doc.layout.activeSlots.includes(targetSlot)
      ? doc.layout.activeSlots
      : [...doc.layout.activeSlots, targetSlot];
    syncDoc({
      ...doc,
      filters: doc.filters.map((f) =>
        f.id === filterId ? { ...f, placementSlot: targetSlot } : f,
      ),
      layout: { ...doc.layout, activeSlots },
    });
    toast.success(
      tr(
        locale,
        `Filtr → ${slotTitle(targetSlot)}`,
        `Filter moved to ${slotTitle(targetSlot)}`,
        `Фильтр перемещён в ${slotTitle(targetSlot)}`,
      ),
    );
  }

  function handleRemoveFilter(filterId: string) {
    const target = doc.filters.find((f) => f.id === filterId);
    syncDoc({ ...doc, filters: doc.filters.filter((f) => f.id !== filterId) });
    if (target) {
      toast.info(
        tr(locale, `«${target.displayName}» silindi.`, `Removed "${target.displayName}".`, `«${target.displayName}» удалён.`),
      );
    }
  }

  function handleRemoveSearch(searchId: string) {
    const target = doc.search.find((s) => s.id === searchId);
    syncDoc({ ...doc, search: doc.search.filter((s) => s.id !== searchId) });
    if (target) {
      toast.info(
        tr(locale, `«${target.displayName}» silindi.`, `Removed "${target.displayName}".`, `«${target.displayName}» удалён.`),
      );
    }
  }

  function handleRemoveNav(navId: string) {
    const target = (doc.navigation ?? []).find((n) => n.id === navId);
    syncDoc({
      ...doc,
      navigation: (doc.navigation ?? []).filter((n) => n.id !== navId),
    });
    if (target) {
      toast.info(
        tr(locale, `«${target.label}» silindi.`, `Removed "${target.label}".`, `«${target.label}» удалён.`),
      );
    }
  }

  function handleRemoveBanner(bannerId: string) {
    const target = (doc.banners ?? []).find((b) => b.id === bannerId);
    syncDoc({
      ...doc,
      banners: (doc.banners ?? []).filter((b) => b.id !== bannerId),
    });
    if (target) {
      toast.info(
        tr(locale, `«${target.title}» silindi.`, `Removed "${target.title}".`, `«${target.title}» удалён.`),
      );
    }
  }

  const slotDefs = slotsQuery.data ?? [];
  const activeValidationList =
    liveValidationErrors.length > 0 ? liveValidationErrors : validationErrors;
  const enabledModuleCount = MODULE_ITEMS.filter((item) =>
    Boolean(doc.modules?.[item.key]),
  ).length;
  const previewSlotKey: ConfigPlacementSlot = hoveredSlot ?? 'header';
  const previewSlotDef = slotDefs.find((s) => s.slotKey === previewSlotKey);
  const tenants = queryClient.getQueryData<TenantResponse[]>(['tenants', 'mine']) ?? [];
  const activeTenant = tenants.find((item) => item.id === tenantId) ?? null;

  const validationContent = (
    <div className={cn('flex flex-col gap-2.5', valPulse && 'val-pulse-once')}>
      {activeValidationList.length > 0 ? (
        activeValidationList.map((err, idx) => {
          const code = extractValidationCode(err);
          const rawDesc =
            'description' in err
              ? err.description
              : (err as ConfigValidationErrorItem).Description ??
                (err as ConfigValidationErrorItem).message ??
                (err as ConfigValidationErrorItem).Message ??
                '';
          const guidance = getErrorGuidance(code, locale);

          return (
            <div
              key={idx}
              className="p-3 rounded-xl border flex flex-col gap-2"
              style={{
                background: 'var(--red-50)',
                borderColor: 'var(--red-line)',
                color: 'var(--red-700)',
              }}
            >
              <div className="flex items-start gap-2">
                <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="danger">{code}</Badge>
                      {guidance ? (
                        <span className="text-[12px] font-semibold">
                          {guidance.title}
                        </span>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="soft"
                      size="sm"
                      trailingIcon={<ArrowRight size={13} />}
                      onClick={() => navigateSection(resolveValidationTargetSection(code))}
                    >
                      {tr(locale, 'Düzəlt', 'Fix', 'Исправить')}
                    </Button>
                  </div>
                  <p className="text-[12px] mt-1 leading-relaxed">
                    {guidance ? guidance.summary : rawDesc}
                  </p>
                </div>
              </div>

              {guidance ? (
                <div
                  className="p-2.5 rounded-lg border flex items-start gap-2"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                >
                  <Lightbulb
                    size={16}
                    className="shrink-0 mt-0.5"
                    style={{ color: 'var(--blue-600)' }}
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wide block">
                      {helpLabels.fixLabel}:
                    </span>
                    <p className="text-[12px] leading-relaxed">{guidance.fix}</p>
                  </div>
                </div>
              ) : null}

              {guidance && rawDesc ? (
                <p
                  className="font-mono text-[11px] break-words"
                  style={{ color: 'var(--red-700)' }}
                >
                  {helpLabels.technicalDetailLabel}: {rawDesc}
                </p>
              ) : null}
            </div>
          );
        })
      ) : selectedVersion?.status === ConfigVersionStatus.Validated ||
        selectedVersion?.status === ConfigVersionStatus.Published ? (
        <div className="flex flex-col gap-2">
          <Badge tone="success" dot>
            {t.studio.valPassedSchema}
          </Badge>
          <Badge tone="success" dot>
            {t.studio.valPassedLayout}
          </Badge>
        </div>
      ) : (
        <Badge tone="warning" dot>
          {t.studio.valClickHint}
        </Badge>
      )}
    </div>
  );

  const versionHistoryContent = (
    <div className="flex flex-col gap-2 max-h-96 overflow-y-auto">
      {(versionsQuery.data ?? []).map((version) => {
        const isSelected = selectedVersion?.id === version.id;
        return (
          <button
            key={version.id}
            type="button"
            onClick={() =>
              runWithDiscardGuard(() => {
                setSelectedVersion(version);
                const parsed = safeParseJson<StoreConfigDocument>(
                  version.configJson,
                  buildEmptyConfig(tenantId!, locale),
                );
                syncDoc(parsed, false);
              })
            }
            className="w-full text-left p-3 rounded-xl border transition-colors flex flex-col gap-1.5"
            style={{
              borderColor: isSelected ? 'var(--blue-500)' : 'var(--border)',
              background: isSelected ? 'var(--blue-50)' : 'var(--surface)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[13px] font-semibold tabular">
                v{version.versionNumber}
              </span>
              <StatusBadge
                kind="config"
                value={version.status}
                label={configStatusLabel(version.status)}
              />
            </div>
            <p className="font-mono text-[11px] truncate" style={{ color: 'var(--text-3)' }}>
              {formatDateTime(version.publishedAtUtc ?? version.createdAtUtc)}
            </p>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="page page--studio">
      <div className="studio-head glass glass--bar" ref={studioHeadRef}>
        <div className="studio-head__title-row">
          <h1 className="studio-head__title">{t.studio.title}</h1>
          <span className="studio-head__divider" aria-hidden />
          {activeTenant ? (
            <Menu
              align="start"
              heading={tr(locale, 'Mağaza seç', 'Select store', 'Выберите магазин')}
              items={tenants.map((store) => ({
                id: store.id,
                label: store.name,
                selected: store.id === activeTenant.id,
                onSelect: () =>
                  runWithDiscardGuard(() =>
                    navigate(`/admin/stores/${store.id}/studio?section=${activeSection}`),
                  ),
              }))}
              trigger={({ open, toggle, menuId }) => (
                <button
                  type="button"
                  className="store-pill"
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-controls={open ? menuId : undefined}
                  onClick={toggle}
                >
                  <span className="store-pill__dot" aria-hidden />
                  <span className="store-pill__name">{activeTenant.name}</span>
                  <StatusBadge
                    kind="tenant"
                    value={activeTenant.status}
                    label={tenantStatusLabel(activeTenant.status)}
                    dot={false}
                  />
                  <ChevronDown size={16} aria-hidden />
                </button>
              )}
            />
          ) : (
            <span className="store-pill">
              <span className="store-pill__dot" aria-hidden />
              <span className="store-pill__name">{tenantId}</span>
            </span>
          )}

          {selectedVersion ? (
            <StatusBadge
              kind="config"
              value={selectedVersion.status}
              label={`v${selectedVersion.versionNumber} · ${configStatusLabel(
                selectedVersion.status,
              )}`}
            />
          ) : (
            <StatusBadge
              kind="config"
              value={ConfigVersionStatus.Draft}
              label={t.studio.newDraft}
            />
          )}

          {isDirty || rawJsonDirty ? (
            <Badge tone="warning" dot>
              {tr(
                locale,
                'Yadda saxlanmamış dəyişikliklər',
                'Unsaved changes',
                'Несохранённые изменения',
              )}
            </Badge>
          ) : selectedVersion && selectedVersion.status !== ConfigVersionStatus.Published ? (
            <Badge tone="neutral">
              {tr(
                locale,
                'Qaralama — hələ canlı yayımlanmayıb',
                'Draft — not live yet',
                'Черновик — не опубликован',
              )}
            </Badge>
          ) : null}

          {activeValidationList.length > 0 ? (
            <Button
              variant="danger"
              size="sm"
              leadingIcon={<ShieldAlert size={16} />}
              onClick={() =>
                navigateSection(
                  resolveValidationTargetSection(
                    extractValidationCode(activeValidationList[0]),
                  ),
                )
              }
            >
              {activeValidationList.length}{' '}
              {tr(locale, 'Yoxlama Xətası', 'Validation Issue(s)', 'Ошибки проверки')}
            </Button>
          ) : null}
        </div>

        <div className="studio-head__actions">
          {activeTenant?.slug ? (
            <Button
              variant="ghost"
              leadingIcon={<ExternalLink size={16} />}
              onClick={() =>
                window.open(`/s/${activeTenant.slug}`, '_blank', 'noopener,noreferrer')
              }
            >
              {tr(locale, 'Canlı Vitrinə Bax', 'View Live Store', 'Открыть витрину')}
            </Button>
          ) : null}

          <Button
            variant={isDirty || rawJsonDirty ? 'soft' : 'secondary'}
            leadingIcon={<Save size={16} />}
            data-help-key="saveDraft"
            onClick={handleSaveDraft}
            disabled={upsertMutation.isPending}
          >
            {t.studio.saveDraft}
          </Button>

          <Button
            variant="primary"
            leadingIcon={<Rocket size={16} />}
            data-help-key="publishLive"
            onClick={handlePublishNow}
            disabled={isPublishing}
          >
            {t.studio.publishLive}
          </Button>

          <Menu
            align="end"
            trigger={({ toggle, open, menuId }) => (
              <Button
                type="button"
                variant="secondary"
                leadingIcon={<MoreHorizontal size={16} />}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={toggle}
              >
                {tr(locale, 'Digər', 'More', 'Ещё')}
              </Button>
            )}
            items={[
              {
                id: 'load-sample',
                icon: <Sparkles size={15} />,
                label: t.studio.loadSample,
                onSelect: () => setPresetModalOpen(true),
              },
              {
                id: 'validate',
                icon: <CheckCircle2 size={15} />,
                label: isValidating ? t.common.loading : t.studio.validate,
                onSelect: () => void handleValidateNow(),
              },
              {
                id: 'toggle-json',
                icon:
                  activeSection === 'versions' ? (
                    <LayoutGrid size={15} />
                  ) : (
                    <Code2 size={15} />
                  ),
                label:
                  activeSection === 'versions'
                    ? t.studio.visualMap
                    : t.studio.rawJson,
                onSelect: handleToggleJsonSection,
              },
            ]}
          />
        </div>
      </div>

      {versionsQuery.isLoading && !versionsQuery.data ? (
        <div className="studio-grid studio-grid--config">
          <Panel className="studio-col">
            <div className="skeleton-stack">
              <Skeleton height={24} width="60%" />
              <Skeleton height={220} />
            </div>
          </Panel>
          <Panel className="studio-preview">
            <div className="skeleton-stack">
              <Skeleton height={24} width="40%" />
              <Skeleton height={110} />
              <Skeleton height={110} />
              <Skeleton height={110} />
            </div>
          </Panel>
          <Panel className="inspector">
            <div className="skeleton-stack">
              <Skeleton height={24} width="70%" />
              <Skeleton height={80} />
              <Skeleton height={140} />
            </div>
          </Panel>
        </div>
      ) : versionsQuery.isError ? (
        <div className="studio-grid">
          <ErrorState onRetry={() => void versionsQuery.refetch()} />
        </div>
      ) : activeSection === 'builder' ? (
        <SemanticBuilderSection
          tenantId={tenantId ?? ''}
          doc={doc}
          storeName={activeTenant?.name ?? doc.storeId}
          storeSlug={activeTenant?.slug ?? ''}
          locale={locale}
          onChangeDoc={syncDoc}
        />
      ) : activeSection === 'layout' ? (
        <div className="studio-grid studio-grid--config">
          <div className="studio-col studio-col--sticky">
            <Panel
              title={
                hoveredSlot
                  ? tr(
                      locale,
                      'Aktiv Slot Ön İzləməsi',
                      'Active Slot Preview',
                      'Предпросмотр активного слота',
                    )
                  : tr(
                      locale,
                      'Vitrin Slot Xəritəsi',
                      'Storefront Slot Map',
                      'Карта слотов витрины',
                    )
              }
              actions={
                <Badge tone="neutral">
                  {hoveredSlot
                    ? slotTitle(hoveredSlot)
                    : tr(locale, 'Slota yaxınlaşdırın', 'Hover any slot', 'Наведите на слот')}
                </Badge>
              }
            >
              <PanelSection>
                <SlotPlacementPreview
                  slotKey={previewSlotKey}
                  slotDisplayName={previewSlotDef?.displayName}
                  layoutOrientation={previewSlotDef?.layoutOrientation}
                  maxWidgets={previewSlotDef?.maxWidgets}
                />
              </PanelSection>
            </Panel>
          </div>

          <Panel
            className="studio-preview"
            title={t.studio.mapTitle}
            actions={
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="soft"
                  size="sm"
                  leadingIcon={<Blocks size={15} />}
                  trailingIcon={<ArrowRight size={14} />}
                  onClick={() => navigateSection('builder')}
                >
                  {tr(
                    locale,
                    'Tam Semantik Drag & Drop Builder-i Aç',
                    'Open Semantic Drag & Drop Builder',
                    'Открыть семантический Drag & Drop конструктор',
                  )}
                </Button>
                <Badge tone="info">
                  <span className="tabular">
                    {doc.layout.activeSlots.length} {t.studio.slotsActiveSuffix}
                  </span>
                </Badge>
              </div>
            }
          >
            <PanelSection>
              <div
                className="mb-3 rounded-xl border px-3.5 py-2.5 text-[12px] leading-snug"
                style={{
                  borderColor: 'var(--blue-line)',
                  background: 'var(--blue-50)',
                  color: 'var(--blue-700)',
                }}
              >
                {tr(
                  locale,
                  'Bu bölmə kataloqun 6 slotundakı filtr, axtarış, naviqasiya və banner widget-lərini idarə edir. Səhifə bloklarının sırası üçün Semantik Builder (D&D) bölməsinə keçin — hər ikisi eyni mağaza qaralamasını yeniləyir.',
                  'Configure filters, search bars, navigation links, and banners across the 6 storefront slots. Use Semantic Builder (D&D) to arrange page sections — both stay synced to the same draft.',
                  'Настраивайте фильтры, поиск, ссылки и баннеры в 6 слотах витрины. Для порядка секций используйте Семантический Builder — оба редактора обновляют один черновик.',
                )}
              </div>
              <div className="flex flex-col gap-3">
                {PLACEMENT_SLOTS.map((slotKey, slotIdx) => {
                  const slotDef = slotDefs.find((s) => s.slotKey === slotKey);
                  const isSlotActive = doc.layout.activeSlots.includes(slotKey);
                  const slotFilters = doc.filters.filter((f) => f.placementSlot === slotKey);
                  const slotSearches = doc.search.filter((s) => s.placementSlot === slotKey);
                  const slotNavs = (doc.navigation ?? []).filter(
                    (n) => n.placementSlot === slotKey,
                  );
                  const slotBanners = (doc.banners ?? []).filter(
                    (b) => b.placementSlot === slotKey,
                  );
                  const isHovered = hoveredSlot === slotKey;

                  return (
                    <div
                      key={slotKey}
                      onMouseEnter={() => setHoveredSlot(slotKey)}
                      onMouseLeave={() =>
                        setHoveredSlot((curr) => (curr === slotKey ? null : curr))
                      }
                      onFocus={() => setHoveredSlot(slotKey)}
                      className="rounded-xl border p-4 flex flex-col gap-3 transition-all"
                      style={{
                        borderColor: isHovered ? 'var(--blue-500)' : 'var(--border)',
                        borderStyle: isSlotActive || isHovered ? 'solid' : 'dashed',
                        background: isHovered
                          ? 'var(--blue-50)'
                          : isSlotActive
                            ? 'var(--surface)'
                            : 'var(--surface-2)',
                        opacity: isSlotActive || isHovered ? 1 : 0.78,
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-bold">
                            {slotTitle(slotKey)}
                          </span>
                          {slotDef ? (
                            <Badge tone="neutral">
                              {tr(
                                locale,
                                `maks ${slotDef.maxWidgets}`,
                                `max ${slotDef.maxWidgets}`,
                                `макс. ${slotDef.maxWidgets}`,
                              )}{' '}
                              ·{' '}
                              {slotDef.layoutOrientation === 'vertical'
                                ? t.slots[slotKey].orientationVertical
                                : t.slots[slotKey].orientationHorizontal}
                            </Badge>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            leadingIcon={<Plus size={16} />}
                            data-help-key={slotIdx === 0 ? 'addWidget' : undefined}
                            onClick={() => {
                              const allowedFilters = (slotDef?.allowedWidgetTypes ?? []).filter(
                                (w) => w !== 'search',
                              );
                              const canFilter = allowedFilters.length > 0;
                              const canSearch = (slotDef?.allowedWidgetTypes ?? []).includes(
                                'search',
                              );
                              const initialKind =
                                slotKey === 'header' && canSearch
                                  ? 'search'
                                  : canFilter
                                    ? 'filter'
                                    : 'search';
                              const initialAttr =
                                initialKind === 'search'
                                  ? ''
                                  : doc.attributes[0]?.key ?? 'built_in:category';
                              const compat = getCompatibleFilterTypes(
                                initialAttr,
                                slotDef?.allowedWidgetTypes,
                                doc.attributes,
                              );
                              setWidgetKind(initialKind);
                              if (compat.length > 0) {
                                setWidgetFilterType(compat[0]);
                              } else if (allowedFilters.length > 0) {
                                setWidgetFilterType(allowedFilters[0] as ConfigFilterType);
                              }
                              setWidgetAttrKey(initialAttr);
                              setWidgetModalSlot(slotKey);
                            }}
                          >
                            {t.studio.addWidget}
                          </Button>
                          <Button
                            variant={isSlotActive ? 'soft' : 'secondary'}
                            size="sm"
                            data-help-key={slotIdx === 0 ? 'toggleSlot' : undefined}
                            onClick={() => handleToggleSlot(slotKey)}
                          >
                            {isSlotActive ? t.studio.slotActive : t.studio.slotDisabled}
                          </Button>
                        </div>
                      </div>

                      {slotSearches.length === 0 &&
                      slotFilters.length === 0 &&
                      slotNavs.length === 0 &&
                      slotBanners.length === 0 ? (
                        <div
                          className="rounded-lg border border-dashed p-3 text-center text-[12px]"
                          style={{
                            borderColor: 'var(--border-strong)',
                            color: 'var(--text-3)',
                          }}
                        >
                          {t.studio.noWidgetsInSlot} — {slotTitle(slotKey)}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 2xl:grid-cols-2 gap-2.5">
                          {slotBanners.map((banner) => (
                            <div
                              key={banner.id}
                              className="p-3 rounded-xl border flex items-center justify-between gap-2"
                              style={{
                                background: 'var(--surface-2)',
                                borderColor: 'var(--border)',
                              }}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Megaphone
                                  size={16}
                                  className="shrink-0"
                                  style={{ color: 'var(--text-2)' }}
                                  aria-hidden
                                />
                                <div className="min-w-0">
                                  <p className="text-[13px] font-semibold truncate">
                                    {banner.title}
                                  </p>
                                  <p
                                    className="font-mono text-[11px] truncate"
                                    style={{ color: 'var(--text-3)' }}
                                  >
                                    banner{banner.badgeText ? ` · ${banner.badgeText}` : ''}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingBannerId(banner.id);
                                    setWidgetKind('banner');
                                    setBannerTitle(banner.title);
                                    setBannerSubtitle(banner.subtitle ?? '');
                                    setBannerBadgeText(banner.badgeText ?? '');
                                    setBannerImageUrl(banner.imageUrl ?? '');
                                    setBannerCtaLabel(banner.ctaLabel ?? '');
                                    setBannerCtaUrl(banner.ctaUrl ?? '');
                                    setWidgetModalSlot(slotKey);
                                  }}
                                  aria-label={tr(
                                    locale,
                                    'Banneri redaktə et',
                                    'Edit banner',
                                    'Редактировать баннер',
                                  )}
                                >
                                  <Pencil size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveBanner(banner.id)}
                                  aria-label={tr(
                                    locale,
                                    'Banneri sil',
                                    'Delete banner',
                                    'Удалить баннер',
                                  )}
                                >
                                  <Trash2 size={16} />
                                </Button>
                              </div>
                            </div>
                          ))}

                          {slotNavs.map((nav) => (
                            <div
                              key={nav.id}
                              className="p-3 rounded-xl border flex items-center justify-between gap-2"
                              style={{
                                background: 'var(--surface-2)',
                                borderColor: 'var(--border)',
                              }}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Link2
                                  size={16}
                                  className="shrink-0"
                                  style={{ color: 'var(--text-2)' }}
                                  aria-hidden
                                />
                                <div className="min-w-0">
                                  <p className="text-[13px] font-semibold truncate">
                                    {nav.label}
                                  </p>
                                  <p
                                    className="font-mono text-[11px] truncate"
                                    style={{ color: 'var(--text-3)' }}
                                  >
                                    nav · {nav.targetType}
                                    {nav.targetValue ? ` (${nav.targetValue})` : ''}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingNavId(nav.id);
                                    setWidgetKind('nav');
                                    setWidgetDisplayName(nav.label);
                                    setNavTargetType(nav.targetType);
                                    setNavTargetValue(nav.targetValue ?? '');
                                    setNavPageTitle(nav.pageTitle ?? '');
                                    setNavPageContent(nav.pageContent ?? '');
                                    setWidgetModalSlot(slotKey);
                                  }}
                                  aria-label={tr(
                                    locale,
                                    'Naviqasiya elementini redaktə et',
                                    'Edit navigation item',
                                    'Редактировать пункт навигации',
                                  )}
                                >
                                  <Pencil size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveNav(nav.id)}
                                  aria-label={tr(
                                    locale,
                                    'Naviqasiya elementini sil',
                                    'Delete navigation item',
                                    'Удалить пункт навигации',
                                  )}
                                >
                                  <Trash2 size={16} />
                                </Button>
                              </div>
                            </div>
                          ))}

                          {slotSearches.map((sw) => (
                            <div
                              key={sw.id}
                              className="p-3 rounded-xl border flex items-center justify-between gap-2"
                              style={{
                                background: 'var(--surface-2)',
                                borderColor: 'var(--border)',
                              }}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Search
                                  size={16}
                                  className="shrink-0"
                                  style={{ color: 'var(--text-2)' }}
                                  aria-hidden
                                />
                                <div className="min-w-0">
                                  <p className="text-[13px] font-semibold truncate">
                                    {sw.displayName}
                                  </p>
                                  <p
                                    className="font-mono text-[11px] truncate"
                                    style={{ color: 'var(--text-3)' }}
                                  >
                                    search · {sw.matchStrategy}
                                  </p>
                                </div>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveSearch(sw.id)}
                                aria-label={tr(
                                  locale,
                                  `${sw.displayName} sil`,
                                  `Delete ${sw.displayName}`,
                                  `Удалить ${sw.displayName}`,
                                )}
                              >
                                <Trash2 size={16} />
                              </Button>
                            </div>
                          ))}

                          {slotFilters.map((fw) => (
                            <div
                              key={fw.id}
                              className="p-3 rounded-xl border flex flex-col gap-2.5"
                              style={{
                                background: 'var(--surface-2)',
                                borderColor: 'var(--border)',
                              }}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0 flex-1">
                                  <Sliders
                                    size={16}
                                    className="shrink-0 mt-0.5"
                                    style={{ color: 'var(--text-2)' }}
                                    aria-hidden
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[13px] font-semibold leading-snug break-words">
                                      {fw.displayName}
                                    </p>
                                    <p
                                      className="font-mono text-[11px] truncate"
                                      style={{ color: 'var(--text-3)' }}
                                    >
                                      {fw.filterType} → {fw.targetAttributes.join(', ')}
                                    </p>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="shrink-0"
                                  onClick={() => handleRemoveFilter(fw.id)}
                                  aria-label={tr(
                                    locale,
                                    `${fw.displayName} sil`,
                                    `Delete ${fw.displayName}`,
                                    `Удалить ${fw.displayName}`,
                                  )}
                                >
                                  <Trash2 size={16} />
                                </Button>
                              </div>
                              <Select
                                className="w-full"
                                style={{ height: '34px', fontSize: '12px' }}
                                value={fw.placementSlot}
                                onChange={(e) =>
                                  handleMoveFilterSlot(
                                    fw.id,
                                    e.target.value as ConfigPlacementSlot,
                                  )
                                }
                                aria-label={tr(
                                  locale,
                                  `${fw.displayName} slotunu dəyiş`,
                                  `Move ${fw.displayName} slot`,
                                  `Переместить ${fw.displayName} в слот`,
                                )}
                                options={PLACEMENT_SLOTS.map((s) => ({
                                  value: s,
                                  label: slotTitle(s),
                                }))}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </PanelSection>
          </Panel>

          <Panel
            as="aside"
            className="inspector"
            title={t.studio.validationEngine}
          >
            <PanelSection>{validationContent}</PanelSection>

            <PanelSection title={t.studio.versionHistory}>
              {versionHistoryContent}
            </PanelSection>

            <div className="inspector__foot">
              <Button
                variant="secondary"
                size="sm"
                block
                trailingIcon={<ArrowRight size={16} />}
                onClick={() => navigateSection('versions')}
              >
                {tr(locale, 'Təfərrüat & JSON', 'Details & JSON', 'Детали и JSON')}
              </Button>
            </div>
          </Panel>
        </div>
      ) : activeSection === 'theme' ? (
        <ThemeEditorSection
          theme={doc.theme}
          onChange={(nextTheme) => syncDoc({ ...doc, theme: nextTheme })}
          locale={locale}
        />
      ) : activeSection === 'modules' ? (
        <div className="studio-grid studio-grid--theme">
          <Panel
            style={{ gridColumn: '1 / -1' }}
            title={
              <span className="inline-flex items-center gap-2">
                <Blocks size={20} style={{ color: 'var(--blue-600)' }} aria-hidden />
                <span>{t.studio.moduleSwitches}</span>
              </span>
            }
            description={tr(
              locale,
              'Bu mağaza üçün modulları aktiv və ya deaktiv edin. Yayımlandıqdan sonra Mağaza Admin Panelinin menyusu da aktiv modullara uyğun yenilənir.',
              'Toggle capabilities for this storefront. Active modules also control which operational tools appear in the Store Admin Panel after publishing.',
              'Включайте и отключайте модули витрины. Активные модули определяют доступные разделы в панели управления магазином после публикации.',
            )}
            actions={
              <Badge tone="success" dot>
                <span className="tabular">
                  {enabledModuleCount} / {MODULE_ITEMS.length}{' '}
                  {tr(locale, 'aktiv', 'active', 'активно')}
                </span>
              </Badge>
            }
          />

          {MODULE_GROUPS.map((group) => (
            <Panel
              key={group.id}
              title={tr(locale, group.titleAz, group.titleEn, group.titleRu)}
              description={tr(locale, group.descAz, group.descEn, group.descRu)}
            >
              <PanelSection>
                <div className="flex flex-col gap-4">
                  {group.keys.map((key) => (
                    <Switch
                      key={key}
                      checked={Boolean(doc.modules?.[key])}
                      onChange={() => handleToggleModule(key)}
                      label={t.studio.modules[key]}
                    />
                  ))}
                </div>
              </PanelSection>
            </Panel>
          ))}
        </div>
      ) : activeSection === 'attributes' ? (
        <div className="studio-grid studio-grid--theme">
          <Panel
            style={{ gridColumn: '1 / -1' }}
            title={
              <span className="inline-flex items-center gap-2">
                <Sliders size={20} style={{ color: 'var(--blue-600)' }} aria-hidden />
                <span>{t.studio.customAttributes}</span>
              </span>
            }
            description={tr(
              locale,
              'Məhsullara əlavə olunacaq fərdi xüsusiyyətləri (RAM, Ölçü, Rəng, Material) və tiplərini təyin edin.',
              'Define vertical-agnostic product specifications (RAM, Size, Color, Material) used in filters and search.',
              'Настройте пользовательские характеристики товаров (RAM, размер, цвет, материал) для фильтров и поиска.',
            )}
            actions={
              <>
                <Badge tone="neutral">
                  <span className="tabular">
                    {doc.attributes.length} {tr(locale, 'atribut', 'defined', 'атрибутов')}
                  </span>
                </Badge>
                <Button
                  variant="primary"
                  leadingIcon={<Plus size={16} />}
                  data-help-key="addAttribute"
                  onClick={() => setAttrModalOpen(true)}
                >
                  {t.studio.addAttrSubmit}
                </Button>
              </>
            }
          />

          {doc.attributes.length === 0 ? (
            <Panel className="empty" style={{ gridColumn: '1 / -1' }}>
              <span className="empty__icon" aria-hidden>
                <Sliders size={20} />
              </span>
              <h2 className="empty__title">{t.studio.customAttributes}</h2>
              <p className="empty__text">{t.studio.noAttributesHint}</p>
              <div className="empty__actions">
                <Button
                  variant="primary"
                  leadingIcon={<Plus size={16} />}
                  onClick={() => setAttrModalOpen(true)}
                >
                  {t.studio.addAttrSubmit}
                </Button>
              </div>
            </Panel>
          ) : (
            doc.attributes.map((attr) => (
              <Panel
                key={attr.key}
                title={attr.displayName}
                description={`${attr.key} · ${attr.dataType}${attr.unit ? ` (${attr.unit})` : ''}`}
                actions={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveAttribute(attr.key)}
                    aria-label={tr(
                      locale,
                      `${attr.key} sil`,
                      `Delete ${attr.key}`,
                      `Удалить ${attr.key}`,
                    )}
                  >
                    <Trash2 size={16} />
                  </Button>
                }
              >
                {attr.options && attr.options.length > 0 ? (
                  <PanelSection>
                    <div className="flex flex-wrap gap-1.5">
                      {attr.options.map((opt) => (
                        <Badge key={opt.value} tone="neutral">
                          {opt.label}
                        </Badge>
                      ))}
                    </div>
                  </PanelSection>
                ) : attr.rangeBounds ? (
                  <PanelSection>
                    <span className="font-mono text-[12px] tabular" style={{ color: 'var(--text-2)' }}>
                      {attr.rangeBounds.min} – {attr.rangeBounds.max} (
                      {tr(locale, 'addım', 'step', 'шаг')} {attr.rangeBounds.step})
                    </span>
                  </PanelSection>
                ) : null}
              </Panel>
            ))
          )}
        </div>
      ) : activeSection === 'engine' ? (
        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Truck size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>
                {tr(locale, 'Çatdırılma və Dəstək', 'Shipping & Support', 'Доставка и поддержка')}
              </span>
            </span>
          }
        >
          <PanelSection>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1.5 max-w-2xl">
                <p className="text-[14px] font-semibold" style={{ color: 'var(--text)' }}>
                  {tr(
                    locale,
                    'Çatdırılma və müştəri dəstəyi ayarları Mağaza Admin Panelinə köçürülüb',
                    'Shipping and customer support settings have moved to the Store Admin Panel',
                    'Настройки доставки и поддержки перенесены в панель управления магазином',
                  )}
                </p>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-2)' }}>
                  {tr(
                    locale,
                    'Çatdırılma tariflərini, pulsuz çatdırılma limitlərini, WhatsApp/telefon əlaqələrini və FAQ suallarını birbaşa Mağaza Admin Panelindən idarə edin. Mövcud ayarlarınız konfiqurasiyada qorunub saxlanılır.',
                    'Manage shipping methods, delivery fees, WhatsApp/phone contacts, and storefront FAQs directly from Store Operations. Existing shipping and support settings remain safely preserved in your configuration.',
                    'Управляйте способами доставки, тарифами, контактами WhatsApp/телефона и FAQ прямо в разделе операций магазина. Существующие настройки сохранены в конфигурации.',
                  )}
                </p>
              </div>
              <Button
                variant="primary"
                trailingIcon={<ArrowRight size={16} />}
                onClick={() => navigate(`/admin/stores/${tenantId}/shipping-support`)}
              >
                {tr(
                  locale,
                  'Çatdırılma və Dəstək Səhifəsinə Keç',
                  'Open Shipping & Support',
                  'Открыть доставку и поддержку',
                )}
              </Button>
            </div>
          </PanelSection>
        </Panel>
      ) : (
        <div className="studio-grid studio-grid--theme">
          <Panel
            title={
              <span className="inline-flex items-center gap-2">
                <FileCode2 size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
                <span>{t.studio.rawJsonTitle}</span>
              </span>
            }
            description={t.studio.liveSchema}
            actions={
              rawJsonDirty ? (
                <Button variant="primary" size="sm" onClick={handleApplyRawJson}>
                  {tr(
                    locale,
                    'JSON Dəyişikliklərini Tətbiq Et',
                    'Apply JSON Changes',
                    'Применить изменения JSON',
                  )}
                </Button>
              ) : (
                <Badge tone="neutral">JSON</Badge>
              )
            }
          >
            <PanelSection>
              <textarea
                ref={rawJsonRef}
                value={rawJson}
                onChange={(e) => {
                  setRawJson(e.target.value);
                  setRawJsonDirty(true);
                }}
                spellCheck={false}
                className="json-view w-full"
                style={{ maxHeight: 'none', minHeight: '620px' }}
              />
            </PanelSection>
          </Panel>

          <div className="studio-col">
            <Panel title={t.studio.validationEngine}>
              <PanelSection>{validationContent}</PanelSection>
            </Panel>

            <Panel title={t.studio.versionHistory}>
              <PanelSection>{versionHistoryContent}</PanelSection>
            </Panel>
          </div>
        </div>
      )}

      <Modal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        title={t.studio.presetModalTitle}
        description={t.studio.presetModalSubtitle}
        size="lg"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {VERTICAL_PRESETS.map((preset) => {
            const meta = tr(
              locale,
              preset.az,
              preset.en,
              VERTICAL_PRESET_RU[preset.id] ?? preset.en,
            );
            const previewDoc = preset.build(tenantId ?? '');
            return (
              <Panel
                key={preset.id}
                title={meta.name}
                description={meta.strategyLabel}
                actions={<Badge tone="info">{preset.placementBadge}</Badge>}
              >
                <PanelSection>
                  <div className="flex flex-col gap-4">
                    <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-2)' }}>
                      {meta.description}
                    </p>
                    <div
                      className="flex items-center justify-between font-mono text-[12px] tabular pt-3 border-t"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <span>
                        {previewDoc.attributes.length} {t.studio.presetAttributesCount}
                      </span>
                      <span>
                        {previewDoc.filters.length} {t.studio.presetFiltersCount}
                      </span>
                    </div>
                    <Button
                      variant="primary"
                      block
                      leadingIcon={<Sparkles size={16} />}
                      onClick={() => {
                        syncDoc(preset.build(tenantId!));
                        setPresetModalOpen(false);
                        toast.info(`${meta.name} ${t.studio.presetAppliedToast}`);
                      }}
                    >
                      {t.studio.presetApplyBtn}
                    </Button>
                  </div>
                </PanelSection>
              </Panel>
            );
          })}
        </div>
      </Modal>

      <Modal
        open={attrModalOpen}
        onClose={() => setAttrModalOpen(false)}
        title={t.studio.addAttrModalTitle}
        description={t.studio.addAttrModalSubtitle}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAttrModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="primary" onClick={handleAddAttribute}>
              {t.studio.addAttrSubmit}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="form-section__grid">
            <Field label={t.studio.attrKey}>
              {(id) => (
                <TextInput
                  id={id}
                  type="text"
                  placeholder="ram_gb"
                  value={newAttrKey}
                  onChange={(e) => setNewAttrKey(e.target.value)}
                />
              )}
            </Field>
            <Field label={t.studio.attrDisplayName}>
              {(id) => (
                <TextInput
                  id={id}
                  type="text"
                  placeholder={tr(locale, 'RAM Tutumu', 'RAM Capacity', 'Объём RAM')}
                  value={newAttrName}
                  onChange={(e) => setNewAttrName(e.target.value)}
                />
              )}
            </Field>
          </div>

          <div className="form-section__grid">
            <Field label={t.studio.dataType}>
              {(id) => (
                <Select
                  id={id}
                  value={newAttrType}
                  onChange={(e) => setNewAttrType(e.target.value as ConfigAttributeDataType)}
                  options={DATA_TYPE_OPTIONS}
                />
              )}
            </Field>
            <Field label={t.studio.unitOptional}>
              {(id) => (
                <TextInput
                  id={id}
                  type="text"
                  placeholder={tr(locale, 'GB, sm, kq...', 'GB, cm, kg...', 'ГБ, см, кг...')}
                  value={newAttrUnit}
                  onChange={(e) => setNewAttrUnit(e.target.value)}
                />
              )}
            </Field>
          </div>

          {(newAttrType === 'select' || newAttrType === 'multi-select') && (
            <Field label={t.studio.optionsHint}>
              {(id) => (
                <TextInput
                  id={id}
                  type="text"
                  value={newAttrOptionsRaw}
                  onChange={(e) => setNewAttrOptionsRaw(e.target.value)}
                />
              )}
            </Field>
          )}

          {newAttrType === 'range' && (
            <div className="form-section__grid form-section__grid--3">
              <Field label={t.studio.min}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    value={newAttrMin}
                    onChange={(e) => setNewAttrMin(Number(e.target.value))}
                  />
                )}
              </Field>
              <Field label={t.studio.max}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    value={newAttrMax}
                    onChange={(e) => setNewAttrMax(Number(e.target.value))}
                  />
                )}
              </Field>
              <Field label={t.studio.step}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    value={newAttrStep}
                    onChange={(e) => setNewAttrStep(Number(e.target.value))}
                  />
                )}
              </Field>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(widgetModalSlot)}
        onClose={closeWidgetModal}
        title={
          editingNavId
            ? tr(
                locale,
                'Naviqasiya Elementini Redaktə Et',
                'Edit Navigation Item',
                'Редактировать пункт навигации',
              )
            : editingBannerId
              ? tr(locale, 'Banneri Redaktə Et', 'Edit Banner', 'Редактировать баннер')
              : `${t.studio.addWidgetModalTitlePrefix} ${widgetModalSlot ? slotTitle(widgetModalSlot) : ''}`
        }
        description={t.studio.addWidgetModalSubtitle}
        footer={
          <>
            <Button variant="ghost" onClick={closeWidgetModal}>
              {t.common.cancel}
            </Button>
            <Button variant="primary" onClick={handleAddWidget}>
              {editingNavId || editingBannerId
                ? tr(locale, 'Yadda Saxla', 'Save', 'Сохранить')
                : t.studio.placeInSlot}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {widgetModalSlot ? (
            <div
              className="p-3 rounded-xl border"
              style={{
                background: 'var(--surface-2)',
                borderColor: 'var(--border)',
              }}
            >
              <SlotPlacementPreview
                slotKey={widgetModalSlot}
                slotDisplayName={
                  slotDefs.find((s) => s.slotKey === widgetModalSlot)?.displayName
                }
                layoutOrientation={
                  slotDefs.find((s) => s.slotKey === widgetModalSlot)?.layoutOrientation
                }
                maxWidgets={
                  slotDefs.find((s) => s.slotKey === widgetModalSlot)?.maxWidgets
                }
                compact
              />
            </div>
          ) : null}

          {(() => {
            const modalAllowed = slotDefs.find(
              (s) => s.slotKey === widgetModalSlot,
            )?.allowedWidgetTypes;
            const canModalFilter =
              !modalAllowed || modalAllowed.some((w) => w !== 'search');
            const canModalSearch =
              !modalAllowed || modalAllowed.includes('search');
            return (
              <div
                className="segmented"
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    widgetModalSlot === 'header' || widgetModalSlot === 'top_bar'
                      ? 'repeat(4, minmax(0, 1fr))'
                      : 'repeat(3, minmax(0, 1fr))',
                }}
              >
                <button
                  type="button"
                  disabled={!canModalFilter || editingNavId !== null || editingBannerId !== null}
                  onClick={() => {
                    setWidgetKind('filter');
                    const nextAttr = widgetAttrKey || doc.attributes[0]?.key || 'built_in:category';
                    setWidgetAttrKey(nextAttr);
                    const compat = getCompatibleFilterTypes(nextAttr, modalAllowed, doc.attributes);
                    if (compat.length > 0 && !compat.includes(widgetFilterType)) {
                      setWidgetFilterType(compat[0]);
                    }
                  }}
                  className={cn(
                    'segmented__item',
                    widgetKind === 'filter' && 'is-selected',
                  )}
                >
                  <Sliders size={16} aria-hidden />
                  <span>{t.studio.filterWidget}</span>
                </button>
                <button
                  type="button"
                  disabled={!canModalSearch || editingNavId !== null || editingBannerId !== null}
                  onClick={() => {
                    setWidgetKind('search');
                    if (widgetAttrKey.startsWith('built_in:')) {
                      setWidgetAttrKey('');
                    }
                  }}
                  className={cn(
                    'segmented__item',
                    widgetKind === 'search' && 'is-selected',
                  )}
                >
                  <Search size={16} aria-hidden />
                  <span>{t.studio.searchWidget}</span>
                </button>
                {widgetModalSlot === 'header' || widgetModalSlot === 'top_bar' ? (
                  <button
                    type="button"
                    disabled={editingBannerId !== null}
                    onClick={() => setWidgetKind('nav')}
                    className={cn(
                      'segmented__item',
                      widgetKind === 'nav' && 'is-selected',
                    )}
                  >
                    <Link2 size={16} aria-hidden />
                    <span>{t.studio.navWidget}</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={editingNavId !== null}
                  onClick={() => setWidgetKind('banner')}
                  className={cn(
                    'segmented__item',
                    widgetKind === 'banner' && 'is-selected',
                  )}
                >
                  <Megaphone size={16} aria-hidden />
                  <span>{tr(locale, 'Banner', 'Banner', 'Баннер')}</span>
                </button>
              </div>
            );
          })()}

          {widgetKind === 'banner' ? (
            <div className="flex flex-col gap-3">
              <div className="form-section__grid">
                <Field label={tr(locale, 'Banner Başlığı', 'Banner Title', 'Заголовок баннера')}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={tr(
                        locale,
                        'Yeni Mövsüm Kolleksiyası',
                        'Season Collection',
                        'Новая сезонная коллекция',
                      )}
                      value={bannerTitle}
                      onChange={(e) => setBannerTitle(e.target.value)}
                    />
                  )}
                </Field>
                <Field label={tr(locale, 'Nişan (Badge)', 'Badge', 'Бейдж')}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={tr(locale, 'YENİ MƏHSULLAR', 'NEW ARRIVALS', 'НОВИНКИ')}
                      value={bannerBadgeText}
                      onChange={(e) => setBannerBadgeText(e.target.value)}
                    />
                  )}
                </Field>
              </div>
              <Field label={tr(locale, 'Alt mətn', 'Subtitle', 'Подзаголовок')}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="text"
                    placeholder={tr(
                      locale,
                      'Qısa elan və ya kampaniya mətni...',
                      'Short announcement or promo summary...',
                      'Краткое объявление или описание акции...',
                    )}
                    value={bannerSubtitle}
                    onChange={(e) => setBannerSubtitle(e.target.value)}
                  />
                )}
              </Field>
              <Field label={tr(locale, 'Şəkil URL', 'Image URL', 'URL изображения')}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="text"
                    placeholder="https://..."
                    value={bannerImageUrl}
                    onChange={(e) => setBannerImageUrl(e.target.value)}
                  />
                )}
              </Field>
              <div className="form-section__grid">
                <Field label={tr(locale, 'Düymə mətni', 'Button Label', 'Текст кнопки')}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={tr(locale, 'İndi Bax', 'Shop Now', 'Смотреть')}
                      value={bannerCtaLabel}
                      onChange={(e) => setBannerCtaLabel(e.target.value)}
                    />
                  )}
                </Field>
                <Field label={tr(locale, 'Düymə linki', 'Button URL', 'Ссылка кнопки')}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder="https://... /s/store"
                      value={bannerCtaUrl}
                      onChange={(e) => setBannerCtaUrl(e.target.value)}
                    />
                  )}
                </Field>
              </div>
            </div>
          ) : widgetKind === 'nav' ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="field__label">{t.studio.navQuickPresets}</span>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setWidgetDisplayName(t.studio.navPresetHome);
                      setWidgetId('nav-home');
                      setNavTargetType('home');
                      setNavTargetValue('');
                    }}
                  >
                    + {t.studio.navPresetHome}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setWidgetDisplayName(t.studio.navPresetAbout);
                      setWidgetId('nav-about');
                      setNavTargetType('page');
                      setNavTargetValue('haqqimizda');
                      setNavPageTitle(t.studio.navPresetAbout);
                      setNavPageContent(
                        tr(
                          locale,
                          'Mağazamız haqqında ətraflı məlumat. Keyfiyyətli məhsullar və sürətli çatdırılma.',
                          'Detailed information about our store. Quality products and fast delivery.',
                          'Подробная информация о нашем магазине. Качественные товары и быстрая доставка.',
                        ),
                      );
                    }}
                  >
                    + {t.studio.navPresetAbout}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setWidgetDisplayName(t.studio.navPresetContact);
                      setWidgetId('nav-contact');
                      setNavTargetType('page');
                      setNavTargetValue('elaqe');
                      setNavPageTitle(t.studio.navPresetContact);
                      setNavPageContent(
                        tr(
                          locale,
                          'Telefon: +994 50 000 00 00\nÜnvan: Bakı şəhəri',
                          'Phone: +994 50 000 00 00\nAddress: Baku',
                          'Телефон: +994 50 000 00 00\nАдрес: г. Баку',
                        ),
                      );
                    }}
                  >
                    + {t.studio.navPresetContact}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setWidgetDisplayName(t.studio.navPresetTrack);
                      setWidgetId('nav-track');
                      setNavTargetType('track_order');
                      setNavTargetValue('');
                    }}
                  >
                    + {t.studio.navPresetTrack}
                  </Button>
                </div>
              </div>

              <div className="form-section__grid">
                <Field label={t.studio.navLabel}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={t.studio.navPresetAbout}
                      value={widgetDisplayName}
                      onChange={(e) => setWidgetDisplayName(e.target.value)}
                    />
                  )}
                </Field>
                <Field label={t.studio.navTargetType}>
                  {(id) => (
                    <Select
                      id={id}
                      value={navTargetType}
                      onChange={(e) => setNavTargetType(e.target.value as NavigationTargetType)}
                      options={[
                        { value: 'home', label: t.studio.navTargetTypes.home },
                        { value: 'page', label: t.studio.navTargetTypes.page },
                        { value: 'track_order', label: t.studio.navTargetTypes.track_order },
                        { value: 'category', label: t.studio.navTargetTypes.category },
                        { value: 'url', label: t.studio.navTargetTypes.url },
                      ]}
                    />
                  )}
                </Field>
              </div>

              {navTargetType === 'page' || navTargetType === 'category' || navTargetType === 'url' ? (
                <Field label={t.studio.navTargetValue}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={
                        navTargetType === 'url'
                          ? 'https://example.com'
                          : navTargetType === 'category'
                            ? 'laptops'
                            : 'haqqimizda'
                      }
                      value={navTargetValue}
                      onChange={(e) => setNavTargetValue(e.target.value)}
                    />
                  )}
                </Field>
              ) : null}

              {navTargetType === 'page' ? (
                <>
                  <Field label={t.studio.navPageTitle}>
                    {(id) => (
                      <TextInput
                        id={id}
                        type="text"
                        value={navPageTitle}
                        onChange={(e) => setNavPageTitle(e.target.value)}
                      />
                    )}
                  </Field>
                  <Field label={t.studio.navPageContent}>
                    {(id) => (
                      <textarea
                        id={id}
                        rows={3}
                        value={navPageContent}
                        onChange={(e) => setNavPageContent(e.target.value)}
                        className="w-full p-3 border text-[14px] outline-none"
                        style={{
                          borderColor: 'var(--border-strong)',
                          borderRadius: 'var(--r-control)',
                          background: 'var(--surface)',
                        }}
                      />
                    )}
                  </Field>
                </>
              ) : null}
            </div>
          ) : (
            <>
              <div className="form-section__grid">
                <Field label={t.studio.customDisplayName}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={
                        widgetKind === 'filter'
                          ? tr(
                              locale,
                              'Texniki göstəricilər',
                              'Technical Specs',
                              'Технические характеристики',
                            )
                          : tr(locale, 'Sürətli axtarış', 'Quick Search', 'Быстрый поиск')
                      }
                      value={widgetDisplayName}
                      onChange={(e) => setWidgetDisplayName(e.target.value)}
                    />
                  )}
                </Field>
                <Field label={t.studio.widgetIdOptional}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={t.studio.autoGenerated}
                      value={widgetId}
                      onChange={(e) => setWidgetId(e.target.value)}
                    />
                  )}
                </Field>
              </div>

              <Field label={t.studio.targetAttribute}>
                {(id) => (
                  <Select
                    id={id}
                    value={widgetAttrKey}
                    onChange={(e) => {
                      const nextKey = e.target.value;
                      setWidgetAttrKey(nextKey);
                      const allowed = slotDefs.find((s) => s.slotKey === widgetModalSlot)
                        ?.allowedWidgetTypes;
                      const compat = getCompatibleFilterTypes(nextKey, allowed, doc.attributes);
                      if (compat.length > 0 && !compat.includes(widgetFilterType)) {
                        setWidgetFilterType(compat[0]);
                      }
                    }}
                    options={[
                      {
                        value: '',
                        label:
                          widgetKind === 'search'
                            ? tr(
                                locale,
                                'Başlıq, SKU, təsvir (standart)',
                                'Title, SKU, description (built-in)',
                                'Название, SKU, описание (встроенные)',
                              )
                            : t.studio.selectAttribute,
                      },
                      ...(widgetKind === 'filter'
                        ? [
                            {
                              value: 'built_in:price',
                              label: tr(
                                locale,
                                'Qiymət aralığı (daxili)',
                                'Price range (built-in)',
                                'Диапазон цен (встроенный)',
                              ),
                            },
                            {
                              value: 'built_in:category',
                              label: tr(
                                locale,
                                'Kateqoriya (daxili)',
                                'Category (built-in)',
                                'Категория (встроенная)',
                              ),
                            },
                          ]
                        : []),
                      ...doc.attributes.map((attr) => ({
                        value: attr.key,
                        label: `${attr.key} (${attr.dataType})`,
                      })),
                    ]}
                  />
                )}
              </Field>

              {widgetKind === 'filter' ? (
                (() => {
                  const compat = getCompatibleFilterTypes(
                    widgetAttrKey,
                    slotDefs.find((s) => s.slotKey === widgetModalSlot)?.allowedWidgetTypes,
                    doc.attributes,
                  );
                  return (
                    <Field label={t.studio.filterUiType}>
                      {(id) =>
                        compat.length === 0 && widgetAttrKey ? (
                          <div
                            className="p-3 rounded-lg border font-mono text-[12px]"
                            style={{
                              background: 'var(--red-50)',
                              borderColor: 'var(--red-line)',
                              color: 'var(--red-700)',
                            }}
                          >
                            VAL-FLT-003: {widgetAttrKey} ↔ {widgetModalSlot}
                          </div>
                        ) : (
                          <Select
                            id={id}
                            value={widgetFilterType}
                            onChange={(e) =>
                              setWidgetFilterType(e.target.value as ConfigFilterType)
                            }
                            options={compat.map((ft) => ({ value: ft, label: ft }))}
                          />
                        )
                      }
                    </Field>
                  );
                })()
              ) : (
                <div className="form-section__grid">
                  <Field label={t.studio.placeholderLabel}>
                    {(id) => (
                      <TextInput
                        id={id}
                        type="text"
                        value={widgetPlaceholder}
                        onChange={(e) => setWidgetPlaceholder(e.target.value)}
                      />
                    )}
                  </Field>
                  <Field label={t.studio.matchStrategy}>
                    {(id) => (
                      <Select
                        id={id}
                        value={widgetMatchStrategy}
                        onChange={(e) =>
                          setWidgetMatchStrategy(e.target.value as ConfigMatchStrategy)
                        }
                        options={[
                          { value: 'contains', label: 'contains' },
                          { value: 'prefix', label: 'prefix' },
                        ]}
                      />
                    )}
                  </Field>
                </div>
              )}
            </>
          )}
        </div>
      </Modal>

      {hoveredSlot && !widgetModalSlot && !presetModalOpen ? (
        <div
          aria-live="polite"
          className="studio-floating-preview fixed bottom-6 right-6 z-40 w-[320px] rounded-2xl p-4 pointer-events-none border"
          style={{
            background: 'var(--navy-900)',
            borderColor: 'var(--navy-line)',
            color: 'var(--navy-text)',
            boxShadow: 'var(--shadow-modal)',
          }}
        >
          <SlotPlacementPreview
            slotKey={hoveredSlot}
            slotDisplayName={slotDefs.find((s) => s.slotKey === hoveredSlot)?.displayName}
            layoutOrientation={
              slotDefs.find((s) => s.slotKey === hoveredSlot)?.layoutOrientation
            }
            maxWidgets={slotDefs.find((s) => s.slotKey === hoveredSlot)?.maxWidgets}
            darkShell
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingDiscardAction)}
        tone="danger"
        title={tr(
          locale,
          'Yadda saxlanmamış dəyişikliklər var',
          'Discard unsaved changes?',
          'Отменить несохранённые изменения?',
        )}
        description={tr(
          locale,
          'Qaralamanı yadda saxlamadan davam etsəniz, son düzəlişləriniz itəcək.',
          'Your latest edits have not been saved yet. Continuing will discard them.',
          'Ваши последние правки ещё не сохранены. Продолжение приведёт к их потере.',
        )}
        confirmLabel={tr(locale, 'Bəli, dəyişiklikləri at', 'Discard changes', 'Да, отменить')}
        onClose={() => setPendingDiscardAction(null)}
        onConfirm={() => {
          const fn = pendingDiscardAction;
          setPendingDiscardAction(null);
          fn?.();
        }}
      />
    </div>
  );
}
