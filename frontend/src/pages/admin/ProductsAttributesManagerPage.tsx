import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudUpload, Package, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { catalogApi } from '@/api/catalogApi';
import { EmptyState, StatusPill } from '@/components/ui/Primitives';
import {
  catalogDataTypeLabel,
  extractProblemMessage,
  formatCurrency,
  productStatusLabel,
  resolveMediaUrl,
  slugify,
} from '@/lib/format';
import {
  CatalogAttributeDataType,
  ProductStatus,
  type AttributeDefinitionResponse,
  type ProductAttributeInput,
  type ProductResponse,
  type ProductStatusValue,
} from '@/types/api';

interface ProductDraftState {
  id: string | null;
  categoryId: string;
  sku: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  currency: string;
  stockQuantity: number;
  imageUrls: string[];
  attrValues: Record<string, ProductAttributeInput>;
}

function toDraftFromProduct(product: ProductResponse): ProductDraftState {
  const attrValues: Record<string, ProductAttributeInput> = {};
  for (const attr of product.attributes) {
    attrValues[attr.attributeKey] = {
      attributeKey: attr.attributeKey,
      stringValue: attr.stringValue,
      numberValue: attr.numberValue,
      boolValue: attr.boolValue,
      jsonValues: attr.jsonValues,
    };
  }
  return {
    id: product.id,
    categoryId: product.categoryId,
    sku: product.sku,
    title: product.title,
    slug: product.slug,
    description: product.description ?? '',
    price: product.price,
    currency: product.currency,
    stockQuantity: product.stockQuantity,
    imageUrls: product.imageUrls,
    attrValues,
  };
}

export function ProductsAttributesManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [draft, setDraft] = useState<ProductDraftState | null>(null);
  const [uploading, setUploading] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['categories', tenantId],
    queryFn: () => catalogApi.getCategories(tenantId!),
    enabled: Boolean(tenantId),
  });

  const attributesQuery = useQuery({
    queryKey: ['attributes', tenantId],
    queryFn: () => catalogApi.getAttributes(tenantId!),
    enabled: Boolean(tenantId),
  });

  const productsQuery = useQuery({
    queryKey: ['products', tenantId],
    queryFn: () => catalogApi.getProducts(tenantId!, { page: 1, pageSize: 50 }),
    enabled: Boolean(tenantId),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: ProductDraftState) => {
      const attributes = Object.values(payload.attrValues).filter(
        (v) =>
          (v.stringValue !== undefined && v.stringValue !== null && v.stringValue !== '') ||
          (v.numberValue !== undefined && v.numberValue !== null) ||
          (v.boolValue !== undefined && v.boolValue !== null) ||
          (v.jsonValues !== undefined && v.jsonValues !== null && v.jsonValues.length > 0),
      );
      const body = {
        categoryId: payload.categoryId,
        sku: payload.sku.trim(),
        title: payload.title.trim(),
        slug: payload.slug.trim(),
        description: payload.description.trim() || null,
        price: Number(payload.price),
        currency: payload.currency.trim() || 'AZN',
        stockQuantity: Number(payload.stockQuantity),
        imageUrls: payload.imageUrls,
        attributes,
      };
      if (payload.id) {
        return catalogApi.updateProduct(tenantId!, payload.id, body);
      }
      return catalogApi.createProduct(tenantId!, body);
    },
    onSuccess: (saved) => {
      toast.success(`Saved "${saved.title}"`);
      setDraft(toDraftFromProduct(saved));
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err, 'Failed to save product')),
  });

  const statusMutation = useMutation({
    mutationFn: ({ productId, status }: { productId: string; status: ProductStatusValue }) =>
      catalogApi.changeProductStatus(tenantId!, productId, status),
    onSuccess: (updated) => {
      toast.success(`Product marked ${productStatusLabel(updated.status)}`);
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err, 'Status update failed')),
  });

  const deleteMutation = useMutation({
    mutationFn: (productId: string) => catalogApi.deleteProduct(tenantId!, productId),
    onSuccess: () => {
      toast.success('Product deleted');
      setDraft(null);
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err, 'Delete failed')),
  });

  function startNewProduct() {
    const firstCat = categoriesQuery.data?.[0]?.id ?? '';
    setDraft({
      id: null,
      categoryId: firstCat,
      sku: '',
      title: '',
      slug: '',
      description: '',
      price: 0,
      currency: 'AZN',
      stockQuantity: 10,
      imageUrls: [],
      attrValues: {},
    });
  }

  async function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0 || !draft) return;
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await catalogApi.uploadMedia(tenantId!, file);
        uploadedUrls.push(res.url);
      }
      setDraft({
        ...draft,
        imageUrls: [...draft.imageUrls, ...uploadedUrls],
      });
      toast.success(`Uploaded ${uploadedUrls.length} image(s)`);
    } catch (err) {
      toast.error(extractProblemMessage(err, 'Image upload failed'));
    } finally {
      setUploading(false);
    }
  }

  function updateAttr(key: string, patch: Partial<ProductAttributeInput>) {
    if (!draft) return;
    const prev = draft.attrValues[key] ?? { attributeKey: key };
    setDraft({
      ...draft,
      attrValues: {
        ...draft.attrValues,
        [key]: { ...prev, ...patch, attributeKey: key },
      },
    });
  }

  function renderAttributeInput(attr: AttributeDefinitionResponse) {
    const current = draft?.attrValues[attr.key];

    if (attr.dataType === CatalogAttributeDataType.Select) {
      return (
        <select
          value={current?.stringValue ?? ''}
          onChange={(e) => updateAttr(attr.key, { stringValue: e.target.value })}
          className="w-full px-3 py-2 bg-surface border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
        >
          <option value="">-- Select --</option>
          {(attr.options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }

    if (attr.dataType === CatalogAttributeDataType.MultiSelect) {
      const selected = current?.jsonValues ?? [];
      return (
        <div className="flex flex-wrap gap-1.5">
          {(attr.options ?? []).map((opt) => {
            const active = selected.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  const next = active
                    ? selected.filter((v) => v !== opt.value)
                    : [...selected, opt.value];
                  updateAttr(attr.key, { jsonValues: next });
                }}
                className={`px-2.5 py-1 rounded-full font-label text-[12px] border transition-colors ${
                  active
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-on-surface border-outline hover:border-primary'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      );
    }

    if (attr.dataType === CatalogAttributeDataType.Range) {
      const min = attr.rangeBounds?.min ?? 0;
      const max = attr.rangeBounds?.max ?? 1000;
      const step = attr.rangeBounds?.step ?? 1;
      const val = current?.numberValue ?? min;
      return (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={min}
              max={max}
              step={step}
              value={current?.numberValue ?? ''}
              onChange={(e) =>
                updateAttr(attr.key, {
                  numberValue: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="flex-1 px-3 py-1.5 bg-surface border border-outline rounded-sm font-mono text-[13px]"
            />
            {attr.unit ? (
              <span className="font-mono text-[12px] text-on-surface-variant">
                {attr.unit}
              </span>
            ) : null}
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={val}
            onChange={(e) => updateAttr(attr.key, { numberValue: Number(e.target.value) })}
            className="w-full accent-primary"
          />
        </div>
      );
    }

    if (attr.dataType === CatalogAttributeDataType.Boolean) {
      const checked = Boolean(current?.boolValue);
      return (
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => updateAttr(attr.key, { boolValue: !checked })}
          className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors ${
            checked ? 'bg-primary justify-end' : 'bg-outline-strong justify-start'
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-on-primary" />
        </button>
      );
    }

    return (
      <input
        type="text"
        value={current?.stringValue ?? ''}
        onChange={(e) => updateAttr(attr.key, { stringValue: e.target.value })}
        className="w-full px-3 py-1.5 bg-surface border border-outline rounded-sm font-body text-[13px]"
      />
    );
  }

  const products = productsQuery.data?.items ?? [];
  const categories = categoriesQuery.data ?? [];
  const attributes = attributesQuery.data ?? [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-3.5rem)]">
      {/* Left: Products Table & Drag-and-Drop Media Zone */}
      <div className="lg:col-span-7 p-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
              Products & Attributes
            </h1>
            <p className="font-body text-[13px] text-on-surface-variant">
              Select a row or create a product to assign dynamic schema attributes.
            </p>
          </div>
          <button
            type="button"
            onClick={startNewProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>

        {products.length === 0 ? (
          <EmptyState
            icon={<Package className="w-5 h-5" />}
            title="No products in catalog"
            description="Add your first product and attach typed dynamic attributes synced from your Store Configuration."
            action={
              <button
                type="button"
                onClick={startNewProduct}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            }
          />
        ) : (
          <div className="bg-surface border border-outline rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline">
                <tr>
                  <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                    Product
                  </th>
                  <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                    Price
                  </th>
                  <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                    Stock
                  </th>
                  <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {products.map((product) => {
                  const selected = draft?.id === product.id;
                  const thumb = product.imageUrls[0];
                  return (
                    <tr
                      key={product.id}
                      onClick={() => setDraft(toDraftFromProduct(product))}
                      className={`cursor-pointer transition-colors ${
                        selected
                          ? 'bg-surface-container'
                          : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <td className="px-4 py-3 flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-surface-container border border-outline shrink-0 overflow-hidden flex items-center justify-center">
                          {thumb ? (
                            <img
                              src={resolveMediaUrl(thumb)}
                              alt={product.title}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-on-surface-variant" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-label text-[13px] font-medium text-on-surface truncate">
                            {product.title}
                          </p>
                          <p className="font-mono text-[11px] text-on-surface-variant">
                            {product.sku}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px] text-on-surface tabular-nums">
                        {formatCurrency(product.price, product.currency)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px] text-on-surface tabular-nums">
                        {product.stockQuantity}
                      </td>
                      <td
                        className="px-4 py-3"
                        onClick={(e) => {
                          e.stopPropagation();
                          const next =
                            product.status === ProductStatus.Active
                              ? ProductStatus.Draft
                              : ProductStatus.Active;
                          statusMutation.mutate({ productId: product.id, status: next });
                        }}
                      >
                        <StatusPill
                          tone={
                            product.status === ProductStatus.Active
                              ? 'active'
                              : product.status === ProductStatus.Draft
                                ? 'draft'
                                : 'neutral'
                          }
                          label={productStatusLabel(product.status)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {draft ? (
          <section
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileUpload(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="bg-surface border border-dashed border-outline-strong rounded-xl p-6 flex flex-col items-center justify-center gap-2 text-center hover:border-primary transition-colors cursor-pointer"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files)}
            />
            <CloudUpload className="w-6 h-6 text-on-surface-variant" />
            <p className="font-title text-[14px] font-semibold text-on-surface">
              {uploading ? 'Uploading assets...' : 'Drag & Drop Media Zone'}
            </p>
            <p className="font-body text-[12px] text-on-surface-variant">
              Upload PNG/JPG/WebP studio shots to attach to {draft.sku || 'this product'}
            </p>
            {draft.imageUrls.length > 0 ? (
              <div
                className="flex flex-wrap gap-2 mt-2"
                onClick={(e) => e.stopPropagation()}
              >
                {draft.imageUrls.map((url, idx) => (
                  <div
                    key={idx}
                    className="relative w-14 h-14 rounded border border-outline bg-surface-container p-1"
                  >
                    <img
                      src={resolveMediaUrl(url)}
                      alt=""
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          imageUrls: draft.imageUrls.filter((_, i) => i !== idx),
                        })
                      }
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-primary text-on-primary text-[10px] flex items-center justify-center"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* Right: Dynamic Product & Attribute Inspector */}
      <aside className="lg:col-span-5 bg-surface border-t lg:border-t-0 lg:border-l border-outline p-6 flex flex-col gap-5">
        {!draft ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-12">
            <span className="font-mono text-[11px] text-on-surface-variant uppercase">
              INSPECTOR IDLE
            </span>
            <p className="font-body text-[13px] text-on-surface-variant max-w-xs">
              Click any product row on the left or press "Add Product" to edit core fields and dynamic attributes.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between pb-3 border-b border-outline">
              <div>
                <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                  {draft.id ? 'EDIT PRODUCT' : 'NEW PRODUCT'}
                </span>
                <h2 className="font-headline text-[18px] font-semibold text-on-surface">
                  {draft.title || 'Untitled Product'}
                </h2>
              </div>
              {draft.id ? (
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(draft.id!)}
                  className="p-2 rounded border border-outline hover:bg-rose-surface text-on-surface-variant hover:text-status-error"
                  title="Delete product"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Title</span>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      title: e.target.value,
                      slug: draft.id ? draft.slug : slugify(e.target.value),
                    })
                  }
                  className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">SKU</span>
                  <input
                    type="text"
                    value={draft.sku}
                    onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">Slug</span>
                  <input
                    type="text"
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Category</span>
                <select
                  value={draft.categoryId}
                  onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
                  className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] bg-surface"
                >
                  <option value="">-- Select category --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">Price</span>
                  <input
                    type="number"
                    step="0.01"
                    value={draft.price}
                    onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">Currency</span>
                  <input
                    type="text"
                    value={draft.currency}
                    onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">Stock</span>
                  <input
                    type="number"
                    value={draft.stockQuantity}
                    onChange={(e) =>
                      setDraft({ ...draft, stockQuantity: Number(e.target.value) })
                    }
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Description</span>
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="px-3 py-2 border border-outline rounded-sm font-body text-[13px]"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-outline flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                  Dynamic Attributes ({attributes.length})
                </span>
              </div>

              {attributes.length === 0 ? (
                <p className="font-body text-[12px] text-on-surface-variant">
                  Publish a Store Configuration with attributes to generate dynamic product fields here.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {attributes.map((attr) => (
                    <div key={attr.id} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] text-on-surface">
                          {attr.displayName} ({attr.key})
                        </span>
                        <span className="font-mono text-[10px] text-on-surface-variant">
                          {catalogDataTypeLabel(attr.dataType)}
                          {attr.isRequired ? ' · required' : ''}
                        </span>
                      </div>
                      {renderAttributeInput(attr)}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate(draft)}
              className="w-full py-2.5 px-4 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
            >
              {saveMutation.isPending
                ? 'Saving Product...'
                : draft.id
                  ? 'Save Product Changes'
                  : 'Create Product'}
            </button>
          </>
        )}
      </aside>
    </div>
  );
}
