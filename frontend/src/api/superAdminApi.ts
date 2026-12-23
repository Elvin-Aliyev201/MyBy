import { apiClient } from '@/lib/api';

export interface PagedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CurrencyGmvDto {
  currency: string;
  grossVolume: number;
  ordersCount: number;
}

export interface DailyTrendPointDto {
  date: string;
  newUsers: number;
  newTenants: number;
  ordersCount: number;
}

export interface TopStoreMetricDto {
  tenantId: string;
  name: string;
  slug: string;
  status: string;
  productsCount: number;
  ordersCount: number;
  revenue: number;
  currency: string;
}

export interface PlatformOverviewResponse {
  totalTenants: number;
  activeTenants: number;
  suspendedTenants: number;
  publishedTenants: number;
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  superAdminUsers: number;
  totalProducts: number;
  totalOrders: number;
  gmvByCurrency: CurrencyGmvDto[];
  dailyTrend: DailyTrendPointDto[];
  topStores: TopStoreMetricDto[];
}

export interface PlatformTenantSummaryDto {
  tenantId: string;
  name: string;
  slug: string;
  status: string;
  isPublished: boolean;
  ownerUserId: string;
  ownerEmail: string;
  ownerFullName: string;
  productsCount: number;
  ordersCount: number;
  createdAtUtc: string;
}

export interface PlatformConfigVersionDto {
  versionId: string;
  versionNumber: number;
  status: string;
  publishedAtUtc: string | null;
  createdAtUtc: string;
}

export interface PlatformTenantDetailDto {
  tenantId: string;
  name: string;
  slug: string;
  status: string;
  activeConfigVersionId: string | null;
  ownerUserId: string;
  ownerEmail: string;
  ownerFullName: string;
  productsCount: number;
  categoriesCount: number;
  ordersCount: number;
  aiSessionsCount: number;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  configVersions: PlatformConfigVersionDto[];
}

export interface PlatformUserSummaryDto {
  userId: string;
  email: string;
  fullName: string;
  status: string;
  platformRole: string;
  ownedTenantsCount: number;
  createdAtUtc: string;
}

export interface PlatformAiSettingsDto {
  aiEnabled: boolean;
  dailyQuotaPerTenant: number;
  updatedAtUtc: string | null;
}

export interface TopAiStoreDto {
  tenantId: string;
  name: string;
  slug: string;
  sessionsCount: number;
  messagesCount: number;
  totalTokens: number;
}

export interface PlatformAiOverviewResponse {
  totalSessions: number;
  totalMessages: number;
  totalTokensUsed: number;
  averageLatencyMs: number;
  totalExecutionRuns: number;
  settings: PlatformAiSettingsDto;
  topStores: TopAiStoreDto[];
}

export interface ServiceHealthItemDto {
  name: string;
  status: string;
  latencyMs: number;
  detail: string | null;
}

export interface PlatformSystemHealthResponse {
  overallStatus: string;
  cacheProvider: string;
  checkedAtUtc: string;
  services: ServiceHealthItemDto[];
}

export interface CacheFlushResponse {
  flushedTenantsCount: number;
  scope: string;
  flushedAtUtc: string;
}

export interface PlatformAuditLogDto {
  id: string;
  actorUserId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string | null;
  reason: string | null;
  metadataJson: string | null;
  correlationId: string | null;
  createdAtUtc: string;
}

export const superAdminApi = {
  async getOverview(days = 30): Promise<PlatformOverviewResponse> {
    const { data } = await apiClient.get<PlatformOverviewResponse>(
      '/api/v1/superadmin/overview',
      { params: { days } },
    );
    return data;
  },

  async getTenants(params: {
    search?: string;
    status?: string;
    publishedOnly?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<PagedResponse<PlatformTenantSummaryDto>> {
    const { data } = await apiClient.get<PagedResponse<PlatformTenantSummaryDto>>(
      '/api/v1/superadmin/tenants',
      { params },
    );
    return data;
  },

  async getTenantDetail(tenantId: string): Promise<PlatformTenantDetailDto> {
    const { data } = await apiClient.get<PlatformTenantDetailDto>(
      `/api/v1/superadmin/tenants/${tenantId}`,
    );
    return data;
  },

  async suspendTenant(tenantId: string, reason: string): Promise<void> {
    await apiClient.post(`/api/v1/superadmin/tenants/${tenantId}/suspend`, { reason });
  },

  async activateTenant(tenantId: string, reason?: string): Promise<void> {
    await apiClient.post(`/api/v1/superadmin/tenants/${tenantId}/activate`, { reason });
  },

  async rollbackTenantConfig(tenantId: string, versionId: string, reason: string): Promise<void> {
    await apiClient.post(
      `/api/v1/superadmin/tenants/${tenantId}/config-versions/${versionId}/rollback`,
      { reason },
    );
  },

  async getUsers(params: {
    search?: string;
    status?: string;
    role?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PagedResponse<PlatformUserSummaryDto>> {
    const { data } = await apiClient.get<PagedResponse<PlatformUserSummaryDto>>(
      '/api/v1/superadmin/users',
      { params },
    );
    return data;
  },

  async suspendUser(userId: string, reason: string): Promise<void> {
    await apiClient.post(`/api/v1/superadmin/users/${userId}/suspend`, { reason });
  },

  async activateUser(userId: string, reason?: string): Promise<void> {
    await apiClient.post(`/api/v1/superadmin/users/${userId}/activate`, { reason });
  },

  async changeUserRole(userId: string, role: string, reason?: string): Promise<void> {
    await apiClient.put(`/api/v1/superadmin/users/${userId}/role`, { role, reason });
  },

  async getAiOverview(days = 30): Promise<PlatformAiOverviewResponse> {
    const { data } = await apiClient.get<PlatformAiOverviewResponse>(
      '/api/v1/superadmin/ai/overview',
      { params: { days } },
    );
    return data;
  },

  async updateAiSettings(payload: {
    aiEnabled: boolean;
    dailyQuotaPerTenant: number;
    reason?: string;
  }): Promise<PlatformAiSettingsDto> {
    const { data } = await apiClient.put<PlatformAiSettingsDto>(
      '/api/v1/superadmin/ai/settings',
      payload,
    );
    return data;
  },

  async getSystemHealth(): Promise<PlatformSystemHealthResponse> {
    const { data } = await apiClient.get<PlatformSystemHealthResponse>(
      '/api/v1/superadmin/system/health',
    );
    return data;
  },

  async flushCache(tenantId?: string): Promise<CacheFlushResponse> {
    const { data } = await apiClient.post<CacheFlushResponse>(
      '/api/v1/superadmin/system/cache/flush',
      tenantId ? { tenantId } : {},
    );
    return data;
  },

  async getAuditLogs(params: {
    action?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PagedResponse<PlatformAuditLogDto>> {
    const { data } = await apiClient.get<PagedResponse<PlatformAuditLogDto>>(
      '/api/v1/superadmin/audit-logs',
      { params },
    );
    return data;
  },
};
