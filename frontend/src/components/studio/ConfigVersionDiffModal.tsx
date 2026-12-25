import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, CheckCircle2, GitCompareArrows, Loader2 } from 'lucide-react';
import { configApi, type ConfigDiffEntry } from '@/api/configApi';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { configStatusLabel, extractProblemMessage } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { StoreConfigVersionResponse } from '@/types/api';

export interface ConfigVersionDiffModalProps {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  versions: StoreConfigVersionResponse[];
  initialFromId?: string;
  initialToId?: string;
}

const CHANGE_STYLES: Record<
  ConfigDiffEntry['changeType'],
  { row: string; badge: string }
> = {
  Added: {
    row: 'border-emerald-200 bg-emerald-50/70',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  Removed: {
    row: 'border-red-200 bg-red-50/70',
    badge: 'bg-red-100 text-red-800 border-red-300',
  },
  Modified: {
    row: 'border-amber-200 bg-amber-50/70',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
  },
};

function formatDiffValue(value: string | null): string {
  if (value === null || value === undefined || value === '') return '—';
  return value;
}

export function ConfigVersionDiffModal({
  open,
  onClose,
  tenantId,
  versions,
  initialFromId,
  initialToId,
}: ConfigVersionDiffModalProps) {
  const { locale } = useTranslation();
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [selectedSection, setSelectedSection] = useState<string>('ALL');

  useEffect(() => {
    if (!open) return;
    const defaultTo = initialToId || versions[0]?.id || '';
    const defaultFrom =
      initialFromId ||
      versions.find((v) => v.id !== defaultTo)?.id ||
      versions[0]?.id ||
      '';
    setFromId(defaultFrom);
    setToId(defaultTo);
    setSelectedSection('ALL');
  }, [open, initialFromId, initialToId, versions]);

  useEffect(() => {
    setSelectedSection('ALL');
  }, [fromId, toId]);

  const isSameVersion = Boolean(fromId && toId && fromId === toId);

  const diffQuery = useQuery({
    queryKey: ['config-diff', tenantId, fromId, toId],
    queryFn: () => configApi.diffVersions(tenantId, fromId, toId),
    enabled: open && Boolean(tenantId && fromId && toId) && !isSameVersion,
  });

  const changes = useMemo<ConfigDiffEntry[]>(() => {
    if (isSameVersion) return [];
    return diffQuery.data?.changes ?? [];
  }, [isSameVersion, diffQuery.data]);

  const sections = useMemo<string[]>(() => {
    const unique = new Set<string>();
    for (const entry of changes) {
      if (entry.section) unique.add(entry.section);
    }
    return Array.from(unique);
  }, [changes]);

  const filteredChanges = useMemo<ConfigDiffEntry[]>(() => {
    if (selectedSection === 'ALL') return changes;
    return changes.filter((entry) => entry.section === selectedSection);
  }, [changes, selectedSection]);

  const changeTypeLabel = (type: ConfigDiffEntry['changeType']) => {
    if (type === 'Added') return tr(locale, 'Əlavə edildi', 'Added', 'Добавлено');
    if (type === 'Removed') return tr(locale, 'Silindi', 'Removed', 'Удалено');
    return tr(locale, 'Dəyişdirildi', 'Modified', 'Изменено');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <GitCompareArrows size={18} style={{ color: 'var(--blue-600)' }} aria-hidden />
          <span>
            {tr(
              locale,
              'Konfiqurasiya versiyalarının müqayisəsi',
              'Compare configuration versions',
              'Сравнение версий конфигурации',
            )}
          </span>
        </span>
      }
      description={tr(
        locale,
        'İki versiya arasındakı JSON fərqlərini bölmələr üzrə yoxlayın.',
        'Inspect JSON differences between two versions grouped by section.',
        'Проверьте различия JSON между двумя версиями по разделам.',
      )}
      footer={
        <Button variant="secondary" onClick={onClose}>
          {tr(locale, 'Bağla', 'Close', 'Закрыть')}
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-end gap-3">
          <label className="flex flex-col gap-1.5 text-[12px] font-medium" style={{ color: 'var(--text-2)' }}>
            <span>{tr(locale, 'Başlanğıc versiya (From)', 'From version', 'Исходная версия (From)')}</span>
            <select
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-[13px] outline-none"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNumber} — {configStatusLabel(v.status)}
                </option>
              ))}
            </select>
          </label>

          <div className="hidden sm:flex items-center justify-center pb-2.5" style={{ color: 'var(--text-3)' }}>
            <ArrowRight size={16} aria-hidden />
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-medium" style={{ color: 'var(--text-2)' }}>
            <span>{tr(locale, 'Hədəf versiya (To)', 'To version', 'Целевая версия (To)')}</span>
            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-[13px] outline-none"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNumber} — {configStatusLabel(v.status)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {sections.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedSection('ALL')}
              className={cn(
                'px-2.5 py-1 rounded-full text-[12px] font-medium border transition-colors',
                selectedSection === 'ALL'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
              )}
            >
              {tr(locale, 'Hamısı', 'All', 'Все')} ({changes.length})
            </button>
            {sections.map((section) => {
              const count = changes.filter((c) => c.section === section).length;
              return (
                <button
                  key={section}
                  type="button"
                  onClick={() => setSelectedSection(section)}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-[12px] font-medium border transition-colors',
                    selectedSection === section
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                  )}
                >
                  {section} ({count})
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="max-h-[420px] overflow-y-auto flex flex-col gap-2 pr-1">
          {diffQuery.isLoading ? (
            <div
              className="flex items-center justify-center gap-2 py-12 text-[13px]"
              style={{ color: 'var(--text-2)' }}
            >
              <Loader2 size={18} className="animate-spin" aria-hidden />
              <span>
                {tr(locale, 'Fərqlər hesablanır...', 'Computing differences...', 'Вычисление различий...')}
              </span>
            </div>
          ) : diffQuery.isError ? (
            <div
              className="p-4 rounded-xl border flex items-start gap-2.5 text-[13px]"
              style={{
                background: 'var(--red-50)',
                borderColor: 'var(--red-line)',
                color: 'var(--red-700)',
              }}
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
              <div>
                <p className="font-semibold">
                  {tr(locale, 'Fərqləri yükləmək mümkün olmadı', 'Failed to load diff', 'Не удалось загрузить различия')}
                </p>
                <p className="mt-1 opacity-90">{extractProblemMessage(diffQuery.error)}</p>
              </div>
            </div>
          ) : filteredChanges.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-2 py-12 rounded-xl border border-dashed text-center"
              style={{ borderColor: 'var(--border)', color: 'var(--text-2)' }}
            >
              <CheckCircle2 size={24} className="text-emerald-600" aria-hidden />
              <p className="text-[13px] font-medium">
                {tr(locale, 'Fərq yoxdur', 'No differences', 'Различий нет')}
              </p>
              <p className="text-[12px]" style={{ color: 'var(--text-3)' }}>
                {tr(
                  locale,
                  'Seçilmiş versiyalar bu bölmədə tamamilə eynidir.',
                  'The selected versions are identical in this view.',
                  'Выбранные версии полностью идентичны в этом разделе.',
                )}
              </p>
            </div>
          ) : (
            filteredChanges.map((entry, idx) => {
              const style = CHANGE_STYLES[entry.changeType];
              return (
                <div
                  key={`${entry.section}-${entry.path}-${idx}`}
                  className={cn('p-3 rounded-xl border flex flex-col gap-2', style.row)}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border',
                          style.badge,
                        )}
                      >
                        {changeTypeLabel(entry.changeType)}
                      </span>
                      <Badge tone="neutral">{entry.section}</Badge>
                      <span className="font-mono text-[12px] font-semibold break-all text-slate-900">
                        {entry.path}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[12px]">
                    <div className="rounded-lg bg-white/80 border border-slate-200/80 p-2 min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                        {tr(locale, 'Əvvəlki dəyər', 'Old value', 'Старое значение')}
                      </span>
                      <pre className="font-mono text-[11px] whitespace-pre-wrap break-all text-slate-700 m-0">
                        {formatDiffValue(entry.oldValue)}
                      </pre>
                    </div>
                    <div className="rounded-lg bg-white/80 border border-slate-200/80 p-2 min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                        {tr(locale, 'Yeni dəyər', 'New value', 'Новое значение')}
                      </span>
                      <pre className="font-mono text-[11px] whitespace-pre-wrap break-all text-slate-900 m-0">
                        {formatDiffValue(entry.newValue)}
                      </pre>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
