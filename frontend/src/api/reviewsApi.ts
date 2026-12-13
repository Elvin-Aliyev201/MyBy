import { apiClient } from '@/lib/api';
import type { ProductReviewResponse, ProductReviewsSummaryResponse } from '@/types/api';

export const reviewsApi = {
  async getStorefrontReviews(
    slug: string,
    productSlug: string,
  ): Promise<ProductReviewsSummaryResponse> {
    const { data } = await apiClient.get<ProductReviewsSummaryResponse>(
      `/api/v1/storefront/${slug}/products/${productSlug}/reviews`,
    );
    return data;
  },

  async submitStorefrontReview(
    slug: string,
    productSlug: string,
    payload: {
      authorName: string;
      rating: number;
      title: string;
      comment: string;
    },
  ): Promise<ProductReviewResponse> {
    const { data } = await apiClient.post<ProductReviewResponse>(
      `/api/v1/storefront/${slug}/products/${productSlug}/reviews`,
      payload,
    );
    return data;
  },

  async getAdminReviews(tenantId: string): Promise<ProductReviewResponse[]> {
    const { data } = await apiClient.get<ProductReviewResponse[]>(
      `/api/v1/tenants/${tenantId}/reviews`,
    );
    return data;
  },

  async setReviewApproval(
    tenantId: string,
    reviewId: string,
    isApproved: boolean,
  ): Promise<ProductReviewResponse> {
    const { data } = await apiClient.patch<ProductReviewResponse>(
      `/api/v1/tenants/${tenantId}/reviews/${reviewId}/approval`,
      { isApproved },
    );
    return data;
  },

  async deleteReview(tenantId: string, reviewId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/reviews/${reviewId}`);
  },
};
