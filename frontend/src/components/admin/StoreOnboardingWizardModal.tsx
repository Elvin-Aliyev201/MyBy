import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Cpu,
  Layers,
  Loader2,
  Rocket,
  Scissors,
  Shirt,
  Sofa,
  Sparkles,
  Store,
} from 'lucide-react';
import { toast } from 'sonner';
import { catalogApi } from '@/api/catalogApi';
import { configApi } from '@/api/configApi';
import { tenantsApi } from '@/api/tenantsApi';
import { Modal } from '@/components/ui/Primitives';
import { VERTICAL_PRESETS, type VerticalPresetId } from '@/data/verticalPresets';
import { useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, slugify } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import {
  ConfigVersionStatus,
  type StoreConfigVersionResponse,
  type TenantResponse,
} from '@/types/api';

type TemplateSelection = VerticalPresetId | 'blank';
type WizardStep = 1 | 2 | 3;
type LaunchPhaseStatus = 'pending' | 'running' | 'done' | 'skipped' | 'error';

interface LaunchStepItem {
  key: 'tenant' | 'config' | 'publish' | 'category';
  label: string;
  status: LaunchPhaseStatus;
}

interface StoreOnboardingWizardModalProps {
  open: boolean;
  onClose: () => void;
}

const SLUG_REGEX = /^[a-z0-9-]+$/;

const PRESET_ICONS: Record<TemplateSelection, typeof Cpu> = {
  electronics: Cpu,
  fashion: Shirt,
  barber: Scissors,
  cosmetics: Sparkles,
  furniture: Sofa,
  blank: Layers,
};

const WIZARD_COPY = {
  az: {
    modalTitle: 'Yeni Mağaza Qurulumu',
    modalSubtitle: '3 addımda mağazanızı, şablonunuzu və ilkin kataloqunuzu hazırlayın.',
    steps: [
      { num: 1 as const, label: 'Mağaza Kimliyi' },
      { num: 2 as const, label: 'Vertical Şablonu' },
      { num: 3 as const, label: 'Sürətli Başlanğıc' },
    ],
    nameLabel: 'Mağaza Adı',
    slugLabel: 'Vitrin URL (Slug)',
    slugHint: 'Yalnız kiçik latın hərfləri, rəqəmlər və defis (-).',
    errNameMin: 'Mağaza adı ən azı 2 simvol olmalıdır.',
    errSlugInvalid: 'Slug ən azı 2 simvol olmalı və yalnız a-z, 0-9, - simvollarından ibarət olmalıdır.',
    templatePrompt: 'Mağazanızın başlanğıc sxemini seçin. İstənilən vaxt Studio-da dəyişə bilərsiniz.',
    attributesLabel: 'atribut',
    filtersLabel: 'filtr',
    blankName: 'Boş Mağaza',
    blankBadge: 'custom',
    blankStrategy: 'Sərbəst Quruluş',
    blankDescription:
      'Hazır şablon olmadan sıfırdan başlayın. Atributları, filtrləri və slotları Studio-da özünüz qurun.',
    summaryStore: 'Mağaza',
    summaryTemplate: 'Şablon',
    optAutoPublish: 'Konfiqurasiyanı avtomatik yoxla və canlı yayımla',
    optAutoPublishBlankHint: 'Boş mağaza seçildikdə əvvəlcə Studio-da konfiqurasiya yaradılmalıdır.',
    optStarterCategory: 'İlkin kateqoriya yarat (Ümumi Kataloq)',
    back: 'Geri',
    next: 'Növbəti',
    launch: 'Mağazanı Yarat və Aç',
    launching: 'Hazırlanır...',
    stepCreatingTenant: 'Mağaza yaradılır...',
    stepSavingConfig: 'Vertical konfiqurasiyası yazılır...',
    stepValidatingConfig: 'Konfiqurasiya yoxlanılır...',
    stepPublishingConfig: 'Konfiqurasiya canlı yayımlanır...',
    stepCreatingCategory: 'İlkin kateqoriya (Ümumi Kataloq) yaradılır...',
    stepLabelTenant: 'Mağaza hesabı yaradılır',
    stepLabelConfig: 'Şablon qaralaması saxlanılır',
    stepLabelPublish: 'Konfiqurasiya yoxlanılır və yayımlanır',
    stepLabelCategory: 'İlkin kateqoriya yaradılır',
    partialFailureHint:
      'Mağaza yaradıldı, lakin sonrakı addımlardan biri uğursuz oldu. Studiyaya keçib davam edə bilərsiniz.',
    openCreatedStudio: 'Studiyanı Aç',
    successToast: 'yaradıldı və Studio açılır.',
  },
  en: {
    modalTitle: 'New Store Onboarding',
    modalSubtitle: 'Set up your storefront identity, vertical schema, and launch options in 3 steps.',
    steps: [
      { num: 1 as const, label: 'Store Identity' },
      { num: 2 as const, label: 'Vertical Template' },
      { num: 3 as const, label: 'Quick Launch' },
    ],
    nameLabel: 'Store Name',
    slugLabel: 'Storefront URL (Slug)',
    slugHint: 'Lowercase letters, numbers, and hyphens (-) only.',
    errNameMin: 'Store name must be at least 2 characters.',
    errSlugInvalid: 'Slug must be at least 2 characters and match a-z, 0-9, and - only.',
    templatePrompt: 'Choose a starting schema for your storefront. You can customize everything later in Studio.',
    attributesLabel: 'attributes',
    filtersLabel: 'filters',
    blankName: 'Blank Store',
    blankBadge: 'custom',
    blankStrategy: 'Custom Setup',
    blankDescription:
      'Start from scratch without a preset schema. Configure attributes, filters, and layout slots manually in Studio.',
    summaryStore: 'Store',
    summaryTemplate: 'Template',
    optAutoPublish: 'Auto-validate & publish configuration live',
    optAutoPublishBlankHint: 'Unavailable for Blank Store until a draft configuration is created in Studio.',
    optStarterCategory: 'Create starter category (General Catalog)',
    back: 'Back',
    next: 'Next',
    launch: 'Launch Store',
    launching: 'Launching...',
    stepCreatingTenant: 'Creating store tenant...',
    stepSavingConfig: 'Saving vertical template draft...',
    stepValidatingConfig: 'Validating store configuration...',
    stepPublishingConfig: 'Publishing configuration live...',
    stepCreatingCategory: 'Creating starter category (General Catalog)...',
    stepLabelTenant: 'Create store tenant',
    stepLabelConfig: 'Save vertical config draft',
    stepLabelPublish: 'Validate & publish configuration',
    stepLabelCategory: 'Create starter category',
    partialFailureHint:
      'Your store was created, but a follow-up step failed. You can open Store Studio to finish setup.',
    openCreatedStudio: 'Open Store Studio',
    successToast: 'created and launching Studio.',
  },
} as const;

export function StoreOnboardingWizardModal({ open, onClose }: StoreOnboardingWizardModalProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { locale, t } = useTranslation();
  const setActiveTenantId = useAuthStore((s) => s.setActiveTenantId);

  const lang = locale === 'en' ? 'en' : 'az';
  const copy = WIZARD_COPY[lang];

  const [step, setStep] = useState<WizardStep>(1);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [step1Attempted, setStep1Attempted] = useState(false);

  const [selectedPreset, setSelectedPreset] = useState<TemplateSelection>('electronics');
  const [autoPublish, setAutoPublish] = useState(true);
  const [createStarterCategory, setCreateStarterCategory] = useState(true);

  const [isLaunching, setIsLaunching] = useState(false);
  const [stepStatus, setStepStatus] = useState<string | null>(null);
  const [launchSteps, setLaunchSteps] = useState<LaunchStepItem[]>([]);
  const [partialTenant, setPartialTenant] = useState<TenantResponse | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);

  const presetSummaries = useMemo(
    () =>
      VERTICAL_PRESETS.map((preset) => {
        const doc = preset.build('preview');
        const colors = doc.theme?.colors;
        const themeDots = colors
          ? [colors.background, colors.primary, colors.accent, colors.textPrimary]
          : [];
        return {
          preset,
          attributeCount: doc.attributes.length,
          filterCount: doc.filters.length,
          themeDots,
        };
      }),
    [],
  );

  const selectedPresetSummary = useMemo(
    () => presetSummaries.find((item) => item.preset.id === selectedPreset) ?? null,
    [presetSummaries, selectedPreset],
  );

  const trimmedName = name.trim();
  const trimmedSlug = slug.trim();
  const nameError = trimmedName.length < 2 ? copy.errNameMin : null;
  const slugError =
    trimmedSlug.length < 2 || !SLUG_REGEX.test(trimmedSlug) ? copy.errSlugInvalid : null;

  const resetWizard = () => {
    setStep(1);
    setName('');
    setSlug('');
    setSlugTouched(false);
    setStep1Attempted(false);
    setSelectedPreset('electronics');
    setAutoPublish(true);
    setCreateStarterCategory(true);
    setIsLaunching(false);
    setStepStatus(null);
    setLaunchSteps([]);
    setPartialTenant(null);
    setLaunchError(null);
  };

  const handleClose = () => {
    if (isLaunching) return;
    resetWizard();
    onClose();
  };

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    if (!slugTouched) {
      setSlug(slugify(nextName));
    }
  };

  const handleSlugChange = (nextSlug: string) => {
    setSlugTouched(true);
    setSlug(nextSlug.toLowerCase().replace(/\s+/g, '-'));
  };

  const handleSelectTemplate = (selection: TemplateSelection) => {
    setSelectedPreset(selection);
    if (selection === 'blank') {
      setAutoPublish(false);
    } else if (selectedPreset === 'blank') {
      setAutoPublish(true);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      setStep1Attempted(true);
      if (nameError || slugError) return;
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
    }
  };

  const updateLaunchStep = (
    key: LaunchStepItem['key'],
    status: LaunchPhaseStatus,
  ) => {
    setLaunchSteps((prev) =>
      prev.map((item) => (item.key === key ? { ...item, status } : item)),
    );
  };

  const handleLaunch = async () => {
    if (isLaunching || nameError || slugError) return;

    const plannedSteps: LaunchStepItem[] = [
      { key: 'tenant', label: copy.stepLabelTenant, status: 'running' },
      ...(selectedPreset !== 'blank'
        ? [{ key: 'config' as const, label: copy.stepLabelConfig, status: 'pending' as const }]
        : []),
      ...(selectedPreset !== 'blank' && autoPublish
        ? [{ key: 'publish' as const, label: copy.stepLabelPublish, status: 'pending' as const }]
        : []),
      ...(createStarterCategory
        ? [{ key: 'category' as const, label: copy.stepLabelCategory, status: 'pending' as const }]
        : []),
    ];

    setIsLaunching(true);
    setLaunchError(null);
    setPartialTenant(null);
    setLaunchSteps(plannedSteps);
    setStepStatus(copy.stepCreatingTenant);

    let createdTenant: TenantResponse | null = null;
    let activeKey: LaunchStepItem['key'] = 'tenant';
    let autoPublished = false;

    try {
      createdTenant = await tenantsApi.createTenant({
        name: trimmedName,
        slug: trimmedSlug,
      });
      setActiveTenantId(createdTenant.id);
      updateLaunchStep('tenant', 'done');

      let draft: StoreConfigVersionResponse | null = null;

      if (selectedPreset !== 'blank') {
        const presetMeta = VERTICAL_PRESETS.find((p) => p.id === selectedPreset);
        if (presetMeta) {
          activeKey = 'config';
          updateLaunchStep('config', 'running');
          setStepStatus(copy.stepSavingConfig);
          draft = await configApi.upsertDraft(
            createdTenant.id,
            presetMeta.build(createdTenant.id),
          );
          updateLaunchStep('config', 'done');
        }
      }

      if (autoPublish && draft) {
        activeKey = 'publish';
        updateLaunchStep('publish', 'running');
        setStepStatus(copy.stepValidatingConfig);
        const validated = await configApi.validateVersion(createdTenant.id, draft.id);
        if (validated.status === ConfigVersionStatus.Validated) {
          setStepStatus(copy.stepPublishingConfig);
          await configApi.publishVersion(createdTenant.id, draft.id);
          autoPublished = true;
          updateLaunchStep('publish', 'done');
        } else {
          updateLaunchStep('publish', 'skipped');
        }
      }

      if (createStarterCategory) {
        activeKey = 'category';
        updateLaunchStep('category', 'running');
        setStepStatus(copy.stepCreatingCategory);
        await catalogApi.createCategory(createdTenant.id, {
          parentId: null,
          slug: 'umumi-kataloq',
          displayName: locale === 'en' ? 'General Catalog' : 'Ümumi Kataloq',
          sortOrder: 1,
          isActive: true,
        });
        updateLaunchStep('category', 'done');
      }

      await queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
      if (autoPublished) {
        await queryClient.invalidateQueries({ queryKey: ['configs', createdTenant.id] });
        await queryClient.invalidateQueries({ queryKey: ['config', 'active', createdTenant.id] });
      }
      toast.success(`"${createdTenant.name}" ${copy.successToast}`);

      const targetTenantId = createdTenant.id;
      resetWizard();
      onClose();
      navigate(`/admin/stores/${targetTenantId}/studio`);
    } catch (err) {
      updateLaunchStep(activeKey, 'error');
      const message = extractProblemMessage(err);
      setLaunchError(message);
      setStepStatus(null);
      if (createdTenant) {
        setPartialTenant(createdTenant);
        await queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
        if (autoPublished) {
          await queryClient.invalidateQueries({ queryKey: ['configs', createdTenant.id] });
          await queryClient.invalidateQueries({ queryKey: ['config', 'active', createdTenant.id] });
        }
      }
      toast.error(message);
    } finally {
      setIsLaunching(false);
    }
  };

  const handleOpenPartialStudio = () => {
    if (!partialTenant) return;
    const targetTenantId = partialTenant.id;
    setActiveTenantId(targetTenantId);
    resetWizard();
    onClose();
    navigate(`/admin/stores/${targetTenantId}/studio`);
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={copy.modalTitle}
      subtitle={copy.modalSubtitle}
      maxWidthClass="max-w-2xl"
    >
      <div className="flex flex-col gap-5">
        <nav aria-label="Onboarding steps" className="grid grid-cols-3 gap-2">
          {copy.steps.map((item) => {
            const isActive = step === item.num;
            const isCompleted = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                disabled={isLaunching || Boolean(partialTenant) || item.num > step}
                onClick={() => {
                  if (item.num < step && !isLaunching && !partialTenant) {
                    setStep(item.num);
                  }
                }}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left transition-all ${
                  isActive
                    ? 'bg-primary text-on-primary border-primary shadow-sm'
                    : isCompleted
                      ? 'glass-surface border-outline-strong text-on-surface hover:border-primary/40 cursor-pointer'
                      : 'bg-surface-container-low/70 border-outline text-on-surface-variant cursor-default'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[11px] font-semibold shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-on-primary'
                      : isCompleted
                        ? 'bg-status-active/15 text-status-active'
                        : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {isCompleted ? <Check className="w-3 h-3" /> : item.num}
                </span>
                <span className="font-label text-[12px] font-medium truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {step === 1 ? (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-on-surface">
                {copy.nameLabel}
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleNext();
                  }
                }}
                placeholder={t.stores.displayNamePlaceholder}
                autoFocus
                className="w-full px-3.5 py-2.5 bg-surface/85 border border-outline rounded-lg font-body text-[14px] text-on-surface focus:border-primary focus:outline-none"
              />
              {step1Attempted && nameError ? (
                <span className="font-mono text-[11px] text-status-error">{nameError}</span>
              ) : null}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-on-surface">
                {copy.slugLabel}
              </span>
              <div className="flex items-center border border-outline rounded-lg bg-surface-container-low/80 overflow-hidden focus-within:border-primary">
                <span className="px-3.5 py-2.5 font-mono text-[12px] text-on-surface-variant border-r border-outline select-none">
                  /s/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleNext();
                    }
                  }}
                  placeholder="apex-electronics"
                  className="flex-1 px-3.5 py-2.5 bg-surface/85 font-mono text-[13px] text-on-surface focus:outline-none"
                />
              </div>
              <span className="font-body text-[11px] text-on-surface-variant">
                {copy.slugHint}
              </span>
              {step1Attempted && slugError ? (
                <span className="font-mono text-[11px] text-status-error">{slugError}</span>
              ) : null}
            </label>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-col gap-3">
            <p className="font-body text-[13px] text-on-surface-variant">{copy.templatePrompt}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {presetSummaries.map(({ preset, attributeCount, filterCount, themeDots }) => {
                const isSelected = selectedPreset === preset.id;
                const meta = preset[lang];
                const Icon = PRESET_ICONS[preset.id];
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectTemplate(preset.id)}
                    className={`group text-left rounded-xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'bg-white/90 border-primary ring-1 ring-primary/15 shadow-sm'
                        : 'glass-surface border-outline hover:border-outline-strong'
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                              isSelected
                                ? 'bg-primary text-on-primary border-primary'
                                : 'bg-surface-container text-on-surface border-outline'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="font-headline text-[14px] font-semibold text-on-surface truncate">
                            {meta.name}
                          </span>
                        </div>
                        {isSelected ? (
                          <span className="w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-surface-container border border-outline font-mono text-[10px] text-on-surface">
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

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline/80 font-mono text-[11px] text-on-surface-variant">
                      <div className="flex items-center gap-2.5">
                        <span>
                          {attributeCount} {copy.attributesLabel}
                        </span>
                        <span>·</span>
                        <span>
                          {filterCount} {copy.filtersLabel}
                        </span>
                      </div>
                      {themeDots.length > 0 ? (
                        <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                          {themeDots.map((hex, idx) => (
                            <span
                              key={`${preset.id}-dot-${idx}`}
                              className="w-3 h-3 rounded-full border border-black/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleSelectTemplate('blank')}
                className={`group text-left rounded-xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                  selectedPreset === 'blank'
                    ? 'bg-white/90 border-primary ring-1 ring-primary/15 shadow-sm'
                    : 'glass-surface border-outline hover:border-outline-strong'
                }`}
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                          selectedPreset === 'blank'
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container text-on-surface border-outline'
                        }`}
                      >
                        <Layers className="w-4 h-4" />
                      </span>
                      <span className="font-headline text-[14px] font-semibold text-on-surface truncate">
                        {copy.blankName}
                      </span>
                    </div>
                    {selectedPreset === 'blank' ? (
                      <span className="w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-surface-container border border-outline font-mono text-[10px] text-on-surface">
                      {copy.blankBadge}
                    </span>
                    <span className="font-label text-[11px] font-medium text-on-surface-variant">
                      {copy.blankStrategy}
                    </span>
                  </div>

                  <p className="font-body text-[12px] text-on-surface-variant leading-relaxed">
                    {copy.blankDescription}
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-outline/80 font-mono text-[11px] text-on-surface-variant">
                  <span>0 {copy.attributesLabel}</span>
                  <span>·</span>
                  <span>0 {copy.filtersLabel}</span>
                </div>
              </button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-col gap-4">
            <div className="glass-surface border border-outline rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-surface-container border border-outline flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4 text-on-surface" />
                </div>
                <div className="min-w-0">
                  <div className="font-label text-[11px] text-on-surface-variant">
                    {copy.summaryStore}
                  </div>
                  <div className="font-headline text-[14px] font-semibold text-on-surface truncate">
                    {trimmedName}
                  </div>
                  <div className="font-mono text-[12px] text-on-surface-variant truncate">
                    /s/{trimmedSlug}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-surface-container border border-outline flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-on-surface" />
                </div>
                <div className="min-w-0">
                  <div className="font-label text-[11px] text-on-surface-variant">
                    {copy.summaryTemplate}
                  </div>
                  <div className="font-headline text-[14px] font-semibold text-on-surface truncate">
                    {selectedPresetSummary ? selectedPresetSummary.preset[lang].name : copy.blankName}
                  </div>
                  <div className="font-mono text-[11px] text-on-surface-variant truncate">
                    {selectedPresetSummary
                      ? `${selectedPresetSummary.attributeCount} ${copy.attributesLabel} · ${selectedPresetSummary.filterCount} ${copy.filtersLabel}`
                      : copy.blankStrategy}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors ${
                  selectedPreset === 'blank'
                    ? 'bg-surface-container-low/60 border-outline opacity-60 cursor-not-allowed'
                    : 'glass-surface border-outline hover:border-outline-strong cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedPreset === 'blank' ? false : autoPublish}
                  disabled={selectedPreset === 'blank' || isLaunching || Boolean(partialTenant)}
                  onChange={(e) => setAutoPublish(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-primary rounded border-outline"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-[13px] font-medium text-on-surface">
                    {copy.optAutoPublish}
                  </span>
                  {selectedPreset === 'blank' ? (
                    <span className="font-body text-[11px] text-on-surface-variant">
                      {copy.optAutoPublishBlankHint}
                    </span>
                  ) : null}
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border glass-surface border-outline hover:border-outline-strong cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={createStarterCategory}
                  disabled={isLaunching || Boolean(partialTenant)}
                  onChange={(e) => setCreateStarterCategory(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-primary rounded border-outline"
                />
                <span className="font-label text-[13px] font-medium text-on-surface">
                  {copy.optStarterCategory}
                </span>
              </label>
            </div>

            {launchSteps.length > 0 ? (
              <div className="p-3.5 rounded-xl bg-surface-container-low/90 border border-outline flex flex-col gap-2">
                {stepStatus ? (
                  <div className="flex items-center gap-2 font-mono text-[11px] text-on-surface font-medium">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>{stepStatus}</span>
                  </div>
                ) : null}
                <div className="flex flex-col gap-1.5">
                  {launchSteps.map((item) => (
                    <div key={item.key} className="flex items-center gap-2 text-[12px]">
                      {item.status === 'running' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
                      ) : item.status === 'done' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-status-active shrink-0" />
                      ) : item.status === 'error' ? (
                        <AlertCircle className="w-3.5 h-3.5 text-status-error shrink-0" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border border-outline-strong shrink-0" />
                      )}
                      <span
                        className={`font-body ${
                          item.status === 'error'
                            ? 'text-status-error'
                            : item.status === 'done'
                              ? 'text-on-surface'
                              : 'text-on-surface-variant'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {launchError ? (
              <div className="p-3.5 rounded-xl bg-rose-surface border border-status-error/30 flex flex-col gap-2">
                <p className="font-body text-[12px] text-on-rose-surface whitespace-pre-line">
                  {launchError}
                </p>
                {partialTenant ? (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="font-body text-[11px] text-on-rose-surface/90">
                      {copy.partialFailureHint}
                    </span>
                    <button
                      type="button"
                      onClick={handleOpenPartialStudio}
                      className="px-3 py-1.5 bg-primary text-on-primary rounded font-label text-[12px] font-medium shrink-0 hover:opacity-90"
                    >
                      {copy.openCreatedStudio}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline">
          <div>
            {step > 1 && !partialTenant ? (
              <button
                type="button"
                disabled={isLaunching}
                onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-surface border border-outline rounded-lg font-label text-[13px] text-on-surface hover:bg-surface-container disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{copy.back}</span>
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isLaunching}
              onClick={handleClose}
              className="px-4 py-2 bg-surface border border-outline rounded-lg font-label text-[13px] text-on-surface hover:bg-surface-container disabled:opacity-50"
            >
              {t.common.cancel}
            </button>

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded-lg font-label text-[13px] font-medium hover:opacity-90"
              >
                <span>{copy.next}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : !partialTenant ? (
              <button
                type="button"
                disabled={isLaunching}
                onClick={() => void handleLaunch()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded-lg font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-60"
              >
                {isLaunching ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Rocket className="w-3.5 h-3.5" />
                )}
                <span>{isLaunching ? copy.launching : copy.launch}</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </Modal>
  );
}
