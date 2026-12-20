import { useEffect, useRef, useState, type CSSProperties, type JSX } from 'react';

export interface LottiePlayerProps {
  src: string | null | undefined;
  height?: number;
  loop?: boolean;
  autoplay?: boolean;
  className?: string;
  style?: CSSProperties;
}

function isSafeLottieUrl(raw: string | null | undefined): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.startsWith('/\\');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function LottiePlayer({
  src,
  height = 160,
  loop = true,
  autoplay = true,
  className,
  style,
}: LottiePlayerProps): JSX.Element | null {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);

  const safeSrc = isSafeLottieUrl(src) ? src.trim() : null;

  useEffect(() => {
    setHasError(false);
    const container = containerRef.current;
    if (!safeSrc || !container) return;

    let cancelled = false;
    let animation: { destroy: () => void } | null = null;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const effectiveAutoplay = prefersReducedMotion ? false : autoplay;

    (async () => {
      try {
        const lottie = (await import('lottie-web')).default;
        if (cancelled || !containerRef.current) return;

        const instance = lottie.loadAnimation({
          container: containerRef.current,
          renderer: 'svg',
          loop,
          autoplay: effectiveAutoplay,
          path: safeSrc,
        });
        animation = instance;

        instance.addEventListener?.('data_failed', () => {
          if (!cancelled) {
            setHasError(true);
          }
        });
      } catch {
        if (!cancelled) {
          setHasError(true);
        }
      }
    })();

    return () => {
      cancelled = true;
      try {
        animation?.destroy();
      } catch {
        // silent cleanup
      }
    };
  }, [safeSrc, loop, autoplay]);

  if (!safeSrc || hasError) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={className}
      aria-hidden="true"
      style={{
        width: '100%',
        height,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        ...style,
      }}
    />
  );
}
