import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Blocks,
  CheckCircle2,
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
import { SlotPlacementPreview } from '@/components/studio/SlotPlacementPreview';
import { ThemeEditorSection } from '@/components/studio/ThemeEditorSection';
import { Modal, StatusPill } from '@/components/ui/Primitives';
import {
  configStatusLabel,
  extractProblemMessage,
  extractProblemValidationErrors,
  formatCurrency,
  formatDateTime,
  safeParseJson,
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

type StudioSection = 'layout' | 'theme' | 'modules' | 'attributes' | 'engine' | 'versions';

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
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const helpLabels = getErrorHelpLabels(locale);

  const rawSectionParam = searchParams.get('section');
  const activeSection: StudioSection =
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

  return (
    <div className="flex flex-col min-h-[calc(100vh-3.5rem)]">
      {/* Studio Action Subbar */}
      <div className="glass-bar border-b border-outline px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="font-headline text-[18px] font-semibold text-on-surface">
            {t.studio.title}
          </h1>
          {selectedVersion ? (
            <StatusPill
              tone={
                selectedVersion.status === ConfigVersionStatus.Published
                  ? 'active'
                  : activeValidationList.length > 0
                    ? 'error'
                    : 'draft'
              }
              label={`v${selectedVersion.versionNumber} · ${configStatusLabel(
                selectedVersion.status,
              )}`}
              mono
            />
          ) : (
            <StatusPill tone="draft" label={t.studio.newDraft} mono />
          )}

          {activeValidationList.length > 0 ? (
            <button
              type="button"
              onClick={() => navigateSection('versions')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-surface border border-outline font-mono text-[11px] font-semibold text-on-rose-surface hover:opacity-90"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {activeValidationList.length}{' '}
                {locale === 'en' ? 'Validation Issue(s)' : 'Yoxlama Xətası'}
              </span>
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-help-key="loadSample"
            onClick={() => setPresetModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.studio.loadSample}</span>
          </button>

          <button
            type="button"
            data-help-key="rawJson"
            onClick={handleToggleJsonSection}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border rounded font-label text-[12px] font-medium ${
              activeSection === 'versions'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline hover:bg-surface-container'
            }`}
          >
            {activeSection === 'versions' ? (
              <LayoutGrid className="w-3.5 h-3.5" />
            ) : (
              <Code2 className="w-3.5 h-3.5" />
            )}
            <span>
              {activeSection === 'versions' ? t.studio.visualMap : t.studio.rawJson}
            </span>
          </button>

          <button
            type="button"
            data-help-key="saveDraft"
            onClick={handleSaveDraft}
            disabled={upsertMutation.isPending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{t.studio.saveDraft}</span>
          </button>

          <button
            type="button"
            data-help-key="validateConfig"
            onClick={handleValidateNow}
            disabled={isValidating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{t.studio.validate}</span>
          </button>

          <button
            type="button"
            data-help-key="publishLive"
            onClick={handlePublishNow}
            disabled={isPublishing}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-primary text-on-primary rounded font-label text-[12px] font-medium hover:opacity-90 active:scale-[0.98] disabled:opacity-50 transition-all"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{t.studio.publishLive}</span>
          </button>
        </div>
      </div>

      {/* Section Content Area */}
      {activeSection === 'layout' ? (
        <div className="flex-1 p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                {t.studio.mapTitle}
              </h2>
              <span className="font-mono text-[11px] text-on-surface-variant">
                {doc.layout.activeSlots.length} {t.studio.slotsActiveSuffix}
              </span>
            </div>

            <div className="glass-surface border border-outline rounded-xl p-4 flex flex-col gap-3">
              {PLACEMENT_SLOTS.map((slotKey, slotIdx) => {
                const slotDef = slotDefs.find((s) => s.slotKey === slotKey);
                const isSlotActive = doc.layout.activeSlots.includes(slotKey);
                const slotFilters = doc.filters.filter((f) => f.placementSlot === slotKey);
                const slotSearches = doc.search.filter((s) => s.placementSlot === slotKey);
                const slotNavs = (doc.navigation ?? []).filter((n) => n.placementSlot === slotKey);
                const slotBanners = (doc.banners ?? []).filter((b) => b.placementSlot === slotKey);
                const isHovered = hoveredSlot === slotKey;

                return (
                  <div
                    key={slotKey}
                    onMouseEnter={() => setHoveredSlot(slotKey)}
                    onMouseLeave={() =>
                      setHoveredSlot((curr) => (curr === slotKey ? null : curr))
                    }
                    onFocus={() => setHoveredSlot(slotKey)}
                    className={`border rounded-lg p-3.5 flex flex-col gap-2.5 transition-all ${
                      isHovered
                        ? 'border-primary bg-white/85 shadow-sm'
                        : isSlotActive
                          ? 'border-outline bg-white/60 backdrop-blur-sm'
                          : 'border-dashed border-outline bg-white/35 opacity-70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-medium text-on-surface-variant uppercase">
                          SLOT: {slotKey}
                        </span>
                        {slotDef ? (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface border border-outline text-on-surface-variant">
                            max {slotDef.maxWidgets} · {slotDef.layoutOrientation}
                          </span>
                        ) : null}
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                            isHovered
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface text-on-surface-variant border-outline'
                          }`}
                        >
                          <Eye className="w-2.5 h-2.5" />
                          <span>{t.common.preview}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-help-key={slotIdx === 0 ? 'addWidget' : undefined}
                          onClick={() => {
                            const allowedFilters = (slotDef?.allowedWidgetTypes ?? []).filter(
                              (w) => w !== 'search',
                            );
                            const canFilter = allowedFilters.length > 0;
                            const canSearch = (slotDef?.allowedWidgetTypes ?? []).includes('search');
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
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-outline bg-surface font-label text-[11px] font-medium hover:border-primary"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{t.studio.addWidget}</span>
                        </button>
                        <button
                          type="button"
                          data-help-key={slotIdx === 0 ? 'toggleSlot' : undefined}
                          onClick={() => handleToggleSlot(slotKey)}
                          className={`px-2 py-1 rounded font-mono text-[10px] border ${
                            isSlotActive
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface text-on-surface-variant border-outline'
                          }`}
                        >
                          {isSlotActive ? t.studio.slotActive : t.studio.slotDisabled}
                        </button>
                      </div>
                    </div>

                    {slotSearches.length === 0 &&
                    slotFilters.length === 0 &&
                    slotNavs.length === 0 &&
                    slotBanners.length === 0 ? (
                      <div className="border border-dashed border-outline-strong rounded p-3 text-center font-mono text-[11px] text-on-surface-variant">
                        {t.studio.noWidgetsInSlot} {slotKey}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {slotBanners.map((banner) => (
                          <div
                            key={banner.id}
                            className="p-2.5 bg-surface border border-outline rounded flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Megaphone className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                              <div className="min-w-0">
                                <p className="font-label text-[12px] font-medium text-on-surface truncate">
                                  {banner.title}
                                </p>
                                <p className="font-mono text-[10px] text-on-surface-variant truncate">
                                  banner{banner.badgeText ? ` · ${banner.badgeText}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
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
                                className="text-on-surface-variant hover:text-primary p-1"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveBanner(banner.id)}
                                aria-label={
                                  locale === 'en' ? 'Delete banner' : 'Banneri sil'
                                }
                                className="text-on-surface-variant hover:text-status-error p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}

                        {slotNavs.map((nav) => (
                          <div
                            key={nav.id}
                            className="p-2.5 bg-surface border border-outline rounded flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Link2 className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                              <div className="min-w-0">
                                <p className="font-label text-[12px] font-medium text-on-surface truncate">
                                  {nav.label}
                                </p>
                                <p className="font-mono text-[10px] text-on-surface-variant truncate">
                                  nav · {nav.targetType}
                                  {nav.targetValue ? ` (${nav.targetValue})` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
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
                                className="text-on-surface-variant hover:text-primary p-1"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveNav(nav.id)}
                                className="text-on-surface-variant hover:text-status-error p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}

                        {slotSearches.map((sw) => (
                          <div
                            key={sw.id}
                            className="p-2.5 bg-surface border border-outline rounded flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Search className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                              <div className="min-w-0">
                                <p className="font-label text-[12px] font-medium text-on-surface truncate">
                                  {sw.displayName}
                                </p>
                                <p className="font-mono text-[10px] text-on-surface-variant truncate">
                                  search · {sw.matchStrategy}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveSearch(sw.id)}
                              className="text-on-surface-variant hover:text-status-error p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        {slotFilters.map((fw) => (
                          <div
                            key={fw.id}
                            className="p-2.5 bg-surface border border-outline rounded flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <GripVertical className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                              <div className="min-w-0">
                                <p className="font-label text-[12px] font-medium text-on-surface truncate">
                                  {fw.displayName}
                                </p>
                                <p className="font-mono text-[10px] text-on-surface-variant truncate">
                                  {fw.filterType} → {fw.targetAttributes.join(', ')}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <select
                                value={fw.placementSlot}
                                onChange={(e) =>
                                  handleMoveFilterSlot(
                                    fw.id,
                                    e.target.value as ConfigPlacementSlot,
                                  )
                                }
                                aria-label={`Move ${fw.displayName} slot`}
                                className="px-1.5 py-0.5 bg-surface-container-low border border-outline rounded font-mono text-[10px]"
                              >
                                {PLACEMENT_SLOTS.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRemoveFilter(fw.id)}
                                className="text-on-surface-variant hover:text-status-error p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="lg:col-span-4 flex flex-col gap-4 lg:sticky lg:top-20">
            <div className="glass-obsidian rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-white/70">
                  {hoveredSlot
                    ? locale === 'en'
                      ? 'Active Slot Preview'
                      : 'Aktiv Slot Ön İzləməsi'
                    : locale === 'en'
                      ? 'Storefront Slot Map'
                      : 'Vitrin Slot Xəritəsi'}
                </span>
                <span className="font-mono text-[10px] text-white/60">
                  {hoveredSlot ?? (locale === 'en' ? 'Hover any slot' : 'Slota yaxınlaşdırın')}
                </span>
              </div>
              <SlotPlacementPreview
                slotKey={previewSlotKey}
                slotDisplayName={previewSlotDef?.displayName}
                layoutOrientation={previewSlotDef?.layoutOrientation}
                maxWidgets={previewSlotDef?.maxWidgets}
                darkShell
              />
            </div>

            <div className="glass-surface border border-outline rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-[14px] font-semibold text-on-surface">
                  {t.studio.validationEngine}
                </h3>
                <button
                  type="button"
                  onClick={() => navigateSection('versions')}
                  className="inline-flex items-center gap-1 font-label text-[11px] font-medium text-primary hover:underline"
                >
                  <span>{locale === 'en' ? 'Details & JSON' : 'Təfərrüat & JSON'}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {activeValidationList.length > 0 ? (
                <div className="p-3 rounded-lg bg-rose-surface border border-outline flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-status-error shrink-0" />
                    <span className="font-label text-[12px] font-medium text-on-rose-surface">
                      {activeValidationList.length}{' '}
                      {locale === 'en' ? 'issue(s) found' : 'xəta aşkarlandı'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateSection('versions')}
                    className="px-2.5 py-1 rounded bg-surface border border-outline font-label text-[11px] font-medium text-on-surface hover:bg-surface-container"
                  >
                    {locale === 'en' ? 'Inspect' : 'Bax'}
                  </button>
                </div>
              ) : selectedVersion?.status === ConfigVersionStatus.Validated ||
                selectedVersion?.status === ConfigVersionStatus.Published ? (
                <div className="flex items-center gap-2 text-on-surface">
                  <span className="w-2 h-2 rounded-full bg-status-active dot-breathe shrink-0" />
                  <span className="font-mono text-[11px]">{t.studio.valPassedSchema}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-status-draft shrink-0" />
                  <span className="font-mono text-[11px]">{t.studio.valClickHint}</span>
                </div>
              )}
            </div>
          </aside>
        </div>
      ) : activeSection === 'theme' ? (
        <ThemeEditorSection
          theme={doc.theme}
          onChange={(nextTheme) => syncDoc({ ...doc, theme: nextTheme })}
          locale={locale}
        />
      ) : activeSection === 'modules' ? (
        <div className="flex-1 p-6 max-w-5xl w-full mx-auto flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <Blocks className="w-5 h-5 text-primary" />
                <h2 className="font-headline text-[22px] font-bold tracking-tight text-on-surface">
                  {t.studio.moduleSwitches}
                </h2>
                <StatusPill
                  tone="active"
                  label={`${enabledModuleCount} / ${MODULE_ITEMS.length} ${
                    locale === 'en' ? 'active' : 'aktiv'
                  }`}
                  mono
                />
              </div>
              <p className="font-body text-[13px] text-on-surface-variant">
                {locale === 'en'
                  ? 'Toggle capabilities for this storefront. Active modules also control which operational tools appear in the Store Admin Panel after publishing.'
                  : 'Bu mağaza üçün modulları aktiv və ya deaktiv edin. Yayımlandıqdan sonra Mağaza Admin Panelinin menyusu da aktiv modullara uyğun yenilənir.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {MODULE_GROUPS.map((group) => (
              <section
                key={group.id}
                className="glass-surface border border-outline rounded-xl p-5 flex flex-col gap-3.5"
              >
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-headline text-[15px] font-semibold text-on-surface">
                    {locale === 'en' ? group.titleEn : group.titleAz}
                  </h3>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    {locale === 'en' ? group.descEn : group.descAz}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  {group.keys.map((key) => {
                    const enabled = Boolean(doc.modules?.[key]);
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-outline bg-surface-container-low"
                      >
                        <div className="min-w-0 pr-3">
                          <span className="font-label text-[13px] font-medium text-on-surface block">
                            {t.studio.modules[key]}
                          </span>
                          <span className="font-mono text-[10px] text-on-surface-variant">
                            modules.{key}
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          onClick={() => handleToggleModule(key)}
                          className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                            enabled
                              ? 'bg-primary justify-end'
                              : 'bg-outline-strong justify-start'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full bg-on-primary" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      ) : activeSection === 'attributes' ? (
        <div className="flex-1 p-6 max-w-5xl w-full mx-auto flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-5 h-5 text-primary" />
                <h2 className="font-headline text-[22px] font-bold tracking-tight text-on-surface">
                  {t.studio.customAttributes}
                </h2>
                <StatusPill
                  tone="neutral"
                  label={`${doc.attributes.length} ${
                    locale === 'en' ? 'defined' : 'atribut'
                  }`}
                  mono
                />
              </div>
              <p className="font-body text-[13px] text-on-surface-variant">
                {locale === 'en'
                  ? 'Define vertical-agnostic product specifications (RAM, Size, Color, Material) used in filters and search.'
                  : 'Məhsullara əlavə olunacaq fərdi xüsusiyyətləri (RAM, Ölçü, Rəng, Material) və tiplərini təyin edin.'}
              </p>
            </div>

            <button
              type="button"
              data-help-key="addAttribute"
              onClick={() => setAttrModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              <span>{t.studio.addAttrSubmit}</span>
            </button>
          </div>

          {doc.attributes.length === 0 ? (
            <div className="glass-surface border border-dashed border-outline-strong rounded-xl p-10 text-center flex flex-col items-center gap-3">
              <p className="font-body text-[14px] text-on-surface-variant max-w-md">
                {t.studio.noAttributesHint}
              </p>
              <button
                type="button"
                onClick={() => setAttrModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
              >
                <Plus className="w-4 h-4" />
                <span>{t.studio.addAttrSubmit}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {doc.attributes.map((attr) => (
                <article
                  key={attr.key}
                  className="glass-surface border border-outline rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-headline text-[15px] font-semibold text-on-surface truncate">
                        {attr.displayName}
                      </h3>
                      <p className="font-mono text-[11px] text-on-surface-variant truncate mt-0.5">
                        {attr.key} · {attr.dataType}
                        {attr.unit ? ` (${attr.unit})` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttribute(attr.key)}
                      aria-label={`Delete ${attr.key}`}
                      className="text-on-surface-variant hover:text-status-error p-1 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {attr.options && attr.options.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-outline">
                      {attr.options.map((opt) => (
                        <span
                          key={opt.value}
                          className="px-2 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[10px] text-on-surface"
                        >
                          {opt.label}
                        </span>
                      ))}
                    </div>
                  ) : attr.rangeBounds ? (
                    <div className="pt-2 border-t border-outline font-mono text-[11px] text-on-surface-variant tabular-nums">
                      {attr.rangeBounds.min} – {attr.rangeBounds.max} (step{' '}
                      {attr.rangeBounds.step})
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      ) : activeSection === 'engine' ? (
        <div className="flex-1 p-6 max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="glass-surface border border-outline rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-primary" />
                <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                  {locale === 'en' ? 'Shipping Methods' : 'Çatdırılma Tarifləri'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShippingModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-[12px] font-medium hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.common.add}</span>
              </button>
            </div>

            {(doc.modules?.shipping &&
              (doc.shippingMethods ?? []).filter((m) => m.enabled).length === 0) ? (
              <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-surface text-on-amber-surface flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="font-body text-[12px] leading-relaxed">
                  {locale === 'en'
                    ? 'Shipping is enabled, but no active shipping methods are configured. Storefront checkout will fail with NoShippingMethodsConfigured until at least one method is added and enabled.'
                    : 'Çatdırılma modulu aktivdir, lakin heç bir aktiv çatdırılma tarifi yoxdur. Ən azı bir aktiv çatdırılma tarifi əlavə edilməyənə qədər sifariş rəsmiləşdirməsi (checkout) NoShippingMethodsConfigured xətası ilə uğursuz olacaq.'}
                </p>
              </div>
            ) : null}

            {(doc.shippingMethods ?? []).length === 0 ? (
              <p className="font-body text-[13px] text-on-surface-variant py-6 text-center border border-dashed border-outline rounded-lg">
                {locale === 'en'
                  ? 'No shipping methods configured yet. Add courier or pickup rates.'
                  : 'Hələ çatdırılma tarifi yoxdur. Kuryer və ya mağazadan təhvil əlavə edin.'}
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {(doc.shippingMethods ?? []).map((method) => (
                  <div
                    key={method.id}
                    className="p-3 rounded-lg border border-outline bg-surface-container-low flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-label text-[13px] font-medium text-on-surface truncate">
                        {method.name}
                      </p>
                      {method.description ? (
                        <p className="font-body text-[11px] text-on-surface-variant truncate">
                          {method.description}
                        </p>
                      ) : null}
                      <p className="font-mono text-[11px] text-on-surface-variant truncate tabular-nums mt-0.5">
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
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={method.enabled}
                        onClick={() => handleToggleShippingMethod(method.id)}
                        className={`w-8 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                          method.enabled
                            ? 'bg-primary justify-end'
                            : 'bg-outline-strong justify-start'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full bg-on-primary" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveShippingMethod(method.id)}
                        aria-label={`Delete ${method.name}`}
                        className="text-on-surface-variant hover:text-status-error p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="glass-surface border border-outline rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-primary" />
                <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                  {locale === 'en' ? 'Support (WhatsApp & FAQ)' : 'Dəstək (WhatsApp & FAQ)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFaqModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-[12px] font-medium hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>FAQ</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium text-on-surface-variant">
                  {locale === 'en' ? 'WhatsApp Phone' : 'WhatsApp Nömrəsi'}
                </span>
                <input
                  type="tel"
                  value={doc.support?.whatsAppPhone ?? '+994 55 892 32 81'}
                  onChange={(e) =>
                    updateSupportConfig({
                      whatsAppPhone: e.target.value,
                      supportPhone: doc.support?.supportPhone || e.target.value,
                    })
                  }
                  placeholder="+994 55 892 32 81"
                  className="px-3 py-2 bg-surface border border-outline rounded-sm font-mono text-[12px] focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium text-on-surface-variant">
                  {locale === 'en' ? 'Working Hours' : 'İş Saatları'}
                </span>
                <input
                  type="text"
                  value={doc.support?.workingHours ?? 'Hər gün 09:00 – 21:00'}
                  onChange={(e) => updateSupportConfig({ workingHours: e.target.value })}
                  placeholder="Hər gün 09:00 – 21:00"
                  className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[12px] focus:border-primary focus:outline-none"
                />
              </label>
            </div>

            {(doc.support?.faqs ?? []).length === 0 ? (
              <p className="font-body text-[13px] text-on-surface-variant py-6 text-center border border-dashed border-outline rounded-lg">
                {locale === 'en'
                  ? 'No FAQ entries yet. Add common shopper questions.'
                  : 'Hələ FAQ yoxdur. Tez-tez verilən sualları əlavə edin.'}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {(doc.support?.faqs ?? []).map((faq) => (
                  <div
                    key={faq.id}
                    className="p-3 rounded-lg border border-outline bg-surface-container-low flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-label text-[13px] font-medium text-on-surface">
                        {faq.question}
                      </p>
                      <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
                        {faq.answer}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFaq(faq.id)}
                      aria-label={`Delete ${faq.question}`}
                      className="text-on-surface-variant hover:text-status-error p-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="flex-1 p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-primary" />
                <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                  {t.studio.rawJsonTitle}
                </h2>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {t.studio.liveSchema}
                </span>
              </div>
              {rawJsonDirty ? (
                <button
                  type="button"
                  onClick={handleApplyRawJson}
                  className="px-3 py-1 rounded bg-primary text-on-primary font-label text-[11px] font-medium hover:opacity-90"
                >
                  {locale === 'en' ? 'Apply JSON Changes' : 'JSON Dəyişikliklərini Tətbiq Et'}
                </button>
              ) : null}
            </div>

            <textarea
              ref={rawJsonRef}
              value={rawJson}
              onChange={(e) => {
                setRawJson(e.target.value);
                setRawJsonDirty(true);
              }}
              spellCheck={false}
              className="w-full min-h-[620px] p-4 glass-surface border border-outline rounded-xl font-mono text-[12px] text-on-surface focus:border-primary focus:outline-none"
            />
          </section>

          <aside className="lg:col-span-5 glass-surface border border-outline rounded-xl p-5 flex flex-col gap-6">
            <section className="flex flex-col gap-3">
              <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                {t.studio.validationEngine}
              </h2>

              <div
                className={`p-3.5 bg-surface-container-low border border-outline rounded-lg flex flex-col gap-2 ${
                  valPulse ? 'val-pulse-once' : ''
                }`}
              >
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
                        className="p-2.5 bg-rose-surface border border-outline rounded-lg flex flex-col gap-1.5"
                      >
                        <div className="flex items-start gap-2">
                          <ShieldAlert className="w-3.5 h-3.5 text-status-error shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface/80 border border-outline text-on-rose-surface">
                                {code}
                              </span>
                              {guidance ? (
                                <span className="font-headline text-[11px] font-semibold text-on-rose-surface">
                                  {guidance.title}
                                </span>
                              ) : null}
                            </div>
                            <p className="font-body text-[11px] text-on-rose-surface mt-1 leading-relaxed">
                              {guidance ? guidance.summary : rawDesc}
                            </p>
                          </div>
                        </div>

                        {guidance ? (
                          <div className="p-2 rounded-md bg-surface/90 border border-outline flex items-start gap-1.5">
                            <Lightbulb className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <span className="font-label text-[10px] font-semibold uppercase tracking-[0.04em] text-on-surface block">
                                {helpLabels.fixLabel}:
                              </span>
                              <p className="font-body text-[11px] text-on-surface leading-relaxed">
                                {guidance.fix}
                              </p>
                            </div>
                          </div>
                        ) : null}

                        {guidance && rawDesc ? (
                          <p className="font-mono text-[10px] text-on-rose-surface/75 break-words pl-0.5">
                            {helpLabels.technicalDetailLabel}: {rawDesc}
                          </p>
                        ) : null}
                      </div>
                    );
                  })
                ) : selectedVersion?.status === ConfigVersionStatus.Validated ||
                  selectedVersion?.status === ConfigVersionStatus.Published ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-status-active dot-breathe" />
                      <span className="font-mono text-[11px] text-on-surface">
                        {t.studio.valPassedSchema}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-status-active" />
                      <span className="font-mono text-[11px] text-on-surface">
                        {t.studio.valPassedLayout}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-status-draft" />
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {t.studio.valClickHint}
                    </span>
                  </div>
                )}
              </div>
            </section>

            <section className="flex flex-col gap-3 pt-4 border-t border-outline">
              <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                {t.studio.versionHistory}
              </h2>

              <div className="flex flex-col gap-2 max-h-96 overflow-y-auto">
                {(versionsQuery.data ?? []).map((version) => {
                  const isSelected = selectedVersion?.id === version.id;
                  const dotColor =
                    version.status === ConfigVersionStatus.Published
                      ? 'bg-status-active dot-breathe'
                      : version.status === ConfigVersionStatus.Validated
                        ? 'bg-primary'
                        : version.status === ConfigVersionStatus.Draft
                          ? 'bg-status-draft'
                          : 'bg-outline-strong';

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
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-start gap-2.5 ${
                        isSelected
                          ? 'border-primary bg-surface-container-low'
                          : 'border-outline bg-surface hover:bg-surface-container-low'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[12px] font-medium text-on-surface tabular-nums">
                            v{version.versionNumber}.0
                          </span>
                          <span className="font-label text-[11px] text-on-surface-variant">
                            {configStatusLabel(version.status)}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-on-surface-variant truncate mt-0.5">
                          {formatDateTime(version.publishedAtUtc ?? version.createdAtUtc)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* Vertical Preset Picker Modal */}
      <Modal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        title={t.studio.presetModalTitle}
        subtitle={t.studio.presetModalSubtitle}
        maxWidthClass="max-w-4xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {VERTICAL_PRESETS.map((preset) => {
            const meta = preset[locale];
            const previewDoc = preset.build(tenantId ?? '');
            return (
              <div
                key={preset.id}
                className="glass-surface border border-outline rounded-xl p-4 flex flex-col justify-between gap-4 hover:border-primary/40"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-headline text-[15px] font-semibold text-on-surface tracking-tight">
                      {meta.name}
                    </h3>
                    <span className="self-start px-2 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[10px] text-on-surface-variant">
                      {preset.placementBadge}
                    </span>
                    <span className="font-label text-[11px] font-medium text-on-surface-variant">
                      {meta.strategyLabel}
                    </span>
                  </div>
                  <p className="font-body text-[12px] text-on-surface-variant leading-relaxed">
                    {meta.description}
                  </p>
                </div>

                <div className="flex flex-col gap-3 pt-3 border-t border-outline">
                  <div className="flex items-center justify-between font-mono text-[11px] text-on-surface tabular-nums">
                    <span>
                      {previewDoc.attributes.length} {t.studio.presetAttributesCount}
                    </span>
                    <span>
                      {previewDoc.filters.length} {t.studio.presetFiltersCount}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      syncDoc(preset.build(tenantId!));
                      setPresetModalOpen(false);
                      toast.info(`${meta.name} ${t.studio.presetAppliedToast}`);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-primary text-on-primary rounded font-label text-[12px] font-medium hover:opacity-90 active:scale-[0.98] transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.studio.presetApplyBtn}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Add Shipping Method Modal */}
      <Modal
        open={shippingModalOpen}
        onClose={() => setShippingModalOpen(false)}
        title={locale === 'en' ? 'Add Shipping Method' : 'Çatdırılma Tarifi Əlavə Et'}
        subtitle={
          locale === 'en'
            ? 'Configure delivery fee, free-shipping threshold, and estimated delivery window.'
            : 'Çatdırılma qiymətini, pulsuz çatdırılma limitini və təxmini müddəti təyin edin.'
        }
      >
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">
              {locale === 'en' ? 'Method Name' : 'Tarif Adı'}
            </span>
            <input
              type="text"
              placeholder={locale === 'en' ? 'Baku Courier' : 'Bakı Kuryer'}
              value={shipName}
              onChange={(e) => setShipName(e.target.value)}
              className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">
              {locale === 'en' ? 'Description (Optional)' : 'Təsvir (İstəyə bağlı)'}
            </span>
            <input
              type="text"
              placeholder={
                locale === 'en'
                  ? 'Doorstep delivery across the city'
                  : 'Şəhərdaxili qapıya çatdırılma'
              }
              value={shipDesc}
              onChange={(e) => setShipDesc(e.target.value)}
              className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] focus:border-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {locale === 'en' ? 'Price (AZN)' : 'Qiymət (AZN)'}
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={shipPrice}
                onChange={(e) => setShipPrice(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {locale === 'en' ? 'Free Over (Optional)' : 'Pulsuz Limit'}
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="150"
                value={shipFreeOver}
                onChange={(e) => setShipFreeOver(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {locale === 'en' ? 'Est. Time' : 'Müddət'}
              </span>
              <input
                type="text"
                placeholder={locale === 'en' ? '1-2 days' : '1-2 gün'}
                value={shipDays}
                onChange={(e) => setShipDays(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-outline">
            <button
              type="button"
              onClick={() => setShippingModalOpen(false)}
              className="px-4 py-2 border border-outline rounded font-label text-[13px]"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleAddShippingMethod}
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
            >
              {t.common.add}
            </button>
          </div>
        </div>
      </Modal>

      {/* Add Support FAQ Modal */}
      <Modal
        open={faqModalOpen}
        onClose={() => setFaqModalOpen(false)}
        title={locale === 'en' ? 'Add FAQ Item' : 'Tez-tez Verilən Sual Əlavə Et'}
        subtitle={
          locale === 'en'
            ? 'Displayed inside the floating storefront support widget.'
            : 'Vitrin səhifəsindəki üzən dəstək vidjetində göstərilir.'
        }
      >
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">
              {locale === 'en' ? 'Question' : 'Sual'}
            </span>
            <input
              type="text"
              placeholder={
                locale === 'en'
                  ? 'How long does delivery take?'
                  : 'Çatdırılma neçə günə həyata keçirilir?'
              }
              value={faqQuestion}
              onChange={(e) => setFaqQuestion(e.target.value)}
              className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">
              {locale === 'en' ? 'Answer' : 'Cavab'}
            </span>
            <textarea
              rows={3}
              placeholder={
                locale === 'en'
                  ? 'Baku orders arrive within 1–2 business days.'
                  : 'Bakı daxilində sifarişlər 1–2 iş günü ərzində çatdırılır.'
              }
              value={faqAnswer}
              onChange={(e) => setFaqAnswer(e.target.value)}
              className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] focus:border-primary focus:outline-none"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2 border-t border-outline">
            <button
              type="button"
              onClick={() => setFaqModalOpen(false)}
              className="px-4 py-2 border border-outline rounded font-label text-[13px]"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleAddFaq}
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
            >
              {t.common.add}
            </button>
          </div>
        </div>
      </Modal>

      {/* Add Attribute Modal */}
      <Modal
        open={attrModalOpen}
        onClose={() => setAttrModalOpen(false)}
        title={t.studio.addAttrModalTitle}
        subtitle={t.studio.addAttrModalSubtitle}
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">{t.studio.attrKey}</span>
              <input
                type="text"
                placeholder="ram_gb"
                value={newAttrKey}
                onChange={(e) => setNewAttrKey(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.studio.attrDisplayName}
              </span>
              <input
                type="text"
                placeholder="RAM Tutumu"
                value={newAttrName}
                onChange={(e) => setNewAttrName(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">{t.studio.dataType}</span>
              <select
                value={newAttrType}
                onChange={(e) => setNewAttrType(e.target.value as ConfigAttributeDataType)}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] bg-surface focus:border-primary focus:outline-none"
              >
                {DATA_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.studio.unitOptional}
              </span>
              <input
                type="text"
                placeholder="GB, sm, kq..."
                value={newAttrUnit}
                onChange={(e) => setNewAttrUnit(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          {(newAttrType === 'select' || newAttrType === 'multi-select') && (
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.studio.optionsHint}
              </span>
              <input
                type="text"
                value={newAttrOptionsRaw}
                onChange={(e) => setNewAttrOptionsRaw(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[12px] focus:border-primary focus:outline-none"
              />
            </label>
          )}

          {newAttrType === 'range' && (
            <div className="grid grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">{t.studio.min}</span>
                <input
                  type="number"
                  value={newAttrMin}
                  onChange={(e) => setNewAttrMin(Number(e.target.value))}
                  className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">{t.studio.max}</span>
                <input
                  type="number"
                  value={newAttrMax}
                  onChange={(e) => setNewAttrMax(Number(e.target.value))}
                  className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">{t.studio.step}</span>
                <input
                  type="number"
                  value={newAttrStep}
                  onChange={(e) => setNewAttrStep(Number(e.target.value))}
                  className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                />
              </label>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-outline">
            <button
              type="button"
              onClick={() => setAttrModalOpen(false)}
              className="px-4 py-2 border border-outline rounded font-label text-[13px]"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleAddAttribute}
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
            >
              {t.studio.addAttrSubmit}
            </button>
          </div>
        </div>
      </Modal>

      {/* Add Widget to Slot Modal */}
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
        subtitle={t.studio.addWidgetModalSubtitle}
      >
        <div className="flex flex-col gap-4">
          {widgetModalSlot ? (
            <div className="p-3 bg-surface-container-low border border-outline rounded-lg">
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
            className={`grid gap-2 p-1 bg-surface-container rounded border border-outline ${
              widgetModalSlot === 'header' || widgetModalSlot === 'top_bar'
                ? 'grid-cols-2 sm:grid-cols-4'
                : 'grid-cols-3'
            }`}
          >
            <button
              type="button"
              disabled={editingNavId !== null || editingBannerId !== null}
              onClick={() => {
                setWidgetKind('filter');
                const nextAttr = widgetAttrKey || doc.attributes[0]?.key || 'built_in:category';
                setWidgetAttrKey(nextAttr);
                const allowed = slotDefs.find((s) => s.slotKey === widgetModalSlot)?.allowedWidgetTypes;
                const compat = getCompatibleFilterTypes(nextAttr, allowed, doc.attributes);
                if (compat.length > 0 && !compat.includes(widgetFilterType)) {
                  setWidgetFilterType(compat[0]);
                }
              }}
              className={`py-1.5 rounded font-label text-[12px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed ${
                widgetKind === 'filter' ? 'bg-surface text-on-surface border border-outline' : 'text-on-surface-variant'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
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
              className={`py-1.5 rounded font-label text-[12px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed ${
                widgetKind === 'search' ? 'bg-surface text-on-surface border border-outline' : 'text-on-surface-variant'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>{t.studio.searchWidget}</span>
            </button>
            {widgetModalSlot === 'header' || widgetModalSlot === 'top_bar' ? (
              <button
                type="button"
                disabled={editingBannerId !== null}
                onClick={() => setWidgetKind('nav')}
                className={`py-1.5 rounded font-label text-[12px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed ${
                  widgetKind === 'nav' ? 'bg-surface text-on-surface border border-outline' : 'text-on-surface-variant'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{t.studio.navWidget}</span>
              </button>
            ) : null}
            <button
              type="button"
              disabled={editingNavId !== null}
              onClick={() => setWidgetKind('banner')}
              className={`py-1.5 rounded font-label text-[12px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed ${
                widgetKind === 'banner' ? 'bg-surface text-on-surface border border-outline' : 'text-on-surface-variant'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Banner</span>
            </button>
          </div>

          {widgetKind === 'banner' ? (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {locale === 'en' ? 'Banner Title' : 'Banner Başlığı'}
                  </span>
                  <input
                    type="text"
                    placeholder={locale === 'en' ? 'Season Collection' : 'Yeni Mövsüm Kolleksiyası'}
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">Badge</span>
                  <input
                    type="text"
                    placeholder={locale === 'en' ? 'NEW ARRIVALS' : 'YENİ MƏHSULLAR'}
                    value={bannerBadgeText}
                    onChange={(e) => setBannerBadgeText(e.target.value)}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[12px]"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">
                  {locale === 'en' ? 'Subtitle' : 'Alt mətn'}
                </span>
                <input
                  type="text"
                  placeholder={
                    locale === 'en'
                      ? 'Short announcement or promo summary...'
                      : 'Qısa elan və ya kampaniya mətni...'
                  }
                  value={bannerSubtitle}
                  onChange={(e) => setBannerSubtitle(e.target.value)}
                  className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">
                  {locale === 'en' ? 'Image URL' : 'Şəkil URL'}
                </span>
                <input
                  type="text"
                  placeholder="https://..."
                  value={bannerImageUrl}
                  onChange={(e) => setBannerImageUrl(e.target.value)}
                  className="px-3 py-2 border border-outline rounded-sm font-mono text-[12px]"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {locale === 'en' ? 'Button Label' : 'Düymə mətni'}
                  </span>
                  <input
                    type="text"
                    placeholder={locale === 'en' ? 'Shop Now' : 'İndi Bax'}
                    value={bannerCtaLabel}
                    onChange={(e) => setBannerCtaLabel(e.target.value)}
                    className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {locale === 'en' ? 'Button URL' : 'Düymə linki'}
                  </span>
                  <input
                    type="text"
                    placeholder="https://... /s/store"
                    value={bannerCtaUrl}
                    onChange={(e) => setBannerCtaUrl(e.target.value)}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[12px]"
                  />
                </label>
              </div>
            </div>
          ) : widgetKind === 'nav' ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-[11px] text-on-surface-variant">
                  {t.studio.navQuickPresets}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setWidgetDisplayName(t.studio.navPresetHome);
                      setWidgetId('nav-home');
                      setNavTargetType('home');
                      setNavTargetValue('');
                    }}
                    className="px-2.5 py-1 rounded-full bg-surface-container border border-outline font-label text-[11px] hover:border-primary"
                  >
                    + {t.studio.navPresetHome}
                  </button>
                  <button
                    type="button"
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
                    className="px-2.5 py-1 rounded-full bg-surface-container border border-outline font-label text-[11px] hover:border-primary"
                  >
                    + {t.studio.navPresetAbout}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWidgetDisplayName(t.studio.navPresetContact);
                      setWidgetId('nav-contact');
                      setNavTargetType('page');
                      setNavTargetValue('elaqe');
                      setNavPageTitle(t.studio.navPresetContact);
                      setNavPageContent('Telefon: +994 50 000 00 00\nÜnvan: Bakı şəhəri');
                    }}
                    className="px-2.5 py-1 rounded-full bg-surface-container border border-outline font-label text-[11px] hover:border-primary"
                  >
                    + {t.studio.navPresetContact}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWidgetDisplayName(t.studio.navPresetTrack);
                      setWidgetId('nav-track');
                      setNavTargetType('track_order');
                      setNavTargetValue('');
                    }}
                    className="px-2.5 py-1 rounded-full bg-surface-container border border-outline font-label text-[11px] hover:border-primary"
                  >
                    + {t.studio.navPresetTrack}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {t.studio.navLabel}
                  </span>
                  <input
                    type="text"
                    placeholder={t.studio.navPresetAbout}
                    value={widgetDisplayName}
                    onChange={(e) => setWidgetDisplayName(e.target.value)}
                    className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {t.studio.navTargetType}
                  </span>
                  <select
                    value={navTargetType}
                    onChange={(e) => setNavTargetType(e.target.value as NavigationTargetType)}
                    className="px-3 py-2 border border-outline rounded-sm font-body text-[12px] bg-surface"
                  >
                    <option value="home">{t.studio.navTargetTypes.home}</option>
                    <option value="page">{t.studio.navTargetTypes.page}</option>
                    <option value="track_order">{t.studio.navTargetTypes.track_order}</option>
                    <option value="category">{t.studio.navTargetTypes.category}</option>
                    <option value="url">{t.studio.navTargetTypes.url}</option>
                  </select>
                </label>
              </div>

              {navTargetType === 'page' || navTargetType === 'category' || navTargetType === 'url' ? (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {t.studio.navTargetValue}
                  </span>
                  <input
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
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
              ) : null}

              {navTargetType === 'page' ? (
                <>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-medium">
                      {t.studio.navPageTitle}
                    </span>
                    <input
                      type="text"
                      value={navPageTitle}
                      onChange={(e) => setNavPageTitle(e.target.value)}
                      className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-medium">
                      {t.studio.navPageContent}
                    </span>
                    <textarea
                      rows={3}
                      value={navPageContent}
                      onChange={(e) => setNavPageContent(e.target.value)}
                      className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                    />
                  </label>
                </>
              ) : null}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {t.studio.customDisplayName}
                  </span>
                  <input
                    type="text"
                    placeholder={widgetKind === 'filter' ? 'Texniki göstəricilər' : 'Sürətli axtarış'}
                    value={widgetDisplayName}
                    onChange={(e) => setWidgetDisplayName(e.target.value)}
                    className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {t.studio.widgetIdOptional}
                  </span>
                  <input
                    type="text"
                    placeholder={t.studio.autoGenerated}
                    value={widgetId}
                    onChange={(e) => setWidgetId(e.target.value)}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">
                  {t.studio.targetAttribute}
                </span>
                <select
                  value={widgetAttrKey}
                  onChange={(e) => {
                    const nextKey = e.target.value;
                    setWidgetAttrKey(nextKey);
                    const allowed = slotDefs.find((s) => s.slotKey === widgetModalSlot)?.allowedWidgetTypes;
                    const compat = getCompatibleFilterTypes(nextKey, allowed, doc.attributes);
                    if (compat.length > 0 && !compat.includes(widgetFilterType)) {
                      setWidgetFilterType(compat[0]);
                    }
                  }}
                  className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] bg-surface"
                >
                  <option value="">
                    {widgetKind === 'search' ? 'title, sku, description' : t.studio.selectAttribute}
                  </option>
                  {widgetKind === 'filter' ? (
                    <>
                      <option value="built_in:price">built_in:price (range)</option>
                      <option value="built_in:category">built_in:category (category)</option>
                    </>
                  ) : null}
                  {doc.attributes.map((attr) => (
                    <option key={attr.key} value={attr.key}>
                      {attr.key} ({attr.dataType})
                    </option>
                  ))}
                </select>
              </label>

              {widgetKind === 'filter' ? (() => {
                const compat = getCompatibleFilterTypes(
                  widgetAttrKey,
                  slotDefs.find((s) => s.slotKey === widgetModalSlot)?.allowedWidgetTypes,
                  doc.attributes,
                );
                return (
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-medium">
                      {t.studio.filterUiType}
                    </span>
                    {compat.length === 0 && widgetAttrKey ? (
                      <div className="p-2.5 bg-rose-surface border border-outline rounded font-mono text-[11px] text-on-rose-surface">
                        VAL-FLT-003: {widgetAttrKey} ↔ {widgetModalSlot}
                      </div>
                    ) : (
                      <select
                        value={widgetFilterType}
                        onChange={(e) => setWidgetFilterType(e.target.value as ConfigFilterType)}
                        className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] bg-surface"
                      >
                        {compat.map((ft) => (
                          <option key={ft} value={ft}>
                            {ft}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                );
              })() : (
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-medium">
                      {t.studio.placeholderLabel}
                    </span>
                    <input
                      type="text"
                      value={widgetPlaceholder}
                      onChange={(e) => setWidgetPlaceholder(e.target.value)}
                      className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-medium">
                      {t.studio.matchStrategy}
                    </span>
                    <select
                      value={widgetMatchStrategy}
                      onChange={(e) => setWidgetMatchStrategy(e.target.value as ConfigMatchStrategy)}
                      className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] bg-surface"
                    >
                      <option value="contains">contains</option>
                      <option value="prefix">prefix</option>
                    </select>
                  </label>
                </div>
              )}
            </>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-outline">
            <button
              type="button"
              onClick={closeWidgetModal}
              className="px-4 py-2 border border-outline rounded font-label text-[13px]"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleAddWidget}
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
            >
              {editingNavId || editingBannerId
                ? locale === 'en'
                  ? 'Save'
                  : 'Yadda Saxla'
                : t.studio.placeInSlot}
            </button>
          </div>
        </div>
      </Modal>

      {/* Floating Slot Preview on mobile/tablet only; desktop uses the sticky inspector panel */}
      {hoveredSlot && !widgetModalSlot && !presetModalOpen ? (
        <div
          aria-live="polite"
          className="fixed bottom-6 right-6 z-40 w-[320px] glass-obsidian rounded-2xl p-4 pointer-events-none hidden md:block lg:hidden"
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
