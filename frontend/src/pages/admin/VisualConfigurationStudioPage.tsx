import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Blocks,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  ExternalLink,
  FileCode2,
  GitCompareArrows,
  LayoutGrid,
  Lightbulb,
  MoreHorizontal,
  Plus,
  Rocket,
  Save,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { configApi } from '@/api/configApi';
import { tenantsApi } from '@/api/tenantsApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { useAuthStore } from '@/stores/authStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';
import { getErrorGuidance, getErrorHelpLabels } from '@/i18n/errorHelp';
import { DEFAULT_THEME } from '@/lib/themeTokens';
import { cn } from '@/lib/cn';
import { AgencyTemplateGalleryModal } from '@/components/studio/AgencyTemplateGalleryModal';
import { ConfigVersionDiffModal } from '@/components/studio/ConfigVersionDiffModal';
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
import { HpsBrandLoader } from '@/components/brand/HpsLogo';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  configStatusLabel,
  extractProblemMessage,
  extractProblemValidationErrors,
  formatDateTime,
  safeParseJson,
  type ProblemValidationError,
} from '@/lib/format';
import {
  ConfigVersionStatus,
  TENANT_PERMISSIONS,
  type AttributeDefinitionConfig,
  type ConfigAttributeDataType,
  type ConfigValidationErrorItem,
  type ModulesConfig,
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

const MODULE_KEYS: readonly (keyof ModulesConfig)[] = [
  'products',
  'categories',
  'attributes',
  'filters',
  'search',
  'cart',
  'orders',
  'brands',
  'banners',
  'wishlist',
  'compare',
  'reviews',
  'coupons',
  'shipping',
  'variants',
  'customers',
  'support',
];

type StudioSection = 'builder' | 'theme' | 'modules' | 'attributes' | 'engine' | 'versions';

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

const DATA_TYPE_OPTIONS: { value: ConfigAttributeDataType; label: string }[] = [
  { value: 'select', label: 'select' },
  { value: 'multi-select', label: 'multi-select' },
  { value: 'range', label: 'range' },
  { value: 'boolean', label: 'boolean' },
  { value: 'text', label: 'text' },
];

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
    return 'builder';
  }
  return 'versions';
}

function formatSaveTime(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function VisualConfigurationStudioPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const setActiveTenantId = useAuthStore((s) => s.setActiveTenantId);
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);
  const canManageStudio = !accessLoading && !accessError && can(TENANT_PERMISSIONS.StudioManage);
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
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [diffModalState, setDiffModalState] = useState<{
    open: boolean;
    fromId?: string;
    toId?: string;
  }>({ open: false });

  useEffect(() => {
    if (!isDirty && !rawJsonDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, rawJsonDirty]);

  function runWithDiscardGuard(action: () => void) {
    if (isDirty || rawJsonDirty) {
      setPendingDiscardAction(() => action);
      return;
    }
    action();
  }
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
      setLastSavedAt(null);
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
      setLastSavedAt(formatSaveTime());
      queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const cloneMutation = useMutation({
    mutationFn: (versionId: string) =>
      configApi.cloneVersion(tenantId!, versionId),
    onSuccess: (cloned) => {
      toast.success(
        tr(
          locale,
          `Yeni qaralama yaradıldı: v${cloned.versionNumber}`,
          `Cloned to new draft: v${cloned.versionNumber}`,
          `Создан новый черновик: v${cloned.versionNumber}`,
        ),
      );
      setSelectedVersion(cloned);
      const parsed = safeParseJson<StoreConfigDocument>(
        cloned.configJson,
        buildEmptyConfig(tenantId!, locale),
      );
      syncDoc(parsed, false);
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
    if (!canManageStudio) return;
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
    if (!canManageStudio) return null;
    const payload = resolveCurrentPayload();
    if (!payload) return null;
    upsertMutation.mutate(payload);
    return payload;
  }

  const isBusy = upsertMutation.isPending || isValidating || isPublishing;
  const saveDraftRef = useRef(handleSaveDraft);
  saveDraftRef.current = handleSaveDraft;
  const canManageStudioRef = useRef(canManageStudio);
  canManageStudioRef.current = canManageStudio;
  const isBusyRef = useRef(isBusy);
  isBusyRef.current = isBusy;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === 's' && !event.shiftKey) {
        event.preventDefault();
        if (canManageStudioRef.current && !isBusyRef.current) {
          saveDraftRef.current();
        }
        return;
      }
      if (key === 'p' && event.shiftKey) {
        event.preventDefault();
        if (canManageStudioRef.current) {
          setPublishModalOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  async function handleValidateNow() {
    if (!canManageStudio || isValidating || isPublishing) return;
    const payload = resolveCurrentPayload();
    if (!payload) return;
    setIsValidating(true);
    try {
      const saved = await configApi.upsertDraft(tenantId!, payload);
      setSelectedVersion(saved);
      setIsDirty(false);
      setLastSavedAt(formatSaveTime());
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

  async function handlePublishNow(): Promise<boolean> {
    if (!canManageStudio || isValidating || isPublishing) return false;
    const payload = resolveCurrentPayload();
    if (!payload) return false;
    setIsPublishing(true);
    try {
      const saved = await configApi.upsertDraft(tenantId!, payload);
      setSelectedVersion(saved);
      setIsDirty(false);
      setLastSavedAt(formatSaveTime());
      const validated = await configApi.validateVersion(tenantId!, saved.id);
      setSelectedVersion(validated);
      setLiveValidationErrors([]);
      if (validated.status !== ConfigVersionStatus.Validated) {
        toast.error(t.studio.toastValIssues);
        queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
        return false;
      }
      const published = await configApi.publishVersion(tenantId!, validated.id);
      setSelectedVersion(published);
      toast.success(`v${published.versionNumber} ${t.studio.toastPublished}`);
      queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['config', 'active', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['attributes', tenantId] });
      return true;
    } catch (err) {
      const parsedErrors = extractProblemValidationErrors(err);
      if (parsedErrors.length > 0) setLiveValidationErrors(parsedErrors);
      queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
      toast.error(extractProblemMessage(err));
      return false;
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleConfirmPublish() {
    const succeeded = await handlePublishNow();
    if (succeeded) {
      setPublishModalOpen(false);
    }
  }

  function handleToggleModule(key: keyof ModulesConfig) {
    if (!canManageStudio) return;
    syncDoc({
      ...doc,
      modules: { ...doc.modules, [key]: !Boolean(doc.modules?.[key]) },
    });
  }

  function handleAddAttribute() {
    if (!canManageStudio) return;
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
    if (!canManageStudio) return;
    syncDoc({
      ...doc,
      attributes: doc.attributes.filter((a) => a.key !== key),
    });
    toast.info(
      tr(locale, `«${key}» atributu silindi.`, `Removed attribute "${key}".`, `Атрибут «${key}» удалён.`),
    );
  }

  const activeValidationList =
    liveValidationErrors.length > 0 ? liveValidationErrors : validationErrors;
  const enabledModuleCount = MODULE_KEYS.filter((key) =>
    Boolean(doc.modules?.[key]),
  ).length;
  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: () => tenantsApi.getMyTenants(),
    staleTime: 60_000,
  });
  const tenants: TenantResponse[] = tenantsQuery.data ?? [];
  const activeTenant = tenants.find((item) => item.id === tenantId) ?? null;

  useEffect(() => {
    if (!tenantsQuery.isSuccess || !tenantId || activeTenant) return;
    if (!versionsQuery.isError) return;
    if (tenants.length > 0) {
      const fallbackTenant = tenants[0];
      setActiveTenantId(fallbackTenant.id);
      navigate(`/admin/stores/${fallbackTenant.id}/studio?section=${activeSection}`, {
        replace: true,
      });
      return;
    }
    setActiveTenantId(null);
    navigate('/admin/stores', { replace: true });
  }, [
    tenantsQuery.isSuccess,
    tenantId,
    activeTenant,
    versionsQuery.isError,
    tenants,
    activeSection,
    navigate,
    setActiveTenantId,
  ]);

  const publishedVersion = useMemo(
    () =>
      (versionsQuery.data ?? []).find(
        (version) => version.status === ConfigVersionStatus.Published,
      ) ?? null,
    [versionsQuery.data],
  );

  const publishDiff = useMemo(() => {
    const publishedDoc = publishedVersion
      ? safeParseJson<StoreConfigDocument | null>(publishedVersion.configJson, null)
      : null;

    const currentDoc =
      activeSection === 'versions' && rawJsonDirty
        ? (parseConfigJson(rawJson) ?? doc)
        : doc;

    const zoneDefs: {
      key: 'header' | 'main' | 'pdp' | 'aside' | 'footer';
      label: string;
    }[] = [
      { key: 'header', label: tr(locale, 'Başlıq (Header)', 'Header', 'Шапка (Header)') },
      { key: 'main', label: tr(locale, 'Əsas Səhifə (Main)', 'Main Page', 'Главная (Main)') },
      { key: 'pdp', label: tr(locale, 'Məhsul Səhifəsi (PDP)', 'Product Page (PDP)', 'Карточка товара (PDP)') },
      { key: 'aside', label: tr(locale, 'Yan Panel & Səbət', 'Sidebar & Cart', 'Боковая панель и корзина') },
      { key: 'footer', label: tr(locale, 'Alt Hissə (Footer)', 'Footer', 'Подвал (Footer)') },
    ];

    const changedZones = zoneDefs
      .filter(({ key }) => {
        const nextZone = currentDoc.semanticLayout?.[key] ?? null;
        if (!publishedDoc) return Boolean(nextZone);
        const prevZone = publishedDoc.semanticLayout?.[key] ?? null;
        return JSON.stringify(nextZone) !== JSON.stringify(prevZone);
      })
      .map((z) => z.label);

    const themeChanged = publishedDoc
      ? JSON.stringify(currentDoc.theme ?? null) !== JSON.stringify(publishedDoc.theme ?? null)
      : Boolean(currentDoc.theme);

    const activeModules = MODULE_KEYS.filter((key) =>
      Boolean(currentDoc.modules?.[key]),
    ).length;
    const publishedModules = publishedDoc
      ? MODULE_KEYS.filter((key) => Boolean(publishedDoc.modules?.[key])).length
      : null;
    const moduleDelta = publishedModules !== null ? activeModules - publishedModules : null;

    const targetVersionNumber = selectedVersion
      ? selectedVersion.status === ConfigVersionStatus.Published && (isDirty || rawJsonDirty)
        ? selectedVersion.versionNumber + 1
        : selectedVersion.versionNumber
      : 1;

    return {
      isFirstPublish: !publishedVersion,
      previousVersionNumber: publishedVersion?.versionNumber ?? null,
      targetVersionNumber,
      changedZones,
      themeChanged,
      activeModules,
      publishedModules,
      moduleDelta,
    };
  }, [
    publishedVersion,
    activeSection,
    rawJsonDirty,
    rawJson,
    doc,
    locale,
    selectedVersion,
    isDirty,
  ]);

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
      {(versionsQuery.data ?? []).map((version, idx, allVersions) => {
        const isSelected = selectedVersion?.id === version.id;
        const compareFromId =
          (publishedVersion && publishedVersion.id !== version.id
            ? publishedVersion.id
            : allVersions[idx + 1]?.id ?? allVersions.find((v) => v.id !== version.id)?.id) ??
          version.id;
        return (
          <div
            key={version.id}
            className="w-full p-3 rounded-xl border transition-colors flex flex-col gap-2"
            style={{
              borderColor: isSelected ? 'var(--blue-500)' : 'var(--border)',
              background: isSelected ? 'var(--blue-50)' : 'var(--surface)',
            }}
          >
            <button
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
              className="w-full text-left flex flex-col gap-1.5"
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
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leadingIcon={<GitCompareArrows size={13} />}
                onClick={() =>
                  setDiffModalState({
                    open: true,
                    fromId: compareFromId,
                    toId: version.id,
                  })
                }
              >
                {tr(locale, 'Fərqlərə bax (Diff)', 'View Diff', 'Сравнить (Diff)')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leadingIcon={<Copy size={13} />}
                disabled={!canManageStudio || cloneMutation.isPending}
                onClick={() => cloneMutation.mutate(version.id)}
              >
                {tr(locale, 'Klonla (Draft)', 'Clone (Draft)', 'Клонировать (Draft)')}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );

  const hasUnsavedChanges = isDirty || rawJsonDirty;

  return (
    <div className="studio-workspace">
      <div className="studio-toolbar" ref={studioHeadRef}>
        <div className="studio-toolbar__left">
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
                  className="studio-store-btn"
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-controls={open ? menuId : undefined}
                  onClick={toggle}
                >
                  <span className="studio-store-btn__dot" aria-hidden />
                  <span className="studio-store-btn__name">{activeTenant.name}</span>
                  <ChevronDown size={14} className="studio-store-btn__chev" aria-hidden />
                </button>
              )}
            />
          ) : (
            <span className="studio-store-btn">
              <span className="studio-store-btn__dot" aria-hidden />
              <span className="studio-store-btn__name">{tenantId}</span>
            </span>
          )}
        </div>

        <div className="studio-toolbar__center">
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

          <span
            className={cn(
              'studio-save-status',
              hasUnsavedChanges
                ? 'is-dirty'
                : lastSavedAt
                  ? 'is-saved'
                  : 'is-idle',
            )}
            role="status"
            aria-live="polite"
          >
            <span className="studio-save-status__dot" aria-hidden />
            <span className="studio-save-status__text">
              {hasUnsavedChanges
                ? tr(
                    locale,
                    'Saxlanmamış dəyişikliklər var',
                    'Unsaved changes',
                    'Есть несохранённые изменения',
                  )
                : lastSavedAt
                  ? tr(
                      locale,
                      `Saxlanıldı · ${lastSavedAt}`,
                      `Saved · ${lastSavedAt}`,
                      `Сохранено · ${lastSavedAt}`,
                    )
                  : tr(locale, 'Saxlanılıb', 'Up to date', 'Актуально')}
            </span>
          </span>

          {activeValidationList.length > 0 ? (
            <button
              type="button"
              className="studio-toolbar__err-pill"
              onClick={() =>
                navigateSection(
                  resolveValidationTargetSection(
                    extractValidationCode(activeValidationList[0]),
                  ),
                )
              }
            >
              <ShieldAlert size={13} aria-hidden />
              <span className="tabular">{activeValidationList.length}</span>
              <span className="studio-toolbar__err-label">
                {tr(locale, 'Xəta', 'Issue(s)', 'Ошибки')}
              </span>
            </button>
          ) : null}
        </div>

        <div className="studio-toolbar__right">
          {activeTenant?.slug ? (
            <Button
              variant="ghost"
              size="sm"
              leadingIcon={<ExternalLink size={14} />}
              onClick={() =>
                window.open(`/s/${activeTenant.slug}`, '_blank', 'noopener,noreferrer')
              }
            >
              {tr(locale, 'Vitrini aç', 'Open Store', 'Открыть витрину')}
            </Button>
          ) : null}

          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<Save size={14} />}
            data-help-key="saveDraft"
            onClick={handleSaveDraft}
            disabled={!canManageStudio || upsertMutation.isPending}
          >
            {tr(locale, 'Qaralama', 'Draft', 'Черновик')}
          </Button>

          <Button
            variant="primary"
            size="sm"
            leadingIcon={<Rocket size={14} />}
            data-help-key="publishLive"
            onClick={() => setPublishModalOpen(true)}
            disabled={!canManageStudio || isPublishing}
          >
            {tr(locale, 'Yayımla', 'Publish', 'Опубликовать')}
          </Button>

          <Menu
            align="end"
            trigger={({ toggle, open, menuId }) => (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="studio-toolbar__more"
                aria-label={tr(locale, 'Digər əməliyyatlar', 'More actions', 'Ещё действия')}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={toggle}
              >
                <MoreHorizontal size={16} />
              </Button>
            )}
            items={[
              ...(canManageStudio
                ? [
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
                  ]
                : []),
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
        <div className="studio-workspace__body studio-workspace__body--fixed">
          <HpsBrandLoader
            size={60}
            label={tr(locale, 'Redaktor yüklənir...', 'Loading editor...', 'Загрузка редактора...')}
          />
        </div>
      ) : versionsQuery.isError ? (
        <div className="studio-workspace__body studio-workspace__body--scroll">
          <div className="studio-grid">
            <ErrorState
              description={extractProblemMessage(versionsQuery.error)}
              onRetry={() => void versionsQuery.refetch()}
            />
          </div>
        </div>
      ) : activeSection === 'builder' ? (
        <div className="studio-workspace__body studio-workspace__body--fixed">
          <SemanticBuilderSection
            tenantId={tenantId ?? ''}
            doc={doc}
            storeName={activeTenant?.name ?? doc.storeId}
            storeSlug={activeTenant?.slug ?? ''}
            locale={locale}
            onChangeDoc={syncDoc}
          />
        </div>
      ) : (
        <div className="studio-workspace__body studio-workspace__body--scroll">
          {activeSection === 'theme' ? (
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
                  {enabledModuleCount} / {MODULE_KEYS.length}{' '}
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
                  disabled={!canManageStudio}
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
                {canManageStudio ? (
                  <Button
                    variant="primary"
                    leadingIcon={<Plus size={16} />}
                    onClick={() => setAttrModalOpen(true)}
                  >
                    {t.studio.addAttrSubmit}
                  </Button>
                ) : null}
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
                    disabled={!canManageStudio}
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
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!canManageStudio}
                  onClick={handleApplyRawJson}
                >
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
        </div>
      )}

      <Modal
        open={publishModalOpen}
        onClose={() => {
          if (!isPublishing) setPublishModalOpen(false);
        }}
        title={tr(
          locale,
          'Dəyişiklikləri canlı yayımla',
          'Publish changes live',
          'Опубликовать изменения',
        )}
        description={tr(
          locale,
          'Canlı mağazaya tətbiq ediləcək versiya və dəyişikliklərin xülasəsini nəzərdən keçirin.',
          'Review the target version and summary of changes before going live.',
          'Проверьте целевую версию и сводку изменений перед публикацией.',
        )}
        size="md"
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isPublishing}
              onClick={() => setPublishModalOpen(false)}
            >
              {tr(locale, 'Ləğv et', 'Cancel', 'Отмена')}
            </Button>
            <Button
              variant="primary"
              disabled={!canManageStudio || isPublishing}
              leadingIcon={<Rocket size={15} />}
              onClick={() => void handleConfirmPublish()}
            >
              {isPublishing
                ? tr(locale, 'Yayımlanır...', 'Publishing...', 'Публикация...')
                : tr(
                    locale,
                    'Təsdiqlə və Yayımla',
                    'Confirm & Publish',
                    'Подтвердить и опубликовать',
                  )}
            </Button>
          </>
        }
      >
        <div className="publish-diff">
          <div className="publish-diff__row">
            <span className="publish-diff__label">
              {tr(locale, 'Hədəf versiya', 'Target version', 'Целевая версия')}
            </span>
            <div className="publish-diff__value">
              <Badge tone="info">v{publishDiff.targetVersionNumber}</Badge>
              {publishDiff.previousVersionNumber !== null ? (
                <span className="publish-diff__meta tabular">
                  ({tr(locale, 'əvvəlki', 'prev', 'пред.')} v{publishDiff.previousVersionNumber})
                </span>
              ) : (
                <span className="publish-diff__meta">
                  {tr(locale, 'İlk yayım', 'First publish', 'Первая публикация')}
                </span>
              )}
            </div>
          </div>

          <div className="publish-diff__row">
            <span className="publish-diff__label">
              {tr(locale, 'Dəyişən zonalar', 'Changed zones', 'Изменённые зоны')}
            </span>
            <div className="publish-diff__value publish-diff__value--wrap">
              {publishDiff.changedZones.length > 0 ? (
                publishDiff.changedZones.map((zoneLabel) => (
                  <Badge key={zoneLabel} tone="neutral">
                    {zoneLabel}
                  </Badge>
                ))
              ) : (
                <span className="publish-diff__meta">
                  {tr(locale, 'Dəyişiklik yoxdur', 'No changes', 'Без изменений')}
                </span>
              )}
            </div>
          </div>

          <div className="publish-diff__row">
            <span className="publish-diff__label">
              {tr(locale, 'Tema / rənglər / şriftlər', 'Theme / colors / fonts', 'Тема / цвета / шрифты')}
            </span>
            <div className="publish-diff__value">
              {publishDiff.themeChanged ? (
                <Badge tone="warning" dot>
                  {tr(locale, 'Dəyişdirilib', 'Modified', 'Изменено')}
                </Badge>
              ) : (
                <span className="publish-diff__meta">
                  {tr(locale, 'Dəyişiklik yoxdur', 'No changes', 'Без изменений')}
                </span>
              )}
            </div>
          </div>

          <div className="publish-diff__row">
            <span className="publish-diff__label">
              {tr(locale, 'Aktiv modullar', 'Active modules', 'Активные модули')}
            </span>
            <div className="publish-diff__value">
              <span className="publish-diff__count tabular">
                {publishDiff.activeModules} / {MODULE_KEYS.length}
              </span>
              {publishDiff.moduleDelta !== null && publishDiff.moduleDelta !== 0 ? (
                <Badge tone={publishDiff.moduleDelta > 0 ? 'success' : 'warning'}>
                  {publishDiff.moduleDelta > 0
                    ? `+${publishDiff.moduleDelta}`
                    : publishDiff.moduleDelta}
                </Badge>
              ) : null}
            </div>
          </div>

          <div
            className={cn(
              'publish-diff__hint',
              activeValidationList.length > 0 ? 'is-error' : 'is-ok',
            )}
          >
            {activeValidationList.length > 0 ? (
              <>
                <ShieldAlert size={16} aria-hidden />
                <span>
                  {tr(
                    locale,
                    `${activeValidationList.length} yoxlama xətası aşkarlanıb. Yayımlamaq üçün əvvəlcə bu xətaları düzəldin.`,
                    `${activeValidationList.length} validation issue(s) found. Fix them before publishing.`,
                    `Найдено ошибок проверки: ${activeValidationList.length}. Исправьте их перед публикацией.`,
                  )}
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 size={16} aria-hidden />
                <span>
                  {tr(
                    locale,
                    'Yayımlamadan əvvəl qaralama avtomatik yadda saxlanılır və bütün VAL-* qaydaları ilə yoxlanılır.',
                    'The draft is automatically saved and validated against all VAL-* rules before going live.',
                    'Перед публикацией черновик автоматически сохраняется и проверяется по всем правилам VAL-*.',
                  )}
                </span>
              </>
            )}
          </div>
        </div>
      </Modal>

      <ConfigVersionDiffModal
        open={diffModalState.open}
        onClose={() => setDiffModalState({ open: false })}
        tenantId={tenantId ?? ''}
        versions={versionsQuery.data ?? []}
        initialFromId={diffModalState.fromId}
        initialToId={diffModalState.toId}
      />

      <AgencyTemplateGalleryModal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        currentDoc={doc}
        onApply={(nextDoc, label) => {
          syncDoc(nextDoc);
          setPresetModalOpen(false);
          toast.info(`${label} ${t.studio.presetAppliedToast}`);
        }}
      />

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
            <Button
              variant="primary"
              disabled={!canManageStudio}
              onClick={handleAddAttribute}
            >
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
