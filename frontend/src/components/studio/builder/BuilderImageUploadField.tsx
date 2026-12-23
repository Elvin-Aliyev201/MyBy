import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Images, Search, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { catalogApi } from '@/api/catalogApi';
import { studioAssetsApi, type StockPhotoItem } from '@/api/studioAssetsApi';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import type { Locale } from '@/i18n/types';
import { tr } from '@/i18n/useTranslation';
import { extractProblemMessage, resolveMediaUrl } from '@/lib/format';

export interface BuilderImageUploadFieldProps {
  tenantId: string;
  label: string;
  value: string | null | undefined;
  locale: Locale;
  onChange: (nextUrl: string | null) => void;
}

const STOCK_CATEGORIES: Array<{
  key: string;
  az: string;
  en: string;
  ru: string;
}> = [
  { key: '', az: 'Hamısı', en: 'All', ru: 'Все' },
  { key: 'electronics', az: 'Elektronika', en: 'Electronics', ru: 'Электроника' },
  { key: 'fashion', az: 'Moda', en: 'Fashion', ru: 'Мода' },
  { key: 'beauty', az: 'Gözəllik', en: 'Beauty', ru: 'Красота' },
  { key: 'home', az: 'Ev', en: 'Home', ru: 'Дом' },
  { key: 'minimal', az: 'Minimal', en: 'Minimal', ru: 'Минимал' },
  { key: 'banner', az: 'Banner', en: 'Banner', ru: 'Баннер' },
];

function formatPreviewName(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const lastSlash = trimmed.lastIndexOf('/');
  if (lastSlash >= 0 && lastSlash < trimmed.length - 1) {
    return trimmed.slice(lastSlash + 1);
  }
  return trimmed;
}

export function BuilderImageUploadField({
  tenantId,
  label,
  value,
  locale,
  onChange,
}: BuilderImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [stockQuery, setStockQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [stockCategory, setStockCategory] = useState('');
  const [stockPhotos, setStockPhotos] = useState<StockPhotoItem[]>([]);
  const [stockLoading, setStockLoading] = useState(false);

  const resolvedUrl = resolveMediaUrl(value);

  useEffect(() => {
    if (!stockOpen) return;
    const handle = window.setTimeout(() => {
      setDebouncedQuery(stockQuery.trim());
    }, 300);
    return () => window.clearTimeout(handle);
  }, [stockQuery, stockOpen]);

  useEffect(() => {
    if (!stockOpen) return;
    let cancelled = false;
    setStockLoading(true);
    studioAssetsApi
      .searchStockPhotos({
        search: debouncedQuery || undefined,
        category: stockCategory || undefined,
      })
      .then((items) => {
        if (!cancelled) {
          setStockPhotos(items);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStockPhotos([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setStockLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [stockOpen, debouncedQuery, stockCategory]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !tenantId) return;

    setUploading(true);
    try {
      const response = await catalogApi.uploadMedia(tenantId, file);
      onChange(response.url);
      toast.success(
        tr(
          locale,
          'Şəkil uğurla yükləndi.',
          'Image uploaded successfully.',
          'Изображение успешно загружено.',
        ),
      );
    } catch (error) {
      toast.error(extractProblemMessage(error));
    } finally {
      setUploading(false);
    }
  }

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
                placeholder="https://..."
                style={{ flex: 1, minWidth: 0 }}
                onChange={(e) => onChange(e.target.value || null)}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={uploading || !tenantId}
                leadingIcon={<Upload size={14} />}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading
                  ? tr(locale, 'Yüklənir...', 'Uploading...', 'Загрузка...')
                  : tr(locale, 'Yüklə', 'Upload', 'Загрузить')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leadingIcon={<Images size={14} />}
                onClick={() => setStockOpen(true)}
              >
                {tr(locale, 'Stok', 'Stock', 'Сток')}
              </Button>
            </div>

            {resolvedUrl ? (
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
                <img
                  src={resolvedUrl}
                  alt=""
                  style={{
                    width: 52,
                    height: 38,
                    objectFit: 'cover',
                    borderRadius: 'var(--r-small)',
                    border: '1px solid var(--border)',
                    flexShrink: 0,
                  }}
                />
                <span
                  title={value ?? resolvedUrl}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    fontSize: 'var(--fs-12)',
                    color: 'var(--text-2)',
                  }}
                >
                  {formatPreviewName(value ?? resolvedUrl)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={clearLabel}
                  title={clearLabel}
                  leadingIcon={<X size={13} />}
                  onClick={() => onChange(null)}
                />
              </div>
            ) : null}
          </div>
        )}
      </Field>

      <Modal
        open={stockOpen}
        onClose={() => setStockOpen(false)}
        title={tr(locale, 'Stok şəkil seçin', 'Choose stock photo', 'Выберите стоковое фото')}
        size="lg"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <TextInput
            value={stockQuery}
            placeholder={tr(locale, 'Şəkil axtar...', 'Search photos...', 'Поиск фото...')}
            leading={<Search size={15} />}
            data-autofocus
            onChange={(e) => setStockQuery(e.target.value)}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {STOCK_CATEGORIES.map((cat) => {
              const active = stockCategory === cat.key;
              return (
                <button
                  key={cat.key || 'all'}
                  type="button"
                  onClick={() => setStockCategory(cat.key)}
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

          {stockLoading ? (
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
          ) : stockPhotos.length === 0 ? (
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
                'Uyğun şəkil tapılmadı.',
                'No matching photos found.',
                'Подходящие фото не найдены.',
              )}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                gap: 10,
                maxHeight: 420,
                overflowY: 'auto',
                paddingRight: 2,
              }}
            >
              {stockPhotos.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => {
                    onChange(photo.url);
                    setStockOpen(false);
                  }}
                  style={{
                    position: 'relative',
                    padding: 0,
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-small)',
                    overflow: 'hidden',
                    background: 'var(--surface-2)',
                    cursor: 'pointer',
                    aspectRatio: '4 / 3',
                    textAlign: 'left',
                  }}
                  title={photo.alt || photo.photographer}
                >
                  <img
                    src={photo.thumbUrl || photo.url}
                    alt={photo.alt || ''}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      left: 6,
                      right: 6,
                      bottom: 6,
                      padding: '3px 6px',
                      borderRadius: 'var(--r-small)',
                      background: 'color-mix(in srgb, var(--text-1, var(--ink, black)) 68%, transparent)',
                      color: 'var(--surface)',
                      fontSize: 11,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {photo.photographer}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
