import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ReceiptText } from 'lucide-react';
import { toast } from 'sonner';
import { ordersApi } from '@/api/ordersApi';
import { EmptyState, Modal, StatusPill, type StatusTone } from '@/components/ui/Primitives';
import {
  extractProblemMessage,
  formatCurrency,
  formatDateTime,
  orderStatusLabel,
  paymentMethodLabel,
  safeParseJson,
} from '@/lib/format';
import { OrderStatus, type OrderResponse, type OrderStatusValue } from '@/types/api';

function orderStatusTone(status: OrderStatusValue): StatusTone {
  switch (status) {
    case OrderStatus.Completed:
      return 'active';
    case OrderStatus.Confirmed:
    case OrderStatus.Pending:
      return 'draft';
    case OrderStatus.Cancelled:
      return 'error';
    default:
      return 'neutral';
  }
}

export function OrdersManagementPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<OrderStatusValue | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);

  const ordersQuery = useQuery({
    queryKey: ['orders', tenantId, statusFilter],
    queryFn: () =>
      ordersApi.getTenantOrders(tenantId!, {
        status: statusFilter === 'all' ? undefined : statusFilter,
        page: 1,
        pageSize: 50,
      }),
    enabled: Boolean(tenantId),
  });

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatusValue }) =>
      ordersApi.updateOrderStatus(tenantId!, orderId, status),
    onSuccess: (updated) => {
      toast.success(`Order ${updated.orderNumber} → ${orderStatusLabel(updated.status)}`);
      setSelectedOrder(updated);
      queryClient.invalidateQueries({ queryKey: ['orders', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err, 'Status transition failed')),
  });

  const orders = ordersQuery.data?.items ?? [];

  const filterTabs: { label: string; value: OrderStatusValue | 'all' }[] = [
    { label: 'All Orders', value: 'all' },
    { label: 'Pending', value: OrderStatus.Pending },
    { label: 'Confirmed', value: OrderStatus.Confirmed },
    { label: 'Completed', value: OrderStatus.Completed },
    { label: 'Cancelled', value: OrderStatus.Cancelled },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            Orders Management
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">
            Inspect immutable attribute snapshots at purchase time and advance fulfillment states.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => (
            <button
              key={String(tab.value)}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1.5 rounded-full font-label text-[12px] font-medium border transition-colors ${
                statusFilter === tab.value
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface text-on-surface border-outline hover:border-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="w-5 h-5" />}
          title="No orders found"
          description="Completed storefront checkouts will appear here with locked price and attribute snapshots."
        />
      ) : (
        <div className="bg-surface border border-outline rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  Order #
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  Customer
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  Payment
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  Total
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  Status
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {orders.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="hover:bg-surface-container-low cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-[13px] font-medium text-on-surface">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-label text-[13px] font-medium text-on-surface">
                      {order.customerName}
                    </p>
                    <p className="font-mono text-[11px] text-on-surface-variant">
                      {order.customerPhone}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-body text-[12px] text-on-surface-variant">
                    {paymentMethodLabel(order.paymentMethod)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[13px] font-medium text-on-surface tabular-nums">
                    {formatCurrency(order.totalAmount, order.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      tone={orderStatusTone(order.status)}
                      label={orderStatusLabel(order.status)}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {formatDateTime(order.createdAtUtc)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : ''}
        subtitle={
          selectedOrder
            ? `${selectedOrder.customerName} · ${selectedOrder.customerPhone}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {selectedOrder ? (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-surface-container-low border border-outline rounded-lg">
              <div>
                <span className="font-label text-[11px] text-on-surface-variant block">
                  Shipping Address
                </span>
                <span className="font-body text-[13px] text-on-surface">
                  {selectedOrder.shippingAddress}
                </span>
              </div>
              <div>
                <span className="font-label text-[11px] text-on-surface-variant block">
                  Payment & Total
                </span>
                <span className="font-mono text-[13px] text-on-surface tabular-nums">
                  {paymentMethodLabel(selectedOrder.paymentMethod)} ·{' '}
                  {formatCurrency(selectedOrder.totalAmount, selectedOrder.currency)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                Snapshot Items ({selectedOrder.items.length})
              </span>
              {selectedOrder.items.map((item) => {
                const attrs = safeParseJson<Record<string, unknown>>(
                  item.attributesSnapshotJson,
                  {},
                );
                return (
                  <div
                    key={item.id}
                    className="p-3 bg-surface border border-outline rounded-lg flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-label text-[13px] font-medium text-on-surface">
                          {item.productTitleSnapshot} × {item.quantity}
                        </p>
                        <p className="font-mono text-[11px] text-on-surface-variant">
                          {item.skuSnapshot} ·{' '}
                          {formatCurrency(item.unitPrice, selectedOrder.currency)} each
                        </p>
                      </div>
                      <span className="font-mono text-[13px] font-medium text-on-surface tabular-nums">
                        {formatCurrency(item.lineTotal, selectedOrder.currency)}
                      </span>
                    </div>
                    {Object.keys(attrs).length > 0 ? (
                      <pre className="p-2 bg-surface-container-low border border-outline rounded font-mono text-[11px] text-on-surface-variant overflow-x-auto">
                        {JSON.stringify(attrs, null, 2)}
                      </pre>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-outline">
              <StatusPill
                tone={orderStatusTone(selectedOrder.status)}
                label={`Current: ${orderStatusLabel(selectedOrder.status)}`}
              />

              <div className="flex flex-wrap gap-2">
                {selectedOrder.status === OrderStatus.Pending ? (
                  <button
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({
                        orderId: selectedOrder.id,
                        status: OrderStatus.Confirmed,
                      })
                    }
                    className="px-3.5 py-1.5 bg-primary text-on-primary rounded font-label text-[12px] font-medium"
                  >
                    Confirm Order
                  </button>
                ) : null}
                {selectedOrder.status === OrderStatus.Confirmed ? (
                  <button
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({
                        orderId: selectedOrder.id,
                        status: OrderStatus.Completed,
                      })
                    }
                    className="px-3.5 py-1.5 bg-primary text-on-primary rounded font-label text-[12px] font-medium"
                  >
                    Mark Completed
                  </button>
                ) : null}
                {selectedOrder.status === OrderStatus.Pending ||
                selectedOrder.status === OrderStatus.Confirmed ? (
                  <button
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({
                        orderId: selectedOrder.id,
                        status: OrderStatus.Cancelled,
                      })
                    }
                    className="px-3.5 py-1.5 bg-rose-surface text-on-rose-surface border border-outline rounded font-label text-[12px] font-medium"
                  >
                    Cancel & Restore Stock
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
