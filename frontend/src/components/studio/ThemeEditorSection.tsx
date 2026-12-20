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
import { tr } from '@/i18n/useTranslation';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ColorField, Switch } from '@/components/ui/Controls';
import { Field, Select } from '@/components/ui/Field';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import type { Locale } from '@/i18n/types';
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
  '4:3': '4 / 3',
};

export function ThemeEditorSection({
  theme,
  onChange,
  locale,
}: ThemeEditorSectionProps) {
  const resolved = useMemo(() => mergeThemeWithDefaults(theme), [theme]);
  const sampleLine = tr(
    locale,
    'Əla keyfiyyətli məhsullar — Ödənişsiz çatdırılma',
    'High-quality products — Free delivery',
    'Товары высокого качества — Бесплатная доставка',
  );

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

  function handleApplyFontPairing(headingFont: string, bodyFont: string, monoFont: string) {
    onChange({
      ...resolved,
      presetId: 'custom',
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
    <div
      className="studio-grid studio-grid--theme items-start"
      style={{ alignItems: 'start' }}
    >
      <div className="studio-col">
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
                      onChange={(e) =>
                        onChange({
                          ...resolved,
                          presetId: 'custom',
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
                    {tr(locale, 'ƏN ÇOX SATILAN', 'BESTSELLER', 'ХИТ ПРОДАЖ')}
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
