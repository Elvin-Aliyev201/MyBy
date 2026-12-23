import { apiClient } from '@/lib/api';
import type {
  AnalyticsRangeKey,
  StoreAnalyticsOverviewResponse,
} from '@/types/analytics';

export const analyticsApi = {
  async getStoreOverview(
    tenantId: string,
    range: AnalyticsRangeKey,
  ): Promise<StoreAnalyticsOverviewResponse> {
    const { data } = await apiClient.get<StoreAnalyticsOverviewResponse>(
      `/api/v1/tenants/${tenantId}/analytics/overview`,
      { params: { range } },
    );
    return data;
  },

  async downloadCsvExport(
    tenantId: string,
    range: AnalyticsRangeKey,
  ): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      `/api/v1/tenants/${tenantId}/analytics/export-csv`,
      {
        params: { range },
        responseType: 'blob',
      },
    );
    return data;
  },
};
