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
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { Field, TextInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Panel, PanelSection } from '@/components/ui/Panel';
import {
  VERTICAL_PRESETS,
  type VerticalPresetId,
  type VerticalPresetLocaleMeta,
  type VerticalPresetMeta,
} from '@/data/verticalPresets';
import type { Locale } from '@/i18n/types';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { cn } from '@/lib/cn';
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
  flagship_pro_retail: Store,
  blank: Layers,
};

const RU_PRESET_META: Record<VerticalPresetId, VerticalPresetLocaleMeta> = {
  electronics: {
    name: 'Электроника и техника',
    description:
      'Технический каталог со слайдером ОЗУ, вариантами SSD, цветами корпуса и быстрой доставкой.',
    strategyLabel: 'Левая панель + верхняя панель',
  },
  fashion: {
    name: 'Одежда и мода',
    description:
      'Витрина моды и одежды с размерами, палитрой цветов, материалами, сезонами и экспресс-доставкой.',
    strategyLabel: 'Верхняя панель + заголовок категории + правая панель',
  },
  barber: {
    name: 'Барбершоп и уход',
    description:
      'Каталог для барбершопа и мужского ухода с типом волос, степенью фиксации, финишем, ароматом и объёмом.',
    strategyLabel: 'Левая панель + верхняя панель',
  },
  cosmetics: {
    name: 'Косметика и парфюмерия',
    description:
      'Витрина красоты и ухода с типом кожи, объёмом (мл), уровнем защиты SPF и органическими фильтрами.',
    strategyLabel: 'Верхняя панель + левая панель',
  },
  furniture: {
    name: 'Мебель и интерьер',
    description:
      'Каталог товаров для дома с шириной (см), выбором материала, палитрой цветов и опцией сборки.',
    strategyLabel: 'Правая панель + верхняя панель',
  },
  flagship_pro_retail: {
    name: 'Флагманский ритейл PRO',
    description:
      'Флагманский шаблон витрины с мега-меню, бейджами скидок, калькулятором рассрочки и заказом в 1 клик.',
    strategyLabel: 'Мега-меню + левая панель + быстрый заказ',
  },
};

function getPresetMeta(
  preset: VerticalPresetMeta,
  locale: Locale,
): VerticalPresetLocaleMeta {
  if (locale === 'ru') return RU_PRESET_META[preset.id];
  return preset[locale];
}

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
    templateTitle: 'Sektor şablonu seçin',
    templatePrompt: 'Mağazanızın başlanğıc sxemini seçin. İstənilən vaxt Studio-da dəyişə bilərsiniz.',
    attributesLabel: 'atribut',
    filtersLabel: 'filtr',
    blankName: 'Boş Mağaza',
    blankBadge: 'custom',
    blankStrategy: 'Sərbəst Quruluş',
    blankDescription:
      'Hazır şablon olmadan sıfırdan başlayın. Atributları, filtrləri və slotları Studio-da özünüz qurun.',
    summaryTitle: 'Yekun baxış',
    summaryStore: 'Mağaza',
    summaryTemplate: 'Şablon',
    optionsTitle: 'Başlanğıc tənzimləmələri',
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
    templateTitle: 'Choose a vertical template',
    templatePrompt: 'Choose a starting schema for your storefront. You can customize everything later in Studio.',
    attributesLabel: 'attributes',
    filtersLabel: 'filters',
    blankName: 'Blank Store',
    blankBadge: 'custom',
    blankStrategy: 'Custom Setup',
    blankDescription:
      'Start from scratch without a preset schema. Configure attributes, filters, and layout slots manually in Studio.',
    summaryTitle: 'Summary',
    summaryStore: 'Store',
    summaryTemplate: 'Template',
    optionsTitle: 'Launch options',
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
  ru: {
    modalTitle: 'Создание нового магазина',
    modalSubtitle: 'Настройте профиль магазина, вертикальный шаблон и стартовый каталог за 3 шага.',
    steps: [
      { num: 1 as const, label: 'Данные магазина' },
      { num: 2 as const, label: 'Шаблон ниши' },
      { num: 3 as const, label: 'Быстрый запуск' },
    ],
    nameLabel: 'Название магазина',
    slugLabel: 'URL витрины (Slug)',
    slugHint: 'Только строчные латинские буквы, цифры и дефисы (-).',
    errNameMin: 'Название магазина должно содержать не менее 2 символов.',
    errSlugInvalid: 'Slug должен содержать не менее 2 символов и только a-z, 0-9, -.',
    templateTitle: 'Выберите вертикальный шаблон',
    templatePrompt:
      'Выберите стартовую схему для вашей витрины. Позже вы сможете изменить всё в Студии.',
    attributesLabel: 'атрибутов',
    filtersLabel: 'фильтров',
    blankName: 'Пустой магазин',
    blankBadge: 'custom',
    blankStrategy: 'Свободная настройка',
    blankDescription:
      'Начните с нуля без готовой схемы. Настройте атрибуты, фильтры и слоты вручную в Студии.',
    summaryTitle: 'Сводка',
    summaryStore: 'Магазин',
    summaryTemplate: 'Шаблон',
    optionsTitle: 'Параметры запуска',
    optAutoPublish: 'Автоматически проверить и опубликовать конфигурацию',
    optAutoPublishBlankHint:
      'Недоступно для пустого магазина, пока черновик конфигурации не создан в Студии.',
    optStarterCategory: 'Создать стартовую категорию (Общий каталог)',
    back: 'Назад',
    next: 'Далее',
    launch: 'Создать и открыть магазин',
    launching: 'Запуск...',
    stepCreatingTenant: 'Создание магазина...',
    stepSavingConfig: 'Сохранение черновика шаблона...',
    stepValidatingConfig: 'Проверка конфигурации магазина...',
    stepPublishingConfig: 'Публикация конфигурации...',
    stepCreatingCategory: 'Создание стартовой категории (Общий каталог)...',
    stepLabelTenant: 'Создание учётной записи магазина',
    stepLabelConfig: 'Сохранение черновика конфигурации',
    stepLabelPublish: 'Проверка и публикация конфигурации',
    stepLabelCategory: 'Создание стартовой категории',
    partialFailureHint:
      'Магазин создан, но один из следующих шагов не удался. Вы можете открыть Студию и завершить настройку.',
    openCreatedStudio: 'Открыть Студию',
    successToast: 'создан, открывается Студия.',
  },
} as const;

export function StoreOnboardingWizardModal({ open, onClose }: StoreOnboardingWizardModalProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { locale, t } = useTranslation();
  const setActiveTenantId = useAuthStore((s) => s.setActiveTenantId);

  const copy = WIZARD_COPY[locale];

  const [step, setStep] = useState<WizardStep>(1);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [step1Attempted, setStep1Attempted] = useState(false);

  const defaultPresetId: TemplateSelection = VERTICAL_PRESETS[0]?.id ?? 'blank';
  const [selectedPreset, setSelectedPreset] = useState<TemplateSelection>(defaultPresetId);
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
        return {
          preset,
          attributeCount: doc.attributes.length,
          filterCount: doc.filters.length,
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
    setSelectedPreset(defaultPresetId);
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
          toast.warning(
            tr(
              locale,
              'Mağaza qaralama kimi yaradıldı — yayımlamaq üçün Studiyada "Canlı Yayımla" düyməsini sıxın.',
              'Store created as draft — click "Publish Live" in Studio to launch.',
              'Магазин создан как черновик — нажмите «Опубликовать» в Студии.',
            ),
          );
        }
      }

      if (createStarterCategory) {
        activeKey = 'category';
        updateLaunchStep('category', 'running');
        setStepStatus(copy.stepCreatingCategory);
        await catalogApi.createCategory(createdTenant.id, {
          parentId: null,
          slug: 'umumi-kataloq',
          displayName: tr(locale, 'Ümumi Kataloq', 'General Catalog', 'Общий каталог'),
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
      size="lg"
      title={copy.modalTitle}
      description={copy.modalSubtitle}
      footer={
        <>
          <div>
            {step > 1 && !partialTenant ? (
              <Button
                variant="secondary"
                leadingIcon={<ArrowLeft />}
                disabled={isLaunching}
                onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
              >
                {copy.back}
              </Button>
            ) : (
              <Button variant="ghost" disabled={isLaunching} onClick={handleClose}>
                {t.common.cancel}
              </Button>
            )}
          </div>
          <div className="page-head__actions">
            {step > 1 && !partialTenant && (
              <Button variant="ghost" disabled={isLaunching} onClick={handleClose}>
                {t.common.cancel}
              </Button>
            )}
            {step < 3 ? (
              <Button
                variant="primary"
                size="lg"
                trailingIcon={<ArrowRight />}
                onClick={handleNext}
              >
                {copy.next}
              </Button>
            ) : !partialTenant ? (
              <Button
                variant="primary"
                size="lg"
                leadingIcon={
                  isLaunching ? <Loader2 className="animate-spin" /> : <Rocket />
                }
                disabled={isLaunching}
                onClick={() => void handleLaunch()}
              >
                {isLaunching ? copy.launching : copy.launch}
              </Button>
            ) : null}
          </div>
        </>
      }
    >
      <ol
        className="stepper"
        aria-label={tr(locale, 'Qurulum addımları', 'Onboarding steps', 'Этапы настройки')}
      >
        {copy.steps.map((item) => {
          const isCurrent = step === item.num;
          const isDone = step > item.num;
          const canJumpBack = item.num < step && !isLaunching && !partialTenant;
          return (
            <li
              key={item.num}
              className={cn(
                'stepper__item',
                isDone && 'is-done',
                isCurrent && 'is-current',
              )}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <button
                type="button"
                disabled={isLaunching || Boolean(partialTenant) || item.num > step}
                onClick={() => {
                  if (canJumpBack) {
                    setStep(item.num);
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  flex: 1,
                  minWidth: 0,
                  padding: 0,
                  border: 0,
                  background: 'transparent',
                  color: 'inherit',
                  font: 'inherit',
                  textAlign: 'left',
                  cursor: canJumpBack ? 'pointer' : 'inherit',
                }}
              >
                <span className="stepper__marker" aria-hidden>
                  {isDone ? <Check size={14} strokeWidth={3} /> : item.num}
                </span>
                <span className="stepper__label">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {step === 1 ? (
        <div className="wizard-form">
          <Field
            label={copy.nameLabel}
            error={step1Attempted ? nameError : undefined}
          >
            {(id, describedBy) => (
              <TextInput
                id={id}
                data-autofocus
                aria-describedby={describedBy}
                aria-invalid={Boolean(step1Attempted && nameError)}
                placeholder={t.stores.displayNamePlaceholder}
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleNext();
                  }
                }}
              />
            )}
          </Field>

          <Field
            label={copy.slugLabel}
            hint={copy.slugHint}
            error={step1Attempted ? slugError : undefined}
          >
            {(id, describedBy) => (
              <TextInput
                id={id}
                leading="/s/"
                aria-describedby={describedBy}
                aria-invalid={Boolean(step1Attempted && slugError)}
                placeholder="apex-electronics"
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleNext();
                  }
                }}
              />
            )}
          </Field>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="wizard-sectors">
          <h3 className="wizard__question">{copy.templateTitle}</h3>
          <p className="wizard__hint">{copy.templatePrompt}</p>
          <div className="sector-grid" role="radiogroup" aria-label={copy.steps[1].label}>
            {presetSummaries.map(({ preset, attributeCount, filterCount }) => {
              const isSelected = selectedPreset === preset.id;
              const meta = getPresetMeta(preset, locale);
              const Icon = PRESET_ICONS[preset.id];
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={cn('sector-card', isSelected && 'is-selected')}
                  onClick={() => handleSelectTemplate(preset.id)}
                >
                  <span className="sector-card__radio" aria-hidden>
                    {isSelected && <Check size={13} strokeWidth={3} />}
                  </span>
                  <span className="sector-card__art" aria-hidden>
                    <Icon size={28} />
                  </span>
                  <span className="sector-card__body">
                    <span className="sector-card__title">
                      {meta.name}
                      <Badge tone="info">{preset.placementBadge}</Badge>
                    </span>
                    <span className="sector-card__desc">{meta.description}</span>
                    <span className="sector-card__chips">
                      <span className="chip chip--blue tabular">
                        {attributeCount} {copy.attributesLabel}
                      </span>
                      <span className="chip chip--green tabular">
                        {filterCount} {copy.filtersLabel}
                      </span>
                      <span className="chip">{meta.strategyLabel}</span>
                    </span>
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              role="radio"
              aria-checked={selectedPreset === 'blank'}
              className={cn('sector-card', selectedPreset === 'blank' && 'is-selected')}
              onClick={() => handleSelectTemplate('blank')}
            >
              <span className="sector-card__radio" aria-hidden>
                {selectedPreset === 'blank' && <Check size={13} strokeWidth={3} />}
              </span>
              <span className="sector-card__art" aria-hidden>
                <Layers size={28} />
              </span>
              <span className="sector-card__body">
                <span className="sector-card__title">
                  {copy.blankName}
                  <Badge tone="neutral">{copy.blankBadge}</Badge>
                </span>
                <span className="sector-card__desc">{copy.blankDescription}</span>
                <span className="sector-card__chips">
                  <span className="chip chip--blue tabular">0 {copy.attributesLabel}</span>
                  <span className="chip chip--green tabular">0 {copy.filtersLabel}</span>
                  <span className="chip">{copy.blankStrategy}</span>
                </span>
              </span>
            </button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="wizard-start">
          <Panel title={copy.summaryTitle}>
            <PanelSection>
              <dl className="store-config">
                <div>
                  <dt style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Store size={14} aria-hidden />
                    {copy.summaryStore}
                  </dt>
                  <dd>
                    {trimmedName} (<span className="tabular">/s/{trimmedSlug}</span>)
                  </dd>
                </div>
                <div>
                  <dt style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={14} aria-hidden />
                    {copy.summaryTemplate}
                  </dt>
                  <dd>
                    {selectedPresetSummary
                      ? getPresetMeta(selectedPresetSummary.preset, locale).name
                      : copy.blankName}
                  </dd>
                </div>
                <div>
                  <dt>{copy.attributesLabel} / {copy.filtersLabel}</dt>
                  <dd className="tabular">
                    {selectedPresetSummary
                      ? `${selectedPresetSummary.attributeCount} ${copy.attributesLabel} · ${selectedPresetSummary.filterCount} ${copy.filtersLabel}`
                      : copy.blankStrategy}
                  </dd>
                </div>
              </dl>
            </PanelSection>

            {launchSteps.length > 0 ? (
              <PanelSection title={stepStatus ?? undefined}>
                <ul className="confirm-list" style={{ gap: 10 }}>
                  {launchSteps.map((item) => (
                    <li
                      key={item.key}
                      style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                    >
                      {item.status === 'running' ? (
                        <Loader2 size={16} className="animate-spin" style={{ color: 'var(--blue-600)', flexShrink: 0 }} />
                      ) : item.status === 'done' ? (
                        <CheckCircle2 size={16} style={{ color: 'var(--green-600)', flexShrink: 0 }} />
                      ) : item.status === 'error' ? (
                        <AlertCircle size={16} style={{ color: 'var(--red-700)', flexShrink: 0 }} />
                      ) : (
                        <span
                          aria-hidden
                          style={{
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            border: '1.5px solid var(--border-strong)',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <span
                        style={{
                          fontSize: 'var(--fs-13)',
                          color:
                            item.status === 'error'
                              ? 'var(--red-700)'
                              : item.status === 'done'
                                ? 'var(--text)'
                                : 'var(--text-2)',
                        }}
                      >
                        {item.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </PanelSection>
            ) : null}

            {launchError ? (
              <PanelSection>
                <div
                  role="alert"
                  style={{
                    padding: 14,
                    borderRadius: 'var(--r-card)',
                    border: '1px solid var(--red-line)',
                    background: 'var(--red-50)',
                    color: 'var(--red-700)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <p style={{ fontSize: 'var(--fs-13)', whiteSpace: 'pre-line' }}>
                    {launchError}
                  </p>
                  {partialTenant ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontSize: 'var(--fs-12)' }}>
                        {copy.partialFailureHint}
                      </span>
                      <Button variant="primary" size="sm" onClick={handleOpenPartialStudio}>
                        {copy.openCreatedStudio}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </PanelSection>
            ) : null}
          </Panel>

          <div className="wizard-summary">
            <h3 className="wizard__question">{copy.optionsTitle}</h3>
            <div
              aria-disabled={selectedPreset === 'blank' || isLaunching || Boolean(partialTenant)}
              style={{
                opacity: selectedPreset === 'blank' ? 0.6 : undefined,
                pointerEvents:
                  selectedPreset === 'blank' || isLaunching || Boolean(partialTenant)
                    ? 'none'
                    : undefined,
              }}
            >
              <Switch
                checked={selectedPreset === 'blank' ? false : autoPublish}
                onChange={(checked) => {
                  if (selectedPreset !== 'blank' && !isLaunching && !partialTenant) {
                    setAutoPublish(checked);
                  }
                }}
                label={copy.optAutoPublish}
                description={
                  selectedPreset === 'blank' ? copy.optAutoPublishBlankHint : undefined
                }
              />
            </div>

            <div
              aria-disabled={isLaunching || Boolean(partialTenant)}
              style={{
                pointerEvents:
                  isLaunching || Boolean(partialTenant) ? 'none' : undefined,
              }}
            >
              <Switch
                checked={createStarterCategory}
                onChange={(checked) => {
                  if (!isLaunching && !partialTenant) {
                    setCreateStarterCategory(checked);
                  }
                }}
                label={copy.optStarterCategory}
              />
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
