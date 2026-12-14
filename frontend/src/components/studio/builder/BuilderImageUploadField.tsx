import { useRef, useState, type ChangeEvent } from 'react';
import { Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { catalogApi } from '@/api/catalogApi';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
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

  const resolvedUrl = resolveMediaUrl(value);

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
  );
}
