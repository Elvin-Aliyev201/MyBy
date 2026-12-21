import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Rocket,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Store,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  aiApi,
  formatAiSessionStatus,
  isRefusedStatus,
  isUserMessageRole,
  type AiApplyPlanResponse,
  type AiMessageResponse,
  type AiSendMessageResponse,
} from '@/api/aiApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { tr } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';
import { cn } from '@/lib/cn';
import { extractProblemMessage, formatDateTime, safeParseJson } from '@/lib/format';

interface AiStoreArchitectSectionProps {
  tenantId: string;
  locale: Locale;
  compact?: boolean;
  onApplied?: (result: AiApplyPlanResponse) => void;
}

interface ParsedTheme {
  primary?: string;
  primaryColor?: string;
  accent?: string;
  accentColor?: string;
  background?: string;
  backgroundColor?: string;
  surface?: string;
  surfaceColor?: string;
  headingFont?: string;
  bodyFont?: string;
  typography?: {
    headingFont?: string;
    bodyFont?: string;
  };
  colors?: {
    primary?: string;
    accent?: string;
    background?: string;
    surface?: string;
  };
}

interface ParsedPlan {
  theme?: ParsedTheme;
  layout?: {
    activeSlots?: string[];
  };
  semanticLayout?: Record<string, unknown>;
  shippingMethods?: unknown[];
  shippingZones?: unknown[];
  shipping?: {
    zones?: unknown[];
    methods?: unknown[];
  };
  modules?: Record<string, boolean>;
}

interface ParsedBlueprint {
  categories?: unknown[];
  brands?: unknown[];
  products?: unknown[];
  starterProducts?: unknown[];
}

interface ParsedDiffSummary {
  summary?: string;
  changes?: string[];
  addedSections?: string[];
  modifiedSections?: string[];
  activeSectionsCount?: number;
  shippingZonesCount?: number;
  categoriesCount?: number;
  brandsCount?: number;
  productsCount?: number;
  validationStatus?: string;
  validationErrors?: string[];
  repairAttempts?: number;
}

function getStarterPrompts(locale: Locale): string[] {
  return [
    tr(
      locale,
      'Bu platforma nədir və mağazamı necə qurum?',
      'What is this platform and how do I build my store?',
      'Что это за платформа и как создать магазин?',
    ),
    tr(
      locale,
      'Bakıda premium minimalist elektronika və aksesuar mağazası qur: tünd aksentlər, RAM/yaddaş filtrləri və sürətli çatdırılma zonaları ilə.',
      'Build a minimalist electronics & accessories store with dark accents, RAM/storage filters, and express delivery zones.',
      'Создай минималистичный магазин электроники и аксессуаров с тёмными акцентами, фильтрами RAM/памяти и зонами быстрой доставки.',
    ),
    tr(
      locale,
      'İsti bej və qızılı tonlarda qadın geyim butiki yarat: ölçü və rəng filtrləri, brend vitrini və 4 başlanğıc məhsul ilə.',
      'Design a warm beige and gold fashion boutique with size/color filters, brand showcase, and 4 starter products.',
      'Спроектируй бутик одежды в тёплых бежево-золотых тонах с фильтрами размера и цвета, витриной брендов и 4 стартовыми товарами.',
    ),
    tr(
      locale,
      'Təbii kosmetika və dəriyə qulluq mağazası hazırla: təmiz ağ fon, yaşıl aksent, SPF və dəri tipi filtrləri ilə.',
      'Create a clean natural skincare & cosmetics store with crisp white surface, botanical green accents, SPF and skin-type filters.',
      'Создай магазин натуральной косметики с чистым белым фоном, зелёными акцентами, фильтрами SPF и типа кожи.',
    ),
  ];
}

function countSemanticSections(semanticLayout?: Record<string, unknown>): number {
  if (!semanticLayout || typeof semanticLayout !== 'object') return 0;
  let total = 0;
  for (const zone of Object.values(semanticLayout)) {
    if (Array.isArray(zone)) {
      total += zone.length;
    } else if (zone && typeof zone === 'object') {
      const maybeSections = (zone as { sections?: unknown; blocks?: unknown }).sections ??
        (zone as { blocks?: unknown }).blocks;
      if (Array.isArray(maybeSections)) {
        total += maybeSections.length;
      } else {
        total += 1;
      }
    }
  }
  return total;
}

export function AiStoreArchitectSection({
  tenantId,
  locale,
  compact = false,
  onApplied,
}: AiStoreArchitectSectionProps) {
  const queryClient = useQueryClient();
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [promptInput, setPromptInput] = useState('');
  const [seedDemoCatalog, setSeedDemoCatalog] = useState(true);
  const [newStoreName, setNewStoreName] = useState('');
  const [lastApplied, setLastApplied] = useState<AiApplyPlanResponse | null>(null);
  const [lastSendMeta, setLastSendMeta] = useState<AiSendMessageResponse | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const healthQuery = useQuery({
    queryKey: ['ai', 'health', tenantId],
    queryFn: () => aiApi.getHealth(tenantId),
    enabled: Boolean(tenantId),
    refetchInterval: 30_000,
    retry: 1,
  });

  const sessionsQuery = useQuery({
    queryKey: ['ai', 'sessions', tenantId],
    queryFn: () => aiApi.getSessions(tenantId),
    enabled: Boolean(tenantId),
  });

  const sessions = sessionsQuery.data ?? [];

  useEffect(() => {
    if (!selectedSessionId && sessions.length > 0) {
      setSelectedSessionId(sessions[0]!.id);
    }
  }, [sessions, selectedSessionId]);

  const detailQuery = useQuery({
    queryKey: ['ai', 'session', tenantId, selectedSessionId],
    queryFn: () => aiApi.getSessionDetail(tenantId, selectedSessionId!),
    enabled: Boolean(tenantId && selectedSessionId),
  });

  const createSessionMutation = useMutation({
    mutationFn: (title?: string | null) => aiApi.createSession(tenantId, title),
    onSuccess: (created) => {
      setSelectedSessionId(created.id);
      setLastSendMeta(null);
      void queryClient.invalidateQueries({ queryKey: ['ai', 'sessions', tenantId] });
      toast.success(
        tr(locale, 'Yeni AI sessiya yaradıldı.', 'New AI session created.', 'Создана новая AI-сессия.'),
      );
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (rawPrompt: string) => {
      const trimmed = rawPrompt.trim();
      let targetSessionId = selectedSessionId;
      if (!targetSessionId) {
        const autoTitle = trimmed.slice(0, 60) || tr(locale, 'Yeni mağaza planı', 'New store plan', 'Новый план магазина');
        const created = await aiApi.createSession(tenantId, autoTitle);
        targetSessionId = created.id;
        setSelectedSessionId(created.id);
        await queryClient.invalidateQueries({ queryKey: ['ai', 'sessions', tenantId] });
      }
      return aiApi.sendMessage(tenantId, targetSessionId, {
        prompt: trimmed,
        preferredLocale: locale,
      });
    },
    onSuccess: (res) => {
      setPromptInput('');
      setLastSendMeta(res);
      setSelectedSessionId(res.sessionId);
      void queryClient.invalidateQueries({ queryKey: ['ai', 'sessions', tenantId] });
      void queryClient.invalidateQueries({ queryKey: ['ai', 'session', tenantId, res.sessionId] });
      if (res.autoApplied) {
        setLastApplied(res.autoApplied);
        void queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
        void queryClient.invalidateQueries({ queryKey: ['tenants'] });
        void queryClient.invalidateQueries({ queryKey: ['categories'] });
        void queryClient.invalidateQueries({ queryKey: ['brands'] });
        void queryClient.invalidateQueries({ queryKey: ['products'] });
        toast.success(
          tr(
            locale,
            `Yeni mağaza yaradıldı və yayımlandı! ${res.autoApplied.createdCategoriesCount} kateqoriya, ${res.autoApplied.createdBrandsCount} brend, ${res.autoApplied.createdProductsCount} məhsul.`,
            `New store created and published! ${res.autoApplied.createdCategoriesCount} categories, ${res.autoApplied.createdBrandsCount} brands, ${res.autoApplied.createdProductsCount} products.`,
            `Новый магазин создан и опубликован! ${res.autoApplied.createdCategoriesCount} кат., ${res.autoApplied.createdBrandsCount} брендов, ${res.autoApplied.createdProductsCount} товаров.`,
          ),
        );
        onApplied?.(res.autoApplied);
      }
      if (isRefusedStatus(res.status)) {
        toast.warning(
          tr(
            locale,
            'Sorğu mağaza qurucusu çərçivəsindən kənar olduğu üçün dayandırıldı.',
            'This request is outside the store builder scope.',
            'Этот запрос выходит за рамки создания магазина.',
          ),
        );
      }
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const applyMutation = useMutation({
    mutationFn: (vars: boolean | { publish: boolean; asNewStore?: boolean }) => {
      const publish = typeof vars === 'boolean' ? vars : vars.publish;
      const asNewStore = typeof vars === 'boolean' ? false : Boolean(vars.asNewStore);
      const trimmedName = newStoreName.trim();
      return aiApi.applyPlan(tenantId, selectedSessionId!, {
        publish,
        seedDemoCatalog,
        newStoreName: asNewStore ? trimmedName : null,
      });
    },
    onSuccess: (res) => {
      setLastApplied(res);
      toast.success(
        tr(
          locale,
          `v${res.versionNumber} ${res.published ? 'yayımlandı' : 'qaralama kimi tətbiq edildi'} · ${res.createdCategoriesCount} kateqoriya, ${res.createdBrandsCount} brend, ${res.createdProductsCount} məhsul.`,
          `v${res.versionNumber} ${res.published ? 'published' : 'applied as draft'} · ${res.createdCategoriesCount} categories, ${res.createdBrandsCount} brands, ${res.createdProductsCount} products.`,
          `v${res.versionNumber} ${res.published ? 'опубликована' : 'применена как черновик'} · ${res.createdCategoriesCount} кат., ${res.createdBrandsCount} брендов, ${res.createdProductsCount} товаров.`,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: ['config', tenantId] });
      void queryClient.invalidateQueries({ queryKey: ['configs', tenantId] });
      void queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
      void queryClient.invalidateQueries({ queryKey: ['tenants'] });
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      void queryClient.invalidateQueries({ queryKey: ['brands'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['ai', 'sessions', tenantId] });
      void queryClient.invalidateQueries({ queryKey: ['ai', 'session', tenantId, res.sessionId] });
      onApplied?.(res);
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const sessionDetail = detailQuery.data ?? null;
  const messages: AiMessageResponse[] = sessionDetail?.messages ?? [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sendMessageMutation.isPending]);

  const latestPlanJson =
    lastSendMeta && lastSendMeta.sessionId === selectedSessionId && lastSendMeta.latestPlanJson
      ? lastSendMeta.latestPlanJson
      : sessionDetail?.latestPlanJson ?? null;

  const latestBlueprintJson =
    lastSendMeta &&
    lastSendMeta.sessionId === selectedSessionId &&
    lastSendMeta.latestCatalogBlueprintJson
      ? lastSendMeta.latestCatalogBlueprintJson
      : sessionDetail?.latestCatalogBlueprintJson ?? null;

  const latestDiffJson =
    lastSendMeta &&
    lastSendMeta.sessionId === selectedSessionId &&
    lastSendMeta.latestDiffSummaryJson
      ? lastSendMeta.latestDiffSummaryJson
      : sessionDetail?.latestDiffSummaryJson ?? null;

  const latestRun = useMemo(() => {
    const runs = sessionDetail?.runs ?? [];
    return runs.length > 0 ? runs[runs.length - 1] : null;
  }, [sessionDetail?.runs]);

  const previewData = useMemo(() => {
    if (!latestPlanJson && !latestDiffJson) return null;

    const plan = safeParseJson<ParsedPlan | null>(latestPlanJson, null);
    const blueprint = safeParseJson<ParsedBlueprint | null>(latestBlueprintJson, null);
    const diff = safeParseJson<ParsedDiffSummary | null>(latestDiffJson, null);

    const theme = plan?.theme;
    const primaryColor = theme?.colors?.primary ?? theme?.primary ?? theme?.primaryColor ?? null;
    const accentColor = theme?.colors?.accent ?? theme?.accent ?? theme?.accentColor ?? null;
    const backgroundColor =
      theme?.colors?.background ?? theme?.background ?? theme?.backgroundColor ?? null;
    const surfaceColor = theme?.colors?.surface ?? theme?.surface ?? theme?.surfaceColor ?? null;

    const headingFont = theme?.typography?.headingFont ?? theme?.headingFont ?? null;
    const bodyFont = theme?.typography?.bodyFont ?? theme?.bodyFont ?? null;

    const activeSectionsCount =
      diff?.activeSectionsCount ??
      (plan?.semanticLayout
        ? countSemanticSections(plan.semanticLayout)
        : plan?.layout?.activeSlots?.length ?? 0);

    const shippingZonesCount =
      diff?.shippingZonesCount ??
      plan?.shippingZones?.length ??
      plan?.shipping?.zones?.length ??
      plan?.shippingMethods?.length ??
      plan?.shipping?.methods?.length ??
      0;

    const categoriesCount = diff?.categoriesCount ?? blueprint?.categories?.length ?? 0;
    const brandsCount = diff?.brandsCount ?? blueprint?.brands?.length ?? 0;
    const productsCount =
      diff?.productsCount ??
      blueprint?.products?.length ??
      blueprint?.starterProducts?.length ??
      0;

    const rawRunErrors = latestRun?.validationErrorsJson
      ? safeParseJson<string[]>(latestRun.validationErrorsJson, [])
      : [];
    const runErrors = Array.isArray(rawRunErrors) ? rawRunErrors : [];

    const lastMsgErrors = lastSendMeta?.assistantMessage?.validationErrorsJson
      ? safeParseJson<string[]>(lastSendMeta.assistantMessage.validationErrorsJson, [])
      : [];

    const validationErrors: string[] =
      lastSendMeta && lastSendMeta.sessionId === selectedSessionId
        ? Array.isArray(lastSendMeta.validationErrors)
          ? lastSendMeta.validationErrors
          : Array.isArray(lastMsgErrors)
            ? lastMsgErrors
            : []
        : Array.isArray(diff?.validationErrors) && diff.validationErrors.length > 0
          ? diff.validationErrors
          : runErrors;

    const repairAttempts =
      lastSendMeta && lastSendMeta.sessionId === selectedSessionId
        ? lastSendMeta.repairAttempts
        : diff?.repairAttempts ?? latestRun?.repairAttempts ?? 0;

    const swatches = [
      { label: tr(locale, 'Əsas', 'Primary', 'Основной'), color: primaryColor },
      { label: tr(locale, 'Aksent', 'Accent', 'Акцент'), color: accentColor },
      { label: tr(locale, 'Fon', 'Background', 'Фон'), color: backgroundColor },
      { label: tr(locale, 'Səth', 'Surface', 'Поверхность'), color: surfaceColor },
    ].filter((item): item is { label: string; color: string } => Boolean(item.color));

    return {
      swatches,
      headingFont,
      bodyFont,
      activeSectionsCount,
      shippingZonesCount,
      categoriesCount,
      brandsCount,
      productsCount,
      validationErrors,
      repairAttempts,
      diffSummary: diff?.summary ?? null,
      changes: diff?.changes ?? [],
    };
  }, [
    latestPlanJson,
    latestBlueprintJson,
    latestDiffJson,
    latestRun,
    lastSendMeta,
    selectedSessionId,
    locale,
  ]);

  const isHealthy =
    healthQuery.isSuccess &&
    typeof healthQuery.data?.status === 'string' &&
    (healthQuery.data.status.toLowerCase() === 'ok' ||
      healthQuery.data.status.toLowerCase() === 'healthy');

  const starterPrompts = getStarterPrompts(locale);

  function handleSend(customPrompt?: string) {
    const nextPrompt = (customPrompt ?? promptInput).trim();
    if (!nextPrompt || sendMessageMutation.isPending) return;
    sendMessageMutation.mutate(nextPrompt);
  }

  return (
    <div
      className={cn('flex flex-col', compact ? 'gap-3' : 'gap-4')}
      style={compact ? undefined : { maxWidth: '1440px', margin: '0 auto' }}
    >
      {compact ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2"
          style={{ paddingBottom: 8, borderBottom: '1px solid var(--border)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={isHealthy ? 'success' : 'danger'} dot>
              {healthQuery.isLoading
                ? tr(locale, 'Yoxlanılır...', 'Checking...', 'Проверка...')
                : isHealthy
                  ? tr(locale, 'Hazır', 'Ready', 'Готов')
                  : tr(locale, 'Əlçatan deyil', 'Unavailable', 'Недоступен')}
            </Badge>
          </div>
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<MessageSquarePlus size={14} />}
            disabled={createSessionMutation.isPending}
            onClick={() => createSessionMutation.mutate(null)}
          >
            {tr(locale, 'Yeni', 'New', 'Новая')}
          </Button>
        </div>
      ) : (
      <Panel
        title={
          <span className="inline-flex items-center gap-2">
            <Sparkles size={20} style={{ color: 'var(--accent, var(--blue-600))' }} aria-hidden />
            <span>{tr(locale, 'Memar', 'Memar', 'Мемар')}</span>
          </span>
        }
        description={tr(
          locale,
          'Mağazanızı söhbət vasitəsilə qurun, dizaynı dəyişin və bir kliklə yayımlayın.',
          'Build or refine your storefront through conversation, review changes, and publish in one click.',
          'Создавайте и улучшайте магазин в диалоге, проверяйте изменения и публикуйте в один клик.',
        )}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={isHealthy ? 'success' : 'danger'} dot>
              {healthQuery.isLoading
                ? tr(locale, 'Yoxlanılır...', 'Checking...', 'Проверка...')
                : isHealthy
                  ? tr(locale, 'Hazır', 'Ready', 'Готов')
                  : tr(locale, 'Əlçatan deyil', 'Unavailable', 'Недоступен')}
            </Badge>
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<MessageSquarePlus size={15} />}
              disabled={createSessionMutation.isPending}
              onClick={() => createSessionMutation.mutate(null)}
            >
              {tr(locale, '+ Yeni sessiya', '+ New session', '+ Новая сессия')}
            </Button>
          </div>
        }
      />
      )}

      <div className={cn('grid grid-cols-1 gap-4 items-start', compact ? '' : 'lg:grid-cols-12')}>
        {compact ? null : (
        <div className="lg:col-span-3 flex flex-col gap-3">
          <Panel
            title={tr(locale, 'Sessiyalar', 'Sessions', 'Сессии')}
            actions={<Badge tone="neutral">{sessions.length}</Badge>}
          >
            <PanelSection>
              {sessionsQuery.isLoading ? (
                <div className="flex items-center gap-2 text-[13px]" style={{ color: 'var(--text-2)' }}>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{tr(locale, 'Yüklənir...', 'Loading...', 'Загрузка...')}</span>
                </div>
              ) : sessions.length === 0 ? (
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-2)' }}>
                  {tr(
                    locale,
                    'Hələ sessiya yoxdur. İlk mesajınızı yazdıqda avtomatik yaradılacaq.',
                    'No sessions yet. One will be created automatically on your first prompt.',
                    'Сессий пока нет. Первая создастся автоматически при отправке сообщения.',
                  )}
                </p>
              ) : (
                <div className="flex flex-col gap-2 max-h-[520px] overflow-y-auto">
                  {sessions.map((session) => {
                    const active = session.id === selectedSessionId;
                    return (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => {
                          setSelectedSessionId(session.id);
                          setLastSendMeta(null);
                        }}
                        className="w-full text-left flex flex-col gap-1 border transition-colors"
                        style={{
                          padding: '10px 12px',
                          borderRadius: 'var(--r-card)',
                          borderColor: active
                            ? 'var(--accent, var(--blue-500))'
                            : 'var(--border)',
                          background: active
                            ? 'var(--blue-50)'
                            : 'var(--surface-2)',
                          color: 'var(--text)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold truncate">
                            {session.title || tr(locale, 'Adsız sessiya', 'Untitled session', 'Без названия')}
                          </span>
                          <Badge tone={session.appliedConfigVersionId ? 'success' : 'neutral'}>
                            {formatAiSessionStatus(session.status, locale)}
                          </Badge>
                        </div>
                        <span className="text-[11px] font-mono" style={{ color: 'var(--text-2)' }}>
                          {formatDateTime(session.updatedAtUtc || session.createdAtUtc)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </PanelSection>
          </Panel>
        </div>
        )}

        <div className={cn('flex flex-col gap-4', compact ? '' : previewData ? 'lg:col-span-5' : 'lg:col-span-9')}>
          <Panel
            title={tr(locale, 'Memar', 'Memar', 'Мемар')}
            description={
              sessionDetail?.title ??
              tr(
                locale,
                'Mağazanızın stilini, rənglərini, kateqoriyalarını və filtrlərini təsvir edin.',
                'Describe your store style, colors, categories, and filters.',
                'Опишите стиль магазина, цвета, категории и фильтры.',
              )
            }
          >
            <PanelSection>
              <div className="flex flex-col gap-3">
                <div
                  className="flex flex-col gap-3 overflow-y-auto border"
                  style={{
                    minHeight: '340px',
                    maxHeight: '500px',
                    padding: '14px',
                    borderRadius: 'var(--r-card)',
                    borderColor: 'var(--border)',
                    background: 'var(--bg, var(--canvas))',
                  }}
                >
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-4 py-6 text-center">
                      <span
                        className="inline-flex items-center justify-center border"
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 'var(--r-panel)',
                          borderColor: 'var(--border)',
                          background: 'var(--surface)',
                          color: 'var(--accent, var(--blue-600))',
                        }}
                      >
                        <Store size={20} aria-hidden />
                      </span>
                      <div className="max-w-lg flex flex-col gap-1">
                        <p className="text-[14px] font-semibold" style={{ color: 'var(--text)' }}>
                          {tr(
                            locale,
                            'Hazır nümunələrdən başlayın və ya öz mağazanızı təsvir edin',
                            'Start from a prompt template or describe your ideal storefront',
                            'Начните с готового шаблона или опишите свой идеальный магазин',
                          )}
                        </p>
                        <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                          {tr(
                            locale,
                            'Mağazanızı təsvir edin və ya platforma haqqında sual verin — bütün dəyişikliklər tətbiq edilməzdən əvvəl yoxlanılır.',
                            'Describe your store or ask about the platform — every change is verified before applying.',
                            'Опишите магазин или задайте вопрос о платформе — каждое изменение проверяется перед применением.',
                          )}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2 w-full max-w-xl">
                        {starterPrompts.map((chip, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSend(chip)}
                            disabled={sendMessageMutation.isPending}
                            className="text-left text-[12px] leading-relaxed border transition-colors"
                            style={{
                              padding: '10px 12px',
                              borderRadius: 'var(--r-card)',
                              borderColor: 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isUser = isUserMessageRole(msg.role);
                      const isRefused = isRefusedStatus(msg.status);
                      return (
                        <div
                          key={msg.id}
                          className={cn(
                            'flex flex-col gap-1.5',
                            isUser ? 'items-end' : 'items-start',
                          )}
                        >
                          <div
                            className="max-w-[88%] border text-[13px] leading-relaxed whitespace-pre-wrap"
                            style={{
                              padding: '10px 14px',
                              borderRadius: 'var(--r-card)',
                              borderColor: isRefused
                                ? 'var(--amber-line)'
                                : isUser
                                  ? 'var(--blue-200)'
                                  : 'var(--border)',
                              background: isRefused
                                ? 'var(--amber-50)'
                                : isUser
                                  ? 'var(--blue-50)'
                                  : 'var(--surface)',
                              color: isRefused ? 'var(--amber-700)' : 'var(--text)',
                            }}
                          >
                            <div className="flex items-center gap-1.5 mb-1">
                              {isRefused ? (
                                <ShieldAlert size={14} aria-hidden />
                              ) : isUser ? null : (
                                <Sparkles
                                  size={13}
                                  style={{ color: 'var(--accent, var(--blue-600))' }}
                                  aria-hidden
                                />
                              )}
                              <span className="text-[11px] font-semibold uppercase tracking-wide">
                                {isUser
                                  ? tr(locale, 'Siz', 'You', 'Вы')
                                  : isRefused
                                    ? tr(
                                        locale,
                                        'Təhlükəsizlik filtri',
                                        'Scope Guardrail',
                                        'Ограничение области',
                                      )
                                    : tr(locale, 'Memar', 'Memar', 'Мемар')}
                              </span>
                            </div>
                            <p>{msg.content}</p>
                          </div>
                          <span className="text-[10px] font-mono px-1" style={{ color: 'var(--text-2)' }}>
                            {formatDateTime(msg.createdAtUtc)}
                          </span>
                        </div>
                      );
                    })
                  )}

                  {sendMessageMutation.isPending ? (
                    <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-2)' }}>
                      <Loader2 size={14} className="animate-spin" />
                      <span>
                        {tr(
                          locale,
                          'Memar mağaza planını hazırlayır və yoxlayır...',
                          'Memar is generating and verifying your store plan...',
                          'Мемар формирует и проверяет план магазина...',
                        )}
                      </span>
                    </div>
                  ) : null}
                  <div ref={messagesEndRef} />
                </div>

                {messages.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {starterPrompts.map((chip, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPromptInput(chip)}
                        className="text-[11px] border truncate max-w-[260px]"
                        style={{
                          padding: '5px 10px',
                          borderRadius: 'var(--r-small)',
                          borderColor: 'var(--border)',
                          background: 'var(--surface-2)',
                          color: 'var(--text-2)',
                        }}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                ) : null}

                {lastApplied ? (
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border text-[12px]"
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--r-card)',
                      borderColor: 'var(--green-line)',
                      background: 'var(--green-50)',
                      color: 'var(--green-700)',
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <CheckCircle2 size={15} aria-hidden />
                      {tr(
                        locale,
                        `Hazırdır! v${lastApplied.versionNumber} ${lastApplied.published ? 'yayımlandı' : 'qaralama kimi yadda saxlanıldı'}.`,
                        `Done! v${lastApplied.versionNumber} ${lastApplied.published ? 'published' : 'saved as draft'}.`,
                        `Готово! v${lastApplied.versionNumber} ${lastApplied.published ? 'опубликована' : 'сохранена как черновик'}.`,
                      )}
                    </span>
                    {lastApplied.appliedStoreSlug ? (
                      <a
                        href={`/s/${lastApplied.appliedStoreSlug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold underline"
                        style={{ color: 'var(--green-700)' }}
                      >
                        {tr(locale, 'Canlı vitrinə bax →', 'Open live store →', 'Открыть витрину →')}
                      </a>
                    ) : null}
                  </div>
                ) : null}

                {previewData && previewData.validationErrors.length === 0 ? (
                  <div
                    className="flex flex-col gap-2.5 border"
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--r-card)',
                      borderColor: 'var(--blue-200)',
                      background: 'var(--blue-50)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold" style={{ color: 'var(--text)' }}>
                        {tr(
                          locale,
                          'Plan hazırdır — mağazaya tətbiq edin:',
                          'Plan is ready — apply to launch:',
                          'План готов — примените для запуска:',
                        )}
                      </span>
                      <Badge tone="success" icon={<CheckCircle2 size={12} />}>
                        {tr(locale, 'Yoxlamadan keçdi', 'Verified', 'Проверено')}
                      </Badge>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newStoreName}
                        onChange={(e) => setNewStoreName(e.target.value)}
                        placeholder={tr(
                          locale,
                          'Yeni mağaza adı (məs: Baku Estate)',
                          'New store name (e.g. Baku Estate)',
                          'Название нового магазина',
                        )}
                        className="flex-1 min-w-0 border text-[12px] outline-none"
                        style={{
                          padding: '7px 10px',
                          borderRadius: 'var(--r-small)',
                          borderColor: 'var(--border)',
                          background: 'var(--surface)',
                          color: 'var(--text)',
                        }}
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        leadingIcon={
                          applyMutation.isPending ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Rocket size={13} />
                          )
                        }
                        disabled={
                          applyMutation.isPending ||
                          !selectedSessionId ||
                          newStoreName.trim().length < 2
                        }
                        onClick={() =>
                          applyMutation.mutate({ publish: true, asNewStore: true })
                        }
                      >
                        {tr(
                          locale,
                          'Yeni mağaza yarat və Yayımla',
                          'Create Store & Publish',
                          'Создать магазин и опубликовать',
                        )}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={applyMutation.isPending || !selectedSessionId}
                        onClick={() =>
                          applyMutation.mutate({ publish: true, asNewStore: false })
                        }
                      >
                        {tr(
                          locale,
                          'Cari mağazaya tətbiq et',
                          'Apply to current store',
                          'Применить к текущему',
                        )}
                      </Button>
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-col gap-2">
                  <textarea
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    rows={3}
                    placeholder={tr(
                      locale,
                      'Məsələn: "Modern saat mağazası yarat: qara-qızılı tema, brend filtri və 3 çatdırılma zonası"',
                      'e.g. "Create a modern watch store: obsidian & gold theme, brand filter, and 3 shipping zones"',
                      'Напр.: "Создай современный магазин часов: тёмно-золотая тема, фильтр брендов и 3 зоны доставки"',
                    )}
                    className="w-full border text-[13px] resize-none outline-none"
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--r-input, var(--r-control))',
                      borderColor: 'var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                    }}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
                      {tr(
                        locale,
                        'Göndərmək üçün Enter · Yeni sətir üçün Shift+Enter',
                        'Enter to send · Shift+Enter for new line',
                        'Enter — отправить · Shift+Enter — новая строка',
                      )}
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      leadingIcon={
                        sendMessageMutation.isPending ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Send size={14} />
                        )
                      }
                      disabled={!promptInput.trim() || sendMessageMutation.isPending}
                      onClick={() => handleSend()}
                    >
                      {tr(locale, 'Göndər', 'Send', 'Отправить')}
                    </Button>
                  </div>
                </div>
              </div>
            </PanelSection>
          </Panel>
        </div>

        {previewData ? (
          <div className="lg:col-span-4 flex flex-col gap-4">
            <Panel
              title={tr(locale, 'Plan Önizləmə və Dəyişikliklər', 'Plan Preview & Changes', 'Предпросмотр и изменения')}
              actions={
                previewData.validationErrors.length === 0 ? (
                  <Badge tone="success" icon={<CheckCircle2 size={12} />}>
                    {previewData.repairAttempts > 0
                      ? tr(
                          locale,
                          `Yoxlamadan keçdi (${previewData.repairAttempts})`,
                          `Verified (${previewData.repairAttempts})`,
                          `Проверено (${previewData.repairAttempts})`,
                        )
                      : tr(locale, 'Yoxlamadan keçdi', 'Verified', 'Проверено')}
                  </Badge>
                ) : (
                  <Badge tone="danger" icon={<ShieldAlert size={12} />}>
                    {previewData.validationErrors.length}{' '}
                    {tr(locale, 'xəta', 'error(s)', 'ошибок')}
                  </Badge>
                )
              }
            >
              <PanelSection>
                <div className="flex flex-col gap-4">
                  {previewData.diffSummary ? (
                    <p
                      className="text-[12px] leading-relaxed border"
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--r-small)',
                        borderColor: 'var(--border)',
                        background: 'var(--surface-2)',
                        color: 'var(--text)',
                      }}
                    >
                      {previewData.diffSummary}
                    </p>
                  ) : null}

                  {previewData.swatches.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-2)' }}>
                        {tr(locale, 'Tema Rəngləri', 'Theme Colors', 'Цвета темы')}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {previewData.swatches.map((item) => (
                          <div
                            key={item.label}
                            className="flex items-center gap-2 border"
                            style={{
                              padding: '6px 8px',
                              borderRadius: 'var(--r-small)',
                              borderColor: 'var(--border)',
                              background: 'var(--surface-2)',
                            }}
                          >
                            <span
                              className="shrink-0 border"
                              style={{
                                width: 18,
                                height: 18,
                                borderRadius: 'var(--r-small)',
                                borderColor: 'var(--border)',
                                backgroundColor: item.color,
                              }}
                            />
                            <div className="min-w-0 flex flex-col">
                              <span className="text-[11px] font-medium truncate" style={{ color: 'var(--text)' }}>
                                {item.label}
                              </span>
                              <span className="text-[10px] font-mono truncate" style={{ color: 'var(--text-2)' }}>
                                {item.color}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {previewData.headingFont || previewData.bodyFont ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div
                        className="border flex flex-col gap-0.5"
                        style={{
                          padding: '8px 10px',
                          borderRadius: 'var(--r-small)',
                          borderColor: 'var(--border)',
                          background: 'var(--surface-2)',
                        }}
                      >
                        <span className="text-[10px] uppercase" style={{ color: 'var(--text-2)' }}>
                          {tr(locale, 'Başlıq şrifti', 'Heading font', 'Шрифт заголовков')}
                        </span>
                        <span className="text-[12px] font-semibold truncate" style={{ color: 'var(--text)' }}>
                          {previewData.headingFont ?? '—'}
                        </span>
                      </div>
                      <div
                        className="border flex flex-col gap-0.5"
                        style={{
                          padding: '8px 10px',
                          borderRadius: 'var(--r-small)',
                          borderColor: 'var(--border)',
                          background: 'var(--surface-2)',
                        }}
                      >
                        <span className="text-[10px] uppercase" style={{ color: 'var(--text-2)' }}>
                          {tr(locale, 'Mətn şrifti', 'Body font', 'Основной шрифт')}
                        </span>
                        <span className="text-[12px] font-semibold truncate" style={{ color: 'var(--text)' }}>
                          {previewData.bodyFont ?? '—'}
                        </span>
                      </div>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-2">
                    <div
                      className="border flex flex-col gap-0.5"
                      style={{
                        padding: '8px 10px',
                        borderRadius: 'var(--r-small)',
                        borderColor: 'var(--border)',
                        background: 'var(--surface-2)',
                      }}
                    >
                      <span className="text-[10px] uppercase" style={{ color: 'var(--text-2)' }}>
                        {tr(locale, 'Aktiv bölmələr', 'Active sections', 'Активные секции')}
                      </span>
                      <span className="text-[14px] font-semibold tabular" style={{ color: 'var(--text)' }}>
                        {previewData.activeSectionsCount}
                      </span>
                    </div>
                    <div
                      className="border flex flex-col gap-0.5"
                      style={{
                        padding: '8px 10px',
                        borderRadius: 'var(--r-small)',
                        borderColor: 'var(--border)',
                        background: 'var(--surface-2)',
                      }}
                    >
                      <span className="text-[10px] uppercase" style={{ color: 'var(--text-2)' }}>
                        {tr(locale, 'Çatdırılma zonaları', 'Shipping zones', 'Зоны доставки')}
                      </span>
                      <span className="text-[14px] font-semibold tabular" style={{ color: 'var(--text)' }}>
                        {previewData.shippingZonesCount}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div
                      className="border flex flex-col items-center gap-0.5"
                      style={{
                        padding: '8px',
                        borderRadius: 'var(--r-small)',
                        borderColor: 'var(--border)',
                        background: 'var(--surface-2)',
                      }}
                    >
                      <span className="text-[14px] font-semibold tabular" style={{ color: 'var(--text)' }}>
                        {previewData.categoriesCount}
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--text-2)' }}>
                        {tr(locale, 'Kateqoriya', 'Categories', 'Категории')}
                      </span>
                    </div>
                    <div
                      className="border flex flex-col items-center gap-0.5"
                      style={{
                        padding: '8px',
                        borderRadius: 'var(--r-small)',
                        borderColor: 'var(--border)',
                        background: 'var(--surface-2)',
                      }}
                    >
                      <span className="text-[14px] font-semibold tabular" style={{ color: 'var(--text)' }}>
                        {previewData.brandsCount}
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--text-2)' }}>
                        {tr(locale, 'Brend', 'Brands', 'Бренды')}
                      </span>
                    </div>
                    <div
                      className="border flex flex-col items-center gap-0.5"
                      style={{
                        padding: '8px',
                        borderRadius: 'var(--r-small)',
                        borderColor: 'var(--border)',
                        background: 'var(--surface-2)',
                      }}
                    >
                      <span className="text-[14px] font-semibold tabular" style={{ color: 'var(--text)' }}>
                        {previewData.productsCount}
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--text-2)' }}>
                        {tr(locale, 'Məhsul', 'Products', 'Товары')}
                      </span>
                    </div>
                  </div>

                  {previewData.changes.length > 0 ? (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-2)' }}>
                        {tr(locale, 'Dəyişikliklər', 'Changes', 'Изменения')}
                      </span>
                      <ul className="flex flex-col gap-1 text-[12px]" style={{ color: 'var(--text)' }}>
                        {previewData.changes.slice(0, 8).map((change, idx) => (
                          <li key={idx} className="leading-snug">
                            • {change}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {previewData.validationErrors.length > 0 ? (
                    <div
                      className="border flex flex-col gap-1.5"
                      style={{
                        padding: '10px',
                        borderRadius: 'var(--r-small)',
                        borderColor: 'var(--red-line)',
                        background: 'var(--red-50)',
                        color: 'var(--red-700)',
                      }}
                    >
                      <span className="text-[11px] font-semibold uppercase">
                        {tr(locale, 'Yoxlama xətaları', 'Validation Errors', 'Ошибки проверки')}
                      </span>
                      {previewData.validationErrors.map((err, idx) => (
                        <span key={idx} className="text-[12px] font-mono break-words">
                          {err}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div
                    className="pt-3 border-t flex flex-col gap-3"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <Switch
                      checked={seedDemoCatalog}
                      onChange={setSeedDemoCatalog}
                      label={tr(
                        locale,
                        'Kateqoriya, brend və başlanğıc məhsulları da yarat',
                        'Also create categories, brands, and starter products',
                        'Также создать категории, бренды и стартовые товары',
                      )}
                    />
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="secondary"
                        block
                        leadingIcon={<Save size={15} />}
                        disabled={!selectedSessionId || applyMutation.isPending}
                        onClick={() => applyMutation.mutate(false)}
                      >
                        {tr(locale, 'Qaralama kimi tətbiq et', 'Apply as Draft', 'Применить как черновик')}
                      </Button>
                      <Button
                        variant="primary"
                        block
                        leadingIcon={<Rocket size={15} />}
                        disabled={!selectedSessionId || applyMutation.isPending}
                        onClick={() => applyMutation.mutate(true)}
                      >
                        {tr(locale, 'Tətbiq et və Yayımla', 'Apply & Publish', 'Применить и опубликовать')}
                      </Button>
                    </div>
                  </div>
                </div>
              </PanelSection>
            </Panel>
          </div>
        ) : null}
      </div>
    </div>
  );
}
