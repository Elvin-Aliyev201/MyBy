import { useMutation, useQuery } from '@tanstack/react-query';
import { RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { superAdminApi } from '@/api/superAdminApi';
import { Button } from '@/components/ui/Button';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';

export function SuperAdminSystemPage() {
  const { locale } = useTranslation();

  const healthQuery = useQuery({
    queryKey: ['superadmin', 'system-health'],
    queryFn: superAdminApi.getSystemHealth,
    refetchInterval: 30_000,
  });

  const flushMutation = useMutation({
    mutationFn: () => superAdminApi.flushCache(),
    onSuccess: (res) => {
      toast.success(
        tr(
          locale,
          `${res.flushedTenantsCount} mağazanın keşi təmizləndi.`,
          `Flushed cache for ${res.flushedTenantsCount} stores.`,
          `Кеш очищен для ${res.flushedTenantsCount} магазинов.`,
        ),
      );
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const data = healthQuery.data;

  function statusTone(status: string): string {
    if (status === 'healthy') return 'sa-pill--green';
    if (status === 'degraded') return 'sa-pill--amber';
    return 'sa-pill--red';
  }

  return (
    <>
      <div className="sa-header">
        <div>
          <h1>{tr(locale, 'Sistem Sağlamlığı və Keş', 'System Health & Cache', 'Состояние системы и кеш')}</h1>
          <p>
            {tr(
              locale,
              'SQL Server, Redis/Cache, Memar AI və API hostunun canlı vəziyyəti.',
              'Live status for SQL Server, Redis/Cache, Memar AI, and API host.',
              'Живой статус SQL Server, Redis/Cache, Memar AI и API хоста.',
            )}
          </p>
        </div>
        <div className="sa-actions">
          <Button variant="secondary" onClick={() => void healthQuery.refetch()}>
            <RefreshCw size={15} />
            {tr(locale, 'Yenilə', 'Refresh', 'Обновить')}
          </Button>
          <Button
            variant="primary"
            disabled={flushMutation.isPending}
            onClick={() => flushMutation.mutate()}
          >
            <Trash2 size={15} />
            {tr(locale, 'Bütün Keşi Təmizlə', 'Flush All Cache', 'Очистить весь кеш')}
          </Button>
        </div>
      </div>

      {data ? (
        <>
          <div className="sa-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div className="sa-kpi__label">{tr(locale, 'Ümumi Status', 'Overall Status', 'Общий статус')}</div>
              <div style={{ marginTop: 6 }}>
                <span className={`sa-pill ${statusTone(data.overallStatus)}`}>
                  {data.overallStatus.toUpperCase()}
                </span>
              </div>
            </div>
            <div style={{ fontSize: 13, color: '#475569' }}>
              Cache: <strong>{data.cacheProvider}</strong> ·{' '}
              {new Date(data.checkedAtUtc).toLocaleTimeString()}
            </div>
          </div>

          <div className="sa-kpi-grid">
            {data.services.map((svc) => (
              <div key={svc.name} className="sa-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: 15 }}>{svc.name}</strong>
                  <span className={`sa-pill ${statusTone(svc.status)}`}>{svc.status}</span>
                </div>
                <div className="sa-kpi__value" style={{ fontSize: 22, marginTop: 10 }}>
                  {svc.latencyMs} ms
                </div>
                <div className="sa-kpi__meta">{svc.detail ?? '—'}</div>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
