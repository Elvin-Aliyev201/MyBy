import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Blocks,
  CheckCircle2,
  ChevronDown,
  Code2,
  Eye,
  FileCode2,
  GripVertical,
  LayoutGrid,
  Lightbulb,
  Link2,
  Megaphone,
  MessageCircle,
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
import { useTranslation } from '@/i18n/useTranslation';
import { getErrorGuidance, getErrorHelpLabels } from '@/i18n/errorHelp';
import { VERTICAL_PRESETS } from '@/data/verticalPresets';
import { DEFAULT_THEME } from '@/lib/themeTokens';
import { cn } from '@/lib/cn';
import { SlotPlacementPreview } from '@/components/studio/SlotPlacementPreview';
import { ThemeEditorSection } from '@/components/studio/ThemeEditorSection';
import { SemanticBuilderSection } from '@/components/studio/builder/SemanticBuilderSection';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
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
  formatCurrency,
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
  type ShippingMethodConfig,
  type StoreConfigDocument,
  type StoreConfigVersionResponse,
  type SupportConfig,
  type SupportFaqItemConfig,
  type TenantResponse,
} from '@/types/api';

function buildEmptyConfig(storeId: string): StoreConfigDocument {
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
        displayName: 'Catalog Search',
        placeholder: 'Search products...',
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
        label: 'Ana Səhifə',
        targetType: 'home',
        targetValue: '',
        placementSlot: 'header',
        sortOrder: 1,
        enabled: true,
      },
      {
        id: 'nav-track',
        label: 'Sifarişi İzlə',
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
      workingHours: 'Hər gün 09:00 – 21:00',
      faqs: [],
    },
    layout: {
      activeSlots: ['header', 'left_sidebar', 'above_product_grid'],
      slotTitles: {
        left_sidebar: 'Filters',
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
  descAz: string;
  descEn: string;
  keys: (keyof ModulesConfig)[];
}[] = [
  {
    id: 'core',
    titleAz: 'Əsas Ticarət',
    titleEn: 'Core Commerce',
    descAz: 'Məhsul kataloqu, kateqoriyalar, brendlər, səbət və sifariş axını.',
    descEn: 'Product catalog, categories, brands, cart, and checkout flow.',
    keys: ['products', 'categories', 'brands', 'cart', 'orders'],
  },
  {
    id: 'discovery',
    titleAz: 'Kəşf & Dizayn',
    titleEn: 'Discovery & Layout',
    descAz: 'Dinamik atribut sxemi, filtr vidjetləri, axtarış və reklam bannerləri.',
    descEn: 'Dynamic attribute schema, filter widgets, search, and promotional banners.',
    keys: ['attributes', 'filters', 'search', 'banners'],
  },
  {
    id: 'conversion',
    titleAz: 'Konversiya & Marketinq',
    titleEn: 'Conversion & Marketing',
    descAz: 'Məhsul variantları, seçilmişlər, müqayisə, rəylər və promo kuponlar.',
    descEn: 'Product variants, wishlist, compare, reviews, and promo coupons.',
    keys: ['variants', 'wishlist', 'compare', 'reviews', 'coupons'],
  },
  {
    id: 'operations',
    titleAz: 'Əməliyyat & Dəstək',
    titleEn: 'Operations & Support',
    descAz: 'Çatdırılma tarifləri, müştəri kabineti və WhatsApp / FAQ dəstəyi.',
    descEn: 'Shipping rates, customer accounts, and WhatsApp / FAQ support.',
    keys: ['shipping', 'customers', 'support'],
  },
];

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
    rawSectionParam === 'builder' ||
    rawSectionParam === 'theme' ||
    rawSectionParam === 'modules' ||
    rawSectionParam === 'attributes' ||
    rawSectionParam === 'engine' ||
    rawSectionParam === 'versions'
      ? rawSectionParam
      : 'layout';

  const [doc, setDoc] = useState<StoreConfigDocument>(() =>
    buildEmptyConfig(tenantId ?? ''),
  );
  const [selectedVersion, setSelectedVersion] =
    useState<StoreConfigVersionResponse | null>(null);
  const [rawJson, setRawJson] = useState('');
  const [rawJsonDirty, setRawJsonDirty] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const lastHydratedTenantRef = useRef<string | null>(null);
  const rawJsonRef = useRef<HTMLTextAreaElement | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [valPulse, setValPulse] = useState(false);
  const [liveValidationErrors, setLiveValidationErrors] = useState<ProblemValidationError[]>([]);
  const [hoveredSlot, setHoveredSlot] = useState<ConfigPlacementSlot | null>(null);
  const [presetModalOpen, setPresetModalOpen] = useState(false);

  const [attrModalOpen, setAttrModalOpen] = useState(false);
  const [newAttrKey, setNewAttrKey] = useState('');
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrType, setNewAttrType] = useState<ConfigAttributeDataType>('select');
  const [newAttrUnit, setNewAttrUnit] = useState('');
  const [newAttrOptionsRaw, setNewAttrOptionsRaw] = useState('s:Small, m:Medium, l:Large');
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
  const [widgetPlaceholder, setWidgetPlaceholder] = useState('Search catalog...');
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

  const [shippingModalOpen, setShippingModalOpen] = useState(false);
  const [shipName, setShipName] = useState('');
  const [shipDesc, setShipDesc] = useState('');
  const [shipPrice, setShipPrice] = useState('5');
  const [shipFreeOver, setShipFreeOver] = useState('');
  const [shipDays, setShipDays] = useState('');

  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');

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
        const empty = buildEmptyConfig(tenantId);
        setSelectedVersion(null);
        setDoc(empty);
        setRawJson(JSON.stringify(empty, null, 2));
        return;
      }
      const latest = versions[0];
      setSelectedVersion(latest);
      const parsed = safeParseJson<StoreConfigDocument>(
        latest.configJson,
        buildEmptyConfig(tenantId),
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
      navigateSection('layout');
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
      locale === 'en' ? 'JSON applied to visual editor.' : 'JSON vizual redaktora tətbiq edildi.',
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
  }

  function handleAddShippingMethod() {
    if (!shipName.trim()) {
      toast.error(locale === 'en' ? 'Shipping method name is required' : 'Çatdırılma tarifinin adı tələb olunur');
      return;
    }
    const parsedPrice = Number(shipPrice);
    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      Math.round(parsedPrice * 100) / 100 !== parsedPrice
    ) {
      toast.error(
        locale === 'en'
          ? 'Enter a valid non-negative price with at most 2 decimal places'
          : 'Qiymət 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
      );
      return;
    }
    let parsedFreeOver: number | null = null;
    if (shipFreeOver.trim()) {
      const freeOverVal = Number(shipFreeOver);
      if (
        !Number.isFinite(freeOverVal) ||
        freeOverVal < 0 ||
        Math.round(freeOverVal * 100) / 100 !== freeOverVal
      ) {
        toast.error(
          locale === 'en'
            ? 'Free-over threshold must be a non-negative number with at most 2 decimal places'
            : 'Pulsuz çatdırılma limiti 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
        );
        return;
      }
      parsedFreeOver = freeOverVal;
    }
    const cleanId =
      shipName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '') || `ship-${Date.now()}`;
    const existing = doc.shippingMethods ?? [];
    const nextMethod: ShippingMethodConfig = {
      id: existing.some((m) => m.id === cleanId) ? `${cleanId}-${Date.now()}` : cleanId,
      name: shipName.trim(),
      description: shipDesc.trim() || null,
      price: parsedPrice,
      freeOverAmount: parsedFreeOver,
      estimatedDays: shipDays.trim() || null,
      enabled: true,
    };
    syncDoc({
      ...doc,
      shippingMethods: [...existing, nextMethod],
    });
    setShipName('');
    setShipDesc('');
    setShipPrice('5');
    setShipFreeOver('');
    setShipDays('');
    setShippingModalOpen(false);
    toast.success(
      locale === 'en'
        ? `Shipping method "${nextMethod.name}" added`
        : `"${nextMethod.name}" çatdırılma tarifi əlavə edildi`,
    );
  }

  function handleToggleShippingMethod(methodId: string) {
    syncDoc({
      ...doc,
      shippingMethods: (doc.shippingMethods ?? []).map((m) =>
        m.id === methodId ? { ...m, enabled: !m.enabled } : m,
      ),
    });
  }

  function handleRemoveShippingMethod(methodId: string) {
    syncDoc({
      ...doc,
      shippingMethods: (doc.shippingMethods ?? []).filter((m) => m.id !== methodId),
    });
  }

  function updateSupportConfig(patch: Partial<SupportConfig>) {
    const current: SupportConfig = doc.support ?? {
      whatsAppPhone: '+994 55 892 32 81',
      supportPhone: '+994 55 892 32 81',
      workingHours: 'Hər gün 09:00 – 21:00',
      faqs: [],
    };
    syncDoc({
      ...doc,
      support: {
        ...current,
        ...patch,
      },
    });
  }

  function handleAddFaq() {
    if (!faqQuestion.trim() || !faqAnswer.trim()) {
      toast.error(
        locale === 'en'
          ? 'Both FAQ question and answer are required'
          : 'Sual və cavab sahələri tələb olunur',
      );
      return;
    }
    const existingFaqs = doc.support?.faqs ?? [];
    const nextFaq: SupportFaqItemConfig = {
      id: `faq-${Date.now()}`,
      question: faqQuestion.trim(),
      answer: faqAnswer.trim(),
    };
    updateSupportConfig({ faqs: [...existingFaqs, nextFaq] });
    setFaqQuestion('');
    setFaqAnswer('');
    setFaqModalOpen(false);
    toast.success(locale === 'en' ? 'FAQ item added' : 'FAQ sualı əlavə edildi');
  }

  function handleRemoveFaq(faqId: string) {
    updateSupportConfig({
      faqs: (doc.support?.faqs ?? []).filter((f) => f.id !== faqId),
    });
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
        toast.error(locale === 'en' ? 'Banner title is required' : 'Banner başlığı tələb olunur');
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
        toast.success(locale === 'en' ? 'Banner updated.' : 'Banner yeniləndi.');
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
      toast.success(locale === 'en' ? 'Banner added to slot.' : 'Banner slota əlavə edildi.');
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
          locale === 'en' ? 'Navigation item updated.' : 'Naviqasiya elementi yeniləndi.',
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
        placeholder: widgetPlaceholder.trim() || 'Search...',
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
  }

  function handleRemoveFilter(filterId: string) {
    syncDoc({ ...doc, filters: doc.filters.filter((f) => f.id !== filterId) });
  }

  function handleRemoveSearch(searchId: string) {
    syncDoc({ ...doc, search: doc.search.filter((s) => s.id !== searchId) });
  }

  function handleRemoveNav(navId: string) {
    syncDoc({
      ...doc,
      navigation: (doc.navigation ?? []).filter((n) => n.id !== navId),
    });
  }

  function handleRemoveBanner(bannerId: string) {
    syncDoc({
      ...doc,
      banners: (doc.banners ?? []).filter((b) => b.id !== bannerId),
    });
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
          const code =
            'code' in err
              ? (err.code ?? 'VAL-ERR')
              : ((err as ConfigValidationErrorItem).Code ?? 'VAL-ERR');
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
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="danger">{code}</Badge>
                    {guidance ? (
                      <span className="text-[12px] font-semibold">
                        {guidance.title}
                      </span>
                    ) : null}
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
            onClick={() => {
              setSelectedVersion(version);
              const parsed = safeParseJson<StoreConfigDocument>(
                version.configJson,
                buildEmptyConfig(tenantId!),
              );
              syncDoc(parsed, false);
            }}
            className="w-full text-left p-3 rounded-xl border transition-colors flex flex-col gap-1.5"
            style={{
              borderColor: isSelected ? 'var(--blue-500)' : 'var(--border)',
              background: isSelected ? 'var(--blue-50)' : 'var(--surface)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[13px] font-semibold tabular">
                v{version.versionNumber}.0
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
              heading={locale === 'en' ? 'Select store' : 'Mağaza seç'}
              items={tenants.map((store) => ({
                id: store.id,
                label: store.name,
                selected: store.id === activeTenant.id,
                onSelect: () =>
                  navigate(`/admin/stores/${store.id}/studio?section=${activeSection}`),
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

          {isDirty ? (
            <Badge tone="warning" dot>
              {locale === 'en' ? 'Unsaved changes' : 'Yayımlanmamış dəyişikliklər'}
            </Badge>
          ) : null}

          {activeValidationList.length > 0 ? (
            <Button
              variant="danger"
              size="sm"
              leadingIcon={<ShieldAlert size={16} />}
              onClick={() => navigateSection('versions')}
            >
              {activeValidationList.length}{' '}
              {locale === 'en' ? 'Validation Issue(s)' : 'Yoxlama Xətası'}
            </Button>
          ) : null}
        </div>

        <div className="studio-head__actions">
          <Button
            variant="secondary"
            leadingIcon={<Sparkles size={16} />}
            data-help-key="loadSample"
            onClick={() => setPresetModalOpen(true)}
          >
            {t.studio.loadSample}
          </Button>

          <Button
            variant="secondary"
            leadingIcon={
              activeSection === 'versions' ? <LayoutGrid size={16} /> : <Code2 size={16} />
            }
            data-help-key="rawJson"
            onClick={handleToggleJsonSection}
          >
            {activeSection === 'versions' ? t.studio.visualMap : t.studio.rawJson}
          </Button>

          <Button
            variant="secondary"
            leadingIcon={<Save size={16} />}
            data-help-key="saveDraft"
            onClick={handleSaveDraft}
            disabled={upsertMutation.isPending}
          >
            {t.studio.saveDraft}
          </Button>

          <Button
            variant="soft"
            leadingIcon={<CheckCircle2 size={16} />}
            data-help-key="validateConfig"
            onClick={handleValidateNow}
            disabled={isValidating}
          >
            {t.studio.validate}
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
                  ? locale === 'en'
                    ? 'Active Slot Preview'
                    : 'Aktiv Slot Ön İzləməsi'
                  : locale === 'en'
                    ? 'Storefront Slot Map'
                    : 'Vitrin Slot Xəritəsi'
              }
              actions={
                <Badge tone="neutral">
                  {hoveredSlot ?? (locale === 'en' ? 'Hover any slot' : 'Slota yaxınlaşdırın')}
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
                  {locale === 'en'
                    ? 'Open Semantic Drag & Drop Builder'
                    : 'Tam Semantik Drag & Drop Builder-i Aç'}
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
                          <span lang="en" className="font-mono text-[12px] font-semibold">
                            SLOT: {slotKey.toUpperCase()}
                          </span>
                          {slotDef ? (
                            <Badge tone="neutral">
                              max {slotDef.maxWidgets} · {slotDef.layoutOrientation}
                            </Badge>
                          ) : null}
                          <Badge
                            tone={isHovered ? 'info' : 'neutral'}
                            icon={<Eye size={14} />}
                          >
                            {t.common.preview}
                          </Badge>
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
                          className="rounded-lg border border-dashed p-3 text-center font-mono text-[12px]"
                          style={{
                            borderColor: 'var(--border-strong)',
                            color: 'var(--text-3)',
                          }}
                        >
                          {t.studio.noWidgetsInSlot} {slotKey}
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
                                  aria-label={
                                    locale === 'en' ? 'Edit banner' : 'Banneri redaktə et'
                                  }
                                >
                                  <Pencil size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveBanner(banner.id)}
                                  aria-label={
                                    locale === 'en' ? 'Delete banner' : 'Banneri sil'
                                  }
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
                                  aria-label={
                                    locale === 'en'
                                      ? 'Edit navigation item'
                                      : 'Naviqasiya elementini redaktə et'
                                  }
                                >
                                  <Pencil size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveNav(nav.id)}
                                  aria-label={
                                    locale === 'en'
                                      ? 'Delete navigation item'
                                      : 'Naviqasiya elementini sil'
                                  }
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
                                aria-label={`Delete ${sw.displayName}`}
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
                                  <GripVertical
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
                                  aria-label={`Delete ${fw.displayName}`}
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
                                aria-label={`Move ${fw.displayName} slot`}
                                options={PLACEMENT_SLOTS.map((s) => ({
                                  value: s,
                                  label: s,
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
                {locale === 'en' ? 'Details & JSON' : 'Təfərrüat & JSON'}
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
            description={
              locale === 'en'
                ? 'Toggle capabilities for this storefront. Active modules also control which operational tools appear in the Store Admin Panel after publishing.'
                : 'Bu mağaza üçün modulları aktiv və ya deaktiv edin. Yayımlandıqdan sonra Mağaza Admin Panelinin menyusu da aktiv modullara uyğun yenilənir.'
            }
            actions={
              <Badge tone="success" dot>
                <span className="tabular">
                  {enabledModuleCount} / {MODULE_ITEMS.length}{' '}
                  {locale === 'en' ? 'active' : 'aktiv'}
                </span>
              </Badge>
            }
          />

          {MODULE_GROUPS.map((group) => (
            <Panel
              key={group.id}
              title={locale === 'en' ? group.titleEn : group.titleAz}
              description={locale === 'en' ? group.descEn : group.descAz}
            >
              <PanelSection>
                <div className="flex flex-col gap-4">
                  {group.keys.map((key) => (
                    <Switch
                      key={key}
                      checked={Boolean(doc.modules?.[key])}
                      onChange={() => handleToggleModule(key)}
                      label={t.studio.modules[key]}
                      description={`modules.${key}`}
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
            description={
              locale === 'en'
                ? 'Define vertical-agnostic product specifications (RAM, Size, Color, Material) used in filters and search.'
                : 'Məhsullara əlavə olunacaq fərdi xüsusiyyətləri (RAM, Ölçü, Rəng, Material) və tiplərini təyin edin.'
            }
            actions={
              <>
                <Badge tone="neutral">
                  <span className="tabular">
                    {doc.attributes.length} {locale === 'en' ? 'defined' : 'atribut'}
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
                    aria-label={`Delete ${attr.key}`}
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
                      {attr.rangeBounds.min} – {attr.rangeBounds.max} (step{' '}
                      {attr.rangeBounds.step})
                    </span>
                  </PanelSection>
                ) : null}
              </Panel>
            ))
          )}
        </div>
      ) : activeSection === 'engine' ? (
        <div className="studio-grid studio-grid--theme">
          <Panel
            title={
              <span className="inline-flex items-center gap-2">
                <Truck size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
                <span>{locale === 'en' ? 'Shipping Methods' : 'Çatdırılma Tarifləri'}</span>
              </span>
            }
            actions={
              <Button
                variant="primary"
                size="sm"
                leadingIcon={<Plus size={16} />}
                onClick={() => setShippingModalOpen(true)}
              >
                {t.common.add}
              </Button>
            }
          >
            <PanelSection>
              <div className="flex flex-col gap-3">
                {doc.modules?.shipping &&
                (doc.shippingMethods ?? []).filter((m) => m.enabled).length === 0 ? (
                  <div
                    className="p-3.5 rounded-xl border flex items-start gap-2.5"
                    style={{
                      background: 'var(--amber-50)',
                      borderColor: 'var(--amber-line)',
                      color: 'var(--amber-700)',
                    }}
                  >
                    <AlertTriangle size={18} className="shrink-0 mt-0.5" aria-hidden />
                    <p className="text-[13px] leading-relaxed">
                      {locale === 'en'
                        ? 'Shipping is enabled, but no active shipping methods are configured. Storefront checkout will fail with NoShippingMethodsConfigured until at least one method is added and enabled.'
                        : 'Çatdırılma modulu aktivdir, lakin heç bir aktiv çatdırılma tarifi yoxdur. Ən azı bir aktiv çatdırılma tarifi əlavə edilməyənə qədər sifariş rəsmiləşdirməsi (checkout) NoShippingMethodsConfigured xətası ilə uğursuz olacaq.'}
                    </p>
                  </div>
                ) : null}

                {(doc.shippingMethods ?? []).length === 0 ? (
                  <div
                    className="rounded-xl border border-dashed p-6 text-center text-[13px]"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-3)' }}
                  >
                    {locale === 'en'
                      ? 'No shipping methods configured yet. Add courier or pickup rates.'
                      : 'Hələ çatdırılma tarifi yoxdur. Kuryer və ya mağazadan təhvil əlavə edin.'}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {(doc.shippingMethods ?? []).map((method) => (
                      <div
                        key={method.id}
                        className="p-3.5 rounded-xl border flex items-center justify-between gap-3"
                        style={{
                          background: 'var(--surface-2)',
                          borderColor: 'var(--border)',
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-semibold truncate">{method.name}</p>
                          {method.description ? (
                            <p
                              className="text-[12px] truncate"
                              style={{ color: 'var(--text-2)' }}
                            >
                              {method.description}
                            </p>
                          ) : null}
                          <p
                            className="font-mono text-[12px] truncate tabular mt-1"
                            style={{ color: 'var(--text-3)' }}
                          >
                            {method.price === 0
                              ? locale === 'en'
                                ? 'Free'
                                : 'Pulsuz'
                              : formatCurrency(method.price)}
                            {method.freeOverAmount != null
                              ? ` · ${locale === 'en' ? 'Free ≥' : 'Pulsuz ≥'} ${method.freeOverAmount}`
                              : ''}
                            {method.estimatedDays ? ` · ${method.estimatedDays}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={method.enabled}
                            onClick={() => handleToggleShippingMethod(method.id)}
                            className={cn('switch', method.enabled && 'is-on')}
                          >
                            <span className="switch__thumb" />
                          </button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveShippingMethod(method.id)}
                            aria-label={`Delete ${method.name}`}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </PanelSection>
          </Panel>

          <Panel
            title={
              <span className="inline-flex items-center gap-2">
                <MessageCircle size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
                <span>
                  {locale === 'en' ? 'Support (WhatsApp & FAQ)' : 'Dəstək (WhatsApp & FAQ)'}
                </span>
              </span>
            }
            actions={
              <Button
                variant="primary"
                size="sm"
                leadingIcon={<Plus size={16} />}
                onClick={() => setFaqModalOpen(true)}
              >
                FAQ
              </Button>
            }
          >
            <PanelSection>
              <div className="form-section__grid">
                <Field label={locale === 'en' ? 'WhatsApp Phone' : 'WhatsApp Nömrəsi'}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="tel"
                      value={doc.support?.whatsAppPhone ?? '+994 55 892 32 81'}
                      onChange={(e) =>
                        updateSupportConfig({
                          whatsAppPhone: e.target.value,
                          supportPhone: doc.support?.supportPhone || e.target.value,
                        })
                      }
                      placeholder="+994 55 892 32 81"
                    />
                  )}
                </Field>

                <Field label={locale === 'en' ? 'Working Hours' : 'İş Saatları'}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      value={doc.support?.workingHours ?? 'Hər gün 09:00 – 21:00'}
                      onChange={(e) =>
                        updateSupportConfig({ workingHours: e.target.value })
                      }
                      placeholder="Hər gün 09:00 – 21:00"
                    />
                  )}
                </Field>
              </div>
            </PanelSection>

            <PanelSection title="FAQ">
              {(doc.support?.faqs ?? []).length === 0 ? (
                <div
                  className="rounded-xl border border-dashed p-6 text-center text-[13px]"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-3)' }}
                >
                  {locale === 'en'
                    ? 'No FAQ entries yet. Add common shopper questions.'
                    : 'Hələ FAQ yoxdur. Tez-tez verilən sualları əlavə edin.'}
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {(doc.support?.faqs ?? []).map((faq) => (
                    <div
                      key={faq.id}
                      className="p-3.5 rounded-xl border flex items-start justify-between gap-2"
                      style={{
                        background: 'var(--surface-2)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold">{faq.question}</p>
                        <p className="text-[12px] mt-1" style={{ color: 'var(--text-2)' }}>
                          {faq.answer}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFaq(faq.id)}
                        aria-label={`Delete ${faq.question}`}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </PanelSection>
          </Panel>
        </div>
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
                  {locale === 'en'
                    ? 'Apply JSON Changes'
                    : 'JSON Dəyişikliklərini Tətbiq Et'}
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
            const meta = preset[locale];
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
        open={shippingModalOpen}
        onClose={() => setShippingModalOpen(false)}
        title={locale === 'en' ? 'Add Shipping Method' : 'Çatdırılma Tarifi Əlavə Et'}
        description={
          locale === 'en'
            ? 'Configure delivery fee, free-shipping threshold, and estimated delivery window.'
            : 'Çatdırılma qiymətini, pulsuz çatdırılma limitini və təxmini müddəti təyin edin.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setShippingModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="primary" onClick={handleAddShippingMethod}>
              {t.common.add}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label={locale === 'en' ? 'Method Name' : 'Tarif Adı'}>
            {(id) => (
              <TextInput
                id={id}
                type="text"
                placeholder={locale === 'en' ? 'Baku Courier' : 'Bakı Kuryer'}
                value={shipName}
                onChange={(e) => setShipName(e.target.value)}
              />
            )}
          </Field>

          <Field label={locale === 'en' ? 'Description (Optional)' : 'Təsvir (İstəyə bağlı)'}>
            {(id) => (
              <TextInput
                id={id}
                type="text"
                placeholder={
                  locale === 'en'
                    ? 'Doorstep delivery across the city'
                    : 'Şəhərdaxili qapıya çatdırılma'
                }
                value={shipDesc}
                onChange={(e) => setShipDesc(e.target.value)}
              />
            )}
          </Field>

          <div className="form-section__grid form-section__grid--3">
            <Field label={locale === 'en' ? 'Price (AZN)' : 'Qiymət (AZN)'}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min="0"
                  step="0.01"
                  value={shipPrice}
                  onChange={(e) => setShipPrice(e.target.value)}
                />
              )}
            </Field>
            <Field label={locale === 'en' ? 'Free Over (Optional)' : 'Pulsuz Limit'}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="150"
                  value={shipFreeOver}
                  onChange={(e) => setShipFreeOver(e.target.value)}
                />
              )}
            </Field>
            <Field label={locale === 'en' ? 'Est. Time' : 'Müddət'}>
              {(id) => (
                <TextInput
                  id={id}
                  type="text"
                  placeholder={locale === 'en' ? '1-2 days' : '1-2 gün'}
                  value={shipDays}
                  onChange={(e) => setShipDays(e.target.value)}
                />
              )}
            </Field>
          </div>
        </div>
      </Modal>

      <Modal
        open={faqModalOpen}
        onClose={() => setFaqModalOpen(false)}
        title={locale === 'en' ? 'Add FAQ Item' : 'Tez-tez Verilən Sual Əlavə Et'}
        description={
          locale === 'en'
            ? 'Displayed inside the floating storefront support widget.'
            : 'Vitrin səhifəsindəki üzən dəstək vidjetində göstərilir.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setFaqModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="primary" onClick={handleAddFaq}>
              {t.common.add}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label={locale === 'en' ? 'Question' : 'Sual'}>
            {(id) => (
              <TextInput
                id={id}
                type="text"
                placeholder={
                  locale === 'en'
                    ? 'How long does delivery take?'
                    : 'Çatdırılma neçə günə həyata keçirilir?'
                }
                value={faqQuestion}
                onChange={(e) => setFaqQuestion(e.target.value)}
              />
            )}
          </Field>
          <Field label={locale === 'en' ? 'Answer' : 'Cavab'}>
            {(id) => (
              <textarea
                id={id}
                rows={3}
                placeholder={
                  locale === 'en'
                    ? 'Baku orders arrive within 1–2 business days.'
                    : 'Bakı daxilində sifarişlər 1–2 iş günü ərzində çatdırılır.'
                }
                value={faqAnswer}
                onChange={(e) => setFaqAnswer(e.target.value)}
                className="w-full p-3 border text-[14px] outline-none"
                style={{
                  borderColor: 'var(--border-strong)',
                  borderRadius: 'var(--r-control)',
                  background: 'var(--surface)',
                }}
              />
            )}
          </Field>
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
                  placeholder="RAM Tutumu"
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
                  placeholder="GB, sm, kq..."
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
            ? locale === 'en'
              ? 'Edit Navigation Item'
              : 'Naviqasiya Elementini Redaktə Et'
            : editingBannerId
              ? locale === 'en'
                ? 'Edit Banner'
                : 'Banneri Redaktə Et'
              : `${t.studio.addWidgetModalTitlePrefix} ${widgetModalSlot ?? ''}`
        }
        description={t.studio.addWidgetModalSubtitle}
        footer={
          <>
            <Button variant="ghost" onClick={closeWidgetModal}>
              {t.common.cancel}
            </Button>
            <Button variant="primary" onClick={handleAddWidget}>
              {editingNavId || editingBannerId
                ? locale === 'en'
                  ? 'Save'
                  : 'Yadda Saxla'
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

          <div
            className="segmented"
            style={{ display: 'grid', gridTemplateColumns: widgetModalSlot === 'header' || widgetModalSlot === 'top_bar' ? 'repeat(4, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))' }}
          >
            <button
              type="button"
              disabled={editingNavId !== null || editingBannerId !== null}
              onClick={() => {
                setWidgetKind('filter');
                const nextAttr = widgetAttrKey || doc.attributes[0]?.key || 'built_in:category';
                setWidgetAttrKey(nextAttr);
                const allowed = slotDefs.find((s) => s.slotKey === widgetModalSlot)
                  ?.allowedWidgetTypes;
                const compat = getCompatibleFilterTypes(nextAttr, allowed, doc.attributes);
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
              disabled={editingNavId !== null || editingBannerId !== null}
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
              <span>Banner</span>
            </button>
          </div>

          {widgetKind === 'banner' ? (
            <div className="flex flex-col gap-3">
              <div className="form-section__grid">
                <Field label={locale === 'en' ? 'Banner Title' : 'Banner Başlığı'}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={
                        locale === 'en' ? 'Season Collection' : 'Yeni Mövsüm Kolleksiyası'
                      }
                      value={bannerTitle}
                      onChange={(e) => setBannerTitle(e.target.value)}
                    />
                  )}
                </Field>
                <Field label="Badge">
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={locale === 'en' ? 'NEW ARRIVALS' : 'YENİ MƏHSULLAR'}
                      value={bannerBadgeText}
                      onChange={(e) => setBannerBadgeText(e.target.value)}
                    />
                  )}
                </Field>
              </div>
              <Field label={locale === 'en' ? 'Subtitle' : 'Alt mətn'}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="text"
                    placeholder={
                      locale === 'en'
                        ? 'Short announcement or promo summary...'
                        : 'Qısa elan və ya kampaniya mətni...'
                    }
                    value={bannerSubtitle}
                    onChange={(e) => setBannerSubtitle(e.target.value)}
                  />
                )}
              </Field>
              <Field label={locale === 'en' ? 'Image URL' : 'Şəkil URL'}>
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
                <Field label={locale === 'en' ? 'Button Label' : 'Düymə mətni'}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      placeholder={locale === 'en' ? 'Shop Now' : 'İndi Bax'}
                      value={bannerCtaLabel}
                      onChange={(e) => setBannerCtaLabel(e.target.value)}
                    />
                  )}
                </Field>
                <Field label={locale === 'en' ? 'Button URL' : 'Düymə linki'}>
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
                        'Mağazamız haqqında ətraflı məlumat. Keyfiyyətli məhsullar və sürətli çatdırılma.',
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
                      setNavPageContent('Telefon: +994 50 000 00 00\nÜnvan: Bakı şəhəri');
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
                        widgetKind === 'filter' ? 'Texniki göstəricilər' : 'Sürətli axtarış'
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
                            ? 'title, sku, description'
                            : t.studio.selectAttribute,
                      },
                      ...(widgetKind === 'filter'
                        ? [
                            { value: 'built_in:price', label: 'built_in:price (range)' },
                            {
                              value: 'built_in:category',
                              label: 'built_in:category (category)',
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
          className="fixed bottom-6 right-6 z-40 w-[320px] rounded-2xl p-4 pointer-events-none hidden md:block xl:hidden border"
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
    </div>
  );
}
