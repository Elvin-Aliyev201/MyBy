import { apiClient } from '@/lib/api';
import type {
  AddTenantMemberRequest,
  PagedAuditLogsResponse,
  TenantAccessResponse,
  TenantMemberResponse,
  UpdateTenantMemberRequest,
} from '@/types/api';

export const teamApi = {
  async getMyAccess(tenantId: string): Promise<TenantAccessResponse> {
    const res = await apiClient.get<TenantAccessResponse>(
      `/api/v1/tenants/${tenantId}/my-access`,
    );
    return res.data;
  },

  async getMembers(tenantId: string): Promise<TenantMemberResponse[]> {
    const res = await apiClient.get<TenantMemberResponse[]>(
      `/api/v1/tenants/${tenantId}/team`,
    );
    return res.data;
  },

  async addMember(
    tenantId: string,
    payload: AddTenantMemberRequest,
  ): Promise<TenantMemberResponse> {
    const res = await apiClient.post<TenantMemberResponse>(
      `/api/v1/tenants/${tenantId}/team`,
      payload,
    );
    return res.data;
  },

  async updateMember(
    tenantId: string,
    memberId: string,
    payload: UpdateTenantMemberRequest,
  ): Promise<TenantMemberResponse> {
    const res = await apiClient.put<TenantMemberResponse>(
      `/api/v1/tenants/${tenantId}/team/${memberId}`,
      payload,
    );
    return res.data;
  },

  async removeMember(tenantId: string, memberId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/team/${memberId}`);
  },

  async getAuditLogs(
    tenantId: string,
    params?: { page?: number; pageSize?: number; action?: string },
  ): Promise<PagedAuditLogsResponse> {
    const res = await apiClient.get<PagedAuditLogsResponse>(
      `/api/v1/tenants/${tenantId}/audit-logs`,
      { params },
    );
    return res.data;
  },
};
