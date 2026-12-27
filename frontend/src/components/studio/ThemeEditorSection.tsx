import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MoveRight,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Wand2,
} from 'lucide-react';
import { studioAssetsApi, type FontCatalogItem } from '@/api/studioAssetsApi';
import { DividerPickerField } from '@/components/studio/builder/StudioAssetPickers';
import { ensureGoogleFontLoaded, loadThemeFonts } from '@/lib/googleFontLoader';
import { resolveThemeColorSchemes } from '@/lib/colorSchemes';
import { contrastRatio } from '@/lib/color';
import { BRAND_STYLE_PRESETS, applyBrandStylePreset } from '@/lib/stylePresets';
import {
  ALLOWED_BADGE_STYLES,
  ALLOWED_BUTTON_VARIANTS,
  ALLOWED_CARD_RADII,
  ALLOWED_CARD_STYLES,
  ALLOWED_IMAGE_RATIOS,
  ALLOWED_THEME_FONTS,
  CURATED_FONT_PAIRINGS,
  THEME_PRESETS,
  calculateContrastRatio,
  mergeThemeWithDefaults,
  pickReadableTextColor,
} from '@/lib/themeTokens';
import { cn } from '@/lib/cn';
import { tr } from '@/i18n/useTranslation';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ColorField, Switch } from '@/components/ui/Controls';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import type { Locale } from '@/i18n/types';
import type {
  ProductCardArchitecture,
  ThemeAtomsConfig,
  ThemeBadgeStyle,
  ThemeButtonVariant,
  ThemeCardRadius,
  ThemeCardStyle,
  ThemeColorsConfig,
  ThemeConfig,
  ThemeImageRatio,
} from '@/types/api';

interface ThemeEditorSectionProps {
  theme?: ThemeConfig | null;
  onChange: (next: ThemeConfig) => void;
  locale: Locale;
}

const PREVIEW_FONT_LINK_ID = 'hps-studio-theme-preview-fonts';

const COLOR_FIELDS: {
  key: keyof ThemeColorsConfig;
  labelAz: string;
  labelEn: string;
  labelRu: string;
  hintAz: string;
  hintEn: string;
  hintRu: string;
}[] = [
  {
    key: 'background',
    labelAz: 'Səhifə Fonu',
    labelEn: 'Page Background',
    labelRu: 'Фон страницы',
    hintAz: 'Əsas vitrin fonu',
    hintEn: 'Storefront canvas',
    hintRu: 'Основной фон витрины',
  },
  {
    key: 'surface',
    labelAz: 'Kart Səthi',
    labelEn: 'Card Surface',
    labelRu: 'Поверхность карточек',
    hintAz: 'Məhsul kartları və panellər',
    hintEn: 'Product cards & panels',
    hintRu: 'Карточки товаров и панели',
  },
  {
    key: 'primary',
    labelAz: 'Əsas Rəng (Primary)',
    labelEn: 'Primary Brand',
    labelRu: 'Основной цвет (Primary)',
    hintAz: 'Əsas düymələr və aktiv hallar',
    hintEn: 'Primary buttons & active states',
    hintRu: 'Основные кнопки и активные элементы',
  },
  {
    key: 'onPrimary',
    labelAz: 'Düymə Mətni (On Primary)',
    labelEn: 'On Primary Text',
    labelRu: 'Текст на кнопке (On Primary)',
    hintAz: 'Əsas düymə üzərindəki yazı',
    hintEn: 'Label color on primary buttons',
    hintRu: 'Цвет текста на основных кнопках',
  },
  {
    key: 'accent',
    labelAz: 'Vurğu Rəngi (Accent)',
    labelEn: 'Accent Highlight',
    labelRu: 'Акцентный цвет (Accent)',
    hintAz: 'Nişanlar, linklər və vurğular',
    hintEn: 'Badges, links & highlights',
    hintRu: 'Бейджи, ссылки и акценты',
  },
  {
    key: 'textPrimary',
    labelAz: 'Əsas Mətn',
    labelEn: 'Primary Text',
    labelRu: 'Основной текст',
    hintAz: 'Başlıqlar və əsas yazılar',
    hintEn: 'Headings & main copy',
    hintRu: 'Заголовки и основной текст',
  },
  {
    key: 'textSecondary',
    labelAz: 'Köməkçi Mətn',
    labelEn: 'Secondary Text',
    labelRu: 'Вторичный текст',
    hintAz: 'Açıqlamalar və alt məlumatlar',
    hintEn: 'Captions & metadata',
    hintRu: 'Подписи и метаданные',
  },
  {
    key: 'border',
    labelAz: 'Sərhəd (Border)',
    labelEn: 'Border Line',
    labelRu: 'Границы (Border)',
    hintAz: 'Kart və input çərçivələri',
    hintEn: 'Card & input dividers',
    hintRu: 'Рамки карточек и полей',
  },
];

const CARD_STYLE_LABELS: Record<ThemeCardStyle, Record<Locale, string>> = {
  flat_minimal: { az: 'Düz Minimal', en: 'Flat Minimal', ru: 'Плоский минимализм' },
  clean_bordered: { az: 'Təmiz Çərçivəli', en: 'Clean Bordered', ru: 'Четкая рамка' },
  soft_shadow: { az: 'Yumşaq Kölgə', en: 'Soft Shadow', ru: 'Мягкая тень' },
  frosted_glass: { az: 'Buzlu Şüşə', en: 'Frosted Glass', ru: 'Матовое стекло' },
};

const CARD_RADIUS_LABELS: Record<ThemeCardRadius, Record<Locale, string>> = {
  sharp: { az: 'Kəskin (4px)', en: 'Sharp (4px)', ru: 'Острые (4px)' },
  soft: { az: 'Yumşaq (10px)', en: 'Soft (10px)', ru: 'Мягкие (10px)' },
  rounded: { az: 'Yuvarlaq (16px)', en: 'Rounded (16px)', ru: 'Скругленные (16px)' },
  pill: { az: 'Kapsul (24px)', en: 'Pill (24px)', ru: 'Капсула (24px)' },
};

const BUTTON_VARIANT_LABELS: Record<ThemeButtonVariant, Record<Locale, string>> = {
  solid_sharp: { az: 'Bütöv Kəskin', en: 'Solid Sharp', ru: 'Сплошная острая' },
  solid_rounded: { az: 'Bütöv Yuvarlaq', en: 'Solid Rounded', ru: 'Сплошная мягкая' },
  pill_filled: { az: 'Tam Kapsul', en: 'Pill Filled', ru: 'Капсула' },
  outline_minimal: { az: 'Minimal Çərçivə', en: 'Outline Minimal', ru: 'Контурная' },
};

const BADGE_STYLE_LABELS: Record<ThemeBadgeStyle, Record<Locale, string>> = {
  soft_pill: { az: 'Yumşaq Kapsul', en: 'Soft Pill', ru: 'Мягкая капсула' },
  solid_tag: { az: 'Bütöv Etiket', en: 'Solid Tag', ru: 'Сплошной тег' },
  outline_mono: { az: 'Mono Çərçivə', en: 'Outline Mono', ru: 'Контурный моно' },
};

const IMAGE_RATIO_LABELS: Record<ThemeImageRatio, Record<Locale, string>> = {
  '1:1': { az: '1:1 Kvadrat', en: '1:1 Square', ru: '1:1 Квадрат' },
  '4:5': { az: '4:5 Portret', en: '4:5 Portrait', ru: '4:5 Портрет' },
  '2:3': { az: '2:3 Editorial', en: '2:3 Editorial', ru: '2:3 Эдиториал' },
  '4:3': { az: '4:3 Landşaft', en: '4:3 Landscape', ru: '4:3 Альбом' },
};

const RADIUS_PX_MAP: Record<ThemeCardRadius, string> = {
  sharp: '4px',
  soft: '10px',
  rounded: '16px',
  pill: '24px',
};

const ASPECT_RATIO_MAP: Record<ThemeImageRatio, string> = {
  '1:1': '1 / 1',
  '4:5': '4 / 5',
  '2:3': '2 / 3',
  '4:3': '4 / 3',
};

const SCALE_RATIO_OPTIONS = [1.125, 1.2, 1.25, 1.333, 1.414] as const;
const FONT_WEIGHT_OPTIONS = [300, 400, 500, 600, 700, 800, 900] as const;
const SHADOW_PRESETS = ['none', 'soft', 'medium', 'hard'] as const;
const DENSITY_PRESETS = ['compact', 'default', 'airy', 'editorial'] as const;
const MOTION_PRESETS = ['none', 'subtle', 'smooth', 'energetic'] as const;

type TypographyRole = 'headingFont' | 'bodyFont' | 'labelFont';

export function ThemeEditorSection({
  theme,
  onChange,
  locale,
}: ThemeEditorSectionProps) {
  const resolved = useMemo(() => mergeThemeWithDefaults(theme), [theme]);
  const [fontRole, setFontRole] = useState<TypographyRole>('headingFont');
  const [fontSearch, setFontSearch] = useState('');
  const [azOnly, setAzOnly] = useState(true);
  const [activeSchemeId, setActiveSchemeId] = useState<string>('light');
  const [atomsOpen, setAtomsOpen] = useState(true);

  const colorSchemes = useMemo(() => resolveThemeColorSchemes(resolved), [resolved]);
  const activeScheme = useMemo(
    () => colorSchemes.find((s) => s.id === activeSchemeId) ?? colorSchemes[0],
    [colorSchemes, activeSchemeId],
  );

  const fontCatalogQuery = useQuery({
    queryKey: ['studio', 'fonts', fontSearch, azOnly],
    queryFn: () =>
      studioAssetsApi.getFontCatalog({
        search: fontSearch || undefined,
        azerbaijaniOnly: azOnly || undefined,
      }),
    staleTime: 1000 * 60 * 60,
  });

  const sampleLine = tr(
    locale,
    'Əla keyfiyyətli məhsullar — Ödənişsiz çatdırılma',
    'High-quality products — Free delivery',
    'Товары высокого качества — Бесплатная доставка',
  );

  useEffect(() => {
    loadThemeFonts(theme);
  }, [theme?.typography]);

  useEffect(() => {
    const families = ALLOWED_THEME_FONTS.map(
      (font) => `family=${encodeURIComponent(font)}:wght@400;500;600;700`,
    ).join('&');
    const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    let link = document.getElementById(PREVIEW_FONT_LINK_ID) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = PREVIEW_FONT_LINK_ID;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.href !== href) {
      link.href = href;
    }
  }, []);

  const contrastChecks = useMemo(() => {
    const primaryPair = calculateContrastRatio(
      resolved.colors.onPrimary,
      resolved.colors.primary,
    );
    const bgPair = calculateContrastRatio(
      resolved.colors.textPrimary,
      resolved.colors.background,
    );
    const surfacePair = calculateContrastRatio(
      resolved.colors.textPrimary,
      resolved.colors.surface,
    );
    return [
      {
        id: 'primary',
        label: tr(locale, 'Düymə Mətni / Əsas Rəng', 'Button Text / Primary', 'Текст кнопки / Основной'),
        tokens: 'onPrimary / primary',
        fg: resolved.colors.onPrimary,
        bg: resolved.colors.primary,
        ratio: primaryPair,
        pass: primaryPair >= 4.5,
      },
      {
        id: 'background',
        label: tr(locale, 'Əsas Mətn / Səhifə Fonu', 'Primary Text / Background', 'Основной текст / Фон'),
        tokens: 'textPrimary / background',
        fg: resolved.colors.textPrimary,
        bg: resolved.colors.background,
        ratio: bgPair,
        pass: bgPair >= 4.5,
      },
      {
        id: 'surface',
        label: tr(locale, 'Əsas Mətn / Kart Səthi', 'Primary Text / Surface', 'Основной текст / Карточка'),
        tokens: 'textPrimary / surface',
        fg: resolved.colors.textPrimary,
        bg: resolved.colors.surface,
        ratio: surfacePair,
        pass: surfacePair >= 4.5,
      },
    ];
  }, [resolved.colors, locale]);

  const hasContrastIssue = contrastChecks.some((c) => !c.pass);

  function updateColors(patch: Partial<ThemeColorsConfig>) {
    const nextColors: ThemeColorsConfig = {
      ...resolved.colors,
      ...patch,
    };

    if (patch.primary !== undefined && patch.onPrimary === undefined) {
      nextColors.onPrimary = pickReadableTextColor(nextColors.primary);
    }

    if ((patch.background !== undefined || patch.surface !== undefined) && patch.textPrimary === undefined) {
      if (
        calculateContrastRatio(nextColors.textPrimary, nextColors.surface) < 4.5 ||
        calculateContrastRatio(nextColors.textPrimary, nextColors.background) < 4.5
      ) {
        const candidateSurfaceText = pickReadableTextColor(nextColors.surface);
        if (calculateContrastRatio(candidateSurfaceText, nextColors.background) >= 4.5) {
          nextColors.textPrimary = candidateSurfaceText;
        } else {
          nextColors.textPrimary = pickReadableTextColor(nextColors.background);
        }
      }
    }

    onChange({
      ...resolved,
      presetId: 'custom',
      colors: nextColors,
    });
  }

  function handleAutoFixContrast() {
    const fixedOnPrimary = pickReadableTextColor(resolved.colors.primary);
    let nextBackground = resolved.colors.background;
    let nextSurface = resolved.colors.surface;
    let fixedTextPrimary = pickReadableTextColor(nextSurface);

    if (calculateContrastRatio(fixedTextPrimary, nextBackground) < 4.5) {
      const altText = pickReadableTextColor(nextBackground);
      if (calculateContrastRatio(altText, nextSurface) >= 4.5) {
        fixedTextPrimary = altText;
      } else {
        fixedTextPrimary = '#0A0A0B';
        nextBackground = '#F4F4F6';
        nextSurface = '#FFFFFF';
      }
    }

    onChange({
      ...resolved,
      presetId: 'custom',
      colors: {
        ...resolved.colors,
        background: nextBackground,
        surface: nextSurface,
        onPrimary: fixedOnPrimary,
        textPrimary: fixedTextPrimary,
      },
    });
  }

  function handleApplyPreset(presetTheme: ThemeConfig) {
    onChange(structuredClone(presetTheme));
  }

  const productCard = resolved.productCard ?? {
    architecture: 'tech_spec_card' as ProductCardArchitecture,
    imageFit: 'cover' as const,
    imagePaddingPx: 0,
    hoverEffect: 'zoom' as const,
    textAlign: 'left' as const,
    titleMaxLines: 2,
    showSwatches: false,
    showQuickAdd: true,
    showRating: false,
    showCompareAtPrice: true,
    showDiscountBadge: true,
    showNewBadge: true,
    showLowStockBadge: false,
    badgePosition: 'top_left' as const,
    desktopColumns: 4,
    mobileColumns: 2,
    gridGapPx: 16,
    showInstallmentBadge: false,
    installmentMonths: 12,
    showFreeShippingBadge: false,
    freeShippingThreshold: null as number | null,
    showQuickView: true,
    showKeySpecs: false,
    showStockBadge: false,
  };

  function updateProductCard(patch: Partial<NonNullable<ThemeConfig['productCard']>>) {
    onChange({
      ...resolved,
      presetId: 'custom',
      productCard: {
        ...productCard,
        ...patch,
      },
    });
  }

  function handleApplyFontPairing(headingFont: string, bodyFont: string, monoFont: string) {
    ensureGoogleFontLoaded(headingFont);
    ensureGoogleFontLoaded(bodyFont);
    ensureGoogleFontLoaded(monoFont);
    onChange({
      ...resolved,
      presetId: 'custom',
      typography: {
        ...resolved.typography,
        headingFont,
        bodyFont,
        monoFont,
      },
    });
  }

  function updateTypography(patch: Partial<ThemeConfig['typography']>) {
    onChange({
      ...resolved,
      presetId: 'custom',
      typography: {
        ...resolved.typography,
        ...patch,
      },
    });
  }

  function updateShape(patch: Partial<NonNullable<ThemeConfig['shape']>>) {
    const currentShape = resolved.shape ?? {};
    onChange({
      ...resolved,
      presetId: 'custom',
      shape: {
        ...currentShape,
        ...patch,
      },
    });
  }

  function updateAtoms(patch: Partial<ThemeAtomsConfig>) {
    onChange({
      ...resolved,
      presetId: 'custom',
      atoms: {
        ...(resolved.atoms ?? {}),
        ...patch,
      },
    });
  }

  function updateScheme(schemeId: string, patch: Partial<(typeof colorSchemes)[number]>) {
    const nextSchemes = colorSchemes.map((scheme) => {
      if (scheme.id !== schemeId) return scheme;
      const merged = { ...scheme, ...patch };
      if (patch.primary !== undefined && patch.onPrimary === undefined) {
        merged.onPrimary = pickReadableTextColor(merged.primary);
      }
      return merged;
    });
    onChange({
      ...resolved,
      presetId: 'custom',
      colorSchemes: nextSchemes,
    });
  }

  function handleAddScheme() {
    if (colorSchemes.length >= 12) return;
    const idx = colorSchemes.length + 1;
    const id = `custom-${Date.now().toString(36)}`;
    const nextScheme = {
      id,
      name: tr(locale, `Sxem ${idx}`, `Scheme ${idx}`, `Схема ${idx}`),
      background: resolved.colors.background,
      surface: resolved.colors.surface,
      textPrimary: resolved.colors.textPrimary,
      textSecondary: resolved.colors.textSecondary,
      primary: resolved.colors.primary,
      onPrimary: pickReadableTextColor(resolved.colors.primary),
      accent: resolved.colors.accent,
      border: resolved.colors.border,
    };
    onChange({
      ...resolved,
      presetId: 'custom',
      colorSchemes: [...colorSchemes, nextScheme],
    });
    setActiveSchemeId(id);
  }

  function handleRemoveScheme(schemeId: string) {
    if (colorSchemes.length <= 1) return;
    const nextSchemes = colorSchemes.filter((s) => s.id !== schemeId);
    onChange({
      ...resolved,
      presetId: 'custom',
      colorSchemes: nextSchemes,
    });
    setActiveSchemeId(nextSchemes[0]?.id ?? 'light');
  }

  const glassOn = resolved.effects?.enableGlassmorphism ?? true;
  const labelFontFamily = resolved.typography.labelFont || resolved.typography.bodyFont;
  const baseSizePx = resolved.typography.baseSizePx ?? 16;
  const scaleRatio = resolved.typography.scaleRatio ?? 1.25;
  const headingWeight = resolved.typography.headingWeight ?? 700;
  const bodyWeight = resolved.typography.bodyWeight ?? 400;
  const labelWeight = resolved.typography.labelWeight ?? 600;
  const headingLetterSpacingEm = resolved.typography.headingLetterSpacingEm ?? -0.02;
  const labelLetterSpacingEm = resolved.typography.labelLetterSpacingEm ?? 0.02;
  const headingTextTransform = resolved.typography.headingTextTransform ?? 'none';
  const labelTextTransform = resolved.typography.labelTextTransform ?? 'none';
  const cardRadiusPx =
    resolved.shape?.cardRadiusPx !== undefined
      ? `${resolved.shape.cardRadiusPx}px`
      : RADIUS_PX_MAP[resolved.components.cardRadius];
  const buttonRadiusPx =
    resolved.shape?.buttonRadiusPx !== undefined
      ? `${resolved.shape.buttonRadiusPx}px`
      : resolved.components.buttonVariant === 'solid_sharp'
        ? '4px'
        : resolved.components.buttonVariant === 'pill_filled'
          ? '9999px'
          : '10px';
  const inputRadiusPx = resolved.shape?.inputRadiusPx ?? 10;
  const badgeRadiusPx = resolved.shape?.badgeRadiusPx ?? 999;
  const borderWidthPx = resolved.shape?.borderWidthPx ?? 1;
  const shadowPreset = resolved.shape?.shadowPreset ?? 'soft';
  const densityPreset = resolved.density ?? 'default';
  const motionPreset = resolved.motionPreset ?? 'smooth';
  const cardAspectRatio = ASPECT_RATIO_MAP[resolved.components.cardImageRatio];
  const [ratioW, ratioH] = cardAspectRatio.split('/').map((part) => Number(part.trim()));
  const imageBoxMaxWidth =
    ratioW > 0 && ratioH > 0 ? `${Math.round((185 * ratioW) / ratioH)}px` : '100%';

  const previewCardStyle = useMemo(() => {
    const style = resolved.components.cardStyle;
    const base: React.CSSProperties = {
      borderRadius: cardRadiusPx,
      backgroundColor: resolved.colors.surface,
      border: `1px solid ${resolved.colors.border}`,
    };
    if (style === 'flat_minimal') {
      return {
        ...base,
        border: '1px solid transparent',
        boxShadow: 'none',
      };
    }
    if (style === 'soft_shadow') {
      return {
        ...base,
        border: `1px solid ${resolved.colors.border}`,
        boxShadow: '0 14px 32px -12px rgba(15, 23, 42, 0.16)',
      };
    }
    if (style === 'frosted_glass' && glassOn) {
      return {
        ...base,
        backgroundColor: `${resolved.colors.surface}CC`,
        backdropFilter: 'blur(12px)',
        boxShadow: '0 10px 26px -10px rgba(15, 23, 42, 0.12)',
      };
    }
    return base;
  }, [resolved.components.cardStyle, resolved.colors, cardRadiusPx, glassOn]);

  const previewButtonStyle = useMemo((): React.CSSProperties => {
    const variant = resolved.components.buttonVariant;
    if (variant === 'outline_minimal') {
      return {
        borderRadius: buttonRadiusPx,
        backgroundColor: 'transparent',
        color: resolved.colors.primary,
        border: `1.5px solid ${resolved.colors.primary}`,
        fontFamily: `"${labelFontFamily}", sans-serif`,
        fontWeight: labelWeight,
        letterSpacing: `${labelLetterSpacingEm}em`,
        textTransform: labelTextTransform,
      };
    }
    return {
      borderRadius: buttonRadiusPx,
      backgroundColor: resolved.colors.primary,
      color: resolved.colors.onPrimary,
      border: `${borderWidthPx}px solid ${resolved.colors.primary}`,
      fontFamily: `"${labelFontFamily}", sans-serif`,
      fontWeight: labelWeight,
      letterSpacing: `${labelLetterSpacingEm}em`,
      textTransform: labelTextTransform,
    };
  }, [
    resolved.components.buttonVariant,
    resolved.colors,
    buttonRadiusPx,
    labelFontFamily,
    labelWeight,
    labelLetterSpacingEm,
    labelTextTransform,
    borderWidthPx,
  ]);

  const previewBadgeStyle = useMemo((): React.CSSProperties => {
    const style = resolved.components.badgeStyle;
    const radius = `${badgeRadiusPx}px`;
    if (style === 'solid_tag') {
      return {
        borderRadius: resolved.shape?.badgeRadiusPx !== undefined ? radius : '4px',
        backgroundColor: resolved.colors.accent,
        color: pickReadableTextColor(resolved.colors.accent),
        fontFamily: `"${labelFontFamily}", sans-serif`,
        fontWeight: labelWeight,
        letterSpacing: `${labelLetterSpacingEm}em`,
        textTransform: labelTextTransform,
      };
    }
    if (style === 'outline_mono') {
      return {
        borderRadius: resolved.shape?.badgeRadiusPx !== undefined ? radius : '4px',
        backgroundColor: 'transparent',
        color: resolved.colors.textPrimary,
        border: `${borderWidthPx}px solid ${resolved.colors.border}`,
        fontFamily: `"${resolved.typography.monoFont}", monospace`,
        letterSpacing: `${labelLetterSpacingEm}em`,
        textTransform: labelTextTransform,
      };
    }
    return {
      borderRadius: radius,
      backgroundColor: `${resolved.colors.accent}1A`,
      color: resolved.colors.accent,
      fontFamily: `"${labelFontFamily}", sans-serif`,
      fontWeight: labelWeight,
      letterSpacing: `${labelLetterSpacingEm}em`,
      textTransform: labelTextTransform,
    };
  }, [
    resolved.components.badgeStyle,
    resolved.colors,
    resolved.typography.monoFont,
    resolved.shape?.badgeRadiusPx,
    badgeRadiusPx,
    labelFontFamily,
    labelWeight,
    labelLetterSpacingEm,
    labelTextTransform,
    borderWidthPx,
  ]);

  return (
    <div
      className="studio-grid studio-grid--theme items-start"
      style={{ alignItems: 'start' }}
    >
      <div className="studio-col">
        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Sparkles size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>
                {tr(
                  locale,
                  '4 Brend Üslub Preseti',
                  '4 Brand Style Presets',
                  '4 пресета стиля бренда',
                )}
              </span>
            </span>
          }
          description={tr(
            locale,
            'Bloklara və məzmuna toxunmadan yalnız rəng, şrift, kart və forma sistemini 1 kliklə tətbiq edin.',
            'Apply colors, typography, cards, and shape tokens in 1 click without touching blocks or content.',
            'Примените цвета, типографику, карточки и форму в 1 клик без изменения блоков и контента.',
          )}
        >
          <PanelSection>
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}
            >
              {BRAND_STYLE_PRESETS.map((preset) => {
                const active = resolved.presetId === preset.id;
                const colors = preset.themePatch.colors;
                const headingFont = preset.themePatch.typography?.headingFont;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    className={cn(
                      'flex flex-col gap-2 p-3 rounded-xl border text-left transition-all',
                      active && 'ring-2 ring-[var(--blue-600)]',
                    )}
                    style={{
                      borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                      cursor: 'pointer',
                    }}
                    onClick={() => onChange(applyBrandStylePreset(resolved, preset))}
                  >
                    <div
                      className="flex items-center justify-between px-2.5 py-2 rounded-lg border"
                      style={{
                        background: colors?.background ?? 'var(--surface-2)',
                        borderColor: colors?.border ?? 'var(--border)',
                        color: colors?.textPrimary ?? 'var(--text)',
                      }}
                      aria-hidden
                    >
                      <span
                        className="text-[13px] font-bold"
                        style={{
                          fontFamily: headingFont ? `"${headingFont}", sans-serif` : undefined,
                        }}
                      >
                        Aa
                      </span>
                      <span
                        className="w-4 h-4 rounded-full border"
                        style={{
                          background: colors?.primary ?? 'var(--blue-600)',
                          borderColor: colors?.border ?? 'transparent',
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[13px] font-semibold truncate">
                        {preset.label[locale]}
                      </span>
                      {active ? (
                        <Check size={14} style={{ color: 'var(--blue-600)' }} aria-hidden />
                      ) : null}
                    </div>
                    <span className="text-[11px] leading-snug" style={{ color: 'var(--text-3)' }}>
                      {preset.description[locale]}
                    </span>
                  </button>
                );
              })}
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Palette size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>{tr(locale, 'Hazır Tema Şablonları', 'Curated Theme Presets', 'Готовые шаблоны тем')}</span>
            </span>
          }
          description={tr(
            locale,
            '1 kliklə WCAG kontrast yoxlamasından keçmiş rəng palitrası, şrift və komponent üslubunu tətbiq edin.',
            'Apply a complete WCAG-verified palette, font stack, and component style in one click.',
            'Примените готовую палитру с проверкой WCAG, шрифты и стиль компонентов в 1 клик.',
          )}
          actions={(() => {
            const matchedPreset = THEME_PRESETS.find((p) => p.id === resolved.presetId);
            return (
              <Badge tone="neutral">
                {matchedPreset
                  ? tr(locale, matchedPreset.nameAz, matchedPreset.nameEn, matchedPreset.nameRu)
                  : tr(locale, 'Fərdi Tema', 'Custom Theme', 'Своя тема')}
              </Badge>
            );
          })()}
        >
          <PanelSection>
            <div className="preset-grid">
              {THEME_PRESETS.map((preset) => {
                const active = resolved.presetId === preset.id;
                const paletteDots = [
                  preset.theme.colors.background,
                  preset.theme.colors.surface,
                  preset.theme.colors.primary,
                  preset.theme.colors.accent,
                  preset.theme.colors.textPrimary,
                ];
                return (
                  <div
                    key={preset.id}
                    className={cn('preset', active && 'is-selected')}
                    style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
                  >
                    <div
                      className="preset__sample"
                      style={{
                        background: preset.theme.colors.background,
                        color: preset.theme.colors.textPrimary,
                      }}
                      aria-hidden
                    >
                      <span
                        className="preset__sample-title"
                        style={{ fontFamily: `"${preset.theme.typography.headingFont}", sans-serif` }}
                      >
                        {tr(locale, 'Aa Əə', 'Aa Bb', 'Аа Бб')}
                      </span>
                      <span
                        className="preset__sample-btn"
                        style={{
                          background: preset.theme.colors.primary,
                          color: preset.theme.colors.onPrimary,
                          fontFamily: `"${preset.theme.typography.bodyFont}", sans-serif`,
                        }}
                      >
                        {tr(locale, 'Səbətə at', 'Add', 'В корзину')}
                      </span>
                    </div>
                    <div
                      className="preset__body"
                      style={{ display: 'flex', flexDirection: 'column', flex: 1 }}
                    >
                      <h3 className="preset__name">
                        {tr(locale, preset.nameAz, preset.nameEn, preset.nameRu)}
                      </h3>
                      <p className="preset__desc">
                        {tr(locale, preset.descriptionAz, preset.descriptionEn, preset.descriptionRu)}
                      </p>
                      <p className="preset__font">
                        {preset.theme.typography.headingFont}
                        {preset.theme.typography.bodyFont !== preset.theme.typography.headingFont
                          ? ` + ${preset.theme.typography.bodyFont}`
                          : ''}
                      </p>
                      <div
                        style={{
                          marginTop: 'auto',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <div className="preset__swatches" aria-label={tr(locale, 'Palitra', 'Palette', 'Палитра')}>
                          {paletteDots.map((hex, idx) => (
                            <span
                              key={`${preset.id}-${idx}`}
                              title={hex}
                              className="preset__swatch"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <Button
                          variant={active ? 'soft' : 'secondary'}
                          size="sm"
                          block
                          leadingIcon={active ? <Check size={15} /> : undefined}
                          aria-pressed={active}
                          className="preset__action"
                          onClick={() => handleApplyPreset(preset.theme)}
                        >
                          {active
                            ? tr(locale, 'Seçilib', 'Selected', 'Выбрано')
                            : tr(locale, 'İstifadə et', 'Use Preset', 'Применить')}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {resolved.presetId === 'custom' && (
              <p className="custom-note">
                {tr(
                  locale,
                  'Hazır temaya əsaslanan fərdi dəyişiklikləriniz var.',
                  'You have custom overrides layered on top of the preset.',
                  'У вас есть индивидуальные изменения поверх базового пресета.',
                )}
              </p>
            )}
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <ShieldCheck size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>{tr(locale, 'Rəng Palitrası & WCAG Kontrast', 'Color Palette & WCAG Contrast', 'Цветовая палитра и контраст WCAG')}</span>
            </span>
          }
          description={tr(
            locale,
            'Dərc etməzdən əvvəl bütün əsas mətn/fon cütlükləri WCAG AA (≥ 4.5:1) tələbinə cavab verməlidir.',
            'Every foreground/background pair must meet WCAG AA (≥ 4.5:1) to pass publication.',
            'Перед публикацией каждая пара текста и фона должна соответствовать WCAG AA (≥ 4.5:1).',
          )}
          actions={
            <Button
              variant={hasContrastIssue ? 'primary' : 'secondary'}
              size="sm"
              leadingIcon={<Wand2 size={15} />}
              onClick={handleAutoFixContrast}
            >
              {tr(locale, 'Avtomatik Kontrast Düzəlt', 'Auto-fix Contrast', 'Исправить контраст')}
            </Button>
          }
        >
          <PanelSection title={tr(locale, 'WCAG AA Kontrast Yoxlaması', 'WCAG AA Contrast Readout', 'Проверка контраста WCAG AA')}>
            <div className="contrast-grid" style={{ padding: 0 }}>
              {contrastChecks.map((check) => (
                <div
                  key={check.id}
                  className={cn('contrast-item', !check.pass && 'is-failing')}
                >
                  <div className="contrast-item__row">
                    <Badge
                      tone={check.pass ? 'success' : 'danger'}
                      icon={
                        check.pass ? (
                          <CheckCircle2 size={13} />
                        ) : (
                          <AlertTriangle size={13} />
                        )
                      }
                    >
                      <span className="tabular">
                        {check.pass
                          ? tr(locale, 'KEÇDİ', 'PASS', 'OK')
                          : tr(locale, 'KEÇMƏDİ', 'FAIL', 'ОШИБКА')}{' '}
                        {check.ratio.toFixed(2)}:1
                      </span>
                    </Badge>
                    <span
                      className="contrast-item__sample"
                      style={{ backgroundColor: check.bg, color: check.fg }}
                    >
                      Aa
                    </span>
                  </div>
                  <div className="contrast-item__label">{check.label}</div>
                  <div className="font-mono text-[11px]" style={{ color: 'var(--text-3)' }}>
                    {check.tokens}
                  </div>
                </div>
              ))}
            </div>
          </PanelSection>

          <PanelSection title={tr(locale, 'Tema Rəngləri', 'Theme Colors', 'Цвета темы')}>
            <div className="color-grid">
              {COLOR_FIELDS.map((field) => (
                <ColorField
                  key={field.key}
                  label={tr(locale, field.labelAz, field.labelEn, field.labelRu)}
                  hint={tr(locale, field.hintAz, field.hintEn, field.hintRu)}
                  value={resolved.colors[field.key]}
                  onChange={(hex) => updateColors({ [field.key]: hex })}
                />
              ))}
            </div>
          </PanelSection>

          <PanelSection
            title={tr(
              locale,
              `Rəng Sxemləri (${colorSchemes.length}/12)`,
              `Color Schemes (${colorSchemes.length}/12)`,
              `Цветовые схемы (${colorSchemes.length}/12)`,
            )}
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-1.5" role="tablist">
                {colorSchemes.map((scheme) => {
                  const active = activeScheme?.id === scheme.id;
                  return (
                    <button
                      key={scheme.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={cn(
                        'inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[12px] font-medium transition-colors',
                        active && 'ring-2 ring-[var(--blue-600)]',
                      )}
                      style={{
                        borderColor: 'var(--border)',
                        background: scheme.background,
                        color: scheme.textPrimary,
                      }}
                      onClick={() => setActiveSchemeId(scheme.id)}
                    >
                      <span
                        className="w-3 h-3 rounded-full border shrink-0"
                        style={{ background: scheme.primary, borderColor: scheme.border }}
                      />
                      <span>{scheme.name}</span>
                    </button>
                  );
                })}
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={colorSchemes.length >= 12}
                  leadingIcon={<Plus size={14} />}
                  onClick={handleAddScheme}
                >
                  {tr(locale, 'Yeni sxem', 'New scheme', 'Новая схема')}
                </Button>
              </div>

              {activeScheme ? (() => {
                const bgRatio = contrastRatio(activeScheme.textPrimary, activeScheme.background);
                const btnRatio = contrastRatio(activeScheme.onPrimary, activeScheme.primary);
                const schemePass = bgRatio >= 4.5 && btnRatio >= 4.5;
                const isBuiltIn = ['light', 'light-alt', 'dark', 'accent'].includes(activeScheme.id);

                return (
                  <div
                    className="rounded-xl border p-3 flex flex-col gap-3"
                    style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                        <TextInput
                          value={activeScheme.name}
                          aria-label={tr(locale, 'Sxem adı', 'Scheme name', 'Название схемы')}
                          onChange={(e) =>
                            updateScheme(activeScheme.id, { name: e.target.value })
                          }
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={schemePass ? 'success' : 'danger'}>
                          <span className="tabular">
                            WCAG AA {bgRatio.toFixed(1)}:1 / {btnRatio.toFixed(1)}:1
                          </span>
                        </Badge>
                        {!isBuiltIn && colorSchemes.length > 1 ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            leadingIcon={<Trash2 size={14} />}
                            aria-label={tr(locale, 'Sxemi sil', 'Delete scheme', 'Удалить схему')}
                            onClick={() => handleRemoveScheme(activeScheme.id)}
                          />
                        ) : null}
                      </div>
                    </div>

                    <div className="color-grid">
                      <ColorField
                        label={tr(locale, 'Fon', 'Background', 'Фон')}
                        value={activeScheme.background}
                        onChange={(hex) => updateScheme(activeScheme.id, { background: hex })}
                      />
                      <ColorField
                        label={tr(locale, 'Səth', 'Surface', 'Поверхность')}
                        value={activeScheme.surface}
                        onChange={(hex) => updateScheme(activeScheme.id, { surface: hex })}
                      />
                      <ColorField
                        label={tr(locale, 'Mətn', 'Text', 'Текст')}
                        value={activeScheme.textPrimary}
                        onChange={(hex) => updateScheme(activeScheme.id, { textPrimary: hex })}
                      />
                      <ColorField
                        label={tr(locale, 'Əsas rəng', 'Primary', 'Основной')}
                        value={activeScheme.primary}
                        onChange={(hex) => updateScheme(activeScheme.id, { primary: hex })}
                      />
                      <ColorField
                        label={tr(locale, 'Sərhəd', 'Border', 'Граница')}
                        value={activeScheme.border}
                        onChange={(hex) => updateScheme(activeScheme.id, { border: hex })}
                      />
                    </div>
                  </div>
                );
              })() : null}
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Type size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>{tr(locale, 'Tipoqrafiya & Şrift Cütlükləri', 'Typography & Font Pairings', 'Типографика и пары шрифтов')}</span>
            </span>
          }
          description={tr(
            locale,
            'Azərbaycan əlifbasını tam dəstəkləyən seçilmiş şrift cütlüyü seçin.',
            'Choose a curated font pairing with full Latin, Cyrillic, and Azerbaijani glyph support.',
            'Выберите пару шрифтов с полной поддержкой латиницы, кириллицы и азербайджанского алфавита.',
          )}
        >
          <PanelSection title={tr(locale, 'Şrift Cütlükləri', 'Curated Pairings', 'Шрифтовые пары')}>
            <div
              className="font-list"
              role="radiogroup"
              aria-label={tr(locale, 'Şrift cütlüyü', 'Typography & Font Pairings', 'Шрифтовые пары')}
            >
              {CURATED_FONT_PAIRINGS.map((pairing) => {
                const active =
                  resolved.typography.headingFont === pairing.headingFont &&
                  resolved.typography.bodyFont === pairing.bodyFont;
                return (
                  <button
                    key={pairing.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={cn('font-option', active && 'is-selected')}
                    onClick={() =>
                      handleApplyFontPairing(
                        pairing.headingFont,
                        pairing.bodyFont,
                        pairing.monoFont,
                      )
                    }
                  >
                    <span
                      className="font-option__sample"
                      style={{ fontFamily: `"${pairing.headingFont}", sans-serif` }}
                    >
                      {tr(locale, 'Əa', 'Aa', 'Аа')}
                    </span>
                    <span className="font-option__text">
                      <span className="font-option__name">
                        {tr(locale, pairing.labelAz, pairing.labelEn, pairing.labelRu)}
                      </span>
                      <span
                        className="font-option__glyphs"
                        style={{ fontFamily: `"${pairing.bodyFont}", sans-serif` }}
                      >
                        {sampleLine}
                      </span>
                      <span className="font-option__note">
                        {pairing.headingFont} + {pairing.bodyFont}
                      </span>
                    </span>
                    {active && <Check size={18} className="font-option__check" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </PanelSection>

          <PanelSection title={tr(locale, 'Fərdi Şrift Seçimi', 'Custom Font Overrides', 'Свой выбор шрифтов')}>
            <div className="form-section__grid form-section__grid--3">
              {(
                [
                  {
                    key: 'headingFont',
                    label: tr(locale, 'Başlıq Şrifti', 'Heading Font', 'Шрифт заголовков'),
                  },
                  {
                    key: 'bodyFont',
                    label: tr(locale, 'Əsas Mətn Şrifti', 'Body Font', 'Основной шрифт'),
                  },
                  {
                    key: 'monoFont',
                    label: tr(locale, 'Mono / Qiymət Şrifti', 'Mono / Price Font', 'Моно / шрифт цен'),
                  },
                ] as const
              ).map((fontField) => (
                <Field key={fontField.key} label={fontField.label}>
                  {(id) => (
                    <Select
                      id={id}
                      value={resolved.typography[fontField.key]}
                      onChange={(e) => {
                        ensureGoogleFontLoaded(e.target.value);
                        updateTypography({ [fontField.key]: e.target.value });
                      }}
                      options={ALLOWED_THEME_FONTS.map((font) => ({
                        value: font,
                        label: font,
                      }))}
                    />
                  )}
                </Field>
              ))}
            </div>
          </PanelSection>

          <PanelSection
            title={tr(
              locale,
              'Google Fonts Seçici (3 rol)',
              'Google Fonts Picker (3 roles)',
              'Выбор Google Fonts (3 роли)',
            )}
          >
            <div className="flex flex-col gap-3">
              <Segmented<TypographyRole>
                size="sm"
                label={tr(locale, 'Şrift rolu', 'Font role', 'Роль шрифта')}
                value={fontRole}
                onChange={setFontRole}
                options={[
                  { value: 'headingFont', label: tr(locale, 'Başlıq', 'Heading', 'Заголовок') },
                  { value: 'bodyFont', label: tr(locale, 'Əsas mətn', 'Body', 'Основной текст') },
                  { value: 'labelFont', label: tr(locale, 'Etiket / Düymə', 'Label / Button', 'Метка / Кнопка') },
                ]}
              />

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[180px]">
                  <Search
                    size={14}
                    aria-hidden
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-3)',
                      pointerEvents: 'none',
                    }}
                  />
                  <TextInput
                    value={fontSearch}
                    placeholder={tr(locale, 'Şrift axtar...', 'Search fonts...', 'Поиск шрифтов...')}
                    style={{ paddingLeft: 32 }}
                    onChange={(e) => setFontSearch(e.target.value)}
                  />
                </div>
                <Switch
                  checked={azOnly}
                  onChange={setAzOnly}
                  label={tr(
                    locale,
                    'Azərbaycanca (ə, ğ, ş) dəstək',
                    'Azerbaijani (ə, ğ, ş) support',
                    'Поддержка азерб. (ə, ğ, ş)',
                  )}
                />
              </div>

              <div
                className="grid gap-1.5 max-h-[210px] overflow-y-auto p-1 rounded-lg border"
                style={{
                  borderColor: 'var(--border)',
                  background: 'var(--surface-2)',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
                }}
              >
                {(fontCatalogQuery.data ?? []).map((item: FontCatalogItem) => {
                  const currentFamily =
                    fontRole === 'labelFont' ? labelFontFamily : resolved.typography[fontRole];
                  const active = currentFamily === item.family;
                  return (
                    <button
                      key={item.family}
                      type="button"
                      className={cn(
                        'flex flex-col items-start gap-0.5 px-2.5 py-2 rounded-md border text-left transition-colors',
                        active && 'ring-2 ring-[var(--blue-600)]',
                      )}
                      style={{
                        borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                        background: 'var(--surface)',
                        color: 'var(--text)',
                      }}
                      onMouseEnter={() => ensureGoogleFontLoaded(item.family)}
                      onClick={() => {
                        ensureGoogleFontLoaded(item.family);
                        updateTypography({ [fontRole]: item.family });
                      }}
                    >
                      <span
                        className="text-[13px] font-semibold truncate w-full"
                        style={{ fontFamily: `"${item.family}", sans-serif` }}
                      >
                        {item.family}
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                        {item.category}
                      </span>
                    </button>
                  );
                })}
                {!fontCatalogQuery.isLoading && (fontCatalogQuery.data ?? []).length === 0 ? (
                  <span className="text-[12px] p-2" style={{ color: 'var(--text-3)' }}>
                    {tr(locale, 'Şrift tapılmadı', 'No fonts found', 'Шрифты не найдены')}
                  </span>
                ) : null}
              </div>
            </div>
          </PanelSection>

          <PanelSection
            title={tr(
              locale,
              'Tipoqrafiya Tokenləri',
              'Typography Tokens',
              'Токены типографики',
            )}
          >
            <div className="form-section__grid form-section__grid--3">
              <Field label={`${tr(locale, 'Baza ölçü', 'Base size', 'Базовый размер')} (${baseSizePx}px)`}>
                {(id) => (
                  <input
                    id={id}
                    type="range"
                    min={14}
                    max={18}
                    step={1}
                    value={baseSizePx}
                    className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                    onChange={(e) => updateTypography({ baseSizePx: Number(e.target.value) })}
                  />
                )}
              </Field>

              <Field label={tr(locale, 'Ölçü nisbəti', 'Scale ratio', 'Коэффициент шкалы')}>
                {(id) => (
                  <Select
                    id={id}
                    value={String(scaleRatio)}
                    onChange={(e) => updateTypography({ scaleRatio: Number(e.target.value) })}
                    options={SCALE_RATIO_OPTIONS.map((ratio) => ({
                      value: String(ratio),
                      label: String(ratio),
                    }))}
                  />
                )}
              </Field>

              <Field label={tr(locale, 'Başlıq çəkisi', 'Heading weight', 'Толщина заголовка')}>
                {(id) => (
                  <Select
                    id={id}
                    value={String(headingWeight)}
                    onChange={(e) => updateTypography({ headingWeight: Number(e.target.value) })}
                    options={FONT_WEIGHT_OPTIONS.map((w) => ({
                      value: String(w),
                      label: String(w),
                    }))}
                  />
                )}
              </Field>

              <Field label={tr(locale, 'Əsas mətn çəkisi', 'Body weight', 'Толщина текста')}>
                {(id) => (
                  <Select
                    id={id}
                    value={String(bodyWeight)}
                    onChange={(e) => updateTypography({ bodyWeight: Number(e.target.value) })}
                    options={[300, 400, 500, 600, 700].map((w) => ({
                      value: String(w),
                      label: String(w),
                    }))}
                  />
                )}
              </Field>

              <Field label={tr(locale, 'Etiket çəkisi', 'Label weight', 'Толщина метки')}>
                {(id) => (
                  <Select
                    id={id}
                    value={String(labelWeight)}
                    onChange={(e) => updateTypography({ labelWeight: Number(e.target.value) })}
                    options={[400, 500, 600, 700, 800].map((w) => ({
                      value: String(w),
                      label: String(w),
                    }))}
                  />
                )}
              </Field>

              <Field
                label={`${tr(locale, 'Başlıq hərf aralığı', 'Heading tracking', 'Межбуквенный (заг.)')} (${headingLetterSpacingEm.toFixed(2)}em)`}
              >
                {(id) => (
                  <input
                    id={id}
                    type="range"
                    min={-0.04}
                    max={0.2}
                    step={0.01}
                    value={headingLetterSpacingEm}
                    className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                    onChange={(e) =>
                      updateTypography({ headingLetterSpacingEm: Number(e.target.value) })
                    }
                  />
                )}
              </Field>

              <Field
                label={`${tr(locale, 'Etiket hərf aralığı', 'Label tracking', 'Межбуквенный (метки)')} (${labelLetterSpacingEm.toFixed(2)}em)`}
              >
                {(id) => (
                  <input
                    id={id}
                    type="range"
                    min={-0.04}
                    max={0.2}
                    step={0.01}
                    value={labelLetterSpacingEm}
                    className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                    onChange={(e) =>
                      updateTypography({ labelLetterSpacingEm: Number(e.target.value) })
                    }
                  />
                )}
              </Field>
            </div>

            <div className="flex flex-wrap gap-6 pt-3">
              <Switch
                checked={headingTextTransform === 'uppercase'}
                onChange={(checked) =>
                  updateTypography({ headingTextTransform: checked ? 'uppercase' : 'none' })
                }
                label={tr(locale, 'Başlıqlar UPPERCASE', 'Headings UPPERCASE', 'Заголовки UPPERCASE')}
              />
              <Switch
                checked={labelTextTransform === 'uppercase'}
                onChange={(checked) =>
                  updateTypography({ labelTextTransform: checked ? 'uppercase' : 'none' })
                }
                label={tr(locale, 'Etiketlər UPPERCASE', 'Labels UPPERCASE', 'Метки UPPERCASE')}
              />
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>{tr(locale, 'Qlobal Komponent İdarəetməsi', 'Global Component Controls', 'Глобальные стили компонентов')}</span>
            </span>
          }
          description={tr(
            locale,
            'Kart səthini, küncləri, şəkil nisbətini, düymə formasını, nişanları və şüşə effektini tənzimləyin.',
            'Control card surfaces, corner radii, aspect ratios, buttons, badges, and glass effects.',
            'Настройте поверхность карточек, скругление углов, пропорции фото, кнопки, бейджи и эффект стекла.',
          )}
        >
          <PanelSection title={tr(locale, 'Kart Üslubu', 'Card Surface Style', 'Стиль карточек')}>
            <div
              className="style-options style-options--4"
              role="radiogroup"
              aria-label={tr(locale, 'Kart Üslubu', 'Card Surface Style', 'Стиль карточек')}
            >
              {ALLOWED_CARD_STYLES.map((style) => {
                const active = resolved.components.cardStyle === style;
                return (
                  <button
                    key={style}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={cn('style-option', active && 'is-selected')}
                    onClick={() =>
                      onChange({
                        ...resolved,
                        presetId: 'custom',
                        components: { ...resolved.components, cardStyle: style },
                      })
                    }
                  >
                    <span className={cn('style-option__card', `mini-card--${style}`)} aria-hidden>
                      <span className="mini-card__img" />
                      <span className="mini-card__line" />
                      <span className="mini-card__line mini-card__line--short" />
                    </span>
                    <span className="style-option__label">
                      {CARD_STYLE_LABELS[style][locale]}
                    </span>
                  </button>
                );
              })}
            </div>
          </PanelSection>

          <PanelSection>
            <div className="flex flex-col gap-4">
              <div className="field">
                <span className="field__label">
                  {tr(locale, 'Kart Künc Radiusu', 'Card Corner Radius', 'Скругление карточек')}
                </span>
                <Segmented<ThemeCardRadius>
                  size="sm"
                  label={tr(locale, 'Kart Künc Radiusu', 'Card Corner Radius', 'Скругление карточек')}
                  value={resolved.components.cardRadius}
                  onChange={(radius) =>
                    onChange({
                      ...resolved,
                      presetId: 'custom',
                      components: { ...resolved.components, cardRadius: radius },
                    })
                  }
                  options={ALLOWED_CARD_RADII.map((radius) => ({
                    value: radius,
                    label: CARD_RADIUS_LABELS[radius][locale],
                  }))}
                />
              </div>

              <div className="field">
                <span className="field__label">
                  {tr(locale, 'Məhsul Şəkli Nisbəti', 'Product Image Ratio', 'Пропорции фото товара')}
                </span>
                <Segmented<ThemeImageRatio>
                  size="sm"
                  label={tr(locale, 'Məhsul Şəkli Nisbəti', 'Product Image Ratio', 'Пропорции фото товара')}
                  value={resolved.components.cardImageRatio}
                  onChange={(ratio) =>
                    onChange({
                      ...resolved,
                      presetId: 'custom',
                      components: { ...resolved.components, cardImageRatio: ratio },
                    })
                  }
                  options={ALLOWED_IMAGE_RATIOS.map((ratio) => ({
                    value: ratio,
                    label: IMAGE_RATIO_LABELS[ratio][locale],
                  }))}
                />
              </div>
            </div>
          </PanelSection>

          <PanelSection title={tr(locale, 'Düymə Forması', 'Primary Button Variant', 'Стиль основной кнопки')}>
            <div
              className="button-options style-options--4"
              role="radiogroup"
              aria-label={tr(locale, 'Düymə Forması', 'Primary Button Variant', 'Стиль основной кнопки')}
            >
              {ALLOWED_BUTTON_VARIANTS.map((variant) => {
                const active = resolved.components.buttonVariant === variant;
                return (
                  <button
                    key={variant}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={cn('button-option', active && 'is-selected')}
                    onClick={() =>
                      onChange({
                        ...resolved,
                        presetId: 'custom',
                        components: { ...resolved.components, buttonVariant: variant },
                      })
                    }
                  >
                    <span className={cn('mini-btn', `mini-btn--${variant}`)} aria-hidden />
                    <span className="style-option__label">
                      {BUTTON_VARIANT_LABELS[variant][locale]}
                    </span>
                  </button>
                );
              })}
            </div>
          </PanelSection>

          <PanelSection title={tr(locale, 'Nişan (Badge) Üslubu', 'Badge Style', 'Стиль бейджей')}>
            <Segmented<ThemeBadgeStyle>
              size="sm"
              label={tr(locale, 'Nişan (Badge) Üslubu', 'Badge Style', 'Стиль бейджей')}
              value={resolved.components.badgeStyle}
              onChange={(badge) =>
                onChange({
                  ...resolved,
                  presetId: 'custom',
                  components: { ...resolved.components, badgeStyle: badge },
                })
              }
              options={ALLOWED_BADGE_STYLES.map((badge) => ({
                value: badge,
                label: BADGE_STYLE_LABELS[badge][locale],
              }))}
            />
          </PanelSection>

          <PanelSection>
            <Switch
              checked={glassOn}
              onChange={(checked) =>
                onChange({
                  ...resolved,
                  presetId: 'custom',
                  effects: {
                    enableGlassmorphism: checked,
                  },
                })
              }
              label={tr(
                locale,
                'Şüşə Effektini (Glassmorphism) Aktiv Et',
                'Enable Glassmorphism',
                'Включить эффект стекла (Glassmorphism)',
              )}
              description={tr(
                locale,
                'Vitrin başlıqlarına, panellərə və buzlu kartlara arxa plan bulanıqlığı əlavə edir.',
                'Applies backdrop blur on frosted storefront headers, drawers, and cards.',
                'Добавляет размытие фона для шапки витрины, панелей и матовых карточек.',
              )}
            />
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <ShoppingBag size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>
                {tr(
                  locale,
                  'Məhsul Kartı Konfiquratoru',
                  'Product Card Configurator',
                  'Конфигуратор карточки товара',
                )}
              </span>
            </span>
          }
          description={tr(
            locale,
            'Şəkil uyğunlaşması, hover effekti, mətn düzülüşü, grid sütunları və avtomatik nişanları tənzimləyin.',
            'Configure image fit, hover effect, text alignment, grid columns, and automatic badges.',
            'Настройте посадку фото, hover-эффект, выравнивание текста, сетку колонок и бейджи.',
          )}
        >
          <PanelSection
            title={tr(
              locale,
              'Məhsul Kartı Memarlığı',
              'Product Card Architecture',
              'Архитектура карточки товара',
            )}
          >
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))' }}
            >
              {(
                [
                  {
                    id: 'tech_spec_card' as ProductCardArchitecture,
                    labelAz: 'Texniki Kart',
                    labelEn: 'Tech Spec Card',
                    labelRu: 'Техническая карточка',
                    hintAz: 'Çərçivə, xüsusiyyət çipləri, taksit və stok',
                    hintEn: 'Bordered with specs, installment & stock',
                    hintRu: 'Рамка, характеристики, рассрочка и наличие',
                  },
                  {
                    id: 'editorial_poster' as ProductCardArchitecture,
                    labelAz: 'Editorial Poster',
                    labelEn: 'Editorial Poster',
                    labelRu: 'Эдиториал постер',
                    hintAz: '3:4 çərçivəsiz foto, mərkəzi mətn, hover CTA',
                    hintEn: 'Borderless 3:4 photo, centered text, hover CTA',
                    hintRu: 'Фото 3:4 без рамки, центр, hover-кнопка',
                  },
                  {
                    id: 'minimal_gallery' as ProductCardArchitecture,
                    labelAz: 'Minimal Qalereya',
                    labelEn: 'Minimal Gallery',
                    labelRu: 'Минимальная галерея',
                    hintAz: 'Təmiz kafel, tək sətirli ad və qiymət',
                    hintEn: 'Clean tile, single-line title & price',
                    hintRu: 'Чистая плитка, одна строка названия и цена',
                  },
                  {
                    id: 'compact_deal_tile' as ProductCardArchitecture,
                    labelAz: 'Kompakt Endirim',
                    labelEn: 'Compact Deal Tile',
                    labelRu: 'Компактная акция',
                    hintAz: 'Sıx boşluq, vurğulanan qiymət və endirim',
                    hintEn: 'Dense padding, bold discount & price',
                    hintRu: 'Плотный отступ, яркая скидка и цена',
                  },
                ] as const
              ).map((item) => {
                const active = (productCard.architecture ?? 'tech_spec_card') === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    className={cn(
                      'flex flex-col gap-2 p-2.5 rounded-xl border text-left transition-all',
                      active && 'ring-2 ring-[var(--blue-600)]',
                    )}
                    style={{
                      borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                      cursor: 'pointer',
                    }}
                    onClick={() => updateProductCard({ architecture: item.id })}
                  >
                    <div
                      aria-hidden="true"
                      className="w-full h-[92px] rounded-lg p-2 flex flex-col justify-between overflow-hidden"
                      style={{
                        background: 'var(--surface-2)',
                        border:
                          item.id === 'tech_spec_card' || item.id === 'compact_deal_tile'
                            ? '1px solid var(--border)'
                            : '1px dashed var(--border)',
                      }}
                    >
                      {item.id === 'tech_spec_card' ? (
                        <>
                          <div className="w-full h-[36px] rounded bg-[var(--border)] opacity-70" />
                          <div className="flex flex-col gap-1">
                            <div className="h-1.5 w-4/5 rounded bg-[var(--text-3)] opacity-60" />
                            <div className="flex gap-1">
                              <span className="h-2 w-6 rounded bg-[var(--border)]" />
                              <span className="h-2 w-8 rounded bg-[var(--border)]" />
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="h-2 w-9 rounded bg-[var(--text)] opacity-75" />
                              <span className="h-2 w-7 rounded bg-[var(--blue-600)] opacity-80" />
                            </div>
                            <div className="h-3 w-full rounded bg-[var(--blue-600)]" />
                          </div>
                        </>
                      ) : item.id === 'editorial_poster' ? (
                        <div className="flex flex-col items-center justify-between h-full">
                          <div className="w-[54px] h-[54px] bg-[var(--border)] opacity-75 flex items-end justify-center pb-1">
                            <span className="h-2 w-9 bg-[var(--text)] opacity-85" />
                          </div>
                          <div className="flex flex-col items-center gap-1 w-full">
                            <div className="h-1.5 w-3/5 rounded bg-[var(--text-3)] opacity-65" />
                            <div className="h-1.5 w-2/5 rounded bg-[var(--text)] opacity-80" />
                          </div>
                        </div>
                      ) : item.id === 'minimal_gallery' ? (
                        <>
                          <div className="w-full h-[54px] rounded bg-[var(--border)] opacity-70" />
                          <div className="flex items-center justify-between gap-1 pt-1">
                            <span className="h-1.5 w-3/5 rounded bg-[var(--text-3)] opacity-65" />
                            <span className="h-2 w-8 rounded bg-[var(--text)] opacity-80" />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="relative w-full h-[38px] rounded bg-[var(--border)] opacity-70">
                            <span
                              className="absolute top-1 left-1 h-2.5 w-7 rounded-sm"
                              style={{ background: '#dc2626' }}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <div className="h-1.5 w-full rounded bg-[var(--text-3)] opacity-65" />
                            <div className="h-2.5 w-12 rounded bg-[var(--blue-600)]" />
                            <div className="h-2.5 w-full rounded bg-[var(--text)] opacity-85" />
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[12px] font-semibold leading-tight">
                        {tr(locale, item.labelAz, item.labelEn, item.labelRu)}
                      </span>
                      {active ? (
                        <Check size={14} style={{ color: 'var(--blue-600)' }} aria-hidden />
                      ) : null}
                    </div>
                    <span className="text-[11px] leading-snug" style={{ color: 'var(--text-3)' }}>
                      {tr(locale, item.hintAz, item.hintEn, item.hintRu)}
                    </span>
                  </button>
                );
              })}
            </div>
          </PanelSection>

          <PanelSection title={tr(locale, 'Şəkil və Hover', 'Image & Hover', 'Изображение и Hover')}>
            <div className="form-section__grid form-section__grid--3">
              <Field label={tr(locale, 'Şəkil uyğunlaşması', 'Image fit', 'Посадка фото')}>
                {(id) => (
                  <Select
                    id={id}
                    value={productCard.imageFit ?? 'cover'}
                    onChange={(e) =>
                      updateProductCard({
                        imageFit: e.target.value as 'cover' | 'contain',
                      })
                    }
                    options={[
                      { value: 'cover', label: tr(locale, 'Cover (Doldur)', 'Cover', 'Cover (Заполнить)') },
                      { value: 'contain', label: tr(locale, 'Contain (Tam)', 'Contain', 'Contain (Целиком)') },
                    ]}
                  />
                )}
              </Field>

              <Field
                label={`${tr(locale, 'Daxili boşluq', 'Image padding', 'Внутренний отступ')} (${productCard.imagePaddingPx ?? 0}px)`}
              >
                {(id) => (
                  <input
                    id={id}
                    type="range"
                    min={0}
                    max={24}
                    step={2}
                    value={productCard.imagePaddingPx ?? 0}
                    className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                    onChange={(e) =>
                      updateProductCard({ imagePaddingPx: Number(e.target.value) })
                    }
                  />
                )}
              </Field>

              <Field label={tr(locale, 'Hover effekti', 'Hover effect', 'Эффект наведения')}>
                {(id) => (
                  <Select
                    id={id}
                    value={productCard.hoverEffect ?? 'zoom'}
                    onChange={(e) =>
                      updateProductCard({
                        hoverEffect: e.target.value as 'none' | 'second_image' | 'zoom',
                      })
                    }
                    options={[
                      { value: 'none', label: tr(locale, 'Yoxdur', 'None', 'Нет') },
                      { value: 'second_image', label: tr(locale, '2-ci şəkil', 'Second image', 'Второе фото') },
                      { value: 'zoom', label: tr(locale, 'Zoom (Yaxınlaşdır)', 'Zoom', 'Увеличение (Zoom)') },
                    ]}
                  />
                )}
              </Field>
            </div>
          </PanelSection>

          <PanelSection title={tr(locale, 'Mətn Düzülüşü', 'Text Alignment', 'Выравнивание текста')}>
            <div className="form-section__grid form-section__grid--2">
              <div className="field">
                <span className="field__label">
                  {tr(locale, 'Mətn düzülüşü', 'Text align', 'Выравнивание')}
                </span>
                <Segmented<'left' | 'center'>
                  size="sm"
                  label={tr(locale, 'Mətn düzülüşü', 'Text align', 'Выравнивание')}
                  value={productCard.textAlign ?? 'left'}
                  onChange={(val) => updateProductCard({ textAlign: val })}
                  options={[
                    { value: 'left', label: tr(locale, 'Sol', 'Left', 'Слева') },
                    { value: 'center', label: tr(locale, 'Mərkəz', 'Center', 'По центру') },
                  ]}
                />
              </div>

              <div className="field">
                <span className="field__label">
                  {tr(locale, 'Başlıq sətir limiti', 'Title line clamp', 'Лимит строк заголовка')}
                </span>
                <Segmented<string>
                  size="sm"
                  label={tr(locale, 'Başlıq sətir limiti', 'Title line clamp', 'Лимит строк заголовка')}
                  value={String(productCard.titleMaxLines ?? 2)}
                  onChange={(val) => updateProductCard({ titleMaxLines: Number(val) })}
                  options={[
                    { value: '1', label: '1' },
                    { value: '2', label: '2' },
                    { value: '3', label: '3' },
                  ]}
                />
              </div>
            </div>
          </PanelSection>

          <PanelSection title={tr(locale, 'Grid Sütunları', 'Grid Columns', 'Колонки сетки')}>
            <div className="form-section__grid form-section__grid--3">
              <Field
                label={`${tr(locale, 'Masaüstü', 'Desktop', 'Десктоп')} (${productCard.desktopColumns ?? 4})`}
              >
                {(id) => (
                  <input
                    id={id}
                    type="range"
                    min={2}
                    max={5}
                    step={1}
                    value={productCard.desktopColumns ?? 4}
                    className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                    onChange={(e) =>
                      updateProductCard({ desktopColumns: Number(e.target.value) })
                    }
                  />
                )}
              </Field>

              <Field label={tr(locale, 'Mobil', 'Mobile', 'Мобильный')}>
                {(id) => (
                  <Select
                    id={id}
                    value={String(productCard.mobileColumns ?? 2)}
                    onChange={(e) =>
                      updateProductCard({ mobileColumns: Number(e.target.value) })
                    }
                    options={[
                      { value: '1', label: '1' },
                      { value: '2', label: '2' },
                    ]}
                  />
                )}
              </Field>

              <Field
                label={`${tr(locale, 'Aralıq', 'Gap', 'Отступ')} (${productCard.gridGapPx ?? 16}px)`}
              >
                {(id) => (
                  <input
                    id={id}
                    type="range"
                    min={4}
                    max={32}
                    step={2}
                    value={productCard.gridGapPx ?? 16}
                    className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                    onChange={(e) =>
                      updateProductCard({ gridGapPx: Number(e.target.value) })
                    }
                  />
                )}
              </Field>
            </div>
          </PanelSection>

          <PanelSection title={tr(locale, 'Avtomatik Nişanlar', 'Automatic Badges', 'Автоматические бейджи')}>
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <Switch
                  checked={productCard.showDiscountBadge ?? true}
                  onChange={(checked) => updateProductCard({ showDiscountBadge: checked })}
                  label={tr(locale, 'Endirim %', 'Discount %', 'Скидка %')}
                />
                <Switch
                  checked={productCard.showNewBadge ?? true}
                  onChange={(checked) => updateProductCard({ showNewBadge: checked })}
                  label={tr(locale, 'Yeni', 'New', 'Новинка')}
                />
                <Switch
                  checked={productCard.showLowStockBadge ?? false}
                  onChange={(checked) => updateProductCard({ showLowStockBadge: checked })}
                  label={tr(locale, 'Az qalıb', 'Low stock', 'Мало на складе')}
                />
                <Switch
                  checked={productCard.showQuickAdd ?? true}
                  onChange={(checked) => updateProductCard({ showQuickAdd: checked })}
                  label={tr(locale, 'Sürətli əlavə et', 'Quick add', 'Быстрое добавление')}
                />
                <Switch
                  checked={productCard.showQuickView ?? true}
                  onChange={(checked) => updateProductCard({ showQuickView: checked })}
                  label={tr(locale, 'Sürətli baxış', 'Quick view', 'Быстрый просмотр')}
                />
                <Switch
                  checked={productCard.showInstallmentBadge ?? false}
                  onChange={(checked) => updateProductCard({ showInstallmentBadge: checked })}
                  label={tr(locale, 'Hissə-hissə ödəniş', 'Installment badge', 'Рассрочка')}
                />
                <Switch
                  checked={productCard.showFreeShippingBadge ?? false}
                  onChange={(checked) => updateProductCard({ showFreeShippingBadge: checked })}
                  label={tr(locale, 'Pulsuz çatdırılma nişanı', 'Free shipping badge', 'Бесплатная доставка')}
                />
                <Switch
                  checked={productCard.showKeySpecs ?? false}
                  onChange={(checked) => updateProductCard({ showKeySpecs: checked })}
                  label={tr(
                    locale,
                    'Kartda əsas atributları göstər',
                    'Show key specs on card',
                    'Показывать характеристики на карточке',
                  )}
                />
                <Switch
                  checked={productCard.showStockBadge ?? false}
                  onChange={(checked) => updateProductCard({ showStockBadge: checked })}
                  label={tr(
                    locale,
                    'Stok nişanını göstər',
                    'Show stock badge',
                    'Показывать наличие',
                  )}
                />
              </div>

              {productCard.showInstallmentBadge ? (
                <Field label={tr(locale, 'Hissə-hissə ay sayı', 'Installment months', 'Срок рассрочки (мес)')}>
                  {(id) => (
                    <select
                      id={id}
                      className="w-full h-9 px-3 rounded-md border text-sm bg-transparent"
                      value={String(productCard.installmentMonths ?? 12)}
                      onChange={(e) =>
                        updateProductCard({ installmentMonths: Number(e.target.value) })
                      }
                    >
                      {[3, 6, 12, 18, 24].map((m) => (
                        <option key={m} value={m}>
                          {m} {tr(locale, 'ay', 'months', 'мес')}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
              ) : null}

              {productCard.showFreeShippingBadge ? (
                <Field label={tr(locale, 'Pulsuz çatdırılma həddi (opsional)', 'Free shipping min amount', 'Порог бесплатной доставки')}>
                  {(id) => (
                    <input
                      id={id}
                      type="number"
                      min={0}
                      step={5}
                      className="w-full h-9 px-3 rounded-md border text-sm bg-transparent"
                      value={productCard.freeShippingThreshold ?? ''}
                      placeholder="0"
                      onChange={(e) =>
                        updateProductCard({
                          freeShippingThreshold:
                            e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                    />
                  )}
                </Field>
              ) : null}

              <Field label={tr(locale, 'Nişan mövqeyi', 'Badge position', 'Позиция бейджа')}>
                {(id) => (
                  <Select
                    id={id}
                    value={productCard.badgePosition ?? 'top_left'}
                    onChange={(e) =>
                      updateProductCard({
                        badgePosition: e.target.value as
                          | 'top_left'
                          | 'top_right'
                          | 'bottom_left'
                          | 'inline',
                      })
                    }
                    options={[
                      { value: 'top_left', label: tr(locale, 'Yuxarı sol', 'Top left', 'Сверху слева') },
                      { value: 'top_right', label: tr(locale, 'Yuxarı sağ', 'Top right', 'Сверху справа') },
                      { value: 'bottom_left', label: tr(locale, 'Aşağı sol', 'Bottom left', 'Снизу слева') },
                      { value: 'inline', label: tr(locale, 'Mətn içi (Inline)', 'Inline', 'В строке (Inline)') },
                    ]}
                  />
                )}
              </Field>
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Sparkles size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>
                {tr(
                  locale,
                  'Forma, Sıxlıq və Hərəkət',
                  'Shape, Density & Motion',
                  'Форма, плотность и движение',
                )}
              </span>
            </span>
          }
          description={tr(
            locale,
            'Künc radiuslarını, sərhəd qalınlığını, kölgəni, sıxlığı və animasiya tempini fərdi tənzimləyin.',
            'Fine-tune corner radii, border width, shadow depth, spacing density, and motion preset.',
            'Настройте скругления, толщину рамок, глубину теней, плотность и анимации.',
          )}
        >
          <PanelSection title={tr(locale, 'Künc Radiusları və Sərhəd', 'Corner Radii & Border', 'Скругления и рамки')}>
            <div className="form-section__grid form-section__grid--3">
              {(
                [
                  {
                    key: 'cardRadiusPx',
                    label: tr(locale, 'Kart', 'Card', 'Карточка'),
                    value: resolved.shape?.cardRadiusPx ?? 12,
                    max: 32,
                  },
                  {
                    key: 'buttonRadiusPx',
                    label: tr(locale, 'Düymə', 'Button', 'Кнопка'),
                    value: resolved.shape?.buttonRadiusPx ?? 10,
                    max: 99,
                  },
                  {
                    key: 'inputRadiusPx',
                    label: tr(locale, 'Input', 'Input', 'Поле ввода'),
                    value: inputRadiusPx,
                    max: 32,
                  },
                  {
                    key: 'badgeRadiusPx',
                    label: tr(locale, 'Nişan', 'Badge', 'Бейдж'),
                    value: badgeRadiusPx > 32 ? 32 : badgeRadiusPx,
                    max: 32,
                  },
                  {
                    key: 'borderWidthPx',
                    label: tr(locale, 'Sərhəd', 'Border', 'Рамка'),
                    value: borderWidthPx,
                    max: 4,
                  },
                ] as const
              ).map((item) => (
                <Field key={item.key} label={`${item.label} (${item.value}px)`}>
                  {(id) => (
                    <input
                      id={id}
                      type="range"
                      min={0}
                      max={item.max}
                      step={1}
                      value={item.value}
                      className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-2"
                      onChange={(e) => updateShape({ [item.key]: Number(e.target.value) })}
                    />
                  )}
                </Field>
              ))}
            </div>
          </PanelSection>

          <PanelSection title={tr(locale, 'Kölgə, Sıxlıq və Hərəkət', 'Shadow, Density & Motion', 'Тени, плотность и движение')}>
            <div className="flex flex-col gap-4">
              <div className="field">
                <span className="field__label">{tr(locale, 'Kölgə', 'Shadow', 'Тень')}</span>
                <Segmented<(typeof SHADOW_PRESETS)[number]>
                  size="sm"
                  label={tr(locale, 'Kölgə', 'Shadow', 'Тень')}
                  value={shadowPreset}
                  onChange={(next) => updateShape({ shadowPreset: next })}
                  options={[
                    { value: 'none', label: tr(locale, 'Yox', 'None', 'Нет') },
                    { value: 'soft', label: tr(locale, 'Yumşaq', 'Soft', 'Мягкая') },
                    { value: 'medium', label: tr(locale, 'Orta', 'Medium', 'Средняя') },
                    { value: 'hard', label: tr(locale, 'Sərt', 'Hard', 'Жёсткая') },
                  ]}
                />
              </div>

              <div className="field">
                <span className="field__label">{tr(locale, 'Sıxlıq', 'Density', 'Плотность')}</span>
                <Segmented<(typeof DENSITY_PRESETS)[number]>
                  size="sm"
                  label={tr(locale, 'Sıxlıq', 'Density', 'Плотность')}
                  value={densityPreset}
                  onChange={(next) => onChange({ ...resolved, presetId: 'custom', density: next })}
                  options={[
                    { value: 'compact', label: tr(locale, 'Kompakt', 'Compact', 'Компактная') },
                    { value: 'default', label: tr(locale, 'Standart', 'Default', 'Стандарт') },
                    { value: 'airy', label: tr(locale, 'Geniş', 'Airy', 'Воздушная') },
                    { value: 'editorial', label: tr(locale, 'Editorial', 'Editorial', 'Журнальная') },
                  ]}
                />
              </div>

              <div className="field">
                <span className="field__label">{tr(locale, 'Hərəkət', 'Motion', 'Движение')}</span>
                <Segmented<(typeof MOTION_PRESETS)[number]>
                  size="sm"
                  label={tr(locale, 'Hərəkət', 'Motion', 'Движение')}
                  value={motionPreset}
                  onChange={(next) => onChange({ ...resolved, presetId: 'custom', motionPreset: next })}
                  options={[
                    { value: 'none', label: tr(locale, 'Yox', 'None', 'Нет') },
                    { value: 'subtle', label: tr(locale, 'Zərif', 'Subtle', 'Тонкая') },
                    { value: 'smooth', label: tr(locale, 'Hamvar', 'Smooth', 'Плавная') },
                    { value: 'energetic', label: tr(locale, 'Dinamik', 'Energetic', 'Динамичная') },
                  ]}
                />
              </div>
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <button
              type="button"
              aria-expanded={atomsOpen}
              onClick={() => setAtomsOpen((prev) => !prev)}
              className="w-full inline-flex items-center justify-between gap-2 text-left bg-transparent border-0 p-0 cursor-pointer"
              style={{ color: 'var(--text)' }}
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
                <span>
                  {tr(
                    locale,
                    'Atomik Dizayn Sistemi',
                    'Atomic Design System',
                    'Атомарная дизайн-система',
                  )}
                </span>
              </span>
              <ChevronDown
                size={16}
                aria-hidden
                className={cn('transition-transform', atomsOpen && 'rotate-180')}
                style={{ color: 'var(--text-3)' }}
              />
            </button>
          }
          description={tr(
            locale,
            'Başlıq (Header), naviqasiya, bölmələr, karusellər, düymələr, nişanlar, qiymətlər, formlar, overlay-lər və footer daxil olmaqla bütün səhifə elementlərini incəliklə fərdiləşdirin.',
            'Fine-tune every page element including header, navigation, sections, carousels, buttons, badges, prices, forms, overlays, and footer.',
            'Тонко настраивайте все элементы страницы, включая шапку, навигацию, секции, карусели, кнопки, бейджи, цены, формы, оверлеи и футер.',
          )}
          actions={
            <Badge tone="neutral">
              {(() => {
                const a = resolved.atoms;
                const count = a
                  ? [
                      a.headerBorderStyle,
                      a.footerBorderStyle,
                      a.sectionSurfaceStyle,
                      a.dividerStyle,
                      a.dividerThicknessPx,
                      a.navLinkHoverStyle,
                      a.carouselArrowIcon,
                      a.carouselArrowShape,
                      a.carouselPagination,
                      a.buttonHoverEffect,
                      a.badgeShape,
                      a.priceStyle,
                      a.checkboxStyle,
                      a.inputStyle,
                      a.overlayBackdropStyle,
                    ].filter((v) => v != null).length
                  : 0;
                return count > 0
                  ? tr(locale, `${count} seçim aktiv`, `${count} active`, `${count} актив.`)
                  : tr(locale, 'Standart', 'Default', 'Стандарт');
              })()}
            </Badge>
          }
        >
          {atomsOpen ? (
            <>
              <PanelSection
                title={tr(
                  locale,
                  'Header, Footer & Bölmə Çərçivələri',
                  'Header, Footer & Section Frames',
                  'Рамки шапки, футера и секций',
                )}
              >
                <div className="flex flex-col gap-4">
                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Başlıq alt xətti', 'Header bottom line', 'Линия под шапкой')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'none', label: tr(locale, 'Yox', 'None', 'Нет') },
                          { id: 'hairline', label: tr(locale, 'İncə xətt', 'Thin', 'Тонкая') },
                          { id: 'solid', label: tr(locale, 'Bütöv', 'Solid', 'Сплошная') },
                          { id: 'dashed', label: tr(locale, 'Qırıq-qırıq', 'Dashed', 'Пунктир') },
                          { id: 'double', label: tr(locale, 'Cüt xətt', 'Double', 'Двойная') },
                          { id: 'gradient_glow', label: tr(locale, 'İşıqlı keçid', 'Glow', 'Свечение') },
                          { id: 'glass_shadow', label: tr(locale, 'Yumşaq kölgə', 'Soft drop', 'Мягкая тень') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.headerBorderStyle ?? 'hairline') === opt.id;
                        const lineStyle: React.CSSProperties =
                          opt.id === 'none'
                            ? { borderBottom: 'none' }
                            : opt.id === 'hairline'
                              ? { borderBottom: `1px solid ${resolved.colors.border}` }
                              : opt.id === 'solid'
                                ? { borderBottom: `2px solid ${resolved.colors.textPrimary}` }
                                : opt.id === 'dashed'
                                  ? { borderBottom: `2px dashed ${resolved.colors.border}` }
                                  : opt.id === 'double'
                                    ? { borderBottom: `4px double ${resolved.colors.border}` }
                                    : opt.id === 'gradient_glow'
                                      ? {
                                          height: '2px',
                                          background: `linear-gradient(90deg, transparent, ${resolved.colors.primary}, ${resolved.colors.accent}, transparent)`,
                                        }
                                      : {
                                          borderBottom: `1px solid ${resolved.colors.border}`,
                                          boxShadow: '0 4px 8px -2px rgba(15,23,42,0.22)',
                                        };
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ headerBorderStyle: opt.id })}
                            className={cn(
                              'flex flex-col gap-2 p-2.5 rounded-lg border text-left transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <div
                              className="w-full h-5 rounded-t flex items-end justify-center"
                              style={{ background: resolved.colors.surface }}
                              aria-hidden
                            >
                              <span className="w-full block" style={lineStyle} />
                            </div>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Footer üst xətti', 'Footer top border', 'Верхняя линия футера')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'none', label: tr(locale, 'Yox', 'None', 'Нет') },
                          { id: 'hairline', label: tr(locale, 'İncə xətt', 'Thin', 'Тонкая') },
                          { id: 'solid', label: tr(locale, 'Bütöv', 'Solid', 'Сплошная') },
                          { id: 'dashed', label: tr(locale, 'Qırıq-qırıq', 'Dashed', 'Пунктир') },
                          { id: 'double', label: tr(locale, 'Cüt xətt', 'Double', 'Двойная') },
                          { id: 'gradient_glow', label: tr(locale, 'İşıqlı keçid', 'Glow', 'Свечение') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.footerBorderStyle ?? 'hairline') === opt.id;
                        const topLineStyle: React.CSSProperties =
                          opt.id === 'none'
                            ? { borderTop: 'none' }
                            : opt.id === 'hairline'
                              ? { borderTop: `1px solid ${resolved.colors.border}` }
                              : opt.id === 'solid'
                                ? { borderTop: `2px solid ${resolved.colors.textPrimary}` }
                                : opt.id === 'dashed'
                                  ? { borderTop: `2px dashed ${resolved.colors.border}` }
                                  : opt.id === 'double'
                                    ? { borderTop: `4px double ${resolved.colors.border}` }
                                    : {
                                        height: '2px',
                                        background: `linear-gradient(90deg, transparent, ${resolved.colors.primary}, ${resolved.colors.accent}, transparent)`,
                                      };
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ footerBorderStyle: opt.id })}
                            className={cn(
                              'flex flex-col gap-2 p-2.5 rounded-lg border text-left transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <div
                              className="w-full h-5 rounded-b flex items-start justify-center"
                              style={{ background: resolved.colors.background }}
                              aria-hidden
                            >
                              <span className="w-full block" style={topLineStyle} />
                            </div>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Bölmə səth stili', 'Section surface style', 'Стиль поверхности секций')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'flat', label: tr(locale, 'Düz', 'Flat', 'Плоская') },
                          { id: 'elevated_card', label: tr(locale, 'Qabarıq kart', 'Elevated', 'Приподнятая') },
                          { id: 'bordered_frame', label: tr(locale, 'Çərçivəli', 'Bordered', 'С рамкой') },
                          { id: 'subtle_tint', label: tr(locale, 'Yumşaq ton', 'Subtle tint', 'Лёгкий тон') },
                          { id: 'glass_panel', label: tr(locale, 'Şüşə panel', 'Glass panel', 'Стекло') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.sectionSurfaceStyle ?? 'flat') === opt.id;
                        const surfaceBoxStyle: React.CSSProperties =
                          opt.id === 'flat'
                            ? { background: resolved.colors.background, border: 'none' }
                            : opt.id === 'elevated_card'
                              ? {
                                  background: resolved.colors.surface,
                                  border: `1px solid ${resolved.colors.border}`,
                                  boxShadow: '0 4px 10px -4px rgba(15,23,42,0.25)',
                                }
                              : opt.id === 'bordered_frame'
                                ? {
                                    background: resolved.colors.surface,
                                    border: `1.5px solid ${resolved.colors.textPrimary}33`,
                                  }
                                : opt.id === 'subtle_tint'
                                  ? {
                                      background: `${resolved.colors.primary}12`,
                                      border: `1px solid ${resolved.colors.primary}26`,
                                    }
                                  : {
                                      background: `${resolved.colors.surface}AA`,
                                      border: `1px solid ${resolved.colors.border}`,
                                      backdropFilter: 'blur(6px)',
                                    };
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ sectionSurfaceStyle: opt.id })}
                            className={cn(
                              'flex flex-col gap-2 p-2.5 rounded-lg border text-left transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <div
                              className="w-full h-5 rounded flex items-center px-1.5"
                              style={surfaceBoxStyle}
                              aria-hidden
                            >
                              <span
                                className="w-6 h-1 rounded-full block"
                                style={{ background: resolved.colors.textSecondary, opacity: 0.55 }}
                              />
                            </div>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Bölmə ayırıcı xətti', 'Section divider style', 'Стиль разделителя')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'none', label: tr(locale, 'Yox', 'None', 'Нет') },
                          { id: 'hairline', label: tr(locale, 'Zərif', 'Fine', 'Тонкий') },
                          { id: 'solid', label: tr(locale, 'Dəqiq', 'Crisp', 'Четкий') },
                          { id: 'dashed', label: tr(locale, 'Qırıq', 'Dashed', 'Пунктир') },
                          { id: 'double', label: tr(locale, 'Cüt', 'Double', 'Двойной') },
                          { id: 'gradient_fade', label: tr(locale, 'Sönən', 'Fade', 'Затухающий') },
                          { id: 'glow_accent', label: tr(locale, 'Vurğulu', 'Accent glow', 'Акцент') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.dividerStyle ?? 'hairline') === opt.id;
                        const barStyle: React.CSSProperties =
                          opt.id === 'none'
                            ? { height: 0 }
                            : opt.id === 'hairline'
                              ? { borderTop: `1px solid ${resolved.colors.border}` }
                              : opt.id === 'solid'
                                ? { borderTop: `2px solid ${resolved.colors.textPrimary}` }
                                : opt.id === 'dashed'
                                  ? { borderTop: `2px dashed ${resolved.colors.border}` }
                                  : opt.id === 'double'
                                    ? { borderTop: `4px double ${resolved.colors.border}` }
                                    : opt.id === 'gradient_fade'
                                      ? {
                                          height: '2px',
                                          background: `linear-gradient(90deg, transparent, ${resolved.colors.textSecondary}, transparent)`,
                                        }
                                      : {
                                          height: '2px',
                                          background: `linear-gradient(90deg, transparent, ${resolved.colors.primary}, ${resolved.colors.accent}, transparent)`,
                                          boxShadow: `0 0 6px ${resolved.colors.primary}`,
                                        };
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ dividerStyle: opt.id })}
                            className={cn(
                              'flex flex-col gap-2 p-2.5 rounded-lg border text-left transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <div
                              className="w-full h-5 flex items-center px-1"
                              style={{ background: resolved.colors.background, borderRadius: '4px' }}
                              aria-hidden
                            >
                              <span className="w-full block" style={barStyle} />
                            </div>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Field
                    label={`${tr(locale, 'Xətt qalınlığı', 'Divider thickness', 'Толщина линии')} (${resolved.atoms?.dividerThicknessPx ?? 1}px)`}
                  >
                    {(id) => (
                      <input
                        id={id}
                        type="range"
                        min={1}
                        max={8}
                        step={1}
                        value={resolved.atoms?.dividerThicknessPx ?? 1}
                        className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--blue-600)] mt-1"
                        onChange={(e) =>
                          updateAtoms({ dividerThicknessPx: Number(e.target.value) })
                        }
                      />
                    )}
                  </Field>

                  <div className="space-y-3 pt-3 border-t border-[var(--border)]">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
                      {tr(locale, 'Müstəqil SVG Xətlər & Rənglər (API)', 'Custom SVG Lines & Colors (API)', 'SVG-линии и цвета (API)')}
                    </span>
                    <DividerPickerField
                      label={tr(locale, 'Qlobal ayırıcı xətt / forma', 'Global divider / shape', 'Глобальный разделитель')}
                      value={resolved.atoms?.dividerAssetId}
                      color={resolved.atoms?.dividerColor}
                      locale={locale}
                      onChange={(nextId) => updateAtoms({ dividerAssetId: nextId })}
                    />
                    <DividerPickerField
                      label={tr(locale, 'Başlıq alt xətti / keçidi', 'Header divider / line', 'Линия шапки')}
                      value={resolved.atoms?.headerDividerAssetId}
                      color={resolved.atoms?.headerBorderColor}
                      locale={locale}
                      onChange={(nextId) => updateAtoms({ headerDividerAssetId: nextId })}
                    />
                    <DividerPickerField
                      label={tr(locale, 'Alt hissə üst xətti / keçidi', 'Footer divider / line', 'Линия подвала')}
                      value={resolved.atoms?.footerDividerAssetId}
                      color={resolved.atoms?.footerBorderColor}
                      locale={locale}
                      onChange={(nextId) => updateAtoms({ footerDividerAssetId: nextId })}
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <ColorField
                        label={tr(locale, 'Xətt rəngi', 'Divider', 'Разделитель')}
                        value={resolved.atoms?.dividerColor ?? ''}
                        onChange={(val) => updateAtoms({ dividerColor: val || null })}
                      />
                      <ColorField
                        label={tr(locale, 'Başlıq xətti', 'Header line', 'Шапка')}
                        value={resolved.atoms?.headerBorderColor ?? ''}
                        onChange={(val) => updateAtoms({ headerBorderColor: val || null })}
                      />
                      <ColorField
                        label={tr(locale, 'Alt xətt', 'Footer line', 'Подвал')}
                        value={resolved.atoms?.footerBorderColor ?? ''}
                        onChange={(val) => updateAtoms({ footerBorderColor: val || null })}
                      />
                    </div>
                  </div>
                </div>
              </PanelSection>

              <PanelSection
                title={tr(
                  locale,
                  'Naviqasiya & Link Hərəkətləri',
                  'Navigation & Link Hover',
                  'Навигация и эффекты ссылок',
                )}
              >
                <div className="field">
                  <span className="field__label">
                    {tr(locale, 'Menyu link hover stili', 'Menu link hover style', 'Стиль наведения на ссылки')}
                  </span>
                  <div
                    className="grid gap-2"
                    style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                  >
                    {(
                      [
                        { id: 'color_shift', label: tr(locale, 'Rəng dəyişimi', 'Color shift', 'Смена цвета') },
                        { id: 'underline_slide', label: tr(locale, 'Alt xətt', 'Underline', 'Подчёркивание') },
                        { id: 'pill_bg', label: tr(locale, 'Kapsul fon', 'Pill bg', 'Фон капсулой') },
                        { id: 'dot_indicator', label: tr(locale, 'Nöqtə', 'Dot', 'Точка') },
                        { id: 'overline', label: tr(locale, 'Üst xətt', 'Overline', 'Надчёркивание') },
                      ] as const
                    ).map((opt) => {
                      const active = (resolved.atoms?.navLinkHoverStyle ?? 'color_shift') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => updateAtoms({ navLinkHoverStyle: opt.id })}
                          className={cn(
                            'flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all cursor-pointer',
                            active && 'ring-2 ring-[var(--blue-600)]',
                          )}
                          style={{
                            borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                            background: 'var(--surface)',
                            color: 'var(--text)',
                          }}
                        >
                          <span
                            className="inline-flex flex-col items-center justify-center h-6 px-2.5 text-[10px] font-semibold"
                            style={{
                              borderRadius: opt.id === 'pill_bg' ? 999 : 4,
                              background:
                                opt.id === 'pill_bg' ? `${resolved.colors.primary}1A` : 'transparent',
                              color:
                                opt.id === 'color_shift' || opt.id === 'pill_bg'
                                  ? resolved.colors.primary
                                  : resolved.colors.textPrimary,
                              borderTop:
                                opt.id === 'overline'
                                  ? `2px solid ${resolved.colors.primary}`
                                  : undefined,
                              borderBottom:
                                opt.id === 'underline_slide'
                                  ? `2px solid ${resolved.colors.primary}`
                                  : undefined,
                            }}
                            aria-hidden
                          >
                            <span>{tr(locale, 'Menyu', 'Menu', 'Меню')}</span>
                            {opt.id === 'dot_indicator' ? (
                              <span
                                className="w-1 h-1 rounded-full block mt-0.5"
                                style={{ background: resolved.colors.primary }}
                              />
                            ) : null}
                          </span>
                          <span className="text-[11px] font-medium truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </PanelSection>

              <PanelSection
                title={tr(
                  locale,
                  'Karusel Oxları & Səhifələmə',
                  'Carousel Arrows & Pagination',
                  'Стрелки и пагинация карусели',
                )}
              >
                <div className="flex flex-col gap-4">
                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Ox işarəsi', 'Arrow icon', 'Иконка стрелки')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'chevron', label: tr(locale, 'Bucaq', 'Angle', 'Уголок') },
                          { id: 'arrow', label: tr(locale, 'Klassik ox', 'Classic', 'Классика') },
                          { id: 'thin_arrow', label: tr(locale, 'İncə ox', 'Slim arrow', 'Тонкая') },
                          { id: 'caret', label: tr(locale, 'Üçbucaq', 'Pointer', 'Указатель') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.carouselArrowIcon ?? 'chevron') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ carouselArrowIcon: opt.id })}
                            className={cn(
                              'flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <span
                              className="inline-flex items-center justify-center gap-1 w-full h-6 rounded"
                              style={{
                                background: resolved.colors.background,
                                color: resolved.colors.primary,
                              }}
                              aria-hidden
                            >
                              {opt.id === 'chevron' ? (
                                <>
                                  <ChevronLeft size={14} />
                                  <ChevronRight size={14} />
                                </>
                              ) : opt.id === 'arrow' ? (
                                <>
                                  <ArrowLeft size={14} />
                                  <ArrowRight size={14} />
                                </>
                              ) : opt.id === 'thin_arrow' ? (
                                <MoveRight size={16} strokeWidth={1.6} />
                              ) : (
                                <svg width="12" height="12" viewBox="0 0 14 14" fill="currentColor">
                                  <path d="M4.5 2.5L9.5 7l-5 4.5V2.5z" />
                                </svg>
                              )}
                            </span>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Ox çərçivəsi', 'Arrow container', 'Форма кнопки стрелки')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'circle_solid', label: tr(locale, 'Dolu dairə', 'Solid circle', 'Круг') },
                          { id: 'circle_glass', label: tr(locale, 'Şüşə dairə', 'Frosted circle', 'Стекло') },
                          { id: 'square_sharp', label: tr(locale, 'Kəskin kvadrat', 'Sharp box', 'Квадрат') },
                          { id: 'pill_floating', label: tr(locale, 'Üzən kapsul', 'Floating pill', 'Капсула') },
                          { id: 'bare_icon', label: tr(locale, 'Çərçivəsiz', 'Open icon', 'Без рамки') },
                        ] as const
                      ).map((opt) => {
                        const active =
                          (resolved.atoms?.carouselArrowShape ?? 'circle_glass') === opt.id;
                        const shapeStyle: React.CSSProperties =
                          opt.id === 'circle_solid'
                            ? {
                                width: 24,
                                height: 24,
                                borderRadius: 999,
                                background: resolved.colors.primary,
                                color: resolved.colors.onPrimary,
                              }
                            : opt.id === 'circle_glass'
                              ? {
                                  width: 24,
                                  height: 24,
                                  borderRadius: 999,
                                  background: `${resolved.colors.surface}CC`,
                                  border: `1px solid ${resolved.colors.border}`,
                                  color: resolved.colors.textPrimary,
                                }
                              : opt.id === 'square_sharp'
                                ? {
                                    width: 24,
                                    height: 24,
                                    borderRadius: 4,
                                    background: resolved.colors.surface,
                                    border: `1px solid ${resolved.colors.border}`,
                                    color: resolved.colors.textPrimary,
                                  }
                                : opt.id === 'pill_floating'
                                  ? {
                                      width: 34,
                                      height: 22,
                                      borderRadius: 999,
                                      background: resolved.colors.surface,
                                      border: `1px solid ${resolved.colors.border}`,
                                      boxShadow: '0 4px 10px -4px rgba(15,23,42,0.28)',
                                      color: resolved.colors.textPrimary,
                                    }
                                  : {
                                      width: 24,
                                      height: 24,
                                      background: 'transparent',
                                      color: resolved.colors.textPrimary,
                                    };
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ carouselArrowShape: opt.id })}
                            className={cn(
                              'flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <span
                              className="inline-flex items-center justify-center"
                              style={shapeStyle}
                              aria-hidden
                            >
                              <ChevronRight size={13} />
                            </span>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Slayd göstəricisi', 'Slide indicator', 'Индикатор слайдов')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'dots', label: tr(locale, 'Nöqtələr', 'Dots', 'Точки') },
                          { id: 'progress_bar', label: tr(locale, 'İrəliləyiş xətti', 'Progress line', 'Шкала') },
                          { id: 'pill_expand', label: tr(locale, 'Uzanan kapsul', 'Expanding pill', 'Капсула') },
                          { id: 'fraction', label: tr(locale, 'Rəqəmli (1/3)', 'Counter (1/3)', 'Счётчик (1/3)') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.carouselPagination ?? 'dots') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ carouselPagination: opt.id })}
                            className={cn(
                              'flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <span
                              className="inline-flex items-center justify-center gap-1 h-5"
                              aria-hidden
                            >
                              {opt.id === 'dots' ? (
                                <>
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ background: resolved.colors.primary }}
                                  />
                                  <span
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{ background: resolved.colors.border }}
                                  />
                                  <span
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{ background: resolved.colors.border }}
                                  />
                                </>
                              ) : opt.id === 'progress_bar' ? (
                                <span
                                  className="w-12 h-1 rounded-full overflow-hidden block"
                                  style={{ background: resolved.colors.border }}
                                >
                                  <span
                                    className="w-5 h-full block rounded-full"
                                    style={{ background: resolved.colors.primary }}
                                  />
                                </span>
                              ) : opt.id === 'pill_expand' ? (
                                <>
                                  <span
                                    className="w-5 h-1.5 rounded-full"
                                    style={{ background: resolved.colors.primary }}
                                  />
                                  <span
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{ background: resolved.colors.border }}
                                  />
                                </>
                              ) : (
                                <span
                                  className="text-[11px] font-semibold tabular"
                                  style={{ color: resolved.colors.textPrimary }}
                                >
                                  1 / 3
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </PanelSection>

              <PanelSection
                title={tr(
                  locale,
                  'Düymələr, Nişanlar & Qiymət Stili',
                  'Buttons, Badges & Price Style',
                  'Кнопки, бейджи и стиль цен',
                )}
              >
                <div className="flex flex-col gap-4">
                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Düymə reaksiyası', 'Button hover feel', 'Эффект наведения')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'none', label: tr(locale, 'Sakit', 'Still', 'Без эффекта') },
                          { id: 'lift', label: tr(locale, 'Yuxarı qalxma', 'Soft lift', 'Подъём') },
                          { id: 'fill_sweep', label: tr(locale, 'Rəng axını', 'Color sweep', 'Заливка') },
                          { id: 'glow', label: tr(locale, 'Parıltı', 'Soft glow', 'Свечение') },
                          { id: 'scale', label: tr(locale, 'Yumşaq böyümə', 'Gentle zoom', 'Масштаб') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.buttonHoverEffect ?? 'lift') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ buttonHoverEffect: opt.id })}
                            className={cn(
                              'flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <span
                              className="inline-flex items-center justify-center px-3 h-5 text-[9px] font-semibold"
                              style={{
                                borderRadius: buttonRadiusPx,
                                background: resolved.colors.primary,
                                color: resolved.colors.onPrimary,
                                boxShadow:
                                  opt.id === 'glow'
                                    ? `0 0 10px ${resolved.colors.primary}`
                                    : opt.id === 'lift'
                                      ? '0 4px 8px -3px rgba(15,23,42,0.35)'
                                      : undefined,
                                transform: opt.id === 'scale' ? 'scale(1.06)' : undefined,
                              }}
                              aria-hidden
                            >
                              CTA
                            </span>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Nişan forması', 'Badge shape', 'Форма бейджей')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'pill', label: tr(locale, 'Kapsul', 'Pill', 'Капсула') },
                          { id: 'rounded', label: tr(locale, 'Yuvarlaq', 'Rounded', 'Скруглённый') },
                          { id: 'sharp', label: tr(locale, 'Kəskin', 'Sharp', 'Острый') },
                          { id: 'outline_tag', label: tr(locale, 'Çərçivə etiket', 'Outline tag', 'Контурный тег') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.badgeShape ?? 'pill') === opt.id;
                        const tagStyle: React.CSSProperties =
                          opt.id === 'pill'
                            ? {
                                borderRadius: 999,
                                background: `${resolved.colors.accent}22`,
                                color: resolved.colors.accent,
                              }
                            : opt.id === 'rounded'
                              ? {
                                  borderRadius: 6,
                                  background: `${resolved.colors.accent}22`,
                                  color: resolved.colors.accent,
                                }
                              : opt.id === 'sharp'
                                ? {
                                    borderRadius: 0,
                                    background: resolved.colors.accent,
                                    color: pickReadableTextColor(resolved.colors.accent),
                                  }
                                : {
                                    borderRadius: 2,
                                    background: 'transparent',
                                    border: `1px solid ${resolved.colors.accent}`,
                                    color: resolved.colors.accent,
                                  };
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ badgeShape: opt.id })}
                            className={cn(
                              'flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <span
                              className="inline-flex items-center justify-center px-2 h-5 text-[9px] font-bold"
                              style={tagStyle}
                              aria-hidden
                            >
                              -20%
                            </span>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Qiymət yazılışı', 'Price style', 'Стиль отображения цены')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'bold_clean', label: tr(locale, 'Qalın təmiz', 'Bold clean', 'Жирный чистый') },
                          { id: 'accent_highlight', label: tr(locale, 'Vurğulu rəng', 'Accent', 'Акцентный') },
                          { id: 'editorial_serif', label: tr(locale, 'Editorial Serif', 'Editorial serif', 'Эдиториал') },
                          { id: 'mono_tabular', label: tr(locale, 'Mono cədvəl', 'Mono tabular', 'Моноширинный') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.priceStyle ?? 'bold_clean') === opt.id;
                        const priceTextStyle: React.CSSProperties =
                          opt.id === 'bold_clean'
                            ? {
                                fontWeight: 700,
                                color: resolved.colors.textPrimary,
                              }
                            : opt.id === 'accent_highlight'
                              ? {
                                  fontWeight: 700,
                                  color: resolved.colors.accent,
                                }
                              : opt.id === 'editorial_serif'
                                ? {
                                    fontFamily: 'Georgia, serif',
                                    fontWeight: 500,
                                    letterSpacing: '0.02em',
                                    color: resolved.colors.textPrimary,
                                  }
                                : {
                                    fontFamily: `"${resolved.typography.monoFont}", monospace`,
                                    fontWeight: 600,
                                    fontVariantNumeric: 'tabular-nums',
                                    color: resolved.colors.textPrimary,
                                  };
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ priceStyle: opt.id })}
                            className={cn(
                              'flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <span className="h-5 inline-flex items-center text-[12px]" style={priceTextStyle} aria-hidden>
                              149 ₼
                            </span>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </PanelSection>

              <PanelSection
                title={tr(
                  locale,
                  'Formlar, İnputlar & Overlay Atmosferi',
                  'Forms, Inputs & Overlay Atmosphere',
                  'Формы, поля ввода и оверлеи',
                )}
              >
                <div className="flex flex-col gap-4">
                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Seçim qutusu', 'Selection box style', 'Стиль галочек')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'square_sharp', label: tr(locale, 'Kəskin kvadrat', 'Sharp square', 'Квадрат') },
                          { id: 'rounded_soft', label: tr(locale, 'Yumşaq künc', 'Soft rounded', 'Скруглённый') },
                          { id: 'filled_check', label: tr(locale, 'Dolu fon', 'Filled tile', 'Залитый') },
                          { id: 'pill_toggle', label: tr(locale, 'Açar (Toggle)', 'Switch pill', 'Переключатель') },
                          { id: 'minimal_dot', label: tr(locale, 'Dairəvi nöqtə', 'Minimal dot', 'Точка') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.checkboxStyle ?? 'rounded_soft') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ checkboxStyle: opt.id })}
                            className={cn(
                              'flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <span className="h-5 inline-flex items-center justify-center" aria-hidden>
                              {opt.id === 'pill_toggle' ? (
                                <span
                                  className="w-7 h-4 rounded-full p-0.5 flex items-center justify-end"
                                  style={{ background: resolved.colors.primary }}
                                >
                                  <span className="w-3 h-3 rounded-full bg-white block" />
                                </span>
                              ) : opt.id === 'minimal_dot' ? (
                                <span
                                  className="w-4 h-4 rounded-full border-2 flex items-center justify-center"
                                  style={{ borderColor: resolved.colors.primary }}
                                >
                                  <span
                                    className="w-2 h-2 rounded-full block"
                                    style={{ background: resolved.colors.primary }}
                                  />
                                </span>
                              ) : (
                                <span
                                  className="w-4 h-4 inline-flex items-center justify-center"
                                  style={{
                                    borderRadius:
                                      opt.id === 'square_sharp' ? 2 : opt.id === 'filled_check' ? 5 : 6,
                                    background: resolved.colors.primary,
                                    color: resolved.colors.onPrimary,
                                  }}
                                >
                                  <Check size={11} strokeWidth={3} />
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Mətn sahəsi', 'Text field style', 'Стиль полей ввода')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'outlined', label: tr(locale, 'Çərçivəli', 'Outlined', 'С рамкой') },
                          { id: 'filled_surface', label: tr(locale, 'Yumşaq fonlu', 'Soft filled', 'С заливкой') },
                          { id: 'bottom_border_editorial', label: tr(locale, 'Alt xətli', 'Underline', 'Подчёркнутое') },
                          { id: 'glass', label: tr(locale, 'Şüşə effektli', 'Frosted glass', 'Стеклянное') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.inputStyle ?? 'filled_surface') === opt.id;
                        const inputBoxStyle: React.CSSProperties =
                          opt.id === 'outlined'
                            ? {
                                background: resolved.colors.surface,
                                border: `1px solid ${resolved.colors.border}`,
                                borderRadius: 6,
                              }
                            : opt.id === 'filled_surface'
                              ? {
                                  background: resolved.colors.background,
                                  border: '1px solid transparent',
                                  borderRadius: 6,
                                }
                              : opt.id === 'bottom_border_editorial'
                                ? {
                                    background: 'transparent',
                                    borderBottom: `1.5px solid ${resolved.colors.textPrimary}`,
                                    borderRadius: 0,
                                  }
                                : {
                                    background: `${resolved.colors.surface}99`,
                                    border: `1px solid ${resolved.colors.border}`,
                                    backdropFilter: 'blur(6px)',
                                    borderRadius: 6,
                                  };
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ inputStyle: opt.id })}
                            className={cn(
                              'flex flex-col gap-1.5 p-2.5 rounded-lg border text-left transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <span
                              className="w-full h-5 px-2 flex items-center text-[9px]"
                              style={{ ...inputBoxStyle, color: resolved.colors.textSecondary }}
                              aria-hidden
                            >
                              Abc...
                            </span>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">
                      {tr(locale, 'Overlay arxa planı', 'Overlay backdrop', 'Фон оверлеев')}
                    </span>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }}
                    >
                      {(
                        [
                          { id: 'dim', label: tr(locale, 'Qaraltma', 'Dim', 'Затемнение') },
                          { id: 'blur_light', label: tr(locale, 'Açıq bulanıq', 'Light blur', 'Светлый блюр') },
                          { id: 'blur_dark', label: tr(locale, 'Tünd bulanıq', 'Dark blur', 'Тёмный блюр') },
                          { id: 'vignette', label: tr(locale, 'Vinyet', 'Vignette', 'Виньетка') },
                        ] as const
                      ).map((opt) => {
                        const active = (resolved.atoms?.overlayBackdropStyle ?? 'dim') === opt.id;
                        const backdropBg =
                          opt.id === 'dim'
                            ? 'rgba(15, 23, 42, 0.45)'
                            : opt.id === 'blur_light'
                              ? 'rgba(255, 255, 255, 0.55)'
                              : opt.id === 'blur_dark'
                                ? 'rgba(15, 23, 42, 0.65)'
                                : 'radial-gradient(circle, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.68) 100%)';
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAtoms({ overlayBackdropStyle: opt.id })}
                            className={cn(
                              'flex flex-col gap-1.5 p-2.5 rounded-lg border text-left transition-all cursor-pointer',
                              active && 'ring-2 ring-[var(--blue-600)]',
                            )}
                            style={{
                              borderColor: active ? 'var(--blue-600)' : 'var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--text)',
                            }}
                          >
                            <span
                              className="w-full h-5 rounded overflow-hidden relative flex items-center justify-center"
                              style={{
                                background: `linear-gradient(135deg, ${resolved.colors.primary}, ${resolved.colors.accent})`,
                              }}
                              aria-hidden
                            >
                              <span
                                className="absolute inset-0"
                                style={{
                                  background: backdropBg,
                                  backdropFilter:
                                    opt.id === 'blur_light' || opt.id === 'blur_dark'
                                      ? 'blur(3px)'
                                      : undefined,
                                }}
                              />
                              <span
                                className="relative w-6 h-2.5 rounded-sm bg-white/90 shadow-sm block"
                              />
                            </span>
                            <span className="text-[11px] font-medium truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </PanelSection>
            </>
          ) : null}
        </Panel>
      </div>

      <aside
        className="studio-preview studio-preview--sticky sticky top-0"
        style={{ position: 'sticky', top: 0, alignSelf: 'start' }}
      >
        <Panel
          title={tr(locale, 'Canlı Mini Vitrin Önizləməsi', 'Live Mini Storefront Preview', 'Мини-предпросмотр витрины')}
          actions={
            <Badge tone="neutral">
              {CARD_STYLE_LABELS[resolved.components.cardStyle][locale]} ·{' '}
              {CARD_RADIUS_LABELS[resolved.components.cardRadius][locale]}
            </Badge>
          }
        >
          <PanelSection>
            <div
              className="rounded-xl p-3 border transition-all flex flex-col gap-3"
              style={{
                backgroundColor: resolved.colors.background,
                borderColor: resolved.colors.border,
                color: resolved.colors.textPrimary,
                fontFamily: `"${resolved.typography.bodyFont}", sans-serif`,
              }}
            >
              <div
                className="flex items-center justify-between px-3 py-1.5 rounded-lg border"
                style={{
                  backgroundColor: glassOn
                    ? `${resolved.colors.surface}CC`
                    : resolved.colors.surface,
                  borderColor: resolved.colors.border,
                  backdropFilter: glassOn ? 'blur(10px)' : undefined,
                }}
              >
                <span
                  className="text-[13px] font-bold tracking-tight"
                  style={{
                    fontFamily: `"${resolved.typography.headingFont}", sans-serif`,
                    color: resolved.colors.textPrimary,
                  }}
                >
                  {tr(locale, 'ATELYE VİTRİN', 'ATELIER STORE', 'ВИТРИНА ATELIER')}
                </span>
                <span
                  className="text-[10px] font-medium px-2 py-0.5"
                  style={previewBadgeStyle}
                >
                  {tr(locale, 'YENİ SEÇİM', 'NEW DROP', 'НОВИНКА')}
                </span>
              </div>

              <div
                className="p-3 transition-all flex flex-col gap-2.5"
                style={{
                  ...previewCardStyle,
                  maxWidth: '280px',
                  width: '100%',
                  margin: '0 auto',
                }}
              >
                <div
                  className="w-full rounded-lg overflow-hidden relative flex items-center justify-center border"
                  style={{
                    aspectRatio: cardAspectRatio,
                    maxWidth: imageBoxMaxWidth,
                    maxHeight: '185px',
                    margin: '0 auto',
                    padding: `${productCard.imagePaddingPx ?? 0}px`,
                    borderRadius: `calc(${cardRadiusPx} * 0.65)`,
                    borderColor: resolved.colors.border,
                    background: `linear-gradient(135deg, ${resolved.colors.primary}22 0%, ${resolved.colors.accent}28 100%)`,
                  }}
                >
                  <div
                    className={cn(
                      'rounded-xl flex items-center justify-center shadow-sm transition-all',
                      productCard.imageFit === 'contain' ? 'w-11 h-11' : 'w-full h-full rounded-none border-0',
                    )}
                    style={{
                      backgroundColor: resolved.colors.surface,
                      color: resolved.colors.primary,
                      border:
                        productCard.imageFit === 'contain'
                          ? `1px solid ${resolved.colors.border}`
                          : 'none',
                    }}
                  >
                    <ShoppingBag className={productCard.imageFit === 'contain' ? 'w-5 h-5' : 'w-8 h-8'} />
                  </div>
                  {(productCard.showDiscountBadge ?? true) && productCard.badgePosition !== 'inline' ? (
                    <span
                      className={cn(
                        'absolute px-2 py-0.5 text-[10px] font-semibold',
                        productCard.badgePosition === 'top_right'
                          ? 'top-2 right-2'
                          : productCard.badgePosition === 'bottom_left'
                            ? 'bottom-2 left-2'
                            : 'top-2 left-2',
                      )}
                      style={previewBadgeStyle}
                    >
                      -25%
                    </span>
                  ) : null}
                </div>

                <div
                  className="flex flex-col gap-1"
                  style={{ textAlign: productCard.textAlign ?? 'left' }}
                >
                  {(productCard.showDiscountBadge ?? true) && productCard.badgePosition === 'inline' ? (
                    <span
                      className="self-start px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        ...previewBadgeStyle,
                        alignSelf: productCard.textAlign === 'center' ? 'center' : 'flex-start',
                      }}
                    >
                      -25%
                    </span>
                  ) : null}
                  <div
                    className={cn(
                      'flex gap-2',
                      productCard.textAlign === 'center'
                        ? 'flex-col items-center'
                        : 'items-baseline justify-between',
                    )}
                  >
                    <h3
                      className="text-[14px] leading-snug"
                      style={{
                        fontFamily: `"${resolved.typography.headingFont}", sans-serif`,
                        fontWeight: headingWeight,
                        letterSpacing: `${headingLetterSpacingEm}em`,
                        textTransform: headingTextTransform,
                        color: resolved.colors.textPrimary,
                      }}
                    >
                      {tr(locale, 'Premium Baxım Dəsti', 'Signature Grooming Set', 'Премиум набор для ухода')}
                    </h3>
                    <span
                      className="text-[13px] font-semibold shrink-0 tabular"
                      style={{
                        fontFamily: `"${resolved.typography.monoFont}", monospace`,
                        color: resolved.colors.textPrimary,
                      }}
                    >
                      89.00 ₼
                    </span>
                  </div>
                  <p
                    className="text-[11px] leading-snug"
                    style={{ color: resolved.colors.textSecondary }}
                  >
                    {sampleLine}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    className="flex-1 px-3 py-1.5 text-[12px] font-semibold transition-opacity hover:opacity-90"
                    style={previewButtonStyle}
                    onClick={() =>
                      toast.info(
                        tr(
                          locale,
                          'Bu yalnız canlı tema önizləməsidir.',
                          'This is a live theme preview only.',
                          'Это только предпросмотр темы.',
                        ),
                      )
                    }
                  >
                    {tr(locale, 'Səbətə Əlavə Et', 'Add to Cart', 'В корзину')}
                  </button>
                  <span
                    className="px-2 py-1.5 text-[11px] font-medium border"
                    style={{
                      borderRadius: previewButtonStyle.borderRadius,
                      borderColor: resolved.colors.border,
                      color: resolved.colors.textSecondary,
                      fontFamily: `"${resolved.typography.monoFont}", monospace`,
                    }}
                  >
                    SKU-01
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span style={{ color: resolved.colors.textSecondary }}>
                  {resolved.typography.headingFont} / {resolved.typography.bodyFont}
                </span>
                <Badge tone={hasContrastIssue ? 'danger' : 'success'} dot>
                  {hasContrastIssue
                    ? tr(locale, 'KONTRAST DÜZƏLDİN', 'WCAG CHECK NEEDED', 'ПРОВЕРЬТЕ КОНТРАСТ')
                    : tr(locale, 'WCAG AA UYĞUNDUR', 'WCAG AA PASS', 'WCAG AA НОРМА')}
                </Badge>
              </div>
            </div>
          </PanelSection>
        </Panel>
      </aside>
    </div>
  );
}
