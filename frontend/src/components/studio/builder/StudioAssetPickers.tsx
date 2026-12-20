import { useEffect, useState, type JSX } from 'react';
import { Search, Sparkles, Shapes, X } from 'lucide-react';
import {
  studioAssetsApi,
  type IconCatalogItem,
  type LottieCatalogItem,
} from '@/api/studioAssetsApi';
import { Button } from '@/components/ui/Button';
import { ExternalIcon } from '@/components/ui/ExternalIcon';
import { Field, TextInput } from '@/components/ui/Field';
import { LottiePlayer } from '@/components/ui/LottiePlayer';
import { Modal } from '@/components/ui/Modal';
import type { Locale } from '@/i18n/types';
import { tr } from '@/i18n/useTranslation';

const ICON_PREFIX_TABS: Array<{ key: string; label: string }> = [
  { key: '', label: 'Hamısı' },
  { key: 'lucide', label: 'Lucide' },
  { key: 'ph', label: 'Phosphor' },
  { key: 'tabler', label: 'Tabler' },
  { key: 'heroicons', label: 'Heroicons' },
];

const LOTTIE_CATEGORIES: Array<{ key: string; az: string; en: string; ru: string }> = [
  { key: '', az: 'Hamısı', en: 'All', ru: 'Все' },
  { key: 'hero', az: 'Hero', en: 'Hero', ru: 'Hero' },
  { key: 'promo', az: 'Promo', en: 'Promo', ru: 'Промо' },
  { key: 'delivery', az: 'Çatdırılma', en: 'Delivery', ru: 'Доставка' },
  { key: 'trust', az: 'Etibar', en: 'Trust', ru: 'Доверие' },
  { key: 'success', az: 'Uğur', en: 'Success', ru: 'Успех' },
  { key: 'empty', az: 'Boş', en: 'Empty', ru: 'Пусто' },
];

export interface IconPickerFieldProps {
  label: string;
  value: string | null | undefined;
  locale: Locale;
  onChange: (nextIconId: string | null) => void;
}

export function IconPickerField({
  label,
  value,
  locale,
  onChange,
}: IconPickerFieldProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [prefix, setPrefix] = useState('');
  const [icons, setIcons] = useState<IconCatalogItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);
    return () => window.clearTimeout(handle);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    studioAssetsApi
      .searchIcons({
        search: debouncedQuery || undefined,
        prefix: prefix || undefined,
        limit: 48,
      })
      .then((items) => {
        if (!cancelled) {
          setIcons(items);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIcons([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, debouncedQuery, prefix]);

  const clearLabel = tr(locale, 'Təmizlə', 'Clear', 'Очистить');

  return (
    <>
      <Field label={label}>
        {() => (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 8px',
              borderRadius: 'var(--r-small)',
              border: '1px solid var(--border)',
              background: 'var(--surface-2)',
              minWidth: 0,
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 'var(--r-small)',
                border: '1px solid var(--border)',
                background: 'var(--surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-1)',
                flexShrink: 0,
              }}
            >
              {value ? (
                <ExternalIcon iconId={value} size={18} />
              ) : (
                <Shapes size={15} style={{ color: 'var(--text-2)' }} />
              )}
            </div>
            <span
              style={{
                flex: 1,
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontSize: 'var(--fs-12)',
                color: value ? 'var(--text-1)' : 'var(--text-2)',
              }}
            >
              {value || tr(locale, 'İkon seçilməyib', 'No icon selected', 'Иконка не выбрана')}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setOpen(true)}
            >
              {tr(locale, 'İkon seç', 'Pick icon', 'Выбрать иконку')}
            </Button>
            {value ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={clearLabel}
                title={clearLabel}
                leadingIcon={<X size={13} />}
                onClick={() => onChange(null)}
              />
            ) : null}
          </div>
        )}
      </Field>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={tr(locale, 'İkon seçin', 'Choose icon', 'Выберите иконку')}
        size="lg"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <TextInput
            value={query}
            placeholder={tr(locale, 'İkon axtar...', 'Search icons...', 'Поиск иконок...')}
            leading={<Search size={15} />}
            data-autofocus
            onChange={(e) => setQuery(e.target.value)}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {ICON_PREFIX_TABS.map((tab) => {
              const active = prefix === tab.key;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => setPrefix(tab.key)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 'var(--r-pill, 999px)',
                    border: active ? '1px solid var(--accent)' : '1px solid var(--border)',
                    background: active ? 'var(--accent)' : 'var(--surface-2)',
                    color: active ? 'var(--on-accent, var(--surface))' : 'var(--text-2)',
                    fontSize: 'var(--fs-12)',
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {tab.key === '' ? tr(locale, 'Hamısı', 'All', 'Все') : tab.label}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div
              style={{
                padding: '32px 0',
                textAlign: 'center',
                color: 'var(--text-2)',
                fontSize: 'var(--fs-13)',
              }}
            >
              {tr(locale, 'Yüklənir...', 'Loading...', 'Загрузка...')}
            </div>
          ) : icons.length === 0 ? (
            <div
              style={{
                padding: '32px 0',
                textAlign: 'center',
                color: 'var(--text-2)',
                fontSize: 'var(--fs-13)',
              }}
            >
              {tr(
                locale,
                'Uyğun ikon tapılmadı.',
                'No matching icons found.',
                'Подходящие иконки не найдены.',
              )}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
                gap: 8,
                maxHeight: 380,
                overflowY: 'auto',
                paddingRight: 2,
              }}
            >
              {icons.map((icon) => {
                const selected = value === icon.id;
                return (
                  <button
                    key={icon.id}
                    type="button"
                    title={icon.id}
                    onClick={() => {
                      onChange(icon.id);
                      setOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      padding: '10px 6px',
                      borderRadius: 'var(--r-small)',
                      border: selected ? '1px solid var(--accent)' : '1px solid var(--border)',
                      background: selected ? 'var(--surface-2)' : 'var(--surface)',
                      color: 'var(--text-1)',
                      cursor: 'pointer',
                      minWidth: 0,
                    }}
                  >
                    <ExternalIcon iconId={icon.id} size={22} />
                    <span
                      style={{
                        width: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontSize: 10,
                        color: 'var(--text-2)',
                        textAlign: 'center',
                      }}
                    >
                      {icon.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}

export interface LottiePickerFieldProps {
  label: string;
  value: string | null | undefined;
  locale: Locale;
  onChange: (nextUrl: string | null) => void;
}

export function LottiePickerField({
  label,
  value,
  locale,
  onChange,
}: LottiePickerFieldProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [items, setItems] = useState<LottieCatalogItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    studioAssetsApi
      .searchLottieAnimations({
        search: query.trim() || undefined,
        category: category || undefined,
      })
      .then((result) => {
        if (!cancelled) {
          setItems(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, query, category]);

  const clearLabel = tr(locale, 'Təmizlə', 'Clear', 'Очистить');

  return (
    <>
      <Field label={label}>
        {(id, describedBy) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <TextInput
                id={id}
                aria-describedby={describedBy}
                value={value ?? ''}
                placeholder="https://.../animation.json"
                style={{ flex: 1, minWidth: 0 }}
                onChange={(e) => onChange(e.target.value || null)}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leadingIcon={<Sparkles size={14} />}
                onClick={() => setOpen(true)}
              >
                {tr(locale, 'Animasiya seç', 'Pick animation', 'Выбрать анимацию')}
              </Button>
              {value ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={clearLabel}
                  title={clearLabel}
                  leadingIcon={<X size={13} />}
                  onClick={() => onChange(null)}
                />
              ) : null}
            </div>

            {value ? (
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-small)',
                  background: 'var(--surface-2)',
                  padding: 8,
                }}
              >
                <LottiePlayer src={value} height={96} />
              </div>
            ) : null}
          </div>
        )}
      </Field>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={tr(locale, 'Animasiya seçin', 'Choose animation', 'Выберите анимацию')}
        size="lg"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <TextInput
            value={query}
            placeholder={tr(
              locale,
              'Animasiya axtar...',
              'Search animations...',
              'Поиск анимаций...',
            )}
            leading={<Search size={15} />}
            data-autofocus
            onChange={(e) => setQuery(e.target.value)}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {LOTTIE_CATEGORIES.map((cat) => {
              const active = category === cat.key;
              return (
                <button
                  key={cat.key || 'all'}
                  type="button"
                  onClick={() => setCategory(cat.key)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 'var(--r-pill, 999px)',
                    border: active ? '1px solid var(--accent)' : '1px solid var(--border)',
                    background: active ? 'var(--accent)' : 'var(--surface-2)',
                    color: active ? 'var(--on-accent, var(--surface))' : 'var(--text-2)',
                    fontSize: 'var(--fs-12)',
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {tr(locale, cat.az, cat.en, cat.ru)}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div
              style={{
                padding: '32px 0',
                textAlign: 'center',
                color: 'var(--text-2)',
                fontSize: 'var(--fs-13)',
              }}
            >
              {tr(locale, 'Yüklənir...', 'Loading...', 'Загрузка...')}
            </div>
          ) : items.length === 0 ? (
            <div
              style={{
                padding: '32px 0',
                textAlign: 'center',
                color: 'var(--text-2)',
                fontSize: 'var(--fs-13)',
              }}
            >
              {tr(
                locale,
                'Uyğun animasiya tapılmadı.',
                'No matching animations found.',
                'Подходящие анимации не найдены.',
              )}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 10,
                maxHeight: 420,
                overflowY: 'auto',
                paddingRight: 2,
              }}
            >
              {items.map((item) => {
                const selected = value === item.url;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange(item.url);
                      setOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      padding: 10,
                      borderRadius: 'var(--r-small)',
                      border: selected ? '1px solid var(--accent)' : '1px solid var(--border)',
                      background: 'var(--surface-2)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        borderRadius: 'var(--r-small)',
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        overflow: 'hidden',
                      }}
                    >
                      <LottiePlayer src={item.url} height={112} />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 'var(--fs-12)',
                          fontWeight: 600,
                          color: 'var(--text-1)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.previewEmoji} {item.name}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          color: 'var(--text-2)',
                          flexShrink: 0,
                        }}
                      >
                        {item.category}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
