import type { CSSProperties } from 'react';
import type {
  SemanticBlockStyleConfig,
  ThemeCardRadius,
  ThemeConfig,
  ThemeDensity,
  ThemeMotionPreset,
  ThemeShadowPreset,
} from '@/types/api';
import type { ButtonVariant, CardStyle, FontFamilyId, ThemeTokens } from '@/types/theme';
import {
  contrastRatio,
  isValidHex,
  normalizeHex,
  relativeLuminance,
  shade,
  withAlpha,
} from './color';
import { colorSchemeToCssVars, findColorScheme } from './colorSchemes';
import { isSafeFontFamily } from './googleFontLoader';

const FONT_STACK: Record<string, string> = {
  Inter: "'Inter Variable', 'Inter', system-ui, sans-serif",
  'Plus Jakarta Sans': "'Plus Jakarta Sans Variable', 'Inter Variable', system-ui, sans-serif",
  'Playfair Display': "'Playfair Display Variable', Georgia, serif",
  'Space Grotesk': "'Space Grotesk Variable', 'Inter Variable', system-ui, sans-serif",
  'DM Sans': "'DM Sans Variable', 'Inter Variable', system-ui, sans-serif",
};

const SERIF_HINTS = [
  'serif',
  'playfair',
  'merriweather',
  'lora',
  'georgia',
  'garamond',
  'baskerville',
  'cormorant',
  'fraunces',
  'newsreader',
  'crimson',
];

const SHADOW_PRESETS: Record<ThemeShadowPreset, string> = {
  none: 'none',
  soft: '0 6px 20px -10px rgba(15, 23, 42, 0.14)',
  medium: '0 14px 34px -14px rgba(15, 23, 42, 0.22)',
  hard: '4px 4px 0 0 var(--sf-text)',
};

const DENSITY_FACTORS: Record<ThemeDensity, string> = {
  compact: '0.8',
  default: '1',
  airy: '1.2',
  editorial: '1.4',
};

const MOTION_DURATIONS_MS: Record<ThemeMotionPreset, string> = {
  none: '0ms',
  subtle: '120ms',
  smooth: '200ms',
  energetic: '280ms',
};

function isSerifFamily(family: string): boolean {
  const lower = family.toLowerCase();
  return SERIF_HINTS.some((hint) => lower.includes(hint));
}

export function fontStack(family: string): string {
  const trimmed = family.trim();
  if (FONT_STACK[trimmed]) return FONT_STACK[trimmed]!;
  if (!isSafeFontFamily(trimmed)) return FONT_STACK.Inter!;
  const fallback = isSerifFamily(trimmed)
    ? "Georgia, 'Times New Roman', serif"
    : "'Inter Variable', system-ui, sans-serif";
  return `'${trimmed}', ${fallback}`;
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
  if (isSafeFontFamily(font)) {
    return font.trim();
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

export function themeToCssVars(theme: ThemeTokens, rawTheme?: ThemeConfig | null): CSSProperties {
  const { colors, typography, components } = theme;
  const darkSurface = contrastRatio('#FFFFFF', colors.surface) > 4.5;
  const rawType = rawTheme?.typography;
  const rawShape = rawTheme?.shape;

  const cardRadiusPx = rawShape?.cardRadiusPx ?? components.cardRadius;
  const buttonRadius =
    rawShape?.buttonRadiusPx != null
      ? `${rawShape.buttonRadiusPx}px`
      : BUTTON_RADIUS[components.buttonVariant];
  const borderWidthPx = rawShape?.borderWidthPx ?? components.borderWidth;
  const inputRadiusPx =
    rawShape?.inputRadiusPx ?? Math.min(12, Math.max(4, cardRadiusPx - 6));
  const badgeRadiusPx = rawShape?.badgeRadiusPx ?? 999;
  const shadowPreset: ThemeShadowPreset =
    rawShape?.shadowPreset ??
    (components.cardStyle === 'soft_shadow'
      ? 'soft'
      : components.cardStyle === 'flat_minimal'
        ? 'none'
        : 'soft');
  const density: ThemeDensity = rawTheme?.density ?? 'default';
  const motionPreset: ThemeMotionPreset = rawTheme?.motionPreset ?? 'smooth';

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
    '--sf-border-width': `${borderWidthPx}px`,
    '--sf-radius-card': `${cardRadiusPx}px`,
    '--sf-radius-media': `${Math.max(0, cardRadiusPx - 6)}px`,
    '--sf-radius-button': buttonRadius,
    '--sf-radius-control': `${inputRadiusPx}px`,
    '--sf-radius-input': `${inputRadiusPx}px`,
    '--sf-radius-badge': `${badgeRadiusPx}px`,
    '--sf-font-heading': fontStack(typography.headingFont),
    '--sf-font-body': fontStack(typography.bodyFont),
    '--sf-font-label': fontStack(rawType?.labelFont || typography.bodyFont),
    '--sf-fs-base': `${rawType?.baseSizePx ?? 15}px`,
    '--sf-type-scale': `${rawType?.scaleRatio ?? 1.25}`,
    '--sf-fw-heading': `${rawType?.headingWeight ?? 700}`,
    '--sf-fw-body': `${rawType?.bodyWeight ?? 400}`,
    '--sf-fw-label': `${rawType?.labelWeight ?? 600}`,
    '--sf-ls-heading': `${rawType?.headingLetterSpacingEm ?? -0.02}em`,
    '--sf-ls-label': `${rawType?.labelLetterSpacingEm ?? 0.02}em`,
    '--sf-tt-heading': rawType?.headingTextTransform ?? 'none',
    '--sf-tt-label': rawType?.labelTextTransform ?? 'none',
    '--sf-shadow-card': SHADOW_PRESETS[shadowPreset],
    '--sf-density-factor': DENSITY_FACTORS[density],
    '--sf-motion-ms': MOTION_DURATIONS_MS[motionPreset],
    '--sf-image-ratio': components.cardImageRatio.replace(':', ' / '),
  };
  const atoms = rawTheme?.atoms;
  if (atoms?.headerBorderStyle) {
    vars['--sf-header-border-style'] = atoms.headerBorderStyle;
  }
  if (atoms?.dividerStyle) {
    vars['--sf-divider-style'] = atoms.dividerStyle;
  }
  if (typeof atoms?.dividerThicknessPx === 'number' && Number.isFinite(atoms.dividerThicknessPx)) {
    const clamped = Math.min(8, Math.max(1, Math.round(atoms.dividerThicknessPx)));
    vars['--sf-divider-thickness'] = `${clamped}px`;
  }
  if (atoms?.dividerColor) {
    vars['--sf-divider-color'] = atoms.dividerColor;
  }
  if (atoms?.headerBorderColor) {
    vars['--sf-header-border-color'] = atoms.headerBorderColor;
  }
  if (atoms?.footerBorderColor) {
    vars['--sf-footer-border-color'] = atoms.footerBorderColor;
  }
  return vars as CSSProperties;
}

export function themeConfigToCssVars(theme?: ThemeConfig | null): CSSProperties {
  return themeToCssVars(themeConfigToTokens(theme), theme);
}

function normalizeSectionColor(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return isValidHex(trimmed) ? normalizeHex(trimmed) : trimmed;
}

export function resolveSectionStyleVars(
  theme: ThemeConfig | null | undefined,
  sectionStyle: SemanticBlockStyleConfig | null | undefined,
): CSSProperties | undefined {
  if (!sectionStyle) return undefined;

  const vars: Record<string, string> = {};

  if (sectionStyle.colorSchemeId) {
    const scheme = findColorScheme(theme, sectionStyle.colorSchemeId);
    if (scheme) {
      Object.assign(vars, colorSchemeToCssVars(scheme) as Record<string, string>);
      vars.backgroundColor = 'var(--sf-bg)';
      vars.color = 'var(--sf-text)';
    }
  }

  const backgroundColor = normalizeSectionColor(sectionStyle.backgroundColor);
  if (backgroundColor) {
    vars['--sf-bg'] = backgroundColor;
    vars.backgroundColor = backgroundColor;
  }

  const surfaceColor = normalizeSectionColor(sectionStyle.surfaceColor);
  if (surfaceColor) {
    vars['--sf-surface'] = surfaceColor;
  }

  const textColor = normalizeSectionColor(sectionStyle.textColor);
  if (textColor) {
    vars['--sf-text'] = textColor;
    vars.color = textColor;
  }

  const accentColor = normalizeSectionColor(sectionStyle.accentColor);
  if (accentColor) {
    vars['--sf-primary'] = accentColor;
    vars['--sf-accent'] = accentColor;
    vars['--sf-on-primary'] =
      isValidHex(accentColor) && relativeLuminance(accentColor) > 0.45 ? '#0f172a' : '#ffffff';
  }

  const borderColor = normalizeSectionColor(sectionStyle.borderColor);
  if (borderColor) {
    vars['--sf-border'] = borderColor;
  }

  const backgroundGradient = sectionStyle.backgroundGradient?.trim();
  if (backgroundGradient) {
    vars.backgroundImage = backgroundGradient;
  }

  if (typeof sectionStyle.paddingYCustomPx === 'number' && Number.isFinite(sectionStyle.paddingYCustomPx)) {
    const clampedPad = Math.min(160, Math.max(0, Math.round(sectionStyle.paddingYCustomPx)));
    vars.paddingTop = `${clampedPad}px`;
    vars.paddingBottom = `${clampedPad}px`;
  }

  if (typeof sectionStyle.borderWidthPx === 'number' && Number.isFinite(sectionStyle.borderWidthPx)) {
    const clampedW = Math.min(8, Math.max(0, Math.round(sectionStyle.borderWidthPx)));
    vars.borderWidth = `${clampedW}px`;
    if (clampedW > 0 && (!sectionStyle.borderStyle || sectionStyle.borderStyle === 'none')) {
      vars.borderStyle = 'solid';
    }
  }

  if (sectionStyle.borderStyle) {
    vars.borderStyle = sectionStyle.borderStyle;
  }

  if (typeof sectionStyle.borderRadiusPx === 'number' && Number.isFinite(sectionStyle.borderRadiusPx)) {
    const clampedR = Math.min(48, Math.max(0, Math.round(sectionStyle.borderRadiusPx)));
    vars.borderRadius = `${clampedR}px`;
  }

  if (sectionStyle.shadowPreset && SHADOW_PRESETS[sectionStyle.shadowPreset]) {
    vars.boxShadow = SHADOW_PRESETS[sectionStyle.shadowPreset];
  }

  if (sectionStyle.headingFont?.trim()) {
    vars['--sf-font-heading'] = fontStack(sectionStyle.headingFont);
  }

  if (sectionStyle.bodyFont?.trim()) {
    vars['--sf-font-body'] = fontStack(sectionStyle.bodyFont);
    vars.fontFamily = fontStack(sectionStyle.bodyFont);
  }

  return Object.keys(vars).length > 0 ? (vars as CSSProperties) : undefined;
}

export function resolveZoneStyleVars(zone: {
  backgroundColor?: string | null;
  textColor?: string | null;
  accentColor?: string | null;
  borderColor?: string | null;
  backgroundGradient?: string | null;
}): CSSProperties | undefined {
  const vars: Record<string, string> = {};
  const backgroundColor = normalizeSectionColor(zone.backgroundColor);
  if (backgroundColor) {
    vars['--sf-bg'] = backgroundColor;
    vars['--sf-surface'] = backgroundColor;
    vars.backgroundColor = backgroundColor;
  }
  const textColor = normalizeSectionColor(zone.textColor);
  if (textColor) {
    vars['--sf-text'] = textColor;
    vars.color = textColor;
  }
  const accentColor = normalizeSectionColor(zone.accentColor);
  if (accentColor) {
    vars['--sf-primary'] = accentColor;
    vars['--sf-accent'] = accentColor;
  }
  const borderColor = normalizeSectionColor(zone.borderColor);
  if (borderColor) {
    vars['--sf-border'] = borderColor;
    vars.borderColor = borderColor;
  }
  const backgroundGradient = zone.backgroundGradient?.trim();
  if (backgroundGradient) {
    vars.backgroundImage = backgroundGradient;
  }
  return Object.keys(vars).length > 0 ? (vars as CSSProperties) : undefined;
}

export function themeDataAttributes(
  theme: ThemeTokens,
  rawTheme?: ThemeConfig | null,
): Record<string, string> {
  const atoms = rawTheme?.atoms;
  const attrs: Record<string, string> = {
    'data-card-style': theme.components.cardStyle,
    'data-button-variant': theme.components.buttonVariant,
    'data-hover': atoms?.buttonHoverEffect ?? theme.components.buttonHoverEffect,
  };
  attrs['data-sf-card-arch'] = rawTheme?.productCard?.architecture ?? 'tech_spec_card';
  if (rawTheme?.shape?.shadowPreset) {
    attrs['data-shadow'] = rawTheme.shape.shadowPreset;
  }
  if (rawTheme?.density) {
    attrs['data-density'] = rawTheme.density;
  }
  if (rawTheme?.motionPreset) {
    attrs['data-motion'] = rawTheme.motionPreset;
  }
  if (atoms?.headerBorderStyle) {
    attrs['data-sf-header-border'] = atoms.headerBorderStyle;
  }
  if (atoms?.dividerStyle) {
    attrs['data-sf-divider-style'] = atoms.dividerStyle;
  }
  if (atoms?.carouselArrowIcon) {
    attrs['data-sf-arrow-icon'] = atoms.carouselArrowIcon;
  }
  if (atoms?.carouselArrowShape) {
    attrs['data-sf-arrow-shape'] = atoms.carouselArrowShape;
  }
  if (atoms?.carouselPagination) {
    attrs['data-sf-pagination'] = atoms.carouselPagination;
  }
  if (atoms?.buttonHoverEffect) {
    attrs['data-sf-btn-hover'] = atoms.buttonHoverEffect;
  }
  if (atoms?.checkboxStyle) {
    attrs['data-sf-checkbox'] = atoms.checkboxStyle;
  }
  if (atoms?.inputStyle) {
    attrs['data-sf-input'] = atoms.inputStyle;
  }
  if (atoms?.footerBorderStyle) {
    attrs['data-sf-footer-border'] = atoms.footerBorderStyle;
  }
  if (atoms?.navLinkHoverStyle) {
    attrs['data-sf-nav-hover'] = atoms.navLinkHoverStyle;
  }
  if (atoms?.sectionSurfaceStyle) {
    attrs['data-sf-section-surface'] = atoms.sectionSurfaceStyle;
  }
  if (atoms?.badgeShape) {
    attrs['data-sf-badge-shape'] = atoms.badgeShape;
  }
  if (atoms?.priceStyle) {
    attrs['data-sf-price-style'] = atoms.priceStyle;
  }
  if (atoms?.overlayBackdropStyle) {
    attrs['data-sf-overlay-style'] = atoms.overlayBackdropStyle;
  }
  return attrs;
}
