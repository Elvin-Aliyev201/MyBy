import { apiClient } from '@/lib/api';
import type {
  AbandonedCartsPagedResponse,
  AdminCustomerDetailResponse,
  BulkProductActionRequest,
  BulkProductActionResponse,
  CampaignResponse,
  ProductCsvImportRequest,
  ProductCsvImportResponse,
  UpdateCustomerCrmRequest,
  UpsertCampaignRequest,
} from '@/types/growth';

export const growthApi = {
  async bulkProductAction(
    tenantId: string,
    payload: BulkProductActionRequest,
  ): Promise<BulkProductActionResponse> {
    const { data } = await apiClient.post<BulkProductActionResponse>(
      `/api/v1/tenants/${tenantId}/products/bulk-action`,
      payload,
    );
    return data;
  },

  async exportProductsCsv(tenantId: string): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      `/api/v1/tenants/${tenantId}/products/export-csv`,
      { responseType: 'blob' },
    );
    return data;
  },

  async importProductsCsv(
    tenantId: string,
    payload: ProductCsvImportRequest,
  ): Promise<ProductCsvImportResponse> {
    const { data } = await apiClient.post<ProductCsvImportResponse>(
      `/api/v1/tenants/${tenantId}/products/import-csv`,
      payload,
    );
    return data;
  },

  async getCustomerDetail(
    tenantId: string,
    customerId: string,
  ): Promise<AdminCustomerDetailResponse> {
    const { data } = await apiClient.get<AdminCustomerDetailResponse>(
      `/api/v1/tenants/${tenantId}/customers/${customerId}`,
    );
    return data;
  },

  async updateCustomerCrm(
    tenantId: string,
    customerId: string,
    payload: UpdateCustomerCrmRequest,
  ): Promise<AdminCustomerDetailResponse> {
    const { data } = await apiClient.put<AdminCustomerDetailResponse>(
      `/api/v1/tenants/${tenantId}/customers/${customerId}/crm`,
      payload,
    );
    return data;
  },

  async getAbandonedCarts(
    tenantId: string,
    params?: {
      includeActive?: boolean;
      page?: number;
      pageSize?: number;
    },
  ): Promise<AbandonedCartsPagedResponse> {
    const { data } = await apiClient.get<AbandonedCartsPagedResponse>(
      `/api/v1/tenants/${tenantId}/carts/abandoned`,
      { params },
    );
    return data;
  },

  async getCampaigns(tenantId: string): Promise<CampaignResponse[]> {
    const { data } = await apiClient.get<CampaignResponse[]>(
      `/api/v1/tenants/${tenantId}/campaigns`,
    );
    return data;
  },

  async createCampaign(
    tenantId: string,
    payload: UpsertCampaignRequest,
  ): Promise<CampaignResponse> {
    const { data } = await apiClient.post<CampaignResponse>(
      `/api/v1/tenants/${tenantId}/campaigns`,
      payload,
    );
    return data;
  },

  async updateCampaign(
    tenantId: string,
    campaignId: string,
    payload: UpsertCampaignRequest,
  ): Promise<CampaignResponse> {
    const { data } = await apiClient.put<CampaignResponse>(
      `/api/v1/tenants/${tenantId}/campaigns/${campaignId}`,
      payload,
    );
    return data;
  },

  async setCampaignActive(
    tenantId: string,
    campaignId: string,
    isActive: boolean,
  ): Promise<CampaignResponse> {
    const { data } = await apiClient.patch<CampaignResponse>(
      `/api/v1/tenants/${tenantId}/campaigns/${campaignId}/active`,
      { isActive },
    );
    return data;
  },

  async deleteCampaign(tenantId: string, campaignId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/campaigns/${campaignId}`);
  },

  async getStorefrontActiveCampaigns(slug: string): Promise<CampaignResponse[]> {
    const { data } = await apiClient.get<CampaignResponse[]>(
      `/api/v1/storefront/${slug}/campaigns/active`,
    );
    return data;
  },
};
