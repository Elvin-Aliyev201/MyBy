import {
  Component,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Maximize2,
  Minimize2,
  Send,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  aiApi,
  askPlatformQuestion,
  askPlatformStream,
  type CopilotActionProposal,
  type StoreAuditFinding,
  type StoreAuditResponse,
  type StoreInsightsResponse,
} from '@/api/aiApi';
import { tenantsApi } from '@/api/tenantsApi';
import { AICompanion, type AICompanionHandle } from '@/components/ai/companion';
import { MemarCopyButton, MemarMessageText } from '@/components/ai/MemarMessageText';
import { AiStoreArchitectSection } from '@/components/studio/AiStoreArchitectSection';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { extractProblemMessage } from '@/lib/format';
import { tr, useTranslation } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';

interface MemarCompanionWidgetProps {
  tenantId?: string;
}

interface BoundaryState {
  hasError: boolean;
}

interface PlatformMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

class WebGlErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  BoundaryState
> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function getPlatformStarterChips(locale: Locale, hasTenant = false): string[] {
  if (hasTenant) {
    return [
      tr(
        locale,
        'Son 30 gün gəlir və xərcim nə qədərdir?',
        'What are my revenue and expenses in the last 30 days?',
        'Каковы мои доходы и расходы за последние 30 дней?',
      ),
      tr(
        locale,
        'Hansı məhsullarım bitmək üzrədir?',
        'Which of my products are low on stock?',
        'Какие товары заканчиваются на складе?',
      ),
      tr(
        locale,
        'Satışları artırmaq üçün nə edim?',
        'What should I do next to increase sales?',
        'Что сделать, чтобы увеличить продажи?',
      ),
    ];
  }
  return [
    tr(
      locale,
      'Bu platforma nədir?',
      'What is this platform?',
      'Что это за платформа?',
    ),
    tr(
      locale,
      'İlk mağazamı necə qurum?',
      'How do I build my first store?',
      'Как создать первый магазин?',
    ),
    tr(
      locale,
      'Atributlar nə üçündür?',
      'What are attributes used for?',
      'Для чего нужны атрибуты?',
    ),
  ];
}

function PlatformGuidePanel({
  locale,
  tenantId,
}: {
  locale: Locale;
  tenantId?: string | null;
}) {
  const [messages, setMessages] = useState<PlatformMessage[]>([]);
  const [promptInput, setPromptInput] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const messagesRef = useRef<HTMLDivElement | null>(null);

  const healthQuery = useQuery({
    queryKey: ['ai', 'platform-health'],
    queryFn: () => aiApi.getPlatformHealth(),
    refetchInterval: 30_000,
    retry: 1,
  });

  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const askMutation = useMutation({
    mutationFn: async (prompt: string) => {
      const assistantId = `assistant-${Date.now()}`;
      setIsStreaming(true);
      setMessages((prev) => [...prev, { id: assistantId, role: 'assistant', content: '' }]);
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        let received = false;
        await askPlatformStream(
          { prompt, preferredLocale: locale, tenantId },
          (delta) => {
            received = true;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: `${m.content}${delta}` } : m,
              ),
            );
          },
          controller.signal,
        );
        if (!received) {
          const fallback = await askPlatformQuestion(prompt, locale, tenantId);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: fallback.assistantMessage } : m,
            ),
          );
        }
        setLastFailedPrompt(null);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return;
        }
        setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content.trim().length > 0));
        throw err;
      } finally {
        abortRef.current = null;
        setIsStreaming(false);
      }
    },
    onError: (err, failedPrompt) => {
      setLastFailedPrompt(failedPrompt);
      toast.error(extractProblemMessage(err));
    },
  });

  useEffect(() => {
    const el = messagesRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isStreaming]);

  const isHealthy =
    healthQuery.isSuccess &&
    (healthQuery.data.status.toLowerCase() === 'ok' ||
      healthQuery.data.status.toLowerCase() === 'healthy');

  const chips = getPlatformStarterChips(locale, Boolean(tenantId));

  function handleSend(rawPrompt?: string) {
    const trimmed = (rawPrompt ?? promptInput).trim();
    if (!trimmed || askMutation.isPending) return;
    setLastFailedPrompt(null);
    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, role: 'user', content: trimmed },
    ]);
    setPromptInput('');
    askMutation.mutate(trimmed);
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-2.5">
      <div
        className="flex items-center justify-between gap-2 shrink-0"
        style={{ paddingBottom: 8, borderBottom: '1px solid var(--border)' }}
      >
        <Badge tone={healthQuery.isLoading ? 'neutral' : isHealthy ? 'success' : 'danger'} dot>
          {healthQuery.isLoading
            ? tr(locale, 'Yoxlanılır...', 'Checking...', 'Проверка...')
            : isHealthy
              ? tr(locale, 'Platforma Bələdçisi', 'Platform Guide', 'Гид по платформе')
              : tr(locale, 'Əlçatan deyil', 'Unavailable', 'Недоступен')}
        </Badge>
        {messages.length > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setMessages([]);
              setLastFailedPrompt(null);
            }}
          >
            {tr(locale, 'Təmizlə', 'Clear', 'Очистить')}
          </Button>
        ) : null}
      </div>

      <div
        ref={messagesRef}
        role="log"
        aria-live="polite"
        className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto border"
        style={{
          padding: '12px',
          borderRadius: 'var(--r-card)',
          borderColor: 'var(--border)',
          background: 'var(--bg, var(--canvas))',
        }}
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">
            <span
              className="inline-flex items-center justify-center border"
              style={{
                width: 40,
                height: 40,
                borderRadius: 'var(--r-panel)',
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--accent, var(--blue-600))',
              }}
            >
              <Sparkles size={18} aria-hidden />
            </span>
            <div className="max-w-sm flex flex-col gap-1">
              <p className="text-[13px] font-semibold" style={{ color: 'var(--text)' }}>
                {tr(
                  locale,
                  'Memar Platforma Bələdçisi',
                  'Memar Platform Guide',
                  'Гид по платформе Memar',
                )}
              </p>
              <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                {tr(
                  locale,
                  'Hələ mağazanız yoxdur. Platforma, mağaza qurulması və atributlar barədə istənilən sualı verin.',
                  'No stores yet. Ask anything about the platform, building your first store, or dynamic attributes.',
                  'Магазинов пока нет. Задайте любой вопрос о платформе, создании магазина и атрибутах.',
                )}
              </p>
            </div>
            <div className="flex flex-col gap-2 w-full">
              {chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleSend(chip)}
                  disabled={askMutation.isPending}
                  className="text-left text-[12px] border transition-colors"
                  style={{
                    padding: '9px 12px',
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
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={cn(
                  'flex flex-col gap-1',
                  isUser ? 'items-end' : 'items-start',
                )}
              >
                <div
                  className="max-w-[90%] border text-[13px] leading-relaxed whitespace-pre-wrap"
                  style={{
                    padding: '9px 12px',
                    borderRadius: 'var(--r-card)',
                    borderColor: isUser ? 'var(--blue-200)' : 'var(--border)',
                    background: isUser ? 'var(--blue-50)' : 'var(--surface)',
                    color: 'var(--text)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5">
                      {isUser ? null : (
                        <Sparkles
                          size={12}
                          style={{ color: 'var(--accent, var(--blue-600))' }}
                          aria-hidden
                        />
                      )}
                      <span className="text-[10px] font-semibold uppercase tracking-wide">
                        {isUser
                          ? tr(locale, 'Siz', 'You', 'Вы')
                          : tr(locale, 'Memar', 'Memar', 'Мемар')}
                      </span>
                    </div>
                    {!isUser && msg.content ? (
                      <MemarCopyButton
                        text={msg.content}
                        label={tr(locale, 'Kopyala', 'Copy', 'Копировать')}
                      />
                    ) : null}
                  </div>
                  {isUser ? (
                    <p className="m-0">{msg.content}</p>
                  ) : (
                    <MemarMessageText text={msg.content} />
                  )}
                </div>
              </div>
            );
          })
        )}

        {askMutation.isPending ? (
          <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-2)' }}>
            <Loader2 size={14} className="animate-spin" />
            <span>
              {tr(locale, 'Memar cavab hazırlayır...', 'Memar is thinking...', 'Мемар готовит ответ...')}
            </span>
          </div>
        ) : null}
        {lastFailedPrompt ? (
          <div
            className="flex items-center justify-between gap-2 border text-[12px]"
            style={{
              padding: '8px 10px',
              borderRadius: 'var(--r-small)',
              borderColor: 'var(--red-line)',
              background: 'var(--red-50)',
              color: 'var(--red-700)',
            }}
          >
            <span className="truncate">
              {tr(locale, 'Mesaj göndərilmədi.', 'Message failed to send.', 'Не удалось отправить сообщение.')}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={askMutation.isPending}
              onClick={() => {
                setLastFailedPrompt(null);
                askMutation.mutate(lastFailedPrompt);
              }}
            >
              {tr(locale, 'Yenidən cəhd et', 'Retry', 'Повторить')}
            </Button>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 shrink-0">
        <textarea
          id="memar-platform-prompt"
          name="memarPlatformPrompt"
          aria-label={tr(
            locale,
            'Platforma haqqında sualınızı yazın',
            'Ask a question about the platform',
            'Задайте вопрос о платформе',
          )}
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              handleSend();
            }
          }}
          rows={2}
          placeholder={tr(
            locale,
            'Platforma haqqında sualınızı yazın...',
            'Ask a question about the platform...',
            'Задайте вопрос о платформе...',
          )}
          className="w-full border text-[13px] resize-none outline-none"
          style={{
            padding: '9px 12px',
            borderRadius: 'var(--r-input, var(--r-control))',
            borderColor: 'var(--border)',
            background: 'var(--surface)',
            color: 'var(--text)',
          }}
        />
        <div className="flex items-center justify-end">
          <Button
            variant="primary"
            size="sm"
            leadingIcon={
              askMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Send size={14} />
              )
            }
            disabled={!promptInput.trim() || askMutation.isPending}
            onClick={() => handleSend()}
          >
            {tr(locale, 'Göndər', 'Send', 'Отправить')}
          </Button>
        </div>
      </div>
    </div>
  );
}

type MemarDrawerTab = 'builder' | 'copilot' | 'audit';

function CopilotActionCard({
  action,
  locale,
  status,
  statusMessage,
  onConfirm,
  onDismiss,
}: {
  action: CopilotActionProposal;
  locale: Locale;
  status: 'pending' | 'executing' | 'done' | 'dismissed' | 'error';
  statusMessage?: string;
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  const payloadEntries = Object.entries(action.payload ?? {}).slice(0, 5);
  return (
    <div
      className="flex flex-col gap-2 border"
      style={{
        padding: '10px 12px',
        borderRadius: 'var(--r-card)',
        borderColor: status === 'done' ? 'var(--green-500, #22c55e)' : 'var(--border)',
        background: 'var(--surface)',
        opacity: status === 'dismissed' ? 0.55 : 1,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <Badge tone={status === 'done' ? 'success' : action.riskLevel === 'medium' ? 'warning' : 'info'}>
          {action.actionType}
        </Badge>
        {status === 'done' ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-600">
            <CheckCircle2 size={13} aria-hidden />
            {tr(locale, 'İcra edildi', 'Executed', 'Выполнено')}
          </span>
        ) : null}
      </div>
      <div className="text-[12.5px] font-semibold" style={{ color: 'var(--text)' }}>
        {action.title}
      </div>
      {action.summary ? (
        <p className="text-[11.5px] m-0" style={{ color: 'var(--text-2)' }}>
          {action.summary}
        </p>
      ) : null}
      {payloadEntries.length > 0 ? (
        <div
          className="flex flex-col gap-1 border text-[11px]"
          style={{
            padding: '6px 8px',
            borderRadius: 'var(--r-small)',
            borderColor: 'var(--border)',
            background: 'var(--bg, var(--canvas))',
          }}
        >
          {payloadEntries.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-2">
              <span style={{ color: 'var(--text-2)' }}>{k}</span>
              <span className="font-mono truncate" style={{ color: 'var(--text)' }}>
                {String(v ?? '')}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {statusMessage ? (
        <p
          className="text-[11px] m-0"
          style={{ color: status === 'error' ? 'var(--danger, #dc2626)' : 'var(--green-600, #16a34a)' }}
        >
          {statusMessage}
        </p>
      ) : null}
      {status === 'pending' || status === 'error' ? (
        <div className="flex items-center gap-2 pt-1">
          <Button variant="primary" size="sm" onClick={onConfirm}>
            {tr(locale, 'Təsdiqlə və İcra Et', 'Confirm & Execute', 'Подтвердить и выполнить')}
          </Button>
          <Button variant="ghost" size="sm" onClick={onDismiss}>
            {tr(locale, 'Ləğv et', 'Dismiss', 'Отмена')}
          </Button>
        </div>
      ) : status === 'executing' ? (
        <div className="inline-flex items-center gap-1.5 text-[11.5px]" style={{ color: 'var(--text-2)' }}>
          <Loader2 size={13} className="animate-spin" aria-hidden />
          {tr(locale, 'İcra edilir...', 'Executing...', 'Выполняется...')}
        </div>
      ) : null}
    </div>
  );
}

function StoreCopilotPanel({
  tenantId,
  locale,
}: {
  tenantId: string;
  locale: Locale;
}) {
  const queryClient = useQueryClient();
  const [promptInput, setPromptInput] = useState('');
  const [reply, setReply] = useState<string | null>(null);
  const [actions, setActions] = useState<CopilotActionProposal[]>([]);
  const [insights, setInsights] = useState<StoreInsightsResponse | null>(null);
  const [actionStates, setActionStates] = useState<
    Record<string, { status: 'pending' | 'executing' | 'done' | 'dismissed' | 'error'; message?: string }>
  >({});

  const starterChips = [
    tr(locale, '15% endirim kuponu yarat (SALE15)', 'Create a 15% discount coupon (SALE15)', 'Создай купон на 15% (SALE15)'),
    tr(locale, '7 günlük Flash Sale kampaniyası hazırla', 'Create a 7-day Flash Sale campaign', 'Создай 7-дневную Flash Sale кампанию'),
    tr(locale, 'Bütün qaralama məhsulları yayımla', 'Publish all draft products', 'Опубликуй все черновые товары'),
    tr(locale, 'Yeni "Aksesuarlar" kateqoriyası əlavə et', 'Add a new "Accessories" category', 'Добавь категорию «Аксессуары»'),
  ];

  const insightsMutation = useMutation({
    mutationFn: () => aiApi.getStoreInsights(tenantId, locale),
    onSuccess: (res) => {
      setInsights(res);
    },
    onError: (err) => {
      toast.error(extractProblemMessage(err));
    },
  });

  const proposeMutation = useMutation({
    mutationFn: (prompt: string) =>
      aiApi.proposeCopilotActions(tenantId, { prompt, preferredLocale: locale }),
    onSuccess: (res) => {
      setReply(res.assistantReply);
      setActions(res.actions);
      const nextStates: Record<string, { status: 'pending' }> = {};
      for (const a of res.actions) {
        nextStates[a.id] = { status: 'pending' };
      }
      setActionStates(nextStates);
    },
    onError: (err) => {
      toast.error(extractProblemMessage(err));
    },
  });

  async function handleExecute(action: CopilotActionProposal) {
    setActionStates((prev) => ({ ...prev, [action.id]: { status: 'executing' } }));
    try {
      const res = await aiApi.executeCopilotAction(tenantId, {
        actionType: action.actionType,
        payload: action.payload,
      });
      setActionStates((prev) => ({
        ...prev,
        [action.id]: { status: 'done', message: res.message },
      }));
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      void queryClient.invalidateQueries({ queryKey: ['brands'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['coupons'] });
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    } catch (err) {
      const msg = extractProblemMessage(err);
      setActionStates((prev) => ({
        ...prev,
        [action.id]: { status: 'error', message: msg },
      }));
      toast.error(msg);
    }
  }

  function handleSend(raw?: string) {
    const trimmed = (raw ?? promptInput).trim();
    if (!trimmed || proposeMutation.isPending) return;
    setPromptInput('');
    proposeMutation.mutate(trimmed);
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-2.5">
      <div
        className="flex items-center justify-between gap-2 border shrink-0"
        style={{
          padding: '8px 10px',
          borderRadius: 'var(--r-card)',
          borderColor: 'var(--border)',
          background: 'var(--surface)',
        }}
      >
        <div className="flex flex-col min-w-0">
          <span className="text-[12px] font-semibold truncate" style={{ color: 'var(--text)' }}>
            {tr(locale, 'AI Biznes Məsləhətçisi', 'AI Business Advisor', 'AI Бизнес-советник')}
          </span>
          <span className="text-[10.5px] truncate" style={{ color: 'var(--text-2)' }}>
            {insights
              ? `${tr(locale, 'Sağlamlıq skoru', 'Health score', 'Индекс')}: ${insights.healthScore}/100`
              : tr(locale, 'Canlı gəlir və stok analizi', 'Live revenue & stock analysis', 'Анализ выручки и остатков')}
          </span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={insightsMutation.isPending}
          onClick={() => insightsMutation.mutate()}
        >
          {insightsMutation.isPending ? (
            <Loader2 size={13} className="animate-spin" aria-hidden />
          ) : (
            tr(locale, 'Analiz Et', 'Analyze', 'Анализ')
          )}
        </Button>
      </div>

      <div
        className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-y-auto border"
        style={{
          padding: '12px',
          borderRadius: 'var(--r-card)',
          borderColor: 'var(--border)',
          background: 'var(--bg, var(--canvas))',
        }}
      >
        {insights ? (
          <div className="flex flex-col gap-2">
            <div
              className="flex items-start justify-between gap-2 border text-[12px]"
              style={{
                padding: '8px 10px',
                borderRadius: 'var(--r-card)',
                borderColor: 'var(--border)',
                background: 'var(--surface)',
              }}
            >
              <span style={{ color: 'var(--text)' }}>{insights.headline}</span>
              <Badge tone={insights.healthScore >= 75 ? 'success' : insights.healthScore >= 50 ? 'warning' : 'danger'}>
                {insights.healthScore}/100
              </Badge>
            </div>
            {insights.insights.map((ins) => (
              <div
                key={ins.id}
                className="flex flex-col gap-1.5 border"
                style={{
                  padding: '8px 10px',
                  borderRadius: 'var(--r-card)',
                  borderColor: 'var(--border)',
                  background: 'var(--surface)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold" style={{ color: 'var(--text)' }}>
                    {ins.title}
                  </span>
                  <Badge tone={ins.severity === 'high' ? 'danger' : ins.severity === 'low' ? 'neutral' : 'warning'}>
                    {ins.category}
                  </Badge>
                </div>
                <p className="text-[11px] m-0" style={{ color: 'var(--text-2)' }}>
                  {ins.detail}
                </p>
                {ins.suggestedCopilotPrompt ? (
                  <div className="pt-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={proposeMutation.isPending}
                      onClick={() => handleSend(ins.suggestedCopilotPrompt)}
                    >
                      {tr(locale, 'Co-Pilot ilə Həll Et', 'Fix with Co-Pilot', 'Решить через Co-Pilot')}
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
        {!reply && actions.length === 0 && !proposeMutation.isPending ? (
          <div className="flex flex-col gap-2">
            <p className="text-[12px] m-0" style={{ color: 'var(--text-2)' }}>
              {tr(
                locale,
                'Əmrinizi yazın — Memar əməliyyatı təklif edəcək və yalnız siz təsdiqlədikdən sonra icra edəcək.',
                'Describe an action — Memar proposes it and executes only after you confirm.',
                'Опишите действие — Memar предложит его и выполнит только после вашего подтверждения.',
              )}
            </p>
            {starterChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleSend(chip)}
                className="text-left text-[12px] border transition-colors"
                style={{
                  padding: '8px 10px',
                  borderRadius: 'var(--r-card)',
                  borderColor: 'var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                }}
              >
                {chip}
              </button>
            ))}
          </div>
        ) : null}

        {proposeMutation.isPending ? (
          <div className="inline-flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-2)' }}>
            <Loader2 size={14} className="animate-spin" aria-hidden />
            {tr(locale, 'Memar təklif hazırlayır...', 'Memar is preparing a proposal...', 'Memar готовит предложение...')}
          </div>
        ) : null}

        {reply ? (
          <div
            className="text-[12.5px] border"
            style={{
              padding: '9px 11px',
              borderRadius: 'var(--r-card)',
              borderColor: 'var(--border)',
              background: 'var(--surface)',
              color: 'var(--text)',
            }}
          >
            {reply}
          </div>
        ) : null}

        {actions.map((action) => {
          const st = actionStates[action.id] ?? { status: 'pending' as const };
          return (
            <CopilotActionCard
              key={action.id}
              action={action}
              locale={locale}
              status={st.status}
              statusMessage={st.message}
              onConfirm={() => void handleExecute(action)}
              onDismiss={() =>
                setActionStates((prev) => ({
                  ...prev,
                  [action.id]: { status: 'dismissed' },
                }))
              }
            />
          );
        })}
      </div>

      <form
        className="flex items-center gap-2 shrink-0"
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
      >
        <input
          type="text"
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          placeholder={tr(locale, 'Kupon, kampaniya, kateqoriya...', 'Coupon, campaign, category...', 'Купон, кампания, категория...')}
          className="flex-1 min-w-0 h-9 px-3 text-[12.5px] border"
          style={{
            borderRadius: 'var(--r-control)',
            borderColor: 'var(--border)',
            background: 'var(--surface)',
            color: 'var(--text)',
          }}
        />
        <Button type="submit" variant="primary" size="sm" disabled={proposeMutation.isPending || !promptInput.trim()}>
          <Send size={13} aria-hidden />
        </Button>
      </form>
    </div>
  );
}

function getAuditScoreMeta(score: number): {
  tone: 'success' | 'warning' | 'danger';
  barColor: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
} {
  if (score >= 80) {
    return {
      tone: 'success',
      barColor: '#10b981',
      textColor: '#047857',
      bgColor: '#ecfdf5',
      borderColor: '#a7f3d0',
    };
  }
  if (score >= 55) {
    return {
      tone: 'warning',
      barColor: '#f59e0b',
      textColor: '#b45309',
      bgColor: '#fffbeb',
      borderColor: '#fde68a',
    };
  }
  return {
    tone: 'danger',
    barColor: '#ef4444',
    textColor: '#b91c1c',
    bgColor: '#fef2f2',
    borderColor: '#fecaca',
  };
}

function getSeverityBadgeMeta(
  severity: StoreAuditFinding['severity'],
  locale: Locale,
): { tone: 'danger' | 'warning' | 'neutral'; label: string } {
  if (severity === 'high') {
    return {
      tone: 'danger',
      label: tr(locale, 'Yüksək', 'High', 'Высокий'),
    };
  }
  if (severity === 'medium') {
    return {
      tone: 'warning',
      label: tr(locale, 'Orta', 'Medium', 'Средний'),
    };
  }
  return {
    tone: 'neutral',
    label: tr(locale, 'Aşağı', 'Low', 'Низкий'),
  };
}

function StoreAuditPanel({
  tenantId,
  locale,
  onFixFinding,
}: {
  tenantId: string;
  locale: Locale;
  onFixFinding: (fixPrompt: string) => void;
}) {
  const [auditResult, setAuditResult] = useState<StoreAuditResponse | null>(null);

  useEffect(() => {
    setAuditResult(null);
  }, [tenantId]);

  const auditMutation = useMutation({
    mutationFn: () => aiApi.auditStore(tenantId, locale),
    onSuccess: (data) => {
      setAuditResult(data);
    },
    onError: (err) => {
      toast.error(extractProblemMessage(err));
    },
  });

  const clampedScore = auditResult
    ? Math.max(0, Math.min(100, Math.round(auditResult.score)))
    : 0;
  const scoreMeta = getAuditScoreMeta(clampedScore);

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-3">
      <div
        className="flex items-center justify-between gap-2 shrink-0"
        style={{ paddingBottom: 8, borderBottom: '1px solid var(--border)' }}
      >
        <div className="flex flex-col min-w-0">
          <span className="text-[12px] font-semibold" style={{ color: 'var(--text)' }}>
            {tr(locale, 'Mağaza CRO Auditi', 'Store CRO Audit', 'CRO-аудит магазина')}
          </span>
          <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
            {tr(
              locale,
              'Konversiya, struktur və kataloq keyfiyyətini yoxlayın.',
              'Analyze conversion, layout, and catalog readiness.',
              'Проверьте конверсию, структуру и готовность каталога.',
            )}
          </span>
        </div>
        <Button
          variant="primary"
          size="sm"
          disabled={auditMutation.isPending}
          leadingIcon={
            auditMutation.isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <ClipboardCheck size={14} />
            )
          }
          onClick={() => auditMutation.mutate()}
        >
          {auditMutation.isPending
            ? tr(locale, 'Yoxlanılır...', 'Auditing...', 'Аудит...')
            : tr(locale, 'Mağazanı Audit Et', 'Audit Store', 'Провести аудит')}
        </Button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3 pr-0.5">
        {auditMutation.isPending ? (
          <div
            className="flex flex-col items-center justify-center gap-2.5 py-10 text-center border"
            style={{
              borderRadius: 'var(--r-card)',
              borderColor: 'var(--border)',
              background: 'var(--surface)',
              padding: '28px 16px',
            }}
          >
            <Loader2
              size={22}
              className="animate-spin"
              style={{ color: 'var(--accent, var(--blue-600))' }}
            />
            <p className="text-[13px] font-medium" style={{ color: 'var(--text)' }}>
              {tr(
                locale,
                'Memar mağazanızı təhlil edir...',
                'Memar is analyzing your store...',
                'Мемар анализирует ваш магазин...',
              )}
            </p>
            <p className="text-[11px]" style={{ color: 'var(--text-2)' }}>
              {tr(
                locale,
                'Vitrin, kataloq və satış axını yoxlanılır.',
                'Reviewing storefront, catalog, and conversion flow.',
                'Проверяются витрина, каталог и воронка продаж.',
              )}
            </p>
          </div>
        ) : !auditResult ? (
          <div
            className="flex flex-col items-center justify-center gap-3 py-8 text-center border"
            style={{
              borderRadius: 'var(--r-card)',
              borderColor: 'var(--border)',
              background: 'var(--bg, var(--canvas))',
              padding: '24px 16px',
            }}
          >
            <span
              className="inline-flex items-center justify-center border"
              style={{
                width: 42,
                height: 42,
                borderRadius: 'var(--r-panel)',
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--accent, var(--blue-600))',
              }}
            >
              <ClipboardCheck size={19} aria-hidden />
            </span>
            <div className="max-w-xs flex flex-col gap-1">
              <p className="text-[13px] font-semibold" style={{ color: 'var(--text)' }}>
                {tr(
                  locale,
                  'Mağazanızın satış gücünü ölçün',
                  'Measure your store conversion health',
                  'Оцените готовность магазина к продажам',
                )}
              </p>
              <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                {tr(
                  locale,
                  'Bir kliklə 0–100 xallı audit və düzəltmə təklifləri əldə edin.',
                  'Get a 0–100 score and one-click fix suggestions.',
                  'Получите оценку 0–100 и готовые улучшения в один клик.',
                )}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Sparkles size={14} />}
              onClick={() => auditMutation.mutate()}
            >
              {tr(locale, 'Mağazanı Audit Et', 'Audit Store', 'Провести аудит')}
            </Button>
          </div>
        ) : (
          <>
            <div
              className="border flex flex-col gap-2.5"
              style={{
                padding: '12px',
                borderRadius: 'var(--r-card)',
                borderColor: scoreMeta.borderColor,
                background: scoreMeta.bgColor,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[12px] font-semibold uppercase tracking-wide"
                  style={{ color: scoreMeta.textColor }}
                >
                  {tr(locale, 'CRO Xalı', 'CRO Score', 'CRO-оценка')}
                </span>
                <Badge tone={scoreMeta.tone}>
                  <span className="tabular font-bold">{clampedScore} / 100</span>
                </Badge>
              </div>
              <div
                style={{
                  width: '100%',
                  height: 8,
                  borderRadius: 999,
                  background: 'rgba(15, 23, 42, 0.08)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${clampedScore}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: scoreMeta.barColor,
                    transition: 'width 0.35s ease',
                  }}
                />
              </div>
              <p className="text-[12px] leading-relaxed" style={{ color: 'var(--text)' }}>
                {auditResult.summary}
              </p>
            </div>

            {auditResult.findings.length === 0 ? (
              <div
                className="border flex items-center gap-2.5 text-[12px]"
                style={{
                  padding: '12px',
                  borderRadius: 'var(--r-card)',
                  borderColor: '#a7f3d0',
                  background: '#ecfdf5',
                  color: '#047857',
                }}
              >
                <CheckCircle2 size={16} />
                <span>
                  {tr(
                    locale,
                    'Ciddi problem aşkarlanmadı. Mağazanız yaxşı vəziyyətdədir!',
                    'No critical issues found. Your store looks great!',
                    'Критических проблем не найдено. Ваш магазин в отличной форме!',
                  )}
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {auditResult.findings.map((finding) => {
                  const sevMeta = getSeverityBadgeMeta(finding.severity, locale);
                  return (
                    <article
                      key={finding.id}
                      className="border flex flex-col gap-2"
                      style={{
                        padding: '12px',
                        borderRadius: 'var(--r-card)',
                        borderColor: 'var(--border)',
                        background: 'var(--surface)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <Badge tone={sevMeta.tone}>{sevMeta.label}</Badge>
                          <Badge tone="neutral">{finding.category}</Badge>
                        </div>
                        {finding.severity === 'high' ? (
                          <ShieldAlert
                            size={14}
                            style={{ color: '#dc2626' }}
                            aria-hidden
                          />
                        ) : null}
                      </div>
                      <div className="flex flex-col gap-1">
                        <h4
                          className="text-[13px] font-semibold leading-snug"
                          style={{ color: 'var(--text)', margin: 0 }}
                        >
                          {finding.title}
                        </h4>
                        <p
                          className="text-[12px] leading-relaxed"
                          style={{ color: 'var(--text-2)', margin: 0 }}
                        >
                          {finding.whyItMatters}
                        </p>
                      </div>
                      <div className="flex items-center justify-end pt-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          leadingIcon={<Wrench size={13} />}
                          onClick={() => onFixFinding(finding.fixPrompt)}
                        >
                          {tr(
                            locale,
                            'Memar ilə Düzəlt',
                            'Fix with Memar',
                            'Исправить с Мемар',
                          )}
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function MemarCompanionWidget({ tenantId }: MemarCompanionWidgetProps) {
  const { locale } = useTranslation();
  const queryClient = useQueryClient();
  const botRef = useRef<AICompanionHandle>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<MemarDrawerTab>('builder');
  const [pendingFixPrompt, setPendingFixPrompt] = useState<string | null>(null);
  const [selectedTenantId, setSelectedTenantId] = useState<string | undefined>(tenantId);

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: () => tenantsApi.getMyTenants(),
    enabled: !tenantId,
  });

  const stores = tenantsQuery.data ?? [];

  useEffect(() => {
    if (tenantId) {
      setSelectedTenantId(tenantId);
      return;
    }
    if (!selectedTenantId && stores.length > 0) {
      setSelectedTenantId(stores[0]!.id);
    } else if (
      selectedTenantId &&
      stores.length > 0 &&
      !stores.some((s) => s.id === selectedTenantId)
    ) {
      setSelectedTenantId(stores[0]!.id);
    }
  }, [tenantId, stores, selectedTenantId]);

  const activeTenantId = tenantId ?? selectedTenantId;

  useEffect(() => {
    setPendingFixPrompt(null);
  }, [activeTenantId]);

  function applyPromptToBuilderTextarea(prompt: string): boolean {
    const root = bodyRef.current;
    if (!root) return false;
    const textarea = root.querySelector('textarea');
    if (!textarea) return false;
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      'value',
    )?.set;
    if (setter) {
      setter.call(textarea, prompt);
    } else {
      textarea.value = prompt;
    }
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.focus();
    return true;
  }

  useEffect(() => {
    if (activeTab !== 'builder' || !pendingFixPrompt) return;
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (applyPromptToBuilderTextarea(pendingFixPrompt)) {
        toast.success(
          tr(
            locale,
            'Düzəltmə təklifi Memar sahəsinə əlavə edildi',
            'Fix prompt loaded into Memar',
            'Запрос на исправление загружен в Мемар',
          ),
        );
        setPendingFixPrompt(null);
        window.clearInterval(timer);
      } else if (attempts >= 15) {
        window.clearInterval(timer);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [activeTab, pendingFixPrompt, locale]);

  function handleFixFinding(fixPrompt: string) {
    botRef.current?.wake();
    setPendingFixPrompt(fixPrompt);
    setActiveTab('builder');
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function handleToggle() {
    botRef.current?.wake();
    setOpen((prev) => {
      if (prev) setExpanded(false);
      return !prev;
    });
  }

  const label = tr(locale, 'Memar', 'Memar', 'Мемар');
  const openAria = open
    ? tr(locale, 'Memar söhbətini bağla', 'Close Memar chat', 'Закрыть чат Мемар')
    : tr(locale, 'Memar AI köməkçisini aç', 'Open Memar AI assistant', 'Открыть AI-ассистент Мемар');

  const fallbackPet = (
    <span className="memar-launcher__fallback" aria-hidden="true">
      <Sparkles size={26} />
    </span>
  );

  const expandLabel = expanded
    ? tr(locale, 'Kiçilt', 'Restore', 'Свернуть')
    : tr(locale, 'Böyüt', 'Expand', 'Развернуть');

  return (
    <>
      {open && expanded ? (
        <div
          className="memar-scrim"
          aria-hidden="true"
          onClick={() => setExpanded(false)}
        />
      ) : null}

      <div className="memar-widget">
        {open ? (
          <section
            className={cn('memar-drawer', expanded && 'memar-drawer--expanded')}
            role="dialog"
            aria-modal={expanded}
            aria-label={label}
          >
            <header className="memar-drawer__head">
              <div className="memar-drawer__title">
                <span className="memar-drawer__dot" aria-hidden="true" />
                <span>{label}</span>
                <span className="memar-drawer__badge">AI</span>
                {!tenantId && stores.length >= 1 ? (
                  <select
                    id="memar-store-select"
                    name="memarStoreSelect"
                    aria-label={tr(locale, 'Mağaza seç', 'Select store', 'Выберите магазин')}
                    value={activeTenantId ?? ''}
                    onChange={(e) => setSelectedTenantId(e.target.value || undefined)}
                    className="border text-[11px] font-medium outline-none ml-1 max-w-[200px] min-w-0 truncate"
                    style={{
                      padding: '3px 8px',
                      borderRadius: 'var(--r-small)',
                      borderColor: 'rgba(255,255,255,0.22)',
                      background: 'rgba(255,255,255,0.12)',
                      color: '#ffffff',
                    }}
                  >
                    {stores.map((store) => (
                      <option
                        key={store.id}
                        value={store.id}
                        style={{ color: '#0f172a', background: '#ffffff' }}
                      >
                        {store.name}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
              <div className="memar-drawer__actions">
                <button
                  type="button"
                  className="memar-drawer__close"
                  onClick={() => setExpanded((prev) => !prev)}
                  aria-label={expandLabel}
                  title={expandLabel}
                >
                  {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
                <button
                  type="button"
                  className="memar-drawer__close"
                  onClick={() => {
                    setOpen(false);
                    setExpanded(false);
                  }}
                  aria-label={tr(locale, 'Bağla', 'Close', 'Закрыть')}
                  title={tr(locale, 'Bağla', 'Close', 'Закрыть')}
                >
                  <X size={18} />
                </button>
              </div>
            </header>
            <div className="memar-drawer__body" ref={bodyRef}>
              <WebGlErrorBoundary
                fallback={
                  <div className="p-4 text-[13px]" style={{ color: 'var(--text-2)' }}>
                    {tr(
                      locale,
                      'Söhbət pəncərəsini yükləmək mümkün olmadı. Səhifəni yeniləyib yenidən cəhd edin.',
                      'Could not load the chat panel. Refresh and try again.',
                      'Не удалось загрузить окно чата. Обновите страницу и повторите попытку.',
                    )}
                  </div>
                }
              >
                {activeTenantId ? (
                  <div className="flex flex-col flex-1 min-h-0 gap-2.5">
                    <div
                      className="flex items-center gap-1 p-1 border shrink-0"
                      role="tablist"
                      aria-label={tr(locale, 'Memar bölmələri', 'Memar modes', 'Режимы Мемар')}
                      style={{
                        borderRadius: 'var(--r-control)',
                        borderColor: 'var(--border)',
                        background: 'var(--surface-2)',
                      }}
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'builder'}
                        onClick={() => setActiveTab('builder')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-colors"
                        style={{
                          padding: '6px 10px',
                          borderRadius: 'var(--r-small)',
                          border: 0,
                          cursor: 'pointer',
                          background: activeTab === 'builder' ? 'var(--surface)' : 'transparent',
                          color: activeTab === 'builder' ? 'var(--text)' : 'var(--text-2)',
                          boxShadow:
                            activeTab === 'builder' ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
                        }}
                      >
                        <Sparkles size={13} aria-hidden />
                        <span>{tr(locale, 'Memar', 'Builder', 'Конструктор')}</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'copilot'}
                        onClick={() => setActiveTab('copilot')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-colors"
                        style={{
                          padding: '6px 10px',
                          borderRadius: 'var(--r-small)',
                          border: 0,
                          cursor: 'pointer',
                          background: activeTab === 'copilot' ? 'var(--surface)' : 'transparent',
                          color: activeTab === 'copilot' ? 'var(--text)' : 'var(--text-2)',
                          boxShadow:
                            activeTab === 'copilot' ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
                        }}
                      >
                        <Wrench size={13} aria-hidden />
                        <span>{tr(locale, 'Co-Pilot', 'Co-Pilot', 'Co-Pilot')}</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'audit'}
                        onClick={() => setActiveTab('audit')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-colors"
                        style={{
                          padding: '6px 10px',
                          borderRadius: 'var(--r-small)',
                          border: 0,
                          cursor: 'pointer',
                          background: activeTab === 'audit' ? 'var(--surface)' : 'transparent',
                          color: activeTab === 'audit' ? 'var(--text)' : 'var(--text-2)',
                          boxShadow:
                            activeTab === 'audit' ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
                        }}
                      >
                        <ClipboardCheck size={13} aria-hidden />
                        <span>{tr(locale, 'Audit', 'Audit', 'Аудит')}</span>
                      </button>
                    </div>

                    {activeTab === 'audit' ? (
                      <StoreAuditPanel
                        tenantId={activeTenantId}
                        locale={locale}
                        onFixFinding={handleFixFinding}
                      />
                    ) : activeTab === 'copilot' ? (
                      <StoreCopilotPanel
                        tenantId={activeTenantId}
                        locale={locale}
                      />
                    ) : (
                      <AiStoreArchitectSection
                        key={activeTenantId}
                        tenantId={activeTenantId}
                        locale={locale}
                        compact={!expanded}
                        onApplied={(result) => {
                          botRef.current?.wake();
                          const appliedId = result?.appliedTenantId ?? activeTenantId;
                          void queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
                          void queryClient.invalidateQueries({ queryKey: ['tenants'] });
                          void queryClient.invalidateQueries({ queryKey: ['config', appliedId] });
                          void queryClient.invalidateQueries({ queryKey: ['configs', appliedId] });
                          if (appliedId !== activeTenantId) {
                            void queryClient.invalidateQueries({ queryKey: ['config', activeTenantId] });
                            void queryClient.invalidateQueries({ queryKey: ['configs', activeTenantId] });
                            if (!tenantId) {
                              setSelectedTenantId(appliedId);
                            }
                          }
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <PlatformGuidePanel locale={locale} tenantId={activeTenantId} />
                )}
              </WebGlErrorBoundary>
            </div>
          </section>
        ) : null}

        {!(open && expanded) ? (
        <button
          type="button"
          className="memar-launcher"
          aria-expanded={open}
          aria-label={openAria}
          title={label}
          onClick={handleToggle}
          onMouseEnter={() => botRef.current?.wake()}
        >
          <span className="memar-launcher__orb">
            <WebGlErrorBoundary fallback={fallbackPet}>
              <AICompanion
                ref={botRef}
                size={74}
                background="transparent"
                mode="interactive"
                shadow={false}
                label={label}
                decorative
                style={{ pointerEvents: 'none' }}
              />
            </WebGlErrorBoundary>
          </span>
          {!open ? <span className="memar-launcher__pill">{label}</span> : null}
        </button>
        ) : null}
      </div>
    </>
  );
}
