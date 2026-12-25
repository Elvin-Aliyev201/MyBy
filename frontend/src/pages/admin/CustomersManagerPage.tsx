import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Download,
  Plus,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { customersApi } from '@/api/customersApi';
import { growthApi } from '@/api/growthApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, TextInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { downloadCsv } from '@/lib/csvExport';
import {
  extractProblemMessage,
  formatCurrency,
  formatDateTime,
  orderStatusLabel,
  paymentMethodLabel,
} from '@/lib/format';
import {
  TENANT_PERMISSIONS,
  type AdminCustomerSummaryResponse,
  type OrderResponse,
} from '@/types/api';

type CustomerSegment = 'all' | 'vip' | 'repeat' | 'new';

const QUICK_TAGS = ['VIP', 'Daimi', 'Topdan', 'Riskli'] as const;

function tagTone(tag: string): 'info' | 'warning' | 'danger' | 'success' | 'neutral' {
  const normalized = tag.trim().toLowerCase();
  if (normalized === 'vip') return 'warning';
  if (normalized === 'riskli' || normalized === 'risk') return 'danger';
  if (normalized === 'daimi' || normalized === 'repeat') return 'success';
  if (normalized === 'topdan' || normalized === 'wholesale') return 'info';
  return 'neutral';
}

export function CustomersManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);

  const [searchTerm, setSearchTerm] = useState('');
  const [segment, setSegment] = useState<CustomerSegment>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<AdminCustomerSummaryResponse | null>(null);
  const [crmTags, setCrmTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const hydratedCustomerIdRef = useRef<string | null>(null);

  const copy = {
    title: tr(locale, 'Müştərilər (CRM 360°)', 'Customers (CRM 360°)', 'Клиенты (CRM 360°)'),
    subtitle: tr(
      locale,
      'Müştəri seqmentlərini, LTV xərclərini, teqləri, daxili qeydləri və tam sifariş tarixçəsini idarə edin.',
      'Manage shopper segments, lifetime value (LTV), CRM tags, internal notes, and full order history.',
      'Управляйте сегментами клиентов, LTV, CRM-тегами, внутренними заметками и историей заказов.',
    ),
    searchPlaceholder: tr(
      locale,
      'Ad, e-poçt, telefon və ya teq ilə axtar...',
      'Search by name, email, phone, or tag...',
      'Поиск по имени, email, телефону или тегу...',
    ),
    totalSuffix: tr(locale, 'müştəri', 'customers', 'клиентов'),
    emptyTitle: tr(
      locale,
      'Hələ qeydiyyatlı müştəri yoxdur',
      'No registered customers yet',
      'Зарегистрированных клиентов пока нет',
    ),
    emptyDesc: tr(
      locale,
      'Alıcılar vitrində hesab yaratdıqda burada görünəcəklər.',
      'Shoppers who register on the public storefront will appear here.',
      'Покупатели, зарегистрировавшиеся на витрине, появятся здесь.',
    ),
    colName: tr(locale, 'Müştəri & Teqlər', 'Customer & Tags', 'Клиент и теги'),
    colContact: tr(locale, 'Əlaqə', 'Contact', 'Контакты'),
    colOrders: tr(locale, 'Sifarişlər', 'Orders', 'Заказы'),
    colLtv: tr(locale, 'Ümumi Xərc (LTV)', 'Total Spent (LTV)', 'LTV (Сумма)'),
    colLastOrder: tr(locale, 'Son Sifariş', 'Last Order', 'Последний заказ'),
    colAction: tr(locale, 'Profil', 'Profile', 'Профиль'),
    openCrm: tr(locale, 'Profil / CRM', 'Profile / CRM', 'Профиль / CRM'),
  };

  const canViewCustomers = !accessLoading && !accessError && can(TENANT_PERMISSIONS.OrdersRead);
  const canManageCustomers = !accessLoading && !accessError && can(TENANT_PERMISSIONS.OrdersManage);

  const customersQuery = useQuery({
    queryKey: ['admin-customers', tenantId],
    queryFn: () => customersApi.getAdminCustomers(tenantId!),
    enabled: Boolean(tenantId) && canViewCustomers,
  });

  const detailQuery = useQuery({
    queryKey: ['admin-customer-detail', tenantId, selectedCustomerId],
    queryFn: () => growthApi.getCustomerDetail(tenantId!, selectedCustomerId!),
    enabled: Boolean(tenantId && selectedCustomerId && canViewCustomers),
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    hydratedCustomerIdRef.current = null;
    setCrmTags([]);
    setAdminNotes('');
    setCustomTagInput('');
  }, [selectedCustomerId]);

  useEffect(() => {
    if (!selectedCustomerId || !detailQuery.data) return;
    if (detailQuery.data.id !== selectedCustomerId) return;
    if (detailQuery.data.id !== hydratedCustomerIdRef.current) {
      setCrmTags(detailQuery.data.tags ?? []);
      setAdminNotes(detailQuery.data.adminNotes ?? '');
      setCustomTagInput('');
      hydratedCustomerIdRef.current = detailQuery.data.id;
    }
  }, [selectedCustomerId, detailQuery.data]);

  const deleteCustomerMutation = useMutation({
    mutationFn: (customerId: string) => customersApi.deleteCustomer(tenantId!, customerId),
    onSuccess: (_data, customerId) => {
      toast.success(tr(locale, 'Müştəri silindi', 'Customer deleted', 'Клиент удалён'));
      setDeletingCustomer(null);
      if (selectedCustomerId === customerId) setSelectedCustomerId(null);
      queryClient.invalidateQueries({ queryKey: ['admin-customers', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['admin-customer-detail', tenantId, customerId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const updateCrmMutation = useMutation({
    mutationFn: (vars: { customerId: string; tags: string[]; adminNotes: string | null }) =>
      growthApi.updateCustomerCrm(tenantId!, vars.customerId, {
        tags: vars.tags,
        adminNotes: vars.adminNotes,
      }),
    onSuccess: (updated, vars) => {
      toast.success(
        tr(
          locale,
          'Müştəri CRM məlumatları yadda saxlanıldı',
          'Customer CRM profile saved',
          'CRM-профиль клиента сохранён',
        ),
      );
      hydratedCustomerIdRef.current = null;
      queryClient.setQueryData(['admin-customer-detail', tenantId, vars.customerId], updated);
      queryClient.invalidateQueries({ queryKey: ['admin-customers', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const customers = customersQuery.data ?? [];

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return customers.filter((c) => {
      const tags = c.tags ?? [];
      if (segment === 'vip' && !tags.some((tag) => tag.trim().toLowerCase() === 'vip')) {
        return false;
      }
      if (segment === 'repeat' && c.ordersCount < 2) {
        return false;
      }
      if (segment === 'new' && c.ordersCount > 1) {
        return false;
      }
      if (q) {
        const tagText = tags.join(' ').toLowerCase();
        const hit =
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          tagText.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [customers, searchTerm, segment]);

  const handleExportCustomersCsv = () => {
    const headers = [
      tr(locale, 'Ad', 'Name', 'Имя'),
      tr(locale, 'E-poçt', 'Email', 'Email'),
      tr(locale, 'Telefon', 'Phone', 'Телефон'),
      tr(locale, 'Sifariş sayı', 'Orders Count', 'Кол-во заказов'),
      tr(locale, 'Ümumi xərc', 'Total Spent', 'Всего потрачено'),
      tr(locale, 'Son sifariş tarixi', 'Last Order Date', 'Дата последнего заказа'),
    ];
    const rows = filtered.map((customer) => [
      customer.fullName,
      customer.email,
      customer.phone,
      customer.ordersCount,
      customer.totalSpent,
      customer.lastOrderAtUtc
        ? formatDateTime(customer.lastOrderAtUtc)
        : formatDateTime(customer.createdAtUtc),
    ]);
    downloadCsv(`customers-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  function toggleQuickTag(tag: string) {
    if (!canManageCustomers) return;
    setCrmTags((prev) => {
      const exists = prev.some((tItem) => tItem.toLowerCase() === tag.toLowerCase());
      if (exists) {
        return prev.filter((tItem) => tItem.toLowerCase() !== tag.toLowerCase());
      }
      return [...prev, tag];
    });
  }

  function addCustomTag() {
    if (!canManageCustomers) return;
    const cleaned = customTagInput.trim();
    if (!cleaned) return;
    if (!crmTags.some((tItem) => tItem.toLowerCase() === cleaned.toLowerCase())) {
      setCrmTags((prev) => [...prev, cleaned]);
    }
    setCustomTagInput('');
  }

  const columns: TableColumn<AdminCustomerSummaryResponse>[] = [
    {
      key: 'fullName',
      header: copy.colName,
      render: (customer) => {
        const tags = customer.tags ?? [];
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontWeight: 650, color: 'var(--text)' }}>{customer.fullName}</span>
            {tags.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {tags.map((tag) => (
                  <Badge key={tag} tone={tagTone(tag)}>
                    {tag}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'contact',
      header: copy.colContact,
      render: (customer) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
            {customer.email}
          </span>
          <span className="tabular" style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}>
            {customer.phone}
          </span>
        </div>
      ),
    },
    {
      key: 'ordersCount',
      header: copy.colOrders,
      render: (customer) => (
        <Badge tone="info" className="tabular">
          {customer.ordersCount}
        </Badge>
      ),
    },
    {
      key: 'totalSpent',
      header: copy.colLtv,
      render: (customer) => (
        <span className="tabular" style={{ fontWeight: 700, color: 'var(--text)' }}>
          {formatCurrency(customer.totalSpent)}
        </span>
      ),
    },
    {
      key: 'lastOrderAtUtc',
      header: copy.colLastOrder,
      render: (customer) => (
        <span
          className="tabular"
          style={{
            fontSize: 'var(--fs-12)',
            color: 'var(--text-2)',
            whiteSpace: 'nowrap',
          }}
        >
          {customer.lastOrderAtUtc
            ? formatDateTime(customer.lastOrderAtUtc)
            : formatDateTime(customer.createdAtUtc)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: copy.colAction,
      align: 'right',
      render: (customer) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Button
            size="sm"
            variant="secondary"
            leadingIcon={<UserCheck size={14} />}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCustomerId(customer.id);
            }}
          >
            {copy.openCrm}
          </Button>
          {canManageCustomers ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                setDeletingCustomer(customer);
              }}
              aria-label={`${tr(locale, 'Sil', 'Delete', 'Удалить')} ${customer.fullName}`}
              title={tr(locale, 'Sil', 'Delete', 'Удалить')}
              leadingIcon={<Trash2 size={16} />}
            />
          ) : null}
        </div>
      ),
    },
  ];

  const orderHistoryColumns: TableColumn<OrderResponse>[] = [
    {
      key: 'orderNumber',
      header: t.orders.colOrderNo,
      render: (order) => (
        <span
          className="tabular"
          style={{ fontWeight: 700, fontFamily: 'ui-monospace, monospace' }}
        >
          {order.orderNumber}
        </span>
      ),
    },
    {
      key: 'created',
      header: t.orders.colCreated,
      render: (order) => (
        <span className="tabular" style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
          {formatDateTime(order.createdAtUtc)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t.common.status,
      render: (order) => (
        <StatusBadge
          kind="order"
          value={order.status}
          label={orderStatusLabel(order.status)}
        />
      ),
    },
    {
      key: 'payment',
      header: t.orders.colPayment,
      render: (order) => (
        <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
          {paymentMethodLabel(order.paymentMethod)}
        </span>
      ),
    },
    {
      key: 'total',
      header: t.orders.colTotal,
      align: 'right',
      render: (order) => (
        <span className="tabular" style={{ fontWeight: 650, color: 'var(--text)' }}>
          {formatCurrency(order.totalAmount, order.currency)}
        </span>
      ),
    },
  ];

  const detail = detailQuery.data;

  if (!accessLoading && (accessError || !canViewCustomers)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(locale, 'Bu bölməyə icazəniz yoxdur', 'Access Denied', 'Нет доступа к разделу')}
          description={tr(
            locale,
            'Müştəriləri görmək üçün mağaza sahibi və ya orders.read icazəsi tələb olunur.',
            'Viewing customers requires store ownership or orders.read permission.',
            'Для просмотра клиентов требуется роль владельца или право orders.read.',
          )}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{copy.title}</h1>
          <p className="page-head__desc">{copy.subtitle}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leadingIcon={<Download size={16} />}
          disabled={filtered.length === 0}
          onClick={handleExportCustomersCsv}
        >
          {tr(locale, 'CSV ixrac et', 'Export CSV', 'Экспорт CSV')}
        </Button>
      </div>

      <div className="filter-bar">
        <div className="filter-bar__search">
          <TextInput
            type="search"
            leading={<Search size={16} />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
          />
        </div>
        <Segmented
          size="sm"
          label={tr(locale, 'Müştəri seqmenti', 'Customer segment', 'Сегмент клиентов')}
          value={segment}
          onChange={setSegment}
          options={[
            { value: 'all', label: tr(locale, 'Hamısı', 'All', 'Все') },
            { value: 'vip', label: 'VIP' },
            { value: 'repeat', label: tr(locale, 'Təkrar Alıcı', 'Repeat', 'Повторные') },
            { value: 'new', label: tr(locale, 'Yeni', 'New', 'Новые') },
          ]}
        />
        <Badge tone="neutral" className="tabular">
          {filtered.length} {copy.totalSuffix}
        </Badge>
      </div>

      {accessLoading || customersQuery.isLoading ? (
        <Panel flush>
          <div className="skeleton-stack" aria-busy="true">
            {[0, 1, 2, 3, 4].map((index) => (
              <Skeleton key={index} height={42} />
            ))}
          </div>
        </Panel>
      ) : customersQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Müştəriləri yükləmək mümkün olmadı',
            'Failed to load customers',
            'Не удалось загрузить клиентов',
          )}
          description={tr(
            locale,
            'Qeydiyyatlı müştəriləri almaq mümkün olmadı. Zəhmət olmasa yenidən cəhd edin.',
            'Could not fetch registered customers. Please try again.',
            'Не удалось получить список зарегистрированных клиентов. Пожалуйста, попробуйте ещё раз.',
          )}
          retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
          onRetry={() => void customersQuery.refetch()}
        />
      ) : (
        <Panel flush>
          <Table
            columns={columns}
            data={filtered}
            rowKey={(customer) => customer.id}
            onRowClick={(customer) => setSelectedCustomerId(customer.id)}
            emptyTitle={copy.emptyTitle}
            emptyDescription={copy.emptyDesc}
            emptyActions={
              searchTerm.trim() || segment !== 'all' ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setSegment('all');
                  }}
                >
                  {tr(locale, 'Filtrləri sıfırla', 'Reset filters', 'Сбросить фильтры')}
                </Button>
              ) : undefined
            }
          />
        </Panel>
      )}

      <Modal
        open={Boolean(selectedCustomerId)}
        onClose={() => setSelectedCustomerId(null)}
        size="lg"
        title={
          detail?.fullName ??
          tr(locale, 'Müştəri 360° Profili', 'Customer 360° Profile', 'Профиль клиента 360°')
        }
        description={
          detail
            ? `${detail.email} · ${detail.phone}${detail.defaultAddress ? ` · ${detail.defaultAddress}` : ''}`
            : undefined
        }
        footer={
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
            <Button variant="secondary" onClick={() => setSelectedCustomerId(null)}>
              {t.common.close}
            </Button>
            {canManageCustomers ? (
              <Button
                variant="primary"
                disabled={!detail || !selectedCustomerId || updateCrmMutation.isPending}
                onClick={() => {
                  if (!selectedCustomerId) return;
                  updateCrmMutation.mutate({
                    customerId: selectedCustomerId,
                    tags: crmTags,
                    adminNotes: adminNotes.trim() || null,
                  });
                }}
              >
                {updateCrmMutation.isPending
                  ? t.common.saving
                  : tr(locale, 'CRM Yadda Saxla', 'Save CRM', 'Сохранить CRM')}
              </Button>
            ) : null}
          </div>
        }
      >
        {detailQuery.isLoading ? (
          <div className="skeleton-stack" aria-busy="true">
            <Skeleton height={84} />
            <Skeleton height={140} />
            <Skeleton height={160} />
          </div>
        ) : detailQuery.isError ? (
          <ErrorState
            description={extractProblemMessage(detailQuery.error)}
            onRetry={() => void detailQuery.refetch()}
          />
        ) : detail ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 12,
              }}
            >
              <div className="analytics-kpi" style={{ padding: '14px 16px' }}>
                <div className="analytics-kpi__top">
                  <span className="analytics-kpi__label">
                    {tr(locale, 'Sifariş sayı', 'Orders', 'Заказов')}
                  </span>
                  <span className="analytics-kpi__icon">
                    <ShoppingBag size={16} />
                  </span>
                </div>
                <span className="analytics-kpi__value tabular">{detail.ordersCount}</span>
              </div>

              <div className="analytics-kpi" style={{ padding: '14px 16px' }}>
                <div className="analytics-kpi__top">
                  <span className="analytics-kpi__label">
                    {tr(locale, 'Tamamlanan', 'Completed', 'Завершено')}
                  </span>
                  <span className="analytics-kpi__icon">
                    <CheckCircle2 size={16} />
                  </span>
                </div>
                <span className="analytics-kpi__value tabular">{detail.completedOrdersCount}</span>
              </div>

              <div className="analytics-kpi" style={{ padding: '14px 16px' }}>
                <div className="analytics-kpi__top">
                  <span className="analytics-kpi__label">
                    {tr(locale, 'Ümumi xərc (LTV)', 'Total Spent (LTV)', 'LTV (Всего)')}
                  </span>
                  <span className="analytics-kpi__icon">
                    <Wallet size={16} />
                  </span>
                </div>
                <span className="analytics-kpi__value tabular">
                  {formatCurrency(detail.totalSpent)}
                </span>
              </div>

              <div className="analytics-kpi" style={{ padding: '14px 16px' }}>
                <div className="analytics-kpi__top">
                  <span className="analytics-kpi__label">
                    {tr(locale, 'Orta çek', 'Avg. Order', 'Средний чек')}
                  </span>
                  <span className="analytics-kpi__icon">
                    <TrendingUp size={16} />
                  </span>
                </div>
                <span className="analytics-kpi__value tabular">
                  {formatCurrency(detail.averageOrderValue)}
                </span>
              </div>
            </div>

            <Panel style={{ boxShadow: 'none', background: 'var(--surface-2)' }}>
              <PanelSection
                title={
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Tag size={15} />
                    <span>{tr(locale, 'Teqlər və Daxili Qeydlər', 'Tags & Internal Notes', 'Теги и заметки')}</span>
                  </span>
                }
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <div
                      style={{
                        fontSize: 'var(--fs-12)',
                        fontWeight: 600,
                        color: 'var(--text-2)',
                        marginBottom: 8,
                      }}
                    >
                      {tr(locale, 'Sürətli Teqlər', 'Quick Tags', 'Быстрые теги')}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {QUICK_TAGS.map((tag) => {
                        const active = crmTags.some(
                          (tItem) => tItem.toLowerCase() === tag.toLowerCase(),
                        );
                        return (
                          <Button
                            key={tag}
                            type="button"
                            size="sm"
                            variant={active ? 'primary' : 'secondary'}
                            disabled={!canManageCustomers}
                            onClick={() => toggleQuickTag(tag)}
                          >
                            {tag}
                          </Button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                    <div style={{ flex: 1 }}>
                      <Field label={tr(locale, 'Xüsusi Teq Əlavə Et', 'Add Custom Tag', 'Добавить свой тег')}>
                        {(id) => (
                          <TextInput
                            id={id}
                            value={customTagInput}
                            disabled={!canManageCustomers}
                            readOnly={!canManageCustomers}
                            onChange={(e) => setCustomTagInput(e.target.value)}
                            placeholder={tr(locale, 'Məs: Korporativ', 'e.g. Corporate', 'Напр.: Корпоративный')}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (canManageCustomers) {
                                  addCustomTag();
                                }
                              }
                            }}
                          />
                        )}
                      </Field>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      leadingIcon={<Plus size={15} />}
                      disabled={!canManageCustomers || !customTagInput.trim()}
                      onClick={addCustomTag}
                    >
                      {t.common.add}
                    </Button>
                  </div>

                  {crmTags.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {crmTags.map((tag) => (
                        <Badge key={tag} tone={tagTone(tag)}>
                          <span>{tag}</span>
                          <button
                            type="button"
                            disabled={!canManageCustomers}
                            onClick={() => {
                              if (!canManageCustomers) return;
                              setCrmTags((prev) => prev.filter((item) => item !== tag));
                            }}
                            aria-label={`${tr(locale, 'Sil', 'Remove', 'Удалить')} ${tag}`}
                            style={{
                              border: 0,
                              background: 'transparent',
                              padding: 0,
                              marginLeft: 2,
                              display: 'inline-flex',
                              cursor: canManageCustomers ? 'pointer' : 'not-allowed',
                              opacity: canManageCustomers ? 1 : 0.5,
                              color: 'currentColor',
                            }}
                          >
                            <X size={12} />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  <Field label={tr(locale, 'Daxili Qeydlər', 'Internal Notes', 'Внутренние заметки')}>
                    {(id) => (
                      <textarea
                        id={id}
                        rows={3}
                        value={adminNotes}
                        disabled={!canManageCustomers}
                        readOnly={!canManageCustomers}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder={tr(
                          locale,
                          'Müştəri haqqında komanda üçün daxili qeydlər...',
                          'Internal CRM notes visible only to store staff...',
                          'Внутренние заметки для команды магазина...',
                        )}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          border: '1px solid var(--border-strong)',
                          borderRadius: 'var(--r-control)',
                          background: 'var(--surface)',
                          color: 'var(--text)',
                          fontSize: 'var(--fs-13)',
                          resize: 'vertical',
                        }}
                      />
                    )}
                  </Field>
                </div>
              </PanelSection>
            </Panel>

            <Panel
              flush
              style={{ boxShadow: 'none' }}
              title={
                <span style={{ fontSize: 'var(--fs-15)' }}>
                  {tr(
                    locale,
                    `Sifariş Tarixçəsi (${detail.orders.length})`,
                    `Order History (${detail.orders.length})`,
                    `История заказов (${detail.orders.length})`,
                  )}
                </span>
              }
            >
              <Table
                columns={orderHistoryColumns}
                data={detail.orders}
                rowKey={(order) => order.id}
                emptyTitle={tr(
                  locale,
                  'Hələ sifariş yoxdur',
                  'No orders yet',
                  'Заказов пока нет',
                )}
              />
            </Panel>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingCustomer)}
        onClose={() => setDeletingCustomer(null)}
        onConfirm={() => {
          if (deletingCustomer) deleteCustomerMutation.mutate(deletingCustomer.id);
        }}
        tone="danger"
        loading={deleteCustomerMutation.isPending}
        title={tr(
          locale,
          `Müştərini sil: ${deletingCustomer?.fullName ?? ''}`,
          `Delete customer: ${deletingCustomer?.fullName ?? ''}`,
          `Удалить клиента: ${deletingCustomer?.fullName ?? ''}`,
        )}
        description={tr(
          locale,
          'Bu müştəri profili silinəcək. Davam etmək istədiyinizə əminsiniz?',
          'This customer profile will be deleted. Are you sure you want to continue?',
          'Профиль клиента будет удалён. Вы уверены?',
        )}
        confirmLabel={tr(locale, 'Sil', 'Delete', 'Удалить')}
      />
    </div>
  );
}
