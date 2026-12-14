import { apiClient } from '@/lib/api';

export interface TranslateBatchResponse {
  targetLanguage: string;
  provider: string;
  cacheHits: number;
  translatedCount: number;
  translations: Record<string, string>;
}

export interface TranslationStatusResponse {
  provider: string;
  configured: boolean;
  supportedLanguages: string[];
}

export const translationsApi = {
  async translateBatch(
    texts: string[],
    targetLanguage: string,
  ): Promise<TranslateBatchResponse> {
    const { data } = await apiClient.post<TranslateBatchResponse>(
      '/api/v1/translations/batch',
      { texts, targetLanguage },
    );
    return data;
  },

  async getStatus(): Promise<TranslationStatusResponse> {
    const { data } = await apiClient.get<TranslationStatusResponse>(
      '/api/v1/translations/status',
    );
    return data;
  },
};
