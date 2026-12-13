import { Link } from 'react-router-dom';
import { GitCompareArrows, Package, X } from 'lucide-react';
import { Modal } from '@/components/ui/Primitives';
import { useCompareStore } from '@/stores/compareStore';
import { useTranslation } from '@/i18n/useTranslation';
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
  const { locale } = useTranslation();
  const isAz = locale === 'az';
  const bySlug = useCompareStore((s) => s.bySlug);
  const isModalOpen = useCompareStore((s) => s.isModalOpen);
  const openModal = useCompareStore((s) => s.openModal);
  const closeModal = useCompareStore((s) => s.closeModal);
  const removeItem = useCompareStore((s) => s.removeItem);
  const clearStore = useCompareStore((s) => s.clearStore);

  const items = bySlug[slug] ?? [];
  if (items.length === 0) return null;

  const attributeRows = buildAttributeRows(items);
  const prices = items.map((item) => formatCurrency(item.price, item.currency));
  const priceDiffers = new Set(prices).size > 1;
  const stocks = items.map((item) => item.stockQuantity > 0);
  const stockDiffers = new Set(stocks).size > 1;

  const copy = {
    compareAction: isAz ? `Müqayisə Et (${items.length}/4)` : `Compare (${items.length}/4)`,
    clear: isAz ? 'Təmizlə' : 'Clear',
    modalTitle: isAz ? 'Məhsul Müqayisəsi' : 'Product Comparison',
    modalSubtitle: isAz
      ? 'Xüsusiyyətlər arasındakı fərqlər avtomatik olaraq vurğulanır'
      : 'Differences across product specifications are automatically highlighted',
    priceRow: isAz ? 'Qiymət' : 'Price',
    stockRow: isAz ? 'Stok vəziyyəti' : 'Availability',
    inStock: isAz ? 'Mövcuddur' : 'In stock',
    outOfStock: isAz ? 'Bitib' : 'Out of stock',
    skuRow: 'SKU',
    noAttributes: isAz
      ? 'Müqayisə ediləcək əlavə atribut yoxdur.'
      : 'No additional product attributes to compare.',
    remove: isAz ? 'Çıxar' : 'Remove',
  };

  return (
    <>
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-4xl glass-obsidian rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-white/75 shrink-0 pr-1">
            <GitCompareArrows className="w-4 h-4" />
            {items.length}/4
          </span>

          {items.map((item) => (
            <div
              key={item.id}
              className="glass-obsidian-subtle rounded-lg pl-2.5 pr-1.5 py-1 flex items-center gap-2 max-w-[180px]"
            >
              <span className="font-label text-[12px] text-white truncate">
                {item.title}
              </span>
              <button
                type="button"
                onClick={() => removeItem(slug, item.id)}
                aria-label={`${copy.remove} ${item.title}`}
                className="w-5 h-5 rounded flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors shrink-0"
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
            className="px-3 py-1.5 rounded-lg border border-white/15 text-white/80 hover:text-white hover:bg-white/10 font-label text-[12px] transition-colors"
          >
            {copy.clear}
          </button>
          <button
            type="button"
            onClick={openModal}
            className="px-4 py-1.5 rounded-lg bg-white text-[#0A0A0B] font-label text-[12px] font-semibold hover:bg-white/90 transition-colors"
          >
            {copy.compareAction}
          </button>
        </div>
      </div>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title={copy.modalTitle}
        subtitle={copy.modalSubtitle}
        maxWidthClass="max-w-5xl"
      >
        <div className="overflow-x-auto max-h-[72vh] overflow-y-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-outline">
                <th className="w-44 p-3 align-bottom font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                  {copy.modalTitle}
                </th>
                {items.map((item) => {
                  const imageSrc = resolveMediaUrl(item.imageUrls[0]);
                  return (
                    <th key={item.id} className="p-3 align-top min-w-[180px]">
                      <div className="flex flex-col gap-2.5">
                        <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-outline bg-surface-container-low flex items-center justify-center">
                          {imageSrc ? (
                            <img
                              src={imageSrc}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-6 h-6 text-on-surface-variant" />
                          )}
                          <button
                            type="button"
                            onClick={() => removeItem(slug, item.id)}
                            aria-label={copy.remove}
                            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-surface/85 backdrop-blur border border-outline flex items-center justify-center text-on-surface-variant hover:text-status-error transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <Link
                          to={`/s/${slug}/p/${item.slug}`}
                          onClick={closeModal}
                          className="font-title text-[14px] font-semibold text-on-surface hover:underline line-clamp-2"
                        >
                          {item.title}
                        </Link>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-outline">
              <tr className={priceDiffers ? 'bg-status-draft/15' : ''}>
                <td className="p-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.priceRow}
                </td>
                {items.map((item) => (
                  <td
                    key={item.id}
                    className="p-3 font-mono text-[13px] font-semibold text-on-surface tabular-nums"
                  >
                    {formatCurrency(item.price, item.currency)}
                  </td>
                ))}
              </tr>

              <tr className={stockDiffers ? 'bg-status-draft/15' : ''}>
                <td className="p-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.stockRow}
                </td>
                {items.map((item) => (
                  <td key={item.id} className="p-3 font-label text-[12px]">
                    {item.stockQuantity > 0 ? (
                      <span className="text-on-emerald-surface bg-emerald-surface px-2 py-0.5 rounded-full font-medium">
                        {copy.inStock} ({item.stockQuantity})
                      </span>
                    ) : (
                      <span className="text-on-rose-surface bg-rose-surface px-2 py-0.5 rounded-full font-medium">
                        {copy.outOfStock}
                      </span>
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.skuRow}
                </td>
                {items.map((item) => (
                  <td
                    key={item.id}
                    className="p-3 font-mono text-[11px] text-on-surface-variant"
                  >
                    {item.sku}
                  </td>
                ))}
              </tr>

              {attributeRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={items.length + 1}
                    className="p-6 text-center font-body text-[13px] text-on-surface-variant"
                  >
                    {copy.noAttributes}
                  </td>
                </tr>
              ) : (
                attributeRows.map((row) => (
                  <tr
                    key={row.key}
                    className={row.hasDifference ? 'bg-status-draft/15' : ''}
                  >
                    <td className="p-3 font-label text-[12px] font-medium text-on-surface-variant">
                      <div className="flex items-center gap-1.5">
                        <span>{row.displayName}</span>
                        {row.hasDifference ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-status-draft shrink-0" />
                        ) : null}
                      </div>
                    </td>
                    {row.values.map((val, idx) => (
                      <td
                        key={`${row.key}-${items[idx]?.id ?? idx}`}
                        className={`p-3 font-body text-[13px] ${
                          row.hasDifference
                            ? 'font-medium text-on-surface'
                            : 'text-on-surface-variant'
                        }`}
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
      </Modal>
    </>
  );
}
