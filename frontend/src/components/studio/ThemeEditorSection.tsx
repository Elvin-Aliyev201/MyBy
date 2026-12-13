import { useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Palette,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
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
  mergeThemeWithDefaults,
  pickReadableTextColor,
} from '@/lib/themeTokens';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ColorField, Switch } from '@/components/ui/Controls';
import { Field, Select } from '@/components/ui/Field';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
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
    <div className="studio-grid studio-grid--theme">
      <div className="studio-col">
        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Palette size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>{isEn ? 'Curated Theme Presets' : 'Hazır Tema Şablonları'}</span>
            </span>
          }
          description={
            isEn
              ? 'Apply a complete WCAG-verified palette, font stack, and component style in one click.'
              : '1 kliklə WCAG kontrast yoxlamasından keçmiş rəng palitrası, şrift və komponent üslubunu tətbiq edin.'
          }
          actions={<Badge tone="neutral">{resolved.presetId ?? 'custom'}</Badge>}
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
                        Aa Əə
                      </span>
                      <span
                        className="preset__sample-btn"
                        style={{
                          background: preset.theme.colors.primary,
                          color: preset.theme.colors.onPrimary,
                          fontFamily: `"${preset.theme.typography.bodyFont}", sans-serif`,
                        }}
                      >
                        {isEn ? 'Add' : 'Səbətə at'}
                      </span>
                    </div>
                    <div className="preset__body">
                      <h3 className="preset__name">
                        {isEn ? preset.nameEn : preset.nameAz}
                      </h3>
                      <p className="preset__desc">
                        {isEn ? preset.descriptionEn : preset.descriptionAz}
                      </p>
                      <p className="preset__font">
                        {preset.theme.typography.headingFont}
                        {preset.theme.typography.bodyFont !== preset.theme.typography.headingFont
                          ? ` + ${preset.theme.typography.bodyFont}`
                          : ''}
                      </p>
                      <div className="preset__swatches" aria-label={isEn ? 'Palette' : 'Palitra'}>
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
                        {active ? (isEn ? 'Selected' : 'Seçilib') : isEn ? 'Use Preset' : 'İstifadə et'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
            {resolved.presetId === 'custom' && (
              <p className="custom-note">
                {isEn
                  ? 'You have custom overrides layered on top of the preset.'
                  : 'Hazır temaya əsaslanan fərdi dəyişiklikləriniz var.'}
              </p>
            )}
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <ShieldCheck size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>{isEn ? 'Color Palette & WCAG Contrast' : 'Rəng Palitrası & WCAG Kontrast'}</span>
            </span>
          }
          description={
            isEn
              ? 'Every foreground/background pair must meet WCAG AA (≥ 4.5:1) to pass publication.'
              : 'Dərc etməzdən əvvəl bütün əsas mətn/fon cütlükləri WCAG AA (≥ 4.5:1) tələbinə cavab verməlidir.'
          }
          actions={
            <Button
              variant={hasContrastIssue ? 'primary' : 'secondary'}
              size="sm"
              leadingIcon={<Wand2 size={15} />}
              onClick={handleAutoFixContrast}
            >
              {isEn ? 'Auto-fix Contrast' : 'Avtomatik Kontrast Düzəlt'}
            </Button>
          }
        >
          <PanelSection title={isEn ? 'WCAG AA Contrast Readout' : 'WCAG AA Kontrast Yoxlaması'}>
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
                        {check.pass ? 'PASS' : 'FAIL'} {check.ratio.toFixed(2)}:1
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

          <PanelSection title={isEn ? 'Theme Colors' : 'Tema Rəngləri'}>
            <div className="color-grid">
              {COLOR_FIELDS.map((field) => (
                <ColorField
                  key={field.key}
                  label={isEn ? field.labelEn : field.labelAz}
                  value={resolved.colors[field.key]}
                  onChange={(hex) => updateColors({ [field.key]: hex })}
                />
              ))}
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Type size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>{isEn ? 'Typography & Font Pairings' : 'Tipoqrafiya & Şrift Cütlükləri'}</span>
            </span>
          }
          description={
            isEn
              ? 'Choose a curated Latin + Azerbaijani (Ə, Ğ, İ, Ö, Ş, Ü, Ç) safe font pairing.'
              : 'Azərbaycan əlifbasını (Ə, Ğ, İ, Ö, Ş, Ü, Ç) tam dəstəkləyən şrift cütlüyü seçin.'
          }
        >
          <PanelSection title={isEn ? 'Curated Pairings' : 'Şrift Cütlükləri'}>
            <div
              className="font-list"
              role="radiogroup"
              aria-label={isEn ? 'Typography & Font Pairings' : 'Şrift cütlüyü'}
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
                      Əa
                    </span>
                    <span className="font-option__text">
                      <span className="font-option__name">
                        {isEn ? pairing.labelEn : pairing.labelAz}
                      </span>
                      <span
                        className="font-option__glyphs"
                        style={{ fontFamily: `"${pairing.bodyFont}", sans-serif` }}
                      >
                        {AZ_SAMPLE_LINE}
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

          <PanelSection title={isEn ? 'Custom Font Overrides' : 'Fərdi Şrift Seçimi'}>
            <div className="form-section__grid form-section__grid--3">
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
                <Field key={fontField.key} label={fontField.label}>
                  {(id) => (
                    <Select
                      id={id}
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
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
              <span>{isEn ? 'Global Component Controls' : 'Qlobal Komponent İdarəetməsi'}</span>
            </span>
          }
          description={
            isEn
              ? 'Control card surfaces, corner radii, aspect ratios, buttons, badges, and glass effects.'
              : 'Kart səthini, küncləri, şəkil nisbətini, düymə formasını, nişanları və şüşə effektini tənzimləyin.'
          }
        >
          <PanelSection title={isEn ? 'Card Surface Style' : 'Kart Üslubu'}>
            <div
              className="style-options"
              style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}
              role="radiogroup"
              aria-label={isEn ? 'Card Surface Style' : 'Kart Üslubu'}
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
                      {isEn ? CARD_STYLE_LABELS[style].en : CARD_STYLE_LABELS[style].az}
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
                  {isEn ? 'Card Corner Radius' : 'Kart Künc Radiusu'}
                </span>
                <Segmented<ThemeCardRadius>
                  size="sm"
                  label={isEn ? 'Card Corner Radius' : 'Kart Künc Radiusu'}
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
                    label: isEn ? CARD_RADIUS_LABELS[radius].en : CARD_RADIUS_LABELS[radius].az,
                  }))}
                />
              </div>

              <div className="field">
                <span className="field__label">
                  {isEn ? 'Product Image Ratio' : 'Məhsul Şəkli Nisbəti'}
                </span>
                <Segmented<ThemeImageRatio>
                  size="sm"
                  label={isEn ? 'Product Image Ratio' : 'Məhsul Şəkli Nisbəti'}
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
                    label: isEn ? IMAGE_RATIO_LABELS[ratio].en : IMAGE_RATIO_LABELS[ratio].az,
                  }))}
                />
              </div>
            </div>
          </PanelSection>

          <PanelSection title={isEn ? 'Primary Button Variant' : 'Düymə Forması'}>
            <div
              className="button-options"
              style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}
              role="radiogroup"
              aria-label={isEn ? 'Primary Button Variant' : 'Düymə Forması'}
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
                      {isEn
                        ? BUTTON_VARIANT_LABELS[variant].en
                        : BUTTON_VARIANT_LABELS[variant].az}
                    </span>
                  </button>
                );
              })}
            </div>
          </PanelSection>

          <PanelSection title={isEn ? 'Badge Style' : 'Nişan (Badge) Üslubu'}>
            <Segmented<ThemeBadgeStyle>
              size="sm"
              label={isEn ? 'Badge Style' : 'Nişan (Badge) Üslubu'}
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
                label: isEn ? BADGE_STYLE_LABELS[badge].en : BADGE_STYLE_LABELS[badge].az,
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
              label={
                isEn
                  ? 'Enable Glassmorphism'
                  : 'Şüşə Effektini (Glassmorphism) Aktiv Et'
              }
              description={
                isEn
                  ? 'Applies backdrop blur on frosted storefront headers, drawers, and cards.'
                  : 'Vitrin başlıqlarına, panellərə və buzlu kartlara arxa plan bulanıqlığı əlavə edir.'
              }
            />
          </PanelSection>
        </Panel>
      </div>

      <aside className="studio-preview studio-preview--sticky">
        <Panel
          title={isEn ? 'Live Mini Storefront Preview' : 'Canlı Mini Vitrin Önizləməsi'}
          actions={
            <Badge tone="neutral">
              {resolved.components.cardStyle} · {resolved.components.cardRadius}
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
                  {isEn ? 'ATELIER STORE' : 'ATELYE VİTRİN'}
                </span>
                <span
                  className="text-[10px] font-medium px-2 py-0.5"
                  style={previewBadgeStyle}
                >
                  {isEn ? 'NEW DROP' : 'YENİ SEÇİM'}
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
                    borderRadius: `calc(${cardRadiusPx} * 0.65)`,
                    borderColor: resolved.colors.border,
                    background: `linear-gradient(135deg, ${resolved.colors.primary}22 0%, ${resolved.colors.accent}28 100%)`,
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shadow-sm"
                    style={{
                      backgroundColor: resolved.colors.surface,
                      color: resolved.colors.primary,
                      border: `1px solid ${resolved.colors.border}`,
                    }}
                  >
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <span
                    className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-semibold"
                    style={previewBadgeStyle}
                  >
                    {isEn ? 'BESTSELLER' : 'ƏN ÇOX SATILAN'}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3
                      className="text-[14px] font-semibold leading-snug"
                      style={{
                        fontFamily: `"${resolved.typography.headingFont}", sans-serif`,
                        color: resolved.colors.textPrimary,
                      }}
                    >
                      {isEn ? 'Signature Grooming Set' : 'Premium Baxım Dəsti'}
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
                    {AZ_SAMPLE_LINE}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    className="flex-1 px-3 py-1.5 text-[12px] font-semibold transition-opacity hover:opacity-90"
                    style={previewButtonStyle}
                  >
                    {isEn ? 'Add to Cart' : 'Səbətə Əlavə Et'}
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
                    ? isEn
                      ? 'WCAG CHECK NEEDED'
                      : 'KONTRAST DÜZƏLDİN'
                    : 'WCAG AA PASS'}
                </Badge>
              </div>
            </div>
          </PanelSection>
        </Panel>
      </aside>
    </div>
  );
}
