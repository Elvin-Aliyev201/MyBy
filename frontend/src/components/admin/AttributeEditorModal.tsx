import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { catalogApi } from '@/api/catalogApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Modal } from '@/components/ui/Modal';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';
import {
  CatalogAttributeDataType,
  type AttributeDefinitionResponse,
  type AttributeOptionDto,
  type CatalogAttributeDataTypeValue,
  type CategoryResponse,
} from '@/types/api';

interface AttributeEditorModalProps {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  attribute: AttributeDefinitionResponse | null;
  categories: CategoryResponse[];
  onSaved?: (saved: AttributeDefinitionResponse) => void;
}

const KEY_REGEX = /^[a-z][a-z0-9_]{1,48}$/;

function transliterateForKey(input: string): string {
  const map: Record<string, string> = {
    ə: 'e',
    Ə: 'e',
    ı: 'i',
    İ: 'i',
    ö: 'o',
    Ö: 'o',
    ü: 'u',
    Ü: 'u',
    ğ: 'g',
    Ğ: 'g',
    ş: 's',
    Ş: 's',
    ç: 'c',
    Ç: 'c',
  };
  let out = '';
  for (const ch of input) {
    out += map[ch] ?? ch;
  }
  return out;
}

export function normalizeAttributeKey(raw: string): string {
  const cleaned = transliterateForKey(raw)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return '';
  const prefixed = /^[a-z]/.test(cleaned) ? cleaned : `attr_${cleaned}`;
  return prefixed.slice(0, 49);
}

export function normalizeOptionValue(rawLabel: string): string {
  const cleaned = transliterateForKey(rawLabel)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || `opt_${Date.now().toString(36)}`;
}

function getOptionColorHex(opt: AttributeOptionDto): string {
  const meta = opt.meta as Record<string, unknown> | null | undefined;
  if (meta && typeof meta.colorHex === 'string') {
    return meta.colorHex;
  }
  return '';
}

export function AttributeEditorModal({
  open,
  onClose,
  tenantId,
  attribute,
  categories,
  onSaved,
}: AttributeEditorModalProps) {
  const { t, locale } = useTranslation();
  const queryClient = useQueryClient();
  const isEditing = Boolean(attribute);

  const [displayName, setDisplayName] = useState('');
  const [key, setKey] = useState('');
  const [keyTouched, setKeyTouched] = useState(false);
  const [dataType, setDataType] = useState<CatalogAttributeDataTypeValue>(
    CatalogAttributeDataType.Select,
  );
  const [unit, setUnit] = useState('');
  const [options, setOptions] = useState<AttributeOptionDto[]>([]);
  const [newOptionLabel, setNewOptionLabel] = useState('');
  const [newOptionColor, setNewOptionColor] = useState('');
  const [rangeMin, setRangeMin] = useState('0');
  const [rangeMax, setRangeMax] = useState('1000');
  const [rangeStep, setRangeStep] = useState('1');
  const [categoryScope, setCategoryScope] = useState<string[]>([]);
  const [isFilterable, setIsFilterable] = useState(true);
  const [isSearchable, setIsSearchable] = useState(true);
  const [isRequired, setIsRequired] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (attribute) {
      setDisplayName(attribute.displayName);
      setKey(attribute.key);
      setKeyTouched(true);
      setDataType(attribute.dataType);
      setUnit(attribute.unit ?? '');
      setOptions(attribute.options ? [...attribute.options] : []);
      setRangeMin(String(attribute.rangeBounds?.min ?? 0));
      setRangeMax(String(attribute.rangeBounds?.max ?? 1000));
      setRangeStep(String(attribute.rangeBounds?.step ?? 1));
      setCategoryScope(attribute.categoryScope ? [...attribute.categoryScope] : []);
      setIsFilterable(attribute.isFilterable);
      setIsSearchable(attribute.isSearchable);
      setIsRequired(attribute.isRequired);
    } else {
      setDisplayName('');
      setKey('');
      setKeyTouched(false);
      setDataType(CatalogAttributeDataType.Select);
      setUnit('');
      setOptions([]);
      setRangeMin('0');
      setRangeMax('1000');
      setRangeStep('1');
      setCategoryScope([]);
      setIsFilterable(true);
      setIsSearchable(true);
      setIsRequired(false);
    }
    setNewOptionLabel('');
    setNewOptionColor('');
  }, [open, attribute]);

  const isSelectType =
    dataType === CatalogAttributeDataType.Select ||
    dataType === CatalogAttributeDataType.MultiSelect;
  const isRangeType = dataType === CatalogAttributeDataType.Range;

  function handleAddOption() {
    const raw = newOptionLabel.trim();
    if (!raw) return;

    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    const existingValues = new Set(options.map((o) => o.value.toLowerCase()));
    const next = [...options];
    let added = 0;

    for (const part of parts) {
      const value = normalizeOptionValue(part);
      if (existingValues.has(value.toLowerCase())) {
        continue;
      }
      existingValues.add(value.toLowerCase());
      const color = parts.length === 1 && newOptionColor.trim() ? newOptionColor.trim() : '';
      next.push({
        value,
        label: part,
        meta: color ? { colorHex: color } : undefined,
      });
      added++;
    }

    if (added === 0) {
      toast.error(
        tr(
          locale,
          'Bu seçim artıq siyahıda mövcuddur.',
          'This option already exists in the list.',
          'Этот вариант уже есть в списке.',
        ),
      );
      return;
    }

    setOptions(next);
    setNewOptionLabel('');
    setNewOptionColor('');
  }

  function handleRemoveOption(value: string) {
    setOptions((prev) => prev.filter((o) => o.value !== value));
  }

  function handleUpdateOptionLabel(value: string, label: string) {
    setOptions((prev) =>
      prev.map((o) => (o.value === value ? { ...o, label } : o)),
    );
  }

  function handleToggleCategoryScope(slug: string) {
    setCategoryScope((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const cleanedDisplayName = displayName.trim();
      const cleanedOptions = isSelectType
        ? options
            .filter((o) => o.value.trim() && o.label.trim())
            .map((o) => ({
              value: o.value.trim(),
              label: o.label.trim(),
              meta: o.meta ?? undefined,
            }))
        : null;
      const rangePayload = isRangeType
        ? {
            min: Number(rangeMin),
            max: Number(rangeMax),
            step: Number(rangeStep),
          }
        : null;

      if (attribute) {
        return catalogApi.updateAttribute(tenantId, attribute.id, {
          displayName: cleanedDisplayName,
          dataType,
          unit: unit.trim() || null,
          options: cleanedOptions,
          rangeBounds: rangePayload,
          categoryScope: categoryScope.length > 0 ? categoryScope : null,
          isFilterable,
          isSearchable,
          isRequired,
        });
      }

      return catalogApi.createAttribute(tenantId, {
        key: key.trim().toLowerCase(),
        displayName: cleanedDisplayName,
        dataType,
        unit: unit.trim() || null,
        options: cleanedOptions,
        rangeBounds: rangePayload,
        categoryScope: categoryScope.length > 0 ? categoryScope : null,
        isFilterable,
        isSearchable,
        isRequired,
      });
    },
    onSuccess: (saved) => {
      toast.success(
        tr(
          locale,
          isEditing
            ? `"${saved.displayName}" atributu yeniləndi`
            : `"${saved.displayName}" atributu yaradıldı`,
          isEditing
            ? `Attribute "${saved.displayName}" updated`
            : `Attribute "${saved.displayName}" created`,
          isEditing
            ? `Атрибут «${saved.displayName}» обновлён`
            : `Атрибут «${saved.displayName}» создан`,
        ),
      );
      queryClient.invalidateQueries({ queryKey: ['attributes', tenantId] });
      onSaved?.(saved);
      onClose();
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function handleSubmit() {
    if (!displayName.trim()) {
      toast.error(
        tr(
          locale,
          'Atribut adını daxil edin.',
          'Please enter an attribute display name.',
          'Введите название атрибута.',
        ),
      );
      return;
    }

    if (!isEditing) {
      const normalized = key.trim().toLowerCase();
      if (!KEY_REGEX.test(normalized)) {
        toast.error(
          tr(
            locale,
            'Açar kiçik latın hərfi ilə başlamalı və yalnız a-z, 0-9, _ simvollarından (2–49) ibarət olmalıdır.',
            'Key must start with a lowercase letter and contain 2–49 characters (a-z, 0-9, _).',
            'Ключ должен начинаться с латинской строчной буквы и содержать 2–49 символов (a-z, 0-9, _).',
          ),
        );
        return;
      }
    }

    if (isSelectType && options.filter((o) => o.value.trim() && o.label.trim()).length === 0) {
      toast.error(
        tr(
          locale,
          'Seçim siyahısı üçün ən azı 1 seçim əlavə edin.',
          'Add at least 1 option for Select / Multi-Select.',
          'Добавьте хотя бы 1 вариант для списка выбора.',
        ),
      );
      return;
    }

    if (isRangeType) {
      const minNum = Number(rangeMin);
      const maxNum = Number(rangeMax);
      const stepNum = Number(rangeStep);
      if (!Number.isFinite(minNum) || !Number.isFinite(maxNum) || minNum >= maxNum) {
        toast.error(
          tr(
            locale,
            'Minimum dəyər maksimum dəyərdən kiçik olmalıdır.',
            'Range minimum must be less than maximum.',
            'Минимальное значение должно быть меньше максимального.',
          ),
        );
        return;
      }
      if (!Number.isFinite(stepNum) || stepNum <= 0) {
        toast.error(
          tr(
            locale,
            'Addım dəyəri 0-dan böyük olmalıdır.',
            'Step must be greater than 0.',
            'Шаг должен быть больше 0.',
          ),
        );
        return;
      }
    }

    saveMutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={
        isEditing
          ? `${tr(locale, 'Atributu Redaktə Et', 'Edit Attribute', 'Редактировать атрибут')}: ${attribute?.displayName}`
          : tr(locale, 'Yeni Dinamik Atribut', 'New Dynamic Attribute', 'Новый динамический атрибут')
      }
      description={tr(
        locale,
        'Məhsullarınız üçün fərdi seçimlər, aralıqlar və ya texniki xüsusiyyətlər təyin edin.',
        'Define custom choices, numeric ranges, or technical specs for your products.',
        'Настройте собственные варианты, диапазоны или характеристики для ваших товаров.',
      )}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={saveMutation.isPending}
            onClick={handleSubmit}
          >
            {saveMutation.isPending ? t.common.saving : t.common.save}
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <FormSection
          title={tr(locale, 'Əsas Məlumatlar', 'Basic Information', 'Основные сведения')}
          columns={2}
        >
          <Field label={tr(locale, 'Görünən Ad', 'Display Name', 'Отображаемое имя')}>
            {(id) => (
              <TextInput
                id={id}
                data-autofocus
                type="text"
                placeholder={tr(locale, 'Məs: RAM Yaddaş', 'e.g. RAM Memory', 'Напр.: Оперативная память')}
                value={displayName}
                onChange={(e) => {
                  const next = e.target.value;
                  setDisplayName(next);
                  if (!isEditing && !keyTouched) {
                    setKey(normalizeAttributeKey(next));
                  }
                }}
              />
            )}
          </Field>

          <Field
            label={tr(locale, 'Açar (Key)', 'Attribute Key', 'Ключ (Key)')}
            hint={
              isEditing
                ? tr(locale, 'Mövcud açar dəyişdirilmir', 'Key cannot be changed', 'Ключ нельзя изменить')
                : 'a-z, 0-9, _'
            }
          >
            {(id) => (
              <TextInput
                id={id}
                type="text"
                disabled={isEditing}
                value={key}
                placeholder="ram_gb"
                onChange={(e) => {
                  setKeyTouched(true);
                  setKey(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''));
                }}
              />
            )}
          </Field>

          <Field label={tr(locale, 'Məlumat Tipi', 'Data Type', 'Тип данных')}>
            {(id) => (
              <Select
                id={id}
                value={String(dataType)}
                onChange={(e) => setDataType(Number(e.target.value) as CatalogAttributeDataTypeValue)}
                options={[
                  {
                    value: String(CatalogAttributeDataType.Select),
                    label: tr(locale, 'Tək Seçim (Select)', 'Single Select', 'Один выбор (Select)'),
                  },
                  {
                    value: String(CatalogAttributeDataType.MultiSelect),
                    label: tr(locale, 'Çoxlu Seçim (Multi-Select)', 'Multi-Select', 'Множественный выбор'),
                  },
                  {
                    value: String(CatalogAttributeDataType.Range),
                    label: tr(locale, 'Rəqəmsal Aralıq (Range)', 'Numeric Range', 'Числовой диапазон'),
                  },
                  {
                    value: String(CatalogAttributeDataType.Boolean),
                    label: tr(locale, 'Bəli / Xeyr (Boolean)', 'Yes / No (Boolean)', 'Да / Нет (Boolean)'),
                  },
                  {
                    value: String(CatalogAttributeDataType.Text),
                    label: tr(locale, 'Sərbəst Mətn (Text)', 'Free Text', 'Свободный текст'),
                  },
                ]}
              />
            )}
          </Field>

          <Field label={tr(locale, 'Ölçü Vahidi (ixtiyari)', 'Unit (optional)', 'Ед. изм. (необяз.)')}>
            {(id) => (
              <TextInput
                id={id}
                type="text"
                placeholder="GB, cm, ml, kg..."
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            )}
          </Field>
        </FormSection>

        {isSelectType ? (
          <FormSection
            title={tr(
              locale,
              `Seçimlər (${options.length})`,
              `Options (${options.length})`,
              `Варианты (${options.length})`,
            )}
            description={tr(
              locale,
              'Yeni variant əlavə edin (vergüllə bir neçəsini birdən yaza bilərsiniz, məs: 128 GB, 256 GB, 512 GB).',
              'Add new choices (separate by comma to add multiple at once, e.g. 128 GB, 256 GB, 512 GB).',
              'Добавьте варианты (можно через запятую сразу несколько, напр.: 128 GB, 256 GB, 512 GB).',
            )}
            columns={1}
          >
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <TextInput
                  type="text"
                  placeholder={tr(
                    locale,
                    'Yeni seçim (məs: 256 GB və ya 128 GB, 256 GB)',
                    'New option (e.g. 256 GB or 128 GB, 256 GB)',
                    'Новый вариант (напр.: 256 GB или 128 GB, 256 GB)',
                  )}
                  value={newOptionLabel}
                  onChange={(e) => setNewOptionLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddOption();
                    }
                  }}
                />
              </div>
              <div style={{ width: 96 }}>
                <TextInput
                  type="text"
                  placeholder="#HEX"
                  aria-label={tr(locale, 'Rəng kodu (ixtiyari)', 'Color hex (optional)', 'HEX цвет (необяз.)')}
                  value={newOptionColor}
                  onChange={(e) => setNewOptionColor(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                leadingIcon={<Plus size={16} />}
                onClick={handleAddOption}
              >
                {t.common.add}
              </Button>
            </div>

            {options.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                {options.map((opt) => {
                  const colorHex = getOptionColorHex(opt);
                  return (
                    <div
                      key={opt.value}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px',
                        borderRadius: 'var(--r-small)',
                        border: '1px solid var(--border)',
                        background: 'var(--surface-2)',
                      }}
                    >
                      {colorHex ? (
                        <span
                          style={{
                            width: 14,
                            height: 14,
                            borderRadius: 'var(--r-pill)',
                            background: colorHex,
                            border: '1px solid var(--border)',
                            flexShrink: 0,
                          }}
                        />
                      ) : null}
                      <div style={{ flex: 1, minWidth: 120 }}>
                        <TextInput
                          type="text"
                          value={opt.label}
                          onChange={(e) => handleUpdateOptionLabel(opt.value, e.target.value)}
                          aria-label={opt.value}
                        />
                      </div>
                      <Badge tone="neutral">{opt.value}</Badge>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemoveOption(opt.value)}
                        aria-label={tr(locale, 'Seçimi sil', 'Remove option', 'Удалить вариант')}
                        leadingIcon={<Trash2 size={15} />}
                      />
                    </div>
                  );
                })}
              </div>
            ) : null}
          </FormSection>
        ) : null}

        {isRangeType ? (
          <FormSection
            title={tr(locale, 'Aralıq Sərhədləri', 'Range Bounds', 'Границы диапазона')}
            columns={3}
          >
            <Field label={tr(locale, 'Minimum', 'Minimum', 'Минимум')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  step="any"
                  value={rangeMin}
                  onChange={(e) => setRangeMin(e.target.value)}
                />
              )}
            </Field>
            <Field label={tr(locale, 'Maksimum', 'Maximum', 'Максимум')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  step="any"
                  value={rangeMax}
                  onChange={(e) => setRangeMax(e.target.value)}
                />
              )}
            </Field>
            <Field label={tr(locale, 'Addım', 'Step', 'Шаг')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  step="any"
                  min="0.001"
                  value={rangeStep}
                  onChange={(e) => setRangeStep(e.target.value)}
                />
              )}
            </Field>
          </FormSection>
        ) : null}

        {categories.length > 0 ? (
          <FormSection
            title={tr(locale, 'Kateqoriya Əhatəsi', 'Category Scope', 'Область категорий')}
            description={tr(
              locale,
              'Heç biri seçilməsə bütün kateqoriyalara tətbiq olunur.',
              'Leave empty to apply to all categories.',
              'Оставьте пустым для применения ко всем категориям.',
            )}
            columns={1}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {categories.map((cat) => {
                const selected = categoryScope.includes(cat.slug);
                return (
                  <Button
                    key={cat.id}
                    type="button"
                    size="sm"
                    variant={selected ? 'primary' : 'secondary'}
                    onClick={() => handleToggleCategoryScope(cat.slug)}
                  >
                    {cat.displayName}
                  </Button>
                );
              })}
            </div>
          </FormSection>
        ) : null}

        <FormSection
          title={tr(locale, 'Xüsusiyyətlər', 'Capabilities', 'Параметры')}
          columns={3}
        >
          <Switch
            checked={isFilterable}
            onChange={setIsFilterable}
            label={tr(locale, 'Filtrlənən', 'Filterable', 'Фильтруемый')}
          />
          <Switch
            checked={isSearchable}
            onChange={setIsSearchable}
            label={tr(locale, 'Axtarılan', 'Searchable', 'Индексируемый')}
          />
          <Switch
            checked={isRequired}
            onChange={setIsRequired}
            label={t.common.required}
          />
        </FormSection>
      </div>
    </Modal>
  );
}
