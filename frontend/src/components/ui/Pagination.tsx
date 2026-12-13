import { ChevronLeft, ChevronRight } from 'lucide-react';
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
  if (totalPages <= 1 && totalCount === undefined) return null;

  const safeTotal = Math.max(1, totalPages);

  return (
    <div className="pagination" role="navigation" aria-label="Səhifələmə">
      <span className="pagination__info tabular">
        {label ??
          `Səhifə ${page} / ${safeTotal}${
            totalCount !== undefined ? ` · Cəmi ${totalCount}` : ''
          }`}
      </span>
      <div className="pagination__controls">
        <Button
          size="sm"
          variant="secondary"
          disabled={page <= 1}
          leadingIcon={<ChevronLeft size={15} />}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          Əvvəlki
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={page >= safeTotal}
          trailingIcon={<ChevronRight size={15} />}
          onClick={() => onPageChange(Math.min(safeTotal, page + 1))}
        >
          Növbəti
        </Button>
      </div>
    </div>
  );
}
