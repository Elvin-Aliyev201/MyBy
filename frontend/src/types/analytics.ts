export type AnalyticsRangeKey = '7d' | '30d' | '90d' | 'ytd' | 'all';

export interface AnalyticsTimePoint {
  bucketStartUtc: string;
  label: string;
  revenue: number;
  completedRevenue: number;
  ordersCount: number;
  unitsSold: number;
}

export interface AnalyticsStatusBreakdownItem {
  status: string;
  count: number;
  revenue: number;
  sharePct: number;
}

export interface AnalyticsPaymentBreakdownItem {
  paymentMethod: string;
  count: number;
  revenue: number;
  sharePct: number;
}

export interface AnalyticsCouponPerformanceItem {
  couponCode: string;
  ordersCount: number;
  discountTotal: number;
  revenueTotal: number;
}

export interface AnalyticsTopProductItem {
  productId: string;
  title: string;
  sku: string;
  unitsSold: number;
  revenue: number;
  revenueSharePct: number;
  currentStock: number;
}

export interface AnalyticsCategoryPerformanceItem {
  categoryId: string;
  categoryName: string;
  unitsSold: number;
  revenue: number;
  revenueSharePct: number;
}

export interface AnalyticsInventoryHealth {
  totalProducts: number;
  activeProducts: number;
  draftProducts: number;
  archivedProducts: number;
  outOfStockCount: number;
  lowStockCount: number;
  totalInventoryUnits: number;
  totalInventoryValue: number;
  approvedReviewsCount: number;
  pendingReviewsCount: number;
  averageRating: number;
}

export interface AnalyticsLowStockItem {
  productId: string;
  title: string;
  sku: string;
  categoryName: string;
  price: number;
  stockQuantity: number;
  status: string;
}

export interface AnalyticsRecentOrderItem {
  orderId: string;
  orderNumber: string;
  customerName: string;
  status: string;
  paymentMethod: string;
  totalAmount: number;
  currency: string;
  itemCount: number;
  createdAtUtc: string;
}

export interface StoreAnalyticsOverviewResponse {
  tenantId: string;
  range: string;
  fromUtc: string;
  toUtc: string;
  currency: string;
  grossRevenue: number;
  revenueChangePct: number | null;
  completedRevenue: number;
  cancelledRevenue: number;
  netSubtotal: number;
  totalDiscounts: number;
  shippingRevenue: number;
  totalOrders: number;
  ordersChangePct: number | null;
  averageOrderValue: number;
  aovChangePct: number | null;
  activeCartsCount: number;
  convertedCartsCount: number;
  abandonedCartsCount: number;
  cartConversionRatePct: number;
  registeredCustomersTotal: number;
  periodUniqueCustomers: number;
  repeatCustomersCount: number;
  repeatCustomerRatePct: number;
  revenueTrend: AnalyticsTimePoint[];
  statusBreakdown: AnalyticsStatusBreakdownItem[];
  paymentMethods: AnalyticsPaymentBreakdownItem[];
  topCoupons: AnalyticsCouponPerformanceItem[];
  topProducts: AnalyticsTopProductItem[];
  categoryPerformance: AnalyticsCategoryPerformanceItem[];
  inventory: AnalyticsInventoryHealth;
  lowStockProducts: AnalyticsLowStockItem[];
  recentOrders: AnalyticsRecentOrderItem[];
}
