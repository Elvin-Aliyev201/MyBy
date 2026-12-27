import { apiClient } from '@/lib/api';
import type {
  LayoutSlotResponse,
  StoreConfigDocument,
  StoreConfigVersionResponse,
} from '@/types/api';

export interface ConfigDiffEntry {
  section: string;
  path: string;
  changeType: 'Added' | 'Removed' | 'Modified';
  oldValue: string | null;
  newValue: string | null;
}

export interface ConfigVersionDiffResponse {
  fromVersionId: string;
  fromVersionNumber: number;
  toVersionId: string;
  toVersionNumber: number;
  changes: ConfigDiffEntry[];
}

export const configApi = {
  async getLayoutSlots(): Promise<LayoutSlotResponse[]> {
    const { data } = await apiClient.get<LayoutSlotResponse[]>('/api/v1/layout-slots');
    return data;
  },

  async getVersions(tenantId: string): Promise<StoreConfigVersionResponse[]> {
    const { data } = await apiClient.get<StoreConfigVersionResponse[]>(
      `/api/v1/tenants/${tenantId}/configs`,
    );
    return data;
  },

  async getActiveConfig(tenantId: string): Promise<StoreConfigVersionResponse> {
    const { data } = await apiClient.get<StoreConfigVersionResponse>(
      `/api/v1/tenants/${tenantId}/configs/active`,
    );
    return data;
  },

  async upsertDraft(
    tenantId: string,
    config: StoreConfigDocument,
  ): Promise<StoreConfigVersionResponse> {
    const { data } = await apiClient.post<StoreConfigVersionResponse>(
      `/api/v1/tenants/${tenantId}/configs`,
      { config },
    );
    return data;
  },

  async validateVersion(
    tenantId: string,
    versionId: string,
  ): Promise<StoreConfigVersionResponse> {
    const { data } = await apiClient.post<StoreConfigVersionResponse>(
      `/api/v1/tenants/${tenantId}/configs/${versionId}/validate`,
    );
    return data;
  },

  async publishVersion(
    tenantId: string,
    versionId: string,
  ): Promise<StoreConfigVersionResponse> {
    const { data } = await apiClient.post<StoreConfigVersionResponse>(
      `/api/v1/tenants/${tenantId}/configs/${versionId}/publish`,
    );
    return data;
  },

  async cloneVersion(
    tenantId: string,
    versionId: string,
  ): Promise<StoreConfigVersionResponse> {
    const { data } = await apiClient.post<StoreConfigVersionResponse>(
      `/api/v1/tenants/${tenantId}/configs/${versionId}/clone`,
    );
    return data;
  },

  async diffVersions(
    tenantId: string,
    fromVersionId: string,
    toVersionId: string,
  ): Promise<ConfigVersionDiffResponse> {
    const { data } = await apiClient.get<ConfigVersionDiffResponse>(
      `/api/v1/tenants/${tenantId}/configs/${fromVersionId}/diff/${toVersionId}`,
    );
    return data;
  },
};
