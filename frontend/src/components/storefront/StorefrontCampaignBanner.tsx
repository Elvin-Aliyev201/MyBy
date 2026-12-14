import { useEffect, useMemo, useState } from 'react';
import { Clock, Flame, Sparkles, Zap } from 'lucide-react';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { formatCurrency, parseUtcDate } from '@/lib/format';
import { CouponDiscountType } from '@/types/api';
import type { CampaignResponse } from '@/types/growth';

interface StorefrontCampaignBannerProps {
  campaigns: CampaignResponse[];
  currency?: string;
  trDyn?: (text: string) => string;
}

const SEVENTY_TWO_HOURS_MS = 72 * 60 * 60 * 1000;

function formatCountdownHms(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function StorefrontCampaignBanner({
  campaigns,
  currency = 'AZN',
  trDyn,
}: StorefrontCampaignBannerProps) {
  const { locale } = useTranslation();
  const [nowMs, setNowMs] = useState(() => Date.now());

  const liveCampaigns = useMemo(() => {
    const active = campaigns.filter((c) => {
      if (!c.isActive) return false;
      const startMs = parseUtcDate(c.startsAtUtc).getTime();
      const endMs = parseUtcDate(c.endsAtUtc).getTime();
      if (Number.isNaN(startMs) || Number.isNaN(endMs)) return true;
      return startMs <= nowMs && endMs > nowMs;
    });
    return [...active].sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (a.isFlashSale !== b.isFlashSale) return a.isFlashSale ? -1 : 1;
      return parseUtcDate(a.endsAtUtc).getTime() - parseUtcDate(b.endsAtUtc).getTime();
    });
  }, [campaigns, nowMs]);

  const featured = liveCampaigns[0] ?? null;

  const featuredEndMs = featured ? parseUtcDate(featured.endsAtUtc).getTime() : 0;
  const remainingMs = featured && !Number.isNaN(featuredEndMs) ? featuredEndMs - nowMs : 0;
  const shouldShowCountdown = Boolean(
    featured &&
      remainingMs > 0 &&
      (featured.isFlashSale || remainingMs <= SEVENTY_TWO_HOURS_MS),
  );

  useEffect(() => {
    if (!shouldShowCountdown) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [shouldShowCountdown]);

  if (!featured) return null;

  const translate = trDyn ?? ((value: string) => value);
  const discountLabel =
    featured.discountType === CouponDiscountType.Percentage
      ? `-${featured.discountValue}%`
      : `-${formatCurrency(featured.discountValue, currency)}`;
  const badgeLabel = featured.badgeText?.trim()
    ? translate(featured.badgeText)
    : featured.isFlashSale
      ? tr(locale, 'Flash Sale', 'Flash Sale', 'Flash Sale')
      : discountLabel;

  return (
    <section
      aria-label={translate(featured.name)}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
        padding: '14px 20px',
        borderRadius: 'var(--sf-radius-card)',
        border: 'var(--sf-border-width) solid var(--sf-border)',
        background: featured.isFlashSale
          ? 'linear-gradient(135deg, var(--sf-primary-soft), var(--sf-surface))'
          : 'var(--sf-surface)',
        color: 'var(--sf-text)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '12px',
          minWidth: 0,
          flex: '1 1 280px',
        }}
      >
        <span
          className="sf-chip"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'var(--sf-primary)',
            color: 'var(--sf-on-primary)',
            borderColor: 'transparent',
            fontWeight: 700,
            fontSize: '12px',
            letterSpacing: '0.03em',
          }}
        >
          {featured.isFlashSale ? (
            <Zap size={13} aria-hidden="true" />
          ) : (
            <Flame size={13} aria-hidden="true" />
          )}
          <span>{badgeLabel}</span>
        </span>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--sf-font-heading)',
                fontWeight: 700,
                fontSize: '15px',
                color: 'var(--sf-text)',
              }}
            >
              {translate(featured.name)}
            </span>
            <span
              className="tabular"
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--sf-primary)',
              }}
            >
              {discountLabel}
            </span>
            {featured.minOrderAmount !== null && featured.minOrderAmount > 0 ? (
              <span
                className="sf-chip tabular"
                style={{
                  fontSize: '11px',
                  background: 'var(--sf-surface-muted)',
                  color: 'var(--sf-text-muted)',
                  borderColor: 'var(--sf-border)',
                }}
              >
                {tr(locale, 'Min. sifariş', 'Min. order', 'Мин. заказ')}:{' '}
                {formatCurrency(featured.minOrderAmount, currency)}
              </span>
            ) : null}
          </div>

          {featured.description ? (
            <p
              style={{
                margin: 0,
                fontSize: '13px',
                color: 'var(--sf-text-muted)',
              }}
            >
              {translate(featured.description)}
            </p>
          ) : null}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '10px',
          flexShrink: 0,
        }}
      >
        {liveCampaigns.length > 1 ? (
          <span
            className="sf-chip"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              background: 'var(--sf-surface-muted)',
              color: 'var(--sf-text-muted)',
              borderColor: 'var(--sf-border)',
              fontSize: '12px',
            }}
          >
            <Sparkles size={12} aria-hidden="true" />
            <span>
              +{liveCampaigns.length - 1}{' '}
              {tr(locale, 'aktiv təklif', 'more active', 'ещё акций')}
            </span>
          </span>
        ) : null}

        {shouldShowCountdown ? (
          <div
            className="tabular"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '7px 12px',
              borderRadius: 'var(--sf-radius-button)',
              border: '1px solid var(--sf-border)',
              background: 'var(--sf-surface-muted)',
              color: 'var(--sf-text)',
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            <Clock size={14} style={{ color: 'var(--sf-primary)' }} aria-hidden="true" />
            <span style={{ color: 'var(--sf-text-muted)', fontWeight: 600 }}>
              {tr(locale, 'Bitir:', 'Ends in:', 'До конца:')}
            </span>
            <span>{formatCountdownHms(remainingMs)}</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
