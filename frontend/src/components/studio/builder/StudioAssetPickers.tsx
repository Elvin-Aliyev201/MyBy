import { useEffect, useState, type JSX } from 'react';
import { Minus, Play, Search, Sparkles, Shapes, Video, X } from 'lucide-react';
import {
  studioAssetsApi,
  type DividerCatalogItem,
  type IconCatalogItem,
  type LottieCatalogItem,
  type StockVideoItem,
} from '@/api/studioAssetsApi';
import { DynamicDividerSvg, FALLBACK_DIVIDERS } from '@/lib/dividerCatalog';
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

const VIDEO_CATEGORIES: Array<{ key: string; az: string; en: string; ru: string }> = [
  { key: '', az: 'Hamısı', en: 'All', ru: 'Все' },
  { key: 'commerce', az: 'Mağaza', en: 'Commerce', ru: 'Магазин' },
  { key: 'tech', az: 'Texno', en: 'Tech', ru: 'Техно' },
  { key: 'fashion', az: 'Moda', en: 'Fashion', ru: 'Мода' },
  { key: 'lifestyle', az: 'Lifestyle', en: 'Lifestyle', ru: 'Lifestyle' },
  { key: 'abstract', az: 'Abstrakt', en: 'Abstract', ru: 'Абстракция' },
];

export interface StockVideoPickerFieldProps {
  label: string;
  value?: string | null;
  locale: Locale;
  onChange: (nextUrl: string | null) => void;
}

export function StockVideoPickerField({
  label,
  value,
  locale,
  onChange,
}: StockVideoPickerFieldProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [items, setItems] = useState<StockVideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setHasError(false);
      studioAssetsApi
        .searchStockVideos({
          search: search.trim() || undefined,
          category: category || undefined,
        })
        .then((res) => {
          if (active) setItems(res);
        })
        .catch(() => {
          if (active) {
            setItems([]);
            setHasError(true);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, search, category]);

  return (
    <>
      <Field label={label}>
        {(id) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <TextInput
              id={id}
              type="url"
              placeholder="https://.../hero.mp4"
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value.trim() || null)}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setOpen(true)}
                className="whitespace-nowrap"
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                  <Video size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
                  <span>{tr(locale, 'Stock Video Seç', 'Browse Stock Videos', 'Выбрать сток-видео')}</span>
                </span>
              </Button>
              {value ? (
                <button
                  type="button"
                  onClick={() => onChange(null)}
                  className="text-xs text-[var(--text-2)] hover:text-red-600 flex items-center gap-1"
                >
                  <X size={13} aria-hidden="true" />
                  <span>{tr(locale, 'Təmizlə', 'Clear', 'Очистить')}</span>
                </button>
              ) : null}
            </div>
          </div>
        )}
      </Field>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={tr(locale, 'Stock Video Kitabxanası', 'Stock Video Library', 'Библиотека сток-видео')}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-2)',
              }}
            />
            <TextInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr(locale, 'Video axtar...', 'Search videos...', 'Поиск видео...')}
              style={{ paddingLeft: 32 }}
            />
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {VIDEO_CATEGORIES.map((cat) => {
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
            <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-2)', fontSize: 'var(--fs-13)' }}>
              {tr(locale, 'Yüklənir...', 'Loading...', 'Загрузка...')}
            </div>
          ) : hasError ? (
            <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--danger, #dc2626)', fontSize: 'var(--fs-13)' }}>
              {tr(locale, 'Videolar yüklənərkən xəta baş verdi.', 'Failed to load videos.', 'Не удалось загрузить видео.')}
            </div>
          ) : items.length === 0 ? (
            <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-2)', fontSize: 'var(--fs-13)' }}>
              {tr(locale, 'Video tapılmadı.', 'No videos found.', 'Видео не найдены.')}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 10,
                maxHeight: 420,
                overflowY: 'auto',
              }}
            >
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChange(item.videoUrl);
                    setOpen(false);
                  }}
                  style={{
                    border: value === item.videoUrl ? '2px solid var(--accent)' : '1px solid var(--border)',
                    borderRadius: 'var(--r-control, 10px)',
                    overflow: 'hidden',
                    background: 'var(--surface)',
                    padding: 0,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ position: 'relative', aspectRatio: '16 / 9', background: '#0f1115' }}>
                    {item.previewImageUrl ? (
                      <img
                        src={item.previewImageUrl}
                        alt={item.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : null}
                    <span
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'grid',
                        placeItems: 'center',
                        background: 'rgba(0,0,0,0.22)',
                        color: '#fff',
                      }}
                    >
                      <Play size={22} aria-hidden="true" />
                    </span>
                    <span
                      style={{
                        position: 'absolute',
                        right: 6,
                        bottom: 6,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: 'rgba(0,0,0,0.7)',
                        color: '#fff',
                        fontSize: 10,
                        fontWeight: 600,
                      }}
                    >
                      {item.durationSeconds}s
                    </span>
                  </div>
                  <div style={{ padding: '8px 10px', fontSize: 'var(--fs-12)', fontWeight: 600, color: 'var(--text)' }}>
                    {item.title}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}

const DIVIDER_CATEGORIES: Array<{ key: string; az: string; en: string; ru: string }> = [
  { key: '', az: 'Hamısı', en: 'All', ru: 'Все' },
  { key: 'line', az: 'Xətlər', en: 'Lines', ru: 'Линии' },
  { key: 'wave', az: 'Dalğalar', en: 'Waves', ru: 'Волны' },
  { key: 'geometric', az: 'Həndəsi', en: 'Geometric', ru: 'Геометрия' },
  { key: 'curve', az: 'Qövslər', en: 'Curves', ru: 'Дуги' },
  { key: 'ornament', az: 'Dekorativ', en: 'Ornament', ru: 'Декор' },
];

export interface DividerPickerFieldProps {
  label: string;
  value?: string | null;
  color?: string | null;
  locale: Locale;
  defaultCategory?: string;
  onChange: (nextDividerId: string | null) => void;
}

export function DividerPickerField({
  label,
  value,
  color,
  locale,
  defaultCategory = '',
  onChange,
}: DividerPickerFieldProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(defaultCategory);
  const [items, setItems] = useState<DividerCatalogItem[]>(FALLBACK_DIVIDERS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    studioAssetsApi
      .searchDividers({
        search: query.trim() || undefined,
        category: category || undefined,
      })
      .then((res) => {
        if (!cancelled) setItems(res);
      })
      .catch(() => {
        if (!cancelled) {
          const term = query.trim().toLowerCase();
          const filtered = FALLBACK_DIVIDERS.filter((item) => {
            if (category && item.category !== category) return false;
            if (!term) return true;
            return (
              item.name.toLowerCase().includes(term) ||
              item.id.toLowerCase().includes(term) ||
              item.category.toLowerCase().includes(term)
            );
          });
          setItems(filtered);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, query, category]);

  const activeId = value && value !== 'none' ? value : null;
  const activeItem = activeId ? FALLBACK_DIVIDERS.find((d) => d.id === activeId) : null;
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
                width: 44,
                height: 26,
                borderRadius: 'var(--r-small)',
                border: '1px solid var(--border)',
                background: 'var(--surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: color || 'var(--text-1)',
                overflow: 'hidden',
                flexShrink: 0,
                padding: '0 2px',
              }}
            >
              {activeId ? (
                <DynamicDividerSvg
                  dividerId={activeId}
                  color={color || 'var(--text-1)'}
                  heightPx={20}
                  position="inline"
                />
              ) : (
                <Minus size={14} style={{ color: 'var(--text-2)' }} />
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
                color: activeId ? 'var(--text-1)' : 'var(--text-2)',
              }}
            >
              {activeItem
                ? activeItem.name
                : activeId ?? tr(locale, 'Xətt / Keçid yoxdur', 'No divider selected', 'Не выбрано')}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setOpen(true)}
            >
              {tr(locale, 'Xətt / Keçid Seç', 'Pick divider', 'Выбрать')}
            </Button>
            {activeId ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={clearLabel}
                title={clearLabel}
                leadingIcon={<X size={13} />}
                onClick={() => onChange('none')}
              />
            ) : null}
          </div>
        )}
      </Field>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={tr(locale, 'SVG Xətlər və Keçidlər', 'SVG Lines & Dividers', 'SVG-линии и разделители')}
        size="lg"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <TextInput
            value={query}
            placeholder={tr(locale, 'Xətt və ya forma axtar...', 'Search lines or shapes...', 'Поиск линий или форм...')}
            leading={<Search size={15} />}
            data-autofocus
            onChange={(e) => setQuery(e.target.value)}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {DIVIDER_CATEGORIES.map((cat) => {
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
            <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-2)', fontSize: 'var(--fs-13)' }}>
              {tr(locale, 'Yüklənir...', 'Loading...', 'Загрузка...')}
            </div>
          ) : items.length === 0 ? (
            <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-2)', fontSize: 'var(--fs-13)' }}>
              {tr(locale, 'Uyğun xətt tapılmadı.', 'No matching dividers found.', 'Подходящие линии не найдены.')}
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
                const selected = activeId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange(item.id);
                      setOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      padding: 10,
                      borderRadius: 'var(--r-small)',
                      border: selected ? '2px solid var(--accent)' : '1px solid var(--border)',
                      background: 'var(--surface-2)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        height: 44,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 'var(--r-small)',
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        overflow: 'hidden',
                        padding: item.isStrokeOnly ? '0 8px' : 0,
                        color: color || 'var(--accent, #2563eb)',
                      }}
                    >
                      <DynamicDividerSvg
                        dividerId={item.id}
                        color={color || 'var(--accent, #2563eb)'}
                        heightPx={item.isStrokeOnly ? 22 : 34}
                        position="inline"
                        catalog={items}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontSize: 'var(--fs-12)', fontWeight: 600, color: 'var(--text-1)' }}>
                        {item.name}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--text-2)', textTransform: 'uppercase' }}>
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
