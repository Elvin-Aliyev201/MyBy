import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/format';
import { sanitizeHref } from '@/lib/safeUrl';
import type { BannerWidgetConfig, ConfigPlacementSlot } from '@/types/api';

interface StorefrontBannerSlotProps {
  banners: BannerWidgetConfig[];
  slotKey: ConfigPlacementSlot;
}

function BannerCtaLink({
  ctaLabel,
  ctaUrl,
  compact = false,
}: {
  ctaLabel: string;
  ctaUrl: string;
  compact?: boolean;
}) {
  const safeHref = sanitizeHref(ctaUrl);
  if (!safeHref) return null;

  const isInternal = safeHref.startsWith('/');
  const className = compact
    ? 'inline-flex items-center gap-1 text-[12px] font-semibold underline underline-offset-4 hover:opacity-75 transition-opacity shrink-0'
    : 'sf-btn sf-btn--primary w-fit';
  const style = compact ? { color: 'var(--sf-primary, var(--blue-600))' } : undefined;

  if (isInternal) {
    return (
      <Link to={safeHref} className={className} style={style}>
        <span>{ctaLabel}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    );
  }

  return (
    <a href={safeHref} target="_blank" rel="noopener noreferrer" className={className} style={style}>
      <span>{ctaLabel}</span>
      <ArrowRight className="w-3.5 h-3.5" />
    </a>
  );
}

export function StorefrontBannerSlot({ banners, slotKey }: StorefrontBannerSlotProps) {
  const visible = banners
    .filter((b) => b.enabled && b.placementSlot === slotKey)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (visible.length === 0) return null;

  if (slotKey === 'top_bar') {
    return (
      <div className="flex flex-col gap-2">
        {visible.map((banner) => (
          <div
            key={banner.id}
            className="sf-card border px-4 py-2 flex flex-wrap items-center justify-center gap-2.5 text-center"
            style={{
              borderRadius: '999px',
              borderColor: 'var(--sf-border, var(--border))',
            }}
          >
            {banner.badgeText ? (
              <span
                className="sf-chip inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider"
                style={{
                  background: 'var(--sf-primary-soft, var(--blue-50))',
                  color: 'var(--sf-primary, var(--blue-600))',
                  borderColor: 'transparent',
                }}
              >
                <Sparkles className="w-2.5 h-2.5" />
                {banner.badgeText}
              </span>
            ) : null}
            <span
              className="text-[12px] font-semibold"
              style={{ color: 'var(--sf-text, var(--text))' }}
            >
              {banner.title}
            </span>
            {banner.subtitle ? (
              <span
                className="text-[12px] hidden sm:inline"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              >
                {banner.subtitle}
              </span>
            ) : null}
            {banner.ctaLabel && banner.ctaUrl ? (
              <BannerCtaLink
                ctaLabel={banner.ctaLabel}
                ctaUrl={banner.ctaUrl}
                compact
              />
            ) : null}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {visible.map((banner) => {
        const imageSrc = resolveMediaUrl(banner.imageUrl);
        return (
          <section
            key={banner.id}
            className="sf-card border overflow-hidden"
            style={{ borderColor: 'var(--sf-border, var(--border))' }}
          >
            <div className="flex flex-col md:flex-row items-stretch justify-between gap-6 p-6 md:p-8">
              <div className="flex-1 flex flex-col justify-center gap-3 min-w-0">
                {banner.badgeText ? (
                  <span
                    className="sf-chip inline-flex items-center gap-1.5 font-mono text-[11px] font-medium w-fit"
                    style={{
                      background: 'var(--sf-surface-muted, var(--surface-2))',
                      borderColor: 'var(--sf-border, var(--border))',
                      color: 'var(--sf-text, var(--text))',
                    }}
                  >
                    <Sparkles
                      className="w-3 h-3"
                      style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                    />
                    {banner.badgeText}
                  </span>
                ) : null}

                <h2
                  className="text-[24px] md:text-[28px] font-bold tracking-[-0.025em] leading-tight"
                  style={{
                    fontFamily: 'var(--sf-font-heading, var(--font-ui))',
                    color: 'var(--sf-text, var(--text))',
                  }}
                >
                  {banner.title}
                </h2>

                {banner.subtitle ? (
                  <p
                    className="text-[14px] max-w-xl leading-relaxed"
                    style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                  >
                    {banner.subtitle}
                  </p>
                ) : null}

                {banner.ctaLabel && banner.ctaUrl ? (
                  <div className="pt-1">
                    <BannerCtaLink ctaLabel={banner.ctaLabel} ctaUrl={banner.ctaUrl} />
                  </div>
                ) : null}
              </div>

              {imageSrc ? (
                <div
                  className="w-full md:w-64 lg:w-72 shrink-0 aspect-[16/10] md:aspect-[4/3] overflow-hidden border"
                  style={{
                    borderRadius: 'var(--sf-radius-media, var(--r-small))',
                    borderColor: 'var(--sf-border, var(--border))',
                    background: 'var(--sf-surface-muted, var(--surface-2))',
                  }}
                >
                  <img
                    src={imageSrc}
                    alt={banner.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              ) : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}
