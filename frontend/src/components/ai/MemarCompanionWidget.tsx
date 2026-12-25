import {
  Component,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Maximize2, Minimize2, Send, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { aiApi, askPlatformQuestion } from '@/api/aiApi';
import { tenantsApi } from '@/api/tenantsApi';
import { AICompanion, type AICompanionHandle } from '@/components/ai/companion';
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

function getPlatformStarterChips(locale: Locale): string[] {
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

  const askMutation = useMutation({
    mutationFn: (prompt: string) =>
      askPlatformQuestion(prompt, locale, tenantId),
    onSuccess: (res) => {
      setLastFailedPrompt(null);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.assistantMessage,
        },
      ]);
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
  }, [messages.length, askMutation.isPending]);

  const isHealthy =
    healthQuery.isSuccess &&
    (healthQuery.data.status.toLowerCase() === 'ok' ||
      healthQuery.data.status.toLowerCase() === 'healthy');

  const chips = getPlatformStarterChips(locale);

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
                  <div className="flex items-center gap-1.5 mb-1">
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
                  <p>{msg.content}</p>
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

export default function MemarCompanionWidget({ tenantId }: MemarCompanionWidgetProps) {
  const { locale } = useTranslation();
  const queryClient = useQueryClient();
  const botRef = useRef<AICompanionHandle>(null);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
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
            <div className="memar-drawer__body">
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
