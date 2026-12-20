import type { CSSProperties } from 'react';
import type { ThemeColorSchemeConfig, ThemeConfig } from '@/types/api';
import { contrastRatio, fixForeground, shade, withAlpha } from './color';

const FALLBACK_COLORS = {
  background: '#F5F7FB',
  surface: '#FFFFFF',
  primary: '#0A5FE8',
  onPrimary: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#52627A',
  border: '#E2E8F0',
};

export function deriveDefaultColorSchemes(theme?: ThemeConfig | null): ThemeColorSchemeConfig[] {
  const src = theme?.colors;
  const background = src?.background || FALLBACK_COLORS.background;
  const surface = src?.surface || FALLBACK_COLORS.surface;
  const primary = src?.primary || FALLBACK_COLORS.primary;
  const onPrimary = src?.onPrimary || fixForeground(FALLBACK_COLORS.onPrimary, primary);
  const textPrimary = src?.textPrimary || FALLBACK_COLORS.textPrimary;
  const textSecondary = src?.textSecondary || FALLBACK_COLORS.textSecondary;
  const border = src?.border || FALLBACK_COLORS.border;

  const baseIsDark = contrastRatio('#FFFFFF', background) > 4.5;

  const altBackground = shade(background, baseIsDark ? 0.06 : -0.035);
  const altSurface = shade(surface, baseIsDark ? 0.05 : -0.015);
  const altBorder = shade(border, baseIsDark ? 0.08 : -0.04);

  const darkBackground = baseIsDark ? shade(background, -0.06) : '#0F172A';
  const darkSurface = baseIsDark ? shade(surface, -0.04) : '#1E293B';
  const darkText = '#F8FAFC';
  const darkMuted = '#CBD5E1';
  const darkBorder = 'rgba(248, 250, 252, 0.14)';
  const darkPrimary = fixForeground(primary, darkSurface, 3.0);
  const darkOnPrimary = fixForeground(onPrimary, darkPrimary);

  const accentBackground = primary;
  const accentSurface = shade(primary, contrastRatio('#FFFFFF', primary) > 4.5 ? 0.1 : -0.1);
  const accentText = fixForeground(onPrimary, accentBackground);
  const accentMuted = withAlpha(accentText, 0.82);

  return [
    {
      id: 'light',
      name: 'Light',
      background,
      surface,
      textPrimary,
      textSecondary,
      primary,
      onPrimary,
      border,
    },
    {
      id: 'light_alt',
      name: 'Soft Surface',
      background: altBackground,
      surface: altSurface,
      textPrimary: fixForeground(textPrimary, altBackground),
      textSecondary: fixForeground(textSecondary, altBackground),
      primary,
      onPrimary,
      border: altBorder,
    },
    {
      id: 'dark',
      name: 'Dark',
      background: darkBackground,
      surface: darkSurface,
      textPrimary: darkText,
      textSecondary: darkMuted,
      primary: darkPrimary,
      onPrimary: darkOnPrimary,
      border: darkBorder,
    },
    {
      id: 'accent',
      name: 'Brand Accent',
      background: accentBackground,
      surface: accentSurface,
      textPrimary: accentText,
      textSecondary: accentMuted,
      primary: accentText,
      onPrimary: accentBackground,
      border: withAlpha(accentText, 0.24),
    },
  ];
}

export function resolveThemeColorSchemes(theme?: ThemeConfig | null): ThemeColorSchemeConfig[] {
  if (theme?.colorSchemes && theme.colorSchemes.length > 0) {
    return theme.colorSchemes;
  }
  return deriveDefaultColorSchemes(theme);
}

export function findColorScheme(
  theme: ThemeConfig | null | undefined,
  schemeId?: string | null,
): ThemeColorSchemeConfig | null {
  if (!schemeId) return null;
  const normalized = schemeId.trim().toLowerCase();
  if (!normalized) return null;
  const schemes = resolveThemeColorSchemes(theme);
  return schemes.find((s) => s.id.toLowerCase() === normalized) ?? null;
}

export function colorSchemeToCssVars(scheme: ThemeColorSchemeConfig): CSSProperties {
  const darkSurface = contrastRatio('#FFFFFF', scheme.surface) > 4.5;
  const vars: Record<string, string> = {
    '--sf-bg': scheme.backgroundGradient || scheme.background,
    '--sf-surface': scheme.surface,
    '--sf-surface-muted': shade(scheme.background, darkSurface ? 0.06 : -0.025),
    '--sf-text': scheme.textPrimary,
    '--sf-text-muted': scheme.textSecondary,
    '--sf-primary': scheme.primary,
    '--sf-on-primary': scheme.onPrimary,
    '--sf-border': scheme.border,
    '--sf-primary-soft': withAlpha(scheme.primary, 0.12),
    '--sf-primary-hover': shade(scheme.primary, darkSurface ? 0.12 : -0.12),
  };
  return vars as CSSProperties;
}
