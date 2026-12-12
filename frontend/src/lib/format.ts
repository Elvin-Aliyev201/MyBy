import { AxiosError } from 'axios';
import { getDictionary } from '@/i18n/useTranslation';
import { useLocaleStore } from '@/i18n/localeStore';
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

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const locale = useLocaleStore.getState().locale;
  return new Intl.DateTimeFormat(locale === 'az' ? 'az-Latn-AZ' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const base = import.meta.env.VITE_API_BASE_URL ?? '';
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return `${base}${normalized}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface ProblemValidationError {
  code: string;
  description: string;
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
  return data.errors
    .map((item) => ({
      code: item.code ?? item.Code ?? 'VAL-ERR',
      description: item.description ?? item.Description ?? 'Validation rule failed',
    }))
    .filter((item) => item.description.length > 0);
}

export function extractProblemMessage(error: unknown, fallback = 'Operation failed'): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ProblemDetailsPayload | string | undefined;
    if (typeof data === 'string' && data.trim().length > 0) {
      return data;
    }
    if (data && typeof data === 'object') {
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        const first = data.errors[0];
        const code = first.code ?? first.Code;
        const desc = first.description ?? first.Description;
        if (desc) return code ? `${code}: ${desc}` : desc;
      }
      if (data.errors && !Array.isArray(data.errors)) {
        const firstKey = Object.keys(data.errors)[0];
        if (firstKey && data.errors[firstKey]?.length) {
          return data.errors[firstKey][0];
        }
      }
      if (data.detail) return data.detail;
      if (data.title) return data.title;
    }
    if (error.message) return error.message;
  }
  if (error instanceof Error) return error.message;
  return fallback;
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
    return `${attr.valueArray.join(', ')}${unitSuffix}`;
  }
  if (attr.valueNumber !== null && attr.valueNumber !== undefined) {
    return `${attr.valueNumber}${unitSuffix}`;
  }
  if (attr.valueBoolean !== null && attr.valueBoolean !== undefined) {
    const dict = getDictionary();
    return attr.valueBoolean ? dict.common.yes : dict.common.no;
  }
  if (attr.valueText !== null && attr.valueText !== undefined && attr.valueText !== '') {
    return `${attr.valueText}${unitSuffix}`;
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
  return method === PaymentMethod.CashOnDelivery ? s.cashOnDelivery : s.manualTransfer;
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
