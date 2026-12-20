import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/cn';

type Rect = readonly [x: number, y: number, w: number, h: number, rx: number];
type Vec = readonly [x: number, y: number];

const CORNERS: Rect[] = [
  [4, 4, 32, 32, 9],
  [64, 4, 32, 32, 9],
  [64, 64, 32, 32, 9],
  [4, 64, 32, 32, 9],
];
const CORNER_DIR: Vec[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

const NECKS: Vec[] = [[21.6, 21.6], [78.4, 21.6], [78.4, 78.4], [21.6, 78.4]];

const MODULES: Rect[] = [
  [41, 6, 18, 18, 5],
  [76, 41, 18, 18, 5],
  [41, 76, 18, 18, 5],
  [6, 41, 18, 18, 5],
];
const MODULE_DIR: Vec[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const TABS: Rect[] = [
  [52, 21, 7, 15, 3.5],
  [64, 52, 15, 7, 3.5],
  [41, 64, 7, 15, 3.5],
  [21, 41, 15, 7, 3.5],
];

const CENTER: Rect = [33, 33, 34, 34, 8];

export type LogoTone = 'color' | 'white' | 'black';

interface HpsMarkProps {
  size?: number;
  tone?: LogoTone;
  className?: string;
  playing?: boolean;
  loading?: boolean;
  intro?: boolean;
  onPlayEnd?: () => void;
  title?: string;
}

function pieceStyle(dx: number, dy: number, rot: number, delay: number): CSSProperties {
  return { '--dx': `${dx}px`, '--dy': `${dy}px`, '--rot': `${rot}deg`, '--delay': `${delay}ms` } as CSSProperties;
}

function RectShape({ r }: { r: Rect }) {
  return <rect x={r[0]} y={r[1]} width={r[2]} height={r[3]} rx={r[4]} />;
}

export function HpsMark({ size = 32, tone = 'color', className, playing, loading, intro, onPlayEnd, title }: HpsMarkProps) {
  const uid = useId().replace(/:/g, '');
  const gradientId = `hps-g-${uid}`;
  const sheenId = `hps-s-${uid}`;
  const maskId = `hps-m-${uid}`;
  const fill = tone === 'color' ? `url(#${gradientId})` : tone === 'white' ? '#FFFFFF' : '#0B1220';

  const shapes = (
    <>
      {CORNERS.map((r, i) => <RectShape key={`c${i}`} r={r} />)}
      {NECKS.map(([x, y], i) => <line key={`n${i}`} x1={x} y1={y} x2={50} y2={50} strokeWidth={19} />)}
      {TABS.map((r, i) => <RectShape key={`t${i}`} r={r} />)}
      {MODULES.map((r, i) => <RectShape key={`m${i}`} r={r} />)}
      <RectShape r={CENTER} />
    </>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={cn('hps-mark', playing && 'is-playing', loading && 'is-loading', intro && 'is-intro', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      overflow="visible"
    >
      <defs>
        <linearGradient id={gradientId} x1="8" y1="8" x2="92" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2157FF" />
          <stop offset="0.5" stopColor="#1693F6" />
          <stop offset="1" stopColor="#14D3F2" />
        </linearGradient>
        <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <g fill="#fff" stroke="#fff">{shapes}</g>
        </mask>
      </defs>

      <g fill={fill} stroke={fill}>
        {CORNERS.map((r, i) => (
          <g key={`c${i}`} className="hps-piece hps-piece--corner" style={pieceStyle(CORNER_DIR[i]![0] * 9, CORNER_DIR[i]![1] * 9, i % 2 ? 7 : -7, i * 25)}>
            <RectShape r={r} />
          </g>
        ))}
        {NECKS.map(([x, y], i) => (
          <line key={`n${i}`} className="hps-link" x1={x} y1={y} x2={50} y2={50} strokeWidth={19} style={{ '--delay': `${i * 20}ms` } as CSSProperties} />
        ))}
        {TABS.map((r, i) => (
          <g key={`t${i}`} className="hps-link" style={{ '--delay': `${60 + i * 20}ms` } as CSSProperties}>
            <RectShape r={r} />
          </g>
        ))}
        {MODULES.map((r, i) => (
          <g key={`m${i}`} className="hps-piece hps-piece--module" style={pieceStyle(MODULE_DIR[i]![0] * 14, MODULE_DIR[i]![1] * 14, i % 2 ? -18 : 18, 40 + i * 30)}>
            <RectShape r={r} />
          </g>
        ))}
        <g className="hps-piece hps-piece--core" style={pieceStyle(0, 0, 0, 0)}>
          <RectShape r={CENTER} />
        </g>
      </g>

      {tone === 'color' && (
        <g mask={`url(#${maskId})`} className="hps-sheen-wrap">
          <rect className="hps-sheen" x="-60" y="-20" width="60" height="140" fill={`url(#${sheenId})`} onAnimationEnd={onPlayEnd} />
        </g>
      )}
    </svg>
  );
}

interface HpsLogoProps {
  variant?: 'full' | 'mark';
  size?: number;
  tone?: LogoTone;
  tagline?: boolean;
  interactive?: boolean;
  intro?: boolean;
  className?: string;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function HpsLogo({ variant = 'full', size = 32, tone = 'color', tagline, interactive = true, intro, className }: HpsLogoProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);
  const busy = useRef(false);

  const play = useCallback(() => {
    if (busy.current || prefersReducedMotion()) return;
    busy.current = true;
    setPlaying(true);
  }, []);

  const end = useCallback(() => {
    setPlaying(false);
    window.setTimeout(() => {
      busy.current = false;
    }, 120);
  }, []);

  useEffect(() => {
    if (!interactive) return;
    const root = rootRef.current;
    if (!root) return;
    const host = (root.closest('a, button') as HTMLElement | null) ?? root;
    host.addEventListener('pointerenter', play);
    host.addEventListener('focus', play);
    host.addEventListener('click', play);
    return () => {
      host.removeEventListener('pointerenter', play);
      host.removeEventListener('focus', play);
      host.removeEventListener('click', play);
    };
  }, [interactive, play]);

  useEffect(() => {
    if (!playing) return;
    const fallback = window.setTimeout(end, 1600);
    return () => window.clearTimeout(fallback);
  }, [playing, end]);

  const wordColor = tone === 'black' ? '#0B1220' : tone === 'white' ? '#FFFFFF' : undefined;

  return (
    <span
      ref={rootRef}
      className={cn('hps-logo', `hps-logo--${tone}`, variant === 'mark' && 'hps-logo--mark-only', className)}
      style={{ '--logo-size': `${size}px` } as CSSProperties}
    >
      <HpsMark size={size} tone={tone} playing={playing} intro={intro} onPlayEnd={end} />
      {variant === 'full' && (
        <span className="hps-logo__type">
          <span className="hps-logo__word" lang="en" style={wordColor ? { color: wordColor } : undefined}>HPS</span>
          {tagline && <span className="hps-logo__tagline" lang="en">Configurable Commerce Platform</span>}
        </span>
      )}
      {variant === 'mark' && <span className="sr-only">HPS</span>}
    </span>
  );
}

interface HpsBrandLoaderProps {
  size?: number;
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

export function HpsBrandLoader({ size = 56, label, fullScreen = false, className }: HpsBrandLoaderProps) {
  return (
    <div
      className={cn('hps-loader', fullScreen && 'hps-loader--fullscreen', className)}
      role="status"
      aria-live="polite"
    >
      <div className="hps-loader__mark-wrap">
        <HpsMark size={size} loading title={label ?? 'HPS'} />
      </div>
      {label ? <span className="hps-loader__label">{label}</span> : null}
    </div>
  );
}
