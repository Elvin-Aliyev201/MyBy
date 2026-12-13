import type { CSSProperties } from 'react';
import type { ThemeConfig, ThemeCardRadius } from '@/types/api';
import type { ButtonVariant, CardStyle, FontFamilyId, ThemeTokens } from '@/types/theme';
import { contrastRatio, shade, withAlpha } from './color';

const FONT_STACK: Record<string, string> = {
  Inter: "'Inter Variable', 'Inter', system-ui, sans-serif",
  'Plus Jakarta Sans': "'Plus Jakarta Sans Variable', 'Inter Variable', system-ui, sans-serif",
  'Playfair Display': "'Playfair Display Variable', Georgia, serif",
  'Space Grotesk': "'Space Grotesk Variable', 'Inter Variable', system-ui, sans-serif",
  'DM Sans': "'DM Sans Variable', 'Inter Variable', system-ui, sans-serif",
};

const SUPPORTED_FONTS: readonly FontFamilyId[] = [
  'Inter',
  'Plus Jakarta Sans',
  'Playfair Display',
  'Space Grotesk',
  'DM Sans',
];

export function fontStack(family: string): string {
  return FONT_STACK[family] ?? FONT_STACK.Inter!;
}

export const OBSIDIAN_GLASS_TOKENS: ThemeTokens = {
  presetId: 'obsidian-glass',
  colors: {
    background: '#F5F7FB',
    surface: '#FFFFFF',
    primary: '#0A5FE8',
    onPrimary: '#FFFFFF',
    secondary: '#13203A',
    accent: '#38BDF8',
    textPrimary: '#0F172A',
    textSecondary: '#52627A',
    border: '#E2E8F0',
  },
  typography: { headingFont: 'Plus Jakarta Sans', bodyFont: 'Inter' },
  components: {
    cardStyle: 'frosted_glass',
    cardRadius: 16,
    cardImageRatio: '1:1',
    buttonVariant: 'pill_filled',
    buttonHoverEffect: 'lift',
    borderWidth: 1,
  },
};

const RADIUS_TO_PX: Record<ThemeCardRadius, number> = {
  sharp: 4,
  soft: 10,
  rounded: 16,
  pill: 24,
};

function normalizeFont(font: string | undefined | null, fallback: FontFamilyId): FontFamilyId {
  if (font && (SUPPORTED_FONTS as readonly string[]).includes(font)) {
    return font as FontFamilyId;
  }
  return fallback;
}

export function themeConfigToTokens(theme?: ThemeConfig | null): ThemeTokens {
  if (!theme) return OBSIDIAN_GLASS_TOKENS;
  const base = OBSIDIAN_GLASS_TOKENS;
  const colors = theme.colors ?? base.colors;
  const components = theme.components ?? base.components;
  const typography = theme.typography ?? base.typography;

  const cardRadius =
    typeof components.cardRadius === 'number'
      ? components.cardRadius
      : (RADIUS_TO_PX[components.cardRadius] ?? base.components.cardRadius);

  const cardStyle: CardStyle =
    components.cardStyle === 'flat_minimal' ||
    components.cardStyle === 'clean_bordered' ||
    components.cardStyle === 'soft_shadow' ||
    components.cardStyle === 'frosted_glass'
      ? components.cardStyle
      : base.components.cardStyle;

  const buttonVariant: ButtonVariant =
    components.buttonVariant === 'solid_sharp' ||
    components.buttonVariant === 'solid_rounded' ||
    components.buttonVariant === 'pill_filled' ||
    components.buttonVariant === 'outline_minimal'
      ? components.buttonVariant
      : base.components.buttonVariant;

  return {
    presetId: theme.presetId || base.presetId,
    colors: {
      background: colors.background || base.colors.background,
      surface: colors.surface || base.colors.surface,
      primary: colors.primary || base.colors.primary,
      onPrimary: colors.onPrimary || base.colors.onPrimary,
      secondary: colors.textPrimary || base.colors.secondary,
      accent: colors.accent || base.colors.accent,
      textPrimary: colors.textPrimary || base.colors.textPrimary,
      textSecondary: colors.textSecondary || base.colors.textSecondary,
      border: colors.border || base.colors.border,
    },
    typography: {
      headingFont: normalizeFont(typography.headingFont, base.typography.headingFont),
      bodyFont: normalizeFont(typography.bodyFont, base.typography.bodyFont),
    },
    components: {
      cardStyle,
      cardRadius,
      cardImageRatio: components.cardImageRatio || base.components.cardImageRatio,
      buttonVariant,
      buttonHoverEffect: 'lift',
      borderWidth: cardStyle === 'flat_minimal' ? 0 : 1,
    },
  };
}

const BUTTON_RADIUS: Record<ThemeTokens['components']['buttonVariant'], string> = {
  solid_sharp: '4px',
  solid_rounded: '10px',
  pill_filled: '999px',
  outline_minimal: '10px',
  glass_button: '12px',
};

export function themeToCssVars(theme: ThemeTokens): CSSProperties {
  const { colors, typography, components } = theme;
  const darkSurface = contrastRatio('#FFFFFF', colors.surface) > 4.5;
  const vars: Record<string, string> = {
    '--sf-bg': colors.background,
    '--sf-surface': colors.surface,
    '--sf-surface-glass': withAlpha(colors.surface, 0.72),
    '--sf-surface-muted': shade(colors.background, darkSurface ? 0.06 : -0.025),
    '--sf-primary': colors.primary,
    '--sf-primary-hover': shade(colors.primary, darkSurface ? 0.12 : -0.12),
    '--sf-on-primary': colors.onPrimary,
    '--sf-primary-soft': withAlpha(colors.primary, 0.1),
    '--sf-secondary': colors.secondary,
    '--sf-accent': colors.accent,
    '--sf-text': colors.textPrimary,
    '--sf-text-muted': colors.textSecondary,
    '--sf-border': colors.border,
    '--sf-border-width': `${components.borderWidth}px`,
    '--sf-radius-card': `${components.cardRadius}px`,
    '--sf-radius-media': `${Math.max(0, components.cardRadius - 6)}px`,
    '--sf-radius-button': BUTTON_RADIUS[components.buttonVariant],
    '--sf-radius-control': `${Math.min(12, Math.max(4, components.cardRadius - 6))}px`,
    '--sf-font-heading': fontStack(typography.headingFont),
    '--sf-font-body': fontStack(typography.bodyFont),
    '--sf-image-ratio': components.cardImageRatio.replace(':', ' / '),
  };
  return vars as CSSProperties;
}

export function themeDataAttributes(theme: ThemeTokens): Record<string, string> {
  return {
    'data-card-style': theme.components.cardStyle,
    'data-button-variant': theme.components.buttonVariant,
    'data-hover': theme.components.buttonHoverEffect,
  };
}
