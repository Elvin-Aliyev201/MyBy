import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, Package, X } from 'lucide-react';
import { useCompareStore } from '@/stores/compareStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { formatAttributeValue, formatCurrency, resolveMediaUrl } from '@/lib/format';
import type { DiscoveryProductAttributeSnapshot, DiscoveryProductResponse } from '@/types/api';

interface CompareBarAndModalProps {
  slug: string;
}

interface AttributeRowDescriptor {
  key: string;
  displayName: string;
  values: string[];
  hasDifference: boolean;
}

function buildAttributeRows(products: DiscoveryProductResponse[]): AttributeRowDescriptor[] {
  const keyOrder: string[] = [];
  const labelByKey = new Map<string, string>();
  const productAttrMaps = products.map((product) => {
    const map = new Map<string, DiscoveryProductAttributeSnapshot>();
    for (const attr of product.attributes) {
      if (!labelByKey.has(attr.key)) {
        keyOrder.push(attr.key);
        labelByKey.set(attr.key, attr.displayName || attr.key);
      }
      map.set(attr.key, attr);
    }
    return map;
  });

  return keyOrder.map((key) => {
    const values = productAttrMaps.map((map) => {
      const attr = map.get(key);
      return attr ? formatAttributeValue(attr) : '—';
    });
    const uniqueNonEmpty = new Set(values);
    return {
      key,
      displayName: labelByKey.get(key) ?? key,
      values,
      hasDifference: uniqueNonEmpty.size > 1,
    };
  });
}

export function CompareBarAndModal({ slug }: CompareBarAndModalProps) {
  const { locale, t } = useTranslation();
  const bySlug = useCompareStore((s) => s.bySlug);
  const isModalOpen = useCompareStore((s) => s.isModalOpen);
  const openModal = useCompareStore((s) => s.openModal);
  const closeModal = useCompareStore((s) => s.closeModal);
  const removeItem = useCompareStore((s) => s.removeItem);
  const clearStore = useCompareStore((s) => s.clearStore);

  useEffect(() => {
    if (!isModalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        closeModal();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, closeModal]);

  const items = bySlug[slug] ?? [];
  if (items.length === 0) return null;

  const attributeRows = buildAttributeRows(items);
  const prices = items.map((item) => formatCurrency(item.price, item.currency));
  const priceDiffers = new Set(prices).size > 1;
  const stocks = items.map((item) => item.stockQuantity > 0);
  const stockDiffers = new Set(stocks).size > 1;

  const copy = {
    compareAction: tr(
      locale,
      `Müqayisə Et (${items.length}/4)`,
      `Compare (${items.length}/4)`,
      `Сравнить (${items.length}/4)`,
    ),
    clear: tr(locale, 'Təmizlə', 'Clear', 'Очистить'),
    modalTitle: tr(locale, 'Məhsul Müqayisəsi', 'Product Comparison', 'Сравнение товаров'),
    modalSubtitle: tr(
      locale,
      'Xüsusiyyətlər arasındakı fərqlər avtomatik olaraq vurğulanır',
      'Differences across product specifications are automatically highlighted',
      'Различия в характеристиках товаров выделяются автоматически',
    ),
    priceRow: tr(locale, 'Qiymət', 'Price', 'Цена'),
    stockRow: tr(locale, 'Stok vəziyyəti', 'Availability', 'Наличие'),
    inStock: tr(locale, 'Mövcuddur', 'In stock', 'В наличии'),
    outOfStock: tr(locale, 'Bitib', 'Out of stock', 'Нет в наличии'),
    skuRow: 'SKU',
    noAttributes: tr(
      locale,
      'Müqayisə ediləcək əlavə atribut yoxdur.',
      'No additional product attributes to compare.',
      'Нет дополнительных характеристик для сравнения.',
    ),
    remove: tr(locale, 'Çıxar', 'Remove', 'Удалить'),
  };

  return (
    <>
      <div
        className="sf-card sf-compare-bar fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-4xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        style={{
          background: 'var(--sf-surface, var(--surface))',
          borderColor: 'var(--sf-border, var(--border))',
          color: 'var(--sf-text, var(--text))',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <span
            className="inline-flex items-center gap-1.5 font-mono text-[11px] shrink-0 pr-1"
            style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
          >
            <GitCompareArrows className="w-4 h-4" />
            {items.length}/4
          </span>

          {items.map((item) => (
            <div
              key={item.id}
              className="sf-chip inline-flex items-center gap-2 max-w-[180px]"
              style={{
                background: 'var(--sf-surface-muted, var(--surface-2))',
                borderColor: 'var(--sf-border, var(--border))',
                color: 'var(--sf-text, var(--text))',
              }}
            >
              <span className="text-[12px] font-medium truncate">{item.title}</span>
              <button
                type="button"
                onClick={() => removeItem(slug, item.id)}
                aria-label={`${copy.remove} ${item.title}`}
                className="w-5 h-5 rounded-full flex items-center justify-center hover:opacity-75 transition-opacity shrink-0"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => clearStore(slug)}
            className="sf-btn sf-btn--outline h-9 px-3 text-[12px]"
          >
            {copy.clear}
          </button>
          <button
            type="button"
            onClick={openModal}
            className="sf-btn sf-btn--primary h-9 px-4 text-[12px]"
          >
            {copy.compareAction}
          </button>
        </div>
      </div>

      {isModalOpen ? (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 overflow-y-auto bg-black/50 backdrop-blur-[3px]"
          onClick={closeModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={copy.modalTitle}
            className="sf-card w-full max-w-5xl max-h-[90vh] overflow-hidden border p-6 flex flex-col gap-5"
            style={{
              background: 'var(--sf-surface, var(--surface))',
              borderColor: 'var(--sf-border, var(--border))',
              color: 'var(--sf-text, var(--text))',
              boxShadow: 'var(--shadow-modal)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="shrink-0 flex items-start justify-between gap-4 pb-3 border-b"
              style={{ borderColor: 'var(--sf-border, var(--border))' }}
            >
              <div className="flex flex-col gap-0.5">
                <h2
                  className="text-[18px] font-semibold tracking-tight"
                  style={{
                    fontFamily: 'var(--sf-font-heading, var(--font-ui))',
                    color: 'var(--sf-text, var(--text))',
                  }}
                >
                  {copy.modalTitle}
                </h2>
                <p
                  className="text-[13px]"
                  style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                >
                  {copy.modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label={t.common.close}
                className="sf-btn sf-btn--outline w-9 h-9 p-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto max-h-[72vh] overflow-y-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr
                    className="border-b"
                    style={{ borderColor: 'var(--sf-border, var(--border))' }}
                  >
                    <th
                      className="w-44 p-3 align-bottom font-mono text-[11px] uppercase tracking-wider"
                      style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                    >
                      {copy.modalTitle}
                    </th>
                    {items.map((item) => {
                      const imageSrc = resolveMediaUrl(item.imageUrls[0]);
                      return (
                        <th key={item.id} className="p-3 align-top min-w-[180px]">
                          <div className="flex flex-col gap-2.5">
                            <div
                              className="relative aspect-[4/3] overflow-hidden border flex items-center justify-center"
                              style={{
                                borderRadius: 'var(--sf-radius-media, var(--r-small))',
                                borderColor: 'var(--sf-border, var(--border))',
                                background: 'var(--sf-surface-muted, var(--surface-2))',
                              }}
                            >
                              {imageSrc ? (
                                <img
                                  src={imageSrc}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Package
                                  className="w-6 h-6"
                                  style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                                />
                              )}
                              <button
                                type="button"
                                onClick={() => removeItem(slug, item.id)}
                                aria-label={copy.remove}
                                className="absolute top-2 right-2 w-7 h-7 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80"
                                style={{
                                  background: 'var(--sf-surface, var(--surface))',
                                  borderColor: 'var(--sf-border, var(--border))',
                                  color: 'var(--sf-text, var(--text))',
                                }}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <Link
                              to={`/s/${slug}/p/${item.slug}`}
                              onClick={closeModal}
                              className="text-[14px] font-semibold hover:underline line-clamp-2"
                              style={{ color: 'var(--sf-text, var(--text))' }}
                            >
                              {item.title}
                            </Link>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody>
                  <tr
                    className="border-b"
                    style={{
                      borderColor: 'var(--sf-border, var(--border))',
                      ...(priceDiffers
                        ? { background: 'var(--sf-primary-soft, var(--blue-50))' }
                        : {}),
                    }}
                  >
                    <td
                      className="p-3 text-[12px] font-medium"
                      style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                    >
                      {copy.priceRow}
                    </td>
                    {items.map((item) => (
                      <td
                        key={item.id}
                        className="p-3 font-mono text-[13px] font-semibold tabular-nums"
                        style={{ color: 'var(--sf-text, var(--text))' }}
                      >
                        {formatCurrency(item.price, item.currency)}
                      </td>
                    ))}
                  </tr>

                  <tr
                    className="border-b"
                    style={{
                      borderColor: 'var(--sf-border, var(--border))',
                      ...(stockDiffers
                        ? { background: 'var(--sf-primary-soft, var(--blue-50))' }
                        : {}),
                    }}
                  >
                    <td
                      className="p-3 text-[12px] font-medium"
                      style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                    >
                      {copy.stockRow}
                    </td>
                    {items.map((item) => (
                      <td key={item.id} className="p-3 text-[12px]">
                        {item.stockQuantity > 0 ? (
                          <span
                            className="sf-chip font-medium"
                            style={{
                              background: 'var(--green-50)',
                              color: 'var(--green-700)',
                              borderColor: 'var(--green-line)',
                            }}
                          >
                            {copy.inStock} ({item.stockQuantity})
                          </span>
                        ) : (
                          <span
                            className="sf-chip font-medium"
                            style={{
                              background: 'var(--red-50)',
                              color: 'var(--red-700)',
                              borderColor: 'var(--red-line)',
                            }}
                          >
                            {copy.outOfStock}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr
                    className="border-b"
                    style={{ borderColor: 'var(--sf-border, var(--border))' }}
                  >
                    <td
                      className="p-3 text-[12px] font-medium"
                      style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                    >
                      {copy.skuRow}
                    </td>
                    {items.map((item) => (
                      <td
                        key={item.id}
                        className="p-3 font-mono text-[11px]"
                        style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                      >
                        {item.sku}
                      </td>
                    ))}
                  </tr>

                  {attributeRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={items.length + 1}
                        className="p-6 text-center text-[13px]"
                        style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                      >
                        {copy.noAttributes}
                      </td>
                    </tr>
                  ) : (
                    attributeRows.map((row) => (
                      <tr
                        key={row.key}
                        className="border-b last:border-b-0"
                        style={{
                          borderColor: 'var(--sf-border, var(--border))',
                          ...(row.hasDifference
                            ? { background: 'var(--sf-primary-soft, var(--blue-50))' }
                            : {}),
                        }}
                      >
                        <td
                          className="p-3 text-[12px] font-medium"
                          style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                        >
                          <div className="flex items-center gap-1.5">
                            <span>{row.displayName}</span>
                            {row.hasDifference ? (
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ background: 'var(--sf-primary, var(--blue-600))' }}
                              />
                            ) : null}
                          </div>
                        </td>
                        {row.values.map((val, idx) => (
                          <td
                            key={`${row.key}-${items[idx]?.id ?? idx}`}
                            className={`p-3 text-[13px] ${row.hasDifference ? 'font-medium' : ''}`}
                            style={{
                              color: row.hasDifference
                                ? 'var(--sf-text, var(--text))'
                                : 'var(--sf-text-muted, var(--text-2))',
                            }}
                          >
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
