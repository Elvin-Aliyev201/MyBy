import { apiClient } from '@/lib/api';
import type {
  CouponDiscountTypeValue,
  CouponResponse,
  CouponValidationResponse,
} from '@/types/api';

export const couponsApi = {
  async getAdminCoupons(tenantId: string): Promise<CouponResponse[]> {
    const { data } = await apiClient.get<CouponResponse[]>(
      `/api/v1/tenants/${tenantId}/coupons`,
    );
    return data;
  },

  async createCoupon(
    tenantId: string,
    payload: {
      code: string;
      discountType: CouponDiscountTypeValue;
      discountValue: number;
      minOrderAmount?: number | null;
      maxUsageCount?: number | null;
      expiresAtUtc?: string | null;
      isActive?: boolean;
    },
  ): Promise<CouponResponse> {
    const { data } = await apiClient.post<CouponResponse>(
      `/api/v1/tenants/${tenantId}/coupons`,
      payload,
    );
    return data;
  },

  async setCouponActive(
    tenantId: string,
    couponId: string,
    isActive: boolean,
  ): Promise<CouponResponse> {
    const { data } = await apiClient.patch<CouponResponse>(
      `/api/v1/tenants/${tenantId}/coupons/${couponId}/active`,
      { isActive },
    );
    return data;
  },

  async deleteCoupon(tenantId: string, couponId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/coupons/${couponId}`);
  },

  async validateStorefrontCoupon(
    slug: string,
    payload: {
      code: string;
      subtotal: number;
    },
  ): Promise<CouponValidationResponse> {
    const { data } = await apiClient.post<CouponValidationResponse>(
      `/api/v1/storefront/${slug}/coupons/validate`,
      payload,
    );
    return data;
  },
};
