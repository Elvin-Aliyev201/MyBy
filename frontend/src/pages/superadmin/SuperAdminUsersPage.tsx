import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { superAdminApi, type PlatformUserSummaryDto } from '@/api/superAdminApi';
import { useAuthStore } from '@/stores/authStore';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';

export function SuperAdminUsersPage() {
  const { locale } = useTranslation();
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((s) => s.user?.userId);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);

  const [suspendTarget, setSuspendTarget] = useState<PlatformUserSummaryDto | null>(null);
  const [reason, setReason] = useState('');

  const usersQuery = useQuery({
    queryKey: ['superadmin', 'users', search, status, role, page],
    queryFn: () =>
      superAdminApi.getUsers({
        search: search || undefined,
        status: status || undefined,
        role: role || undefined,
        page,
        pageSize: 15,
      }),
  });

  const suspendMutation = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) => superAdminApi.suspendUser(id, text),
    onSuccess: () => {
      toast.success(tr(locale, 'İstifadəçi bloklandı.', 'User suspended.', 'Пользователь заблокирован.'));
      setSuspendTarget(null);
      setReason('');
      void queryClient.invalidateQueries({ queryKey: ['superadmin'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) => superAdminApi.activateUser(id),
    onSuccess: () => {
      toast.success(tr(locale, 'İstifadəçi aktivləşdirildi.', 'User activated.', 'Пользователь активирован.'));
      void queryClient.invalidateQueries({ queryKey: ['superadmin'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, nextRole }: { id: string; nextRole: string }) =>
      superAdminApi.changeUserRole(id, nextRole),
    onSuccess: () => {
      toast.success(tr(locale, 'Rol yeniləndi.', 'Role updated.', 'Роль обновлена.'));
      void queryClient.invalidateQueries({ queryKey: ['superadmin'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const data = usersQuery.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / data.pageSize)) : 1;

  return (
    <>
      <div className="sa-header">
        <div>
          <h1>{tr(locale, 'İstifadəçi İdarəetməsi', 'User Management', 'Управление пользователями')}</h1>
          <p>
            {tr(
              locale,
              'Hesabları bloklayın/aktivləşdirin və SuperAdmin rollarını idarə edin.',
              'Suspend/activate accounts and manage SuperAdmin platform roles.',
              'Блокируйте/активируйте аккаунты и управляйте ролями SuperAdmin.',
            )}
          </p>
        </div>
      </div>

      <div className="sa-toolbar">
        <input
          className="sa-input"
          placeholder={tr(locale, 'Ad və ya e-poçt...', 'Name or email...', 'Имя или email...')}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          style={{ minWidth: 240 }}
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
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{tr(locale, 'Bütün rollar', 'All roles', 'Все роли')}</option>
          <option value="User">User</option>
          <option value="SuperAdmin">SuperAdmin</option>
        </select>
      </div>

      <div className="sa-table-wrap">
        <table className="sa-table">
          <thead>
            <tr>
              <th>{tr(locale, 'İstifadəçi', 'User', 'Пользователь')}</th>
              <th>Status</th>
              <th>{tr(locale, 'Rol', 'Role', 'Роль')}</th>
              <th>{tr(locale, 'Mağaza sayı', 'Stores', 'Магазины')}</th>
              <th>{tr(locale, 'Əməliyyatlar', 'Actions', 'Действия')}</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((u) => {
              const isSelf = u.userId === currentUserId;
              const isSA = u.platformRole === 'SuperAdmin';
              return (
                <tr key={u.userId}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.fullName}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{u.email}</div>
                  </td>
                  <td>
                    <span className={`sa-pill ${u.status === 'Active' ? 'sa-pill--green' : 'sa-pill--red'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td>
                    <span className={`sa-pill ${isSA ? 'sa-pill--blue' : 'sa-pill--slate'}`}>
                      {u.platformRole}
                    </span>
                  </td>
                  <td>{u.ownedTenantsCount}</td>
                  <td>
                    <div className="sa-actions">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isSelf && isSA}
                        onClick={() =>
                          roleMutation.mutate({
                            id: u.userId,
                            nextRole: isSA ? 'User' : 'SuperAdmin',
                          })
                        }
                      >
                        {isSA
                          ? tr(locale, 'User et', 'Demote', 'Снять')
                          : tr(locale, 'SuperAdmin et', 'Make Admin', 'Сделать админом')}
                      </Button>
                      {u.status === 'Active' ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isSelf}
                          onClick={() => {
                            setSuspendTarget(u);
                            setReason('');
                          }}
                        >
                          {tr(locale, 'Blokla', 'Suspend', 'Блок')}
                        </Button>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => activateMutation.mutate(u.userId)}
                        >
                          {tr(locale, 'Aktiv et', 'Activate', 'Активировать')}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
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
        title={tr(locale, 'İstifadəçini blokla', 'Suspend User', 'Заблокировать пользователя')}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ margin: 0, fontSize: 14 }}>
            <strong>{suspendTarget?.email}</strong> —{' '}
            {tr(
              locale,
              'Bütün aktiv sessiyalar ləğv ediləcək.',
              'All active sessions will be revoked.',
              'Все активные сессии будут отозваны.',
            )}
          </p>
          <textarea
            className="sa-textarea"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={tr(locale, 'Səbəbi qeyd edin...', 'Enter reason...', 'Укажите причину...')}
          />
          <div className="sa-actions" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setSuspendTarget(null)}>
              {tr(locale, 'Ləğv et', 'Cancel', 'Отмена')}
            </Button>
            <Button
              variant="primary"
              disabled={!reason.trim() || suspendMutation.isPending}
              onClick={() =>
                suspendTarget && suspendMutation.mutate({ id: suspendTarget.userId, text: reason.trim() })
              }
            >
              {tr(locale, 'Təsdiqlə', 'Confirm', 'Подтвердить')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
