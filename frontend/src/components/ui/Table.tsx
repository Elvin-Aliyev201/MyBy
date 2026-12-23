import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/cn';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { Skeleton } from './Skeleton';

export interface TableColumn<T> {
  key: string;
  header: ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
  render: (row: T) => ReactNode;
}

interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  loadingRows?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActions?: ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
}

export function Table<T>({
  columns,
  data,
  rowKey,
  loading,
  loadingRows = 5,
  emptyTitle,
  emptyDescription,
  emptyActions,
  onRowClick,
  className,
}: TableProps<T>) {
  const { locale } = useTranslation();
  const resolvedEmptyTitle =
    emptyTitle ?? tr(locale, 'Məlumat tapılmadı', 'No data found', 'Данные не найдены');

  if (loading) {
    return (
      <div className={cn('skeleton-stack', className)} aria-busy="true">
        {Array.from({ length: loadingRows }).map((_, index) => (
          <Skeleton key={index} height={42} />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className={cn('empty', className)}>
        <span className="empty__icon" aria-hidden>
          <Inbox size={22} />
        </span>
        <h3 className="empty__title">{resolvedEmptyTitle}</h3>
        {emptyDescription && <p className="empty__text">{emptyDescription}</p>}
        {emptyActions && <div className="empty__actions">{emptyActions}</div>}
      </div>
    );
  }

  return (
    <div className={cn('table-wrap', className)}>
      <table className="table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn('table__th', col.className)}
                style={col.align ? { textAlign: col.align } : undefined}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr
              key={rowKey(row)}
              className={cn('table__tr', onRowClick && 'table__tr--clickable')}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={cn('table__td', col.className)}
                  style={col.align ? { textAlign: col.align } : undefined}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
