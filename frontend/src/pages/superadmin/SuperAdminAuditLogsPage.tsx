import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { superAdminApi } from '@/api/superAdminApi';
import { Button } from '@/components/ui/Button';
import { tr, useTranslation } from '@/i18n/useTranslation';

const AUDIT_ACTIONS = [
  'TenantSuspended',
  'TenantActivated',
  'TenantConfigRolledBack',
  'UserSuspended',
  'UserActivated',
  'UserRoleChanged',
  'AiSettingsUpdated',
  'CacheFlushed',
];

export function SuperAdminAuditLogsPage() {
  const { locale } = useTranslation();
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);

  const logsQuery = useQuery({
    queryKey: ['superadmin', 'audit-logs', action, page],
    queryFn: () =>
      superAdminApi.getAuditLogs({
        action: action || undefined,
        page,
        pageSize: 25,
      }),
  });

  const data = logsQuery.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / data.pageSize)) : 1;

  return (
    <>
      <div className="sa-header">
        <div>
          <h1>{tr(locale, 'Audit Jurnalı', 'Audit Logs', 'Журнал аудита')}</h1>
          <p>
            {tr(
              locale,
              'SuperAdmin tərəfindən aparılan bütün kritik əməliyyatların dəyişdirilməz tarixçəsi.',
              'Immutable record of every administrative action taken across the platform.',
              'Неизменяемая история всех критических действий администраторов.',
            )}
          </p>
        </div>
        <select
          className="sa-select"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{tr(locale, 'Bütün əməliyyatlar', 'All actions', 'Все действия')}</option>
          {AUDIT_ACTIONS.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>
      </div>

      <div className="sa-table-wrap">
        <table className="sa-table">
          <thead>
            <tr>
              <th>{tr(locale, 'Tarix', 'Timestamp', 'Дата')}</th>
              <th>{tr(locale, 'Admin', 'Actor', 'Админ')}</th>
              <th>{tr(locale, 'Əməliyyat', 'Action', 'Действие')}</th>
              <th>{tr(locale, 'Hədəf', 'Target', 'Цель')}</th>
              <th>{tr(locale, 'Səbəb', 'Reason', 'Причина')}</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((log) => (
              <tr key={log.id}>
                <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                  {new Date(log.createdAtUtc).toLocaleString()}
                </td>
                <td>{log.actorEmail}</td>
                <td>
                  <span className="sa-pill sa-pill--blue">{log.action}</span>
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{log.targetType}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{log.targetId ?? '—'}</div>
                </td>
                <td style={{ maxWidth: 260 }}>{log.reason ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sa-pagination">
        <span>
          {tr(locale, 'Ümumi:', 'Total:', 'Всего:')} {data?.totalCount ?? 0}
        </span>
        <div className="sa-actions">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            {tr(locale, 'Əvvəlki', 'Prev', 'Назад')}
          </Button>
          <span>
            {page} / {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {tr(locale, 'Növbəti', 'Next', 'Далее')}
          </Button>
        </div>
      </div>
    </>
  );
}
