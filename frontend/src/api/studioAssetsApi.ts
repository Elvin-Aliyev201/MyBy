import { apiClient } from '@/lib/api';

export interface FontCatalogItem {
  family: string;
  category: string;
  weights: number[];
  subsets: string[];
  supportsAzerbaijani: boolean;
  supportsCyrillic: boolean;
}

export interface FontCatalogQuery {
  search?: string;
  category?: string;
  azerbaijaniOnly?: boolean;
  cyrillicOnly?: boolean;
}

export const studioAssetsApi = {
  async getFontCatalog(params?: FontCatalogQuery): Promise<FontCatalogItem[]> {
    const { data } = await apiClient.get<FontCatalogItem[]>('/api/v1/studio/assets/fonts', {
      params,
    });
    return data;
  },
};
