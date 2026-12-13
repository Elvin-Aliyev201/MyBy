import { apiClient } from '@/lib/api';
import type { ProductVariantResponse } from '@/types/api';

export interface ProductVariantPayload {
  sku: string;
  name: string;
  options?: Record<string, string>;
  price: number;
  compareAtPrice?: number | null;
  stockQuantity: number;
  isActive?: boolean;
  sortOrder?: number;
}

export const variantsApi = {
  async getAdminVariants(
    tenantId: string,
    productId: string,
  ): Promise<ProductVariantResponse[]> {
    const { data } = await apiClient.get<ProductVariantResponse[]>(
      `/api/v1/tenants/${tenantId}/products/${productId}/variants`,
    );
    return data;
  },

  async createVariant(
    tenantId: string,
    productId: string,
    payload: ProductVariantPayload,
  ): Promise<ProductVariantResponse> {
    const { data } = await apiClient.post<ProductVariantResponse>(
      `/api/v1/tenants/${tenantId}/products/${productId}/variants`,
      payload,
    );
    return data;
  },

  async updateVariant(
    tenantId: string,
    productId: string,
    variantId: string,
    payload: ProductVariantPayload,
  ): Promise<ProductVariantResponse> {
    const { data } = await apiClient.put<ProductVariantResponse>(
      `/api/v1/tenants/${tenantId}/products/${productId}/variants/${variantId}`,
      payload,
    );
    return data;
  },

  async deleteVariant(
    tenantId: string,
    productId: string,
    variantId: string,
  ): Promise<void> {
    await apiClient.delete(
      `/api/v1/tenants/${tenantId}/products/${productId}/variants/${variantId}`,
    );
  },

  async getStorefrontVariants(
    slug: string,
    productSlug: string,
  ): Promise<ProductVariantResponse[]> {
    const { data } = await apiClient.get<ProductVariantResponse[]>(
      `/api/v1/storefront/${slug}/products/${productSlug}/variants`,
    );
    return data;
  },
};
