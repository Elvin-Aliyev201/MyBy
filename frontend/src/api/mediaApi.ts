import { apiClient } from '@/lib/api';
import type { UploadedMediaResponse } from '@/types/api';

export const mediaApi = {
  async uploadTenantMedia(tenantId: string, file: File): Promise<UploadedMediaResponse> {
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
