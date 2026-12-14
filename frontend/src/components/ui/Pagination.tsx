import { ChevronLeft, ChevronRight } from 'lucide-react';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { Button } from './Button';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalCount?: number;
  onPageChange: (nextPage: number) => void;
  label?: string;
}

export function Pagination({
  page,
  totalPages,
  totalCount,
  onPageChange,
  label,
}: PaginationProps) {
  const { locale } = useTranslation();

  if (totalPages <= 1 && totalCount === undefined) return null;

  const safeTotal = Math.max(1, totalPages);
  const defaultLabel = tr(
    locale,
    `Səhifə ${page} / ${safeTotal}${totalCount !== undefined ? ` · Cəmi ${totalCount}` : ''}`,
    `Page ${page} / ${safeTotal}${totalCount !== undefined ? ` · Total ${totalCount}` : ''}`,
    `Страница ${page} / ${safeTotal}${totalCount !== undefined ? ` · Всего ${totalCount}` : ''}`,
  );

  return (
    <div
      className="pagination"
      role="navigation"
      aria-label={tr(locale, 'Səhifələmə', 'Pagination', 'Пагинация')}
    >
      <span className="pagination__info tabular">
        {label ?? defaultLabel}
      </span>
      <div className="pagination__controls">
        <Button
          size="sm"
          variant="secondary"
          disabled={page <= 1}
          leadingIcon={<ChevronLeft size={15} />}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          {tr(locale, 'Əvvəlki', 'Previous', 'Назад')}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={page >= safeTotal}
          trailingIcon={<ChevronRight size={15} />}
          onClick={() => onPageChange(Math.min(safeTotal, page + 1))}
        >
          {tr(locale, 'Növbəti', 'Next', 'Далее')}
        </Button>
      </div>
    </div>
  );
}
