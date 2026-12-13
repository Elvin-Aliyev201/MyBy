import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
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
          className="px-3 py-1.5 rounded-full bg-surface border border-outline font-label text-[12px] text-on-surface focus:border-primary focus:outline-none"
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
          className={`px-3 py-1.5 rounded-full font-label text-[12px] border transition-colors ${
            checked
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface text-on-surface border-outline hover:border-primary'
          }`}
        >
          {widget.displayName}
        </button>
      );
    }

    return (
      <div className="inline-flex items-center gap-1.5">
        <span className="font-label text-[11px] text-on-surface-variant">
          {widget.displayName}:
        </span>
        {widget.options.map((opt) => {
          const active = selectedValues.includes(opt.value);
          const swatchHex =
            opt.meta?.hex ?? (widget.filterType === 'color_swatch' ? '#0A0A0B' : undefined);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleOption(opt.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-[12px] border transition-colors ${
                active
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface text-on-surface border-outline hover:border-primary'
              }`}
            >
              {swatchHex ? (
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: swatchHex }}
                />
              ) : null}
              <span>{opt.label}</span>
              <span className="opacity-70 font-mono text-[10px]">({opt.count})</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5 pt-3 border-t border-outline first:pt-0 first:border-t-0">
      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        className="flex items-center justify-between text-left"
      >
        <span className="font-label text-[13px] font-medium text-on-surface">
          {widget.displayName}
        </span>
        {collapsed ? (
          <ChevronDown className="w-4 h-4 text-on-surface-variant" />
        ) : (
          <ChevronUp className="w-4 h-4 text-on-surface-variant" />
        )}
      </button>

      {!collapsed ? (
        <div className="flex flex-col gap-2">
          {widget.filterType === 'range_slider' ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between font-mono text-[11px] text-on-surface-variant tabular-nums">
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
                  className="px-2 py-1 bg-surface border border-outline rounded-sm font-mono text-[12px]"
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
                  className="px-2 py-1 bg-surface border border-outline rounded-sm font-mono text-[12px]"
                />
              </div>
            </div>
          ) : widget.filterType === 'toggle' ? (
            <div className="flex items-center justify-between">
              <span className="font-body text-[12px] text-on-surface-variant">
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
                  value?.boolValue
                    ? 'bg-primary justify-end'
                    : 'bg-outline-strong justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-on-primary" />
              </button>
            </div>
          ) : widget.filterType === 'dropdown' ? (
            <select
              value={selectedValues[0] ?? ''}
              onChange={(e) => setSingleOption(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-sm font-body text-[13px] focus:border-primary focus:outline-none"
            >
              <option value="">{t.storefront.allOptions}</option>
              {widget.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          ) : widget.filterType === 'color_swatch' ? (
            <div className="flex flex-wrap items-center gap-2">
              {widget.options.map((opt) => {
                const active = selectedValues.includes(opt.value);
                const hex = opt.meta?.hex ?? '#0A0A0B';
                return (
                  <button
                    key={opt.value}
                    type="button"
                    title={`${opt.label} (${opt.count})`}
                    onClick={() => toggleOption(opt.value)}
                    className={`w-6 h-6 rounded-full border transition-all ${
                      active
                        ? 'ring-2 ring-primary ring-offset-2 border-primary'
                        : 'border-outline-strong'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>
          ) : widget.filterType === 'pill_select' ? (
            <div className="flex flex-wrap gap-1.5">
              {widget.options.map((opt) => {
                const active = selectedValues.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleOption(opt.value)}
                    className={`px-2.5 py-1 rounded-full font-label text-[11px] border transition-colors ${
                      active
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface text-on-surface border-outline hover:border-primary'
                    }`}
                  >
                    {opt.label} ({opt.count})
                  </button>
                );
              })}
            </div>
          ) : widget.filterType === 'radio' ? (
            <div className="flex flex-col gap-1.5">
              {widget.options.map((opt) => {
                const active = selectedValues[0] === opt.value;
                return (
                  <label
                    key={opt.value}
                    className="inline-flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="radio"
                        name={`radio-${widget.id}`}
                        checked={active}
                        onChange={() => setSingleOption(opt.value)}
                        className="text-primary focus:ring-primary"
                      />
                      <span className="font-body text-[13px] text-on-surface">
                        {opt.label}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                      {opt.count}
                    </span>
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {widget.options.map((opt) => {
                const active = selectedValues.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className="inline-flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleOption(opt.value)}
                        className="w-4 h-4 rounded-sm border-outline-strong text-primary focus:ring-primary"
                      />
                      <span className="font-body text-[13px] text-on-surface">
                        {opt.label}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                      {opt.count}
                    </span>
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
