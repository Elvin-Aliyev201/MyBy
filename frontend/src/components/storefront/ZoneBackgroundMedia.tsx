import { useEffect, useState } from 'react';
import { resolveMediaUrl } from '@/lib/format';
import { sanitizeHref } from '@/lib/safeUrl';

interface ZoneBackgroundMediaProps {
  imageUrl?: string | null;
  videoUrl?: string | null;
  overlayOpacity?: number | null;
}

function normalizeOpacity(raw?: number | null): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0.45;
  const pct = raw > 1 ? raw / 100 : raw;
  return Math.min(0.95, Math.max(0, pct));
}

export function ZoneBackgroundMedia({
  imageUrl,
  videoUrl,
  overlayOpacity,
}: ZoneBackgroundMediaProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const cleanVideo = videoUrl?.trim();
  const safeVideo = cleanVideo ? sanitizeHref(resolveMediaUrl(cleanVideo) ?? cleanVideo) : null;
  const cleanImage = imageUrl?.trim();
  if (!safeVideo && !cleanImage) return null;

  const scrimAlpha = normalizeOpacity(overlayOpacity);

  return (
    <div className="sf-zone-media" aria-hidden="true">
      {safeVideo ? (
        <video
          src={safeVideo}
          autoPlay={!reducedMotion}
          muted
          loop
          playsInline
          className="sf-zone-media__el"
        />
      ) : cleanImage ? (
        <img
          src={resolveMediaUrl(cleanImage)}
          alt=""
          className="sf-zone-media__el"
        />
      ) : null}
      {scrimAlpha > 0 ? (
        <div
          className="sf-zone-media__scrim"
          style={{ backgroundColor: `rgba(8, 10, 14, ${scrimAlpha})` }}
        />
      ) : null}
    </div>
  );
}
