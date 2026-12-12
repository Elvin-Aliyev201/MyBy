import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, HelpCircle, X } from 'lucide-react';
import { useHelpModeStore } from '@/stores/helpModeStore';
import { useTranslation } from '@/i18n/useTranslation';
import type { Dictionary } from '@/i18n/types';

type HelpTipKey = keyof Dictionary['help']['tips'];

interface HelpTargetRect {
  index: number;
  label: string;
  text: string;
  top: number;
  left: number;
  width: number;
  height: number;
}

export function HelpOverlay() {
  const { enabled, toggle, setEnabled } = useHelpModeStore();
  const { t } = useTranslation();
  const location = useLocation();
  const [targets, setTargets] = useState<HelpTargetRect[]>([]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const scanTargets = useCallback(() => {
    if (!enabled) {
      setTargets([]);
      return;
    }

    const elements = Array.from(
      document.querySelectorAll<HTMLElement>('[data-help-key], [data-help-text]'),
    );

    const found: HelpTargetRect[] = [];
    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (
        rect.bottom < 0 ||
        rect.top > window.innerHeight ||
        rect.right < 0 ||
        rect.left > window.innerWidth
      ) {
        continue;
      }

      const key = el.dataset.helpKey as HelpTipKey | undefined;
      const tipText =
        (key && t.help.tips[key]) || el.dataset.helpText || '';
      if (!tipText) continue;

      const rawLabel =
        el.dataset.helpLabel ||
        el.getAttribute('aria-label') ||
        el.textContent?.replace(/\s+/g, ' ').trim() ||
        `${t.help.triggerLabel} ${found.length + 1}`;

      const cleanLabel = rawLabel.replace(/\s*F1\s*$/, '').slice(0, 32);

      found.push({
        index: found.length + 1,
        label: cleanLabel || `#${found.length + 1}`,
        text: tipText,
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    }

    setTargets(found);
  }, [enabled, t]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'F1') {
        e.preventDefault();
        toggle();
      } else if (e.key === 'Escape' && enabled) {
        setEnabled(false);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, toggle, setEnabled]);

  useEffect(() => {
    setHoveredIndex(null);
    scanTargets();
  }, [location.pathname, scanTargets]);

  useEffect(() => {
    if (!enabled) return;

    scanTargets();
    const interval = window.setInterval(scanTargets, 350);

    function onViewportChange() {
      scanTargets();
    }

    function onMouseOver(e: MouseEvent) {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        '[data-help-key], [data-help-text]',
      );
      if (!target) {
        setHoveredIndex(null);
        return;
      }
      const rect = target.getBoundingClientRect();
      setTargets((prev) => {
        const match = prev.find(
          (item) =>
            Math.abs(item.top - rect.top) < 4 &&
            Math.abs(item.left - rect.left) < 4,
        );
        setHoveredIndex(match ? match.index : null);
        return prev;
      });
    }

    window.addEventListener('scroll', onViewportChange, true);
    window.addEventListener('resize', onViewportChange);
    document.addEventListener('mouseover', onMouseOver);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('scroll', onViewportChange, true);
      window.removeEventListener('resize', onViewportChange);
      document.removeEventListener('mouseover', onMouseOver);
    };
  }, [enabled, scanTargets]);

  if (!enabled) return null;

  const hoveredTarget = targets.find((item) => item.index === hoveredIndex) ?? null;

  return (
    <>
      {/* Top Status & Quick Controls Pill (Smoked Obsidian Glass) */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 glass-obsidian rounded-full px-4 py-2 flex flex-wrap items-center gap-3 max-w-[95vw]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-status-active dot-breathe shrink-0" />
          <span className="font-mono text-[11px] font-medium text-white">
            {t.help.bannerActive}
          </span>
        </div>

        <span className="hidden md:inline font-body text-[12px] text-white/70">
          {t.help.bannerHint}
        </span>

        <Link
          to="/about"
          onClick={() => setEnabled(false)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-obsidian-subtle font-label text-[11px] font-medium text-white hover:bg-white/15 transition-colors"
        >
          <BookOpen className="w-3 h-3" />
          <span>{t.help.fullGuideLink}</span>
        </Link>

        <button
          type="button"
          onClick={() => setEnabled(false)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-primary font-mono text-[11px] font-medium hover:bg-white/90 transition-colors"
        >
          <X className="w-3 h-3" />
          <span>{t.help.closeEsc}</span>
        </button>
      </div>

      {/* Numbered Badges & Subtle Rings */}
      {targets.map((item) => {
        const active = hoveredIndex === item.index;
        return (
          <div
            key={`${item.index}-${Math.round(item.left)}-${Math.round(item.top)}`}
            style={{
              top: item.top,
              left: item.left,
              width: item.width,
              height: item.height,
            }}
            className={`fixed z-40 pointer-events-none rounded transition-all ${
              active
                ? 'ring-2 ring-primary bg-primary/[0.04]'
                : 'ring-1 ring-primary/35'
            }`}
          >
            <span
              className={`absolute -top-2 -right-2 w-5 h-5 rounded-full font-mono text-[10px] font-semibold flex items-center justify-center border shadow-xs ${
                active
                  ? 'bg-status-active text-on-primary border-surface scale-110'
                  : 'bg-primary text-on-primary border-surface'
              }`}
            >
              {item.index}
            </span>
          </div>
        );
      })}

      {/* Floating Tooltip for Hovered Control (Smoked Obsidian Glass) */}
      {hoveredTarget ? (
        <div
          style={{
            top: Math.max(
              64,
              hoveredTarget.top > 130
                ? hoveredTarget.top - 12
                : hoveredTarget.top + hoveredTarget.height + 12,
            ),
            left: Math.min(
              Math.max(16, hoveredTarget.left),
              window.innerWidth - 300,
            ),
            transform: hoveredTarget.top > 130 ? 'translateY(-100%)' : 'none',
          }}
          className="fixed z-50 w-72 glass-obsidian rounded-xl p-3.5 pointer-events-none"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-4 h-4 rounded-full bg-white text-primary font-mono text-[10px] font-semibold flex items-center justify-center shrink-0">
              {hoveredTarget.index}
            </span>
            <span className="font-label text-[12px] font-semibold text-white truncate">
              {hoveredTarget.label}
            </span>
          </div>
          <p className="font-body text-[12px] leading-[17px] text-white/75">
            {hoveredTarget.text}
          </p>
        </div>
      ) : null}

      {/* Legend Drawer (Bottom Left Smoked Obsidian Glass) */}
      {targets.length > 0 ? (
        <aside className="fixed bottom-5 left-5 z-40 w-80 max-h-80 overflow-y-auto glass-obsidian rounded-2xl p-4 hidden sm:flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/15">
            <div className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-white" />
              <span className="font-headline text-[13px] font-semibold text-white">
                {t.help.legendTitle}
              </span>
            </div>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-white/15 text-white tabular-nums">
              {targets.length}
            </span>
          </div>

          <p className="font-body text-[11px] text-white/65">
            {t.help.hoverPrompt}
          </p>

          <div className="flex flex-col gap-1.5">
            {targets.map((item) => (
              <div
                key={item.index}
                onMouseEnter={() => setHoveredIndex(item.index)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`p-2 rounded-lg transition-colors cursor-default flex items-start gap-2 ${
                  hoveredIndex === item.index
                    ? 'bg-white text-primary'
                    : 'glass-obsidian-subtle text-white'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full font-mono text-[10px] font-semibold flex items-center justify-center shrink-0 mt-0.5 ${
                    hoveredIndex === item.index
                      ? 'bg-primary text-white'
                      : 'bg-white text-primary'
                  }`}
                >
                  {item.index}
                </span>
                <div className="min-w-0">
                  <p
                    className={`font-label text-[11px] font-semibold truncate ${
                      hoveredIndex === item.index ? 'text-primary' : 'text-white'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p
                    className={`font-body text-[11px] leading-[15px] ${
                      hoveredIndex === item.index ? 'text-on-surface-variant' : 'text-white/70'
                    }`}
                  >
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </aside>
      ) : null}
    </>
  );
}
