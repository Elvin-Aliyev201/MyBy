import { apiClient } from '@/lib/api';
import type {
  AttributeDefinitionResponse,
  AttributeOptionDto,
  CatalogAttributeDataTypeValue,
  CatalogPagedResponse,
  CategoryResponse,
  ProductAttributeInput,
  ProductResponse,
  ProductStatusValue,
  RangeBoundsDto,
  UploadedMediaResponse,
} from '@/types/api';

export const catalogApi = {
  async getCategories(tenantId: string): Promise<CategoryResponse[]> {
    const { data } = await apiClient.get<CategoryResponse[]>(
      `/api/v1/tenants/${tenantId}/categories`,
    );
    return data;
  },

  async createCategory(
    tenantId: string,
    payload: {
      parentId: string | null;
      slug: string;
      displayName: string;
      sortOrder: number;
      isActive?: boolean;
    },
  ): Promise<CategoryResponse> {
    const { data } = await apiClient.post<CategoryResponse>(
      `/api/v1/tenants/${tenantId}/categories`,
      payload,
    );
    return data;
  },

  async updateCategory(
    tenantId: string,
    categoryId: string,
    payload: {
      parentId: string | null;
      slug: string;
      displayName: string;
      sortOrder: number;
      isActive: boolean;
    },
  ): Promise<CategoryResponse> {
    const { data } = await apiClient.put<CategoryResponse>(
      `/api/v1/tenants/${tenantId}/categories/${categoryId}`,
      payload,
    );
    return data;
  },

  async deleteCategory(tenantId: string, categoryId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/categories/${categoryId}`);
  },

  async getAttributes(tenantId: string): Promise<AttributeDefinitionResponse[]> {
    const { data } = await apiClient.get<AttributeDefinitionResponse[]>(
      `/api/v1/tenants/${tenantId}/attributes`,
    );
    return data;
  },

  async createAttribute(
    tenantId: string,
    payload: {
      key: string;
      displayName: string;
      dataType: CatalogAttributeDataTypeValue;
      unit: string | null;
      options: AttributeOptionDto[] | null;
      rangeBounds: RangeBoundsDto | null;
      categoryScope: string[] | null;
      isFilterable: boolean;
      isSearchable: boolean;
      isRequired: boolean;
    },
  ): Promise<AttributeDefinitionResponse> {
    const { data } = await apiClient.post<AttributeDefinitionResponse>(
      `/api/v1/tenants/${tenantId}/attributes`,
      payload,
    );
    return data;
  },

  async updateAttribute(
    tenantId: string,
    attributeId: string,
    payload: {
      displayName: string;
      dataType: CatalogAttributeDataTypeValue;
      unit: string | null;
      options: AttributeOptionDto[] | null;
      rangeBounds: RangeBoundsDto | null;
      categoryScope: string[] | null;
      isFilterable: boolean;
      isSearchable: boolean;
      isRequired: boolean;
    },
  ): Promise<AttributeDefinitionResponse> {
    const { data } = await apiClient.put<AttributeDefinitionResponse>(
      `/api/v1/tenants/${tenantId}/attributes/${attributeId}`,
      payload,
    );
    return data;
  },

  async deleteAttribute(tenantId: string, attributeId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/attributes/${attributeId}`);
  },

  async getProducts(
    tenantId: string,
    params?: {
      page?: number;
      pageSize?: number;
      categoryId?: string;
      status?: ProductStatusValue;
      search?: string;
    },
  ): Promise<CatalogPagedResponse<ProductResponse>> {
    const { data } = await apiClient.get<CatalogPagedResponse<ProductResponse>>(
      `/api/v1/tenants/${tenantId}/products`,
      { params },
    );
    return data;
  },

  async createProduct(
    tenantId: string,
    payload: {
      categoryId: string;
      sku: string;
      title: string;
      slug: string;
      description: string | null;
      price: number;
      compareAtPrice?: number | null;
      currency: string;
      stockQuantity: number;
      imageUrls: string[];
      attributes: ProductAttributeInput[];
      status?: ProductStatusValue;
    },
  ): Promise<ProductResponse> {
    const { data } = await apiClient.post<ProductResponse>(
      `/api/v1/tenants/${tenantId}/products`,
      payload,
    );
    return data;
  },

  async updateProduct(
    tenantId: string,
    productId: string,
    payload: {
      categoryId: string;
      sku: string;
      title: string;
      slug: string;
      description: string | null;
      price: number;
      compareAtPrice?: number | null;
      currency: string;
      stockQuantity: number;
      imageUrls: string[];
      attributes: ProductAttributeInput[];
    },
  ): Promise<ProductResponse> {
    const { data } = await apiClient.put<ProductResponse>(
      `/api/v1/tenants/${tenantId}/products/${productId}`,
      payload,
    );
    return data;
  },

  async deleteProduct(tenantId: string, productId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/products/${productId}`);
  },

  async changeProductStatus(
    tenantId: string,
    productId: string,
    status: ProductStatusValue,
  ): Promise<ProductResponse> {
    const { data } = await apiClient.patch<ProductResponse>(
      `/api/v1/tenants/${tenantId}/products/${productId}/status`,
      { status },
    );
    return data;
  },

  async uploadMedia(tenantId: string, file: File): Promise<UploadedMediaResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<UploadedMediaResponse>(
      `/api/v1/tenants/${tenantId}/media`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return data;
  },
};
