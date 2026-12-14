import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { catalogApi } from '@/api/catalogApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Field, Select } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemDetails, slugify } from '@/lib/format';
import {
  CatalogAttributeDataType,
  ProductStatus,
  type AttributeDefinitionResponse,
  type CategoryResponse,
  type ProductAttributeInput,
  type ProductStatusValue,
} from '@/types/api';

interface CsvProductImportModalProps {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  categories: CategoryResponse[];
  attributes: AttributeDefinitionResponse[];
  onImported: () => void;
}

interface RawCsvRow {
  rowNumber: number;
  cells: Record<string, string>;
}

interface ProductCreatePayload {
  categoryId: string;
  sku: string;
  title: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  stockQuantity: number;
  imageUrls: string[];
  attributes: ProductAttributeInput[];
  status?: ProductStatusValue;
}

interface ParsedProductRow {
  rowNumber: number;
  sku: string;
  title: string;
  priceDisplay: string;
  stockDisplay: string;
  categoryLabel: string;
  isValid: boolean;
  error: string | null;
  payload: ProductCreatePayload | null;
}

interface FailedImportRow {
  rowNumber: number;
  sku: string;
  reason: string;
  fix?: string;
}

interface ImportSummary {
  importedCount: number;
  failedRows: FailedImportRow[];
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n;]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function detectDelimiter(text: string): ',' | ';' {
  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (!inQuotes) {
      if (ch === '\r' || ch === '\n') {
        break;
      }
      if (ch === ',') commas += 1;
      if (ch === ';') semicolons += 1;
    }
  }

  return semicolons > commas ? ';' : ',';
}

function parseCsvRecords(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  if (!clean.trim()) return [];

  const delimiter = detectDelimiter(clean);
  const records: string[][] = [];
  let currentRow: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];

    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(cell);
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && clean[i + 1] === '\n') {
        i += 1;
      }
      currentRow.push(cell);
      if (currentRow.some((value) => value.trim().length > 0)) {
        records.push(currentRow);
      }
      currentRow = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || currentRow.length > 0) {
    currentRow.push(cell);
    if (currentRow.some((value) => value.trim().length > 0)) {
      records.push(currentRow);
    }
  }

  return records;
}

function parseCsvText(text: string): { headers: string[]; rows: RawCsvRow[] } {
  const records = parseCsvRecords(text);
  if (records.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = records[0].map((header) => header.trim().toLowerCase());
  const rows: RawCsvRow[] = [];

  for (let r = 1; r < records.length; r += 1) {
    const values = records[r];
    const cells: Record<string, string> = {};
    for (let c = 0; c < headers.length; c += 1) {
      const header = headers[c];
      if (!header) continue;
      cells[header] = values[c] ?? '';
    }
    rows.push({
      rowNumber: r + 1,
      cells,
    });
  }

  return { headers, rows };
}

function sampleAttributeValue(attr: AttributeDefinitionResponse, rowIndex: number): string {
  if (attr.dataType === CatalogAttributeDataType.Select) {
    const opts = attr.options ?? [];
    if (opts.length === 0) return 'sample-option';
    return opts[rowIndex % opts.length]?.value ?? opts[0].value;
  }
  if (attr.dataType === CatalogAttributeDataType.MultiSelect) {
    const opts = attr.options ?? [];
    if (opts.length >= 2) {
      return rowIndex === 0 ? `${opts[0].value}|${opts[1].value}` : opts[0].value;
    }
    return opts[0]?.value ?? 'option-1|option-2';
  }
  if (attr.dataType === CatalogAttributeDataType.Range) {
    const min = attr.rangeBounds?.min ?? 1;
    const step = attr.rangeBounds?.step ?? 1;
    return String(rowIndex === 0 ? min : min + step);
  }
  if (attr.dataType === CatalogAttributeDataType.Boolean) {
    return rowIndex === 0 ? 'true' : 'false';
  }
  return rowIndex === 0 ? 'Sample' : 'Standard';
}

function parseProductStatus(raw: string): ProductStatusValue {
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'active' || normalized === '2') {
    return ProductStatus.Active;
  }
  if (normalized === 'archived' || normalized === '3') {
    return ProductStatus.Archived;
  }
  return ProductStatus.Draft;
}

function parseNumericInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return Number.NaN;
  const normalized = /^\d+,\d+$/.test(trimmed) ? trimmed.replace(',', '.') : trimmed;
  return Number(normalized);
}

export function CsvProductImportModal({
  open,
  onClose,
  tenantId,
  categories,
  attributes,
  onImported,
}: CsvProductImportModalProps) {
  const { locale } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [defaultCategoryId, setDefaultCategoryId] = useState<string>(categories[0]?.id ?? '');
  const [fileName, setFileName] = useState<string | null>(null);
  const [rawRows, setRawRows] = useState<RawCsvRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ processed: number; total: number }>({
    processed: 0,
    total: 0,
  });
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  useEffect(() => {
    if (categories.length === 0) {
      setDefaultCategoryId('');
      return;
    }
    const stillExists = categories.some((category) => category.id === defaultCategoryId);
    if (!stillExists) {
      setDefaultCategoryId(categories[0].id);
    }
  }, [categories, defaultCategoryId]);

  function resetUploadState() {
    setFileName(null);
    setRawRows([]);
    setParseError(null);
    setProgress({ processed: 0, total: 0 });
    setSummary(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleClose() {
    if (importing) return;
    resetUploadState();
    onClose();
  }

  function handleDownloadTemplate() {
    const baseHeaders = [
      'sku',
      'title',
      'slug',
      'categorySlug',
      'price',
      'currency',
      'stockQuantity',
      'status',
      'description',
      'imageUrl',
    ];
    const attrHeaders = attributes.map((attr) => `attr:${attr.key}`);
    const headers = [...baseHeaders, ...attrHeaders];

    const categorySlug = categories[0]?.slug ?? 'umumi';
    const row1 = [
      'SKU-1001',
      tr(locale, 'Klassik Məhsul Nümunəsi', 'Classic Sample Product', 'Классический образец товара'),
      'klassik-mehsul-numunesi',
      categorySlug,
      '49.90',
      'AZN',
      '25',
      'active',
      tr(
        locale,
        'Yüksək keyfiyyətli nümunə təsvir',
        'High quality sample description',
        'Качественное описание образца товара',
      ),
      '',
      ...attributes.map((attr) => sampleAttributeValue(attr, 0)),
    ];
    const row2 = [
      'SKU-1002',
      tr(locale, 'Premium Model Nümunəsi', 'Premium Model Sample', 'Премиум образец модели'),
      'premium-model-numunesi',
      categorySlug,
      '129.00',
      'AZN',
      '10',
      'draft',
      tr(
        locale,
        'İkinci nümunə məhsul qeydi',
        'Second sample product entry',
        'Второй пример записи товара',
      ),
      '',
      ...attributes.map((attr) => sampleAttributeValue(attr, 1)),
    ];

    const csvText =
      '\uFEFF' +
      [headers, row1, row2]
        .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
        .join('\r\n');

    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hps-products-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    setParseError(null);
    setSummary(null);
    setProgress({ processed: 0, total: 0 });

    try {
      const content = await file.text();
      const parsed = parseCsvText(content);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setFileName(file.name);
        setRawRows([]);
        setParseError(
          tr(
            locale,
            'CSV faylında məlumat sətri tapılmadı.',
            'The CSV file has no data rows.',
            'В CSV-файле не найдено строк с данными.',
          ),
        );
        return;
      }

      setFileName(file.name);
      setRawRows(parsed.rows);
    } catch {
      setFileName(file.name);
      setRawRows([]);
      setParseError(
        tr(
          locale,
          'Seçilmiş CSV faylını oxumaq mümkün olmadı.',
          'Could not read the selected CSV file.',
          'Не удалось прочитать выбранный CSV-файл.',
        ),
      );
    }
  }

  const parsedRows = useMemo<ParsedProductRow[]>(() => {
    const fallbackCategory = categories.find((cat) => cat.id === defaultCategoryId);

    return rawRows.map(({ rowNumber, cells }) => {
      const sku = (cells.sku ?? '').trim();
      const title = (cells.title ?? '').trim();
      const rawSlug = (cells.slug ?? '').trim();
      const slug = rawSlug
        ? slugify(rawSlug) || rawSlug
        : slugify(title) || slugify(sku);

      const categorySlug = (cells.categoryslug ?? '').trim();
      const matchedCategory = categorySlug
        ? categories.find((cat) => cat.slug.toLowerCase() === categorySlug.toLowerCase())
        : undefined;
      const resolvedCategory = matchedCategory ?? fallbackCategory;

      const priceRaw = (cells.price ?? '').trim();
      const price = parseNumericInput(priceRaw);
      const compareAtRaw = (cells.compareatprice ?? '').trim();
      const compareAtPrice = compareAtRaw ? parseNumericInput(compareAtRaw) : null;
      const currency = (cells.currency ?? '').trim().toUpperCase() || 'AZN';

      const stockRaw = (cells.stockquantity ?? '').trim();
      const stockQuantity = stockRaw === '' ? 0 : Number(stockRaw);

      const errors: string[] = [];
      if (!sku) {
        errors.push(tr(locale, 'SKU tələb olunur', 'SKU is required', 'Требуется SKU'));
      }
      if (!title) {
        errors.push(
          tr(locale, 'Başlıq tələb olunur', 'Title is required', 'Требуется название'),
        );
      }
      if (!slug) {
        errors.push(tr(locale, 'Slug tələb olunur', 'Slug is required', 'Требуется slug'));
      }
      if (!resolvedCategory) {
        errors.push(
          tr(locale, 'Kateqoriya tapılmadı', 'Category not resolved', 'Категория не найдена'),
        );
      }
      if (Number.isNaN(price) || !Number.isFinite(price) || price < 0) {
        errors.push(tr(locale, 'Yanlış qiymət', 'Invalid price', 'Некорректная цена'));
      } else if (Math.round(price * 100) / 100 !== price) {
        errors.push(
          tr(
            locale,
            'Qiymət ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
            'Price must have at most 2 decimals',
            'Цена должна содержать не более 2 знаков после запятой',
          ),
        );
      }
      if (compareAtPrice !== null) {
        if (
          Number.isNaN(compareAtPrice) ||
          !Number.isFinite(compareAtPrice) ||
          compareAtPrice < 0
        ) {
          errors.push(
            tr(locale, 'Yanlış köhnə qiymət', 'Invalid compare-at price', 'Некорректная старая цена'),
          );
        } else if (Math.round(compareAtPrice * 100) / 100 !== compareAtPrice) {
          errors.push(
            tr(
              locale,
              'Köhnə qiymət ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
              'Compare-at price must have at most 2 decimals',
              'Старая цена должна содержать не более 2 знаков после запятой',
            ),
          );
        }
      }
      if (
        Number.isNaN(stockQuantity) ||
        !Number.isFinite(stockQuantity) ||
        stockQuantity < 0 ||
        !Number.isInteger(stockQuantity)
      ) {
        errors.push(tr(locale, 'Yanlış stok sayı', 'Invalid stock', 'Некорректный остаток'));
      }

      const coercedAttributes: ProductAttributeInput[] = [];
      for (const attr of attributes) {
        const rawValue = (cells[`attr:${attr.key.toLowerCase()}`] ?? '').trim();
        if (!rawValue) continue;

        if (attr.dataType === CatalogAttributeDataType.Range) {
          const num = parseNumericInput(rawValue);
          if (!Number.isNaN(num) && Number.isFinite(num)) {
            coercedAttributes.push({ key: attr.key, value: num });
          }
        } else if (attr.dataType === CatalogAttributeDataType.Boolean) {
          const normalized = rawValue.toLowerCase();
          if (['true', '1', 'yes', 'beli', 'bəli'].includes(normalized)) {
            coercedAttributes.push({ key: attr.key, value: true });
          } else if (['false', '0', 'no', 'xeyr'].includes(normalized)) {
            coercedAttributes.push({ key: attr.key, value: false });
          }
        } else if (attr.dataType === CatalogAttributeDataType.MultiSelect) {
          const items = rawValue
            .split('|')
            .map((item) => item.trim())
            .filter(Boolean);
          if (items.length > 0) {
            coercedAttributes.push({ key: attr.key, value: items });
          }
        } else {
          coercedAttributes.push({ key: attr.key, value: rawValue });
        }
      }

      const imageUrl = (cells.imageurl ?? '').trim();
      const status = parseProductStatus(cells.status ?? '');
      const description = (cells.description ?? '').trim() || null;
      const isValid = errors.length === 0 && Boolean(resolvedCategory);

      return {
        rowNumber,
        sku: sku || '—',
        title: title || '—',
        priceDisplay:
          !Number.isNaN(price) && Number.isFinite(price) ? `${price.toFixed(2)} ${currency}` : priceRaw || '—',
        stockDisplay:
          !Number.isNaN(stockQuantity) && Number.isFinite(stockQuantity)
            ? String(stockQuantity)
            : stockRaw || '—',
        categoryLabel: resolvedCategory?.displayName ?? (categorySlug || '—'),
        isValid,
        error: errors.length > 0 ? errors.join('; ') : null,
        payload:
          isValid && resolvedCategory
            ? {
                categoryId: resolvedCategory.id,
                sku,
                title,
                slug,
                description,
                price,
                compareAtPrice,
                currency,
                stockQuantity,
                imageUrls: imageUrl ? [imageUrl] : [],
                attributes: coercedAttributes,
                status,
              }
            : null,
      };
    });
  }, [rawRows, categories, defaultCategoryId, attributes, locale]);

  const validRows = useMemo(
    () => parsedRows.filter((row) => row.isValid && row.payload !== null),
    [parsedRows],
  );
  const invalidCount = parsedRows.length - validRows.length;
  const previewRows = parsedRows.slice(0, 8);

  async function handleStartImport() {
    if (importing || validRows.length === 0) return;
    setImporting(true);
    setSummary(null);
    setProgress({ processed: 0, total: validRows.length });

    let importedCount = 0;
    const failedRows: FailedImportRow[] = [];

    for (let i = 0; i < validRows.length; i += 1) {
      const row = validRows[i];
      if (!row.payload) continue;

      try {
        const created = await catalogApi.createProduct(tenantId, row.payload);
        if (
          row.payload.status === ProductStatus.Active &&
          created.status !== ProductStatus.Active
        ) {
          await catalogApi.changeProductStatus(tenantId, created.id, ProductStatus.Active);
        }
        importedCount += 1;
      } catch (err) {
        const details = extractProblemDetails(err);
        const reason =
          details.rawDetail && details.rawDetail !== details.summary
            ? `${details.summary} (${details.rawDetail})`
            : details.summary || details.title;
        failedRows.push({
          rowNumber: row.rowNumber,
          sku: row.sku,
          reason,
          fix: details.fix,
        });
      }

      setProgress({ processed: i + 1, total: validRows.length });
    }

    setSummary({ importedCount, failedRows });
    setImporting(false);
    onImported();
  }

  const progressPercent =
    progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0;

  const categoryOptions =
    categories.length === 0
      ? [
          {
            value: '',
            label: tr(
              locale,
              'Kateqoriya mövcud deyil',
              'No categories available',
              'Нет доступных категорий',
            ),
          },
        ]
      : categories.map((cat) => ({
          value: cat.id,
          label: `${cat.displayName} (${cat.slug})`,
        }));

  const previewColumns: TableColumn<ParsedProductRow>[] = [
    {
      key: 'rowNumber',
      header: '#',
      render: (row) => (
        <span className="tabular" style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
          {row.rowNumber}
        </span>
      ),
    },
    {
      key: 'sku',
      header: 'SKU',
      render: (row) => (
        <span className="tabular" style={{ fontSize: 'var(--fs-12)', fontWeight: 600, color: 'var(--text)' }}>
          {row.sku}
        </span>
      ),
    },
    {
      key: 'title',
      header: tr(locale, 'Başlıq', 'Title', 'Название'),
      render: (row) => (
        <span
          className="block truncate"
          style={{ maxWidth: 180, fontSize: 'var(--fs-12)', color: 'var(--text)' }}
        >
          {row.title}
        </span>
      ),
    },
    {
      key: 'price',
      header: tr(locale, 'Qiymət', 'Price', 'Цена'),
      render: (row) => (
        <span className="tabular" style={{ fontSize: 'var(--fs-12)', color: 'var(--text)' }}>
          {row.priceDisplay}
        </span>
      ),
    },
    {
      key: 'stock',
      header: tr(locale, 'Stok', 'Stock', 'Остаток'),
      render: (row) => (
        <span className="tabular" style={{ fontSize: 'var(--fs-12)', color: 'var(--text)' }}>
          {row.stockDisplay}
        </span>
      ),
    },
    {
      key: 'category',
      header: tr(locale, 'Kateqoriya', 'Category', 'Категория'),
      render: (row) => (
        <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
          {row.categoryLabel}
        </span>
      ),
    },
    {
      key: 'check',
      header: tr(locale, 'Yoxlama', 'Check', 'Проверка'),
      render: (row) =>
        row.isValid ? (
          <StatusBadge
            kind="boolean"
            value={true}
            label={tr(locale, 'Hazır', 'Ready', 'Готово')}
          />
        ) : (
          <div className="flex flex-col items-start gap-1">
            <Badge tone="danger" icon={<AlertCircle size={14} />}>
              {tr(locale, 'Xəta', 'Error', 'Ошибка')}
            </Badge>
            {row.error ? (
              <span style={{ fontSize: 'var(--fs-11)', color: 'var(--red-700)' }}>
                {row.error}
              </span>
            ) : null}
          </div>
        ),
    },
  ];

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="lg"
      title={tr(
        locale,
        'CSV ilə Toplu Məhsul Yükləmə',
        'Bulk CSV Product Import',
        'Массовый импорт товаров из CSV',
      )}
      description={tr(
        locale,
        'Mağazanızın atributlarına uyğun nümunə CSV şablonunu yükləyin və məhsulları toplu əlavə edin.',
        'Download a store-specific CSV template, upload your rows, and import sequentially.',
        'Скачайте шаблон CSV под атрибуты вашего магазина, загрузите строки и импортируйте товары.',
      )}
      footer={
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
          <Button variant="secondary" disabled={importing} onClick={handleClose}>
            {tr(locale, 'Bağla', 'Close', 'Закрыть')}
          </Button>
          <Button
            variant="primary"
            disabled={importing || validRows.length === 0}
            onClick={() => {
              void handleStartImport();
            }}
          >
            {importing
              ? tr(
                  locale,
                  `Yüklənir (${progress.processed}/${progress.total})...`,
                  `Importing (${progress.processed}/${progress.total})...`,
                  `Импорт (${progress.processed}/${progress.total})...`,
                )
              : tr(
                  locale,
                  `${validRows.length} Keçərli Sətri Yüklə`,
                  `Import ${validRows.length} Valid Rows`,
                  `Импортировать ${validRows.length} строк`,
                )}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <Field
            label={tr(
              locale,
              'Susmaya görə kateqoriya',
              'Default Fallback Category',
              'Категория по умолчанию',
            )}
            hint={tr(
              locale,
              'CSV-də categorySlug boş və ya tanınmayan olduqda istifadə olunur.',
              'Used when categorySlug in CSV is empty or unrecognized.',
              'Используется, если categorySlug в CSV пустой или не распознан.',
            )}
          >
            {(id, describedBy) => (
              <Select
                id={id}
                aria-describedby={describedBy}
                value={defaultCategoryId}
                disabled={importing || categories.length === 0}
                onChange={(e) => setDefaultCategoryId(e.target.value)}
                options={categoryOptions}
              />
            )}
          </Field>

          <div className="flex flex-wrap items-center justify-start md:justify-end gap-2">
            <Button
              variant="secondary"
              disabled={importing}
              onClick={handleDownloadTemplate}
              leadingIcon={<Download size={16} />}
            >
              {tr(locale, 'Nümunə CSV Yüklə', 'Download Sample CSV', 'Скачать шаблон CSV')}
            </Button>

            <Button
              variant="primary"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              leadingIcon={<Upload size={16} />}
            >
              {tr(locale, 'CSV Faylı Seç', 'Select CSV File', 'Выбрать CSV-файл')}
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
        </div>

        {fileName ? (
          <Panel
            style={{
              boxShadow: 'none',
              background: 'var(--surface-2)',
              borderRadius: 'var(--r-card)',
            }}
          >
            <PanelSection>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileSpreadsheet
                    size={18}
                    style={{ color: 'var(--blue-600)', flexShrink: 0 }}
                    aria-hidden
                  />
                  <span
                    className="tabular truncate"
                    style={{ fontSize: 'var(--fs-13)', fontWeight: 600, color: 'var(--text)' }}
                  >
                    {fileName}
                  </span>
                </div>
                {parsedRows.length > 0 ? (
                  <div className="flex items-center gap-2">
                    <Badge tone="success" dot>
                      <span className="tabular">
                        {validRows.length} {tr(locale, 'keçərli', 'valid', 'корректных')}
                      </span>
                    </Badge>
                    {invalidCount > 0 ? (
                      <Badge tone="danger" dot>
                        <span className="tabular">
                          {invalidCount} {tr(locale, 'xətalı', 'invalid', 'с ошибками')}
                        </span>
                      </Badge>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </PanelSection>
          </Panel>
        ) : (
          <div
            style={{
              border: '1.5px dashed var(--border-strong)',
              borderRadius: 'var(--r-card)',
              padding: 24,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
              background: 'var(--surface-2)',
            }}
          >
            <FileSpreadsheet size={20} style={{ color: 'var(--text-3)' }} aria-hidden />
            <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
              {tr(
                locale,
                'Önizləmə və idxal üçün .csv faylı (vergül və ya nöqtəli vergül ayırıcılı, UTF-8) seçin.',
                'Choose a .csv file (comma or semicolon delimited, UTF-8) to preview and import products.',
                'Выберите файл .csv (с разделителем запятая или точка с запятой, UTF-8) для предпросмотра и импорта.',
              )}
            </p>
          </div>
        )}

        {parseError ? (
          <div
            role="alert"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--r-control)',
              background: 'var(--red-50)',
              border: '1px solid var(--red-line)',
              color: 'var(--red-700)',
              fontSize: 'var(--fs-13)',
            }}
          >
            {parseError}
          </div>
        ) : null}

        {previewRows.length > 0 ? (
          <Panel
            flush
            style={{
              boxShadow: 'none',
              borderRadius: 'var(--r-card)',
              overflow: 'hidden',
            }}
            title={
              <span style={{ fontSize: 'var(--fs-14)' }}>
                {tr(
                  locale,
                  `Önizləmə (${parsedRows.length} sətirdən ilk ${previewRows.length})`,
                  `Preview (${previewRows.length} of ${parsedRows.length} rows)`,
                  `Предпросмотр (${previewRows.length} из ${parsedRows.length} строк)`,
                )}
              </span>
            }
          >
            <Table
              columns={previewColumns}
              data={previewRows}
              rowKey={(row) => String(row.rowNumber)}
            />
          </Panel>
        ) : null}

        {importing || progress.total > 0 ? (
          <div className="flex flex-col gap-1.5">
            <div
              className="flex items-center justify-between tabular"
              style={{ fontSize: 'var(--fs-12)', color: 'var(--text)' }}
            >
              <span>
                {importing
                  ? tr(
                      locale,
                      'Məhsullar yüklənir...',
                      'Importing products...',
                      'Импорт товаров...',
                    )
                  : tr(locale, 'Yükləmə tamamlandı', 'Import finished', 'Импорт завершён')}
              </span>
              <span>
                {progress.processed} / {progress.total} ({progressPercent}%)
              </span>
            </div>
            <div
              style={{
                width: '100%',
                height: 8,
                background: 'var(--surface-3)',
                borderRadius: 'var(--r-pill)',
                overflow: 'hidden',
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${progressPercent}%`,
                  background: 'var(--blue-600)',
                  transition: 'width 200ms var(--ease-out)',
                }}
              />
            </div>
          </div>
        ) : null}

        {summary ? (
          <Panel
            style={{
              boxShadow: 'none',
              background: 'var(--surface-2)',
              borderRadius: 'var(--r-card)',
            }}
          >
            <PanelSection>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge tone="success" icon={<CheckCircle2 size={15} />}>
                    <span className="tabular">
                      {summary.importedCount}{' '}
                      {tr(
                        locale,
                        'məhsul uğurla yükləndi',
                        'products imported',
                        'товаров импортировано',
                      )}
                    </span>
                  </Badge>
                  {summary.failedRows.length > 0 ? (
                    <Badge tone="danger" icon={<AlertCircle size={15} />}>
                      <span className="tabular">
                        {summary.failedRows.length}{' '}
                        {tr(locale, 'uğursuz sətir', 'failed', 'с ошибками')}
                      </span>
                    </Badge>
                  ) : null}
                </div>

                {summary.failedRows.length > 0 ? (
                  <div className="flex flex-col gap-2 max-h-44 overflow-y-auto">
                    {summary.failedRows.map((failed) => (
                      <div
                        key={`${failed.rowNumber}-${failed.sku}`}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 'var(--r-control)',
                          background: 'var(--red-50)',
                          border: '1px solid var(--red-line)',
                          fontSize: 'var(--fs-12)',
                        }}
                      >
                        <div className="tabular" style={{ color: 'var(--red-700)', fontWeight: 600 }}>
                          {tr(locale, 'Sətir', 'Row', 'Строка')} #{failed.rowNumber} · {failed.sku}
                        </div>
                        <div style={{ color: 'var(--text)', marginTop: 2 }}>{failed.reason}</div>
                        {failed.fix ? (
                          <div style={{ color: 'var(--text-2)', marginTop: 2 }}>
                            {tr(locale, 'Həll', 'Fix', 'Решение')}: {failed.fix}
                          </div>
                        ) : null}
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
