import type { Locale } from '@/i18n/types';
import { tr } from '@/i18n/useTranslation';
import type { DiscoveryProductResponse, ThemeProductCardConfig } from '@/types/api';

export type ProductAutoBadgeKind = 'out_of_stock' | 'discount' | 'low_stock' | 'new';

export interface ProductAutoBadge {
  kind: ProductAutoBadgeKind;
  label: string;
}

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_BADGES = 2;

export function computeProductBadges(
  product: Pick<DiscoveryProductResponse, 'price' | 'compareAtPrice' | 'stockQuantity' | 'createdAtUtc'>,
  cardConfig: ThemeProductCardConfig | null | undefined,
  locale: Locale,
): ProductAutoBadge[] {
  const badges: ProductAutoBadge[] = [];

  const showDiscount = cardConfig?.showDiscountBadge ?? true;
  const showNew = cardConfig?.showNewBadge ?? true;
  const showLowStock = cardConfig?.showLowStockBadge ?? true;

  if (product.stockQuantity <= 0) {
    badges.push({
      kind: 'out_of_stock',
      label: tr(locale, 'Bitib', 'Out of stock', 'Нет в наличии'),
    });
  }

  if (
    badges.length < MAX_BADGES &&
    showDiscount &&
    typeof product.compareAtPrice === 'number' &&
    product.compareAtPrice > product.price &&
    product.compareAtPrice > 0
  ) {
    const pct = Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100);
    if (pct > 0) {
      badges.push({
        kind: 'discount',
        label: `-${pct}%`,
      });
    }
  }

  if (
    badges.length < MAX_BADGES &&
    showLowStock &&
    product.stockQuantity >= 1 &&
    product.stockQuantity <= 5
  ) {
    badges.push({
      kind: 'low_stock',
      label: tr(
        locale,
        `Son ${product.stockQuantity}`,
        `Only ${product.stockQuantity} left`,
        `Осталось ${product.stockQuantity}`,
      ),
    });
  }

  if (badges.length < MAX_BADGES && showNew && product.createdAtUtc) {
    const createdMs = Date.parse(product.createdAtUtc);
    if (Number.isFinite(createdMs)) {
      const ageMs = Date.now() - createdMs;
      if (ageMs >= 0 && ageMs <= FOURTEEN_DAYS_MS) {
        badges.push({
          kind: 'new',
          label: tr(locale, 'Yeni', 'New', 'Новинка'),
        });
      }
    }
  }

  return badges.slice(0, MAX_BADGES);
}
