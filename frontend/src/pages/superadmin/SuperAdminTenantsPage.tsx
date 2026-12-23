import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Eye, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { superAdminApi, type PlatformTenantSummaryDto } from '@/api/superAdminApi';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';

export function SuperAdminTenantsPage() {
  const { locale } = useTranslation();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [publishedFilter, setPublishedFilter] = useState('');
  const [page, setPage] = useState(1);

  const [detailTenantId, setDetailTenantId] = useState<string | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<PlatformTenantSummaryDto | null>(null);
  const [reason, setReason] = useState('');
  const [rollbackVersionId, setRollbackVersionId] = useState<string | null>(null);

  const tenantsQuery = useQuery({
    queryKey: ['superadmin', 'tenants', search, status, publishedFilter, page],
    queryFn: () =>
      superAdminApi.getTenants({
        search: search || undefined,
        status: status || undefined,
        publishedOnly:
          publishedFilter === 'yes' ? true : publishedFilter === 'no' ? false : undefined,
        page,
        pageSize: 15,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ['superadmin', 'tenant-detail', detailTenantId],
    queryFn: () => superAdminApi.getTenantDetail(detailTenantId!),
    enabled: Boolean(detailTenantId),
  });

  const suspendMutation = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) => superAdminApi.suspendTenant(id, text),
    onSuccess: () => {
      toast.success(tr(locale, 'Mağaza dayandırıldı.', 'Store suspended.', 'Магазин приостановлен.'));
      setSuspendTarget(null);
      setReason('');
      void queryClient.invalidateQueries({ queryKey: ['superadmin'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) => superAdminApi.activateTenant(id),
    onSuccess: () => {
      toast.success(tr(locale, 'Mağaza aktivləşdirildi.', 'Store activated.', 'Магазин активирован.'));
      void queryClient.invalidateQueries({ queryKey: ['superadmin'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const rollbackMutation = useMutation({
    mutationFn: ({ tenantId, versionId, text }: { tenantId: string; versionId: string; text: string }) =>
      superAdminApi.rollbackTenantConfig(tenantId, versionId, text),
    onSuccess: () => {
      toast.success(
        tr(locale, 'Konfiqurasiya geri qaytarıldı.', 'Configuration rolled back.', 'Конфигурация откачена.'),
      );
      setRollbackVersionId(null);
      setReason('');
      void queryClient.invalidateQueries({ queryKey: ['superadmin'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const data = tenantsQuery.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / data.pageSize)) : 1;

  return (
    <>
      <div className="sa-header">
        <div>
          <h1>{tr(locale, 'Mağaza İdarəetməsi', 'Store Management', 'Управление магазинами')}</h1>
          <p>
            {tr(
              locale,
              'Bütün tenant-lara baxış, dayandırma/aktivləşdirmə və versiya rollback.',
              'Inspect, suspend/activate stores, and roll back published configurations.',
              'Просмотр, приостановка/активация магазинов и откат конфигураций.',
            )}
          </p>
        </div>
      </div>

      <div className="sa-toolbar">
        <input
          className="sa-input"
          placeholder={tr(locale, 'Ad, slug və ya sahib e-poçtu...', 'Name, slug or owner email...', 'Название, slug или email...')}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          style={{ minWidth: 260 }}
        />
        <select
          className="sa-select"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{tr(locale, 'Bütün statuslar', 'All statuses', 'Все статусы')}</option>
          <option value="Active">Active</option>
          <option value="Suspended">Suspended</option>
        </select>
        <select
          className="sa-select"
          value={publishedFilter}
          onChange={(e) => {
            setPublishedFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{tr(locale, 'Yayımlanma: Hamısı', 'Published: All', 'Публикация: Все')}</option>
          <option value="yes">{tr(locale, 'Yayımlanıb', 'Published', 'Опубликован')}</option>
          <option value="no">{tr(locale, 'Yayımlanmayıb', 'Unpublished', 'Не опубликован')}</option>
        </select>
      </div>

      <div className="sa-table-wrap">
        <table className="sa-table">
          <thead>
            <tr>
              <th>{tr(locale, 'Mağaza', 'Store', 'Магазин')}</th>
              <th>{tr(locale, 'Sahibi', 'Owner', 'Владелец')}</th>
              <th>Status</th>
              <th>{tr(locale, 'Yayımlanma', 'Published', 'Опубл.')}</th>
              <th>{tr(locale, 'Məhsul / Sifariş', 'Products / Orders', 'Товары / Заказы')}</th>
              <th>{tr(locale, 'Əməliyyatlar', 'Actions', 'Действия')}</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((t) => (
              <tr key={t.tenantId}>
                <td>
                  <div style={{ fontWeight: 600 }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>/{t.slug}</div>
                </td>
                <td>
                  <div>{t.ownerFullName || '—'}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{t.ownerEmail}</div>
                </td>
                <td>
                  <span className={`sa-pill ${t.status === 'Active' ? 'sa-pill--green' : 'sa-pill--red'}`}>
                    {t.status}
                  </span>
                </td>
                <td>
                  <span className={`sa-pill ${t.isPublished ? 'sa-pill--blue' : 'sa-pill--slate'}`}>
                    {t.isPublished
                      ? tr(locale, 'Canlı', 'Live', 'Активна')
                      : tr(locale, 'Qaralama', 'Draft', 'Черновик')}
                  </span>
                </td>
                <td>
                  {t.productsCount} / {t.ordersCount}
                </td>
                <td>
                  <div className="sa-actions">
                    <Button variant="secondary" size="sm" onClick={() => setDetailTenantId(t.tenantId)}>
                      <Eye size={14} />
                    </Button>
                    <Link
                      to={`/s/${t.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn--secondary btn--sm"
                    >
                      <ExternalLink size={14} />
                    </Link>
                    {t.status === 'Active' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSuspendTarget(t);
                          setReason('');
                        }}
                      >
                        {tr(locale, 'Dayandır', 'Suspend', 'Приостановить')}
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => activateMutation.mutate(t.tenantId)}
                      >
                        {tr(locale, 'Aktiv et', 'Activate', 'Активировать')}
                      </Button>
                    )}
                  </div>
                </td>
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

      <Modal
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title={tr(locale, 'Mağazanı dayandır', 'Suspend Store', 'Приостановить магазин')}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ margin: 0, fontSize: 14 }}>
            <strong>{suspendTarget?.name}</strong> —{' '}
            {tr(locale, 'Səbəbi qeyd edin:', 'Provide a reason:', 'Укажите причину:')}
          </p>
          <textarea
            className="sa-textarea"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={tr(locale, 'Məs: qayda pozuntusu...', 'e.g. policy violation...', 'Напр.: нарушение правил...')}
          />
          <div className="sa-actions" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setSuspendTarget(null)}>
              {tr(locale, 'Ləğv et', 'Cancel', 'Отмена')}
            </Button>
            <Button
              variant="primary"
              disabled={!reason.trim() || suspendMutation.isPending}
              onClick={() =>
                suspendTarget && suspendMutation.mutate({ id: suspendTarget.tenantId, text: reason.trim() })
              }
            >
              {tr(locale, 'Təsdiqlə', 'Confirm', 'Подтвердить')}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(detailTenantId)}
        onClose={() => {
          setDetailTenantId(null);
          setRollbackVersionId(null);
        }}
        title={detailQuery.data?.name ?? tr(locale, 'Mağaza detalı', 'Store Detail', 'Детали магазина')}
      >
        {detailQuery.isLoading || !detailQuery.data ? (
          <div>{tr(locale, 'Yüklənir...', 'Loading...', 'Загрузка...')}</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13 }}>
            <div className="sa-kpi-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
              <div className="sa-card">
                <div className="sa-kpi__label">{tr(locale, 'Məhsul / Kateqoriya', 'Products / Categories', 'Товары / Категории')}</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                  {detailQuery.data.productsCount} / {detailQuery.data.categoriesCount}
                </div>
              </div>
              <div className="sa-card">
                <div className="sa-kpi__label">{tr(locale, 'Sifariş / AI Sessiya', 'Orders / AI Sessions', 'Заказы / AI сессии')}</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                  {detailQuery.data.ordersCount} / {detailQuery.data.aiSessionsCount}
                </div>
              </div>
            </div>

            <div>
              <strong style={{ display: 'block', marginBottom: 8 }}>
                {tr(locale, 'Konfiqurasiya Versiyaları', 'Configuration Versions', 'Версии конфигурации')}
              </strong>
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead>
                    <tr>
                      <th>v#</th>
                      <th>Status</th>
                      <th>{tr(locale, 'Əməliyyat', 'Action', 'Действие')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailQuery.data.configVersions.map((v) => {
                      const isActive = detailQuery.data?.activeConfigVersionId === v.versionId;
                      return (
                        <tr key={v.versionId}>
                          <td>v{v.versionNumber}</td>
                          <td>
                            <span className={`sa-pill ${isActive ? 'sa-pill--green' : 'sa-pill--slate'}`}>
                              {isActive ? 'ACTIVE' : v.status}
                            </span>
                          </td>
                          <td>
                            {!isActive ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  setRollbackVersionId(v.versionId);
                                  setReason('');
                                }}
                              >
                                <RotateCcw size={13} />
                                Rollback
                              </Button>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {rollbackVersionId ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <textarea
                  className="sa-textarea"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={tr(locale, 'Rollback səbəbi...', 'Rollback reason...', 'Причина отката...')}
                />
                <div className="sa-actions" style={{ justifyContent: 'flex-end' }}>
                  <Button variant="secondary" size="sm" onClick={() => setRollbackVersionId(null)}>
                    {tr(locale, 'Ləğv et', 'Cancel', 'Отмена')}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!reason.trim() || rollbackMutation.isPending}
                    onClick={() =>
                      rollbackMutation.mutate({
                        tenantId: detailQuery.data!.tenantId,
                        versionId: rollbackVersionId,
                        text: reason.trim(),
                      })
                    }
                  >
                    {tr(locale, 'Rollback Təsdiqlə', 'Confirm Rollback', 'Подтвердить откат')}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </Modal>
    </>
  );
}
