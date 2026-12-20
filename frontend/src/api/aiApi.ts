import { apiClient } from '@/lib/api';

export interface AiHealthResponse {
  status: string;
  provider: string;
  model?: string | null;
  latencyMs?: number | null;
}

export interface AiAskPlatformResponse {
  status: string;
  assistantMessage: string;
  tokensUsed?: number | null;
  latencyMs?: number | null;
}

export interface AiSessionSummaryResponse {
  id: string;
  tenantId: string;
  title: string;
  status: string;
  appliedConfigVersionId?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface AiMessageResponse {
  id: string;
  role: string;
  content: string;
  status?: string | null;
  language?: string | null;
  createdAtUtc: string;
}

export interface AiRunResponse {
  id: string;
  status: string;
  language?: string | null;
  repairAttempts: number;
  tokensUsed: number;
  latencyMs: number;
  validationErrorsJson?: string | null;
  createdAtUtc: string;
}

export interface AiSessionDetailResponse {
  id: string;
  tenantId: string;
  title: string;
  status: string;
  latestPlanJson?: string | null;
  latestCatalogBlueprintJson?: string | null;
  latestDiffSummaryJson?: string | null;
  appliedConfigVersionId?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
  messages: AiMessageResponse[];
  runs: AiRunResponse[];
}

export interface AiSendMessageRequest {
  prompt: string;
  preferredLocale?: string | null;
}

export interface AiSendMessageResponse {
  sessionId: string;
  messageId: string;
  status: string;
  language: string;
  assistantReply: string;
  latestPlanJson?: string | null;
  latestCatalogBlueprintJson?: string | null;
  latestDiffSummaryJson?: string | null;
  validationErrors: string[];
  repairAttempts: number;
  tokensUsed: number;
  latencyMs: number;
}

export interface AiApplyPlanRequest {
  publish: boolean;
  seedDemoCatalog: boolean;
}

export interface AiApplyPlanResponse {
  sessionId: string;
  configVersionId: string;
  versionNumber: number;
  published: boolean;
  createdCategoriesCount: number;
  createdBrandsCount: number;
  createdProductsCount: number;
}

export const aiApi = {
  async getPlatformHealth(): Promise<AiHealthResponse> {
    const { data } = await apiClient.get<AiHealthResponse>('/api/v1/ai/health');
    return data;
  },

  async askPlatform(payload: {
    prompt: string;
    preferredLocale?: string | null;
  }): Promise<AiAskPlatformResponse> {
    const { data } = await apiClient.post<AiAskPlatformResponse>(
      '/api/v1/ai/ask',
      payload,
    );
    return data;
  },

  async getHealth(tenantId: string): Promise<AiHealthResponse> {
    const { data } = await apiClient.get<AiHealthResponse>(
      `/api/v1/tenants/${tenantId}/ai/health`,
    );
    return data;
  },

  async getSessions(tenantId: string): Promise<AiSessionSummaryResponse[]> {
    const { data } = await apiClient.get<AiSessionSummaryResponse[]>(
      `/api/v1/tenants/${tenantId}/ai/sessions`,
    );
    return data;
  },

  async createSession(
    tenantId: string,
    title?: string | null,
  ): Promise<AiSessionSummaryResponse> {
    const { data } = await apiClient.post<AiSessionSummaryResponse>(
      `/api/v1/tenants/${tenantId}/ai/sessions`,
      { title: title ?? null },
    );
    return data;
  },

  async getSessionDetail(
    tenantId: string,
    sessionId: string,
  ): Promise<AiSessionDetailResponse> {
    const { data } = await apiClient.get<AiSessionDetailResponse>(
      `/api/v1/tenants/${tenantId}/ai/sessions/${sessionId}`,
    );
    return data;
  },

  async sendMessage(
    tenantId: string,
    sessionId: string,
    payload: AiSendMessageRequest,
  ): Promise<AiSendMessageResponse> {
    const { data } = await apiClient.post<AiSendMessageResponse>(
      `/api/v1/tenants/${tenantId}/ai/sessions/${sessionId}/messages`,
      payload,
    );
    return data;
  },

  async applyPlan(
    tenantId: string,
    sessionId: string,
    payload: AiApplyPlanRequest,
  ): Promise<AiApplyPlanResponse> {
    const { data } = await apiClient.post<AiApplyPlanResponse>(
      `/api/v1/tenants/${tenantId}/ai/sessions/${sessionId}/apply`,
      payload,
    );
    return data;
  },
};
