import { apiClient } from '@/lib/api';
import type {
  AdminCustomerSummaryResponse,
  StoreCustomerAuthResponse,
  StoreCustomerMeResponse,
} from '@/types/api';

function customerHeaders(sessionToken: string) {
  return {
    'X-Customer-Session': sessionToken,
  };
}

export const customersApi = {
  async registerCustomer(
    slug: string,
    payload: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      defaultAddress?: string | null;
    },
  ): Promise<StoreCustomerAuthResponse> {
    const { data } = await apiClient.post<StoreCustomerAuthResponse>(
      `/api/v1/storefront/${slug}/customers/register`,
      payload,
    );
    return data;
  },

  async loginCustomer(
    slug: string,
    payload: {
      email: string;
      password: string;
    },
  ): Promise<StoreCustomerAuthResponse> {
    const { data } = await apiClient.post<StoreCustomerAuthResponse>(
      `/api/v1/storefront/${slug}/customers/login`,
      payload,
    );
    return data;
  },

  async getCustomerMe(
    slug: string,
    sessionToken: string,
  ): Promise<StoreCustomerMeResponse> {
    const { data } = await apiClient.get<StoreCustomerMeResponse>(
      `/api/v1/storefront/${slug}/customers/me`,
      { headers: customerHeaders(sessionToken) },
    );
    return data;
  },

  async updateCustomerMe(
    slug: string,
    sessionToken: string,
    payload: {
      fullName: string;
      phone: string;
      defaultAddress?: string | null;
    },
  ): Promise<StoreCustomerMeResponse> {
    const { data } = await apiClient.put<StoreCustomerMeResponse>(
      `/api/v1/storefront/${slug}/customers/me`,
      payload,
      { headers: customerHeaders(sessionToken) },
    );
    return data;
  },

  async getAdminCustomers(tenantId: string): Promise<AdminCustomerSummaryResponse[]> {
    const { data } = await apiClient.get<AdminCustomerSummaryResponse[]>(
      `/api/v1/tenants/${tenantId}/customers`,
    );
    return data;
  },

  async deleteCustomer(tenantId: string, customerId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/customers/${customerId}`);
  },

  async logoutCustomer(slug: string, sessionToken: string): Promise<void> {
    await apiClient.post(
      `/api/v1/storefront/${slug}/customers/logout`,
      null,
      { headers: customerHeaders(sessionToken) },
    );
  },
};
