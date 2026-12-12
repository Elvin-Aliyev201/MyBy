import { apiClient } from '@/lib/api';
import type {
  CategoryResponse,
  DiscoveryLayoutResponse,
  DiscoveryProductResponse,
  DiscoverySearchRequest,
  DiscoverySearchResponse,
  StorefrontConfigResponse,
} from '@/types/api';

export const storefrontApi = {
  async getConfig(slug: string): Promise<StorefrontConfigResponse> {
    const { data } = await apiClient.get<StorefrontConfigResponse>(
      `/api/v1/storefront/${slug}/config`,
    );
    return data;
  },

  async getCategories(slug: string): Promise<CategoryResponse[]> {
    const { data } = await apiClient.get<CategoryResponse[]>(
      `/api/v1/storefront/${slug}/categories`,
    );
    return data;
  },

  async getProductBySlug(
    slug: string,
    productSlug: string,
  ): Promise<DiscoveryProductResponse> {
    const { data } = await apiClient.get<DiscoveryProductResponse>(
      `/api/v1/storefront/${slug}/products/${productSlug}`,
    );
    return data;
  },

  async getDiscoveryLayout(
    slug: string,
    categorySlug?: string | null,
  ): Promise<DiscoveryLayoutResponse> {
    const { data } = await apiClient.get<DiscoveryLayoutResponse>(
      `/api/v1/storefront/${slug}/discovery/layout`,
      { params: categorySlug ? { categorySlug } : undefined },
    );
    return data;
  },

  async searchDiscovery(
    slug: string,
    payload: DiscoverySearchRequest,
  ): Promise<DiscoverySearchResponse> {
    const { data } = await apiClient.post<DiscoverySearchResponse>(
      `/api/v1/storefront/${slug}/discovery/search`,
      payload,
    );
    return data;
  },
};
