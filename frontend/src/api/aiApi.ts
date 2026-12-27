import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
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

export interface EnrichAttributeSpec {
  key: string;
  label: string;
  dataType: string;
  options: string[];
  minValue?: number | null;
  maxValue?: number | null;
}

export interface EnrichProductPayload {
  title: string;
  categoryName?: string | null;
  sku?: string | null;
  price?: number | null;
  preferredLocale?: string | null;
  attributes: EnrichAttributeSpec[];
}

export interface EnrichProductResponse {
  description: string;
  seoSlug: string;
  highlights: string[];
  suggestedAttributes: Record<string, unknown>;
  tokensUsed?: number | null;
  latencyMs?: number | null;
}

export interface StoreAuditFinding {
  id: string;
  severity: 'high' | 'medium' | 'low';
  category: string;
  title: string;
  whyItMatters: string;
  fixPrompt: string;
}

export interface StoreAuditResponse {
  score: number;
  summary: string;
  findings: StoreAuditFinding[];
  tokensUsed?: number | null;
  latencyMs?: number | null;
}

export interface CopilotActionProposal {
  id: string;
  actionType:
    | 'create_coupon'
    | 'create_campaign'
    | 'create_category'
    | 'create_brand'
    | 'create_product'
    | 'update_product_stock_price'
    | 'publish_draft_products'
    | 'toggle_coupon'
    | 'toggle_campaign'
    | string;
  title: string;
  summary: string;
  riskLevel: 'low' | 'medium' | string;
  payload: Record<string, unknown>;
}

export interface ProposeCopilotActionsResponse {
  status: string;
  language: string;
  assistantReply: string;
  actions: CopilotActionProposal[];
  tokensUsed?: number | null;
  latencyMs?: number | null;
}

export interface ExecuteCopilotActionResponse {
  success: boolean;
  actionType: string;
  createdEntityId?: string | null;
  message: string;
}

export interface StoreInsightItem {
  id: string;
  severity: 'high' | 'medium' | 'low' | string;
  category: 'revenue' | 'inventory' | 'catalog' | 'marketing' | string;
  title: string;
  detail: string;
  suggestedCopilotPrompt: string;
}

export interface StoreInsightsResponse {
  healthScore: number;
  headline: string;
  insights: StoreInsightItem[];
  tokensUsed?: number | null;
  latencyMs?: number | null;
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

  async enrichProduct(
    tenantId: string,
    payload: EnrichProductPayload,
  ): Promise<EnrichProductResponse> {
    const { data } = await apiClient.post<EnrichProductResponse>(
      `/api/v1/tenants/${tenantId}/ai/catalog/enrich`,
      payload,
    );
    return data;
  },

  async auditStore(
    tenantId: string,
    preferredLocale?: string | null,
  ): Promise<StoreAuditResponse> {
    const { data } = await apiClient.post<StoreAuditResponse>(
      `/api/v1/tenants/${tenantId}/ai/audit`,
      { preferredLocale: preferredLocale ?? null },
    );
    return data;
  },

  async proposeCopilotActions(
    tenantId: string,
    payload: { prompt: string; preferredLocale?: string | null },
  ): Promise<ProposeCopilotActionsResponse> {
    const { data } = await apiClient.post<ProposeCopilotActionsResponse>(
      `/api/v1/tenants/${tenantId}/ai/copilot/propose`,
      {
        prompt: payload.prompt,
        preferredLocale: payload.preferredLocale ?? null,
      },
    );
    return data;
  },

  async executeCopilotAction(
    tenantId: string,
    payload: { actionType: string; payload: Record<string, unknown> },
  ): Promise<ExecuteCopilotActionResponse> {
    const { data } = await apiClient.post<ExecuteCopilotActionResponse>(
      `/api/v1/tenants/${tenantId}/ai/copilot/execute`,
      payload,
    );
    return data;
  },

  async getStoreInsights(
    tenantId: string,
    preferredLocale?: string | null,
  ): Promise<StoreInsightsResponse> {
    const { data } = await apiClient.post<StoreInsightsResponse>(
      `/api/v1/tenants/${tenantId}/ai/insights`,
      { preferredLocale: preferredLocale ?? null },
    );
    return data;
  },
};

export async function askPlatformStream(
  payload: { prompt: string; preferredLocale?: string | null; tenantId?: string | null },
  onDelta: (delta: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  const token = useAuthStore.getState().accessToken;
  const baseUrl = (apiClient.defaults.baseURL ?? '').replace(/\/$/, '');
  const url = `${baseUrl}/api/v1/ai/ask/stream`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      prompt: payload.prompt,
      preferredLocale: payload.preferredLocale ?? null,
      tenantId: payload.tenantId ?? null,
    }),
    signal,
  });

  if (response.status === 404 || response.status === 405) {
    const fallback = await aiApi.askPlatform(payload);
    if (fallback.assistantMessage) {
      onDelta(fallback.assistantMessage);
    }
    return;
  }

  if (!response.ok || !response.body) {
    throw new Error(`Streaming request failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex = buffer.indexOf('\n');
    while (newlineIndex >= 0) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);
      if (line.startsWith('data:')) {
        const raw = line.slice(5).trim();
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as { delta?: string; error?: string; done?: boolean };
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.delta) {
              onDelta(parsed.delta);
            }
          } catch (err) {
            if (err instanceof Error && !err.message.includes('JSON')) {
              throw err;
            }
          }
        }
      }
      newlineIndex = buffer.indexOf('\n');
    }
  }
}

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
