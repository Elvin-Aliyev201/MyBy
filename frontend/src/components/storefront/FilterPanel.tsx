import type { CSSProperties } from 'react';
import { Check } from 'lucide-react';
import type { FilterDefinition } from '@/types/catalog';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import { tr, useTranslation } from '@/i18n/useTranslation';

export type FilterSelections = Record<string, string[]>;
export type PriceRange = [number, number];

interface FilterPanelProps {
  filters: FilterDefinition[];
  selections: FilterSelections;
  onToggle: (filterId: string, value: string) => void;
  price: PriceRange;
  onPriceChange: (range: PriceRange) => void;
  onReset: () => void;
  activeCount: number;
  facetCounts: Record<string, Record<string, number>>;
}

export function FilterPanel({ filters, selections, onToggle, price, onPriceChange, onReset, activeCount, facetCounts }: FilterPanelProps) {
  const { locale } = useTranslation();
  const filtersLabel = tr(locale, 'Filtrlər', 'Filters', 'Фильтры');
  return (
    <aside className="sf-filters" aria-label={filtersLabel}>
      <div className="sf-filters__head">
        <h2 className="sf-filters__title">{filtersLabel}</h2>
        {activeCount > 0 && <span className="sf-filters__badge tabular">{activeCount}</span>}
      </div>

      {filters.map((filter) => {
        const selected = selections[filter.id] ?? [];
        const counts = facetCounts[filter.id] ?? {};
        if (filter.kind === 'range_slider') {
          const min = filter.min ?? 0;
          const max = filter.max ?? 1000;
          const step = max > 2000 ? 50 : max > 500 ? 10 : 1;
          const lowPct = ((price[0] - min) / (max - min)) * 100;
          const highPct = ((price[1] - min) / (max - min)) * 100;
          return (
            <fieldset key={filter.id} className="sf-filter">
              <legend className="sf-filter__title">{filter.displayName} ({filter.unit})</legend>
              <div className="sf-range__values tabular">
                <span>{formatPrice(price[0], filter.unit)}</span>
                <span>{formatPrice(price[1], filter.unit)}</span>
              </div>
              <div className="sf-range" style={{ '--low': `${lowPct}%`, '--high': `${highPct}%` } as CSSProperties}>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={price[0]}
                  aria-label={tr(locale, 'Minimum qiymət', 'Minimum price', 'Минимальная цена')}
                  onChange={(e) => onPriceChange([Math.min(Number(e.target.value), price[1] - step), price[1]])}
                />
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={price[1]}
                  aria-label={tr(locale, 'Maksimum qiymət', 'Maximum price', 'Максимальная цена')}
                  onChange={(e) => onPriceChange([price[0], Math.max(Number(e.target.value), price[0] + step)])}
                />
              </div>
            </fieldset>
          );
        }

        return (
          <fieldset key={filter.id} className="sf-filter">
            <legend className="sf-filter__title">{filter.displayName}</legend>
            <div className={cn('sf-filter__options', `sf-filter__options--${filter.kind}`)}>
              {filter.options?.map((option) => {
                const checked = selected.includes(option.value);
                const count = counts[option.value] ?? 0;
                const disabled = count === 0 && !checked;
                if (filter.kind === 'checkbox') {
                  return (
                    <label key={option.value} className={cn('sf-check', disabled && 'is-disabled')}>
                      <input type="checkbox" checked={checked} disabled={disabled} onChange={() => onToggle(filter.id, option.value)} />
                      <span className="sf-check__box" aria-hidden><Check /></span>
                      <span className="sf-check__label">{option.label}</span>
                      <span className="sf-check__count tabular">{count}</span>
                    </label>
                  );
                }
                if (filter.kind === 'color_swatch') {
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={checked}
                      disabled={disabled}
                      title={option.label}
                      className={cn('sf-swatch', checked && 'is-active')}
                      onClick={() => onToggle(filter.id, option.value)}
                    >
                      <span className="sf-swatch__dot" style={{ background: option.swatch }} />
                      <span className="sf-swatch__label">{option.label}</span>
                    </button>
                  );
                }
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={checked}
                    disabled={disabled}
                    className={cn('sf-pill', checked && 'is-active')}
                    onClick={() => onToggle(filter.id, option.value)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      <button type="button" className="sf-btn sf-btn--outline sf-btn--block" onClick={onReset} disabled={activeCount === 0}>
        {tr(locale, 'Filtrləri təmizlə', 'Clear filters', 'Сбросить фильтры')}
      </button>
    </aside>
  );
}
