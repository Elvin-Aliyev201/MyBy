import { useState } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import type { DiscoveryFilterInput, DiscoveryFilterWidgetResponse } from '@/types/api';

interface DynamicFilterWidgetProps {
  widget: DiscoveryFilterWidgetResponse;
  value: DiscoveryFilterInput | undefined;
  onChange: (next: DiscoveryFilterInput | null) => void;
  compact?: boolean;
}

export function DynamicFilterWidget({
  widget,
  value,
  onChange,
  compact = false,
}: DynamicFilterWidgetProps) {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(widget.collapsedByDefault);

  const selectedValues = value?.values ?? [];

  function toggleOption(optionVal: string) {
    const exists = selectedValues.includes(optionVal);
    const nextValues = exists
      ? selectedValues.filter((v) => v !== optionVal)
      : [...selectedValues, optionVal];
    if (nextValues.length === 0) {
      onChange(null);
    } else {
      onChange({ filterId: widget.id, values: nextValues });
    }
  }

  function setSingleOption(optionVal: string) {
    if (!optionVal || selectedValues[0] === optionVal) {
      onChange(null);
    } else {
      onChange({ filterId: widget.id, values: [optionVal] });
    }
  }

  if (compact) {
    if (widget.filterType === 'dropdown') {
      return (
        <select
          value={selectedValues[0] ?? ''}
          onChange={(e) => setSingleOption(e.target.value)}
          className="h-[34px] px-3 rounded-full border text-[12px] font-medium"
          style={{
            background: 'var(--sf-surface, var(--surface))',
            borderColor: 'var(--sf-border, var(--border))',
            color: 'var(--sf-text, var(--text))',
          }}
        >
          <option value="">{widget.displayName}</option>
          {widget.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label} ({opt.count})
            </option>
          ))}
        </select>
      );
    }

    if (widget.filterType === 'toggle') {
      const checked = Boolean(value?.boolValue);
      return (
        <button
          type="button"
          onClick={() =>
            checked ? onChange(null) : onChange({ filterId: widget.id, boolValue: true })
          }
          className={`sf-pill ${checked ? 'is-active' : ''}`}
        >
          {widget.displayName}
        </button>
      );
    }

    return (
      <div className="inline-flex items-center gap-1.5 flex-wrap">
        <span
          className="text-[11px] font-medium"
          style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
        >
          {widget.displayName}:
        </span>
        {widget.options.map((opt) => {
          const active = selectedValues.includes(opt.value);
          const swatchColor =
            opt.meta?.hex ??
            (widget.filterType === 'color_swatch'
              ? 'var(--sf-text, var(--text))'
              : undefined);
          if (swatchColor) {
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleOption(opt.value)}
                className={`sf-swatch ${active ? 'is-active' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="sf-swatch__dot"
                  style={{ backgroundColor: swatchColor }}
                />
                <span>{opt.label}</span>
                <span className="sf-check__count tabular-nums">({opt.count})</span>
              </button>
            );
          }
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleOption(opt.value)}
              className={`sf-pill ${active ? 'is-active' : ''}`}
            >
              <span>{opt.label}</span>
              <span className="opacity-70 font-mono text-[10px] ml-1">({opt.count})</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="sf-filter first:pt-0 last:border-b-0">
      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        className="w-full flex items-center justify-between text-left mb-2"
        style={{ color: 'var(--sf-text, var(--text))' }}
      >
        <span className="text-[14px] font-semibold">{widget.displayName}</span>
        {collapsed ? (
          <ChevronDown
            className="w-4 h-4"
            style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
          />
        ) : (
          <ChevronUp
            className="w-4 h-4"
            style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
          />
        )}
      </button>

      {!collapsed ? (
        <div className="flex flex-col gap-2">
          {widget.filterType === 'range_slider' ? (
            <div className="flex flex-col gap-2">
              <div className="sf-range__values font-mono tabular-nums">
                <span>
                  {value?.min ?? widget.rangeMin ?? 0}
                  {widget.unit ? ` ${widget.unit}` : ''}
                </span>
                <span>
                  {value?.max ?? widget.rangeMax ?? 100}
                  {widget.unit ? ` ${widget.unit}` : ''}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder={t.storefront.minPlaceholder}
                  min={widget.rangeMin ?? undefined}
                  max={widget.rangeMax ?? undefined}
                  step={widget.rangeStep ?? 1}
                  value={value?.min ?? ''}
                  onChange={(e) => {
                    const nextMin = e.target.value === '' ? null : Number(e.target.value);
                    const nextMax = value?.max ?? null;
                    if (nextMin === null && nextMax === null) onChange(null);
                    else onChange({ filterId: widget.id, min: nextMin, max: nextMax });
                  }}
                  className="w-full px-2.5 py-1.5 border font-mono text-[12px]"
                  style={{
                    background: 'var(--sf-surface, var(--surface))',
                    borderColor: 'var(--sf-border, var(--border))',
                    color: 'var(--sf-text, var(--text))',
                    borderRadius: 'var(--sf-radius-control, var(--r-control))',
                  }}
                />
                <input
                  type="number"
                  placeholder={t.storefront.maxPlaceholder}
                  min={widget.rangeMin ?? undefined}
                  max={widget.rangeMax ?? undefined}
                  step={widget.rangeStep ?? 1}
                  value={value?.max ?? ''}
                  onChange={(e) => {
                    const nextMax = e.target.value === '' ? null : Number(e.target.value);
                    const nextMin = value?.min ?? null;
                    if (nextMin === null && nextMax === null) onChange(null);
                    else onChange({ filterId: widget.id, min: nextMin, max: nextMax });
                  }}
                  className="w-full px-2.5 py-1.5 border font-mono text-[12px]"
                  style={{
                    background: 'var(--sf-surface, var(--surface))',
                    borderColor: 'var(--sf-border, var(--border))',
                    color: 'var(--sf-text, var(--text))',
                    borderRadius: 'var(--sf-radius-control, var(--r-control))',
                  }}
                />
              </div>
            </div>
          ) : widget.filterType === 'toggle' ? (
            <div className="flex items-center justify-between">
              <span
                className="text-[13px]"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              >
                {t.storefront.enableMatching}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(value?.boolValue)}
                onClick={() =>
                  value?.boolValue
                    ? onChange(null)
                    : onChange({ filterId: widget.id, boolValue: true })
                }
                className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                  value?.boolValue ? 'justify-end' : 'justify-start'
                }`}
                style={{
                  background: value?.boolValue
                    ? 'var(--sf-primary, var(--blue-600))'
                    : 'var(--sf-border, var(--border-strong))',
                }}
              >
                <span
                  className="w-4 h-4 rounded-full"
                  style={{
                    background: value?.boolValue
                      ? 'var(--sf-on-primary, var(--color-on-primary))'
                      : 'var(--sf-surface, var(--surface))',
                  }}
                />
              </button>
            </div>
          ) : widget.filterType === 'dropdown' ? (
            <select
              value={selectedValues[0] ?? ''}
              onChange={(e) => setSingleOption(e.target.value)}
              className="w-full h-9 px-2.5 border text-[13px]"
              style={{
                background: 'var(--sf-surface, var(--surface))',
                borderColor: 'var(--sf-border, var(--border))',
                color: 'var(--sf-text, var(--text))',
                borderRadius: 'var(--sf-radius-control, var(--r-control))',
              }}
            >
              <option value="">{t.storefront.allOptions}</option>
              {widget.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          ) : widget.filterType === 'color_swatch' ? (
            <div className="sf-filter__options sf-filter__options--color_swatch">
              {widget.options.map((opt) => {
                const active = selectedValues.includes(opt.value);
                const swatchColor = opt.meta?.hex ?? 'var(--sf-text, var(--text))';
                return (
                  <button
                    key={opt.value}
                    type="button"
                    title={`${opt.label} (${opt.count})`}
                    onClick={() => toggleOption(opt.value)}
                    className={`sf-swatch ${active ? 'is-active' : ''}`}
                  >
                    <span
                      className="sf-swatch__dot"
                      style={{ backgroundColor: swatchColor }}
                    />
                    <span>{opt.label}</span>
                    <span className="sf-check__count tabular-nums">{opt.count}</span>
                  </button>
                );
              })}
            </div>
          ) : widget.filterType === 'pill_select' ? (
            <div className="sf-filter__options sf-filter__options--pill_select">
              {widget.options.map((opt) => {
                const active = selectedValues.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleOption(opt.value)}
                    className={`sf-pill ${active ? 'is-active' : ''}`}
                  >
                    {opt.label} ({opt.count})
                  </button>
                );
              })}
            </div>
          ) : widget.filterType === 'radio' ? (
            <div className="sf-filter__options sf-filter__options--checkbox">
              {widget.options.map((opt) => {
                const active = selectedValues[0] === opt.value;
                return (
                  <label
                    key={opt.value}
                    className="flex items-center justify-between gap-2 py-1 px-1.5 -mx-1.5 rounded cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <input
                        type="radio"
                        name={`radio-${widget.id}`}
                        checked={active}
                        onChange={() => setSingleOption(opt.value)}
                        style={{ accentColor: 'var(--sf-primary, var(--blue-600))' }}
                      />
                      <span
                        className="text-[14px]"
                        style={{ color: 'var(--sf-text, var(--text))' }}
                      >
                        {opt.label}
                      </span>
                    </span>
                    <span className="sf-check__count tabular-nums">{opt.count}</span>
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="sf-filter__options sf-filter__options--checkbox">
              {widget.options.map((opt) => {
                const active = selectedValues.includes(opt.value);
                return (
                  <label key={opt.value} className="sf-check">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleOption(opt.value)}
                    />
                    <span className="sf-check__box" aria-hidden="true">
                      <Check />
                    </span>
                    <span className="sf-check__label">{opt.label}</span>
                    <span className="sf-check__count tabular-nums">{opt.count}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
