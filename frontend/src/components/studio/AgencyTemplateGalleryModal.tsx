import { useMemo, useState } from 'react';
import {
  Check,
  Filter,
  LayoutGrid,
  LayoutTemplate,
  Layers,
  Palette,
  PanelBottom,
  PanelTop,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  SquareMousePointer,
  X,
} from 'lucide-react';
import {
  AGENCY_TEMPLATES,
  AGENCY_TEMPLATE_CATEGORIES,
  applyAgencyTemplateToDoc,
  composeMixAndMatchDoc,
  type AgencyTemplate,
  type AgencyTemplateCategory,
  type MixAndMatchSelection,
} from '@/data/agencyTemplates';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { tr, useTranslation } from '@/i18n/useTranslation';
import type { StoreConfigDocument } from '@/types/api';

export interface AgencyTemplateGalleryModalProps {
  open: boolean;
  onClose: () => void;
  currentDoc: StoreConfigDocument;
  onApply: (nextDoc: StoreConfigDocument, label: string) => void;
}

type ModalTab = 'gallery' | 'mix';
type MixSlotKey = keyof MixAndMatchSelection;

interface SlotMeta {
  key: MixSlotKey;
  label: (locale: 'az' | 'en' | 'ru') => string;
  icon: typeof Palette;
}

const MIX_SLOTS: readonly SlotMeta[] = [
  {
    key: 'theme',
    label: (locale) => tr(locale, 'Tema & Rənglər', 'Theme & Colors', 'Тема и цвета'),
    icon: Palette,
  },
  {
    key: 'header',
    label: (locale) => tr(locale, 'Başlıq (Header)', 'Header', 'Шапка (Header)'),
    icon: PanelTop,
  },
  {
    key: 'hero',
    label: (locale) => tr(locale, 'Hero Bölməsi', 'Hero Section', 'Hero-секция'),
    icon: LayoutTemplate,
  },
  {
    key: 'category',
    label: (locale) => tr(locale, 'Kateqoriyalar', 'Categories', 'Категории'),
    icon: LayoutGrid,
  },
  {
    key: 'productCard',
    label: (locale) => tr(locale, 'Məhsul Kartı', 'Product Card', 'Карточка товара'),
    icon: SquareMousePointer,
  },
  {
    key: 'filter',
    label: (locale) => tr(locale, 'Filtrlər', 'Filters', 'Фильтры'),
    icon: Filter,
  },
  {
    key: 'pdp',
    label: (locale) => tr(locale, 'Məhsul Səhifəsi (PDP)', 'Product Page (PDP)', 'Страница товара (PDP)'),
    icon: Layers,
  },
  {
    key: 'footer',
    label: (locale) => tr(locale, 'Altlıq (Footer)', 'Footer', 'Подвал (Footer)'),
    icon: PanelBottom,
  },
];

function buildUniformSelection(templateId: string): MixAndMatchSelection {
  return {
    theme: templateId,
    header: templateId,
    hero: templateId,
    category: templateId,
    productCard: templateId,
    filter: templateId,
    pdp: templateId,
    footer: templateId,
  };
}

function getSlotArchetype(tpl: AgencyTemplate, slot: MixSlotKey): string {
  if (slot === 'theme') {
    return `${tpl.swatches[1]}`;
  }
  return tpl.archetypes[slot];
}

function formatShortKey(value: string): string {
  return value.replace(/[-_]+/g, ' ');
}

function getCategoryLabel(
  categoryId: AgencyTemplateCategory,
  locale: 'az' | 'en' | 'ru',
): string {
  const found = AGENCY_TEMPLATE_CATEGORIES.find((cat) => cat.id === categoryId);
  if (!found) return categoryId;
  return tr(locale, found.az, found.en, found.ru);
}

export function TemplateWireframe({ swatches }: { swatches: AgencyTemplate['swatches'] }) {
  const bg = swatches[0] ?? '#f8fafc';
  const accent = swatches[1] ?? '#2563eb';
  const surface = swatches[2] ?? '#ffffff';
  const ink = swatches[3] ?? '#0f172a';

  return (
    <div
      className="atg-wireframe"
      aria-hidden="true"
      style={{
        backgroundColor: bg,
        borderColor: `${ink}1f`,
      }}
    >
      <div
        className="atg-wf-header"
        style={{
          backgroundColor: surface,
          borderBottomColor: `${ink}1a`,
        }}
      >
        <span className="atg-wf-brand" style={{ backgroundColor: ink }} />
        <div className="atg-wf-nav">
          <span style={{ backgroundColor: `${ink}44` }} />
          <span style={{ backgroundColor: `${ink}33` }} />
          <span style={{ backgroundColor: `${ink}33` }} />
        </div>
        <span className="atg-wf-dot" style={{ backgroundColor: accent }} />
      </div>

      <div
        className="atg-wf-hero"
        style={{
          backgroundColor: surface,
          borderColor: `${ink}14`,
        }}
      >
        <div className="atg-wf-hero-copy">
          <span className="atg-wf-bar-lg" style={{ backgroundColor: ink }} />
          <span className="atg-wf-bar-sm" style={{ backgroundColor: `${ink}55` }} />
          <span className="atg-wf-cta" style={{ backgroundColor: accent }} />
        </div>
        <div
          className="atg-wf-hero-media"
          style={{
            background: `linear-gradient(135deg, ${accent}33, ${ink}1a)`,
          }}
        />
      </div>

      <div className="atg-wf-grid">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="atg-wf-card"
            style={{
              backgroundColor: surface,
              borderColor: `${ink}14`,
            }}
          >
            <div
              className="atg-wf-card-img"
              style={{
                backgroundColor: idx % 2 === 0 ? `${accent}22` : `${ink}12`,
              }}
            />
            <span className="atg-wf-card-line" style={{ backgroundColor: `${ink}55` }} />
            <span className="atg-wf-card-price" style={{ backgroundColor: accent }} />
          </div>
        ))}
      </div>

      <div
        className="atg-wf-footer"
        style={{
          backgroundColor: ink,
        }}
      >
        <span style={{ backgroundColor: `${bg}aa` }} />
        <span style={{ backgroundColor: `${bg}66` }} />
        <span style={{ backgroundColor: accent }} />
      </div>
    </div>
  );
}

export function AgencyTemplateGalleryModal({
  open,
  onClose,
  currentDoc,
  onApply,
}: AgencyTemplateGalleryModalProps) {
  const { locale } = useTranslation();
  const defaultTemplateId = AGENCY_TEMPLATES[0]?.id ?? '';

  const [tab, setTab] = useState<ModalTab>('gallery');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<AgencyTemplateCategory | 'all'>('all');
  const [selection, setSelection] = useState<MixAndMatchSelection>(() =>
    buildUniformSelection(defaultTemplateId),
  );

  const totalCount = AGENCY_TEMPLATES.length;

  const templatesById = useMemo(() => {
    const map = new Map<string, AgencyTemplate>();
    for (const tpl of AGENCY_TEMPLATES) {
      map.set(tpl.id, tpl);
    }
    return map;
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = new Map<AgencyTemplateCategory, number>();
    for (const tpl of AGENCY_TEMPLATES) {
      counts.set(tpl.category, (counts.get(tpl.category) ?? 0) + 1);
    }
    return counts;
  }, []);

  const templatesByCategory = useMemo(() => {
    const grouped = new Map<AgencyTemplateCategory, AgencyTemplate[]>();
    for (const cat of AGENCY_TEMPLATE_CATEGORIES) {
      grouped.set(cat.id, []);
    }
    for (const tpl of AGENCY_TEMPLATES) {
      const bucket = grouped.get(tpl.category) ?? [];
      bucket.push(tpl);
      grouped.set(tpl.category, bucket);
    }
    return grouped;
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return AGENCY_TEMPLATES.filter((tpl) => {
      if (activeCategory !== 'all' && tpl.category !== activeCategory) {
        return false;
      }
      if (!q) return true;

      const localized = tr(locale, tpl.az, tpl.en, tpl.ru);
      const archetypeValues = Object.values(tpl.archetypes).join(' ');
      const haystack = [
        tpl.id,
        tpl.category,
        getCategoryLabel(tpl.category, locale),
        localized.name,
        localized.tagline,
        localized.description,
        tpl.az.name,
        tpl.en.name,
        tpl.ru.name,
        archetypeValues,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [activeCategory, locale, searchQuery]);

  const themeTemplate = templatesById.get(selection.theme) ?? AGENCY_TEMPLATES[0];

  const handleApplyTemplate = (tpl: AgencyTemplate) => {
    const localized = tr(locale, tpl.az, tpl.en, tpl.ru);
    const nextDoc = applyAgencyTemplateToDoc(currentDoc, tpl);
    onApply(nextDoc, localized.name);
  };

  const handleOpenMixWithTemplate = (tpl: AgencyTemplate) => {
    setSelection(buildUniformSelection(tpl.id));
    setTab('mix');
  };

  const handleSlotChange = (slot: MixSlotKey, templateId: string) => {
    setSelection((prev) => ({
      ...prev,
      [slot]: templateId,
    }));
  };

  const handleApplyMix = () => {
    const nextDoc = composeMixAndMatchDoc(currentDoc, selection);
    const label = tr(locale, 'Mix & Match Dizayn', 'Mix & Match Design', 'Микс и Матч дизайн');
    onApply(nextDoc, label);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={tr(
        locale,
        'Dizayn Şablon Qalereyası',
        'Design Template Gallery',
        'Галерея дизайн-шаблонов',
      )}
      description={tr(
        locale,
        `${totalCount} peşəkar vitrin şablonundan birini tətbiq edin və ya bölmələri Mix & Match ilə birləşdirin.`,
        `Apply one of ${totalCount} curated storefront templates or combine zones with Mix & Match.`,
        `Примените один из ${totalCount} профессиональных шаблонов или скомбинируйте зоны в Mix & Match.`,
      )}
    >
      <div className="atg-root">
        <div
          className="atg-tabs"
          role="tablist"
          aria-label={tr(locale, 'Qalereya rejimləri', 'Gallery modes', 'Режимы галереи')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'gallery'}
            className={cn('atg-tab', tab === 'gallery' && 'is-active')}
            onClick={() => setTab('gallery')}
          >
            <LayoutGrid size={15} aria-hidden />
            <span>
              {tr(
                locale,
                `Qalereya (${totalCount})`,
                `Gallery (${totalCount})`,
                `Галерея (${totalCount})`,
              )}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'mix'}
            className={cn('atg-tab', tab === 'mix' && 'is-active')}
            onClick={() => setTab('mix')}
          >
            <Shuffle size={15} aria-hidden />
            <span>{tr(locale, 'Mix & Match', 'Mix & Match', 'Mix & Match')}</span>
          </button>
        </div>

        {tab === 'gallery' ? (
          <>
            <div className="atg-toolbar">
              <div className="atg-search">
                <Search size={15} className="atg-search__icon" aria-hidden />
                <input
                  id="atg-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr(
                    locale,
                    'Ad, təsvir, kateqoriya və ya arxetip üzrə axtar...',
                    'Search by name, tagline, category, or archetype...',
                    'Поиск по названию, описанию, категории или архетипу...',
                  )}
                  aria-label={tr(locale, 'Şablon axtar', 'Search templates', 'Поиск шаблонов')}
                />
                {searchQuery ? (
                  <button
                    type="button"
                    className="atg-search__clear"
                    onClick={() => setSearchQuery('')}
                    aria-label={tr(locale, 'Axtarışı təmizlə', 'Clear search', 'Очистить поиск')}
                  >
                    <X size={14} />
                  </button>
                ) : null}
              </div>

              <div className="atg-cats" role="group" aria-label={tr(locale, 'Kateqoriyalar', 'Categories', 'Категории')}>
                <button
                  type="button"
                  aria-pressed={activeCategory === 'all'}
                  className={cn('atg-cat-pill', activeCategory === 'all' && 'is-active')}
                  onClick={() => setActiveCategory('all')}
                >
                  {tr(
                    locale,
                    `Hamısı (${totalCount})`,
                    `All (${totalCount})`,
                    `Все (${totalCount})`,
                  )}
                </button>
                {AGENCY_TEMPLATE_CATEGORIES.map((cat) => {
                  const count = categoryCounts.get(cat.id) ?? 0;
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={active}
                      className={cn('atg-cat-pill', active && 'is-active')}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      {tr(locale, cat.az, cat.en, cat.ru)} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredTemplates.length === 0 ? (
              <div className="atg-empty">
                <Search size={24} aria-hidden />
                <p>
                  {tr(
                    locale,
                    'Axtarış kriteriyasına uyğun şablon tapılmadı.',
                    'No templates matched your search criteria.',
                    'По вашему запросу шаблоны не найдены.',
                  )}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                  }}
                >
                  {tr(locale, 'Filtrləri sıfırla', 'Reset filters', 'Сбросить фильтры')}
                </Button>
              </div>
            ) : (
              <div className="atg-grid">
                {filteredTemplates.map((tpl) => {
                  const localized = tr(locale, tpl.az, tpl.en, tpl.ru);
                  const categoryLabel = getCategoryLabel(tpl.category, locale);

                  return (
                    <article key={tpl.id} className="atg-card">
                      <TemplateWireframe swatches={tpl.swatches} />

                      <div className="atg-card__head">
                        <div className="atg-card__meta">
                          <Badge tone="info">Tier {tpl.tier}</Badge>
                          <span className="atg-card__cat">{categoryLabel}</span>
                        </div>
                        <div
                          className="atg-swatches"
                          aria-label={tr(locale, 'Rəng palitrası', 'Color palette', 'Цветовая палитра')}
                        >
                          {tpl.swatches.slice(0, 4).map((hex, idx) => (
                            <span
                              key={`${tpl.id}-sw-${idx}`}
                              className="atg-swatch-dot"
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="atg-card__body">
                        <h3 className="atg-card__title">{localized.name}</h3>
                        <p className="atg-card__tagline">{localized.tagline}</p>
                      </div>

                      <div className="atg-tags">
                        <span className="atg-tag" title={`Header: ${tpl.archetypes.header}`}>
                          H: {formatShortKey(tpl.archetypes.header)}
                        </span>
                        <span className="atg-tag" title={`Hero: ${tpl.archetypes.hero}`}>
                          Hero: {formatShortKey(tpl.archetypes.hero)}
                        </span>
                        <span className="atg-tag" title={`Card: ${tpl.archetypes.productCard}`}>
                          Card: {formatShortKey(tpl.archetypes.productCard)}
                        </span>
                        <span className="atg-tag" title={`Filter: ${tpl.archetypes.filter}`}>
                          F: {formatShortKey(tpl.archetypes.filter)}
                        </span>
                        <span className="atg-tag" title={`PDP: ${tpl.archetypes.pdp}`}>
                          PDP: {formatShortKey(tpl.archetypes.pdp)}
                        </span>
                        <span className="atg-tag" title={`Footer: ${tpl.archetypes.footer}`}>
                          Ft: {formatShortKey(tpl.archetypes.footer)}
                        </span>
                      </div>

                      <div className="atg-actions">
                        <Button
                          variant="primary"
                          size="sm"
                          leadingIcon={<Check size={14} />}
                          onClick={() => handleApplyTemplate(tpl)}
                        >
                          {tr(locale, 'Tətbiq et', 'Apply', 'Применить')}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          leadingIcon={<SlidersHorizontal size={14} />}
                          onClick={() => handleOpenMixWithTemplate(tpl)}
                        >
                          {tr(locale, 'Mix & Match', 'Mix & Match', 'Mix & Match')}
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="atg-mix-view">
            <div className="atg-mix-intro">
              <Sparkles size={16} aria-hidden />
              <p>
                {tr(
                  locale,
                  `${totalCount} şablonun istənilən bölməsini bir-biri ilə birləşdirərək öz unikal mağaza dizaynınızı qurun.`,
                  `Combine any zone from any of the ${totalCount} templates to compose your own storefront DNA.`,
                  `Комбинируйте любую зону из любого из ${totalCount} шаблонов, чтобы создать уникальный дизайн витрины.`,
                )}
              </p>
            </div>

            <div className="atg-mix-grid">
              {MIX_SLOTS.map((slot) => {
                const Icon = slot.icon;
                const selectedTpl = templatesById.get(selection[slot.key]) ?? AGENCY_TEMPLATES[0];
                const archetypeValue = selectedTpl ? getSlotArchetype(selectedTpl, slot.key) : '';
                const selectId = `atg-mix-select-${slot.key}`;

                return (
                  <div key={slot.key} className="atg-mix-slot">
                    <div className="atg-mix-slot__head">
                      <label htmlFor={selectId} className="atg-mix-slot__label">
                        <Icon size={14} aria-hidden />
                        <span>{slot.label(locale)}</span>
                      </label>
                      {archetypeValue ? (
                        <Badge tone="neutral">{formatShortKey(archetypeValue)}</Badge>
                      ) : null}
                    </div>

                    <select
                      id={selectId}
                      className="atg-mix-slot__select"
                      value={selection[slot.key]}
                      onChange={(e) => handleSlotChange(slot.key, e.target.value)}
                    >
                      {AGENCY_TEMPLATE_CATEGORIES.map((cat) => {
                        const groupTemplates = templatesByCategory.get(cat.id) ?? [];
                        if (groupTemplates.length === 0) return null;
                        return (
                          <optgroup
                            key={cat.id}
                            label={tr(locale, cat.az, cat.en, cat.ru)}
                          >
                            {groupTemplates.map((tpl) => {
                              const localized = tr(locale, tpl.az, tpl.en, tpl.ru);
                              const valueLabel = getSlotArchetype(tpl, slot.key);
                              return (
                                <option key={tpl.id} value={tpl.id}>
                                  {localized.name} ({formatShortKey(valueLabel)})
                                </option>
                              );
                            })}
                          </optgroup>
                        );
                      })}
                    </select>
                  </div>
                );
              })}
            </div>

            <div className="atg-mix-summary">
              <div className="atg-mix-summary__head">
                <div className="atg-mix-summary__title">
                  <span>
                    {tr(
                      locale,
                      'Birləşdirilmiş Dizayn Xülasəsi',
                      'Combined Design Summary',
                      'Сводка комбинированного дизайна',
                    )}
                  </span>
                  {themeTemplate ? (
                    <div className="atg-swatches" aria-label={tr(locale, 'Əsas palitra', 'Base palette', 'Базовая палитра')}>
                      {themeTemplate.swatches.slice(0, 4).map((hex, idx) => (
                        <span
                          key={`mix-sw-${idx}`}
                          className="atg-swatch-dot"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  leadingIcon={<Sparkles size={14} />}
                  onClick={handleApplyMix}
                >
                  {tr(
                    locale,
                    'Qarışıq Dizaynı Tətbiq Et',
                    'Apply Mixed Design',
                    'Применить смешанный дизайн',
                  )}
                </Button>
              </div>

              <div className="atg-mix-summary__grid">
                {MIX_SLOTS.map((slot) => {
                  const tpl = templatesById.get(selection[slot.key]) ?? AGENCY_TEMPLATES[0];
                  const localized = tpl ? tr(locale, tpl.az, tpl.en, tpl.ru) : null;
                  const value = tpl ? getSlotArchetype(tpl, slot.key) : '—';
                  return (
                    <div key={`summary-${slot.key}`} className="atg-mix-summary__item">
                      <span className="atg-mix-summary__key">{slot.label(locale)}</span>
                      <span className="atg-mix-summary__val">{formatShortKey(value)}</span>
                      {localized ? (
                        <span className="atg-mix-summary__src">{localized.name}</span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
