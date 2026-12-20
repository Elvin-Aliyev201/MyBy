import type { ThemeConfig } from '@/types/api';

const SAFE_FONT_FAMILY_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s\-]{0,63}$/;

const BUNDLED_FONT_FAMILIES = new Set<string>([
  'inter',
  'plus jakarta sans',
  'playfair display',
  'space grotesk',
  'dm sans',
]);

const DEFAULT_WEIGHTS = [400, 500, 600, 700];

const loadedFamilies = new Set<string>();

export function isSafeFontFamily(family?: string | null): family is string {
  if (!family) return false;
  return SAFE_FONT_FAMILY_REGEX.test(family.trim());
}

function normalizeWeights(weights?: number[]): number[] {
  const source = weights && weights.length > 0 ? weights : DEFAULT_WEIGHTS;
  const unique = new Set<number>();
  for (const raw of source) {
    if (!Number.isFinite(raw)) continue;
    const clamped = Math.min(900, Math.max(100, Math.round(raw / 100) * 100));
    unique.add(clamped);
  }
  return unique.size > 0 ? Array.from(unique).sort((a, b) => a - b) : DEFAULT_WEIGHTS;
}

export function ensureGoogleFontLoaded(family?: string | null, weights?: number[]): void {
  if (!isSafeFontFamily(family)) return;
  const trimmed = family.trim();
  const key = trimmed.toLowerCase();

  if (BUNDLED_FONT_FAMILIES.has(key) || loadedFamilies.has(key)) return;
  if (typeof document === 'undefined' || !document.head) return;

  const existing = document.head.querySelector(`link[data-hps-font="${key}"]`);
  if (existing) {
    loadedFamilies.add(key);
    return;
  }

  const encodedFamily = encodeURIComponent(trimmed).replace(/%20/g, '+');
  const weightSpec = normalizeWeights(weights).join(';');
  const href = `https://fonts.googleapis.com/css2?family=${encodedFamily}:wght@${weightSpec}&display=swap`;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.setAttribute('data-hps-font', key);
  document.head.appendChild(link);
  loadedFamilies.add(key);
}

export function loadThemeFonts(theme?: ThemeConfig | null): void {
  const typography = theme?.typography;
  if (!typography) return;

  const headingWeights = [400, 500, 600, 700];
  if (typography.headingWeight) headingWeights.push(typography.headingWeight);

  const bodyWeights = [400, 500, 600, 700];
  if (typography.bodyWeight) bodyWeights.push(typography.bodyWeight);

  const labelWeights = [400, 500, 600, 700];
  if (typography.labelWeight) labelWeights.push(typography.labelWeight);

  ensureGoogleFontLoaded(typography.headingFont, headingWeights);
  ensureGoogleFontLoaded(typography.bodyFont, bodyWeights);
  ensureGoogleFontLoaded(typography.labelFont, labelWeights);
}
