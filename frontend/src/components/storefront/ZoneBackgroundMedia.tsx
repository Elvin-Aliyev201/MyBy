import { resolveMediaUrl } from '@/lib/format';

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
  const cleanVideo = videoUrl?.trim();
  const cleanImage = imageUrl?.trim();
  if (!cleanVideo && !cleanImage) return null;

  const scrimAlpha = normalizeOpacity(overlayOpacity);

  return (
    <div className="sf-zone-media" aria-hidden="true">
      {cleanVideo ? (
        <video
          src={cleanVideo}
          autoPlay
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
