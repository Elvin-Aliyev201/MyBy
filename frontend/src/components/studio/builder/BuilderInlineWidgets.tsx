import { useMemo, useState, type CSSProperties } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Field, Select, TextInput } from '@/components/ui/Field';
import type { Locale } from '@/i18n/types';
import { tr } from '@/i18n/useTranslation';
import { slugify } from '@/lib/format';
import type {
  AttributeDefinitionConfig,
  ConfigFilterType,
  ConfigMatchStrategy,
  ConfigPlacementSlot,
  FilterWidgetConfig,
  NavigationItemConfig,
  NavigationTargetType,
  SearchWidgetConfig,
  StoreConfigDocument,
} from '@/types/api';

export interface BuilderInlineWidgetsProps {
  doc: StoreConfigDocument;
  blockType: string;
  locale: Locale;
  onChangeDoc: (next: StoreConfigDocument) => void;
}

const COMPATIBLE_FILTER_TYPES: Record<string, ConfigFilterType[]> = {
  range: ['range_slider'],
  category: ['checkbox', 'radio', 'dropdown', 'pill_select'],
  select: ['checkbox', 'radio', 'dropdown', 'pill_select', 'color_swatch'],
  'multi-select': ['checkbox', 'dropdown', 'pill_select', 'color_swatch'],
  boolean: ['radio', 'toggle'],
};

const cardBoxStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  padding: 10,
  borderRadius: 'var(--r-control)',
  border: '1px solid var(--border)',
  background: 'var(--surface-2)',
};

const itemRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  padding: '6px 8px',
  borderRadius: 'var(--r-small)',
  border: '1px solid var(--border)',
  background: 'var(--surface)',
  minWidth: 0,
};

function resolveAttributeDataType(
  attrKey: string,
  attributes: AttributeDefinitionConfig[],
): string | null {
  if (attrKey === 'built_in:price') return 'range';
  if (attrKey === 'built_in:category') return 'category';
  return attributes.find((attr) => attr.key === attrKey)?.dataType ?? null;
}

function getCompatibleFilterTypes(
  attrKey: string,
  attributes: AttributeDefinitionConfig[],
): ConfigFilterType[] {
  const dataType = resolveAttributeDataType(attrKey, attributes);
  if (!dataType) return [];
  return COMPATIBLE_FILTER_TYPES[dataType] ?? [];
}

function getFilterTypeLabel(type: ConfigFilterType, locale: Locale): string {
  switch (type) {
    case 'checkbox':
      return tr(locale, 'Çek qutusu (checkbox)', 'Checkbox', 'Флажок (checkbox)');
    case 'radio':
      return tr(locale, 'Tək seçim (radio)', 'Radio', 'Переключатель (radio)');
    case 'dropdown':
      return tr(locale, 'Açılan siyahı (dropdown)', 'Dropdown', 'Выпадающий список');
    case 'range_slider':
      return tr(locale, 'Aralıq sürüşdürücüsü', 'Range slider', 'Ползунок диапазона');
    case 'toggle':
      return tr(locale, 'Aktiv/Passiv (toggle)', 'Toggle', 'Тумблер (toggle)');
    case 'color_swatch':
      return tr(locale, 'Rəng nümunəsi', 'Color swatch', 'Образцы цвета');
    case 'pill_select':
      return tr(locale, 'Həb seçimi (pill)', 'Pill select', 'Кнопки выбора (pill)');
  }
}

function ensureActiveSlot(
  activeSlots: string[],
  slot: ConfigPlacementSlot,
): string[] {
  return activeSlots.includes(slot) ? activeSlots : [...activeSlots, slot];
}

function FilterGroupInline({
  doc,
  locale,
  onChangeDoc,
}: {
  doc: StoreConfigDocument;
  locale: Locale;
  onChangeDoc: (next: StoreConfigDocument) => void;
}) {
  const [displayName, setDisplayName] = useState('');
  const [targetAttr, setTargetAttr] = useState('built_in:price');
  const [filterType, setFilterType] = useState<ConfigFilterType>('range_slider');

  const attributeOptions = useMemo(
    () => [
      {
        value: 'built_in:price',
        label: tr(locale, 'Qiymət (built_in:price)', 'Price (built_in:price)', 'Цена (built_in:price)'),
      },
      {
        value: 'built_in:category',
        label: tr(
          locale,
          'Kateqoriya (built_in:category)',
          'Category (built_in:category)',
          'Категория (built_in:category)',
        ),
      },
      ...doc.attributes.map((attr) => ({
        value: attr.key,
        label: `${attr.displayName || attr.key} (${attr.dataType})`,
      })),
    ],
    [doc.attributes, locale],
  );

  const compatibleTypes = useMemo(
    () => getCompatibleFilterTypes(targetAttr, doc.attributes),
    [targetAttr, doc.attributes],
  );

  const effectiveFilterType: ConfigFilterType | undefined = compatibleTypes.includes(filterType)
    ? filterType
    : compatibleTypes[0];

  function handleTargetAttrChange(nextAttr: string) {
    setTargetAttr(nextAttr);
    const nextCompat = getCompatibleFilterTypes(nextAttr, doc.attributes);
    if (nextCompat.length > 0 && !nextCompat.includes(filterType)) {
      setFilterType(nextCompat[0]);
    }
  }

  function handleAddFilter() {
    const trimmed = displayName.trim();
    if (!trimmed) {
      toast.error(
        tr(
          locale,
          'Filtr adını daxil edin.',
          'Please enter a filter display name.',
          'Введите название фильтра.',
        ),
      );
      return;
    }
    if (!effectiveFilterType) {
      toast.error(
        tr(
          locale,
          'Bu atribut üçün uyğun filtr növü mövcud deyil.',
          'No compatible filter type for this attribute.',
          'Для этого атрибута нет совместимого типа фильтра.',
        ),
      );
      return;
    }

    const targetSlot: ConfigPlacementSlot =
      doc.semanticLayout?.aside.sidebarPosition === 'right' ? 'right_sidebar' : 'left_sidebar';
    const baseSlug = slugify(trimmed) || 'filter';
    const nextFilter: FilterWidgetConfig = {
      id: `flt-${baseSlug}-${Date.now().toString(36).slice(-4)}`,
      displayName: trimmed,
      targetAttributes: [targetAttr],
      filterType: effectiveFilterType,
      placementSlot: targetSlot,
      sortOrder: doc.filters.filter((f) => f.placementSlot === targetSlot).length + 1,
      collapsedByDefault: false,
      enabled: true,
    };

    onChangeDoc({
      ...doc,
      modules: { ...doc.modules, filters: true },
      filters: [...doc.filters, nextFilter],
      layout: {
        ...doc.layout,
        activeSlots: ensureActiveSlot(doc.layout.activeSlots, targetSlot),
      },
    });
    setDisplayName('');
    toast.success(
      tr(
        locale,
        `«${nextFilter.displayName}» filtri əlavə edildi.`,
        `Filter "${nextFilter.displayName}" added.`,
        `Фильтр «${nextFilter.displayName}» добавлен.`,
      ),
    );
  }

  function handleRemoveFilter(filterId: string) {
    onChangeDoc({
      ...doc,
      filters: doc.filters.filter((f) => f.id !== filterId),
    });
  }

  const removeLabel = tr(locale, 'Sil', 'Remove', 'Удалить');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={cardBoxStyle}>
        <strong style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
          {tr(locale, 'Mövcud Filtrlər', 'Active Filters', 'Фильтры')} ({doc.filters.length})
        </strong>
        {doc.filters.length === 0 ? (
          <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}>
            {tr(
              locale,
              'Hələ heç bir filtr əlavə edilməyib.',
              'No filters configured yet.',
              'Фильтры пока не добавлены.',
            )}
          </span>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {doc.filters.map((item) => (
              <div key={item.id} style={itemRowStyle}>
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      fontSize: 'var(--fs-12)',
                      fontWeight: 600,
                      color: 'var(--text)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.displayName}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--fs-11)',
                      color: 'var(--text-3)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.targetAttributes.join(', ')} · {getFilterTypeLabel(item.filterType, locale)}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={removeLabel}
                  title={removeLabel}
                  leadingIcon={<Trash2 size={13} />}
                  onClick={() => handleRemoveFilter(item.id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={cardBoxStyle}>
        <strong style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
          {tr(locale, '+ Filtr əlavə et', '+ Add Filter', '+ Добавить фильтр')}
        </strong>

        <Field label={tr(locale, 'Görünən Ad', 'Display Name', 'Название')}>
          {(id) => (
            <TextInput
              id={id}
              value={displayName}
              placeholder={tr(locale, 'Məs: Qiymət', 'e.g. Price', 'Напр: Цена')}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          )}
        </Field>

        <Field label={tr(locale, 'Hədəf Atribut', 'Target Attribute', 'Целевой атрибут')}>
          {(id) => (
            <Select
              id={id}
              value={targetAttr}
              options={attributeOptions}
              onChange={(e) => handleTargetAttrChange(e.target.value)}
            />
          )}
        </Field>

        <Field label={tr(locale, 'Filtr Növü', 'Filter Type', 'Тип фильтра')}>
          {(id) => (
            <Select
              id={id}
              value={effectiveFilterType ?? ''}
              disabled={compatibleTypes.length === 0}
              options={
                compatibleTypes.length > 0
                  ? compatibleTypes.map((ft) => ({
                      value: ft,
                      label: getFilterTypeLabel(ft, locale),
                    }))
                  : [
                      {
                        value: '',
                        label: tr(
                          locale,
                          'Uyğun filtr növü yoxdur',
                          'No compatible filter types',
                          'Нет совместимых типов',
                        ),
                      },
                    ]
              }
              onChange={(e) => setFilterType(e.target.value as ConfigFilterType)}
            />
          )}
        </Field>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={compatibleTypes.length === 0}
          leadingIcon={<Plus size={14} />}
          onClick={handleAddFilter}
        >
          {tr(locale, 'Əlavə et', 'Add', 'Добавить')}
        </Button>
      </div>
    </div>
  );
}

function NavLinksInline({
  doc,
  locale,
  onChangeDoc,
}: {
  doc: StoreConfigDocument;
  locale: Locale;
  onChangeDoc: (next: StoreConfigDocument) => void;
}) {
  const [label, setLabel] = useState('');
  const [targetType, setTargetType] = useState<NavigationTargetType>('home');
  const [targetValue, setTargetValue] = useState('');
  const [pageContent, setPageContent] = useState('');

  const navItems = doc.navigation ?? [];

  function getTargetTypeLabel(type: NavigationTargetType): string {
    switch (type) {
      case 'home':
        return tr(locale, 'Ana Səhifə (home)', 'Home (home)', 'Главная (home)');
      case 'track_order':
        return tr(locale, 'Sifarişi izlə (track_order)', 'Track Order (track_order)', 'Отслеживание заказа');
      case 'category':
        return tr(locale, 'Kateqoriya (category)', 'Category (category)', 'Категория (category)');
      case 'page':
        return tr(locale, 'Səhifə (page)', 'Page (page)', 'Страница (page)');
      case 'url':
        return tr(locale, 'Xarici Link (url)', 'External URL (url)', 'Ссылка (url)');
    }
  }

  function formatTargetSummary(item: NavigationItemConfig): string {
    if (item.targetType === 'home' || item.targetType === 'track_order') {
      return getTargetTypeLabel(item.targetType);
    }
    return item.targetValue
      ? `${item.targetType}: ${item.targetValue}`
      : item.targetType;
  }

  function handleAddLink() {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      toast.error(
        tr(
          locale,
          'Link adını daxil edin.',
          'Please enter a link label.',
          'Введите название ссылки.',
        ),
      );
      return;
    }

    const trimmedValue = targetValue.trim();
    if (targetType === 'url' && !trimmedValue) {
      toast.error(
        tr(
          locale,
          'Link URL ünvanını daxil edin.',
          'Please enter a target URL.',
          'Введите URL ссылки.',
        ),
      );
      return;
    }

    if (targetType === 'category' && !trimmedValue) {
      toast.error(
        tr(
          locale,
          'Kateqoriya slug-ını daxil edin.',
          'Please enter a category slug.',
          'Введите slug категории.',
        ),
      );
      return;
    }

    const baseSlug = slugify(trimmedLabel) || 'link';
    const resolvedTargetValue =
      targetType === 'page'
        ? trimmedValue || baseSlug
        : targetType === 'category' || targetType === 'url'
          ? trimmedValue
          : '';

    const nextItem: NavigationItemConfig = {
      id: `nav-${baseSlug}-${Date.now().toString(36).slice(-4)}`,
      label: trimmedLabel,
      targetType,
      targetValue: resolvedTargetValue,
      pageTitle: targetType === 'page' ? trimmedLabel : null,
      pageContent: targetType === 'page' ? pageContent.trim() || null : null,
      placementSlot: 'header',
      sortOrder: navItems.filter((n) => n.placementSlot === 'header').length + 1,
      enabled: true,
    };

    onChangeDoc({
      ...doc,
      navigation: [...navItems, nextItem],
      layout: {
        ...doc.layout,
        activeSlots: ensureActiveSlot(doc.layout.activeSlots, 'header'),
      },
    });
    setLabel('');
    setTargetValue('');
    setPageContent('');
    toast.success(
      tr(
        locale,
        `«${nextItem.label}» menyu linki əlavə edildi.`,
        `Navigation link "${nextItem.label}" added.`,
        `Ссылка меню «${nextItem.label}» добавлена.`,
      ),
    );
  }

  function handleRemoveLink(navId: string) {
    onChangeDoc({
      ...doc,
      navigation: navItems.filter((n) => n.id !== navId),
    });
  }

  const removeLabel = tr(locale, 'Sil', 'Remove', 'Удалить');
  const needsTargetValue =
    targetType === 'category' || targetType === 'page' || targetType === 'url';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={cardBoxStyle}>
        <strong style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
          {tr(locale, 'Menyu Linkləri', 'Navigation Links', 'Ссылки меню')} ({navItems.length})
        </strong>
        {navItems.length === 0 ? (
          <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}>
            {tr(
              locale,
              'Hələ heç bir menyu linki əlavə edilməyib.',
              'No navigation links configured yet.',
              'Ссылки меню пока не добавлены.',
            )}
          </span>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {navItems.map((item) => (
              <div key={item.id} style={itemRowStyle}>
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      fontSize: 'var(--fs-12)',
                      fontWeight: 600,
                      color: 'var(--text)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.label}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--fs-11)',
                      color: 'var(--text-3)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatTargetSummary(item)}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={removeLabel}
                  title={removeLabel}
                  leadingIcon={<Trash2 size={13} />}
                  onClick={() => handleRemoveLink(item.id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={cardBoxStyle}>
        <strong style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
          {tr(locale, '+ Menyu linki əlavə et', '+ Add Link', '+ Добавить ссылку')}
        </strong>

        <Field label={tr(locale, 'Link Mətni', 'Label', 'Название')}>
          {(id) => (
            <TextInput
              id={id}
              value={label}
              placeholder={tr(locale, 'Məs: Haqqımızda', 'e.g. About Us', 'Напр: О нас')}
              onChange={(e) => setLabel(e.target.value)}
            />
          )}
        </Field>

        <Field label={tr(locale, 'Hədəf Növü', 'Target Type', 'Тип назначения')}>
          {(id) => (
            <Select
              id={id}
              value={targetType}
              options={(['home', 'track_order', 'category', 'page', 'url'] as NavigationTargetType[]).map(
                (type) => ({
                  value: type,
                  label: getTargetTypeLabel(type),
                }),
              )}
              onChange={(e) => {
                setTargetType(e.target.value as NavigationTargetType);
                setTargetValue('');
              }}
            />
          )}
        </Field>

        {needsTargetValue ? (
          <Field
            label={
              targetType === 'url'
                ? tr(locale, 'URL Ünvanı', 'Target URL', 'URL адрес')
                : tr(locale, 'Slug', 'Slug', 'Slug')
            }
          >
            {(id) => (
              <TextInput
                id={id}
                value={targetValue}
                placeholder={
                  targetType === 'url'
                    ? 'https://...'
                    : targetType === 'category'
                      ? 'electronics'
                      : 'about-us'
                }
                onChange={(e) => setTargetValue(e.target.value)}
              />
            )}
          </Field>
        ) : null}

        {targetType === 'page' ? (
          <Field label={tr(locale, 'Səhifə Məzmunu', 'Page Content', 'Содержимое страницы')}>
            {(id) => (
              <textarea
                id={id}
                className="builder-textarea"
                value={pageContent}
                placeholder={tr(
                  locale,
                  'Səhifənin mətnini daxil edin...',
                  'Enter page content...',
                  'Введите текст страницы...',
                )}
                onChange={(e) => setPageContent(e.target.value)}
              />
            )}
          </Field>
        ) : null}

        <Button
          type="button"
          variant="primary"
          size="sm"
          leadingIcon={<Plus size={14} />}
          onClick={handleAddLink}
        >
          {tr(locale, 'Əlavə et', 'Add', 'Добавить')}
        </Button>
      </div>
    </div>
  );
}

function SearchWidgetInline({
  doc,
  blockType,
  locale,
  onChangeDoc,
}: {
  doc: StoreConfigDocument;
  blockType: 'search_bar' | 'sidebar_search';
  locale: Locale;
  onChangeDoc: (next: StoreConfigDocument) => void;
}) {
  const targetSlots: ConfigPlacementSlot[] =
    blockType === 'search_bar' ? ['header'] : ['left_sidebar', 'right_sidebar'];

  const preferredSlot: ConfigPlacementSlot =
    blockType === 'search_bar'
      ? 'header'
      : doc.semanticLayout?.aside.sidebarPosition === 'right'
        ? 'right_sidebar'
        : 'left_sidebar';

  const slotWidget = doc.search.find((s) => targetSlots.includes(s.placementSlot));
  const activeWidget = slotWidget ?? doc.search[0];

  function updateSearchWidget(widgetId: string, patch: Partial<SearchWidgetConfig>) {
    onChangeDoc({
      ...doc,
      modules: { ...doc.modules, search: true },
      search: doc.search.map((s) => (s.id === widgetId ? { ...s, ...patch } : s)),
    });
  }

  function handleCreateSearchWidget() {
    const nextWidget: SearchWidgetConfig = {
      id: `srch-${preferredSlot}-${Date.now().toString(36).slice(-4)}`,
      displayName: tr(locale, 'Axtarış', 'Search', 'Поиск'),
      placeholder: tr(locale, 'Məhsul axtar...', 'Search products...', 'Поиск товаров...'),
      builtInFields: ['title', 'sku', 'description'],
      targetAttributes: [],
      placementSlot: preferredSlot,
      matchStrategy: 'contains',
      minChars: 2,
      sortOrder: doc.search.filter((s) => s.placementSlot === preferredSlot).length + 1,
      enabled: true,
    };

    onChangeDoc({
      ...doc,
      modules: { ...doc.modules, search: true },
      search: [...doc.search, nextWidget],
      layout: {
        ...doc.layout,
        activeSlots: ensureActiveSlot(doc.layout.activeSlots, preferredSlot),
      },
    });
    toast.success(
      tr(
        locale,
        'Axtarış widget-i əlavə edildi.',
        'Search widget added.',
        'Виджет поиска добавлен.',
      ),
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {activeWidget ? (
        <div style={cardBoxStyle}>
          <strong style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
            {tr(locale, 'Axtarış Ayarları', 'Search Settings', 'Настройки поиска')}
          </strong>

          <Field label={tr(locale, 'Placeholder Mətni', 'Placeholder', 'Подсказка (placeholder)')}>
            {(id) => (
              <TextInput
                id={id}
                value={activeWidget.placeholder}
                placeholder={tr(locale, 'Məhsul axtar...', 'Search products...', 'Поиск товаров...')}
                onChange={(e) =>
                  updateSearchWidget(activeWidget.id, { placeholder: e.target.value })
                }
              />
            )}
          </Field>

          <Field label={tr(locale, 'Uyğunluq Strategiyası', 'Match Strategy', 'Стратегия совпадения')}>
            {(id) => (
              <Select
                id={id}
                value={activeWidget.matchStrategy}
                options={[
                  {
                    value: 'contains',
                    label: tr(locale, 'Daxilində (contains)', 'Contains', 'Содержит (contains)'),
                  },
                  {
                    value: 'prefix',
                    label: tr(locale, 'Başlanğıcı ilə (prefix)', 'Prefix', 'По началу (prefix)'),
                  },
                ]}
                onChange={(e) =>
                  updateSearchWidget(activeWidget.id, {
                    matchStrategy: e.target.value as ConfigMatchStrategy,
                  })
                }
              />
            )}
          </Field>
        </div>
      ) : null}

      {!slotWidget ? (
        <div style={cardBoxStyle}>
          <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
            {tr(
              locale,
              'Bu zona üçün ayrıca axtarış widget-i yoxdur.',
              'No search widget is configured for this slot yet.',
              'Для этой зоны виджет поиска ещё не настроен.',
            )}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leadingIcon={<Plus size={14} />}
            onClick={handleCreateSearchWidget}
          >
            {tr(
              locale,
              '+ Axtarış widget-i əlavə et',
              '+ Add Search Widget',
              '+ Добавить виджет поиска',
            )}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function BuilderInlineWidgets({
  doc,
  blockType,
  locale,
  onChangeDoc,
}: BuilderInlineWidgetsProps) {
  if (blockType === 'filter_group') {
    return <FilterGroupInline doc={doc} locale={locale} onChangeDoc={onChangeDoc} />;
  }
  if (blockType === 'nav_links') {
    return <NavLinksInline doc={doc} locale={locale} onChangeDoc={onChangeDoc} />;
  }
  if (blockType === 'search_bar' || blockType === 'sidebar_search') {
    return (
      <SearchWidgetInline
        doc={doc}
        blockType={blockType}
        locale={locale}
        onChangeDoc={onChangeDoc}
      />
    );
  }
  return null;
}
