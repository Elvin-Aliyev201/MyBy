import axios, { AxiosError } from 'axios';
import { getDictionary, tr } from '@/i18n/useTranslation';
import { getErrorGuidance, getErrorHelpLabels } from '@/i18n/errorHelp';
import { useLocaleStore } from '@/i18n/localeStore';
import { sanitizeMediaUrl } from '@/lib/safeUrl';
import {
  CatalogAttributeDataType,
  ConfigVersionStatus,
  OrderStatus,
  PaymentMethod,
  ProductStatus,
  TenantStatus,
  type ConfigAttributeDataType as ConfigAttrType,
  type ConfigVersionStatusValue,
  type OrderStatusValue,
  type PaymentMethodValue,
  type ProductStatusValue,
  type TenantStatusValue,
} from '@/types/api';

export function formatCurrency(amount: number, currency = 'AZN'): string {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} ${currency}`;
}

const AZ_MONTHS = [
  'Yan',
  'Fev',
  'Mar',
  'Apr',
  'May',
  'İyn',
  'İyl',
  'Avq',
  'Sen',
  'Okt',
  'Noy',
  'Dek',
] as const;

const RU_MONTHS = [
  'Янв',
  'Фев',
  'Мар',
  'Апр',
  'Май',
  'Июн',
  'Июл',
  'Авг',
  'Сен',
  'Окт',
  'Ноя',
  'Дек',
] as const;

export function parseUtcDate(iso: string | Date): Date {
  if (iso instanceof Date) return iso;
  const trimmed = iso.trim();
  if (!trimmed) return new Date(Number.NaN);
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    return new Date(trimmed);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T00:00:00Z`);
  }
  return new Date(`${trimmed}Z`);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = parseUtcDate(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const locale = useLocaleStore.getState().locale;
  if (locale === 'az' || locale === 'ru') {
    const day = String(date.getDate()).padStart(2, '0');
    const month = locale === 'ru' ? RU_MONTHS[date.getMonth()] : AZ_MONTHS[date.getMonth()];
    const year = date.getFullYear();
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${day} ${month} ${year}, ${hh}:${mm}`;
  }
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function resolveMediaUrl(url: string | null | undefined): string {
  const sanitized = sanitizeMediaUrl(url);
  if (!sanitized) return '';
  const lower = sanitized.toLowerCase();
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('data:')) {
    return sanitized;
  }
  const base = import.meta.env.VITE_API_BASE_URL ?? '';
  return `${base}${sanitized}`;
}

const TRANSLITERATION_MAP: Record<string, string> = {
  ə: 'e',
  ö: 'o',
  ü: 'u',
  ğ: 'g',
  ş: 's',
  ç: 'c',
  ı: 'i',
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};

export function slugify(value: string): string {
  return value
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/Ə/g, 'e')
    .replace(/Ö/g, 'o')
    .replace(/Ü/g, 'u')
    .replace(/Ğ/g, 'g')
    .replace(/Ş/g, 's')
    .replace(/Ç/g, 'c')
    .toLowerCase()
    .trim()
    .split('')
    .map((ch) => TRANSLITERATION_MAP[ch] ?? ch)
    .join('')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface ProblemValidationError {
  code: string;
  description: string;
}

export interface ResolvedProblemDetails {
  code?: string;
  title: string;
  summary: string;
  fix?: string;
  rawDetail?: string;
}

interface ProblemDetailsPayload {
  title?: string;
  detail?: string;
  errors?: Record<string, string[]> | Array<{ code?: string; description?: string; Code?: string; Description?: string }>;
  errorCode?: string;
}

export function extractProblemValidationErrors(error: unknown): ProblemValidationError[] {
  if (!(error instanceof AxiosError)) return [];
  const data = error.response?.data as ProblemDetailsPayload | undefined;
  if (!data || typeof data !== 'object' || !Array.isArray(data.errors)) {
    return [];
  }
  const locale = useLocaleStore.getState().locale;
  const fallbackDesc = tr(
    locale,
    'Yoxlama qaydası uğursuz oldu',
    'Validation rule failed',
    'Правило проверки не выполнено',
  );
  return data.errors
    .map((item) => ({
      code: item.code ?? item.Code ?? 'VAL-ERR',
      description: item.description ?? item.Description ?? fallbackDesc,
    }))
    .filter((item) => item.description.length > 0);
}

function resolveAxiosProblemDetails(
  error: AxiosError,
  data: ProblemDetailsPayload | string | undefined,
  locale: ReturnType<typeof useLocaleStore.getState>['locale'],
  defaultFallback: string,
): ResolvedProblemDetails {
  const httpStatus = error.response?.status;

  let code: string | undefined;
  let rawDetail: string | undefined;

  if (typeof data === 'string' && data.trim().length > 0) {
    rawDetail = data.trim();
  } else if (data && typeof data === 'object') {
    if (Array.isArray(data.errors) && data.errors.length > 0) {
      const first = data.errors[0];
      code = first.code ?? first.Code ?? data.errorCode;
      rawDetail = first.description ?? first.Description ?? data.detail ?? data.title;
    } else if (data.errors && !Array.isArray(data.errors)) {
      code = data.errorCode;
      const firstKey = Object.keys(data.errors)[0];
      if (firstKey && data.errors[firstKey]?.length) {
        rawDetail = data.errors[firstKey][0];
      } else {
        rawDetail = data.detail ?? data.title;
      }
    } else {
      code = data.errorCode;
      rawDetail = data.detail ?? data.title;
    }
  }

  const guidance = getErrorGuidance(code, locale, httpStatus);
  if (guidance) {
    return {
      code,
      title: guidance.title,
      summary: guidance.summary,
      fix: guidance.fix,
      rawDetail,
    };
  }

  return {
    code,
    title: rawDetail || error.message || defaultFallback,
    summary: rawDetail && rawDetail !== error.message ? rawDetail : defaultFallback,
    rawDetail: rawDetail || error.message,
  };
}

function formatProblemDetailsMessage(details: ResolvedProblemDetails): string {
  const { fixLabel } = getErrorHelpLabels();
  const headline = details.title;
  if (details.fix) {
    const body = details.summary && details.summary !== details.title ? `\n${details.summary}` : '';
    const detailLine =
      !details.code &&
      details.rawDetail &&
      details.rawDetail !== details.summary &&
      details.rawDetail !== details.title
        ? `\n${details.rawDetail}`
        : '';
    return `${headline}${body}${detailLine}\n${fixLabel}: ${details.fix}`;
  }
  return details.rawDetail ?? details.summary;
}

export function extractProblemDetails(
  error: unknown,
  fallback?: string,
): ResolvedProblemDetails {
  const locale = useLocaleStore.getState().locale;
  const defaultFallback =
    fallback ??
    tr(locale, 'Əməliyyat uğursuz oldu', 'Operation failed', 'Операция не выполнена');

  if (error instanceof AxiosError) {
    if (!error.response) {
      const net = getErrorGuidance('NETWORK_ERROR', locale);
      if (net) {
        return {
          code: 'NETWORK_ERROR',
          title: net.title,
          summary: net.summary,
          fix: net.fix,
          rawDetail: error.message,
        };
      }
    }

    const data = error.response?.data as ProblemDetailsPayload | string | undefined;
    return resolveAxiosProblemDetails(error, data, locale, defaultFallback);
  }

  if (error instanceof Error) {
    return {
      title: error.message || defaultFallback,
      summary: error.message || defaultFallback,
      rawDetail: error.message,
    };
  }

  return {
    title: defaultFallback,
    summary: defaultFallback,
  };
}

export function extractProblemMessage(error: unknown, fallback?: string): string {
  return formatProblemDetailsMessage(extractProblemDetails(error, fallback));
}

export async function extractProblemMessageAsync(
  error: unknown,
  fallback?: string,
): Promise<string> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const text = await error.response.data.text();
      let parsed: ProblemDetailsPayload | string | undefined;
      if (text.trim().length > 0) {
        try {
          parsed = JSON.parse(text) as ProblemDetailsPayload;
        } catch {
          parsed = text;
        }
      }
      const locale = useLocaleStore.getState().locale;
      const defaultFallback =
        fallback ??
        tr(locale, 'Əməliyyat uğursuz oldu', 'Operation failed', 'Операция не выполнена');
      return formatProblemDetailsMessage(
        resolveAxiosProblemDetails(error, parsed, locale, defaultFallback),
      );
    } catch {
      return extractProblemMessage(error, fallback);
    }
  }
  return extractProblemMessage(error, fallback);
}

function formatRawOptionLabel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  if (trimmed.includes('://') || trimmed.includes('@')) return raw;
  if (/\s/.test(trimmed) || /\p{Lu}/u.test(trimmed)) return raw;

  const storageUnitMatch = trimmed.match(/^(\d+(?:[.,]\d+)?)(kb|mb|gb|tb)$/);
  if (storageUnitMatch) {
    return `${storageUnitMatch[1]} ${storageUnitMatch[2]!.toUpperCase()}`;
  }

  const parts = trimmed.split(/[_-]+/).filter(Boolean);
  if (parts.length === 0) return raw;

  return parts
    .map((part) => {
      const partStorage = part.match(/^(\d+(?:[.,]\d+)?)(kb|mb|gb|tb)$/);
      if (partStorage) {
        return `${partStorage[1]} ${partStorage[2]!.toUpperCase()}`;
      }
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

export function formatAttributeValue(attr: {
  valueText?: string | null;
  valueNumber?: number | null;
  valueBoolean?: boolean | null;
  valueArray?: string[] | null;
  unit?: string | null;
}): string {
  const unitSuffix = attr.unit ? ` ${attr.unit}` : '';
  if (attr.valueArray && attr.valueArray.length > 0) {
    return `${attr.valueArray.map(formatRawOptionLabel).join(', ')}${unitSuffix}`;
  }
  if (attr.valueNumber !== null && attr.valueNumber !== undefined) {
    return `${attr.valueNumber}${unitSuffix}`;
  }
  if (attr.valueBoolean !== null && attr.valueBoolean !== undefined) {
    const dict = getDictionary();
    return attr.valueBoolean ? dict.common.yes : dict.common.no;
  }
  if (attr.valueText !== null && attr.valueText !== undefined && attr.valueText !== '') {
    return `${formatRawOptionLabel(attr.valueText)}${unitSuffix}`;
  }
  return '—';
}

export function tenantStatusLabel(status: TenantStatusValue): string {
  const s = getDictionary().statuses;
  return status === TenantStatus.Active ? s.active : s.suspended;
}

export function configStatusLabel(status: ConfigVersionStatusValue): string {
  const s = getDictionary().statuses;
  switch (status) {
    case ConfigVersionStatus.Draft:
      return s.draft;
    case ConfigVersionStatus.Validated:
      return s.validated;
    case ConfigVersionStatus.Published:
      return s.published;
    case ConfigVersionStatus.Archived:
      return s.archived;
    default:
      return s.unknown;
  }
}

export function productStatusLabel(status: ProductStatusValue): string {
  const s = getDictionary().statuses;
  switch (status) {
    case ProductStatus.Draft:
      return s.draft;
    case ProductStatus.Active:
      return s.active;
    case ProductStatus.Archived:
      return s.archived;
    default:
      return s.unknown;
  }
}

export function orderStatusLabel(status: OrderStatusValue): string {
  const s = getDictionary().statuses;
  switch (status) {
    case OrderStatus.Pending:
      return s.pending;
    case OrderStatus.Confirmed:
      return s.confirmed;
    case OrderStatus.Completed:
      return s.completed;
    case OrderStatus.Cancelled:
      return s.cancelled;
    default:
      return s.unknown;
  }
}

export function paymentMethodLabel(method: PaymentMethodValue): string {
  const s = getDictionary().statuses;
  switch (method) {
    case PaymentMethod.CashOnDelivery:
      return s.cashOnDelivery;
    case PaymentMethod.OnlineCard: {
      const locale = useLocaleStore.getState().locale;
      return tr(locale, 'Onlayn kart', 'Online card', 'Онлайн-карта');
    }
    case PaymentMethod.ManualTransfer:
    default:
      return s.manualTransfer;
  }
}

export function catalogDataTypeLabel(dataType: number): string {
  switch (dataType) {
    case CatalogAttributeDataType.Select:
      return 'Select';
    case CatalogAttributeDataType.MultiSelect:
      return 'Multi-Select';
    case CatalogAttributeDataType.Range:
      return 'Range';
    case CatalogAttributeDataType.Boolean:
      return 'Boolean';
    case CatalogAttributeDataType.Text:
      return 'Text';
    default:
      return 'Text';
  }
}

export function mapConfigDataTypeToCatalog(dataType: ConfigAttrType): number {
  switch (dataType) {
    case 'select':
      return CatalogAttributeDataType.Select;
    case 'multi-select':
      return CatalogAttributeDataType.MultiSelect;
    case 'range':
      return CatalogAttributeDataType.Range;
    case 'boolean':
      return CatalogAttributeDataType.Boolean;
    case 'text':
      return CatalogAttributeDataType.Text;
    default:
      return CatalogAttributeDataType.Text;
  }
}

export function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function formatPrice(value: number, currency = 'AZN'): string {
  const hasFraction = Math.round(value * 100) % 100 !== 0;
  const [whole = '0', fraction] = value.toFixed(hasFraction ? 2 : 0).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${grouped}${fraction ? `,${fraction}` : ''} ${currency}`;
}

export function formatNumber(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
