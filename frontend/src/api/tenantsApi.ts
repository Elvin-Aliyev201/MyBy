import { apiClient } from '@/lib/api';
import type { TenantResponse, TenantStatusValue } from '@/types/api';

export const tenantsApi = {
  async getMyTenants(): Promise<TenantResponse[]> {
    const { data } = await apiClient.get<TenantResponse[]>('/api/v1/tenants/mine');
    return data;
  },

  async createTenant(payload: { slug: string; name: string }): Promise<TenantResponse> {
    const { data } = await apiClient.post<TenantResponse>('/api/v1/tenants', payload);
    return data;
  },

  async updateTenant(
    tenantId: string,
    payload: {
      name: string;
      logoUrl?: string | null;
      faviconUrl?: string | null;
    },
  ): Promise<TenantResponse> {
    const { data } = await apiClient.put<TenantResponse>(
      `/api/v1/tenants/${tenantId}`,
      payload,
    );
    return data;
  },

  async uploadMedia(
    tenantId: string,
    file: File,
  ): Promise<{ url: string; fileName: string; sizeBytes: number; contentType: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<{
      url: string;
      fileName: string;
      sizeBytes: number;
      contentType: string;
    }>(`/api/v1/tenants/${tenantId}/media`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },

  async changeStatus(
    tenantId: string,
    status: TenantStatusValue,
  ): Promise<TenantResponse> {
    const { data } = await apiClient.patch<TenantResponse>(
      `/api/v1/tenants/${tenantId}/status`,
      { status },
    );
    return data;
  },
};
