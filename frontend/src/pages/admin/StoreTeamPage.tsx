import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { History, Pencil, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { teamApi } from '@/api/teamApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, formatDateTime } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import {
  TENANT_PERMISSIONS,
  TenantMemberRole,
  TenantMemberStatus,
  type TenantAuditLogResponse,
  type TenantMemberResponse,
  type TenantMemberRoleValue,
  type TenantMemberStatusValue,
} from '@/types/api';

type TeamTab = 'members' | 'audit';

const ROLE_PRESET_PERMISSIONS: Record<TenantMemberRoleValue, string[]> = {
  [TenantMemberRole.Manager]: [
    TENANT_PERMISSIONS.CatalogRead,
    TENANT_PERMISSIONS.CatalogManage,
    TENANT_PERMISSIONS.OrdersRead,
    TENANT_PERMISSIONS.OrdersManage,
    TENANT_PERMISSIONS.StudioRead,
    TENANT_PERMISSIONS.StudioManage,
    TENANT_PERMISSIONS.SettingsManage,
    TENANT_PERMISSIONS.AnalyticsView,
  ],
  [TenantMemberRole.Editor]: [
    TENANT_PERMISSIONS.CatalogRead,
    TENANT_PERMISSIONS.CatalogManage,
    TENANT_PERMISSIONS.StudioRead,
    TENANT_PERMISSIONS.StudioManage,
  ],
  [TenantMemberRole.OrderOperator]: [
    TENANT_PERMISSIONS.CatalogRead,
    TENANT_PERMISSIONS.OrdersRead,
    TENANT_PERMISSIONS.OrdersManage,
  ],
  [TenantMemberRole.Analyst]: [
    TENANT_PERMISSIONS.CatalogRead,
    TENANT_PERMISSIONS.OrdersRead,
    TENANT_PERMISSIONS.AnalyticsView,
  ],
  [TenantMemberRole.Custom]: [],
};

function parseRoleValue(roleName: string): TenantMemberRoleValue {
  switch (roleName) {
    case 'Manager':
      return TenantMemberRole.Manager;
    case 'Editor':
      return TenantMemberRole.Editor;
    case 'OrderOperator':
      return TenantMemberRole.OrderOperator;
    case 'Analyst':
      return TenantMemberRole.Analyst;
    default:
      return TenantMemberRole.Custom;
  }
}

export function StoreTeamPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);

  const [tab, setTab] = useState<TeamTab>('members');
  const [auditPage, setAuditPage] = useState(1);
  const [auditActionFilter, setAuditActionFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TenantMemberResponse | null>(null);
  const [removingMember, setRemovingMember] = useState<TenantMemberResponse | null>(null);

  const [emailInput, setEmailInput] = useState('');
  const [roleInput, setRoleInput] = useState<TenantMemberRoleValue>(TenantMemberRole.Manager);
  const [statusInput, setStatusInput] = useState<TenantMemberStatusValue>(
    TenantMemberStatus.Active,
  );
  const [permissionsInput, setPermissionsInput] = useState<string[]>(
    ROLE_PRESET_PERMISSIONS[TenantMemberRole.Manager],
  );

  const hasTeamPermission = !accessLoading && !accessError && can(TENANT_PERMISSIONS.TeamManage);

  const membersQuery = useQuery({
    queryKey: ['team-members', tenantId],
    queryFn: () => teamApi.getMembers(tenantId!),
    enabled: Boolean(tenantId) && !accessLoading && !accessError && hasTeamPermission,
    retry: false,
  });

  const auditLogsQuery = useQuery({
    queryKey: ['tenant-audit-logs', tenantId, auditPage, auditActionFilter],
    queryFn: () =>
      teamApi.getAuditLogs(tenantId!, {
        page: auditPage,
        pageSize: 20,
        action: auditActionFilter || undefined,
      }),
    enabled:
      Boolean(tenantId) && !accessLoading && !accessError && hasTeamPermission && tab === 'audit',
    retry: false,
  });

  const addMutation = useMutation({
    mutationFn: () =>
      teamApi.addMember(tenantId!, {
        email: emailInput.trim(),
        role: roleInput,
        permissions: permissionsInput,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-members', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['tenant-audit-logs', tenantId] });
      setModalOpen(false);
      toast.success(
        tr(locale, 'Əməkdaş mağazaya əlavə edildi', 'Team member added', 'Сотрудник добавлен'),
      );
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      teamApi.updateMember(tenantId!, editingMember!.id, {
        role: roleInput,
        permissions: permissionsInput,
        status: statusInput,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-members', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['tenant-audit-logs', tenantId] });
      setModalOpen(false);
      setEditingMember(null);
      toast.success(
        tr(locale, 'İcazələr yeniləndi', 'Permissions updated', 'Права обновлены'),
      );
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const removeMutation = useMutation({
    mutationFn: (memberId: string) => teamApi.removeMember(tenantId!, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-members', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['tenant-audit-logs', tenantId] });
      setRemovingMember(null);
      toast.success(
        tr(locale, 'Əməkdaş komandadan çıxarıldı', 'Member removed', 'Сотрудник удалён'),
      );
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const permissionGroups = useMemo(
    () => [
      {
        title: tr(locale, 'Kataloq və Məhsullar', 'Catalog & Products', 'Каталог и товары'),
        items: [
          {
            key: TENANT_PERMISSIONS.CatalogRead,
            label: tr(locale, 'Kataloqa baxış', 'View catalog', 'Просмотр каталога'),
          },
          {
            key: TENANT_PERMISSIONS.CatalogManage,
            label: tr(
              locale,
              'Məhsul, kateqoriya, brend və atribut idarəetməsi',
              'Manage products, categories, brands & attributes',
              'Управление товарами, категориями и брендами',
            ),
          },
        ],
      },
      {
        title: tr(locale, 'Sifarişlər və Müştərilər', 'Orders & Customers', 'Заказы и клиенты'),
        items: [
          {
            key: TENANT_PERMISSIONS.OrdersRead,
            label: tr(
              locale,
              'Sifarişlərə və müştərilərə baxış',
              'View orders & customers',
              'Просмотр заказов и клиентов',
            ),
          },
          {
            key: TENANT_PERMISSIONS.OrdersManage,
            label: tr(
              locale,
              'Sifariş statusu və kupon idarəetməsi',
              'Manage order statuses & coupons',
              'Управление заказами и купонами',
            ),
          },
        ],
      },
      {
        title: tr(locale, 'Visual Studio və Ayarlar', 'Visual Studio & Settings', 'Visual Studio и настройки'),
        items: [
          {
            key: TENANT_PERMISSIONS.StudioRead,
            label: tr(locale, 'Visual Studio-ya baxış', 'View Visual Studio', 'Просмотр Visual Studio'),
          },
          {
            key: TENANT_PERMISSIONS.StudioManage,
            label: tr(
              locale,
              'Dizayn, bloklar və yayımlama (Publish)',
              'Edit builder, themes & publish versions',
              'Редактирование и публикация дизайна',
            ),
          },
          {
            key: TENANT_PERMISSIONS.SettingsManage,
            label: tr(
              locale,
              'Mağaza ayarları, loqo və çatdırılma',
              'Manage store settings & branding',
              'Настройки магазина и брендинг',
            ),
          },
        ],
      },
      {
        title: tr(
          locale,
          'Komanda, Analitika və Ödənişlər',
          'Team, Analytics & Payments',
          'Команда, аналитика и платежи',
        ),
        items: [
          {
            key: TENANT_PERMISSIONS.TeamManage,
            label: tr(
              locale,
              'Komanda üzvləri və audit tarixçəsi',
              'Manage team members & audit logs',
              'Управление командой и журналом аудита',
            ),
          },
          {
            key: TENANT_PERMISSIONS.AnalyticsView,
            label: tr(locale, 'Analitika və hesabatlar', 'View analytics & reports', 'Просмотр аналитики'),
          },
          {
            key: TENANT_PERMISSIONS.PaymentsManage,
            label: tr(locale, 'Ödəniş və kart ayarları', 'Manage payment settings', 'Настройки оплаты'),
          },
        ],
      },
    ],
    [locale],
  );

  function roleLabel(roleName: string): string {
    switch (roleName) {
      case 'Owner':
        return tr(locale, 'Sahib (Owner)', 'Owner', 'Владелец');
      case 'Manager':
        return tr(locale, 'Menecer', 'Manager', 'Менеджер');
      case 'Editor':
        return tr(locale, 'Redaktor', 'Editor', 'Редактор');
      case 'OrderOperator':
        return tr(locale, 'Sifariş Operatoru', 'Order Operator', 'Оператор заказов');
      case 'Analyst':
        return tr(locale, 'Analitik', 'Analyst', 'Аналитик');
      default:
        return tr(locale, 'Xüsusi', 'Custom', 'Особая');
    }
  }

  function actionLabel(action: string): string {
    switch (action) {
      case 'team.member_added':
        return tr(locale, 'Üzv əlavə edildi', 'Member added', 'Добавлен сотрудник');
      case 'team.member_updated':
        return tr(locale, 'Üzv yeniləndi', 'Member updated', 'Обновлён сотрудник');
      case 'team.member_removed':
        return tr(locale, 'Üzv silindi', 'Member removed', 'Удалён сотрудник');
      case 'config.published':
        return tr(locale, 'Konfiqurasiya yayımlandı', 'Config published', 'Конфигурация опубликована');
      case 'tenant.updated':
        return tr(locale, 'Mağaza yeniləndi', 'Store updated', 'Магазин обновлён');
      case 'tenant.status_changed':
        return tr(locale, 'Mağaza statusu dəyişdi', 'Store status changed', 'Статус магазина изменён');
      case 'order.status_changed':
        return tr(locale, 'Sifariş statusu dəyişdi', 'Order status changed', 'Статус заказа изменён');
      case 'product.bulk_updated':
        return tr(locale, 'Məhsullar toplu yeniləndi', 'Products bulk updated', 'Массовое обновление товаров');
      case 'product.csv_imported':
        return tr(locale, 'CSV məhsul idxalı', 'CSV products imported', 'Импорт товаров из CSV');
      case 'customer.crm_updated':
        return tr(locale, 'Müştəri CRM yeniləndi', 'Customer CRM updated', 'Обновлён CRM клиента');
      case 'campaign.created':
        return tr(locale, 'Kampaniya yaradıldı', 'Campaign created', 'Кампания создана');
      case 'campaign.updated':
        return tr(locale, 'Kampaniya yeniləndi', 'Campaign updated', 'Кампания обновлена');
      case 'campaign.status_changed':
        return tr(locale, 'Kampaniya statusu dəyişdi', 'Campaign status changed', 'Статус кампании изменён');
      case 'campaign.deleted':
        return tr(locale, 'Kampaniya silindi', 'Campaign deleted', 'Кампания удалена');
      default:
        return action;
    }
  }

  function openAddModal() {
    setEditingMember(null);
    setEmailInput('');
    setRoleInput(TenantMemberRole.Manager);
    setStatusInput(TenantMemberStatus.Active);
    setPermissionsInput([...ROLE_PRESET_PERMISSIONS[TenantMemberRole.Manager]]);
    setModalOpen(true);
  }

  function openEditModal(member: TenantMemberResponse) {
    setEditingMember(member);
    setEmailInput(member.email);
    setRoleInput(parseRoleValue(member.role));
    setStatusInput(
      member.status === 'Suspended' ? TenantMemberStatus.Suspended : TenantMemberStatus.Active,
    );
    setPermissionsInput([...member.permissions]);
    setModalOpen(true);
  }

  function handleRolePresetChange(nextRole: TenantMemberRoleValue) {
    setRoleInput(nextRole);
    if (nextRole !== TenantMemberRole.Custom) {
      setPermissionsInput([...ROLE_PRESET_PERMISSIONS[nextRole]]);
    }
  }

  function togglePermission(permKey: string) {
    setRoleInput(TenantMemberRole.Custom);
    setPermissionsInput((prev) =>
      prev.includes(permKey) ? prev.filter((k) => k !== permKey) : [...prev, permKey],
    );
  }

  const memberColumns: TableColumn<TenantMemberResponse>[] = [
    {
      key: 'member',
      header: tr(locale, 'Əməkdaş', 'Member', 'Сотрудник'),
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <strong style={{ color: 'var(--text)', fontSize: 'var(--fs-14)' }}>
            {row.fullName || row.email}
          </strong>
          <span style={{ color: 'var(--text-2)', fontSize: 'var(--fs-12)' }}>
            {row.email}
          </span>
        </div>
      ),
    },
    {
      key: 'role',
      header: tr(locale, 'Rol', 'Role', 'Роль'),
      render: (row) => (
        <Badge tone={row.isOwner ? 'info' : 'neutral'}>{roleLabel(row.role)}</Badge>
      ),
    },
    {
      key: 'permissions',
      header: tr(locale, 'İcazələr', 'Permissions', 'Права'),
      render: (row) => (
        <span className="tabular" style={{ color: 'var(--text-2)', fontSize: 'var(--fs-13)' }}>
          {row.isOwner
            ? tr(locale, 'Tam icazə (Hamısı)', 'Full access', 'Полный доступ')
            : `${row.permissions.length} ${tr(locale, 'icazə', 'permissions', 'прав')}`}
        </span>
      ),
    },
    {
      key: 'status',
      header: tr(locale, 'Status', 'Status', 'Статус'),
      render: (row) => (
        <StatusBadge
          kind="tenant"
          value={row.status}
          label={
            row.status === 'Suspended'
              ? tr(locale, 'Dayandırılıb', 'Suspended', 'Приостановлен')
              : tr(locale, 'Aktiv', 'Active', 'Активен')
          }
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) =>
        row.isOwner ? null : (
          <div className="inline-flex items-center gap-1.5">
            <Button
              size="sm"
              variant="ghost"
              leadingIcon={<Pencil size={14} />}
              onClick={() => openEditModal(row)}
            >
              {tr(locale, 'Redaktə', 'Edit', 'Изменить')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              leadingIcon={<Trash2 size={14} />}
              onClick={() => setRemovingMember(row)}
            >
              {tr(locale, 'Sil', 'Remove', 'Удалить')}
            </Button>
          </div>
        ),
    },
  ];

  const auditColumns: TableColumn<TenantAuditLogResponse>[] = [
    {
      key: 'time',
      header: tr(locale, 'Tarix', 'Timestamp', 'Дата'),
      render: (row) => (
        <span className="tabular" style={{ color: 'var(--text-2)', fontSize: 'var(--fs-12)' }}>
          {formatDateTime(row.createdAtUtc)}
        </span>
      ),
    },
    {
      key: 'actor',
      header: tr(locale, 'İcra edən', 'Actor', 'Пользователь'),
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <strong style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
            {row.actorFullName || row.actorEmail || row.actorUserId}
          </strong>
          {row.actorEmail ? (
            <span style={{ fontSize: 'var(--fs-11)', color: 'var(--text-2)' }}>
              {row.actorEmail}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'action',
      header: tr(locale, 'Əməliyyat', 'Action', 'Действие'),
      render: (row) => <Badge tone="info">{actionLabel(row.action)}</Badge>,
    },
    {
      key: 'target',
      header: tr(locale, 'Hədəf və Təfərrüat', 'Entity & Summary', 'Объект и детали'),
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <span style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
            {row.summary || row.entityType}
          </span>
          <span style={{ fontSize: 'var(--fs-11)', color: 'var(--text-3)', fontFamily: 'monospace' }}>
            {row.entityType}
            {row.entityId ? ` · ${row.entityId}` : ''}
          </span>
        </div>
      ),
    },
  ];

  if (!accessLoading && (accessError || !hasTeamPermission)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(
            locale,
            'Bu bölməyə icazəniz yoxdur',
            'Access Denied',
            'Нет доступа к разделу',
          )}
          description={tr(
            locale,
            'Komanda və audit jurnalı yalnız mağaza sahibi və ya team.manage icazəsi olan əməkdaşlar üçün əlçatandır.',
            'Team and audit logs require store ownership or team.manage permission.',
            'Управление командой и аудит доступны только владельцу или при наличии права team.manage.',
          )}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">
            {tr(locale, 'Komanda və İcazələr', 'Team & Permissions', 'Команда и права')}
          </h1>
          <p className="page-head__desc">
            {tr(
              locale,
              'Mağaza əməkdaşlarına rol və granular icazələr verin, bütün əməliyyatların audit tarixçəsini izləyin.',
              'Assign role-based permissions to store staff and track critical tenant actions.',
              'Назначайте роли и права сотрудникам магазина и отслеживайте историю действий.',
            )}
          </p>
        </div>
        {tab === 'members' && hasTeamPermission ? (
          <Button
            variant="primary"
            leadingIcon={<UserPlus size={16} />}
            onClick={openAddModal}
          >
            {tr(locale, 'Əməkdaş əlavə et', 'Add Member', 'Добавить сотрудника')}
          </Button>
        ) : null}
      </div>

      <Tabs
        label={tr(locale, 'Komanda bölmələri', 'Team sections', 'Разделы команды')}
        value={tab}
        onChange={(next) => setTab(next)}
        options={[
          {
            value: 'members',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} />
                <span>{tr(locale, 'Komanda üzvləri', 'Team Members', 'Участники')}</span>
              </span>
            ),
            badge: membersQuery.data?.length,
          },
          {
            value: 'audit',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <History size={15} />
                <span>{tr(locale, 'Əməliyyat tarixçəsi (Audit)', 'Audit Log', 'Журнал аудита')}</span>
              </span>
            ),
          },
        ]}
      />

      {tab === 'members' ? (
        <Panel>
          {membersQuery.isError ? (
            <ErrorState
              description={extractProblemMessage(membersQuery.error)}
              onRetry={() => membersQuery.refetch()}
            />
          ) : (
            <Table
              columns={memberColumns}
              data={membersQuery.data ?? []}
              rowKey={(row) => row.id}
              loading={accessLoading || membersQuery.isLoading}
              emptyTitle={tr(locale, 'Əməkdaş tapılmadı', 'No team members', 'Нет участников')}
            />
          )}
        </Panel>
      ) : (
        <Panel
          actions={
            <div style={{ minWidth: 220 }}>
              <Select
                value={auditActionFilter}
                aria-label={tr(locale, 'Əməliyyat filtri', 'Filter by action', 'Фильтр действий')}
                options={[
                  {
                    value: '',
                    label: tr(locale, 'Bütün əməliyyatlar', 'All actions', 'Все действия'),
                  },
                  {
                    value: 'team.member_added',
                    label: actionLabel('team.member_added'),
                  },
                  {
                    value: 'team.member_updated',
                    label: actionLabel('team.member_updated'),
                  },
                  {
                    value: 'team.member_removed',
                    label: actionLabel('team.member_removed'),
                  },
                  {
                    value: 'config.published',
                    label: actionLabel('config.published'),
                  },
                  {
                    value: 'order.status_changed',
                    label: actionLabel('order.status_changed'),
                  },
                  {
                    value: 'tenant.updated',
                    label: actionLabel('tenant.updated'),
                  },
                  {
                    value: 'tenant.status_changed',
                    label: actionLabel('tenant.status_changed'),
                  },
                  {
                    value: 'product.bulk_updated',
                    label: actionLabel('product.bulk_updated'),
                  },
                  {
                    value: 'product.csv_imported',
                    label: actionLabel('product.csv_imported'),
                  },
                  {
                    value: 'customer.crm_updated',
                    label: actionLabel('customer.crm_updated'),
                  },
                  {
                    value: 'campaign.created',
                    label: actionLabel('campaign.created'),
                  },
                  {
                    value: 'campaign.updated',
                    label: actionLabel('campaign.updated'),
                  },
                  {
                    value: 'campaign.status_changed',
                    label: actionLabel('campaign.status_changed'),
                  },
                  {
                    value: 'campaign.deleted',
                    label: actionLabel('campaign.deleted'),
                  },
                ]}
                onChange={(e) => {
                  setAuditActionFilter(e.target.value);
                  setAuditPage(1);
                }}
              />
            </div>
          }
        >
          {auditLogsQuery.isError ? (
            <ErrorState
              description={extractProblemMessage(auditLogsQuery.error)}
              onRetry={() => auditLogsQuery.refetch()}
            />
          ) : (
            <>
              <Table
                columns={auditColumns}
                data={auditLogsQuery.data?.items ?? []}
                rowKey={(row) => row.id}
                loading={accessLoading || auditLogsQuery.isLoading}
                emptyTitle={tr(
                  locale,
                  'Hələ audit qeydi yoxdur',
                  'No audit entries yet',
                  'Записей аудита пока нет',
                )}
              />
              {auditLogsQuery.data && auditLogsQuery.data.totalPages > 0 ? (
                <div className="pt-3">
                  <Pagination
                    page={auditLogsQuery.data.page}
                    totalPages={auditLogsQuery.data.totalPages}
                    totalCount={auditLogsQuery.data.totalCount}
                    onPageChange={setAuditPage}
                  />
                </div>
              ) : null}
            </>
          )}
        </Panel>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          if (addMutation.isPending || updateMutation.isPending) return;
          setModalOpen(false);
          setEditingMember(null);
        }}
        size="md"
        title={
          editingMember
            ? tr(locale, 'Əməkdaş İcazələrini Dəyiş', 'Edit Member Access', 'Изменить права')
            : tr(locale, 'Yeni Əməkdaş Əlavə Et', 'Add Team Member', 'Добавить сотрудника')
        }
        description={tr(
          locale,
          'İstifadəçi əvvəlcədən HPS platformasında qeydiyyatdan keçmiş olmalıdır.',
          'The user must already have a registered HPS account.',
          'Пользователь должен быть заранее зарегистрирован на платформе HPS.',
        )}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={addMutation.isPending || updateMutation.isPending}
              onClick={() => {
                if (addMutation.isPending || updateMutation.isPending) return;
                setModalOpen(false);
                setEditingMember(null);
              }}
            >
              {tr(locale, 'Ləğv et', 'Cancel', 'Отмена')}
            </Button>
            <Button
              variant="primary"
              disabled={
                addMutation.isPending ||
                updateMutation.isPending ||
                (!editingMember && !emailInput.trim())
              }
              onClick={() => {
                if (editingMember) {
                  updateMutation.mutate();
                } else {
                  addMutation.mutate();
                }
              }}
            >
              {editingMember
                ? tr(locale, 'Yadda saxla', 'Save Changes', 'Сохранить')
                : tr(locale, 'Əlavə et', 'Add Member', 'Добавить')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {!editingMember ? (
            <Field label={tr(locale, 'İstifadəçi Emaili', 'User Email', 'Email пользователя')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="email"
                  placeholder="staff@company.az"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                />
              )}
            </Field>
          ) : (
            <div
              className="p-3 rounded-[10px]"
              style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
            >
              <strong className="block text-[13px]" style={{ color: 'var(--text)' }}>
                {editingMember.fullName || editingMember.email}
              </strong>
              <span className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                {editingMember.email}
              </span>
            </div>
          )}

          <div className={editingMember ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : undefined}>
            <Field label={tr(locale, 'Rol Şablonu', 'Role Preset', 'Роль')}>
              {(id) => (
                <Select
                  id={id}
                  value={String(roleInput)}
                  options={[
                    { value: String(TenantMemberRole.Manager), label: roleLabel('Manager') },
                    { value: String(TenantMemberRole.Editor), label: roleLabel('Editor') },
                    {
                      value: String(TenantMemberRole.OrderOperator),
                      label: roleLabel('OrderOperator'),
                    },
                    { value: String(TenantMemberRole.Analyst), label: roleLabel('Analyst') },
                    { value: String(TenantMemberRole.Custom), label: roleLabel('Custom') },
                  ]}
                  onChange={(e) =>
                    handleRolePresetChange(Number(e.target.value) as TenantMemberRoleValue)
                  }
                />
              )}
            </Field>

            {editingMember ? (
              <Field label={tr(locale, 'Üzvlük Statusu', 'Membership Status', 'Статус')}>
                {(id) => (
                  <Select
                    id={id}
                    value={String(statusInput)}
                    options={[
                      {
                        value: String(TenantMemberStatus.Active),
                        label: tr(locale, 'Aktiv', 'Active', 'Активен'),
                      },
                      {
                        value: String(TenantMemberStatus.Suspended),
                        label: tr(locale, 'Dayandırılıb', 'Suspended', 'Приостановлен'),
                      },
                    ]}
                    onChange={(e) =>
                      setStatusInput(Number(e.target.value) as TenantMemberStatusValue)
                    }
                  />
                )}
              </Field>
            ) : null}
          </div>

          <div className="flex flex-col gap-3">
            <span
              className="text-[12px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-2)' }}
            >
              {tr(locale, 'Granular İcazələr', 'Granular Permissions', 'Детальные права')}
            </span>
            {permissionGroups.map((group) => (
              <div
                key={group.title}
                className="p-3 rounded-[10px] flex flex-col gap-2"
                style={{ border: '1px solid var(--border)', background: 'var(--surface-2)' }}
              >
                <strong className="text-[12px]" style={{ color: 'var(--text)' }}>
                  {group.title}
                </strong>
                {group.items.map((item) => {
                  const checked = permissionsInput.includes(item.key);
                  return (
                    <label
                      key={item.key}
                      className="flex items-start gap-2.5 cursor-pointer text-[13px]"
                      style={{ color: 'var(--text)' }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePermission(item.key)}
                        className="mt-0.5 accent-[var(--accent)]"
                      />
                      <span className="flex-1">
                        {item.label}{' '}
                        <code
                          className="text-[11px] opacity-70"
                          style={{ fontFamily: 'monospace' }}
                        >
                          ({item.key})
                        </code>
                      </span>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removingMember)}
        title={tr(locale, 'Əməkdaşı komandadan çıxar?', 'Remove team member?', 'Удалить сотрудника?')}
        description={
          removingMember
            ? `${removingMember.fullName || removingMember.email} (${removingMember.email})`
            : undefined
        }
        loading={removeMutation.isPending}
        onClose={() => setRemovingMember(null)}
        onConfirm={() => {
          if (removingMember) {
            removeMutation.mutate(removingMember.id);
          }
        }}
      />
    </div>
  );
}
