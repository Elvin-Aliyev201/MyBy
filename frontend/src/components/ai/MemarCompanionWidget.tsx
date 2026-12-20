import {
  Component,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Maximize2, Minimize2, Sparkles, X } from 'lucide-react';
import { AICompanion, type AICompanionHandle } from '@/components/ai/companion';
import { AiStoreArchitectSection } from '@/components/studio/AiStoreArchitectSection';
import { cn } from '@/lib/cn';
import { tr, useTranslation } from '@/i18n/useTranslation';

interface MemarCompanionWidgetProps {
  tenantId: string;
}

interface BoundaryState {
  hasError: boolean;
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

export default function MemarCompanionWidget({ tenantId }: MemarCompanionWidgetProps) {
  const { locale } = useTranslation();
  const queryClient = useQueryClient();
  const botRef = useRef<AICompanionHandle>(null);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function handleToggle() {
    botRef.current?.wake();
    setOpen((prev) => !prev);
  }

  function handleLauncherKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleToggle();
    }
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
              <AiStoreArchitectSection
                tenantId={tenantId}
                locale={locale}
                compact={!expanded}
                onApplied={() => {
                  botRef.current?.wake();
                  void queryClient.invalidateQueries({ queryKey: ['config', tenantId] });
                }}
              />
            </div>
          </section>
        ) : null}

        <button
          type="button"
          className="memar-launcher"
          aria-expanded={open}
          aria-label={openAria}
          title={label}
          onClick={handleToggle}
          onKeyDown={handleLauncherKeyDown}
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
                style={{ pointerEvents: 'none' }}
              />
            </WebGlErrorBoundary>
          </span>
          {!open ? <span className="memar-launcher__pill">{label}</span> : null}
        </button>
      </div>
    </>
  );
}
