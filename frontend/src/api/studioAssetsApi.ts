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

export interface IconCatalogItem {
  id: string;
  prefix: string;
  name: string;
  previewUrl: string;
}

export interface StockPhotoItem {
  id: string;
  url: string;
  thumbUrl: string;
  alt: string;
  photographer: string;
  source: string;
  category: string;
}

export interface LottieCatalogItem {
  id: string;
  name: string;
  category: string;
  url: string;
  previewEmoji: string;
}

export interface StockVideoItem {
  id: string;
  videoUrl: string;
  previewImageUrl: string;
  title: string;
  category: string;
  durationSeconds: number;
  source: string;
}

export interface DividerCatalogItem {
  id: string;
  name: string;
  category: string;
  viewBox: string;
  pathData: string;
  secondaryPathData?: string | null;
  isStrokeOnly: boolean;
  defaultHeightPx: number;
  defaultStrokeWidth: number;
  strokeDashArray?: string | null;
}

export const studioAssetsApi = {
  async getFontCatalog(params?: FontCatalogQuery): Promise<FontCatalogItem[]> {
    const { data } = await apiClient.get<FontCatalogItem[]>('/api/v1/studio/assets/fonts', {
      params,
    });
    return data;
  },

  async searchIcons(params?: {
    search?: string;
    prefix?: string;
    limit?: number;
  }): Promise<IconCatalogItem[]> {
    const { data } = await apiClient.get<IconCatalogItem[]>('/api/v1/studio/assets/icons', {
      params,
    });
    return data;
  },

  async searchStockPhotos(params?: {
    search?: string;
    category?: string;
    page?: number;
  }): Promise<StockPhotoItem[]> {
    const { data } = await apiClient.get<StockPhotoItem[]>(
      '/api/v1/studio/assets/stock-photos',
      { params },
    );
    return data;
  },

  async searchLottieAnimations(params?: {
    search?: string;
    category?: string;
  }): Promise<LottieCatalogItem[]> {
    const { data } = await apiClient.get<LottieCatalogItem[]>('/api/v1/studio/assets/lottie', {
      params,
    });
    return data;
  },

  async searchStockVideos(params?: {
    search?: string;
    category?: string;
  }): Promise<StockVideoItem[]> {
    const { data } = await apiClient.get<StockVideoItem[]>(
      '/api/v1/studio/assets/stock-videos',
      { params },
    );
    return data;
  },

  async searchDividers(params?: {
    search?: string;
    category?: string;
  }): Promise<DividerCatalogItem[]> {
    const { data } = await apiClient.get<DividerCatalogItem[]>(
      '/api/v1/studio/assets/dividers',
      { params },
    );
    return data;
  },
};
