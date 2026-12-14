import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { growthApi } from '@/api/growthApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { Field } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';
import type { CategoryResponse } from '@/types/api';
import type { ProductCsvImportResponse } from '@/types/growth';

interface CsvProductImportModalProps {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  categories: CategoryResponse[];
  onImported: () => void;
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n;]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function CsvProductImportModal({
  open,
  onClose,
  tenantId,
  categories,
  onImported,
}: CsvProductImportModalProps) {
  const { locale } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [csvContent, setCsvContent] = useState('');
  const [updateExistingBySku, setUpdateExistingBySku] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ProductCsvImportResponse | null>(null);

  function resetState() {
    setFileName(null);
    setCsvContent('');
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleClose() {
    if (submitting) return;
    resetState();
    onClose();
  }

  function handleDownloadSample() {
    const headers = [
      'sku',
      'title',
      'slug',
      'categorySlug',
      'price',
      'compareAtPrice',
      'currency',
      'stockQuantity',
      'status',
      'description',
    ];
    const categorySlug = categories[0]?.slug ?? 'general';
    const row1 = [
      'SKU-1001',
      tr(locale, 'Klassik Məhsul Nümunəsi', 'Classic Sample Product', 'Классический образец товара'),
      'klassik-mehsul-numunesi',
      categorySlug,
      '49.90',
      '59.90',
      'AZN',
      '25',
      'Active',
      tr(
        locale,
        'Yüksək keyfiyyətli nümunə təsvir',
        'High quality sample description',
        'Качественное описание образца товара',
      ),
    ];
    const row2 = [
      'SKU-1002',
      tr(locale, 'Premium Model Nümunəsi', 'Premium Model Sample', 'Премиум образец модели'),
      'premium-model-numunesi',
      categorySlug,
      '129.00',
      '',
      'AZN',
      '10',
      'Draft',
      tr(
        locale,
        'İkinci nümunə məhsul qeydi',
        'Second sample product entry',
        'Второй пример записи товара',
      ),
    ];

    const sampleCsv =
      '\uFEFF' +
      [headers, row1, row2]
        .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
        .join('\r\n');

    const blob = new Blob([sampleCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hps-products-sample.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    setResult(null);
    try {
      const text = await file.text();
      setFileName(file.name);
      setCsvContent(text);
    } catch {
      toast.error(
        tr(
          locale,
          'CSV faylını oxumaq mümkün olmadı.',
          'Could not read the selected CSV file.',
          'Не удалось прочитать выбранный CSV-файл.',
        ),
      );
    }
  }

  async function handleSubmit() {
    const trimmed = csvContent.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setResult(null);
    try {
      const response = await growthApi.importProductsCsv(tenantId, {
        csvContent: trimmed,
        updateExistingBySku,
      });
      setResult(response);
      if (response.createdCount === 0 && response.updatedCount === 0 && response.errors.length > 0) {
        toast.error(
          tr(
            locale,
            `İdxal uğursuz oldu: ${response.errors.length} xəta aşkarlandı`,
            `Import failed: ${response.errors.length} error(s) found`,
            `Импорт не удался: обнаружено ошибок: ${response.errors.length}`,
          ),
        );
      } else if (response.errors.length > 0) {
        toast.warning(
          tr(
            locale,
            `İdxal xətalarla tamamlandı: ${response.createdCount} yaradıldı, ${response.updatedCount} yeniləndi, ${response.errors.length} xəta`,
            `Import finished with errors: ${response.createdCount} created, ${response.updatedCount} updated, ${response.errors.length} error(s)`,
            `Импорт завершён с ошибками: создано ${response.createdCount}, обновлено ${response.updatedCount}, ошибок: ${response.errors.length}`,
          ),
        );
        onImported();
      } else {
        toast.success(
          tr(
            locale,
            `İdxal tamamlandı: ${response.createdCount} yaradıldı, ${response.updatedCount} yeniləndi`,
            `Import finished: ${response.createdCount} created, ${response.updatedCount} updated`,
            `Импорт завершён: создано ${response.createdCount}, обновлено ${response.updatedCount}`,
          ),
        );
        onImported();
      }
    } catch (err) {
      toast.error(extractProblemMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="lg"
      title={tr(locale, 'CSV İdxal (Toplu Məhsul)', 'CSV Product Import', 'Импорт товаров из CSV')}
      description={tr(
        locale,
        '.csv faylı yükləyin və ya CSV mətnini birbaşa yapışdırın. Mövcud SKU-ları yeniləmək mümkündür.',
        'Upload a .csv file or paste CSV content directly. Existing SKUs can optionally be updated.',
        'Загрузите файл .csv или вставьте CSV-текст напрямую. Существующие SKU можно обновить.',
      )}
      footer={
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
          <Button variant="secondary" disabled={submitting} onClick={handleClose}>
            {tr(locale, 'Bağla', 'Close', 'Закрыть')}
          </Button>
          <Button
            variant="primary"
            disabled={submitting || !csvContent.trim()}
            onClick={() => void handleSubmit()}
          >
            {submitting
              ? tr(locale, 'İdxal edilir...', 'Importing...', 'Импорт...')
              : tr(locale, 'CSV İdxal Et', 'Import CSV', 'Импортировать CSV')}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={handleDownloadSample}
              leadingIcon={<Download size={16} />}
            >
              {tr(locale, 'Nümunə CSV Yüklə', 'Download Sample CSV', 'Скачать образец CSV')}
            </Button>

            <Button
              type="button"
              variant="primary"
              disabled={submitting}
              onClick={() => fileInputRef.current?.click()}
              leadingIcon={<Upload size={16} />}
            >
              {tr(locale, '.csv Faylı Seç', 'Select .csv File', 'Выбрать .csv файл')}
            </Button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                void handleFileSelected(e.target.files?.[0]);
              }}
            />
          </div>

          {fileName ? (
            <Badge tone="info" icon={<FileSpreadsheet size={14} />}>
              {fileName}
            </Badge>
          ) : null}
        </div>

        <Panel
          style={{
            boxShadow: 'none',
            background: 'var(--surface-2)',
            borderRadius: 'var(--r-card)',
          }}
        >
          <PanelSection>
            <Switch
              checked={updateExistingBySku}
              onChange={setUpdateExistingBySku}
              label={tr(
                locale,
                'Mövcud SKU-ları yenilə',
                'Update existing SKUs',
                'Обновлять существующие SKU',
              )}
              description={tr(
                locale,
                'Açıq olduqda, eyni SKU-ya malik mövcud məhsulların qiyməti, stoku və məlumatları yenilənir.',
                'When enabled, existing products matching the same SKU are updated instead of skipped.',
                'Если включено, существующие товары с таким же SKU будут обновлены.',
              )}
            />
          </PanelSection>
        </Panel>

        <Field
          label={tr(locale, 'CSV Məzmunu', 'CSV Content', 'Содержимое CSV')}
          hint={tr(
            locale,
            'Başlıqlar: sku, title, slug, categorySlug, price, compareAtPrice, currency, stockQuantity, status, description',
            'Headers: sku, title, slug, categorySlug, price, compareAtPrice, currency, stockQuantity, status, description',
            'Заголовки: sku, title, slug, categorySlug, price, compareAtPrice, currency, stockQuantity, status, description',
          )}
        >
          {(id) => (
            <textarea
              id={id}
              rows={8}
              value={csvContent}
              disabled={submitting}
              onChange={(e) => {
                setCsvContent(e.target.value);
                if (result) setResult(null);
              }}
              placeholder="sku,title,slug,categorySlug,price,compareAtPrice,currency,stockQuantity,status,description"
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--r-control)',
                background: 'var(--surface)',
                color: 'var(--text)',
                fontFamily: 'ui-monospace, monospace',
                fontSize: 'var(--fs-12)',
                lineHeight: 1.5,
                resize: 'vertical',
              }}
            />
          )}
        </Field>

        {result ? (
          <Panel
            style={{
              boxShadow: 'none',
              background: 'var(--surface-2)',
              borderRadius: 'var(--r-card)',
            }}
          >
            <PanelSection>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="success" icon={<CheckCircle2 size={14} />}>
                    <span className="tabular">
                      {result.createdCount} {tr(locale, 'yaradıldı', 'created', 'создано')}
                    </span>
                  </Badge>
                  <Badge tone="info" dot>
                    <span className="tabular">
                      {result.updatedCount} {tr(locale, 'yeniləndi', 'updated', 'обновлено')}
                    </span>
                  </Badge>
                  <Badge tone="neutral" dot>
                    <span className="tabular">
                      {result.skippedCount} {tr(locale, 'keçildi', 'skipped', 'пропущено')}
                    </span>
                  </Badge>
                  <Badge tone="neutral">
                    <span className="tabular">
                      {tr(locale, 'Cəmi', 'Total', 'Всего')}:{' '}
                      {result.createdCount + result.updatedCount + result.skippedCount}
                    </span>
                  </Badge>
                  {result.errors.length > 0 ? (
                    <Badge tone="danger" icon={<AlertCircle size={14} />}>
                      <span className="tabular">
                        {result.errors.length} {tr(locale, 'xəta', 'errors', 'ошибок')}
                      </span>
                    </Badge>
                  ) : null}
                </div>

                {result.errors.length > 0 ? (
                  <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                    {result.errors.map((errMsg, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 'var(--r-control)',
                          background: 'var(--red-50)',
                          border: '1px solid var(--red-line)',
                          fontSize: 'var(--fs-12)',
                        }}
                      >
                        <div style={{ color: 'var(--red-700)', fontWeight: 600 }}>{errMsg}</div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </PanelSection>
          </Panel>
        ) : null}
      </div>
    </Modal>
  );
}
