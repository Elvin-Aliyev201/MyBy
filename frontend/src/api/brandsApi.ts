import { apiClient } from '@/lib/api';
import type { BrandResponse } from '@/types/api';

export const brandsApi = {
  async getAdminBrands(tenantId: string): Promise<BrandResponse[]> {
    const { data } = await apiClient.get<BrandResponse[]>(
      `/api/v1/tenants/${tenantId}/brands`,
    );
    return data;
  },

  async createBrand(
    tenantId: string,
    payload: {
      name: string;
      slug: string;
      logoUrl?: string | null;
      sortOrder: number;
      isActive?: boolean;
    },
  ): Promise<BrandResponse> {
    const { data } = await apiClient.post<BrandResponse>(
      `/api/v1/tenants/${tenantId}/brands`,
      payload,
    );
    return data;
  },

  async updateBrand(
    tenantId: string,
    brandId: string,
    payload: {
      name: string;
      slug: string;
      logoUrl?: string | null;
      sortOrder: number;
      isActive: boolean;
    },
  ): Promise<BrandResponse> {
    const { data } = await apiClient.put<BrandResponse>(
      `/api/v1/tenants/${tenantId}/brands/${brandId}`,
      payload,
    );
    return data;
  },

  async deleteBrand(tenantId: string, brandId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/brands/${brandId}`);
  },

  async getStorefrontBrands(slug: string): Promise<BrandResponse[]> {
    const { data } = await apiClient.get<BrandResponse[]>(
      `/api/v1/storefront/${slug}/brands`,
    );
    return data;
  },
};
