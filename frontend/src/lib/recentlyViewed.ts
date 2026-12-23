export interface RecentlyViewedItem {
  id: string;
  slug: string;
  title: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  imageUrl?: string | null;
}

const MAX_RECENT_ITEMS = 10;

function storageKey(slug: string): string {
  return `hps:recent:${slug}`;
}

export function getRecentlyViewed(slug: string): RecentlyViewedItem[] {
  if (!slug || typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(slug: string, item: RecentlyViewedItem): void {
  if (!slug || !item.id || typeof window === 'undefined') return;
  try {
    const existing = getRecentlyViewed(slug).filter((x) => x.id !== item.id);
    const next = [item, ...existing].slice(0, MAX_RECENT_ITEMS);
    window.localStorage.setItem(storageKey(slug), JSON.stringify(next));
  } catch {
    return;
  }
}
