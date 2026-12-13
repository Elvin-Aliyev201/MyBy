import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudUpload, FileSpreadsheet, Layers, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { catalogApi } from '@/api/catalogApi';
import { configApi } from '@/api/configApi';
import { variantsApi } from '@/api/variantsApi';
import { CsvProductImportModal } from '@/components/admin/CsvProductImportModal';
import { useTranslation } from '@/i18n/useTranslation';
import { EmptyState, StatusPill } from '@/components/ui/Primitives';
import {
  catalogDataTypeLabel,
  extractProblemMessage,
  formatCurrency,
  productStatusLabel,
  resolveMediaUrl,
  safeParseJson,
  slugify,
} from '@/lib/format';
import {
  CatalogAttributeDataType,
  ProductStatus,
  type AttributeDefinitionResponse,
  type ProductAttributeInput,
  type ProductResponse,
  type ProductStatusValue,
  type ProductVariantResponse,
  type StoreConfigDocument,
} from '@/types/api';

type AttributeFormValue = string | number | boolean | string[] | null;

interface ProductDraftState {
  id: string | null;
  categoryId: string;
  sku: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: string;
  currency: string;
  stockQuantity: number;
  status: ProductStatusValue;
  imageUrls: string[];
  attrValues: Record<string, AttributeFormValue>;
}

function toDraftFromProduct(product: ProductResponse): ProductDraftState {
  const attrValues: Record<string, AttributeFormValue> = {};
  for (const attr of product.attributes) {
    if (attr.valueArray && attr.valueArray.length > 0) {
      attrValues[attr.key] = attr.valueArray;
    } else if (attr.valueNumber !== null && attr.valueNumber !== undefined) {
      attrValues[attr.key] = attr.valueNumber;
    } else if (attr.valueBoolean !== null && attr.valueBoolean !== undefined) {
      attrValues[attr.key] = attr.valueBoolean;
    } else if (attr.valueText !== null && attr.valueText !== undefined) {
      attrValues[attr.key] = attr.valueText;
    }
  }
  return {
    id: product.id,
    categoryId: product.categoryId,
    sku: product.sku,
    title: product.title,
    slug: product.slug,
    description: product.description ?? '',
    price: product.price,
    compareAtPrice:
      product.compareAtPrice !== null && product.compareAtPrice !== undefined
        ? String(product.compareAtPrice)
        : '',
    currency: product.currency,
    stockQuantity: product.stockQuantity,
    status: product.status,
    imageUrls: product.imageUrls,
    attrValues,
  };
}

export function ProductsAttributesManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [draft, setDraft] = useState<ProductDraftState | null>(null);
  const [uploading, setUploading] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);

  const [variantFormOpen, setVariantFormOpen] = useState(false);
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [variantName, setVariantName] = useState('');
  const [variantSku, setVariantSku] = useState('');
  const [variantPrice, setVariantPrice] = useState('');
  const [variantCompareAt, setVariantCompareAt] = useState('');
  const [variantStock, setVariantStock] = useState('10');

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

  const variantsQuery = useQuery({
    queryKey: ['product-variants', tenantId, draft?.id],
    queryFn: () => variantsApi.getAdminVariants(tenantId!, draft!.id!),
    enabled: Boolean(tenantId && draft?.id),
  });

  const activeConfigQuery = useQuery({
    queryKey: ['config', 'active', tenantId],
    queryFn: () => configApi.getActiveConfig(tenantId!),
    enabled: Boolean(tenantId),
    retry: false,
  });

  const activeConfigDoc = activeConfigQuery.data?.configJson
    ? safeParseJson<StoreConfigDocument | null>(activeConfigQuery.data.configJson, null)
    : null;
  const variantsModuleDisabled = activeConfigDoc?.modules?.variants === false;

  function hasAtMostTwoDecimals(value: number): boolean {
    return Number.isFinite(value) && Math.round(value * 100) / 100 === value;
  }

  function resetVariantForm() {
    setVariantFormOpen(false);
    setEditingVariantId(null);
    setVariantName('');
    setVariantSku('');
    setVariantPrice('');
    setVariantCompareAt('');
    setVariantStock('10');
  }

  function openNewVariantForm() {
    if (!draft) return;
    setEditingVariantId(null);
    setVariantName('');
    setVariantSku(draft.sku ? `${draft.sku}-V1` : '');
    setVariantPrice(String(draft.price || 0));
    setVariantCompareAt(draft.compareAtPrice || '');
    setVariantStock(String(draft.stockQuantity || 10));
    setVariantFormOpen(true);
  }

  function openEditVariantForm(variant: ProductVariantResponse) {
    setEditingVariantId(variant.id);
    setVariantName(variant.name);
    setVariantSku(variant.sku);
    setVariantPrice(String(variant.price));
    setVariantCompareAt(variant.compareAtPrice != null ? String(variant.compareAtPrice) : '');
    setVariantStock(String(variant.stockQuantity));
    setVariantFormOpen(true);
  }

  const saveVariantMutation = useMutation({
    mutationFn: () => {
      const existingVariant = editingVariantId
        ? variantsQuery.data?.find((v) => v.id === editingVariantId)
        : undefined;
      const payload = {
        name: variantName.trim(),
        sku: variantSku.trim(),
        price: Number(variantPrice),
        compareAtPrice: variantCompareAt.trim() ? Number(variantCompareAt) : null,
        stockQuantity: Number(variantStock),
        isActive: existingVariant ? existingVariant.isActive : true,
        sortOrder: existingVariant ? existingVariant.sortOrder : (variantsQuery.data?.length ?? 0) + 1,
      };
      if (editingVariantId) {
        return variantsApi.updateVariant(tenantId!, draft!.id!, editingVariantId, payload);
      }
      return variantsApi.createVariant(tenantId!, draft!.id!, payload);
    },
    onSuccess: () => {
      toast.success(
        locale === 'en'
          ? editingVariantId
            ? 'Variant updated'
            : 'Variant added'
          : editingVariantId
            ? 'Variant yeniləndi'
            : 'Variant əlavə edildi',
      );
      resetVariantForm();
      queryClient.invalidateQueries({ queryKey: ['product-variants', tenantId, draft?.id] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteVariantMutation = useMutation({
    mutationFn: (variantId: string) =>
      variantsApi.deleteVariant(tenantId!, draft!.id!, variantId),
    onSuccess: () => {
      toast.success(locale === 'en' ? 'Variant deleted' : 'Variant silindi');
      queryClient.invalidateQueries({ queryKey: ['product-variants', tenantId, draft?.id] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: ProductDraftState) => {
      const attributes: ProductAttributeInput[] = Object.entries(payload.attrValues)
        .filter(([, value]) => {
          if (value === null || value === undefined || value === '') return false;
          if (Array.isArray(value) && value.length === 0) return false;
          return true;
        })
        .map(([key, value]) => ({
          key,
          value: value as string | number | boolean | string[],
        }));

      const commonBody = {
        categoryId: payload.categoryId,
        sku: payload.sku.trim(),
        title: payload.title.trim(),
        slug: payload.slug.trim(),
        description: payload.description.trim() || null,
        price: Number(payload.price),
        compareAtPrice: payload.compareAtPrice.trim()
          ? Number(payload.compareAtPrice)
          : null,
        currency: payload.currency.trim() || 'AZN',
        stockQuantity: Number(payload.stockQuantity),
        imageUrls: payload.imageUrls,
        attributes,
      };
      if (payload.id) {
        return catalogApi.updateProduct(tenantId!, payload.id, commonBody);
      }
      return catalogApi.createProduct(tenantId!, {
        ...commonBody,
        status: payload.status,
      });
    },
    onSuccess: (saved) => {
      toast.success(`"${saved.title}" ${t.products.savedToast}`);
      setDraft(toDraftFromProduct(saved));
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function handleSaveProduct() {
    if (!draft) return;
    const price = Number(draft.price);
    if (!hasAtMostTwoDecimals(price) || price < 0) {
      toast.error(
        locale === 'en'
          ? 'Product price must be non-negative with at most 2 decimal places'
          : 'Məhsul qiyməti 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
      );
      return;
    }
    if (draft.compareAtPrice.trim()) {
      const compareAt = Number(draft.compareAtPrice);
      if (!hasAtMostTwoDecimals(compareAt) || compareAt < 0) {
        toast.error(
          locale === 'en'
            ? 'Compare-at price must be non-negative with at most 2 decimal places'
            : 'Köhnə qiymət 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
        );
        return;
      }
    }
    saveMutation.mutate(draft);
  }

  function handleSaveVariant() {
    const parsedPrice = Number(variantPrice);
    if (!hasAtMostTwoDecimals(parsedPrice) || parsedPrice < 0) {
      toast.error(
        locale === 'en'
          ? 'Variant price must be non-negative with at most 2 decimal places'
          : 'Variant qiyməti 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
      );
      return;
    }
    if (variantCompareAt.trim()) {
      const parsedCompareAt = Number(variantCompareAt);
      if (!hasAtMostTwoDecimals(parsedCompareAt) || parsedCompareAt < 0) {
        toast.error(
          locale === 'en'
            ? 'Variant compare-at price must be non-negative with at most 2 decimal places'
            : 'Variantın köhnə qiyməti 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
        );
        return;
      }
    }
    saveVariantMutation.mutate();
  }

  const statusMutation = useMutation({
    mutationFn: ({ productId, status }: { productId: string; status: ProductStatusValue }) =>
      catalogApi.changeProductStatus(tenantId!, productId, status),
    onSuccess: (updated) => {
      toast.success(`${updated.title}: ${productStatusLabel(updated.status)}`);
      if (draft?.id === updated.id) {
        setDraft({ ...draft, status: updated.status });
      }
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function startNewProduct() {
    resetVariantForm();
    const firstCat = categoriesQuery.data?.[0]?.id ?? '';
    setDraft({
      id: null,
      categoryId: firstCat,
      sku: '',
      title: '',
      slug: '',
      description: '',
      price: 0,
      compareAtPrice: '',
      currency: 'AZN',
      stockQuantity: 10,
      status: ProductStatus.Active,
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
      toast.success(`${uploadedUrls.length} ${t.products.uploadedToast}`);
    } catch (err) {
      toast.error(extractProblemMessage(err));
    } finally {
      setUploading(false);
    }
  }

  function updateAttr(key: string, value: AttributeFormValue) {
    if (!draft) return;
    setDraft({
      ...draft,
      attrValues: {
        ...draft.attrValues,
        [key]: value,
      },
    });
  }

  function renderAttributeInput(attr: AttributeDefinitionResponse) {
    const current = draft?.attrValues[attr.key];

    if (attr.dataType === CatalogAttributeDataType.Select) {
      return (
        <select
          value={typeof current === 'string' ? current : ''}
          onChange={(e) => updateAttr(attr.key, e.target.value || null)}
          className="w-full px-3 py-2 bg-surface border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
        >
          <option value="">{t.products.selectOption}</option>
          {(attr.options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }

    if (attr.dataType === CatalogAttributeDataType.MultiSelect) {
      const selected = Array.isArray(current) ? current : [];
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
                  updateAttr(attr.key, next);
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
      const numVal = typeof current === 'number' ? current : min;
      return (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={min}
              max={max}
              step={step}
              value={typeof current === 'number' ? current : ''}
              onChange={(e) =>
                updateAttr(
                  attr.key,
                  e.target.value === '' ? null : Number(e.target.value),
                )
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
            value={numVal}
            onChange={(e) => updateAttr(attr.key, Number(e.target.value))}
            className="w-full accent-primary"
          />
        </div>
      );
    }

    if (attr.dataType === CatalogAttributeDataType.Boolean) {
      const checked = current === true;
      return (
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => updateAttr(attr.key, !checked)}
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
        value={typeof current === 'string' ? current : ''}
        onChange={(e) => updateAttr(attr.key, e.target.value || null)}
        className="w-full px-3 py-1.5 bg-surface border border-outline rounded-sm font-body text-[13px]"
      />
    );
  }

  const products = productsQuery.data?.items ?? [];
  const categories = categoriesQuery.data ?? [];
  const attributes = attributesQuery.data ?? [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-3.5rem)]">
      <div className="lg:col-span-7 p-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
              {t.products.title}
            </h1>
            <p className="font-body text-[13px] text-on-surface-variant">
              {t.products.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCsvOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-surface border border-outline-strong text-on-surface rounded font-label text-[13px] font-medium hover:bg-surface-container transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{locale === 'en' ? 'Import CSV' : 'CSV Yüklə'}</span>
            </button>
            <button
              type="button"
              data-help-key="addProduct"
              onClick={startNewProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              <span>{t.products.addProduct}</span>
            </button>
          </div>
        </div>

        {products.length === 0 ? (
          <EmptyState
            icon={<Package className="w-5 h-5" />}
            title={t.products.emptyTitle}
            description={t.products.emptyDesc}
            action={
              <button
                type="button"
                onClick={startNewProduct}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
              >
                <Plus className="w-4 h-4" />
                <span>{t.products.addProduct}</span>
              </button>
            }
          />
        ) : (
          <div className="glass-surface border border-outline rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline">
                <tr>
                  <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                    {t.products.colProduct}
                  </th>
                  <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                    {t.products.colPrice}
                  </th>
                  <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                    {t.products.colStock}
                  </th>
                  <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                    {t.common.status}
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
                      onClick={() => {
                        resetVariantForm();
                        setDraft(toDraftFromProduct(product));
                      }}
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
            data-help-key="mediaUpload"
            data-help-label={t.products.dropzoneTitle}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileUpload(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="glass-surface border border-dashed border-outline-strong rounded-xl p-6 flex flex-col items-center justify-center gap-2 text-center hover:border-primary transition-colors cursor-pointer"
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
              {uploading ? t.products.uploadingAssets : t.products.dropzoneTitle}
            </p>
            <p className="font-body text-[12px] text-on-surface-variant">
              {t.products.dropzoneHint} {draft.sku || t.products.untitledProduct}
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

      <aside className="lg:col-span-5 glass-sidebar border-t lg:border-t-0 lg:border-l border-outline p-6 flex flex-col gap-5">
        {!draft ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-12">
            <span className="font-mono text-[11px] text-on-surface-variant uppercase">
              {t.products.inspectorIdle}
            </span>
            <p className="font-body text-[13px] text-on-surface-variant max-w-xs">
              {t.products.inspectorIdleDesc}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline">
              <div>
                <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                  {draft.id ? t.products.editProduct : t.products.newProduct}
                </span>
                <h2 className="font-headline text-[18px] font-semibold text-on-surface">
                  {draft.title || t.products.untitledProduct}
                </h2>
              </div>

              <select
                value={draft.status}
                onChange={(e) => {
                  const nextStatus = Number(e.target.value) as ProductStatusValue;
                  if (draft.id) {
                    statusMutation.mutate({ productId: draft.id, status: nextStatus });
                  } else {
                    setDraft({ ...draft, status: nextStatus });
                  }
                }}
                aria-label={t.common.status}
                className="px-2.5 py-1.5 border border-outline rounded font-mono text-[12px] bg-surface"
              >
                <option value={ProductStatus.Draft}>{t.statuses.draft}</option>
                <option value={ProductStatus.Active}>{t.statuses.active}</option>
                <option value={ProductStatus.Archived}>{t.statuses.archived}</option>
              </select>
            </div>

            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">
                  {t.products.productTitle}
                </span>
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
                  <span className="font-label text-[12px] font-medium">
                    {t.products.sku}
                  </span>
                  <input
                    type="text"
                    value={draft.sku}
                    onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {t.products.slug}
                  </span>
                  <input
                    type="text"
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">
                  {t.products.category}
                </span>
                <select
                  value={draft.categoryId}
                  onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
                  className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] bg-surface"
                >
                  <option value="">{t.products.selectCategory}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayName}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {t.products.price}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={draft.price}
                    onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {locale === 'en' ? 'Compare-At Price' : 'Köhnə Qiymət (Endirim)'}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={locale === 'en' ? 'Optional' : 'İstəyə bağlı'}
                    value={draft.compareAtPrice}
                    onChange={(e) => setDraft({ ...draft, compareAtPrice: e.target.value })}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {t.products.currency}
                  </span>
                  <input
                    type="text"
                    value={draft.currency}
                    onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                    className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {t.products.stock}
                  </span>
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
                <span className="font-label text-[12px] font-medium">
                  {t.products.description}
                </span>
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
                  {t.products.dynamicAttributes} ({attributes.length})
                </span>
              </div>

              {attributes.length === 0 ? (
                <p className="font-body text-[12px] text-on-surface-variant">
                  {t.products.noDynamicAttrsHint}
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
                          {attr.isRequired ? ` · ${t.common.required}` : ''}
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
              onClick={handleSaveProduct}
              className="w-full py-2.5 px-4 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
            >
              {saveMutation.isPending
                ? t.products.savingProduct
                : draft.id
                  ? t.products.saveChanges
                  : t.products.createProduct}
            </button>

            {draft.id ? (
              <section className="pt-4 border-t border-outline flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-on-surface-variant" />
                    <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                      {locale === 'en'
                        ? `Product Variants (${(variantsQuery.data ?? []).length})`
                        : `Məhsul Variantları (${(variantsQuery.data ?? []).length})`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      variantFormOpen ? resetVariantForm() : openNewVariantForm()
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline bg-surface font-label text-[11px] font-medium hover:bg-surface-container"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{variantFormOpen ? t.common.close : t.common.add}</span>
                  </button>
                </div>

                {variantsModuleDisabled ? (
                  <div className="p-2.5 rounded-lg border border-outline bg-surface-container-low font-body text-[11px] text-on-surface-variant">
                    {locale === 'en'
                      ? 'Product Variants module is currently disabled in the active store configuration. Enable it in Configuration Studio and publish live so shoppers can select variants.'
                      : 'Məhsul Variantları modulu hazırda aktiv mağaza konfiqurasiyasında söndürülüb. Alıcıların vitrində variant seçə bilməsi üçün Konfiqurasiya Studiyasında onu aktivləşdirib yayımlayın.'}
                  </div>
                ) : null}

                {variantFormOpen ? (
                  <div className="p-3 rounded-lg border border-outline bg-surface-container-low flex flex-col gap-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] font-medium">
                          {locale === 'en' ? 'Variant Name' : 'Variant Adı'}
                        </span>
                        <input
                          type="text"
                          value={variantName}
                          onChange={(e) => setVariantName(e.target.value)}
                          placeholder="256 GB · Black"
                          className="px-2.5 py-1.5 bg-surface border border-outline rounded-sm font-body text-[12px]"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] font-medium">SKU</span>
                        <input
                          type="text"
                          value={variantSku}
                          onChange={(e) => setVariantSku(e.target.value)}
                          placeholder="SKU-256-BLK"
                          className="px-2.5 py-1.5 bg-surface border border-outline rounded-sm font-mono text-[12px]"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] font-medium">
                          {t.products.price}
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={variantPrice}
                          onChange={(e) => setVariantPrice(e.target.value)}
                          className="px-2.5 py-1.5 bg-surface border border-outline rounded-sm font-mono text-[12px]"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] font-medium">
                          {locale === 'en' ? 'Compare At' : 'Köhnə Qiymət'}
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="—"
                          value={variantCompareAt}
                          onChange={(e) => setVariantCompareAt(e.target.value)}
                          className="px-2.5 py-1.5 bg-surface border border-outline rounded-sm font-mono text-[12px]"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] font-medium">
                          {t.products.stock}
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={variantStock}
                          onChange={(e) => setVariantStock(e.target.value)}
                          className="px-2.5 py-1.5 bg-surface border border-outline rounded-sm font-mono text-[12px]"
                        />
                      </label>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={resetVariantForm}
                        className="px-3 py-1.5 border border-outline rounded font-label text-[11px]"
                      >
                        {t.common.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={
                          saveVariantMutation.isPending ||
                          !variantName.trim() ||
                          !variantSku.trim()
                        }
                        onClick={handleSaveVariant}
                        className="px-3 py-1.5 bg-primary text-on-primary rounded font-label text-[11px] font-medium disabled:opacity-50"
                      >
                        {saveVariantMutation.isPending ? t.common.saving : t.common.save}
                      </button>
                    </div>
                  </div>
                ) : null}

                {(variantsQuery.data ?? []).length === 0 ? (
                  <p className="font-body text-[12px] text-on-surface-variant">
                    {locale === 'en'
                      ? 'No variants yet. Add size, storage, or color variants with separate price & stock.'
                      : 'Hələ variant yoxdur. Ayrı qiymət və stok ilə ölçü, yaddaş və ya rəng variantı əlavə edin.'}
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {(variantsQuery.data ?? []).map((v) => (
                      <div
                        key={v.id}
                        className="p-2.5 rounded-lg border border-outline bg-surface flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-label text-[12px] font-medium text-on-surface truncate">
                              {v.name}
                            </span>
                            <span className="font-mono text-[10px] text-on-surface-variant">
                              {v.sku}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 font-mono text-[11px] text-on-surface-variant tabular-nums mt-0.5">
                            <span className="text-on-surface font-medium">
                              {formatCurrency(v.price, draft.currency)}
                            </span>
                            {v.compareAtPrice != null && v.compareAtPrice > v.price ? (
                              <span className="line-through">
                                {formatCurrency(v.compareAtPrice, draft.currency)}
                              </span>
                            ) : null}
                            <span>·</span>
                            <span>
                              {locale === 'en' ? 'Stock' : 'Stok'}: {v.stockQuantity}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditVariantForm(v)}
                            aria-label={t.common.edit}
                            className="p-1 text-on-surface-variant hover:text-primary"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deleteVariantMutation.isPending}
                            onClick={() => deleteVariantMutation.mutate(v.id)}
                            aria-label="Delete variant"
                            className="p-1 text-on-surface-variant hover:text-status-error"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : null}
          </>
        )}
      </aside>

      <CsvProductImportModal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        tenantId={tenantId!}
        categories={categories}
        attributes={attributes}
        onImported={() => queryClient.invalidateQueries({ queryKey: ['products', tenantId] })}
      />
    </div>
  );
}
