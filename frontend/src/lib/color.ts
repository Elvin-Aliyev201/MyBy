export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const HEX_PATTERN = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isValidHex(value: string): boolean {
  return HEX_PATTERN.test(value.trim());
}

export function normalizeHex(value: string): string {
  const raw = value.trim().replace(/^#?/, '#');
  if (!isValidHex(raw)) return raw.toUpperCase();
  if (raw.length === 4) {
    const [, r, g, b] = raw;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return raw.toUpperCase();
}

export function hexToRgb(hex: string): Rgb {
  const full = normalizeHex(hex);
  const num = Number.parseInt(full.slice(1), 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(foreground: string, background: string): number {
  if (!isValidHex(foreground) || !isValidHex(background)) return 1;
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

export const WCAG_AA_NORMAL = 4.5;

export function passesAA(foreground: string, background: string, threshold = WCAG_AA_NORMAL): boolean {
  return contrastRatio(foreground, background) >= threshold;
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
}

export function fixForeground(foreground: string, background: string, threshold = WCAG_AA_NORMAL): string {
  if (passesAA(foreground, background, threshold)) return normalizeHex(foreground);
  const fg = hexToRgb(foreground);
  const bgIsLight = relativeLuminance(background) > 0.4;
  const target: Rgb = bgIsLight ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };
  for (let step = 1; step <= 20; step += 1) {
    const candidate = rgbToHex(mix(fg, target, step / 20));
    if (passesAA(candidate, background, threshold)) return candidate;
  }
  return rgbToHex(target);
}

export function withAlpha(hex: string, alpha: number): string {
  if (!isValidHex(hex)) return hex;
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function shade(hex: string, amount: number): string {
  if (!isValidHex(hex)) return hex;
  const target: Rgb = amount < 0 ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };
  return rgbToHex(mix(hexToRgb(hex), target, Math.abs(amount)));
}
