import { AxiosError } from 'axios';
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
  return new Intl.DateTimeFormat('en-GB', {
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
    return attr.valueBoolean ? 'Yes' : 'No';
  }
  if (attr.valueText !== null && attr.valueText !== undefined && attr.valueText !== '') {
    return `${attr.valueText}${unitSuffix}`;
  }
  return '—';
}

export function tenantStatusLabel(status: TenantStatusValue): string {
  return status === TenantStatus.Active ? 'Active' : 'Suspended';
}

export function configStatusLabel(status: ConfigVersionStatusValue): string {
  switch (status) {
    case ConfigVersionStatus.Draft:
      return 'Draft';
    case ConfigVersionStatus.Validated:
      return 'Validated';
    case ConfigVersionStatus.Published:
      return 'Published';
    case ConfigVersionStatus.Archived:
      return 'Archived';
    default:
      return 'Unknown';
  }
}

export function productStatusLabel(status: ProductStatusValue): string {
  switch (status) {
    case ProductStatus.Draft:
      return 'Draft';
    case ProductStatus.Active:
      return 'Active';
    case ProductStatus.Archived:
      return 'Archived';
    default:
      return 'Unknown';
  }
}

export function orderStatusLabel(status: OrderStatusValue): string {
  switch (status) {
    case OrderStatus.Pending:
      return 'Pending';
    case OrderStatus.Confirmed:
      return 'Confirmed';
    case OrderStatus.Completed:
      return 'Completed';
    case OrderStatus.Cancelled:
      return 'Cancelled';
    default:
      return 'Unknown';
  }
}

export function paymentMethodLabel(method: PaymentMethodValue): string {
  return method === PaymentMethod.CashOnDelivery
    ? 'Cash on Delivery'
    : 'Manual Bank Transfer';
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
