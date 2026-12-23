import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: (id: string, describedBy?: string) => ReactNode;
  className?: string;
  aside?: ReactNode;
}

export function Field({ label, hint, error, children, className, aside }: FieldProps) {
  const id = useId();
  const hintId = hint || error ? `${id}-hint` : undefined;
  return (
    <div className={cn('field', error && 'field--error', className)}>
      <div className="field__label-row">
        <label className="field__label" htmlFor={id}>{label}</label>
        {aside}
      </div>
      {children(id, hintId)}
      {(error || hint) && (
        <p id={hintId} className={cn('field__hint', error && 'field__hint--error')}>{error ?? hint}</p>
      )}
    </div>
  );
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  leading?: ReactNode;
  trailing?: ReactNode;
}

export function TextInput({ leading, trailing, className, ...rest }: TextInputProps) {
  return (
    <div className={cn('input', leading && 'input--leading', trailing && 'input--trailing', className)}>
      {leading && <span className="input__affix input__affix--lead">{leading}</span>}
      <input className="input__control" {...rest} />
      {trailing && <span className="input__affix input__affix--trail">{trailing}</span>}
    </div>
  );
}

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  options: SelectOption[];
}

export function Select({ options, className, ...rest }: SelectProps) {
  return (
    <div className={cn('select', className)}>
      <select className="select__control" {...rest}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
      <ChevronDown size={16} className="select__chevron" aria-hidden />
    </div>
  );
}
