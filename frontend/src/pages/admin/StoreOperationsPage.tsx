import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  HelpCircle,
  MessageCircle,
  Plus,
  Save,
  Trash2,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { configApi } from '@/api/configApi';
import { useTranslation } from '@/i18n/useTranslation';
import { DEFAULT_THEME } from '@/lib/themeTokens';
import { extractProblemMessage, formatCurrency, safeParseJson } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  ConfigVersionStatus,
  type ShippingMethodConfig,
  type StoreConfigDocument,
  type StoreConfigVersionResponse,
  type SupportConfig,
  type SupportFaqItemConfig,
} from '@/types/api';

interface EditableShippingMethod {
  id: string;
  name: string;
  description: string;
  price: string;
  freeOverAmount: string;
  estimatedDays: string;
  enabled: boolean;
}

interface EditableSupportState {
  whatsAppPhone: string;
  supportPhone: string;
  supportEmail: string;
  workingHours: string;
  faqs: SupportFaqItemConfig[];
}

function buildFallbackConfig(storeId: string): StoreConfigDocument {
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
    navigation: [],
    banners: [],
    shippingMethods: [],
    support: {
      whatsAppPhone: '',
      supportPhone: '',
      supportEmail: '',
      workingHours: '',
      faqs: [],
    },
    layout: {
      activeSlots: ['header', 'left_sidebar', 'above_product_grid'],
      slotTitles: { left_sidebar: 'Filters' },
    },
  };
}

function pickWorkingVersion(
  versions: StoreConfigVersionResponse[],
): StoreConfigVersionResponse | null {
  if (versions.length === 0) return null;
  const sorted = [...versions].sort((a, b) => b.versionNumber - a.versionNumber);
  const editable = sorted.find(
    (v) =>
      v.status === ConfigVersionStatus.Draft ||
      v.status === ConfigVersionStatus.Validated,
  );
  if (editable) return editable;
  const published = sorted.find((v) => v.status === ConfigVersionStatus.Published);
  return published ?? sorted[0] ?? null;
}

function toEditableMethods(methods: ShippingMethodConfig[] | null | undefined): EditableShippingMethod[] {
  return (methods ?? []).map((m) => ({
    id: m.id,
    name: m.name,
    description: m.description ?? '',
    price: String(m.price ?? 0),
    freeOverAmount: m.freeOverAmount != null ? String(m.freeOverAmount) : '',
    estimatedDays: m.estimatedDays ?? '',
    enabled: m.enabled,
  }));
}

function toEditableSupport(support: SupportConfig | null | undefined): EditableSupportState {
  return {
    whatsAppPhone: support?.whatsAppPhone ?? '',
    supportPhone: support?.supportPhone ?? '',
    supportEmail: support?.supportEmail ?? '',
    workingHours: support?.workingHours ?? '',
    faqs: (support?.faqs ?? []).map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
    })),
  };
}

function isValidNonNegativeMoney(value: number): boolean {
  return (
    Number.isFinite(value) &&
    value >= 0 &&
    Math.round(value * 100) / 100 === value
  );
}

export function StoreOperationsPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { locale } = useTranslation();

  const [baseDoc, setBaseDoc] = useState<StoreConfigDocument>(() =>
    buildFallbackConfig(tenantId ?? ''),
  );
  const [methods, setMethods] = useState<EditableShippingMethod[]>([]);
  const [support, setSupport] = useState<EditableSupportState>(() =>
    toEditableSupport(null),
  );
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const hydratedRef = useRef<string | null>(null);

  const versionsQuery = useQuery({
    queryKey: ['configs', tenantId],
    queryFn: () => configApi.getVersions(tenantId!),
    enabled: Boolean(tenantId),
  });

  const activeVersion = useMemo(
    () => pickWorkingVersion(versionsQuery.data ?? []),
    [versionsQuery.data],
  );

  const hasPublishedVersion = useMemo(
    () =>
      (versionsQuery.data ?? []).some(
        (v) => v.status === ConfigVersionStatus.Published,
      ),
    [versionsQuery.data],
  );

  useEffect(() => {
    if (!tenantId || versionsQuery.data === undefined) return;
    if (hydratedRef.current === tenantId && isDirty) return;

    hydratedRef.current = tenantId;
    const fallback = buildFallbackConfig(tenantId);
    const parsed = activeVersion
      ? safeParseJson<StoreConfigDocument>(activeVersion.configJson, fallback)
      : fallback;

    setBaseDoc({ ...fallback, ...parsed, storeId: tenantId });
    setMethods(toEditableMethods(parsed.shippingMethods));
    setSupport(toEditableSupport(parsed.support));
    setIsDirty(false);
  }, [tenantId, versionsQuery.data, activeVersion, isDirty]);

  const shippingModuleOff = !baseDoc.modules?.shipping;
  const supportModuleOff = !baseDoc.modules?.support;
  const activeShippingCount = methods.filter((m) => m.enabled).length;

  function handleAddMethod() {
    const nextItem: EditableShippingMethod = {
      id: `ship-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: '',
      description: '',
      price: '5',
      freeOverAmount: '',
      estimatedDays: locale === 'en' ? '1-2 days' : '1-2 gün',
      enabled: true,
    };
    setMethods((prev) => [...prev, nextItem]);
    setIsDirty(true);
  }

  function handleUpdateMethod(
    id: string,
    patch: Partial<EditableShippingMethod>,
  ) {
    setMethods((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
    setIsDirty(true);
  }

  function handleRemoveMethod(id: string) {
    setMethods((prev) => prev.filter((item) => item.id !== id));
    setIsDirty(true);
  }

  function handleUpdateSupportField(
    patch: Partial<Omit<EditableSupportState, 'faqs'>>,
  ) {
    setSupport((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  }

  function handleAddFaq() {
    const nextFaq: SupportFaqItemConfig = {
      id: `faq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      question: '',
      answer: '',
    };
    setSupport((prev) => ({ ...prev, faqs: [...prev.faqs, nextFaq] }));
    setIsDirty(true);
  }

  function handleUpdateFaq(
    id: string,
    patch: Partial<Omit<SupportFaqItemConfig, 'id'>>,
  ) {
    setSupport((prev) => ({
      ...prev,
      faqs: prev.faqs.map((faq) =>
        faq.id === id ? { ...faq, ...patch } : faq,
      ),
    }));
    setIsDirty(true);
  }

  function handleRemoveFaq(id: string) {
    setSupport((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((faq) => faq.id !== id),
    }));
    setIsDirty(true);
  }

  async function handleSaveAndApply() {
    if (!tenantId || isSaving) return;

    const normalizedMethods: ShippingMethodConfig[] = [];
    const seenMethodIds = new Set<string>();

    for (const item of methods) {
      const trimmedName = item.name.trim();
      if (!trimmedName) {
        toast.error(
          locale === 'en'
            ? 'Each shipping method must have a name.'
            : 'Hər çatdırılma üsulunun adı doldurulmalıdır.',
        );
        return;
      }

      const parsedPrice = Number(item.price.trim() === '' ? '0' : item.price);
      if (!isValidNonNegativeMoney(parsedPrice)) {
        toast.error(
          locale === 'en'
            ? `Invalid price for "${trimmedName}". Use a non-negative number with at most 2 decimals.`
            : `"${trimmedName}" üçün qiymət düzgün deyil. 0 və ya müsbət (ən çoxu 2 ondalıq) rəqəm daxil edin.`,
        );
        return;
      }

      let parsedFreeOver: number | null = null;
      if (item.freeOverAmount.trim() !== '') {
        const freeOver = Number(item.freeOverAmount);
        if (!isValidNonNegativeMoney(freeOver)) {
          toast.error(
            locale === 'en'
              ? `Invalid free-shipping threshold for "${trimmedName}".`
              : `"${trimmedName}" üçün pulsuz çatdırılma limiti düzgün deyil.`,
          );
          return;
        }
        parsedFreeOver = freeOver;
      }

      let resolvedId =
        item.id.trim() ||
        trimmedName
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-+|-+$/g, '') ||
        `ship-${Date.now()}`;
      if (seenMethodIds.has(resolvedId)) {
        resolvedId = `${resolvedId}-${Date.now()}`;
      }
      seenMethodIds.add(resolvedId);

      normalizedMethods.push({
        id: resolvedId,
        name: trimmedName,
        description: item.description.trim() || null,
        price: parsedPrice,
        freeOverAmount: parsedFreeOver,
        estimatedDays: item.estimatedDays.trim() || null,
        enabled: item.enabled,
      });
    }

    const normalizedFaqs: SupportFaqItemConfig[] = [];
    for (const faq of support.faqs) {
      const question = faq.question.trim();
      const answer = faq.answer.trim();
      if (!question || !answer) {
        toast.error(
          locale === 'en'
            ? 'Every FAQ entry requires both a question and an answer.'
            : 'Hər FAQ bəndi üçün həm sual, həm də cavab doldurulmalıdır.',
        );
        return;
      }
      normalizedFaqs.push({
        id: faq.id,
        question,
        answer,
      });
    }

    const normalizedSupport: SupportConfig = {
      whatsAppPhone: support.whatsAppPhone.trim() || null,
      supportPhone: support.supportPhone.trim() || null,
      supportEmail: support.supportEmail.trim() || null,
      workingHours: support.workingHours.trim() || null,
      faqs: normalizedFaqs,
    };

    const nextDoc: StoreConfigDocument = {
      ...baseDoc,
      storeId: tenantId,
      shippingMethods: normalizedMethods,
      support: normalizedSupport,
    };

    setIsSaving(true);
    try {
      const saved = await configApi.upsertDraft(tenantId, nextDoc);
      const validated = await configApi.validateVersion(tenantId, saved.id);

      if (validated.status !== ConfigVersionStatus.Validated) {
        toast.error(
          locale === 'en'
            ? `Draft v${validated.versionNumber} saved, but validation failed. Check details in Visual Studio.`
            : `Qaralama v${validated.versionNumber} saxlanıldı, lakin yoxlama uğursuz oldu. Detalları Visual Studio-da yoxlayın.`,
        );
        await queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
        return;
      }

      if (hasPublishedVersion) {
        const published = await configApi.publishVersion(tenantId, validated.id);
        toast.success(
          locale === 'en'
            ? `Shipping & support settings applied live (v${published.versionNumber}).`
            : `Çatdırılma və dəstək ayarları canlı mağazada tətbiq edildi (v${published.versionNumber}).`,
        );
      } else {
        toast.success(
          locale === 'en'
            ? `Saved & validated as draft v${validated.versionNumber}. Publish from Visual Studio when ready to go live.`
            : `Qaralama v${validated.versionNumber} kimi saxlanıldı və təsdiqləndi. Mağazanı canlı etmək üçün Visual Studio-dan yayımlayın.`,
        );
      }

      setBaseDoc(nextDoc);
      setMethods(toEditableMethods(normalizedMethods));
      setSupport(toEditableSupport(normalizedSupport));
      setIsDirty(false);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['configs', tenantId] }),
        queryClient.invalidateQueries({ queryKey: ['config'] }),
        queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] }),
      ]);
    } catch (err) {
      toast.error(extractProblemMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  if (versionsQuery.isLoading) {
    return (
      <div className="page" aria-busy="true">
        <div className="page-head">
          <div className="flex flex-col gap-2">
            <Skeleton width={260} height={36} />
            <Skeleton width={340} height={18} />
          </div>
          <div className="page-head__actions">
            <Skeleton width={180} height={40} />
          </div>
        </div>
        <Panel>
          <div className="skeleton-stack">
            <Skeleton width="32%" height={22} />
            <Skeleton height={120} />
            <Skeleton height={120} />
          </div>
        </Panel>
        <Panel>
          <div className="skeleton-stack">
            <Skeleton width="36%" height={22} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton height={44} />
              <Skeleton height={44} />
              <Skeleton height={44} />
              <Skeleton height={44} />
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  if (versionsQuery.isError) {
    return (
      <div className="page">
        <ErrorState onRetry={() => void versionsQuery.refetch()} />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">
            {locale === 'en' ? 'Shipping & Support' : 'Çatdırılma və Dəstək'}
          </h1>
          <p className="page-head__desc">
            {locale === 'en'
              ? 'Manage courier tariffs, free-shipping thresholds, customer support contacts, and storefront FAQs.'
              : 'Kuryer tariflərini, pulsuz çatdırılma limitlərini, müştəri dəstəyi əlaqələrini və mağaza FAQ suallarını idarə edin.'}
          </p>
        </div>

        <div className="page-head__actions">
          {activeVersion ? (
            <StatusBadge
              kind="config"
              value={activeVersion.status}
              label={`v${activeVersion.versionNumber}`}
            />
          ) : null}
          {isDirty ? (
            <Badge tone="warning" dot>
              {locale === 'en' ? 'Unsaved changes' : 'Saxlanmamış dəyişikliklər'}
            </Badge>
          ) : null}
          <Button
            variant="primary"
            leadingIcon={<Save size={16} />}
            disabled={isSaving}
            onClick={() => void handleSaveAndApply()}
          >
            {isSaving
              ? locale === 'en'
                ? 'Saving...'
                : 'Saxlanılır...'
              : locale === 'en'
                ? 'Save & Apply'
                : 'Yadda Saxla və Tətbiq Et'}
          </Button>
        </div>
      </div>

      {shippingModuleOff || supportModuleOff ? (
        <Panel>
          <PanelSection>
            <div
              className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border"
              style={{
                background: 'var(--amber-50)',
                borderColor: 'var(--amber-line)',
                color: 'var(--amber-700)',
              }}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">
                    {locale === 'en'
                      ? 'Storefront module visibility notice'
                      : 'Mağaza modulu aktivlik bildirişi'}
                  </p>
                  <p className="text-[13px] mt-1 leading-relaxed">
                    {shippingModuleOff && supportModuleOff
                      ? locale === 'en'
                        ? 'Both Shipping and Support & FAQ modules are currently disabled in Studio. You can configure them here now and enable them whenever ready.'
                        : 'Hazırda həm Çatdırılma, həm də Dəstək & FAQ modulları Studio-da deaktivdir. Ayarları burada saxlayıb hazır olduqda aktivləşdirə bilərsiniz.'
                      : shippingModuleOff
                        ? locale === 'en'
                          ? 'The Shipping module is currently disabled in Studio, so delivery options are hidden at checkout.'
                          : 'Hazırda Çatdırılma modulu Studio-da deaktivdir, buna görə sifariş zamanı çatdırılma üsulları göstərilmir.'
                        : locale === 'en'
                          ? 'The Support & FAQ module is currently disabled in Studio, so the support widget is hidden on the storefront.'
                          : 'Hazırda Dəstək & FAQ modulu Studio-da deaktivdir, buna görə vitrində dəstək vidjeti göstərilmir.'}
                  </p>
                </div>
              </div>

              <Link
                to={`/admin/stores/${tenantId}/studio?section=modules`}
                className="btn btn--secondary btn--sm shrink-0"
              >
                <span>
                  {locale === 'en' ? 'Open Modules in Studio' : 'Studio-da Modulları Aç'}
                </span>
                <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          </PanelSection>
        </Panel>
      ) : null}

      <Panel
        title={
          <span className="inline-flex items-center gap-2">
            <Truck size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
            <span>{locale === 'en' ? 'Shipping Methods' : 'Çatdırılma Üsulları'}</span>
          </span>
        }
        description={
          locale === 'en'
            ? 'Customers choose among enabled delivery options during checkout.'
            : 'Müştərilər sifariş rəsmiləşdirərkən aktiv çatdırılma üsullarından birini seçirlər.'
        }
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="neutral">
              <span className="tabular">
                {activeShippingCount}/{methods.length}{' '}
                {locale === 'en' ? 'active' : 'aktiv'}
              </span>
            </Badge>
            <Button
              variant="primary"
              size="sm"
              leadingIcon={<Plus size={16} />}
              onClick={handleAddMethod}
            >
              {locale === 'en' ? 'Add Shipping Method' : 'Yeni Çatdırılma Üsulu'}
            </Button>
          </div>
        }
      >
        <PanelSection>
          <div className="flex flex-col gap-4">
            {!shippingModuleOff && activeShippingCount === 0 ? (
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
                    ? 'Shipping is enabled, but no active shipping methods are configured. Storefront checkout requires at least one enabled method.'
                    : 'Çatdırılma modulu aktivdir, lakin heç bir aktiv çatdırılma üsulu yoxdur. Vitrin sifarişi üçün ən azı bir aktiv üsul olmalıdır.'}
                </p>
              </div>
            ) : null}

            {methods.length === 0 ? (
              <div
                className="rounded-xl border border-dashed p-8 text-center flex flex-col items-center gap-3"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-3)' }}
              >
                <p className="text-[14px]">
                  {locale === 'en'
                    ? 'No shipping methods configured yet. Add courier delivery or store pickup options.'
                    : 'Hələ çatdırılma üsulu əlavə edilməyib. Kuryer və ya mağazadan təhvil tarifləri yaradın.'}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  leadingIcon={<Plus size={16} />}
                  onClick={handleAddMethod}
                >
                  {locale === 'en' ? 'Add Shipping Method' : 'Yeni Çatdırılma Üsulu'}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {methods.map((method, idx) => {
                  const numericPrice = Number(method.price);
                  const previewPrice =
                    Number.isFinite(numericPrice) && numericPrice === 0
                      ? locale === 'en'
                        ? 'Free'
                        : 'Pulsuz'
                      : Number.isFinite(numericPrice)
                        ? formatCurrency(numericPrice)
                        : '—';

                  return (
                    <div
                      key={method.id}
                      className="p-4 rounded-xl border flex flex-col gap-4"
                      style={{
                        background: 'var(--surface-2)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Badge tone={method.enabled ? 'info' : 'neutral'}>
                            #{idx + 1}
                          </Badge>
                          <span
                            className="text-[14px] font-semibold truncate"
                            style={{ color: 'var(--text)' }}
                          >
                            {method.name.trim() ||
                              (locale === 'en'
                                ? 'Untitled shipping method'
                                : 'Adsız çatdırılma üsulu')}
                          </span>
                          <Badge tone={numericPrice === 0 ? 'success' : 'neutral'}>
                            <span className="tabular">{previewPrice}</span>
                          </Badge>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <Switch
                            checked={method.enabled}
                            onChange={(checked) =>
                              handleUpdateMethod(method.id, { enabled: checked })
                            }
                            label={locale === 'en' ? 'Active' : 'Aktiv'}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveMethod(method.id)}
                            aria-label={
                              locale === 'en'
                                ? `Delete ${method.name || 'shipping method'}`
                                : `${method.name || 'çatdırılma üsulu'} sil`
                            }
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>

                      <div className="form-section__grid form-section__grid--3">
                        <Field label={locale === 'en' ? 'Method Name' : 'Üsul Adı'}>
                          {(id) => (
                            <TextInput
                              id={id}
                              type="text"
                              value={method.name}
                              onChange={(e) =>
                                handleUpdateMethod(method.id, { name: e.target.value })
                              }
                              placeholder={
                                locale === 'en' ? 'Baku Courier' : 'Bakı Kuryer'
                              }
                            />
                          )}
                        </Field>

                        <Field label={locale === 'en' ? 'Price (AZN)' : 'Qiymət (AZN)'}>
                          {(id) => (
                            <TextInput
                              id={id}
                              type="number"
                              min="0"
                              step="0.01"
                              value={method.price}
                              onChange={(e) =>
                                handleUpdateMethod(method.id, { price: e.target.value })
                              }
                            />
                          )}
                        </Field>

                        <Field
                          label={
                            locale === 'en'
                              ? 'Free Over Amount (AZN)'
                              : 'Pulsuz Çatdırılma Limiti (AZN)'
                          }
                        >
                          {(id) => (
                            <TextInput
                              id={id}
                              type="number"
                              min="0"
                              step="0.01"
                              value={method.freeOverAmount}
                              onChange={(e) =>
                                handleUpdateMethod(method.id, {
                                  freeOverAmount: e.target.value,
                                })
                              }
                              placeholder={locale === 'en' ? 'Optional (e.g. 150)' : 'Məs. 150'}
                            />
                          )}
                        </Field>
                      </div>

                      <div className="form-section__grid">
                        <Field
                          label={locale === 'en' ? 'Estimated Delivery Time' : 'Təxmini Müddət'}
                        >
                          {(id) => (
                            <TextInput
                              id={id}
                              type="text"
                              value={method.estimatedDays}
                              onChange={(e) =>
                                handleUpdateMethod(method.id, {
                                  estimatedDays: e.target.value,
                                })
                              }
                              placeholder={locale === 'en' ? '1-2 business days' : '1-2 iş günü'}
                            />
                          )}
                        </Field>

                        <Field label={locale === 'en' ? 'Description' : 'Təsvir'}>
                          {(id) => (
                            <TextInput
                              id={id}
                              type="text"
                              value={method.description}
                              onChange={(e) =>
                                handleUpdateMethod(method.id, {
                                  description: e.target.value,
                                })
                              }
                              placeholder={
                                locale === 'en'
                                  ? 'Doorstep courier delivery within city limits'
                                  : 'Şəhərdaxili qapıya kuryer çatdırılması'
                              }
                            />
                          )}
                        </Field>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </PanelSection>
      </Panel>

      <Panel flush>
        <FormSection
          title={
            <span className="inline-flex items-center gap-2">
              <MessageCircle size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>
                {locale === 'en'
                  ? 'Customer Support & FAQ'
                  : 'Müştəri Dəstəyi & FAQ'}
              </span>
            </span>
          }
          description={
            locale === 'en'
              ? 'Contact channels and frequently asked questions displayed in the storefront support widget.'
              : 'Vitrin dəstək vidjetində görünən əlaqə kanalları və tez-tez verilən suallar.'
          }
          columns={2}
        >
          <Field label={locale === 'en' ? 'WhatsApp Phone' : 'WhatsApp Nömrəsi'}>
            {(id) => (
              <TextInput
                id={id}
                type="tel"
                value={support.whatsAppPhone}
                onChange={(e) =>
                  handleUpdateSupportField({ whatsAppPhone: e.target.value })
                }
                placeholder="+994 55 892 32 81"
              />
            )}
          </Field>

          <Field label={locale === 'en' ? 'Support Phone' : 'Dəstək Telefonu'}>
            {(id) => (
              <TextInput
                id={id}
                type="tel"
                value={support.supportPhone}
                onChange={(e) =>
                  handleUpdateSupportField({ supportPhone: e.target.value })
                }
                placeholder="+994 12 000 00 00"
              />
            )}
          </Field>

          <Field label={locale === 'en' ? 'Support Email' : 'Dəstək E-poçtu'}>
            {(id) => (
              <TextInput
                id={id}
                type="email"
                value={support.supportEmail}
                onChange={(e) =>
                  handleUpdateSupportField({ supportEmail: e.target.value })
                }
                placeholder="support@store.az"
              />
            )}
          </Field>

          <Field label={locale === 'en' ? 'Working Hours' : 'İş Saatları'}>
            {(id) => (
              <TextInput
                id={id}
                type="text"
                value={support.workingHours}
                onChange={(e) =>
                  handleUpdateSupportField({ workingHours: e.target.value })
                }
                placeholder={
                  locale === 'en' ? 'Daily 09:00 – 21:00' : 'Hər gün 09:00 – 21:00'
                }
              />
            )}
          </Field>
        </FormSection>

        <PanelSection>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <HelpCircle size={17} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <h3 className="panel__subtitle" style={{ margin: 0 }}>
                {locale === 'en'
                  ? 'Frequently Asked Questions (FAQ)'
                  : 'Tez-tez Verilən Suallar (FAQ)'}
              </h3>
              <Badge tone="neutral">
                <span className="tabular">{support.faqs.length}</span>
              </Badge>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Plus size={16} />}
              onClick={handleAddFaq}
            >
              {locale === 'en' ? 'Add Question' : 'Sual Əlavə Et'}
            </Button>
          </div>

          {support.faqs.length === 0 ? (
            <div
              className="rounded-xl border border-dashed p-6 text-center flex flex-col items-center gap-3"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-3)' }}
            >
              <p className="text-[13px]">
                {locale === 'en'
                  ? 'No FAQ entries yet. Add common shopper questions and answers.'
                  : 'Hələ FAQ əlavə edilməyib. Müştərilərin tez-tez verdiyi sualları daxil edin.'}
              </p>
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<Plus size={16} />}
                onClick={handleAddFaq}
              >
                {locale === 'en' ? 'Add Question' : 'Sual Əlavə Et'}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {support.faqs.map((faq, idx) => (
                <div
                  key={faq.id}
                  className="p-4 rounded-xl border flex flex-col gap-3"
                  style={{
                    background: 'var(--surface-2)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="neutral">FAQ #{idx + 1}</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveFaq(faq.id)}
                      aria-label={
                        locale === 'en'
                          ? `Delete FAQ ${idx + 1}`
                          : `FAQ #${idx + 1} sil`
                      }
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>

                  <Field label={locale === 'en' ? 'Question' : 'Sual'}>
                    {(id) => (
                      <TextInput
                        id={id}
                        type="text"
                        value={faq.question}
                        onChange={(e) =>
                          handleUpdateFaq(faq.id, { question: e.target.value })
                        }
                        placeholder={
                          locale === 'en'
                            ? 'How long does delivery take?'
                            : 'Çatdırılma neçə günə həyata keçirilir?'
                        }
                      />
                    )}
                  </Field>

                  <Field label={locale === 'en' ? 'Answer' : 'Cavab'}>
                    {(id) => (
                      <textarea
                        id={id}
                        rows={3}
                        value={faq.answer}
                        onChange={(e) =>
                          handleUpdateFaq(faq.id, { answer: e.target.value })
                        }
                        placeholder={
                          locale === 'en'
                            ? 'Baku orders arrive within 1–2 business days.'
                            : 'Bakı daxilində sifarişlər 1–2 iş günü ərzində çatdırılır.'
                        }
                        className="builder-textarea"
                      />
                    )}
                  </Field>
                </div>
              ))}
            </div>
          )}
        </PanelSection>

        <div className="form-section__foot">
          <Button
            variant="primary"
            leadingIcon={<Save size={16} />}
            disabled={isSaving}
            onClick={() => void handleSaveAndApply()}
          >
            {isSaving
              ? locale === 'en'
                ? 'Saving...'
                : 'Saxlanılır...'
              : locale === 'en'
                ? 'Save & Apply'
                : 'Yadda Saxla və Tətbiq Et'}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
