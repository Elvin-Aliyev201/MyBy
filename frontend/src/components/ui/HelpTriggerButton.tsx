import { HelpCircle } from 'lucide-react';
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
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border font-label text-[12px] font-medium transition-colors shrink-0 ${
        enabled
          ? 'bg-primary text-on-primary border-primary'
          : 'bg-surface text-on-surface border-outline hover:bg-surface-container'
      }`}
    >
      <HelpCircle className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">{t.help.triggerLabel}</span>
      <kbd
        className={`px-1 py-0.2 rounded-xs font-mono text-[10px] border ${
          enabled
            ? 'border-on-primary/30 text-on-primary'
            : 'border-outline bg-surface-container text-on-surface-variant'
        }`}
      >
        F1
      </kbd>
    </button>
  );
}
