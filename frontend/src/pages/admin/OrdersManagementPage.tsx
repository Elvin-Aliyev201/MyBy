import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileText, RotateCcw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { ordersApi } from '@/api/ordersApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Switch } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented, type SegmentOption } from '@/components/ui/Segmented';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { Tabs, type TabOption } from '@/components/ui/Tabs';
import { downloadCsv } from '@/lib/csvExport';
import {
  extractProblemMessage,
  extractProblemMessageAsync,
  formatCurrency,
  formatDateTime,
  orderStatusLabel,
  paymentMethodLabel,
  safeParseJson,
} from '@/lib/format';
import {
  OrderReturnStatus,
  OrderStatus,
  TENANT_PERMISSIONS,
  type OrderResponse,
  type OrderReturnResponse,
  type OrderReturnStatusValue,
  type OrderStatusValue,
} from '@/types/api';

const PAGE_SIZE = 15;

type OrdersPageTab = 'orders' | 'returns';

interface ReturnActionDialogState {
  orderReturn: OrderReturnResponse;
  targetStatus: OrderReturnStatusValue;
}

function getReturnStatusTone(
  status: OrderReturnStatusValue,
): 'warning' | 'info' | 'success' | 'danger' {
  switch (status) {
    case OrderReturnStatus.Requested:
      return 'warning';
    case OrderReturnStatus.Approved:
      return 'info';
    case OrderReturnStatus.Refunded:
      return 'success';
    case OrderReturnStatus.Rejected:
      return 'danger';
  }
}

export function OrdersManagementPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);

  const [activeTab, setActiveTab] = useState<OrdersPageTab>('orders');
  const [statusFilter, setStatusFilter] = useState<OrderStatusValue | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);

  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [bulkStatusTarget, setBulkStatusTarget] = useState<OrderStatusValue>(
    OrderStatus.Confirmed,
  );
  const [confirmBulkCancelOpen, setConfirmBulkCancelOpen] = useState(false);

  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);

  const [returnStatusFilter, setReturnStatusFilter] = useState<OrderReturnStatusValue | 'all'>(
    'all',
  );
  const [returnSearchTerm, setReturnSearchTerm] = useState('');
  const [returnsPage, setReturnsPage] = useState(1);
  const [pendingReturnAction, setPendingReturnAction] =
    useState<ReturnActionDialogState | null>(null);

  const [createReturnOpen, setCreateReturnOpen] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [restockItems, setRestockItems] = useState(true);
  const [returnSelections, setReturnSelections] = useState<
    Record<string, { selected: boolean; quantity: number }>
  >({});

  const canViewOrders = !accessLoading && !accessError && can(TENANT_PERMISSIONS.OrdersRead);
  const canManageOrders = !accessLoading && !accessError && can(TENANT_PERMISSIONS.OrdersManage);

  const returnStatusLabel = (status: OrderReturnStatusValue): string => {
    switch (status) {
      case OrderReturnStatus.Requested:
        return tr(locale, 'Gözləyir', 'Requested', 'Запрошен');
      case OrderReturnStatus.Approved:
        return tr(locale, 'Təsdiqlənib', 'Approved', 'Одобрен');
      case OrderReturnStatus.Refunded:
        return tr(locale, 'Geri ödənilib', 'Refunded', 'Возвращён');
      case OrderReturnStatus.Rejected:
        return tr(locale, 'Rədd edilib', 'Rejected', 'Отклонён');
    }
  };

  const invalidateOrderQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['orders', tenantId] });
    queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
    queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    queryClient.invalidateQueries({ queryKey: ['admin-customers', tenantId] });
    queryClient.invalidateQueries({ queryKey: ['admin-customer-detail', tenantId] });
    queryClient.invalidateQueries({ queryKey: ['campaigns', tenantId] });
  };

  const invalidateReturnQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['order-returns', tenantId] });
    queryClient.invalidateQueries({ queryKey: ['orders', tenantId] });
    queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
    queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    queryClient.invalidateQueries({ queryKey: ['campaigns', tenantId] });
  };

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

  const returnsQuery = useQuery({
    queryKey: ['order-returns', tenantId],
    queryFn: () =>
      ordersApi.getTenantOrderReturns(tenantId!, {
        page: 1,
        pageSize: 100,
      }),
    enabled: Boolean(tenantId) && canViewOrders,
  });

  const selectedOrderReturnsQuery = useQuery({
    queryKey: ['order-returns', tenantId, 'order', selectedOrder?.id],
    queryFn: () => ordersApi.getOrderReturnsByOrder(tenantId!, selectedOrder!.id),
    enabled: Boolean(tenantId) && Boolean(selectedOrder?.id) && canViewOrders,
  });

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatusValue }) =>
      ordersApi.updateOrderStatus(tenantId!, orderId, status),
    onSuccess: (updated) => {
      toast.success(`${updated.orderNumber} → ${orderStatusLabel(updated.status)}`);
      setSelectedOrder(updated);
      invalidateOrderQueries();
    },
    onError: (err, variables) => {
      toast.error(extractProblemMessage(err));
      queryClient.invalidateQueries({ queryKey: ['orders', tenantId] });
      if (err instanceof AxiosError && err.response?.status === 409 && tenantId) {
        void ordersApi
          .getTenantOrderById(tenantId, variables.orderId)
          .then((fresh) => {
            setSelectedOrder((curr) => (curr?.id === fresh.id ? fresh : curr));
          })
          .catch(() => {});
      }
    },
  });

  const bulkStatusMutation = useMutation({
    mutationFn: ({ orderIds, status }: { orderIds: string[]; status: OrderStatusValue }) =>
      ordersApi.bulkUpdateOrderStatus(tenantId!, { orderIds, status }),
    onSuccess: (res) => {
      setConfirmBulkCancelOpen(false);
      setSelectedOrderIds([]);
      const summary = tr(
        locale,
        `Yeniləndi: ${res.updatedCount} · Ötürüldü: ${res.skippedCount}`,
        `Updated: ${res.updatedCount} · Skipped: ${res.skippedCount}`,
        `Обновлено: ${res.updatedCount} · Пропущено: ${res.skippedCount}`,
      );
      if (res.updatedCount > 0) {
        toast.success(summary);
      } else {
        toast.info(summary);
      }
      if (res.errors.length > 0) {
        toast.error(res.errors[0]);
      }
      invalidateOrderQueries();
    },
    onError: (err) => {
      setConfirmBulkCancelOpen(false);
      toast.error(extractProblemMessage(err));
      queryClient.invalidateQueries({ queryKey: ['orders', tenantId] });
    },
  });

  const createReturnMutation = useMutation({
    mutationFn: (payload: {
      orderId: string;
      reason: string;
      restockItems: boolean;
      items: { orderItemId: string; quantity: number }[];
    }) =>
      ordersApi.createOrderReturn(tenantId!, payload.orderId, {
        reason: payload.reason,
        restockItems: payload.restockItems,
        items: payload.items,
      }),
    onSuccess: (created) => {
      toast.success(
        tr(
          locale,
          `İadə yaradıldı: ${created.returnNumber}`,
          `Return created: ${created.returnNumber}`,
          `Возврат создан: ${created.returnNumber}`,
        ),
      );
      setCreateReturnOpen(false);
      setReturnReason('');
      setRestockItems(true);
      setReturnSelections({});
      invalidateReturnQueries();
    },
    onError: (err) => {
      toast.error(extractProblemMessage(err));
    },
  });

  const updateReturnStatusMutation = useMutation({
    mutationFn: ({
      returnId,
      status,
      adminNotes,
    }: {
      returnId: string;
      status: OrderReturnStatusValue;
      adminNotes?: string | null;
    }) => ordersApi.updateOrderReturnStatus(tenantId!, returnId, { status, adminNotes }),
    onSuccess: (updated) => {
      toast.success(`${updated.returnNumber} → ${returnStatusLabel(updated.status)}`);
      setPendingReturnAction(null);
      invalidateReturnQueries();
    },
    onError: (err) => {
      setPendingReturnAction(null);
      toast.error(extractProblemMessage(err));
      queryClient.invalidateQueries({ queryKey: ['order-returns', tenantId] });
    },
  });

  const handleDownloadInvoice = async (order: OrderResponse) => {
    if (!tenantId || downloadingInvoiceId === order.id) return;
    setDownloadingInvoiceId(order.id);
    try {
      const blob = await ordersApi.downloadOrderInvoicePdf(tenantId, order.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${order.orderNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast.error(await extractProblemMessageAsync(err));
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const orders = ordersQuery.data?.items ?? [];
  const allReturns = returnsQuery.data?.items ?? [];
  const selectedOrderReturns = selectedOrderReturnsQuery.data ?? [];

  const requestedReturnsCount = useMemo(
    () => allReturns.filter((item) => item.status === OrderReturnStatus.Requested).length,
    [allReturns],
  );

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

  const filteredReturns = useMemo(() => {
    const byStatus =
      returnStatusFilter === 'all'
        ? allReturns
        : allReturns.filter((item) => item.status === returnStatusFilter);
    const q = returnSearchTerm.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter(
      (item) =>
        item.returnNumber.toLowerCase().includes(q) ||
        item.orderNumber.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q),
    );
  }, [allReturns, returnStatusFilter, returnSearchTerm]);

  const returnTotalPages = Math.max(1, Math.ceil(filteredReturns.length / PAGE_SIZE));
  const safeReturnsPage = Math.min(returnsPage, returnTotalPages);
  const pagedReturns = useMemo(() => {
    const start = (safeReturnsPage - 1) * PAGE_SIZE;
    return filteredReturns.slice(start, start + PAGE_SIZE);
  }, [filteredReturns, safeReturnsPage]);

  const returnedQtyByOrderItemId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ret of selectedOrderReturns) {
      if (ret.status === OrderReturnStatus.Rejected) continue;
      for (const item of ret.items) {
        map[item.orderItemId] = (map[item.orderItemId] ?? 0) + item.quantity;
      }
    }
    return map;
  }, [selectedOrderReturns]);

  const returnableItems = useMemo(() => {
    if (!selectedOrder) return [];
    return selectedOrder.items.map((item) => {
      const alreadyReturned = returnedQtyByOrderItemId[item.id] ?? 0;
      const maxQuantity = Math.max(0, item.quantity - alreadyReturned);
      return { item, alreadyReturned, maxQuantity };
    });
  }, [selectedOrder, returnedQtyByOrderItemId]);

  const estimatedRefund = useMemo(() => {
    let total = 0;
    for (const entry of returnableItems) {
      const sel = returnSelections[entry.item.id];
      if (!sel?.selected || entry.maxQuantity <= 0) continue;
      const clampedQty = Math.min(Math.max(1, sel.quantity), entry.maxQuantity);
      total += clampedQty * entry.item.unitPrice;
    }
    return total;
  }, [returnableItems, returnSelections]);

  const selectedReturnItemsCount = useMemo(() => {
    return returnableItems.filter(
      (entry) => entry.maxQuantity > 0 && returnSelections[entry.item.id]?.selected,
    ).length;
  }, [returnableItems, returnSelections]);

  const openCreateReturnModal = () => {
    if (!selectedOrder) return;
    const initial: Record<string, { selected: boolean; quantity: number }> = {};
    for (const entry of returnableItems) {
      initial[entry.item.id] = {
        selected: false,
        quantity: entry.maxQuantity > 0 ? 1 : 0,
      };
    }
    setReturnSelections(initial);
    setReturnReason('');
    setRestockItems(true);
    setCreateReturnOpen(true);
  };

  const handleCreateReturnSubmit = () => {
    if (!selectedOrder) return;
    const trimmedReason = returnReason.trim();
    if (!trimmedReason) {
      toast.error(
        tr(
          locale,
          'Zəhmət olmasa iadə səbəbini daxil edin.',
          'Please enter a return reason.',
          'Пожалуйста, укажите причину возврата.',
        ),
      );
      return;
    }
    const items = returnableItems
      .filter((entry) => entry.maxQuantity > 0 && returnSelections[entry.item.id]?.selected)
      .map((entry) => ({
        orderItemId: entry.item.id,
        quantity: Math.min(
          Math.max(1, returnSelections[entry.item.id]?.quantity ?? 1),
          entry.maxQuantity,
        ),
      }));
    if (items.length === 0) {
      toast.error(
        tr(
          locale,
          'İadə üçün ən azı bir məhsul seçin.',
          'Select at least one item to return.',
          'Выберите хотя бы один товар для возврата.',
        ),
      );
      return;
    }
    createReturnMutation.mutate({
      orderId: selectedOrder.id,
      reason: trimmedReason,
      restockItems,
      items,
    });
  };

  const handleExportOrdersCsv = () => {
    const headers = [
      tr(locale, 'Sifariş №', 'Order #', '№ заказа'),
      tr(locale, 'Müştəri', 'Customer', 'Клиент'),
      tr(locale, 'Telefon', 'Phone', 'Телефон'),
      tr(locale, 'Status', 'Status', 'Статус'),
      tr(locale, 'Ödəniş üsulu', 'Payment Method', 'Способ оплаты'),
      tr(locale, 'Cəmi', 'Total', 'Итого'),
      tr(locale, 'Valyuta', 'Currency', 'Валюта'),
      tr(locale, 'Tarix', 'Date', 'Дата'),
    ];
    const rows = filteredOrders.map((order) => [
      order.orderNumber,
      order.customerName,
      order.customerPhone,
      orderStatusLabel(order.status),
      paymentMethodLabel(order.paymentMethod),
      order.totalAmount,
      order.currency,
      formatDateTime(order.createdAtUtc),
    ]);
    downloadCsv(`orders-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  const pageOrderIds = useMemo(() => pagedOrders.map((order) => order.id), [pagedOrders]);
  const allPageSelected =
    pageOrderIds.length > 0 && pageOrderIds.every((id) => selectedOrderIds.includes(id));

  const toggleSelectAllOnPage = () => {
    if (allPageSelected) {
      setSelectedOrderIds((prev) => prev.filter((id) => !pageOrderIds.includes(id)));
      return;
    }
    setSelectedOrderIds((prev) => Array.from(new Set([...prev, ...pageOrderIds])));
  };

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId],
    );
  };

  const handleBulkApply = () => {
    if (selectedOrderIds.length === 0) return;
    if (bulkStatusTarget === OrderStatus.Cancelled) {
      setConfirmBulkCancelOpen(true);
      return;
    }
    bulkStatusMutation.mutate({
      orderIds: selectedOrderIds,
      status: bulkStatusTarget,
    });
  };

  const topTabs: TabOption<OrdersPageTab>[] = [
    {
      value: 'orders',
      label: tr(locale, 'Sifarişlər', 'Orders', 'Заказы'),
    },
    {
      value: 'returns',
      label: tr(locale, 'İadələr (RMA)', 'Returns (RMA)', 'Возвраты (RMA)'),
      badge: requestedReturnsCount > 0 ? requestedReturnsCount : undefined,
    },
  ];

  const filterTabs: SegmentOption<string>[] = [
    { label: t.orders.allOrders, value: 'all' },
    { label: t.statuses.pending, value: String(OrderStatus.Pending) },
    { label: t.statuses.confirmed, value: String(OrderStatus.Confirmed) },
    { label: t.statuses.completed, value: String(OrderStatus.Completed) },
    { label: t.statuses.cancelled, value: String(OrderStatus.Cancelled) },
  ];

  const returnFilterTabs: SegmentOption<string>[] = [
    { label: tr(locale, 'Hamısı', 'All', 'Все'), value: 'all' },
    { label: returnStatusLabel(OrderReturnStatus.Requested), value: String(OrderReturnStatus.Requested) },
    { label: returnStatusLabel(OrderReturnStatus.Approved), value: String(OrderReturnStatus.Approved) },
    { label: returnStatusLabel(OrderReturnStatus.Refunded), value: String(OrderReturnStatus.Refunded) },
    { label: returnStatusLabel(OrderReturnStatus.Rejected), value: String(OrderReturnStatus.Rejected) },
  ];

  const bulkStatusOptions = [
    {
      value: String(OrderStatus.Confirmed),
      label: orderStatusLabel(OrderStatus.Confirmed),
    },
    {
      value: String(OrderStatus.Completed),
      label: orderStatusLabel(OrderStatus.Completed),
    },
    {
      value: String(OrderStatus.Cancelled),
      label: orderStatusLabel(OrderStatus.Cancelled),
    },
  ];

  const orderColumns: TableColumn<OrderResponse>[] = [
    ...(canManageOrders
      ? [
          {
            key: 'select',
            header: (
              <input
                type="checkbox"
                checked={allPageSelected}
                onChange={toggleSelectAllOnPage}
                aria-label={tr(
                  locale,
                  'Səhifədəki bütün sifarişləri seç',
                  'Select all orders on page',
                  'Выбрать все заказы на странице',
                )}
              />
            ),
            render: (order: OrderResponse) => (
              <input
                type="checkbox"
                checked={selectedOrderIds.includes(order.id)}
                onClick={(e) => e.stopPropagation()}
                onChange={() => toggleOrderSelection(order.id)}
                aria-label={tr(
                  locale,
                  `${order.orderNumber} sifarişini seç`,
                  `Select order ${order.orderNumber}`,
                  `Выбрать заказ ${order.orderNumber}`,
                )}
              />
            ),
          } satisfies TableColumn<OrderResponse>,
        ]
      : []),
    {
      key: 'orderNumber',
      header: t.orders.colOrderNo,
      render: (order) => (
        <span
          className="tabular"
          style={{
            fontWeight: 700,
            fontFamily: 'ui-monospace, monospace',
            whiteSpace: 'nowrap',
          }}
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
          <span
            style={{
              fontWeight: 600,
              color: 'var(--text)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: 200,
            }}
          >
            {order.customerName}
          </span>
          <span
            className="tabular"
            style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)', whiteSpace: 'nowrap' }}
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
      align: 'right',
      render: (order) => (
        <span
          className="tabular"
          style={{ fontWeight: 650, color: 'var(--text)', whiteSpace: 'nowrap' }}
        >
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
    {
      key: 'actions',
      header: tr(locale, 'Əməliyyat', 'Actions', 'Действия'),
      align: 'right',
      render: (order) => (
        <Button
          variant="ghost"
          size="sm"
          leadingIcon={<FileText size={14} />}
          disabled={downloadingInvoiceId === order.id}
          onClick={(e) => {
            e.stopPropagation();
            void handleDownloadInvoice(order);
          }}
        >
          {tr(locale, 'PDF Faktura', 'PDF Invoice', 'PDF счёт')}
        </Button>
      ),
    },
  ];

  const returnColumns: TableColumn<OrderReturnResponse>[] = [
    {
      key: 'returnNumber',
      header: tr(locale, 'İadə №', 'Return #', '№ возврата'),
      render: (ret) => (
        <span
          className="tabular"
          style={{ fontWeight: 700, fontFamily: 'ui-monospace, monospace' }}
        >
          {ret.returnNumber}
        </span>
      ),
    },
    {
      key: 'orderNumber',
      header: t.orders.colOrderNo,
      render: (ret) => (
        <span
          className="tabular"
          style={{ fontFamily: 'ui-monospace, monospace', color: 'var(--text-2)' }}
        >
          {ret.orderNumber}
        </span>
      ),
    },
    {
      key: 'items',
      header: tr(locale, 'Məhsul sayı', 'Items', 'Товары'),
      render: (ret) => {
        const qty = ret.items.reduce((sum, item) => sum + item.quantity, 0);
        return (
          <span className="tabular" style={{ color: 'var(--text)' }}>
            {qty}
          </span>
        );
      },
    },
    {
      key: 'refundAmount',
      header: tr(locale, 'Geri ödəniş', 'Refund Amount', 'Сумма возврата'),
      render: (ret) => (
        <span className="tabular" style={{ fontWeight: 650, color: 'var(--text)' }}>
          {formatCurrency(ret.refundAmount, ret.currency)}
        </span>
      ),
    },
    {
      key: 'restock',
      header: tr(locale, 'Stok', 'Stock', 'Склад'),
      render: (ret) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <Badge tone={ret.restockItems ? 'info' : 'neutral'}>
            {ret.restockItems
              ? tr(locale, 'Stoka qaytarılır', 'Restock', 'С возвратом на склад')
              : tr(locale, 'Stoksuz', 'No restock', 'Без возврата на склад')}
          </Badge>
          {ret.stockRestored ? (
            <Badge tone="success">
              {tr(locale, 'Bərpa edilib', 'Restored', 'Восстановлен')}
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: t.common.status,
      render: (ret) => (
        <Badge tone={getReturnStatusTone(ret.status)} dot>
          {returnStatusLabel(ret.status)}
        </Badge>
      ),
    },
    {
      key: 'created',
      header: t.orders.colCreated,
      align: 'right',
      render: (ret) => (
        <span
          className="tabular"
          style={{
            fontSize: 'var(--fs-12)',
            color: 'var(--text-2)',
            whiteSpace: 'nowrap',
          }}
        >
          {formatDateTime(ret.createdAtUtc)}
        </span>
      ),
    },
    ...(canManageOrders
      ? [
          {
            key: 'actions',
            header: tr(locale, 'Əməliyyat', 'Actions', 'Действия'),
            align: 'right' as const,
            render: (ret: OrderReturnResponse) => {
              const busy = updateReturnStatusMutation.isPending;
              if (ret.status === OrderReturnStatus.Requested) {
                return (
                  <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'flex-end' }}>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        updateReturnStatusMutation.mutate({
                          returnId: ret.id,
                          status: OrderReturnStatus.Approved,
                        })
                      }
                    >
                      {tr(locale, 'Təsdiqlə', 'Approve', 'Одобрить')}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        setPendingReturnAction({
                          orderReturn: ret,
                          targetStatus: OrderReturnStatus.Rejected,
                        })
                      }
                    >
                      {tr(locale, 'Rədd et', 'Reject', 'Отклонить')}
                    </Button>
                  </div>
                );
              }
              if (ret.status === OrderReturnStatus.Approved) {
                return (
                  <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'flex-end' }}>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        setPendingReturnAction({
                          orderReturn: ret,
                          targetStatus: OrderReturnStatus.Refunded,
                        })
                      }
                    >
                      {tr(locale, 'Geri ödə', 'Refund', 'Вернуть оплату')}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        setPendingReturnAction({
                          orderReturn: ret,
                          targetStatus: OrderReturnStatus.Rejected,
                        })
                      }
                    >
                      {tr(locale, 'Rədd et', 'Reject', 'Отклонить')}
                    </Button>
                  </div>
                );
              }
              return (
                <span style={{ color: 'var(--text-3)', fontSize: 'var(--fs-12)' }}>—</span>
              );
            },
          } satisfies TableColumn<OrderReturnResponse>,
        ]
      : []),
  ];

  const searchPlaceholder = tr(
    locale,
    'Sifariş №, müştəri və ya telefon ilə axtar...',
    'Search by order #, customer, or phone...',
    'Поиск по № заказа, клиенту или телефону...',
  );

  const returnSearchPlaceholder = tr(
    locale,
    'İadə №, sifariş № və ya səbəb ilə axtar...',
    'Search by return #, order #, or reason...',
    'Поиск по № возврата, № заказа или причине...',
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
        {activeTab === 'orders' ? (
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<Download size={16} />}
            disabled={filteredOrders.length === 0}
            onClick={handleExportOrdersCsv}
          >
            {tr(locale, 'CSV ixrac et', 'Export CSV', 'Экспорт CSV')}
          </Button>
        ) : null}
      </div>

      <Tabs
        options={topTabs}
        value={activeTab}
        onChange={setActiveTab}
        label={t.orders.title}
      />

      {activeTab === 'orders' ? (
        <>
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

          {canManageOrders && selectedOrderIds.length > 0 ? (
            <Panel>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Badge tone="info">
                    {tr(
                      locale,
                      `${selectedOrderIds.length} sifariş seçilib`,
                      `${selectedOrderIds.length} selected`,
                      `Выбрано: ${selectedOrderIds.length}`,
                    )}
                  </Badge>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <div style={{ minWidth: 180 }}>
                    <Select
                      value={String(bulkStatusTarget)}
                      onChange={(e) =>
                        setBulkStatusTarget(Number(e.target.value) as OrderStatusValue)
                      }
                      aria-label={tr(
                        locale,
                        'Toplu status seçimi',
                        'Bulk status selection',
                        'Выбор массового статуса',
                      )}
                      options={bulkStatusOptions}
                    />
                  </div>
                  <Button
                    variant={bulkStatusTarget === OrderStatus.Cancelled ? 'danger' : 'primary'}
                    size="sm"
                    disabled={bulkStatusMutation.isPending}
                    onClick={handleBulkApply}
                  >
                    {tr(locale, 'Tətbiq et', 'Apply', 'Применить')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={bulkStatusMutation.isPending}
                    onClick={() => setSelectedOrderIds([])}
                  >
                    {tr(locale, 'Təmizlə', 'Clear', 'Очистить')}
                  </Button>
                </div>
              </div>
            </Panel>
          ) : null}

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
                columns={orderColumns}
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
        </>
      ) : (
        <>
          <div className="filter-bar">
            <div className="filter-bar__search">
              <TextInput
                type="search"
                leading={<Search size={16} />}
                value={returnSearchTerm}
                onChange={(e) => {
                  setReturnSearchTerm(e.target.value);
                  setReturnsPage(1);
                }}
                placeholder={returnSearchPlaceholder}
                aria-label={returnSearchPlaceholder}
              />
            </div>
            <Segmented
              value={returnStatusFilter === 'all' ? 'all' : String(returnStatusFilter)}
              onChange={(next) => {
                setReturnStatusFilter(
                  next === 'all' ? 'all' : (Number(next) as OrderReturnStatusValue),
                );
                setReturnsPage(1);
              }}
              label={t.common.status}
              options={returnFilterTabs}
            />
          </div>

          {returnsQuery.isError ? (
            <ErrorState
              title={tr(
                locale,
                'İadələri yükləmək mümkün olmadı',
                'Failed to load returns',
                'Не удалось загрузить возвраты',
              )}
              description={tr(
                locale,
                'İadə sorğularını almaq mümkün olmadı. Zəhmət olmasa yenidən cəhd edin.',
                'Could not fetch order returns. Please try again.',
                'Не удалось получить запросы на возврат. Пожалуйста, попробуйте ещё раз.',
              )}
              retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
              onRetry={() => void returnsQuery.refetch()}
            />
          ) : (
            <Panel flush>
              <Table
                columns={returnColumns}
                data={pagedReturns}
                rowKey={(ret) => ret.id}
                loading={accessLoading || returnsQuery.isLoading}
                emptyTitle={tr(
                  locale,
                  'İadə sorğusu tapılmadı',
                  'No returns found',
                  'Возвраты не найдены',
                )}
                emptyDescription={tr(
                  locale,
                  'Hazırda seçilmiş filtr üzrə iadə (RMA) sorğusu yoxdur.',
                  'There are no return (RMA) requests matching the current filter.',
                  'Нет запросов на возврат (RMA) по выбранному фильтру.',
                )}
                emptyActions={
                  returnSearchTerm.trim() ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setReturnSearchTerm('');
                        setReturnsPage(1);
                      }}
                    >
                      {tr(locale, 'Axtarışı sıfırla', 'Clear search', 'Сбросить поиск')}
                    </Button>
                  ) : undefined
                }
              />
              {!returnsQuery.isLoading && filteredReturns.length > 0 && (
                <Pagination
                  page={safeReturnsPage}
                  totalPages={returnTotalPages}
                  totalCount={filteredReturns.length}
                  onPageChange={setReturnsPage}
                  label={tr(
                    locale,
                    `Səhifə ${safeReturnsPage} / ${returnTotalPages} · Cəmi ${filteredReturns.length}`,
                    `Page ${safeReturnsPage} / ${returnTotalPages} · Total ${filteredReturns.length}`,
                    `Страница ${safeReturnsPage} / ${returnTotalPages} · Всего ${filteredReturns.length}`,
                  )}
                />
              )}
            </Panel>
          )}
        </>
      )}

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => {
          setSelectedOrder(null);
          setCreateReturnOpen(false);
        }}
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
                title={`${tr(locale, 'Əlaqəli iadələr (RMA)', 'Linked Returns (RMA)', 'Связанные возвраты (RMA)')} (${selectedOrderReturns.length})`}
                flush
              >
                <PanelSection>
                  {selectedOrderReturnsQuery.isLoading ? (
                    <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
                      {tr(locale, 'Yüklənir...', 'Loading...', 'Загрузка...')}
                    </p>
                  ) : selectedOrderReturns.length === 0 ? (
                    <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
                      {tr(
                        locale,
                        'Bu sifariş üçün iadə sorğusu yoxdur.',
                        'No return requests for this order.',
                        'Для этого заказа нет запросов на возврат.',
                      )}
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {selectedOrderReturns.map((ret) => (
                        <div
                          key={ret.id}
                          style={{
                            padding: 12,
                            background: 'var(--surface-2)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r-card)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span
                                className="tabular"
                                style={{
                                  fontWeight: 700,
                                  fontFamily: 'ui-monospace, monospace',
                                  fontSize: 'var(--fs-13)',
                                }}
                              >
                                {ret.returnNumber}
                              </span>
                              <Badge tone={getReturnStatusTone(ret.status)} dot>
                                {returnStatusLabel(ret.status)}
                              </Badge>
                            </div>
                            <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                              {formatDateTime(ret.createdAtUtc)}
                            </span>
                          </div>
                          <span
                            className="tabular"
                            style={{ fontWeight: 700, color: 'var(--text)' }}
                          >
                            {formatCurrency(ret.refundAmount, ret.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </PanelSection>
              </Panel>
            </div>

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
                    <Button
                      variant="secondary"
                      size="sm"
                      leadingIcon={<FileText size={14} />}
                      disabled={downloadingInvoiceId === selectedOrder.id}
                      onClick={() => void handleDownloadInvoice(selectedOrder)}
                    >
                      {tr(locale, 'PDF Faktura', 'PDF Invoice', 'PDF счёт')}
                    </Button>

                    {canManageOrders && selectedOrder.status === OrderStatus.Pending ? (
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
                    {canManageOrders && selectedOrder.status === OrderStatus.Confirmed ? (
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
                    {canManageOrders &&
                    (selectedOrder.status === OrderStatus.Pending ||
                      selectedOrder.status === OrderStatus.Confirmed) ? (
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
                    {canManageOrders && selectedOrder.status === OrderStatus.Completed ? (
                      <Button
                        variant="soft"
                        size="sm"
                        leadingIcon={<RotateCcw size={14} />}
                        disabled={returnableItems.every((entry) => entry.maxQuantity <= 0)}
                        onClick={openCreateReturnModal}
                      >
                        {tr(locale, 'İadə (RMA) yarat', 'Create Return (RMA)', 'Создать возврат (RMA)')}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </PanelSection>
            </Panel>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={createReturnOpen && Boolean(selectedOrder)}
        onClose={() => {
          if (!createReturnMutation.isPending) {
            setCreateReturnOpen(false);
          }
        }}
        title={tr(locale, 'İadə (RMA) yarat', 'Create Return (RMA)', 'Создать возврат (RMA)')}
        description={
          selectedOrder
            ? `${t.orders.orderPrefix} ${selectedOrder.orderNumber} · ${selectedOrder.customerName}`
            : ''
        }
        size="md"
        footer={
          <>
            <Button
              variant="secondary"
              disabled={createReturnMutation.isPending}
              onClick={() => setCreateReturnOpen(false)}
            >
              {tr(locale, 'Ləğv et', 'Cancel', 'Отмена')}
            </Button>
            <Button
              variant="primary"
              disabled={
                createReturnMutation.isPending ||
                selectedReturnItemsCount === 0 ||
                !returnReason.trim()
              }
              onClick={handleCreateReturnSubmit}
            >
              {tr(locale, 'İadə yarat', 'Submit Return', 'Создать возврат')}
            </Button>
          </>
        }
      >
        {selectedOrder ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <FormSection
              title={tr(locale, 'Məhsulları seçin', 'Select items', 'Выберите товары')}
              description={tr(
                locale,
                'Yalnız daha əvvəl iadə edilməmiş miqdar qədər seçim edə bilərsiniz.',
                'You can only return up to the remaining non-rejected quantity per item.',
                'Можно вернуть только оставшееся количество по каждой позиции.',
              )}
              columns={1}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {returnableItems.map(({ item, alreadyReturned, maxQuantity }) => {
                  const sel = returnSelections[item.id] ?? { selected: false, quantity: 1 };
                  const disabled = maxQuantity <= 0;
                  return (
                    <div
                      key={item.id}
                      style={{
                        padding: 12,
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--r-card)',
                        background: disabled ? 'var(--surface-2)' : 'var(--surface)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                        opacity: disabled ? 0.65 : 1,
                      }}
                    >
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          cursor: disabled ? 'not-allowed' : 'pointer',
                          flex: '1 1 200px',
                        }}
                      >
                        <input
                          type="checkbox"
                          disabled={disabled}
                          checked={sel.selected && !disabled}
                          onChange={(e) =>
                            setReturnSelections((prev) => ({
                              ...prev,
                              [item.id]: {
                                selected: e.target.checked,
                                quantity:
                                  sel.quantity > 0 ? Math.min(sel.quantity, maxQuantity) : 1,
                              },
                            }))
                          }
                        />
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text)' }}>
                            {item.productTitleSnapshot}
                            {item.variantNameSnapshot ? ` (${item.variantNameSnapshot})` : ''}
                          </div>
                          <div
                            className="tabular"
                            style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}
                          >
                            {item.skuSnapshot} ·{' '}
                            {formatCurrency(item.unitPrice, selectedOrder.currency)} ·{' '}
                            {tr(
                              locale,
                              `Maks: ${maxQuantity}`,
                              `Max: ${maxQuantity}`,
                              `Макс: ${maxQuantity}`,
                            )}
                            {alreadyReturned > 0
                              ? ` (${tr(
                                  locale,
                                  `iadə olunub: ${alreadyReturned}`,
                                  `returned: ${alreadyReturned}`,
                                  `возвращено: ${alreadyReturned}`,
                                )})`
                              : ''}
                          </div>
                        </div>
                      </label>

                      <div style={{ width: 92 }}>
                        <TextInput
                          type="number"
                          min={1}
                          max={Math.max(1, maxQuantity)}
                          disabled={disabled || !sel.selected}
                          value={disabled ? 0 : sel.quantity}
                          aria-label={tr(
                            locale,
                            `${item.productTitleSnapshot} miqdarı`,
                            `Return quantity for ${item.productTitleSnapshot}`,
                            `Количество для возврата: ${item.productTitleSnapshot}`,
                          )}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            const nextQty = Number.isNaN(raw)
                              ? 1
                              : Math.min(Math.max(1, raw), Math.max(1, maxQuantity));
                            setReturnSelections((prev) => ({
                              ...prev,
                              [item.id]: {
                                selected: sel.selected,
                                quantity: nextQty,
                              },
                            }));
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </FormSection>

            <FormSection
              title={tr(locale, 'İadə detalları', 'Return details', 'Детали возврата')}
              columns={1}
            >
              <Field
                label={tr(locale, 'İadə səbəbi', 'Reason', 'Причина возврата')}
              >
                {(id, describedBy) => (
                  <textarea
                    id={id}
                    aria-describedby={describedBy}
                    rows={3}
                    maxLength={500}
                    className="input__control"
                    style={{
                      width: '100%',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r-control)',
                      padding: 10,
                      resize: 'vertical',
                    }}
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    placeholder={tr(
                      locale,
                      'Məhsulun qaytarılma səbəbini qeyd edin...',
                      'Describe the reason for this return...',
                      'Опишите причину возврата...',
                    )}
                  />
                )}
              </Field>

              <Switch
                checked={restockItems}
                onChange={setRestockItems}
                label={tr(locale, 'Stoka geri qaytar', 'Restock items', 'Вернуть на склад')}
                description={tr(
                  locale,
                  'Geri ödəniş təsdiqləndikdə məhsul stokunu avtomatik artır.',
                  'Automatically increment product inventory when refunded.',
                  'Автоматически увеличивать остаток при возврате оплаты.',
                )}
              />

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: 'var(--r-card)',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                }}
              >
                <span style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
                  {tr(locale, 'Təxmini geri ödəniş', 'Estimated refund', 'Оценка возврата')}
                </span>
                <span
                  className="tabular"
                  style={{ fontSize: 'var(--fs-15)', fontWeight: 750, color: 'var(--text)' }}
                >
                  {formatCurrency(estimatedRefund, selectedOrder.currency)}
                </span>
              </div>
            </FormSection>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmBulkCancelOpen}
        title={tr(
          locale,
          'Seçilmiş sifarişlər ləğv edilsin?',
          'Cancel selected orders?',
          'Отменить выбранные заказы?',
        )}
        description={tr(
          locale,
          `${selectedOrderIds.length} sifariş ləğv ediləcək və uyğun olanların stoku bərpa olunacaq.`,
          `${selectedOrderIds.length} orders will be cancelled and eligible inventory will be restored.`,
          `${selectedOrderIds.length} заказов будут отменены, а остатки подходящих товаров — восстановлены.`,
        )}
        confirmLabel={tr(locale, 'Bəli, ləğv et', 'Yes, cancel', 'Да, отменить')}
        tone="danger"
        loading={bulkStatusMutation.isPending}
        onConfirm={() =>
          bulkStatusMutation.mutate({
            orderIds: selectedOrderIds,
            status: OrderStatus.Cancelled,
          })
        }
        onClose={() => setConfirmBulkCancelOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingReturnAction)}
        title={
          pendingReturnAction?.targetStatus === OrderReturnStatus.Refunded
            ? tr(locale, 'Geri ödənişi təsdiqlə?', 'Confirm refund?', 'Подтвердить возврат оплаты?')
            : tr(locale, 'İadə sorğusunu rədd et?', 'Reject return request?', 'Отклонить возврат?')
        }
        description={
          pendingReturnAction
            ? pendingReturnAction.targetStatus === OrderReturnStatus.Refunded
              ? tr(
                  locale,
                  `${pendingReturnAction.orderReturn.returnNumber} üzrə ${formatCurrency(pendingReturnAction.orderReturn.refundAmount, pendingReturnAction.orderReturn.currency)} geri ödənildi kimi işarələnəcək.`,
                  `${pendingReturnAction.orderReturn.returnNumber} will be marked as refunded for ${formatCurrency(pendingReturnAction.orderReturn.refundAmount, pendingReturnAction.orderReturn.currency)}.`,
                  `${pendingReturnAction.orderReturn.returnNumber} будет отмечен как возвращённый на сумму ${formatCurrency(pendingReturnAction.orderReturn.refundAmount, pendingReturnAction.orderReturn.currency)}.`,
                )
              : tr(
                  locale,
                  `${pendingReturnAction.orderReturn.returnNumber} iadə sorğusu rədd ediləcək.`,
                  `Return request ${pendingReturnAction.orderReturn.returnNumber} will be rejected.`,
                  `Запрос на возврат ${pendingReturnAction.orderReturn.returnNumber} будет отклонён.`,
                )
            : undefined
        }
        confirmLabel={
          pendingReturnAction?.targetStatus === OrderReturnStatus.Refunded
            ? tr(locale, 'Geri ödə', 'Refund', 'Вернуть оплату')
            : tr(locale, 'Rədd et', 'Reject', 'Отклонить')
        }
        tone={
          pendingReturnAction?.targetStatus === OrderReturnStatus.Rejected ? 'danger' : 'primary'
        }
        loading={updateReturnStatusMutation.isPending}
        onConfirm={() => {
          if (!pendingReturnAction) return;
          updateReturnStatusMutation.mutate({
            returnId: pendingReturnAction.orderReturn.id,
            status: pendingReturnAction.targetStatus,
          });
        }}
        onClose={() => setPendingReturnAction(null)}
      />
    </div>
  );
}
