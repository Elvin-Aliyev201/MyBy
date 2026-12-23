import { useEffect, useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { ThemeCardRadius, ThemeConfig } from '@/types/api';
import { mergeThemeWithDefaults, pickReadableTextColor } from '@/lib/themeTokens';
import { resolveMediaUrl } from '@/lib/format';

const FONT_LINK_ID = 'hps-storefront-fonts';

const CARD_RADIUS_PX: Record<ThemeCardRadius, string> = {
  sharp: '4px',
  soft: '10px',
  rounded: '16px',
  pill: '24px',
};

function buildFontsHref(fonts: string[]): string {
  const families = Array.from(new Set(fonts))
    .map((font) => `family=${encodeURIComponent(font)}:wght@400;500;600;700`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${families}&subset=latin-ext&display=swap`;
}

function fontStack(font: string, fallback: string): string {
  return `"${font}", ${fallback}`;
}

export function useStorefrontTheme(theme?: ThemeConfig | null) {
  const resolvedTheme = useMemo(() => mergeThemeWithDefaults(theme), [theme]);
  const { headingFont, bodyFont, monoFont } = resolvedTheme.typography;

  useEffect(() => {
    const href = buildFontsHref([headingFont, bodyFont, monoFont]);
    let link = document.getElementById(FONT_LINK_ID) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = FONT_LINK_ID;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== href) {
      link.setAttribute('href', href);
    }
  }, [headingFont, bodyFont, monoFont]);

  const containerStyle = useMemo(() => {
    const { colors, typography, components } = resolvedTheme;
    const sans = 'ui-sans-serif, system-ui, sans-serif';
    const heading = fontStack(typography.headingFont, sans);
    const body = fontStack(typography.bodyFont, sans);
    const isDark = pickReadableTextColor(colors.background) === '#FFFFFF';
    return {
      '--color-primary': colors.primary,
      '--color-on-primary': colors.onPrimary,
      '--color-surface': colors.surface,
      '--color-on-surface': colors.textPrimary,
      '--color-on-surface-variant': colors.textSecondary,
      '--color-outline': colors.border,
      '--color-surface-container-low': `color-mix(in srgb, ${colors.surface} 94%, ${colors.textPrimary})`,
      '--color-surface-container': `color-mix(in srgb, ${colors.surface} 89%, ${colors.textPrimary})`,
      '--color-surface-container-high': `color-mix(in srgb, ${colors.surface} 83%, ${colors.textPrimary})`,
      '--color-outline-strong': `color-mix(in srgb, ${colors.border} 72%, ${colors.textPrimary})`,
      '--store-bg': colors.background,
      '--store-accent': colors.accent,
      '--store-on-accent': pickReadableTextColor(colors.accent),
      '--store-card-radius': CARD_RADIUS_PX[components.cardRadius],
      '--font-display': heading,
      '--font-headline': heading,
      '--font-title': body,
      '--font-body': body,
      '--font-label': body,
      '--font-mono': fontStack(typography.monoFont, 'ui-monospace, SFMono-Regular, monospace'),
      colorScheme: isDark ? 'dark' : 'light',
    } as CSSProperties;
  }, [resolvedTheme]);

  const dataAttributes = useMemo(
    () => ({
      'data-storefront-theme': 'true',
      'data-card-style': resolvedTheme.components.cardStyle,
      'data-card-radius': resolvedTheme.components.cardRadius,
      'data-button-variant': resolvedTheme.components.buttonVariant,
      'data-badge-style': resolvedTheme.components.badgeStyle,
      'data-image-ratio': resolvedTheme.components.cardImageRatio,
      'data-glass': resolvedTheme.effects?.enableGlassmorphism === false ? 'off' : 'on',
    }),
    [resolvedTheme],
  );

  return { containerStyle, dataAttributes, resolvedTheme };
}

export function useStorefrontBranding(
  storeName?: string | null,
  faviconUrl?: string | null,
  logoUrl?: string | null,
) {
  useEffect(() => {
    if (!storeName) return;
    const prevTitle = document.title;
    document.title = storeName;
    return () => {
      document.title = prevTitle;
    };
  }, [storeName]);

  useEffect(() => {
    const resolved = resolveMediaUrl(faviconUrl || logoUrl);
    if (!resolved) return;

    const existing = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    const created = !existing;
    const link = existing ?? document.createElement('link');
    const prevHref = existing?.getAttribute('href') ?? null;

    link.rel = 'icon';
    link.href = resolved;
    if (created) {
      document.head.appendChild(link);
    }

    return () => {
      if (created) {
        link.remove();
      } else if (prevHref !== null) {
        link.href = prevHref;
      }
    };
  }, [faviconUrl, logoUrl]);
}
