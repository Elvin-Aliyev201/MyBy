import { apiClient } from '@/lib/api';
import type { Locale } from '@/i18n/types';
import { tr } from '@/i18n/useTranslation';

export type AiEnumValue = number | string;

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
  status: AiEnumValue;
  hasReadyPlan?: boolean;
  appliedConfigVersionId?: string | null;
  messageCount?: number;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
}

export interface AiMessageResponse {
  id: string;
  sessionId?: string;
  role: AiEnumValue;
  content: string;
  status?: AiEnumValue | null;
  language?: string | null;
  validationErrorsJson?: string | null;
  tokensUsed?: number | null;
  latencyMs?: number | null;
  createdAtUtc: string;
}

export interface AiRunResponse {
  id: string;
  sessionId?: string;
  tenantId?: string;
  mode?: AiEnumValue;
  status: AiEnumValue;
  language?: string | null;
  repairAttempts: number;
  appliedConfigVersionId?: string | null;
  createdCategoriesCount?: number;
  createdBrandsCount?: number;
  createdProductsCount?: number;
  tokensUsed?: number | null;
  latencyMs?: number | null;
  validationErrorsJson?: string | null;
  createdAtUtc: string;
}

export interface AiSessionDetailResponse {
  id: string;
  tenantId: string;
  title: string;
  status: AiEnumValue;
  latestPlanJson?: string | null;
  latestCatalogBlueprintJson?: string | null;
  latestDiffSummaryJson?: string | null;
  appliedConfigVersionId?: string | null;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
  messages: AiMessageResponse[];
  runs: AiRunResponse[];
}

export interface AiSendMessageRequest {
  prompt: string;
  preferredLocale?: string | null;
}

export interface AiSendMessageResponse {
  sessionId: string;
  mode?: AiEnumValue;
  status: AiEnumValue;
  repairAttempts: number;
  userMessage?: AiMessageResponse;
  assistantMessage?: AiMessageResponse;
  latestPlanJson?: string | null;
  latestCatalogBlueprintJson?: string | null;
  latestDiffSummaryJson?: string | null;
  validationErrors?: string[];
  messageId?: string;
  language?: string;
  assistantReply?: string;
  tokensUsed?: number;
  latencyMs?: number;
  autoApplied?: AiApplyPlanResponse | null;
}

export function isUserMessageRole(role: AiEnumValue | null | undefined): boolean {
  if (role === 1) return true;
  if (typeof role === 'string') return role.toLowerCase() === 'user' || role === '1';
  return false;
}

export function isRefusedStatus(status: AiEnumValue | null | undefined): boolean {
  if (status === 2) return true;
  if (typeof status === 'string') return status.toLowerCase() === 'refused' || status === '2';
  return false;
}

export function formatAiSessionStatus(
  status: AiEnumValue | null | undefined,
  locale: Locale,
): string {
  if (status === 2 || String(status).toLowerCase() === 'applied') {
    return tr(locale, 'Tətbiq edilib', 'Applied', 'Применено');
  }
  if (status === 3 || String(status).toLowerCase() === 'archived') {
    return tr(locale, 'Arxiv', 'Archived', 'Архив');
  }
  return tr(locale, 'Aktiv', 'Active', 'Активна');
}

export interface AiApplyPlanRequest {
  publish: boolean;
  seedDemoCatalog: boolean;
  newStoreName?: string | null;
}

export interface AiApplyPlanResponse {
  sessionId: string;
  configVersionId: string;
  versionNumber: number;
  published: boolean;
  createdCategoriesCount: number;
  createdBrandsCount: number;
  createdProductsCount: number;
  appliedTenantId?: string;
  appliedStoreSlug?: string | null;
}

export const aiApi = {
  async getPlatformHealth(): Promise<AiHealthResponse> {
    const { data } = await apiClient.get<AiHealthResponse>('/api/v1/ai/health');
    return data;
  },

  async askPlatform(payload: {
    prompt: string;
    preferredLocale?: string | null;
    tenantId?: string | null;
  }): Promise<AiAskPlatformResponse> {
    const body: {
      prompt: string;
      preferredLocale?: string | null;
      tenantId?: string;
    } = {
      prompt: payload.prompt,
      preferredLocale: payload.preferredLocale,
    };
    if (payload.tenantId) {
      body.tenantId = payload.tenantId;
    }
    const { data } = await apiClient.post<AiAskPlatformResponse>(
      '/api/v1/ai/ask',
      body,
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

export async function askPlatformQuestion(
  prompt: string,
  preferredLocale?: string,
  tenantId?: string | null,
): Promise<AiAskPlatformResponse> {
  return aiApi.askPlatform({
    prompt,
    preferredLocale: preferredLocale ?? null,
    tenantId: tenantId ?? null,
  });
}
