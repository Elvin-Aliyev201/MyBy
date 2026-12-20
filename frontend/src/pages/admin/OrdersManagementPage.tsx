import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { ordersApi } from '@/api/ordersApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { TextInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented, type SegmentOption } from '@/components/ui/Segmented';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import {
  extractProblemMessage,
  formatCurrency,
  formatDateTime,
  orderStatusLabel,
  paymentMethodLabel,
  safeParseJson,
} from '@/lib/format';
import {
  OrderStatus,
  TENANT_PERMISSIONS,
  type OrderResponse,
  type OrderStatusValue,
} from '@/types/api';

const PAGE_SIZE = 15;

export function OrdersManagementPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);

  const [statusFilter, setStatusFilter] = useState<OrderStatusValue | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);

  const canViewOrders = !accessLoading && !accessError && can(TENANT_PERMISSIONS.OrdersRead);

  const ordersQuery = useQuery({
    queryKey: ['orders', tenantId, statusFilter],
    queryFn: () =>
      ordersApi.getTenantOrders(tenantId!, {
        status: statusFilter === 'all' ? undefined : statusFilter,
        page: 1,
        pageSize: 50,
      }),
    enabled: Boolean(tenantId) && canViewOrders,
  });

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatusValue }) =>
      ordersApi.updateOrderStatus(tenantId!, orderId, status),
    onSuccess: (updated) => {
      toast.success(`${updated.orderNumber} → ${orderStatusLabel(updated.status)}`);
      setSelectedOrder(updated);
      queryClient.invalidateQueries({ queryKey: ['orders', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['admin-customers', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['admin-customer-detail', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['campaigns', tenantId] });
    },
    onError: (err) => {
      toast.error(extractProblemMessage(err));
      queryClient.invalidateQueries({ queryKey: ['orders', tenantId] });
      if (err instanceof AxiosError && err.response?.status === 409 && tenantId && selectedOrder) {
        void ordersApi
          .getTenantOrderById(tenantId, selectedOrder.id)
          .then((fresh) => {
            setSelectedOrder((curr) => (curr?.id === fresh.id ? fresh : curr));
          })
          .catch(() => {});
      }
    },
  });

  const orders = ordersQuery.data?.items ?? [];

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (order) =>
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q) ||
        (order.customerEmail?.toLowerCase().includes(q) ?? false),
    );
  }, [orders, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedOrders = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, safePage]);

  const filterTabs: SegmentOption<string>[] = [
    { label: t.orders.allOrders, value: 'all' },
    { label: t.statuses.pending, value: String(OrderStatus.Pending) },
    { label: t.statuses.confirmed, value: String(OrderStatus.Confirmed) },
    { label: t.statuses.completed, value: String(OrderStatus.Completed) },
    { label: t.statuses.cancelled, value: String(OrderStatus.Cancelled) },
  ];

  const columns: TableColumn<OrderResponse>[] = [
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
      key: 'customer',
      header: t.orders.colCustomer,
      render: (order) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontWeight: 600, color: 'var(--text)' }}>{order.customerName}</span>
          <span
            className="tabular"
            style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}
          >
            {order.customerPhone}
          </span>
        </div>
      ),
    },
    {
      key: 'payment',
      header: t.orders.colPayment,
      render: (order) => (
        <span style={{ color: 'var(--text-2)', fontSize: 'var(--fs-13)' }}>
          {paymentMethodLabel(order.paymentMethod)}
        </span>
      ),
    },
    {
      key: 'total',
      header: t.orders.colTotal,
      render: (order) => (
        <span className="tabular" style={{ fontWeight: 650, color: 'var(--text)' }}>
          {formatCurrency(order.totalAmount, order.currency)}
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
      key: 'created',
      header: t.orders.colCreated,
      align: 'right',
      render: (order) => (
        <span
          className="tabular"
          style={{
            fontSize: 'var(--fs-12)',
            color: 'var(--text-2)',
            whiteSpace: 'nowrap',
          }}
        >
          {formatDateTime(order.createdAtUtc)}
        </span>
      ),
    },
  ];

  const searchPlaceholder = tr(
    locale,
    'Sifariş №, müştəri və ya telefon ilə axtar...',
    'Search by order #, customer, or phone...',
    'Поиск по № заказа, клиенту или телефону...',
  );

  if (!accessLoading && (accessError || !canViewOrders)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(locale, 'Bu bölməyə icazəniz yoxdur', 'Access Denied', 'Нет доступа к разделу')}
          description={tr(
            locale,
            'Sifarişləri görmək üçün mağaza sahibi və ya orders.read icazəsi tələb olunur.',
            'Viewing orders requires store ownership or orders.read permission.',
            'Для просмотра заказов требуется роль владельца или право orders.read.',
          )}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{t.orders.title}</h1>
          <p className="page-head__desc">{t.orders.subtitle}</p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-bar__search">
          <TextInput
            type="search"
            leading={<Search size={16} />}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        </div>
        <div data-help-key="orderStatusFilter" data-help-label={t.orders.allOrders}>
          <Segmented
            value={statusFilter === 'all' ? 'all' : String(statusFilter)}
            onChange={(next) => {
              setStatusFilter(
                next === 'all' ? 'all' : (Number(next) as OrderStatusValue),
              );
              setPage(1);
            }}
            label={t.common.status}
            options={filterTabs}
          />
        </div>
      </div>

      {ordersQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Sifarişləri yükləmək mümkün olmadı',
            'Failed to load orders',
            'Не удалось загрузить заказы',
          )}
          description={tr(
            locale,
            'Mağaza sifarişlərini almaq mümkün olmadı. Zəhmət olmasa yenidən cəhd edin.',
            'Could not fetch tenant orders. Please try again.',
            'Не удалось получить заказы магазина. Пожалуйста, попробуйте ещё раз.',
          )}
          retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
          onRetry={() => void ordersQuery.refetch()}
        />
      ) : (
        <Panel flush>
          <Table
            columns={columns}
            data={pagedOrders}
            rowKey={(order) => order.id}
            loading={accessLoading || ordersQuery.isLoading}
            onRowClick={(order) => setSelectedOrder(order)}
            emptyTitle={t.orders.emptyTitle}
            emptyDescription={t.orders.emptyDesc}
            emptyActions={
              searchTerm.trim() ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setPage(1);
                  }}
                >
                  {tr(locale, 'Axtarışı sıfırla', 'Clear search', 'Сбросить поиск')}
                </Button>
              ) : undefined
            }
          />
          {!ordersQuery.isLoading && filteredOrders.length > 0 && (
            <Pagination
              page={safePage}
              totalPages={totalPages}
              totalCount={filteredOrders.length}
              onPageChange={setPage}
              label={tr(
                locale,
                `Səhifə ${safePage} / ${totalPages} · Cəmi ${filteredOrders.length}`,
                `Page ${safePage} / ${totalPages} · Total ${filteredOrders.length}`,
                `Страница ${safePage} / ${totalPages} · Всего ${filteredOrders.length}`,
              )}
            />
          )}
        </Panel>
      )}

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `${t.orders.orderPrefix} ${selectedOrder.orderNumber}` : ''}
        description={
          selectedOrder
            ? `${selectedOrder.customerName} · ${selectedOrder.customerPhone}`
            : ''
        }
        size="lg"
      >
        {selectedOrder ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 20,
              alignItems: 'start',
            }}
          >
            <Panel
              title={`${t.orders.snapshotItems} (${selectedOrder.items.length})`}
              flush
            >
              <PanelSection>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {selectedOrder.items.map((item) => {
                    const attrs = safeParseJson<Record<string, unknown>>(
                      item.attributesSnapshotJson,
                      {},
                    );
                    if (!accessLoading && (accessError || !canViewOrders)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(locale, 'Bu bölməyə icazəniz yoxdur', 'Access Denied', 'Нет доступа к разделу')}
          description={tr(
            locale,
            'Sifarişləri görmək üçün mağaza sahibi və ya orders.read icazəsi tələb olunur.',
            'Viewing orders requires store ownership or orders.read permission.',
            'Для просмотра заказов требуется роль владельца или право orders.read.',
          )}
        />
      </div>
    );
  }

  return (
                      <div
                        key={item.id}
                        style={{
                          padding: 14,
                          background: 'var(--surface-2)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--r-card)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            gap: 12,
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <p style={{ fontWeight: 650, color: 'var(--text)' }}>
                              {item.productTitleSnapshot}
                              {item.variantNameSnapshot ? (
                                <span style={{ color: 'var(--text-2)', fontWeight: 400 }}>
                                  {' '}
                                  ({item.variantNameSnapshot})
                                </span>
                              ) : null}{' '}
                              × {item.quantity}
                            </p>
                            <p
                              className="tabular"
                              style={{
                                marginTop: 4,
                                fontSize: 'var(--fs-12)',
                                color: 'var(--text-2)',
                              }}
                            >
                              {item.skuSnapshot} ·{' '}
                              {formatCurrency(item.unitPrice, selectedOrder.currency)}{' '}
                              {t.orders.each}
                            </p>
                          </div>
                          <span
                            className="tabular"
                            style={{
                              fontWeight: 700,
                              color: 'var(--text)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {formatCurrency(item.lineTotal, selectedOrder.currency)}
                          </span>
                        </div>
                        {Object.keys(attrs).length > 0 ? (
                          <pre
                            style={{
                              margin: 0,
                              padding: 10,
                              background: 'var(--surface)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r-small)',
                              fontSize: 'var(--fs-12)',
                              color: 'var(--text-2)',
                              overflowX: 'auto',
                            }}
                          >
                            {JSON.stringify(attrs, null, 2)}
                          </pre>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </PanelSection>
            </Panel>

            <Panel
              title={tr(locale, 'Xülasə & Status', 'Summary & Status', 'Сводка и статус')}
              flush
            >
              <PanelSection title={t.orders.shippingAddress}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <p style={{ fontSize: 'var(--fs-14)', color: 'var(--text)' }}>
                    {selectedOrder.shippingAddress}
                  </p>
                  {selectedOrder.notes ? (
                    <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
                      {selectedOrder.notes}
                    </p>
                  ) : null}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      fontSize: 'var(--fs-13)',
                    }}
                  >
                    <span style={{ color: 'var(--text-2)' }}>{t.orders.colPayment}</span>
                    <span style={{ fontWeight: 600, color: 'var(--text)' }}>
                      {paymentMethodLabel(selectedOrder.paymentMethod)}
                    </span>
                  </div>
                </div>
              </PanelSection>

              <PanelSection title={t.orders.paymentAndTotal}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {selectedOrder.subtotalAmount !== undefined ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 'var(--fs-13)',
                      }}
                    >
                      <span style={{ color: 'var(--text-2)' }}>
                        {tr(locale, 'Ara cəm', 'Subtotal', 'Подытог')}
                      </span>
                      <span className="tabular" style={{ color: 'var(--text)' }}>
                        {formatCurrency(selectedOrder.subtotalAmount, selectedOrder.currency)}
                      </span>
                    </div>
                  ) : null}

                  {(selectedOrder.discountAmount ?? 0) > 0 ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 'var(--fs-13)',
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          color: 'var(--text-2)',
                        }}
                      >
                        {tr(locale, 'Endirim', 'Discount', 'Скидка')}
                        {selectedOrder.couponCode ? (
                          <Badge tone="info">{selectedOrder.couponCode}</Badge>
                        ) : null}
                      </span>
                      <span
                        className="tabular"
                        style={{ color: 'var(--green-700)', fontWeight: 600 }}
                      >
                        -{formatCurrency(selectedOrder.discountAmount ?? 0, selectedOrder.currency)}
                      </span>
                    </div>
                  ) : null}

                  {selectedOrder.shippingMethodName || (selectedOrder.shippingFee ?? 0) > 0 ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 'var(--fs-13)',
                        gap: 8,
                      }}
                    >
                      <span style={{ color: 'var(--text-2)' }}>
                        {tr(locale, 'Çatdırılma', 'Shipping', 'Доставка')}
                        {selectedOrder.shippingMethodName
                          ? ` (${selectedOrder.shippingMethodName})`
                          : ''}
                      </span>
                      <span className="tabular" style={{ color: 'var(--text)' }}>
                        {(selectedOrder.shippingFee ?? 0) === 0
                          ? tr(locale, 'Pulsuz', 'Free', 'Бесплатно')
                          : formatCurrency(
                              selectedOrder.shippingFee ?? 0,
                              selectedOrder.currency,
                            )}
                      </span>
                    </div>
                  ) : null}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 10,
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <span style={{ fontWeight: 700, color: 'var(--text)' }}>
                      {t.orders.colTotal}
                    </span>
                    <span
                      className="tabular"
                      style={{
                        fontSize: 'var(--fs-15)',
                        fontWeight: 750,
                        color: 'var(--text)',
                      }}
                    >
                      {formatCurrency(selectedOrder.totalAmount, selectedOrder.currency)}
                    </span>
                  </div>
                </div>
              </PanelSection>

              <PanelSection title={t.common.status}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <StatusBadge
                      kind="order"
                      value={selectedOrder.status}
                      label={`${t.orders.currentStatusPrefix}: ${orderStatusLabel(selectedOrder.status)}`}
                    />
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {selectedOrder.status === OrderStatus.Pending ? (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            orderId: selectedOrder.id,
                            status: OrderStatus.Confirmed,
                          })
                        }
                      >
                        {t.orders.confirmOrder}
                      </Button>
                    ) : null}
                    {selectedOrder.status === OrderStatus.Confirmed ? (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            orderId: selectedOrder.id,
                            status: OrderStatus.Completed,
                          })
                        }
                      >
                        {t.orders.markCompleted}
                      </Button>
                    ) : null}
                    {selectedOrder.status === OrderStatus.Pending ||
                    selectedOrder.status === OrderStatus.Confirmed ? (
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            orderId: selectedOrder.id,
                            status: OrderStatus.Cancelled,
                          })
                        }
                      >
                        {t.orders.cancelAndRestore}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </PanelSection>
            </Panel>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
