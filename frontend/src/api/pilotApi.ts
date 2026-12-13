import { apiClient } from '@/lib/api';

export interface PilotFunnelMetrics {
  totalStores: number;
  configuredStores: number;
  publishedStores: number;
  totalCategories: number;
  totalProducts: number;
  activeProducts: number;
}

export interface PilotConfigurabilityMetrics {
  totalCustomAttributes: number;
  totalCustomFilters: number;
  totalCustomSearches: number;
  uniqueActiveSlots: string[];
  distinctPlacementProfiles: number;
  validationAttempts: number;
  validationFailures: number;
}

export interface PilotCommerceAndPerformanceMetrics {
  totalOrders: number;
  completedOrConfirmedOrders: number;
  totalRevenue: number;
  discoveryRequestCount: number;
  discoverySearchCount: number;
  discoveryP50Ms: number;
  discoveryP95Ms: number;
  discoveryAvgMs: number;
  p95TargetMs: number;
  p95GatePassed: boolean;
}

export interface PilotStoreMetricItem {
  tenantId: string;
  name: string;
  slug: string;
  hasPublishedConfig: boolean;
  publishedVersionNumber: number | null;
  activeSlots: string[];
  customAttributesCount: number;
  customFiltersCount: number;
  customSearchesCount: number;
  activeProductsCount: number;
  ordersCount: number;
  revenue: number;
}

export interface PilotMetricsResponse {
  funnel: PilotFunnelMetrics;
  configurability: PilotConfigurabilityMetrics;
  commerceAndPerformance: PilotCommerceAndPerformanceMetrics;
  stores: PilotStoreMetricItem[];
}

export const pilotApi = {
  async getMetrics(): Promise<PilotMetricsResponse> {
    const { data } = await apiClient.get<PilotMetricsResponse>('/api/v1/pilot/metrics');
    return data;
  },
};
