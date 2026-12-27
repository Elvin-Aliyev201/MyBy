import { apiClient, getCartSessionToken } from '@/lib/api';
import { useCustomerAuthStore } from '@/stores/customerAuthStore';
import type {
  BulkUpdateOrderStatusRequest,
  BulkUpdateOrderStatusResponse,
  CartResponse,
  CreateOrderReturnRequest,
  OrderResponse,
  OrderReturnResponse,
  OrderReturnStatusValue,
  OrdersPagedResponse,
  OrderStatusValue,
  PaymentMethodValue,
  UpdateOrderReturnStatusRequest,
} from '@/types/api';

function cartHeaders(slug: string) {
  return {
    'X-Cart-Session': getCartSessionToken(slug),
  };
}

export const ordersApi = {
  async getTenantOrders(
    tenantId: string,
    params?: { status?: OrderStatusValue; page?: number; pageSize?: number },
  ): Promise<OrdersPagedResponse<OrderResponse>> {
    const { data } = await apiClient.get<OrdersPagedResponse<OrderResponse>>(
      `/api/v1/tenants/${tenantId}/orders`,
      { params },
    );
    return data;
  },

  async getTenantOrderById(tenantId: string, orderId: string): Promise<OrderResponse> {
    const { data } = await apiClient.get<OrderResponse>(
      `/api/v1/tenants/${tenantId}/orders/${orderId}`,
    );
    return data;
  },

  async updateOrderStatus(
    tenantId: string,
    orderId: string,
    status: OrderStatusValue,
  ): Promise<OrderResponse> {
    const { data } = await apiClient.patch<OrderResponse>(
      `/api/v1/tenants/${tenantId}/orders/${orderId}/status`,
      { status },
    );
    return data;
  },

  async bulkUpdateOrderStatus(
    tenantId: string,
    payload: BulkUpdateOrderStatusRequest,
  ): Promise<BulkUpdateOrderStatusResponse> {
    const { data } = await apiClient.post<BulkUpdateOrderStatusResponse>(
      `/api/v1/tenants/${tenantId}/orders/bulk-status`,
      payload,
    );
    return data;
  },

  async downloadOrderInvoicePdf(tenantId: string, orderId: string): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      `/api/v1/tenants/${tenantId}/orders/${orderId}/invoice-pdf`,
      { responseType: 'blob' },
    );
    return data;
  },

  async getTenantOrderReturns(
    tenantId: string,
    params?: { status?: OrderReturnStatusValue; page?: number; pageSize?: number },
  ): Promise<OrdersPagedResponse<OrderReturnResponse>> {
    const { data } = await apiClient.get<
      OrdersPagedResponse<OrderReturnResponse> | OrderReturnResponse[]
    >(`/api/v1/tenants/${tenantId}/orders/returns`, { params });
    if (Array.isArray(data)) {
      return {
        items: data,
        totalCount: data.length,
        page: 1,
        pageSize: data.length,
        totalPages: data.length > 0 ? 1 : 0,
      };
    }
    return data;
  },

  async getOrderReturnsByOrder(
    tenantId: string,
    orderId: string,
  ): Promise<OrderReturnResponse[]> {
    const { data } = await apiClient.get<OrderReturnResponse[]>(
      `/api/v1/tenants/${tenantId}/orders/${orderId}/returns`,
    );
    return data;
  },

  async createOrderReturn(
    tenantId: string,
    orderId: string,
    payload: CreateOrderReturnRequest,
  ): Promise<OrderReturnResponse> {
    const { data } = await apiClient.post<OrderReturnResponse>(
      `/api/v1/tenants/${tenantId}/orders/${orderId}/returns`,
      payload,
    );
    return data;
  },

  async updateOrderReturnStatus(
    tenantId: string,
    returnId: string,
    payload: UpdateOrderReturnStatusRequest,
  ): Promise<OrderReturnResponse> {
    const { data } = await apiClient.patch<OrderReturnResponse>(
      `/api/v1/tenants/${tenantId}/orders/returns/${returnId}/status`,
      payload,
    );
    return data;
  },

  async getCart(slug: string): Promise<CartResponse> {
    const { data } = await apiClient.get<CartResponse>(
      `/api/v1/storefront/${slug}/cart`,
      { headers: cartHeaders(slug) },
    );
    return data;
  },

  async addCartItem(
    slug: string,
    payload: { productId: string; quantity: number; variantId?: string | null },
  ): Promise<CartResponse> {
    const { data } = await apiClient.post<CartResponse>(
      `/api/v1/storefront/${slug}/cart/items`,
      payload,
      { headers: cartHeaders(slug) },
    );
    return data;
  },

  async updateCartItem(
    slug: string,
    productId: string,
    quantity: number,
    variantId?: string | null,
  ): Promise<CartResponse> {
    const { data } = await apiClient.put<CartResponse>(
      `/api/v1/storefront/${slug}/cart/items/${productId}`,
      { quantity, variantId: variantId ?? null },
      { headers: cartHeaders(slug) },
    );
    return data;
  },

  async removeCartItem(
    slug: string,
    productId: string,
    variantId?: string | null,
  ): Promise<CartResponse> {
    const { data } = await apiClient.delete<CartResponse>(
      `/api/v1/storefront/${slug}/cart/items/${productId}`,
      {
        headers: cartHeaders(slug),
        params: variantId ? { variantId } : undefined,
      },
    );
    return data;
  },

  async checkout(
    slug: string,
    payload: {
      customerName: string;
      customerPhone: string;
      customerEmail: string | null;
      shippingAddress: string;
      notes: string | null;
      paymentMethod: PaymentMethodValue;
      couponCode?: string | null;
      shippingMethodId?: string | null;
    },
    idempotencyKey?: string,
  ): Promise<OrderResponse> {
    const customerToken = useCustomerAuthStore.getState().bySlug[slug]?.sessionToken;
    const headers: Record<string, string> = {
      ...cartHeaders(slug),
      'Idempotency-Key': idempotencyKey ?? crypto.randomUUID(),
      ...(customerToken ? { 'X-Customer-Session': customerToken } : {}),
    };
    const { data } = await apiClient.post<OrderResponse>(
      `/api/v1/storefront/${slug}/cart/checkout`,
      payload,
      { headers },
    );
    return data;
  },

  async getStorefrontOrder(
    slug: string,
    orderNumber: string,
    phone: string,
  ): Promise<OrderResponse> {
    const { data } = await apiClient.get<OrderResponse>(
      `/api/v1/storefront/${slug}/orders/${encodeURIComponent(orderNumber)}`,
      { params: { phone } },
    );
    return data;
  },
};
