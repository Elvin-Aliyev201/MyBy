import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { catalogApi } from '@/api/catalogApi';
import { Modal } from '@/components/ui/Primitives';
import { useTranslation } from '@/i18n/useTranslation';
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
  const isEn = locale === 'en';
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
      isEn ? 'Classic Sample Product' : 'Klassik Məhsul Nümunəsi',
      'klassik-mehsul-numunesi',
      categorySlug,
      '49.90',
      'AZN',
      '25',
      'active',
      isEn ? 'High quality sample description' : 'Yüksək keyfiyyətli nümunə təsvir',
      '',
      ...attributes.map((attr) => sampleAttributeValue(attr, 0)),
    ];
    const row2 = [
      'SKU-1002',
      isEn ? 'Premium Model Sample' : 'Premium Model Nümunəsi',
      'premium-model-numunesi',
      categorySlug,
      '129.00',
      'AZN',
      '10',
      'draft',
      isEn ? 'Second sample product entry' : 'İkinci nümunə məhsul qeydi',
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
          isEn
            ? 'The CSV file has no data rows.'
            : 'CSV faylında məlumat sətri tapılmadı.',
        );
        return;
      }

      setFileName(file.name);
      setRawRows(parsed.rows);
    } catch {
      setFileName(file.name);
      setRawRows([]);
      setParseError(
        isEn
          ? 'Could not read the selected CSV file.'
          : 'Seçilmiş CSV faylını oxumaq mümkün olmadı.',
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
        errors.push(isEn ? 'SKU is required' : 'SKU tələb olunur');
      }
      if (!title) {
        errors.push(isEn ? 'Title is required' : 'Başlıq tələb olunur');
      }
      if (!slug) {
        errors.push(isEn ? 'Slug is required' : 'Slug tələb olunur');
      }
      if (!resolvedCategory) {
        errors.push(isEn ? 'Category not resolved' : 'Kateqoriya tapılmadı');
      }
      if (Number.isNaN(price) || !Number.isFinite(price) || price < 0) {
        errors.push(isEn ? 'Invalid price' : 'Yanlış qiymət');
      } else if (Math.round(price * 100) / 100 !== price) {
        errors.push(
          isEn
            ? 'Price must have at most 2 decimals'
            : 'Qiymət ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
        );
      }
      if (compareAtPrice !== null) {
        if (
          Number.isNaN(compareAtPrice) ||
          !Number.isFinite(compareAtPrice) ||
          compareAtPrice < 0
        ) {
          errors.push(isEn ? 'Invalid compare-at price' : 'Yanlış köhnə qiymət');
        } else if (Math.round(compareAtPrice * 100) / 100 !== compareAtPrice) {
          errors.push(
            isEn
              ? 'Compare-at price must have at most 2 decimals'
              : 'Köhnə qiymət ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
          );
        }
      }
      if (
        Number.isNaN(stockQuantity) ||
        !Number.isFinite(stockQuantity) ||
        stockQuantity < 0 ||
        !Number.isInteger(stockQuantity)
      ) {
        errors.push(isEn ? 'Invalid stock' : 'Yanlış stok sayı');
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
  }, [rawRows, categories, defaultCategoryId, attributes, isEn]);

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

  return (
    <Modal
      open={open}
      onClose={handleClose}
      maxWidthClass="max-w-4xl"
      title={isEn ? 'Bulk CSV Product Import' : 'CSV ilə Toplu Məhsul Yükləmə'}
      subtitle={
        isEn
          ? 'Download a store-specific CSV template, upload your rows, and import sequentially.'
          : 'Mağazanızın atributlarına uyğun nümunə CSV şablonunu yükləyin və məhsulları toplu əlavə edin.'
      }
    >
      <div className="flex flex-col gap-5 max-h-[75vh] overflow-y-auto pr-1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface">
              {isEn ? 'Default Fallback Category' : 'Susmaya görə kateqoriya'}
            </span>
            <select
              value={defaultCategoryId}
              disabled={importing || categories.length === 0}
              onChange={(e) => setDefaultCategoryId(e.target.value)}
              className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[13px] text-on-surface focus:border-primary focus:outline-none disabled:opacity-50"
            >
              {categories.length === 0 ? (
                <option value="">
                  {isEn ? 'No categories available' : 'Kateqoriya mövcud deyil'}
                </option>
              ) : (
                categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.displayName} ({cat.slug})
                  </option>
                ))
              )}
            </select>
            <span className="font-body text-[11px] text-on-surface-variant">
              {isEn
                ? 'Used when categorySlug in CSV is empty or unrecognized.'
                : 'CSV-də categorySlug boş və ya tanınmayan olduqda istifadə olunur.'}
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-start md:justify-end gap-2">
            <button
              type="button"
              disabled={importing}
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-surface border border-outline-strong rounded font-label text-[13px] font-medium text-on-surface hover:bg-surface-container transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? 'Download Sample CSV' : 'Nümunə CSV Yüklə'}</span>
            </button>

            <button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              <span>{isEn ? 'Select CSV File' : 'CSV Faylı Seç'}</span>
            </button>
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
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-surface-container-low border border-outline rounded-lg">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="w-4 h-4 text-primary shrink-0" />
              <span className="font-mono text-[12px] text-on-surface">{fileName}</span>
            </div>
            {parsedRows.length > 0 ? (
              <div className="flex items-center gap-3 font-mono text-[12px]">
                <span className="text-on-emerald-surface bg-emerald-surface px-2.5 py-0.5 rounded-full">
                  {validRows.length} {isEn ? 'valid' : 'keçərli'}
                </span>
                {invalidCount > 0 ? (
                  <span className="text-on-rose-surface bg-rose-surface px-2.5 py-0.5 rounded-full">
                    {invalidCount} {isEn ? 'invalid' : 'xətalı'}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="border border-dashed border-outline-strong rounded-xl p-6 text-center flex flex-col items-center gap-2 bg-surface-container-low/60">
            <FileSpreadsheet className="w-6 h-6 text-on-surface-variant" />
            <p className="font-body text-[13px] text-on-surface-variant">
              {isEn
                ? 'Choose a .csv file (comma or semicolon delimited, UTF-8) to preview and import products.'
                : 'Önizləmə və idxal üçün .csv faylı (vergül və ya nöqtəli vergül ayırıcılı, UTF-8) seçin.'}
            </p>
          </div>
        )}

        {parseError ? (
          <div className="px-4 py-3 rounded-lg bg-rose-surface border border-status-error/30 text-on-rose-surface font-body text-[13px]">
            {parseError}
          </div>
        ) : null}

        {previewRows.length > 0 ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-on-surface-variant">
                {isEn
                  ? `Preview (${previewRows.length} of ${parsedRows.length} rows)`
                  : `Önizləmə (${parsedRows.length} sətirdən ilk ${previewRows.length})`}
              </span>
            </div>

            <div className="border border-outline rounded-xl overflow-x-auto bg-surface">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low border-b border-outline">
                  <tr>
                    <th className="px-3 py-2 font-label text-[11px] font-medium text-on-surface-variant">
                      #
                    </th>
                    <th className="px-3 py-2 font-label text-[11px] font-medium text-on-surface-variant">
                      SKU
                    </th>
                    <th className="px-3 py-2 font-label text-[11px] font-medium text-on-surface-variant">
                      {isEn ? 'Title' : 'Başlıq'}
                    </th>
                    <th className="px-3 py-2 font-label text-[11px] font-medium text-on-surface-variant">
                      {isEn ? 'Price' : 'Qiymət'}
                    </th>
                    <th className="px-3 py-2 font-label text-[11px] font-medium text-on-surface-variant">
                      {isEn ? 'Stock' : 'Stok'}
                    </th>
                    <th className="px-3 py-2 font-label text-[11px] font-medium text-on-surface-variant">
                      {isEn ? 'Category' : 'Kateqoriya'}
                    </th>
                    <th className="px-3 py-2 font-label text-[11px] font-medium text-on-surface-variant">
                      {isEn ? 'Check' : 'Yoxlama'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {previewRows.map((row) => (
                    <tr key={row.rowNumber} className="hover:bg-surface-container-low/60">
                      <td className="px-3 py-2 font-mono text-[11px] text-on-surface-variant">
                        {row.rowNumber}
                      </td>
                      <td className="px-3 py-2 font-mono text-[12px] text-on-surface">
                        {row.sku}
                      </td>
                      <td className="px-3 py-2 font-body text-[12px] text-on-surface max-w-[180px] truncate">
                        {row.title}
                      </td>
                      <td className="px-3 py-2 font-mono text-[12px] text-on-surface">
                        {row.priceDisplay}
                      </td>
                      <td className="px-3 py-2 font-mono text-[12px] text-on-surface">
                        {row.stockDisplay}
                      </td>
                      <td className="px-3 py-2 font-body text-[12px] text-on-surface-variant">
                        {row.categoryLabel}
                      </td>
                      <td className="px-3 py-2">
                        {row.isValid ? (
                          <span className="inline-flex items-center gap-1 font-label text-[11px] text-status-active">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Ready' : 'Hazır'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-body text-[11px] text-status-error">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{row.error}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {importing || progress.total > 0 ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-mono text-[12px] text-on-surface">
              <span>
                {importing
                  ? isEn
                    ? 'Importing products...'
                    : 'Məhsullar yüklənir...'
                  : isEn
                    ? 'Import finished'
                    : 'Yükləmə tamamlandı'}
              </span>
              <span>
                {progress.processed} / {progress.total} ({progressPercent}%)
              </span>
            </div>
            <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden border border-outline">
              <div
                className="h-full bg-primary transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        ) : null}

        {summary ? (
          <div className="flex flex-col gap-3 p-4 rounded-xl border border-outline bg-surface-container-low">
            <div className="flex flex-wrap items-center gap-3 font-body text-[13px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-on-emerald-surface bg-emerald-surface px-3 py-1 rounded-full">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {summary.importedCount}{' '}
                  {isEn ? 'products imported' : 'məhsul uğurla yükləndi'}
                </span>
              </span>
              {summary.failedRows.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-on-rose-surface bg-rose-surface px-3 py-1 rounded-full">
                  <AlertCircle className="w-4 h-4" />
                  <span>
                    {summary.failedRows.length} {isEn ? 'failed' : 'uğursuz sətir'}
                  </span>
                </span>
              ) : null}
            </div>

            {summary.failedRows.length > 0 ? (
              <div className="flex flex-col gap-2 max-h-44 overflow-y-auto">
                {summary.failedRows.map((failed) => (
                  <div
                    key={`${failed.rowNumber}-${failed.sku}`}
                    className="p-2.5 rounded-lg bg-rose-surface/70 border border-status-error/25 text-[12px]"
                  >
                    <div className="font-mono text-on-rose-surface font-medium">
                      {isEn ? 'Row' : 'Sətir'} #{failed.rowNumber} · {failed.sku}
                    </div>
                    <div className="font-body text-on-surface mt-0.5">{failed.reason}</div>
                    {failed.fix ? (
                      <div className="font-body text-on-surface-variant mt-0.5">
                        {isEn ? 'Fix' : 'Həll'}: {failed.fix}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline">
          <button
            type="button"
            disabled={importing}
            onClick={handleClose}
            className="px-4 py-2 bg-surface border border-outline-strong rounded font-label text-[13px] font-medium text-on-surface hover:bg-surface-container disabled:opacity-50"
          >
            {isEn ? 'Close' : 'Bağla'}
          </button>
          <button
            type="button"
            disabled={importing || validRows.length === 0}
            onClick={() => {
              void handleStartImport();
            }}
            className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
          >
            {importing
              ? isEn
                ? `Importing (${progress.processed}/${progress.total})...`
                : `Yüklənir (${progress.processed}/${progress.total})...`
              : isEn
                ? `Import ${validRows.length} Valid Rows`
                : `${validRows.length} Keçərli Sətri Yüklə`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
