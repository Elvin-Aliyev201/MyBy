import { Badge } from './Badge';
import {
  ConfigVersionStatus,
  OrderStatus,
  ProductStatus,
  TenantStatus,
} from '@/types/api';

type StatusTone = 'success' | 'info' | 'neutral' | 'warning' | 'danger';

interface StatusBadgeProps {
  kind: 'order' | 'product' | 'tenant' | 'config' | 'boolean';
  value: number | string | boolean;
  label: string;
  dot?: boolean;
}

function resolveTone(
  kind: StatusBadgeProps['kind'],
  value: number | string | boolean,
): StatusTone {
  if (kind === 'boolean') {
    return value ? 'success' : 'neutral';
  }
  if (kind === 'order') {
    if (value === OrderStatus.Pending || value === 'Pending') return 'warning';
    if (value === OrderStatus.Confirmed || value === 'Confirmed') return 'info';
    if (value === OrderStatus.Completed || value === 'Completed') return 'success';
    if (value === OrderStatus.Cancelled || value === 'Cancelled') return 'danger';
    return 'neutral';
  }
  if (kind === 'product') {
    if (value === ProductStatus.Active || value === 'Active') return 'success';
    if (value === ProductStatus.Draft || value === 'Draft') return 'warning';
    return 'neutral';
  }
  if (kind === 'tenant') {
    if (value === TenantStatus.Active || value === 'Active') return 'success';
    if (value === TenantStatus.Suspended || value === 'Suspended') return 'danger';
    return 'neutral';
  }
  if (value === ConfigVersionStatus.Published || value === 'Published') return 'success';
  if (value === ConfigVersionStatus.Validated || value === 'Validated') return 'info';
  if (value === ConfigVersionStatus.Draft || value === 'Draft') return 'warning';
  return 'neutral';
}

export function StatusBadge({ kind, value, label, dot = true }: StatusBadgeProps) {
  return (
    <Badge tone={resolveTone(kind, value)} dot={dot}>
      {label}
    </Badge>
  );
}
