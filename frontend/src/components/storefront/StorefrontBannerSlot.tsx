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
    ? 'inline-flex items-center gap-1 font-label text-[12px] font-medium text-on-surface underline underline-offset-4 hover:opacity-75 transition-opacity shrink-0'
    : 'inline-flex items-center gap-2 px-4 py-2 rounded-lg glass-cta text-on-primary font-label text-[13px] font-medium hover:opacity-90 transition-opacity w-fit';

  if (isInternal) {
    return (
      <Link to={safeHref} className={className}>
        <span>{ctaLabel}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    );
  }

  return (
    <a href={safeHref} target="_blank" rel="noopener noreferrer" className={className}>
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
            className="glass-surface border border-outline rounded-full px-4 py-2 flex flex-wrap items-center justify-center gap-2.5 text-center"
          >
            {banner.badgeText ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary text-on-primary font-mono text-[10px] font-medium uppercase tracking-wider">
                <Sparkles className="w-2.5 h-2.5" />
                {banner.badgeText}
              </span>
            ) : null}
            <span className="font-label text-[12px] font-medium text-on-surface">
              {banner.title}
            </span>
            {banner.subtitle ? (
              <span className="font-body text-[12px] text-on-surface-variant hidden sm:inline">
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
            className="glass-surface border border-outline rounded-xl overflow-hidden"
          >
            <div className="flex flex-col md:flex-row items-stretch justify-between gap-6 p-6 md:p-8">
              <div className="flex-1 flex flex-col justify-center gap-3 min-w-0">
                {banner.badgeText ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container border border-outline font-mono text-[11px] font-medium text-on-surface w-fit">
                    <Sparkles className="w-3 h-3 text-on-surface-variant" />
                    {banner.badgeText}
                  </span>
                ) : null}

                <h2 className="font-headline text-[24px] md:text-[28px] font-bold tracking-[-0.025em] text-on-surface leading-tight">
                  {banner.title}
                </h2>

                {banner.subtitle ? (
                  <p className="font-body text-[14px] text-on-surface-variant max-w-xl leading-relaxed">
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
                <div className="w-full md:w-64 lg:w-72 shrink-0 aspect-[16/10] md:aspect-[4/3] rounded-lg overflow-hidden border border-outline bg-surface-container-low">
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
