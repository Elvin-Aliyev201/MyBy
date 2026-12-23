import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, HelpCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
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
      <div
        className="glass glass--dark fixed top-3 left-1/2 -translate-x-1/2 z-[9100] px-4 py-2 flex flex-wrap items-center gap-3 max-w-[95vw]"
        data-glass-pointer
        style={{
          background: 'color-mix(in srgb, var(--navy-900) 78%, transparent)',
          color: 'var(--navy-text)',
          borderRadius: 'var(--r-pill)',
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full dot-breathe shrink-0"
            style={{
              background: 'var(--cyan-400)',
              boxShadow: '0 0 0 3px var(--cyan-glow)',
            }}
          />
          <span
            className="font-mono font-semibold"
            style={{ fontSize: 'var(--fs-11)', color: 'var(--surface)' }}
          >
            {t.help.bannerActive}
          </span>
        </div>

        <span
          className="hidden md:inline"
          style={{ fontSize: 'var(--fs-12)', color: 'var(--navy-text)' }}
        >
          {t.help.bannerHint}
        </span>

        <Link
          to="/about"
          onClick={() => setEnabled(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1 font-semibold transition-opacity hover:opacity-90"
          style={{
            borderRadius: 'var(--r-pill)',
            background: 'var(--navy-800)',
            border: '1px solid var(--navy-line)',
            color: 'var(--surface)',
            fontSize: 'var(--fs-12)',
          }}
        >
          <BookOpen size={13} aria-hidden />
          <span>{t.help.fullGuideLink}</span>
        </Link>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setEnabled(false)}
          leadingIcon={<X size={13} />}
          style={{ borderRadius: 'var(--r-pill)' }}
        >
          {t.help.closeEsc}
        </Button>
      </div>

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
              borderRadius: 'var(--r-control)',
              border: active
                ? '2px solid var(--blue-600)'
                : '1px solid color-mix(in srgb, var(--blue-600) 45%, transparent)',
              background: active
                ? 'color-mix(in srgb, var(--blue-600) 8%, transparent)'
                : 'transparent',
              boxShadow: active
                ? '0 0 0 3px color-mix(in srgb, var(--cyan-400) 35%, transparent)'
                : 'none',
            }}
            className="fixed z-[9000] pointer-events-none transition-all"
          >
            <span
              className="absolute -top-2 -right-2 w-5 h-5 rounded-full font-mono text-[10px] font-semibold flex items-center justify-center transition-transform"
              style={{
                background: active ? 'var(--cyan-400)' : 'var(--blue-600)',
                color: active ? 'var(--navy-950)' : 'var(--surface)',
                border: '1.5px solid var(--surface)',
                boxShadow: 'var(--shadow-panel)',
                transform: active ? 'scale(1.1)' : 'scale(1)',
              }}
            >
              {item.index}
            </span>
          </div>
        );
      })}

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
            background: 'var(--navy-900)',
            color: 'var(--surface)',
            border: '1px solid var(--navy-line)',
            borderRadius: 'var(--r-panel)',
            boxShadow: 'var(--shadow-modal)',
          }}
          className="fixed z-[9100] w-72 p-3.5 pointer-events-none"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className="w-4 h-4 rounded-full font-mono text-[10px] font-semibold flex items-center justify-center shrink-0"
              style={{
                background: 'var(--cyan-400)',
                color: 'var(--navy-950)',
              }}
            >
              {hoveredTarget.index}
            </span>
            <span
              className="font-semibold truncate"
              style={{ fontSize: 'var(--fs-12)', color: 'var(--surface)' }}
            >
              {hoveredTarget.label}
            </span>
          </div>
          <p
            style={{
              fontSize: 'var(--fs-12)',
              lineHeight: '17px',
              color: 'var(--navy-text)',
            }}
          >
            {hoveredTarget.text}
          </p>
        </div>
      ) : null}

      {targets.length > 0 ? (
        <aside
          className="fixed bottom-5 left-5 z-[9100] w-80 max-h-80 overflow-y-auto p-4 hidden sm:flex flex-col gap-2.5"
          style={{
            background: 'var(--surface)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-panel)',
            boxShadow: 'var(--shadow-modal)',
          }}
        >
          <div
            className="flex items-center justify-between gap-2 pb-2"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <div className="flex items-center gap-1.5">
              <HelpCircle size={15} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span
                className="font-bold"
                style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}
              >
                {t.help.legendTitle}
              </span>
            </div>
            <span
              className="font-mono font-semibold px-2 py-0.5 tabular-nums"
              style={{
                fontSize: 'var(--fs-11)',
                borderRadius: 'var(--r-pill)',
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                color: 'var(--text-2)',
              }}
            >
              {targets.length}
            </span>
          </div>

          <p style={{ fontSize: 'var(--fs-11)', color: 'var(--text-2)' }}>
            {t.help.hoverPrompt}
          </p>

          <div className="flex flex-col gap-1.5">
            {targets.map((item) => {
              const isHovered = hoveredIndex === item.index;
              return (
                <div
                  key={item.index}
                  onMouseEnter={() => setHoveredIndex(item.index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="p-2 transition-colors cursor-default flex items-start gap-2"
                  style={{
                    borderRadius: 'var(--r-control)',
                    background: isHovered ? 'var(--blue-50)' : 'var(--surface-2)',
                    border: isHovered
                      ? '1px solid var(--blue-600)'
                      : '1px solid var(--border)',
                  }}
                >
                  <span
                    className="w-4 h-4 rounded-full font-mono text-[10px] font-semibold flex items-center justify-center shrink-0 mt-0.5"
                    style={{
                      background: isHovered ? 'var(--blue-600)' : 'var(--navy-900)',
                      color: 'var(--surface)',
                    }}
                  >
                    {item.index}
                  </span>
                  <div className="min-w-0">
                    <p
                      className="font-semibold truncate"
                      style={{ fontSize: 'var(--fs-12)', color: 'var(--text)' }}
                    >
                      {item.label}
                    </p>
                    <p
                      style={{
                        fontSize: 'var(--fs-11)',
                        lineHeight: '15px',
                        color: 'var(--text-2)',
                      }}
                    >
                      {item.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      ) : null}
    </>
  );
}
