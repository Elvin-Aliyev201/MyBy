import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Keyboard, Layers, PlayCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useHelpModeStore } from '@/stores/helpModeStore';
import { useLiveTourStore } from '@/stores/liveTourStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { PlatformWalkthroughPlayer } from '@/components/guide/PlatformWalkthroughPlayer';
import { SlotPlacementPreview } from '@/components/studio/SlotPlacementPreview';
import { Logo } from '@/components/shell/Logo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Panel, PanelSection } from '@/components/ui/Panel';
import type { ConfigPlacementSlot } from '@/types/api';

const SLOT_KEYS: ConfigPlacementSlot[] = [
  'header',
  'top_bar',
  'left_sidebar',
  'right_sidebar',
  'category_header',
  'above_product_grid',
];

export function AboutPlatformPage() {
  const { t, locale } = useTranslation();
  const navigate = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const setHelpEnabled = useHelpModeStore((s) => s.setEnabled);
  const startTour = useLiveTourStore((s) => s.startTour);
  const [selectedSlot, setSelectedSlot] = useState<ConfigPlacementSlot>('left_sidebar');

  const backHref = accessToken ? '/admin/stores' : '/login';
  const backLabel = accessToken ? t.about.backToStudio : t.about.backToLogin;

  function handleStartLiveTour() {
    if (!accessToken) {
      navigate('/login');
      return;
    }
    if (!activeTenantId) {
      navigate('/admin/stores');
      return;
    }
    startTour(activeTenantId);
    navigate(`/admin/stores/${activeTenantId}/studio?section=builder`);
  }

  return (
    <div className="shell">
      <header className="topbar glass glass--bar">
        <div className="w-full max-w-6xl mx-auto px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={backHref} className="topbar__home">
              <Logo tone="light" />
            </Link>
            <Badge tone="success" dot className="hidden sm:inline-flex">
              {t.about.pageTitle}
            </Badge>
          </div>

          <div className="topbar__tools">
            <HelpTriggerButton />
            <LanguageSwitcher />
            <Link to={backHref} className="btn btn--primary btn--sm">
              <span className="btn__icon" aria-hidden>
                <ArrowLeft size={16} />
              </span>
              <span className="btn__label">{backLabel}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="page max-w-6xl w-full mx-auto">
        <Panel>
          <PanelSection>
            <div className="page-head">
              <div className="flex flex-col gap-3">
                <Badge tone="info" className="self-start">
                  {t.about.heroTag}
                </Badge>
                <h1 className="page-head__title">{t.about.heroTitle}</h1>
                <p className="page-head__desc">{t.about.heroSubtitle}</p>
              </div>

              <div className="page-head__actions">
                <Button
                  variant="primary"
                  leadingIcon={<PlayCircle size={16} />}
                  onClick={handleStartLiveTour}
                >
                  {tr(
                    locale,
                    'Canlı Sayt Üzərində Tur',
                    'Start Live On-Site Tour',
                    'Живой тур по сайту',
                  )}
                </Button>
                <Button
                  variant="secondary"
                  leadingIcon={<Sparkles size={16} />}
                  onClick={() => setHelpEnabled(true)}
                  data-help-key="f1Toggle"
                >
                  {t.about.tryF1Btn}
                </Button>
                <a href="#walkthrough-guide" className="btn btn--soft">
                  <span className="btn__icon" aria-hidden>
                    <PlayCircle size={16} />
                  </span>
                  <span className="btn__label">
                    {tr(locale, 'Animasiyalı Video Bələdçi', 'Animated Walkthrough', 'Анимационный гид')}
                  </span>
                </a>
                <Link to={backHref} className="btn btn--secondary">
                  <span className="btn__icon" aria-hidden>
                    <BookOpen size={16} />
                  </span>
                  <span className="btn__label">{t.about.openStudioBtn}</span>
                </Link>
              </div>
            </div>
          </PanelSection>
        </Panel>

        <section
          id="walkthrough-guide"
          aria-label={tr(
            locale,
            'Animasiyalı Sistem Bələdçisi',
            'Animated System Walkthrough',
            'Анимационный гид по системе',
          )}
        >
          <PlatformWalkthroughPlayer />
        </section>

        <Panel
          title={t.about.workflowTitle}
          description={t.about.workflowSubtitle}
          flush
        >
          <PanelSection>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {t.about.steps.map((step) => (
                <article
                  key={step.num}
                  className="flex flex-col gap-2.5 p-4"
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                    background: 'var(--surface-2)',
                  }}
                >
                  <Badge tone="neutral" className="self-start tabular">
                    STEP {step.num}
                  </Badge>
                  <h3
                    style={{
                      fontSize: 'var(--fs-15)',
                      fontWeight: 700,
                      color: 'var(--text)',
                    }}
                  >
                    {step.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 'var(--fs-13)',
                      color: 'var(--text-2)',
                    }}
                  >
                    {step.desc}
                  </p>
                </article>
              ))}
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Layers size={18} aria-hidden />
              <span>{t.about.slotExplorerTitle}</span>
            </span>
          }
          description={t.about.slotExplorerSubtitle}
          flush
        >
          <PanelSection>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 flex flex-col gap-2">
                {SLOT_KEYS.map((slotKey) => {
                  const active = selectedSlot === slotKey;
                  const info = t.slots[slotKey];
                  return (
                    <button
                      key={slotKey}
                      type="button"
                      onClick={() => setSelectedSlot(slotKey)}
                      className="w-full text-left p-3.5 transition-colors flex flex-col gap-1"
                      style={{
                        borderRadius: 'var(--r-control)',
                        border: active
                          ? '1.5px solid var(--blue-500)'
                          : '1px solid var(--border)',
                        background: active ? 'var(--blue-50)' : 'var(--surface)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          style={{
                            fontSize: 'var(--fs-14)',
                            fontWeight: 650,
                            color: 'var(--text)',
                          }}
                        >
                          {info.title}
                        </span>
                        <Badge tone={active ? 'info' : 'neutral'}>{slotKey}</Badge>
                      </div>
                      <span
                        style={{
                          fontSize: 'var(--fs-12)',
                          color: 'var(--text-2)',
                        }}
                      >
                        {info.caption}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                className="lg:col-span-7 p-5"
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-card)',
                }}
              >
                <SlotPlacementPreview slotKey={selectedSlot} />
              </div>
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <ShieldCheck size={18} aria-hidden />
              <span>{t.about.pillarsTitle}</span>
            </span>
          }
          description={t.about.pillarsSubtitle}
          flush
        >
          <PanelSection>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {t.about.pillars.map((pillar) => (
                <div
                  key={pillar.code}
                  className="p-5 flex flex-col gap-2"
                  style={{
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <Badge tone="info" className="self-start">
                    {pillar.code}
                  </Badge>
                  <h3
                    style={{
                      fontSize: 'var(--fs-17)',
                      fontWeight: 700,
                      color: 'var(--text)',
                    }}
                  >
                    {pillar.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 'var(--fs-13)',
                      color: 'var(--text-2)',
                    }}
                  >
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Keyboard size={18} aria-hidden />
              <span>{t.about.shortcutsTitle}</span>
            </span>
          }
          description={t.about.shortcutsSubtitle}
          flush
        >
          <PanelSection>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className="p-4 flex items-start gap-3"
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-control)',
                }}
              >
                <kbd
                  className="px-2.5 py-1 shrink-0"
                  style={{
                    background: 'var(--blue-600)',
                    color: 'var(--surface)',
                    borderRadius: 'var(--r-small)',
                    fontSize: 'var(--fs-12)',
                    fontWeight: 600,
                  }}
                >
                  F1
                </kbd>
                <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
                  {t.about.f1Desc}
                </p>
              </div>
              <div
                className="p-4 flex items-start gap-3"
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-control)',
                }}
              >
                <kbd
                  className="px-2.5 py-1 shrink-0"
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text)',
                    borderRadius: 'var(--r-small)',
                    fontSize: 'var(--fs-12)',
                    fontWeight: 600,
                  }}
                >
                  ESC
                </kbd>
                <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
                  {t.about.escDesc}
                </p>
              </div>
            </div>
          </PanelSection>
        </Panel>
      </main>
    </div>
  );
}
