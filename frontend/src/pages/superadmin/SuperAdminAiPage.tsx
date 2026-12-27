import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { superAdminApi } from '@/api/superAdminApi';
import { Button } from '@/components/ui/Button';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';

export function SuperAdminAiPage() {
  const { locale } = useTranslation();
  const queryClient = useQueryClient();
  const [days, setDays] = useState(30);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [dailyQuota, setDailyQuota] = useState(50);
  const [reason, setReason] = useState('');

  const aiQuery = useQuery({
    queryKey: ['superadmin', 'ai', days],
    queryFn: () => superAdminApi.getAiOverview(days),
  });

  useEffect(() => {
    if (aiQuery.data?.settings) {
      setAiEnabled(aiQuery.data.settings.aiEnabled);
      setDailyQuota(aiQuery.data.settings.dailyQuotaPerTenant);
    }
  }, [aiQuery.data?.settings]);

  const saveMutation = useMutation({
    mutationFn: () =>
      superAdminApi.updateAiSettings({
        aiEnabled,
        dailyQuotaPerTenant: dailyQuota,
        reason: reason.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success(tr(locale, 'AI ayarları yadda saxlandı.', 'AI settings saved.', 'Настройки AI сохранены.'));
      setReason('');
      void queryClient.invalidateQueries({ queryKey: ['superadmin'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const data = aiQuery.data;

  return (
    <>
      <div className="sa-header">
        <div>
          <h1>{tr(locale, 'Memar AI Nəzarəti', 'AI Governance', 'Управление AI')}</h1>
          <p>
            {tr(
              locale,
              'Token sərfiyyatı, cavab müddəti, global açar və mağaza kvotaları.',
              'Token usage, latency, global kill-switch, and per-store quotas.',
              'Расход токенов, задержка, глобальный переключатель и квоты.',
            )}
          </p>
        </div>
        <select className="sa-select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>{tr(locale, 'Son 7 gün', 'Last 7 days', '7 дней')}</option>
          <option value={30}>{tr(locale, 'Son 30 gün', 'Last 30 days', '30 дней')}</option>
          <option value={90}>{tr(locale, 'Son 90 gün', 'Last 90 days', '90 дней')}</option>
        </select>
      </div>

      {data ? (
        <>
          <div className="sa-kpi-grid">
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Sessiyalar', 'Sessions', 'Сессии')}</div>
              <div className="sa-kpi__value">{data.totalSessions}</div>
              <div className="sa-kpi__meta">
                {data.totalExecutionRuns} {tr(locale, 'icra', 'runs', 'запусков')}
              </div>
            </div>
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Mesajlar', 'Messages', 'Сообщения')}</div>
              <div className="sa-kpi__value">{data.totalMessages}</div>
            </div>
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Token Sərfiyyatı', 'Tokens Used', 'Токены')}</div>
              <div className="sa-kpi__value">{data.totalTokensUsed.toLocaleString()}</div>
            </div>
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Orta Cavab Müddəti', 'Avg Latency', 'Ср. задержка')}</div>
              <div className="sa-kpi__value">{data.averageLatencyMs} ms</div>
            </div>
          </div>

          <div className="sa-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>
              {tr(locale, 'Global AI Ayarları', 'Global AI Controls', 'Глобальные настройки AI')}
            </h2>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={aiEnabled}
                onChange={(e) => setAiEnabled(e.target.checked)}
              />
              {tr(
                locale,
                'Memar AI bütün platformada aktivdir (Kill-Switch)',
                'Memar AI enabled platform-wide (Kill-Switch)',
                'Memar AI включен на всей платформе',
              )}
            </label>
            <div className="sa-toolbar">
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: '#475569' }}>
                {tr(locale, 'Günlük kvota (mağaza başına)', 'Daily quota per store', 'Дневная квота на магазин')}
                <input
                  type="number"
                  min={1}
                  max={10000}
                  className="sa-input"
                  value={dailyQuota}
                  onChange={(e) => setDailyQuota(Number(e.target.value))}
                  style={{ width: 160 }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: '#475569', flex: 1 }}>
                {tr(locale, 'Qeyd (opsional)', 'Note (optional)', 'Примечание (опц.)')}
                <input
                  className="sa-input"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={tr(locale, 'Dəyişiklik səbəbi...', 'Reason for change...', 'Причина изменения...')}
                />
              </label>
              <div style={{ alignSelf: 'flex-end' }}>
                <Button variant="primary" disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
                  {tr(locale, 'Yadda saxla', 'Save', 'Сохранить')}
                </Button>
              </div>
            </div>
          </div>

          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>{tr(locale, 'Mağaza', 'Store', 'Магазин')}</th>
                  <th>{tr(locale, 'Sessiya', 'Sessions', 'Сессии')}</th>
                  <th>{tr(locale, 'Mesaj', 'Messages', 'Сообщения')}</th>
                  <th>{tr(locale, 'Token', 'Tokens', 'Токены')}</th>
                </tr>
              </thead>
              <tbody>
                {data.topStores.map((s) => (
                  <tr key={s.tenantId}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>/{s.slug}</div>
                    </td>
                    <td>{s.sessionsCount}</td>
                    <td>{s.messagesCount}</td>
                    <td>{s.totalTokens.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </>
  );
}
