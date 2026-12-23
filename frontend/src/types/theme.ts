export type CardStyle =
  | 'flat_minimal'
  | 'clean_bordered'
  | 'soft_shadow'
  | 'frosted_glass'
  | 'editorial_overlay';

export type ButtonVariant =
  | 'solid_sharp'
  | 'solid_rounded'
  | 'pill_filled'
  | 'outline_minimal'
  | 'glass_button';

export type HoverEffect = 'none' | 'lift' | 'glow';

export type ImageRatio = '1:1' | '4:5' | '4:3' | '2:3';

export type KnownFontFamilyId =
  | 'Inter'
  | 'Plus Jakarta Sans'
  | 'Playfair Display'
  | 'Space Grotesk'
  | 'DM Sans';

export type FontFamilyId = KnownFontFamilyId | (string & {});

export interface ThemeColors {
  background: string;
  surface: string;
  primary: string;
  onPrimary: string;
  secondary: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
}

export interface ThemeTypography {
  headingFont: FontFamilyId;
  bodyFont: FontFamilyId;
}

export interface ThemeComponents {
  cardStyle: CardStyle;
  cardRadius: number;
  cardImageRatio: ImageRatio;
  buttonVariant: ButtonVariant;
  buttonHoverEffect: HoverEffect;
  borderWidth: 0 | 1 | 2;
}

export interface ThemeTokens {
  presetId: string;
  colors: ThemeColors;
  typography: ThemeTypography;
  components: ThemeComponents;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  tokens: ThemeTokens;
}

export interface FontPairing {
  id: string;
  heading: FontFamilyId;
  body: FontFamilyId;
  note: string;
}
