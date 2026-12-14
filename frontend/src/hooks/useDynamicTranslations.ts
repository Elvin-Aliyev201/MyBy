import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { translationsApi } from '@/api/translationsApi';
import { useLocaleStore } from '@/i18n/localeStore';

const BATCH_SIZE = 60;

export type DynamicTranslateFn = (text: string | null | undefined) => string;

export function identityTranslate(text: string | null | undefined): string {
  return text ?? '';
}

export function useDynamicTranslations(
  texts: ReadonlyArray<string | null | undefined>,
  enabled = true,
) {
  const locale = useLocaleStore((s) => s.locale);

  const batches = useMemo(() => {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const raw of texts) {
      const trimmed = raw?.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        unique.push(trimmed);
      }
    }
    const chunks: string[][] = [];
    for (let i = 0; i < unique.length; i += BATCH_SIZE) {
      chunks.push(unique.slice(i, i + BATCH_SIZE));
    }
    return chunks;
  }, [texts]);

  const query = useQuery({
    queryKey: ['translations', locale, ...batches],
    queryFn: async () => {
      const merged: Record<string, string> = {};
      const results = await Promise.all(
        batches.map((chunk) => translationsApi.translateBatch(chunk, locale)),
      );
      for (const res of results) {
        Object.assign(merged, res.translations);
      }
      return merged;
    },
    enabled: enabled && batches.length > 0,
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    retry: false,
    placeholderData: (prev) => prev,
  });

  const map = useMemo(() => query.data ?? {}, [query.data]);

  const tr = useCallback<DynamicTranslateFn>(
    (text) => {
      const trimmed = text?.trim();
      if (!trimmed) return text ?? '';
      return map[trimmed] ?? text ?? '';
    },
    [map],
  );

  return {
    tr,
    isTranslating: query.isFetching,
  };
}
