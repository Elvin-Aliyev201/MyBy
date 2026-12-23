import type {
  ThemeBadgeStyle,
  ThemeButtonVariant,
  ThemeCardRadius,
  ThemeCardStyle,
  ThemeConfig,
  ThemeImageRatio,
} from '@/types/api';

export const ALLOWED_THEME_FONTS = [
  'Plus Jakarta Sans',
  'Inter',
  'Playfair Display',
  'DM Sans',
  'Space Grotesk',
  'IBM Plex Sans',
  'Manrope',
  'Outfit',
  'Noto Sans',
  'JetBrains Mono',
] as const;

export const ALLOWED_CARD_STYLES: readonly ThemeCardStyle[] = [
  'flat_minimal',
  'clean_bordered',
  'soft_shadow',
  'frosted_glass',
];

export const ALLOWED_CARD_RADII: readonly ThemeCardRadius[] = [
  'sharp',
  'soft',
  'rounded',
  'pill',
];

export const ALLOWED_IMAGE_RATIOS: readonly ThemeImageRatio[] = ['1:1', '4:5', '4:3'];

export const ALLOWED_BUTTON_VARIANTS: readonly ThemeButtonVariant[] = [
  'solid_sharp',
  'solid_rounded',
  'pill_filled',
  'outline_minimal',
];

export const ALLOWED_BADGE_STYLES: readonly ThemeBadgeStyle[] = [
  'soft_pill',
  'solid_tag',
  'outline_mono',
];

export interface FontPairingOption {
  id: string;
  labelAz: string;
  labelEn: string;
  labelRu: string;
  headingFont: string;
  bodyFont: string;
  monoFont: string;
}

export const CURATED_FONT_PAIRINGS: FontPairingOption[] = [
  {
    id: 'modern-glass',
    labelAz: 'Müasir Şüşə (Standart)',
    labelEn: 'Modern Glass (Default)',
    labelRu: 'Современное стекло (Стандарт)',
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'Inter',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'editorial-luxury',
    labelAz: 'Lüks & Moda (Editorial)',
    labelEn: 'Editorial Luxury',
    labelRu: 'Эдиториал Люкс',
    headingFont: 'Playfair Display',
    bodyFont: 'DM Sans',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'tech-geometric',
    labelAz: 'Texnologiya & Geometrik',
    labelEn: 'Tech Geometric',
    labelRu: 'Технологичная геометрия',
    headingFont: 'Space Grotesk',
    bodyFont: 'IBM Plex Sans',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'clean-commerce',
    labelAz: 'Təmiz & Minimalist Ticarət',
    labelEn: 'Clean Commerce',
    labelRu: 'Чистый минимализм',
    headingFont: 'Outfit',
    bodyFont: 'Manrope',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'classic-universal',
    labelAz: 'Klassik Universal',
    labelEn: 'Classic Universal',
    labelRu: 'Классический универсальный',
    headingFont: 'Manrope',
    bodyFont: 'Noto Sans',
    monoFont: 'JetBrains Mono',
  },
];

export interface ThemePresetMeta {
  id: string;
  nameAz: string;
  nameEn: string;
  nameRu: string;
  descriptionAz: string;
  descriptionEn: string;
  descriptionRu: string;
  theme: ThemeConfig;
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'obsidian-glass',
    nameAz: 'Obsidian Şüşə',
    nameEn: 'Obsidian Glass',
    nameRu: 'Обсидиановое стекло',
    descriptionAz: 'Yüksək kontrastlı tünd vurğular və buzlu şüşə səthlər.',
    descriptionEn: 'Crisp obsidian ink accents over frosted glass surfaces.',
    descriptionRu: 'Контрастные тёмные акценты на матовых стеклянных поверхностях.',
    theme: {
      presetId: 'obsidian-glass',
      colors: {
        background: '#F2F3F6',
        surface: '#FFFFFF',
        primary: '#0A0A0B',
        onPrimary: '#FFFFFF',
        accent: '#18181B',
        textPrimary: '#0A0A0B',
        textSecondary: '#52525B',
        border: '#E4E4E7',
      },
      typography: {
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Inter',
        monoFont: 'JetBrains Mono',
      },
      components: {
        cardStyle: 'frosted_glass',
        cardRadius: 'rounded',
        cardImageRatio: '4:5',
        buttonVariant: 'solid_rounded',
        badgeStyle: 'soft_pill',
      },
      effects: {
        enableGlassmorphism: true,
      },
    },
  },
  {
    id: 'minimal-ivory',
    nameAz: 'Minimal Fil Dişi',
    nameEn: 'Minimal Ivory',
    nameRu: 'Минимал Слоновая кость',
    descriptionAz: 'Moda və mebel vitrinləri üçün isti neytral palitra.',
    descriptionEn: 'Warm neutral ivory palette tailored for fashion and living.',
    descriptionRu: 'Тёплая нейтральная палитра для витрин моды и интерьера.',
    theme: {
      presetId: 'minimal-ivory',
      colors: {
        background: '#FAF8F5',
        surface: '#FFFFFF',
        primary: '#1C1917',
        onPrimary: '#FFFFFF',
        accent: '#78350F',
        textPrimary: '#1C1917',
        textSecondary: '#57534E',
        border: '#E7E5E4',
      },
      typography: {
        headingFont: 'Playfair Display',
        bodyFont: 'DM Sans',
        monoFont: 'JetBrains Mono',
      },
      components: {
        cardStyle: 'clean_bordered',
        cardRadius: 'soft',
        cardImageRatio: '4:5',
        buttonVariant: 'outline_minimal',
        badgeStyle: 'outline_mono',
      },
      effects: {
        enableGlassmorphism: false,
      },
    },
  },
  {
    id: 'barber-noir-gold',
    nameAz: 'Barber Noir & Bürünc',
    nameEn: 'Barber Noir & Bronze',
    nameRu: 'Барбер Нуар и Бронза',
    descriptionAz: 'Kişi baxımı və barber dükanları üçün xarakterik tünd qrafit.',
    descriptionEn: 'Bold charcoal and warm bronze tones for grooming stores.',
    descriptionRu: 'Выразительный графит и тёплая бронза для барбершопов и мужского ухода.',
    theme: {
      presetId: 'barber-noir-gold',
      colors: {
        background: '#F4F1EC',
        surface: '#FFFFFF',
        primary: '#181512',
        onPrimary: '#FFFFFF',
        accent: '#92400E',
        textPrimary: '#181512',
        textSecondary: '#575049',
        border: '#DFD8CE',
      },
      typography: {
        headingFont: 'Outfit',
        bodyFont: 'Manrope',
        monoFont: 'JetBrains Mono',
      },
      components: {
        cardStyle: 'soft_shadow',
        cardRadius: 'sharp',
        cardImageRatio: '1:1',
        buttonVariant: 'solid_sharp',
        badgeStyle: 'solid_tag',
      },
      effects: {
        enableGlassmorphism: false,
      },
    },
  },
  {
    id: 'editorial-rose',
    nameAz: 'Editorial Qızılgül',
    nameEn: 'Editorial Rose',
    nameRu: 'Эдиториал Роза',
    descriptionAz: 'Kosmetika və parfümeriya üçün zərif bordo və çiçək tonları.',
    descriptionEn: 'Refined plum and rose palette designed for beauty & cosmetics.',
    descriptionRu: 'Изысканные сливовые и розовые оттенки для косметики и парфюмерии.',
    theme: {
      presetId: 'editorial-rose',
      colors: {
        background: '#FDF7F8',
        surface: '#FFFFFF',
        primary: '#881337',
        onPrimary: '#FFFFFF',
        accent: '#BE123C',
        textPrimary: '#1F1218',
        textSecondary: '#6B4C57',
        border: '#F3D8DE',
      },
      typography: {
        headingFont: 'Playfair Display',
        bodyFont: 'DM Sans',
        monoFont: 'JetBrains Mono',
      },
      components: {
        cardStyle: 'frosted_glass',
        cardRadius: 'pill',
        cardImageRatio: '4:5',
        buttonVariant: 'pill_filled',
        badgeStyle: 'soft_pill',
      },
      effects: {
        enableGlassmorphism: true,
      },
    },
  },
  {
    id: 'tech-cobalt',
    nameAz: 'Texno Kobalt',
    nameEn: 'Tech Cobalt',
    nameRu: 'Техно Кобальт',
    descriptionAz: 'Elektronika kataloqları üçün dəqiq kobalt mavi aksentlər.',
    descriptionEn: 'High-clarity cobalt blue accents built for electronics stores.',
    descriptionRu: 'Чёткие кобальтово-синие акценты для каталогов электроники.',
    theme: {
      presetId: 'tech-cobalt',
      colors: {
        background: '#F1F5F9',
        surface: '#FFFFFF',
        primary: '#1E3A8A',
        onPrimary: '#FFFFFF',
        accent: '#1D4ED8',
        textPrimary: '#0F172A',
        textSecondary: '#475569',
        border: '#CBD5E1',
      },
      typography: {
        headingFont: 'Space Grotesk',
        bodyFont: 'IBM Plex Sans',
        monoFont: 'JetBrains Mono',
      },
      components: {
        cardStyle: 'frosted_glass',
        cardRadius: 'soft',
        cardImageRatio: '4:3',
        buttonVariant: 'solid_rounded',
        badgeStyle: 'soft_pill',
      },
      effects: {
        enableGlassmorphism: true,
      },
    },
  },
];

export const DEFAULT_THEME: ThemeConfig = THEME_PRESETS[0].theme;

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function isValidHexColor(hex: string): boolean {
  return HEX_COLOR_REGEX.test(hex.trim());
}

function channelRelativeLuminance(channel8Bit: number): number {
  const srgb = channel8Bit / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function getRelativeLuminance(hex: string): number {
  const clean = hex.trim().slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (
    0.2126 * channelRelativeLuminance(r) +
    0.7152 * channelRelativeLuminance(g) +
    0.0722 * channelRelativeLuminance(b)
  );
}

export function calculateContrastRatio(hexA: string, hexB: string): number {
  if (!isValidHexColor(hexA) || !isValidHexColor(hexB)) return 1;
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function pickReadableTextColor(bgHex: string): '#FFFFFF' | '#0A0A0B' {
  if (!isValidHexColor(bgHex)) return '#FFFFFF';
  const contrastWhite = calculateContrastRatio(bgHex, '#FFFFFF');
  const contrastDark = calculateContrastRatio(bgHex, '#0A0A0B');
  return contrastWhite >= contrastDark ? '#FFFFFF' : '#0A0A0B';
}

export function mergeThemeWithDefaults(theme?: ThemeConfig | null): ThemeConfig {
  if (!theme) return DEFAULT_THEME;
  return {
    presetId: theme.presetId ?? DEFAULT_THEME.presetId,
    colors: {
      ...DEFAULT_THEME.colors,
      ...(theme.colors ?? {}),
    },
    typography: {
      ...DEFAULT_THEME.typography,
      ...(theme.typography ?? {}),
    },
    components: {
      ...DEFAULT_THEME.components,
      ...(theme.components ?? {}),
    },
    effects: {
      enableGlassmorphism:
        theme.effects?.enableGlassmorphism ??
        DEFAULT_THEME.effects?.enableGlassmorphism ??
        true,
    },
    ...(theme.colorSchemes !== undefined ? { colorSchemes: theme.colorSchemes } : {}),
    ...(theme.shape !== undefined ? { shape: theme.shape } : {}),
    ...(theme.density !== undefined ? { density: theme.density } : {}),
    ...(theme.motionPreset !== undefined ? { motionPreset: theme.motionPreset } : {}),
    ...(theme.productCard !== undefined ? { productCard: theme.productCard } : {}),
    ...(theme.atoms !== undefined ? { atoms: theme.atoms } : {}),
  };
}
