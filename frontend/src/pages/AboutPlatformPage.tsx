import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Keyboard, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useHelpModeStore } from '@/stores/helpModeStore';
import { useTranslation } from '@/i18n/useTranslation';
import { SlotPlacementPreview } from '@/components/studio/SlotPlacementPreview';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { StatusPill } from '@/components/ui/Primitives';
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
  const { t } = useTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const setHelpEnabled = useHelpModeStore((s) => s.setEnabled);
  const [selectedSlot, setSelectedSlot] = useState<ConfigPlacementSlot>('left_sidebar');

  const backHref = accessToken ? '/admin/stores' : '/login';
  const backLabel = accessToken ? t.about.backToStudio : t.about.backToLogin;

  return (
    <div className="min-h-screen flex flex-col bg-surface-container-low text-on-surface subtle-grid-bg">
      <header className="sticky top-0 z-30 glass-bar border-b border-outline px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to={backHref} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center font-mono text-[11px] font-medium">
              {t.common.brandShort}
            </div>
            <span className="font-headline text-[15px] font-semibold text-on-surface tracking-tight hidden sm:inline">
              {t.common.brandFull}
            </span>
          </Link>
          <StatusPill tone="active" label={t.about.pageTitle} breathe mono />
        </div>

        <div className="flex items-center gap-2.5">
          <HelpTriggerButton />
          <LanguageSwitcher />
          <Link
            to={backHref}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-on-primary rounded font-label text-[12px] font-medium hover:opacity-90"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 flex flex-col gap-12">
        {/* Hero */}
        <section className="glass-card border border-outline rounded-xl p-8 flex flex-col gap-5">
          <span className="font-mono text-[11px] font-medium text-on-surface-variant uppercase tracking-wider">
            {t.about.heroTag}
          </span>
          <h1 className="font-headline text-[36px] font-bold leading-[42px] tracking-[-0.025em] text-on-surface max-w-3xl">
            {t.about.heroTitle}
          </h1>
          <p className="font-body text-[15px] leading-[24px] text-on-surface-variant max-w-3xl">
            {t.about.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setHelpEnabled(true)}
              data-help-key="f1Toggle"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90"
            >
              <Sparkles className="w-4 h-4" />
              <span>{t.about.tryF1Btn}</span>
            </button>
            <Link
              to={backHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface border border-outline rounded font-label text-[13px] font-medium text-on-surface hover:bg-surface-container"
            >
              <BookOpen className="w-4 h-4" />
              <span>{t.about.openStudioBtn}</span>
            </Link>
          </div>
        </section>

        {/* 5-Step Flow */}
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-[22px] font-semibold tracking-[-0.02em] text-on-surface">
              {t.about.workflowTitle}
            </h2>
            <p className="font-body text-[14px] text-on-surface-variant">
              {t.about.workflowSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
            {t.about.steps.map((step) => (
              <article
                key={step.num}
                className="bg-surface border border-outline rounded-xl p-5 flex flex-col gap-2.5 hover:border-outline-strong transition-colors"
              >
                <span className="font-mono text-[12px] font-semibold text-on-surface-variant">
                  STEP {step.num}
                </span>
                <h3 className="font-headline text-[15px] font-semibold text-on-surface leading-[21px]">
                  {step.title}
                </h3>
                <p className="font-body text-[13px] leading-[19px] text-on-surface-variant">
                  {step.desc}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Interactive 6-Slot Explorer */}
        <section className="bg-surface border border-outline rounded-xl p-6 flex flex-col gap-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-on-surface" />
                <h2 className="font-headline text-[20px] font-semibold tracking-[-0.02em] text-on-surface">
                  {t.about.slotExplorerTitle}
                </h2>
              </div>
              <p className="font-body text-[13px] text-on-surface-variant">
                {t.about.slotExplorerSubtitle}
              </p>
            </div>
          </div>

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
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors flex flex-col gap-1 ${
                      active
                        ? 'border-primary bg-surface-container-low'
                        : 'border-outline bg-surface hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-[13px] font-semibold text-on-surface">
                        {info.title}
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface border border-outline text-on-surface-variant">
                        {slotKey}
                      </span>
                    </div>
                    <span className="font-body text-[12px] text-on-surface-variant">
                      {info.caption}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 bg-surface-container-low border border-outline rounded-xl p-5">
              <SlotPlacementPreview slotKey={selectedSlot} />
            </div>
          </div>
        </section>

        {/* Engineering Pillars */}
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-on-surface" />
              <h2 className="font-headline text-[22px] font-semibold tracking-[-0.02em] text-on-surface">
                {t.about.pillarsTitle}
              </h2>
            </div>
            <p className="font-body text-[14px] text-on-surface-variant">
              {t.about.pillarsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {t.about.pillars.map((pillar) => (
              <div
                key={pillar.code}
                className="bg-surface border border-outline rounded-xl p-5 flex flex-col gap-2"
              >
                <span className="font-mono text-[11px] font-medium px-2 py-0.5 rounded bg-surface-container border border-outline self-start text-on-surface">
                  {pillar.code}
                </span>
                <h3 className="font-headline text-[16px] font-semibold text-on-surface">
                  {pillar.title}
                </h3>
                <p className="font-body text-[13px] leading-[20px] text-on-surface-variant">
                  {pillar.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Keyboard Shortcuts */}
        <section className="bg-surface border border-outline rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-on-surface" />
            <h2 className="font-headline text-[18px] font-semibold text-on-surface">
              {t.about.shortcutsTitle}
            </h2>
          </div>
          <p className="font-body text-[13px] text-on-surface-variant">
            {t.about.shortcutsSubtitle}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-surface-container-low border border-outline rounded-lg flex items-start gap-3">
              <kbd className="px-2.5 py-1 bg-primary text-on-primary rounded font-mono text-[12px] font-semibold shrink-0">
                F1
              </kbd>
              <p className="font-body text-[13px] text-on-surface">{t.about.f1Desc}</p>
            </div>
            <div className="p-4 bg-surface-container-low border border-outline rounded-lg flex items-start gap-3">
              <kbd className="px-2.5 py-1 bg-surface border border-outline-strong text-on-surface rounded font-mono text-[12px] font-semibold shrink-0">
                ESC
              </kbd>
              <p className="font-body text-[13px] text-on-surface">{t.about.escDesc}</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
