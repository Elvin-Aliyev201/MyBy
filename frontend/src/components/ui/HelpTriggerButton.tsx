import { HelpCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useHelpModeStore } from '@/stores/helpModeStore';
import { useTranslation } from '@/i18n/useTranslation';

export function HelpTriggerButton() {
  const { t } = useTranslation();
  const { enabled, toggle } = useHelpModeStore();

  return (
    <button
      type="button"
      onClick={toggle}
      data-help-key="f1Toggle"
      title="F1"
      className={cn(
        'btn',
        enabled ? 'btn--primary' : 'btn--secondary',
        'btn--sm',
        'shrink-0',
      )}
      style={
        enabled
          ? {
              background: 'var(--sf-primary, var(--blue-600))',
              borderColor: 'var(--sf-primary, var(--blue-600))',
              color: 'var(--sf-on-primary, var(--surface))',
              borderRadius: 'var(--sf-radius-control, var(--r-small))',
            }
          : {
              background: 'var(--sf-surface, var(--surface))',
              borderColor: 'var(--sf-border, var(--border-strong))',
              color: 'var(--sf-text, var(--text))',
              borderRadius: 'var(--sf-radius-control, var(--r-small))',
            }
      }
    >
      <span className="btn__icon" aria-hidden>
        <HelpCircle size={15} />
      </span>
      <span className="btn__label hidden sm:inline">{t.help.triggerLabel}</span>
      <kbd
        className="px-1 py-0.5 font-mono text-[10px] leading-none border"
        style={
          enabled
            ? {
                borderRadius: 'var(--r-small)',
                borderColor: 'color-mix(in srgb, var(--sf-on-primary, var(--surface)) 35%, transparent)',
                color: 'var(--sf-on-primary, var(--surface))',
              }
            : {
                borderRadius: 'var(--r-small)',
                borderColor: 'var(--sf-border, var(--border))',
                background: 'var(--sf-surface-muted, var(--surface-2))',
                color: 'var(--sf-text-muted, var(--text-2))',
              }
        }
      >
        F1
      </kbd>
    </button>
  );
}
