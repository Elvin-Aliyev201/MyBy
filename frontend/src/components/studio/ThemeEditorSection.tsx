import { useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Palette,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Type,
  Wand2,
} from 'lucide-react';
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
  isValidHexColor,
  mergeThemeWithDefaults,
  pickReadableTextColor,
} from '@/lib/themeTokens';
import type {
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
  locale: 'az' | 'en';
}

const PREVIEW_FONT_LINK_ID = 'hps-studio-theme-preview-fonts';

const COLOR_FIELDS: {
  key: keyof ThemeColorsConfig;
  labelAz: string;
  labelEn: string;
  hintAz: string;
  hintEn: string;
}[] = [
  {
    key: 'background',
    labelAz: 'Səhifə Fonu',
    labelEn: 'Page Background',
    hintAz: 'Əsas vitrin fonu',
    hintEn: 'Storefront canvas',
  },
  {
    key: 'surface',
    labelAz: 'Kart Səthi',
    labelEn: 'Card Surface',
    hintAz: 'Məhsul kartları və panellər',
    hintEn: 'Product cards & panels',
  },
  {
    key: 'primary',
    labelAz: 'Əsas Rəng (Primary)',
    labelEn: 'Primary Brand',
    hintAz: 'Əsas düymələr və aktiv hallar',
    hintEn: 'Primary buttons & active states',
  },
  {
    key: 'onPrimary',
    labelAz: 'Düymə Mətni (On Primary)',
    labelEn: 'On Primary Text',
    hintAz: 'Əsas düymə üzərindəki yazı',
    hintEn: 'Label color on primary buttons',
  },
  {
    key: 'accent',
    labelAz: 'Vurğu Rəngi (Accent)',
    labelEn: 'Accent Highlight',
    hintAz: 'Nişanlar, linklər və vurğular',
    hintEn: 'Badges, links & highlights',
  },
  {
    key: 'textPrimary',
    labelAz: 'Əsas Mətn',
    labelEn: 'Primary Text',
    hintAz: 'Başlıqlar və əsas yazılar',
    hintEn: 'Headings & main copy',
  },
  {
    key: 'textSecondary',
    labelAz: 'Köməkçi Mətn',
    labelEn: 'Secondary Text',
    hintAz: 'Açıqlamalar və alt məlumatlar',
    hintEn: 'Captions & metadata',
  },
  {
    key: 'border',
    labelAz: 'Sərhəd (Border)',
    labelEn: 'Border Line',
    hintAz: 'Kart və input çərçivələri',
    hintEn: 'Card & input dividers',
  },
];

const CARD_STYLE_LABELS: Record<ThemeCardStyle, { az: string; en: string }> = {
  flat_minimal: { az: 'Düz Minimal', en: 'Flat Minimal' },
  clean_bordered: { az: 'Təmiz Çərçivəli', en: 'Clean Bordered' },
  soft_shadow: { az: 'Yumşaq Kölgə', en: 'Soft Shadow' },
  frosted_glass: { az: 'Buzlu Şüşə', en: 'Frosted Glass' },
};

const CARD_RADIUS_LABELS: Record<ThemeCardRadius, { az: string; en: string }> = {
  sharp: { az: 'Kəskin (4px)', en: 'Sharp (4px)' },
  soft: { az: 'Yumşaq (10px)', en: 'Soft (10px)' },
  rounded: { az: 'Yuvarlaq (16px)', en: 'Rounded (16px)' },
  pill: { az: 'Kapsul (24px)', en: 'Pill (24px)' },
};

const BUTTON_VARIANT_LABELS: Record<ThemeButtonVariant, { az: string; en: string }> = {
  solid_sharp: { az: 'Bütöv Kəskin', en: 'Solid Sharp' },
  solid_rounded: { az: 'Bütöv Yuvarlaq', en: 'Solid Rounded' },
  pill_filled: { az: 'Tam Kapsul', en: 'Pill Filled' },
  outline_minimal: { az: 'Minimal Çərçivə', en: 'Outline Minimal' },
};

const BADGE_STYLE_LABELS: Record<ThemeBadgeStyle, { az: string; en: string }> = {
  soft_pill: { az: 'Yumşaq Kapsul', en: 'Soft Pill' },
  solid_tag: { az: 'Bütöv Etiket', en: 'Solid Tag' },
  outline_mono: { az: 'Mono Çərçivə', en: 'Outline Mono' },
};

const IMAGE_RATIO_LABELS: Record<ThemeImageRatio, { az: string; en: string }> = {
  '1:1': { az: '1:1 Kvadrat', en: '1:1 Square' },
  '4:5': { az: '4:5 Portret', en: '4:5 Portrait' },
  '4:3': { az: '4:3 Landşaft', en: '4:3 Landscape' },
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
  '4:3': '4 / 3',
};

const AZ_SAMPLE_LINE = 'Əla keyfiyyətli məhsullar — Ödənişsiz çatdırılma';

export function ThemeEditorSection({
  theme,
  onChange,
  locale,
}: ThemeEditorSectionProps) {
  const resolved = useMemo(() => mergeThemeWithDefaults(theme), [theme]);
  const isEn = locale === 'en';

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
        label: isEn ? 'Button Text / Primary' : 'Düymə Mətni / Əsas Rəng',
        tokens: 'onPrimary / primary',
        fg: resolved.colors.onPrimary,
        bg: resolved.colors.primary,
        ratio: primaryPair,
        pass: primaryPair >= 4.5,
      },
      {
        id: 'background',
        label: isEn ? 'Primary Text / Background' : 'Əsas Mətn / Səhifə Fonu',
        tokens: 'textPrimary / background',
        fg: resolved.colors.textPrimary,
        bg: resolved.colors.background,
        ratio: bgPair,
        pass: bgPair >= 4.5,
      },
      {
        id: 'surface',
        label: isEn ? 'Primary Text / Surface' : 'Əsas Mətn / Kart Səthi',
        tokens: 'textPrimary / surface',
        fg: resolved.colors.textPrimary,
        bg: resolved.colors.surface,
        ratio: surfacePair,
        pass: surfacePair >= 4.5,
      },
    ];
  }, [resolved.colors, isEn]);

  const hasContrastIssue = contrastChecks.some((c) => !c.pass);

  function updateColors(patch: Partial<ThemeColorsConfig>) {
    onChange({
      ...resolved,
      presetId: 'custom',
      colors: {
        ...resolved.colors,
        ...patch,
      },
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

  function handleApplyFontPairing(headingFont: string, bodyFont: string, monoFont: string) {
    onChange({
      ...resolved,
      typography: {
        headingFont,
        bodyFont,
        monoFont,
      },
    });
  }

  const glassOn = resolved.effects?.enableGlassmorphism ?? true;
  const cardRadiusPx = RADIUS_PX_MAP[resolved.components.cardRadius];
  const cardAspectRatio = ASPECT_RATIO_MAP[resolved.components.cardImageRatio];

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
    const radius =
      variant === 'solid_sharp'
        ? '4px'
        : variant === 'pill_filled'
          ? '9999px'
          : '10px';
    if (variant === 'outline_minimal') {
      return {
        borderRadius: radius,
        backgroundColor: 'transparent',
        color: resolved.colors.primary,
        border: `1.5px solid ${resolved.colors.primary}`,
      };
    }
    return {
      borderRadius: radius,
      backgroundColor: resolved.colors.primary,
      color: resolved.colors.onPrimary,
      border: `1px solid ${resolved.colors.primary}`,
    };
  }, [resolved.components.buttonVariant, resolved.colors]);

  const previewBadgeStyle = useMemo((): React.CSSProperties => {
    const style = resolved.components.badgeStyle;
    if (style === 'solid_tag') {
      return {
        borderRadius: '4px',
        backgroundColor: resolved.colors.accent,
        color: pickReadableTextColor(resolved.colors.accent),
        fontFamily: `"${resolved.typography.bodyFont}", sans-serif`,
      };
    }
    if (style === 'outline_mono') {
      return {
        borderRadius: '4px',
        backgroundColor: 'transparent',
        color: resolved.colors.textPrimary,
        border: `1px solid ${resolved.colors.border}`,
        fontFamily: `"${resolved.typography.monoFont}", monospace`,
      };
    }
    return {
      borderRadius: '9999px',
      backgroundColor: `${resolved.colors.accent}1A`,
      color: resolved.colors.accent,
      fontFamily: `"${resolved.typography.bodyFont}", sans-serif`,
    };
  }, [resolved.components.badgeStyle, resolved.colors, resolved.typography]);

  return (
    <div className="flex-1 p-6 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 flex flex-col gap-6">
        <div className="glass-surface rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface flex items-center gap-2">
                <Palette className="w-4 h-4 text-primary" />
                {isEn ? 'Curated Theme Presets' : 'Hazır Tema Şablonları'}
              </h2>
              <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
                {isEn
                  ? 'Apply a complete WCAG-verified palette, font stack, and component style in one click.'
                  : '1 kliklə WCAG kontrast yoxlamasından keçmiş rəng palitrası, şrift və komponent üslubunu tətbiq edin.'}
              </p>
            </div>
            <span className="px-2 py-0.5 rounded bg-surface-container border border-outline font-mono text-[10px] text-on-surface-variant shrink-0">
              {resolved.presetId ?? 'custom'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset.theme)}
                  className={`text-left rounded-xl p-3.5 border transition-all flex flex-col gap-2.5 ${
                    active
                      ? 'bg-white/95 border-primary ring-1 ring-primary/20 shadow-sm'
                      : 'bg-surface/75 border-outline hover:border-outline-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline text-[13px] font-semibold text-on-surface">
                      {isEn ? preset.nameEn : preset.nameAz}
                    </span>
                    {active ? (
                      <span className="w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                    ) : null}
                  </div>
                  <p className="font-body text-[11px] text-on-surface-variant leading-relaxed">
                    {isEn ? preset.descriptionEn : preset.descriptionAz}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      {paletteDots.map((hex, idx) => (
                        <span
                          key={`${preset.id}-${idx}`}
                          title={hex}
                          className="w-4 h-4 rounded-full border border-black/15 shadow-xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[10px] text-on-surface-variant truncate">
                      {preset.theme.typography.headingFont}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="glass-surface rounded-xl p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                {isEn ? 'Color Palette & WCAG Contrast' : 'Rəng Palitrası & WCAG Kontrast'}
              </h2>
              <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
                {isEn
                  ? 'Every foreground/background pair must meet WCAG AA (≥ 4.5:1) to pass publication.'
                  : 'Dərc etməzdən əvvəl bütün əsas mətn/fon cütlükləri WCAG AA (≥ 4.5:1) tələbinə cavab verməlidir.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutoFixContrast}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-label text-[12px] font-medium border transition-colors ${
                hasContrastIssue
                  ? 'bg-primary text-on-primary border-primary hover:opacity-90'
                  : 'bg-surface-container-low text-on-surface border-outline hover:border-outline-strong'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              {isEn ? 'Auto-fix Contrast' : 'Avtomatik Kontrast Düzəlt'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {contrastChecks.map((check) => (
              <div
                key={check.id}
                className={`rounded-lg px-3 py-2.5 border flex flex-col gap-1.5 ${
                  check.pass
                    ? 'bg-status-active/5 border-status-active/25'
                    : 'bg-status-error/5 border-status-error/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-on-surface-variant truncate">
                    {check.tokens}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold ${
                      check.pass
                        ? 'bg-status-active/15 text-status-active'
                        : 'bg-status-error/15 text-status-error'
                    }`}
                  >
                    {check.pass ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <AlertTriangle className="w-3 h-3" />
                    )}
                    {check.pass ? 'PASS' : 'FAIL'} {check.ratio.toFixed(2)}:1
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[11px] text-on-surface truncate">
                    {check.label}
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px] font-semibold border border-black/10 shrink-0"
                    style={{ backgroundColor: check.bg, color: check.fg }}
                  >
                    Aa
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {COLOR_FIELDS.map((field) => {
              const value = resolved.colors[field.key];
              const valid = isValidHexColor(value);
              return (
                <div
                  key={field.key}
                  className={`rounded-lg p-3 border bg-surface/80 flex items-center justify-between gap-3 ${
                    valid ? 'border-outline' : 'border-status-error'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-label text-[12px] font-medium text-on-surface truncate">
                      {isEn ? field.labelEn : field.labelAz}
                    </div>
                    <div className="font-body text-[11px] text-on-surface-variant truncate">
                      {isEn ? field.hintEn : field.hintAz}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="color"
                      aria-label={isEn ? field.labelEn : field.labelAz}
                      value={valid ? value : '#000000'}
                      onChange={(e) =>
                        updateColors({ [field.key]: e.target.value.toUpperCase() })
                      }
                      className="w-8 h-8 rounded cursor-pointer border border-outline bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={value}
                      onChange={(e) =>
                        updateColors({ [field.key]: e.target.value.toUpperCase() })
                      }
                      maxLength={7}
                      spellCheck={false}
                      className="w-22 px-2 py-1.5 rounded border border-outline bg-surface-container-low font-mono text-[12px] text-on-surface focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-surface rounded-xl p-5 flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-[16px] font-semibold text-on-surface flex items-center gap-2">
              <Type className="w-4 h-4 text-primary" />
              {isEn ? 'Typography & Font Pairings' : 'Tipoqrafiya & Şrift Cütlükləri'}
            </h2>
            <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
              {isEn
                ? 'Choose a curated Latin + Azerbaijani (Ə, Ğ, İ, Ö, Ş, Ü, Ç) safe font pairing.'
                : 'Azərbaycan əlifbasını (Ə, Ğ, İ, Ö, Ş, Ü, Ç) tam dəstəkləyən şrift cütlüyü seçin.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {CURATED_FONT_PAIRINGS.map((pairing) => {
              const active =
                resolved.typography.headingFont === pairing.headingFont &&
                resolved.typography.bodyFont === pairing.bodyFont;
              return (
                <button
                  key={pairing.id}
                  type="button"
                  onClick={() =>
                    handleApplyFontPairing(
                      pairing.headingFont,
                      pairing.bodyFont,
                      pairing.monoFont,
                    )
                  }
                  className={`text-left rounded-xl p-3.5 border transition-all flex flex-col gap-1.5 ${
                    active
                      ? 'bg-white/95 border-primary ring-1 ring-primary/20 shadow-sm'
                      : 'bg-surface/75 border-outline hover:border-outline-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-[12px] font-semibold text-on-surface">
                      {isEn ? pairing.labelEn : pairing.labelAz}
                    </span>
                    <span className="font-mono text-[10px] text-on-surface-variant">
                      {pairing.headingFont} + {pairing.bodyFont}
                    </span>
                  </div>
                  <div
                    className="text-[16px] font-semibold text-on-surface leading-snug"
                    style={{ fontFamily: `"${pairing.headingFont}", sans-serif` }}
                  >
                    {AZ_SAMPLE_LINE}
                  </div>
                  <div
                    className="text-[12px] text-on-surface-variant"
                    style={{ fontFamily: `"${pairing.bodyFont}", sans-serif` }}
                  >
                    {AZ_SAMPLE_LINE}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {(
              [
                {
                  key: 'headingFont',
                  label: isEn ? 'Heading Font' : 'Başlıq Şrifti',
                },
                {
                  key: 'bodyFont',
                  label: isEn ? 'Body Font' : 'Əsas Mətn Şrifti',
                },
                {
                  key: 'monoFont',
                  label: isEn ? 'Mono / Price Font' : 'Mono / Qiymət Şrifti',
                },
              ] as const
            ).map((fontField) => (
              <label key={fontField.key} className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-medium text-on-surface-variant">
                  {fontField.label}
                </span>
                <select
                  value={resolved.typography[fontField.key]}
                  onChange={(e) =>
                    onChange({
                      ...resolved,
                      typography: {
                        ...resolved.typography,
                        [fontField.key]: e.target.value,
                      },
                    })
                  }
                  className="px-2.5 py-2 rounded-lg border border-outline bg-surface/90 font-body text-[12px] text-on-surface focus:border-primary focus:outline-none"
                >
                  {ALLOWED_THEME_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>

        <div className="glass-surface rounded-xl p-5 flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-[16px] font-semibold text-on-surface flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-primary" />
              {isEn ? 'Global Component Controls' : 'Qlobal Komponent İdarəetməsi'}
            </h2>
            <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
              {isEn
                ? 'Control card surfaces, corner radii, aspect ratios, buttons, badges, and glass effects.'
                : 'Kart səthini, küncləri, şəkil nisbətini, düymə formasını, nişanları və şüşə effektini tənzimləyin.'}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-medium text-on-surface">
              {isEn ? 'Card Surface Style' : 'Kart Üslubu'}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALLOWED_CARD_STYLES.map((style) => {
                const active = resolved.components.cardStyle === style;
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...resolved,
                        presetId: 'custom',
                        components: { ...resolved.components, cardStyle: style },
                      })
                    }
                    className={`px-3 py-2 rounded-lg border font-label text-[12px] font-medium transition-colors ${
                      active
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface/80 text-on-surface border-outline hover:border-outline-strong'
                    }`}
                  >
                    {isEn ? CARD_STYLE_LABELS[style].en : CARD_STYLE_LABELS[style].az}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-medium text-on-surface">
                {isEn ? 'Card Corner Radius' : 'Kart Künc Radiusu'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {ALLOWED_CARD_RADII.map((radius) => {
                  const active = resolved.components.cardRadius === radius;
                  return (
                    <button
                      key={radius}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resolved,
                          presetId: 'custom',
                          components: { ...resolved.components, cardRadius: radius },
                        })
                      }
                      className={`px-2.5 py-2 rounded-lg border font-label text-[12px] font-medium transition-colors ${
                        active
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface/80 text-on-surface border-outline hover:border-outline-strong'
                      }`}
                    >
                      {isEn ? CARD_RADIUS_LABELS[radius].en : CARD_RADIUS_LABELS[radius].az}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-medium text-on-surface">
                {isEn ? 'Product Image Ratio' : 'Məhsul Şəkli Nisbəti'}
              </span>
              <div className="grid grid-cols-3 gap-2">
                {ALLOWED_IMAGE_RATIOS.map((ratio) => {
                  const active = resolved.components.cardImageRatio === ratio;
                  return (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resolved,
                          presetId: 'custom',
                          components: { ...resolved.components, cardImageRatio: ratio },
                        })
                      }
                      className={`px-2 py-2 rounded-lg border font-label text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface/80 text-on-surface border-outline hover:border-outline-strong'
                      }`}
                    >
                      {isEn ? IMAGE_RATIO_LABELS[ratio].en : IMAGE_RATIO_LABELS[ratio].az}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-medium text-on-surface">
                {isEn ? 'Primary Button Variant' : 'Düymə Forması'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {ALLOWED_BUTTON_VARIANTS.map((variant) => {
                  const active = resolved.components.buttonVariant === variant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resolved,
                          presetId: 'custom',
                          components: { ...resolved.components, buttonVariant: variant },
                        })
                      }
                      className={`px-2.5 py-2 rounded-lg border font-label text-[12px] font-medium transition-colors ${
                        active
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface/80 text-on-surface border-outline hover:border-outline-strong'
                      }`}
                    >
                      {isEn
                        ? BUTTON_VARIANT_LABELS[variant].en
                        : BUTTON_VARIANT_LABELS[variant].az}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-medium text-on-surface">
                {isEn ? 'Badge Style' : 'Nişan (Badge) Üslubu'}
              </span>
              <div className="grid grid-cols-1 gap-2">
                {ALLOWED_BADGE_STYLES.map((badge) => {
                  const active = resolved.components.badgeStyle === badge;
                  return (
                    <button
                      key={badge}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resolved,
                          presetId: 'custom',
                          components: { ...resolved.components, badgeStyle: badge },
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg border font-label text-[12px] font-medium transition-colors text-left ${
                        active
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface/80 text-on-surface border-outline hover:border-outline-strong'
                      }`}
                    >
                      {isEn ? BADGE_STYLE_LABELS[badge].en : BADGE_STYLE_LABELS[badge].az}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 rounded-xl px-4 py-3 border border-outline bg-surface/80 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <div>
                <div className="font-label text-[13px] font-medium text-on-surface">
                  {isEn ? 'Enable Glassmorphism' : 'Şüşə Effektini (Glassmorphism) Aktiv Et'}
                </div>
                <div className="font-body text-[11px] text-on-surface-variant">
                  {isEn
                    ? 'Applies backdrop blur on frosted storefront headers, drawers, and cards.'
                    : 'Vitrin başlıqlarına, panellərə və buzlu kartlara arxa plan bulanıqlığı əlavə edir.'}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={glassOn}
              onChange={(e) =>
                onChange({
                  ...resolved,
                  presetId: 'custom',
                  effects: {
                    enableGlassmorphism: e.target.checked,
                  },
                })
              }
              className="w-4 h-4 accent-primary cursor-pointer"
            />
          </label>
        </div>
      </div>

      <aside className="lg:col-span-5 lg:sticky lg:top-6 flex flex-col gap-4">
        <div className="glass-surface rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-headline text-[14px] font-semibold text-on-surface">
              {isEn ? 'Live Mini Storefront Preview' : 'Canlı Mini Vitrin Önizləməsi'}
            </span>
            <span className="font-mono text-[10px] text-on-surface-variant">
              {resolved.components.cardStyle} · {resolved.components.cardRadius}
            </span>
          </div>

          <div
            className="rounded-xl p-4 border transition-all flex flex-col gap-4"
            style={{
              backgroundColor: resolved.colors.background,
              borderColor: resolved.colors.border,
              color: resolved.colors.textPrimary,
              fontFamily: `"${resolved.typography.bodyFont}", sans-serif`,
            }}
          >
            <div
              className="flex items-center justify-between px-3 py-2 rounded-lg border"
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
                {isEn ? 'ATELIER STORE' : 'ATELYE VİTRİN'}
              </span>
              <span
                className="text-[10px] font-medium px-2 py-0.5"
                style={previewBadgeStyle}
              >
                {isEn ? 'NEW DROP' : 'YENİ SEÇİM'}
              </span>
            </div>

            <div className="p-3.5 transition-all flex flex-col gap-3" style={previewCardStyle}>
              <div
                className="w-full rounded-lg overflow-hidden relative flex items-center justify-center border"
                style={{
                  aspectRatio: cardAspectRatio,
                  borderRadius: `calc(${cardRadiusPx} * 0.65)`,
                  borderColor: resolved.colors.border,
                  background: `linear-gradient(135deg, ${resolved.colors.primary}22 0%, ${resolved.colors.accent}28 100%)`,
                }}
              >
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-sm"
                  style={{
                    backgroundColor: resolved.colors.surface,
                    color: resolved.colors.primary,
                    border: `1px solid ${resolved.colors.border}`,
                  }}
                >
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <span
                  className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-semibold"
                  style={previewBadgeStyle}
                >
                  {isEn ? 'BESTSELLER' : 'ƏN ÇOX SATILAN'}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h3
                    className="text-[15px] font-semibold leading-snug"
                    style={{
                      fontFamily: `"${resolved.typography.headingFont}", sans-serif`,
                      color: resolved.colors.textPrimary,
                    }}
                  >
                    {isEn ? 'Signature Grooming Set' : 'Premium Baxım Dəsti'}
                  </h3>
                  <span
                    className="text-[14px] font-semibold shrink-0"
                    style={{
                      fontFamily: `"${resolved.typography.monoFont}", monospace`,
                      color: resolved.colors.textPrimary,
                    }}
                  >
                    89.00 ₼
                  </span>
                </div>
                <p
                  className="text-[12px] leading-relaxed"
                  style={{ color: resolved.colors.textSecondary }}
                >
                  {AZ_SAMPLE_LINE}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  className="flex-1 px-3.5 py-2 text-[12px] font-semibold transition-opacity hover:opacity-90"
                  style={previewButtonStyle}
                >
                  {isEn ? 'Add to Cart' : 'Səbətə Əlavə Et'}
                </button>
                <span
                  className="px-2.5 py-2 text-[11px] font-medium border"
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

            <div className="flex items-center justify-between text-[11px] pt-1">
              <span style={{ color: resolved.colors.textSecondary }}>
                {resolved.typography.headingFont} / {resolved.typography.bodyFont}
              </span>
              <span
                className="font-semibold"
                style={{
                  color: hasContrastIssue ? '#DC2626' : '#15803D',
                  fontFamily: `"${resolved.typography.monoFont}", monospace`,
                }}
              >
                {hasContrastIssue
                  ? isEn
                    ? 'WCAG CHECK NEEDED'
                    : 'KONTRAST DÜZƏLDİN'
                  : 'WCAG AA PASS'}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
