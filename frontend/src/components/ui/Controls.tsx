import { useEffect, useId, useState, type ChangeEvent, type CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { isValidHex, normalizeHex } from '@/lib/color';
import { tr, useTranslation } from '@/i18n/useTranslation';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export function Slider({ label, value, min, max, step = 1, unit = '', onChange }: SliderProps) {
  const id = useId();
  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;
  return (
    <div className="slider">
      <div className="slider__row">
        <label htmlFor={id} className="field__label">{label}</label>
        <output htmlFor={id} className="slider__value tabular">{value}{unit}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider__input"
        style={{ '--fill': `${pct}%` } as CSSProperties}
      />
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

export function Switch({ checked, onChange, label, description }: SwitchProps) {
  const id = useId();
  return (
    <div className="switch-row">
      <div className="switch-row__text">
        <label htmlFor={id} className="switch-row__label">{label}</label>
        {description && <p className="switch-row__desc">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        className={cn('switch', checked && 'is-on')}
        onClick={() => onChange(!checked)}
      >
        <span className="switch__thumb" />
      </button>
    </div>
  );
}

interface ColorFieldProps {
  label: string;
  value: string;
  hint?: string;
  onChange: (value: string) => void;
  compact?: boolean;
}

export function ColorField({ label, value, hint, onChange, compact }: ColorFieldProps) {
  const id = useId();
  const { locale } = useTranslation();
  const [text, setText] = useState(value);

  useEffect(() => setText(value), [value]);

  const commit = (next: string) => {
    const hex = normalizeHex(next);
    if (isValidHex(hex)) onChange(hex);
    else setText(value);
  };

  return (
    <div className={cn('color-field', compact && 'color-field--compact')}>
      <label className="color-field__swatch" style={{ background: value }}>
        <span className="color-field__name">{label}</span>
        <input
          type="color"
          className="color-field__picker"
          value={isValidHex(value) ? normalizeHex(value).toLowerCase() : '#000000'}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value.toUpperCase())}
          aria-label={tr(locale, `${label} rəngini seç`, `Pick ${label} color`, `Выбрать цвет: ${label}`)}
        />
      </label>
      <label htmlFor={id} className="sr-only">
        {tr(locale, `${label} HEX dəyəri`, `${label} HEX value`, `HEX-значение: ${label}`)}
      </label>
      <input
        id={id}
        className="color-field__hex tabular"
        value={text}
        maxLength={7}
        spellCheck={false}
        onChange={(e) => setText(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') commit((e.target as HTMLInputElement).value); }}
      />
      {hint ? (
        <p className="mt-1 px-0.5 text-[11px] leading-tight" style={{ color: 'var(--text-3)' }}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
