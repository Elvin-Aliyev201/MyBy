import {
  CouponDiscountType,
  ProductStatus,
  type CouponDiscountTypeValue,
  type OrderResponse,
  type ProductStatusValue,
} from './api';

export { CouponDiscountType, ProductStatus };

export type BulkProductActionType =
  | 'SetStatus'
  | 'AdjustPricePercent'
  | 'SetCategory'
  | 'SetStock'
  | 'AdjustStockDelta';

export interface BulkProductActionRequest {
  productIds: string[];
  action: BulkProductActionType;
  status?: ProductStatusValue | null;
  percent?: number | null;
  categoryId?: string | null;
  stockQuantity?: number | null;
  stockDelta?: number | null;
}

export interface BulkProductActionResponse {
  updatedCount: number;
  updatedIds: string[];
}

export interface ProductCsvImportRequest {
  csvContent: string;
  updateExistingBySku: boolean;
}

export interface ProductCsvImportResponse {
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: string[];
}

export interface AdminCustomerSummaryExtended {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  defaultAddress: string | null;
  ordersCount: number;
  totalSpent: number;
  tags: string[];
  lastOrderAtUtc: string | null;
  createdAtUtc: string;
}

export interface AdminCustomerDetailResponse {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  defaultAddress: string | null;
  tags: string[];
  adminNotes: string | null;
  ordersCount: number;
  completedOrdersCount: number;
  cancelledOrdersCount: number;
  totalSpent: number;
  averageOrderValue: number;
  lastOrderAtUtc: string | null;
  createdAtUtc: string;
  orders: OrderResponse[];
}

export interface UpdateCustomerCrmRequest {
  tags: string[];
  adminNotes: string | null;
}

export interface AbandonedCartItemSummary {
  productId: string;
  productTitle: string;
  sku: string;
  variantName: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface AbandonedCartSummaryItem {
  cartId: string;
  status: string;
  itemsCount: number;
  totalAmount: number;
  currency: string;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  expiresAtUtc: string;
  items: AbandonedCartItemSummary[];
}

export interface AbandonedCartsPagedResponse {
  items: AbandonedCartSummaryItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  totalAbandonedValue: number;
  abandonedCount: number;
  activeCount: number;
}

export interface CampaignResponse {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  badgeText: string | null;
  discountType: CouponDiscountTypeValue;
  discountValue: number;
  minOrderAmount: number | null;
  startsAtUtc: string;
  endsAtUtc: string;
  isFlashSale: boolean;
  isActive: boolean;
  priority: number;
  appliedOrdersCount: number;
  totalDiscountGiven: number;
  isCurrentlyLive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface UpsertCampaignRequest {
  name: string;
  description: string | null;
  badgeText: string | null;
  discountType: CouponDiscountTypeValue;
  discountValue: number;
  minOrderAmount: number | null;
  startsAtUtc: string;
  endsAtUtc: string;
  isFlashSale: boolean;
  isActive: boolean;
  priority: number;
}
