import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CloudUpload,
  Copy,
  Download,
  FileSpreadsheet,
  Layers,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { aiApi, type EnrichAttributeSpec } from '@/api/aiApi';
import { catalogApi } from '@/api/catalogApi';
import { configApi } from '@/api/configApi';
import { growthApi } from '@/api/growthApi';
import { variantsApi } from '@/api/variantsApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import {
  AttributeEditorModal,
  normalizeOptionValue,
} from '@/components/admin/AttributeEditorModal';
import { CsvProductImportModal } from '@/components/admin/CsvProductImportModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Switch } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { tr, useTranslation } from '@/i18n/useTranslation';
import {
  catalogDataTypeLabel,
  extractProblemMessage,
  extractProblemMessageAsync,
  formatCurrency,
  productStatusLabel,
  resolveMediaUrl,
  safeParseJson,
  slugify,
} from '@/lib/format';
import {
  CatalogAttributeDataType,
  ProductStatus,
  TENANT_PERMISSIONS,
  type AttributeDefinitionResponse,
  type ProductAttributeInput,
  type ProductResponse,
  type ProductStatusValue,
  type ProductVariantResponse,
  type StoreConfigDocument,
} from '@/types/api';
import type { BulkProductActionRequest, BulkProductActionType } from '@/types/growth';

type AttributeFormValue = string | number | boolean | string[] | null;
type ManagerTab = 'products' | 'attributes';

const PAGE_SIZE = 12;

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
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);

  const [activeTab, setActiveTab] = useState<ManagerTab>('products');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [draft, setDraft] = useState<ProductDraftState | null>(null);
  const [attrEditorOpen, setAttrEditorOpen] = useState(false);
  const [editingAttribute, setEditingAttribute] = useState<AttributeDefinitionResponse | null>(null);
  const [deletingAttribute, setDeletingAttribute] = useState<AttributeDefinitionResponse | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<ProductResponse | null>(null);
  const [inlineOptionAttrId, setInlineOptionAttrId] = useState<string | null>(null);
  const [inlineOptionText, setInlineOptionText] = useState('');
  const [inlineAttrSavingId, setInlineAttrSavingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<BulkProductActionType>('SetStatus');
  const [bulkStatus, setBulkStatus] = useState<ProductStatusValue>(ProductStatus.Active);
  const [bulkPricePercent, setBulkPricePercent] = useState('10');
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [bulkStockQuantity, setBulkStockQuantity] = useState('0');
  const [bulkStockDelta, setBulkStockDelta] = useState('5');

  const [variantFormOpen, setVariantFormOpen] = useState(false);
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [variantName, setVariantName] = useState('');
  const [variantSku, setVariantSku] = useState('');
  const [variantPrice, setVariantPrice] = useState('');
  const [variantCompareAt, setVariantCompareAt] = useState('');
  const [variantStock, setVariantStock] = useState('10');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setSelectedIds([]);
  }, [tenantId, search, categoryFilter, statusFilter]);

  const canViewCatalog = !accessLoading && !accessError && can(TENANT_PERMISSIONS.CatalogRead);
  const canManageCatalog = !accessLoading && !accessError && can(TENANT_PERMISSIONS.CatalogManage);
  const canReadStudio = !accessLoading && !accessError && can(TENANT_PERMISSIONS.StudioRead);

  const categoriesQuery = useQuery({
    queryKey: ['categories', tenantId],
    queryFn: () => catalogApi.getCategories(tenantId!),
    enabled: Boolean(tenantId) && canViewCatalog,
  });

  const attributesQuery = useQuery({
    queryKey: ['attributes', tenantId],
    queryFn: () => catalogApi.getAttributes(tenantId!),
    enabled: Boolean(tenantId) && canViewCatalog,
  });

  const productsQuery = useQuery({
    queryKey: ['products', tenantId, page, categoryFilter, statusFilter, debouncedSearch],
    queryFn: () =>
      catalogApi.getProducts(tenantId!, {
        page,
        pageSize: PAGE_SIZE,
        categoryId: categoryFilter === 'all' ? undefined : categoryFilter,
        status: statusFilter === 'all' ? undefined : (Number(statusFilter) as ProductStatusValue),
        search: debouncedSearch || undefined,
      }),
    enabled: Boolean(tenantId) && canViewCatalog,
    placeholderData: keepPreviousData,
  });

  const variantsQuery = useQuery({
    queryKey: ['product-variants', tenantId, draft?.id],
    queryFn: () => variantsApi.getAdminVariants(tenantId!, draft!.id!),
    enabled: Boolean(tenantId && draft?.id && canViewCatalog),
  });

  const activeConfigQuery = useQuery({
    queryKey: ['config', 'active', tenantId],
    queryFn: () => configApi.getActiveConfig(tenantId!),
    enabled: Boolean(tenantId) && canReadStudio,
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
        tr(
          locale,
          editingVariantId ? 'Variant yeniləndi' : 'Variant əlavə edildi',
          editingVariantId ? 'Variant updated' : 'Variant added',
          editingVariantId ? 'Вариант обновлён' : 'Вариант добавлен',
        ),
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
      toast.success(tr(locale, 'Variant silindi', 'Variant deleted', 'Вариант удалён'));
      queryClient.invalidateQueries({ queryKey: ['product-variants', tenantId, draft?.id] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: ProductDraftState) => {
      const catSlug =
        categories.find((c) => c.id === payload.categoryId)?.slug?.toLowerCase() ?? null;
      const applicableKeys = new Set(
        attributes
          .filter(
            (attr) =>
              !attr.categoryScope ||
              attr.categoryScope.length === 0 ||
              !catSlug ||
              attr.categoryScope.some((s) => s.toLowerCase() === catSlug),
          )
          .map((attr) => attr.key),
      );

      const productAttributes: ProductAttributeInput[] = Object.entries(payload.attrValues)
        .filter(([key, value]) => {
          if (!applicableKeys.has(key)) return false;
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
        attributes: productAttributes,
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
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function handleSaveProduct() {
    if (!draft) return;
    const price = Number(draft.price);
    if (!hasAtMostTwoDecimals(price) || price < 0) {
      toast.error(
        tr(
          locale,
          'Məhsul qiyməti 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
          'Product price must be non-negative with at most 2 decimal places',
          'Цена товара должна быть неотрицательной и содержать не более 2 знаков после запятой',
        ),
      );
      return;
    }
    if (draft.compareAtPrice.trim()) {
      const compareAt = Number(draft.compareAtPrice);
      if (!hasAtMostTwoDecimals(compareAt) || compareAt < 0) {
        toast.error(
          tr(
            locale,
            'Köhnə qiymət 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
            'Compare-at price must be non-negative with at most 2 decimal places',
            'Старая цена должна быть неотрицательной и содержать не более 2 знаков после запятой',
          ),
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
        tr(
          locale,
          'Variant qiyməti 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
          'Variant price must be non-negative with at most 2 decimal places',
          'Цена варианта должна быть неотрицательной и содержать не более 2 знаков после запятой',
        ),
      );
      return;
    }
    if (variantCompareAt.trim()) {
      const parsedCompareAt = Number(variantCompareAt);
      if (!hasAtMostTwoDecimals(parsedCompareAt) || parsedCompareAt < 0) {
        toast.error(
          tr(
            locale,
            'Variantın köhnə qiyməti 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
            'Variant compare-at price must be non-negative with at most 2 decimal places',
            'Старая цена варианта должна быть неотрицательной и содержать не более 2 знаков после запятой',
          ),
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
      setDraft((prev) => (prev?.id === updated.id ? { ...prev, status: updated.status } : prev));
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteAttributeMutation = useMutation({
    mutationFn: (attributeId: string) => catalogApi.deleteAttribute(tenantId!, attributeId),
    onSuccess: () => {
      toast.success(
        tr(locale, 'Atribut silindi', 'Attribute deleted', 'Атрибут удалён'),
      );
      setDeletingAttribute(null);
      queryClient.invalidateQueries({ queryKey: ['attributes', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteProductMutation = useMutation({
    mutationFn: (productId: string) => catalogApi.deleteProduct(tenantId!, productId),
    onSuccess: () => {
      toast.success(tr(locale, 'Məhsul silindi', 'Product deleted', 'Товар удалён'));
      setDeletingProduct(null);
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function mapAttributeDataTypeToEnrich(dataType: AttributeDefinitionResponse['dataType']): string {
    switch (dataType) {
      case CatalogAttributeDataType.Select:
        return 'select';
      case CatalogAttributeDataType.MultiSelect:
        return 'multiselect';
      case CatalogAttributeDataType.Range:
        return 'range';
      case CatalogAttributeDataType.Boolean:
        return 'boolean';
      default:
        return 'text';
    }
  }

  function coerceSuggestedAttributeValue(
    attr: AttributeDefinitionResponse,
    raw: unknown,
  ): AttributeFormValue | undefined {
    if (raw === null || raw === undefined) return undefined;
    const options = attr.options ?? [];

    if (attr.dataType === CatalogAttributeDataType.Select) {
      const str = String(raw).trim();
      if (!str) return undefined;
      const matched = options.find(
        (o) =>
          o.value.toLowerCase() === str.toLowerCase() ||
          o.label.toLowerCase() === str.toLowerCase(),
      );
      return matched ? matched.value : str;
    }

    if (attr.dataType === CatalogAttributeDataType.MultiSelect) {
      const items = Array.isArray(raw) ? raw : [raw];
      const normalized = items
        .map((item) => String(item).trim())
        .filter(Boolean)
        .map((str) => {
          const matched = options.find(
            (o) =>
              o.value.toLowerCase() === str.toLowerCase() ||
              o.label.toLowerCase() === str.toLowerCase(),
          );
          return matched ? matched.value : str;
        });
      return normalized.length > 0 ? Array.from(new Set(normalized)) : undefined;
    }

    if (attr.dataType === CatalogAttributeDataType.Range) {
      const num = typeof raw === 'number' ? raw : Number(String(raw).replace(',', '.'));
      return Number.isFinite(num) ? num : undefined;
    }

    if (attr.dataType === CatalogAttributeDataType.Boolean) {
      if (typeof raw === 'boolean') return raw;
      const lower = String(raw).trim().toLowerCase();
      if (lower === 'true' || lower === 'yes' || lower === '1' || lower === 'bəli') return true;
      if (lower === 'false' || lower === 'no' || lower === '0' || lower === 'xeyr') return false;
      return undefined;
    }

    const text = String(raw).trim();
    return text || undefined;
  }

  const enrichProductMutation = useMutation({
    mutationFn: () => {
      if (!tenantId || !draft) {
        return Promise.reject(new Error('Missing draft'));
      }
      const selectedCategory = categories.find((c) => c.id === draft.categoryId);
      const selectedCategorySlug = selectedCategory?.slug?.toLowerCase() ?? null;
      const applicableAttributes = attributes.filter(
        (attr) =>
          !attr.categoryScope ||
          attr.categoryScope.length === 0 ||
          !selectedCategorySlug ||
          attr.categoryScope.some((s) => s.toLowerCase() === selectedCategorySlug),
      );
      const attrSpecs: EnrichAttributeSpec[] = applicableAttributes.map((attr) => ({
        key: attr.key,
        label: attr.displayName,
        dataType: mapAttributeDataTypeToEnrich(attr.dataType),
        options: (attr.options ?? []).map((o) => o.value),
        minValue: attr.rangeBounds?.min ?? null,
        maxValue: attr.rangeBounds?.max ?? null,
      }));
      const numericPrice = Number(draft.price);

      return aiApi.enrichProduct(tenantId, {
        title: draft.title.trim(),
        categoryName: selectedCategory?.displayName ?? null,
        sku: draft.sku.trim() || null,
        price: Number.isFinite(numericPrice) && numericPrice > 0 ? numericPrice : null,
        preferredLocale: locale,
        attributes: attrSpecs,
      });
    },
    onSuccess: (res) => {
      let appliedAttrsCount = 0;
      setDraft((prev) => {
        if (!prev) return prev;
        const nextAttrValues: Record<string, AttributeFormValue> = { ...prev.attrValues };
        const suggested = res.suggestedAttributes ?? {};
        const attrByKey = new Map(attributes.map((a) => [a.key.toLowerCase(), a]));

        for (const [key, rawVal] of Object.entries(suggested)) {
          const def = attrByKey.get(key.toLowerCase());
          if (!def) continue;
          const coerced = coerceSuggestedAttributeValue(def, rawVal);
          if (coerced !== undefined) {
            nextAttrValues[def.key] = coerced;
            appliedAttrsCount += 1;
          }
        }

        const nextSlug = prev.slug.trim()
          ? prev.slug
          : res.seoSlug?.trim() || slugify(prev.title);

        return {
          ...prev,
          description: res.description?.trim() ? res.description.trim() : prev.description,
          slug: nextSlug,
          attrValues: nextAttrValues,
        };
      });

      toast.success(
        appliedAttrsCount > 0
          ? tr(
              locale,
              `Memar məhsulu zənginləşdirdi (${appliedAttrsCount} atribut dolduruldu)`,
              `Memar enriched the product (${appliedAttrsCount} attributes filled)`,
              `Мемар заполнил карточку товара (${appliedAttrsCount} атрибутов)`,
            )
          : tr(
              locale,
              'Memar təsvir və SEO məlumatlarını doldurdu',
              'Memar filled description and SEO details',
              'Мемар заполнил описание и SEO-данные',
            ),
      );
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const bulkActionMutation = useMutation({
    mutationFn: (payload: BulkProductActionRequest) =>
      growthApi.bulkProductAction(tenantId!, payload),
    onSuccess: (res, vars) => {
      const requested = vars.productIds.length;
      toast.success(
        tr(
          locale,
          `Toplu əməliyyat tamamlandı (${res.updatedCount}/${requested} məhsul yeniləndi)`,
          `Bulk action applied (${res.updatedCount}/${requested} products updated)`,
          `Массовое действие выполнено (${res.updatedCount}/${requested} товаров обновлено)`,
        ),
      );
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  async function handleExportCsv() {
    if (!tenantId || exportingCsv) return;
    setExportingCsv(true);
    try {
      const blob = await growthApi.exportProductsCsv(tenantId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `products-${tenantId}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(
        tr(locale, 'Məhsullar CSV ixrac edildi', 'Products exported to CSV', 'Товары экспортированы в CSV'),
      );
    } catch (err) {
      toast.error(await extractProblemMessageAsync(err));
    } finally {
      setExportingCsv(false);
    }
  }

  function handleApplyBulkAction() {
    if (selectedIds.length === 0 || bulkActionMutation.isPending) return;

    const payload: BulkProductActionRequest = {
      productIds: selectedIds,
      action: bulkAction,
    };

    if (bulkAction === 'SetStatus') {
      payload.status = bulkStatus;
    } else if (bulkAction === 'AdjustPricePercent') {
      const pct = Number(bulkPricePercent);
      if (!Number.isFinite(pct) || pct === 0 || pct < -90 || pct > 500) {
        toast.error(
          tr(
            locale,
            'Qiymət dəyişimi -90% ilə +500% arasında sıfırdan fərqli ədəd olmalıdır',
            'Price percent delta must be a non-zero number between -90% and +500%',
            'Процент изменения цены должен быть ненулевым числом от -90% до +500%',
          ),
        );
        return;
      }
      payload.percent = pct;
    } else if (bulkAction === 'SetCategory') {
      const targetCat = bulkCategoryId || categories[0]?.id || '';
      if (!targetCat) {
        toast.error(
          tr(locale, 'Kateqoriya seçin', 'Select a category', 'Выберите категорию'),
        );
        return;
      }
      payload.categoryId = targetCat;
    } else if (bulkAction === 'SetStock') {
      const qty = Number(bulkStockQuantity);
      if (!Number.isInteger(qty) || qty < 0) {
        toast.error(
          tr(
            locale,
            'Stok sayı 0 və ya müsbət tam ədəd olmalıdır',
            'Stock quantity must be a non-negative integer',
            'Количество остатка должно быть неотрицательным целым числом',
          ),
        );
        return;
      }
      payload.stockQuantity = qty;
    } else if (bulkAction === 'AdjustStockDelta') {
      const delta = Number(bulkStockDelta);
      if (!Number.isInteger(delta) || delta === 0) {
        toast.error(
          tr(
            locale,
            'Stok dəyişimi sıfırdan fərqli tam ədəd olmalıdır',
            'Stock delta must be a non-zero integer',
            'Изменение остатка должно быть ненулевым целым числом',
          ),
        );
        return;
      }
      payload.stockDelta = delta;
    }

    bulkActionMutation.mutate(payload);
  }

  function duplicateProduct(product: ProductResponse) {
    resetVariantForm();
    const cloned = toDraftFromProduct(product);
    const suffix = Date.now().toString(36).slice(-4);
    setDraft({
      ...cloned,
      id: null,
      sku: `${cloned.sku}-COPY-${suffix.toUpperCase()}`,
      title: `${cloned.title} (${tr(locale, 'Kopya', 'Copy', 'Копия')})`,
      slug: `${cloned.slug}-copy-${suffix}`,
      status: ProductStatus.Draft,
    });
  }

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

  function closeProductModal() {
    resetVariantForm();
    setInlineOptionAttrId(null);
    setInlineOptionText('');
    setDraft(null);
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

  async function handleQuickAddOption(attr: AttributeDefinitionResponse) {
    if (!tenantId) return;
    const rawLabel = inlineOptionText.trim();
    if (!rawLabel) return;

    const existing = attr.options ?? [];
    const value = normalizeOptionValue(rawLabel);
    if (existing.some((o) => o.value.toLowerCase() === value.toLowerCase())) {
      toast.error(
        tr(
          locale,
          'Bu seçim artıq mövcuddur.',
          'This option already exists.',
          'Этот вариант уже существует.',
        ),
      );
      return;
    }

    const updatedOptions = [...existing, { value, label: rawLabel }];
    setInlineAttrSavingId(attr.id);
    try {
      await catalogApi.updateAttribute(tenantId, attr.id, {
        displayName: attr.displayName,
        dataType: attr.dataType,
        unit: attr.unit ?? null,
        options: updatedOptions,
        rangeBounds: attr.rangeBounds ?? null,
        categoryScope: attr.categoryScope ?? null,
        isFilterable: attr.isFilterable,
        isSearchable: attr.isSearchable,
        isRequired: attr.isRequired,
      });

      queryClient.invalidateQueries({ queryKey: ['attributes', tenantId] });
      if (attr.dataType === CatalogAttributeDataType.MultiSelect) {
        const current = draft?.attrValues[attr.key];
        const arr = Array.isArray(current) ? current : [];
        updateAttr(attr.key, arr.includes(value) ? arr : [...arr, value]);
      } else {
        updateAttr(attr.key, value);
      }
      setInlineOptionAttrId(null);
      setInlineOptionText('');
      toast.success(
        tr(
          locale,
          `"${rawLabel}" seçimi əlavə edildi`,
          `Option "${rawLabel}" added`,
          `Вариант «${rawLabel}» добавлен`,
        ),
      );
    } catch (err) {
      toast.error(extractProblemMessage(err));
    } finally {
      setInlineAttrSavingId(null);
    }
  }

  async function handleExpandRangeBounds(attr: AttributeDefinitionResponse, targetValue: number) {
    if (!tenantId || !attr.rangeBounds) return;
    const nextMin = Math.min(attr.rangeBounds.min, targetValue);
    const nextMax = Math.max(attr.rangeBounds.max, targetValue);
    setInlineAttrSavingId(attr.id);
    try {
      await catalogApi.updateAttribute(tenantId, attr.id, {
        displayName: attr.displayName,
        dataType: attr.dataType,
        unit: attr.unit ?? null,
        options: attr.options ?? null,
        rangeBounds: {
          min: nextMin,
          max: nextMax,
          step: attr.rangeBounds.step,
        },
        categoryScope: attr.categoryScope ?? null,
        isFilterable: attr.isFilterable,
        isSearchable: attr.isSearchable,
        isRequired: attr.isRequired,
      });
      queryClient.invalidateQueries({ queryKey: ['attributes', tenantId] });
      toast.success(
        tr(
          locale,
          `Aralıq yeniləndi: ${nextMin} – ${nextMax}`,
          `Range expanded: ${nextMin} – ${nextMax}`,
          `Диапазон расширен: ${nextMin} – ${nextMax}`,
        ),
      );
    } catch (err) {
      toast.error(extractProblemMessage(err));
    } finally {
      setInlineAttrSavingId(null);
    }
  }

  function renderInlineOptionAdder(attr: AttributeDefinitionResponse) {
    const isOpen = inlineOptionAttrId === attr.id;
    const isSaving = inlineAttrSavingId === attr.id;
    if (!isOpen) {
      return (
        <div style={{ marginTop: 6 }}>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            leadingIcon={<Plus size={14} />}
            onClick={() => {
              setInlineOptionAttrId(attr.id);
              setInlineOptionText('');
            }}
          >
            {tr(locale, 'Yeni seçim əlavə et', 'Add new option', 'Добавить вариант')}
          </Button>
        </div>
      );
    }
    return (
      <div style={{ display: 'flex', gap: 6, marginTop: 6, alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <TextInput
            type="text"
            value={inlineOptionText}
            onChange={(e) => setInlineOptionText(e.target.value)}
            placeholder={tr(locale, 'Məs: 256 GB', 'e.g. 256 GB', 'Напр.: 256 GB')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleQuickAddOption(attr);
              }
            }}
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={isSaving || !inlineOptionText.trim()}
          onClick={() => void handleQuickAddOption(attr)}
        >
          {t.common.add}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            setInlineOptionAttrId(null);
            setInlineOptionText('');
          }}
          aria-label={t.common.close}
          leadingIcon={<X size={14} />}
        />
      </div>
    );
  }

  function renderAttributeInput(attr: AttributeDefinitionResponse) {
    const current = draft?.attrValues[attr.key];

    if (attr.dataType === CatalogAttributeDataType.Select) {
      return (
        <div>
          <Select
            value={typeof current === 'string' ? current : ''}
            onChange={(e) => updateAttr(attr.key, e.target.value || null)}
            options={[
              { value: '', label: t.products.selectOption },
              ...(attr.options ?? []).map((opt) => ({
                value: opt.value,
                label: opt.label,
              })),
            ]}
          />
          {renderInlineOptionAdder(attr)}
        </div>
      );
    }

    if (attr.dataType === CatalogAttributeDataType.MultiSelect) {
      const selected = Array.isArray(current) ? current : [];
      return (
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(attr.options ?? []).map((opt) => {
              const active = selected.includes(opt.value);
              return (
                <Button
                  key={opt.value}
                  size="sm"
                  variant={active ? 'primary' : 'secondary'}
                  onClick={() => {
                    const next = active
                      ? selected.filter((v) => v !== opt.value)
                      : [...selected, opt.value];
                    updateAttr(attr.key, next);
                  }}
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
          {renderInlineOptionAdder(attr)}
        </div>
      );
    }

    if (attr.dataType === CatalogAttributeDataType.Range) {
      const min = attr.rangeBounds?.min ?? 0;
      const max = attr.rangeBounds?.max ?? 1000;
      const step = attr.rangeBounds?.step ?? 1;
      const hasNum = typeof current === 'number' && Number.isFinite(current);
      const numVal = hasNum ? Math.min(Math.max(current, min), max) : min;
      const pct = max > min ? ((numVal - min) / (max - min)) * 100 : 0;
      const outOfBounds = hasNum && (current < min || current > max);
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <TextInput
            type="number"
            step="any"
            value={typeof current === 'number' ? current : ''}
            trailing={attr.unit ?? undefined}
            onChange={(e) =>
              updateAttr(attr.key, e.target.value === '' ? null : Number(e.target.value))
            }
          />
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={numVal}
            onChange={(e) => updateAttr(attr.key, Number(e.target.value))}
            className="slider__input"
            style={{ '--fill': `${pct}%` } as React.CSSProperties}
          />
          {outOfBounds ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={inlineAttrSavingId === attr.id}
              onClick={() => void handleExpandRangeBounds(attr, current)}
            >
              {tr(
                locale,
                `Aralığı genişləndir (${Math.min(min, current)} – ${Math.max(max, current)})`,
                `Expand range (${Math.min(min, current)} – ${Math.max(max, current)})`,
                `Расширить диапазон (${Math.min(min, current)} – ${Math.max(max, current)})`,
              )}
            </Button>
          ) : null}
        </div>
      );
    }

    if (attr.dataType === CatalogAttributeDataType.Boolean) {
      const checked = current === true;
      return (
        <Switch
          checked={checked}
          onChange={(next) => updateAttr(attr.key, next)}
          label={checked ? t.common.yes : t.common.no}
        />
      );
    }

    return (
      <TextInput
        type="text"
        value={typeof current === 'string' ? current : ''}
        onChange={(e) => updateAttr(attr.key, e.target.value || null)}
      />
    );
  }

  const products = productsQuery.data?.items ?? [];
  const categories = categoriesQuery.data ?? [];
  const attributes = attributesQuery.data ?? [];

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.id, c.displayName);
    }
    return map;
  }, [categories]);

  const totalCount = productsQuery.data?.totalCount ?? 0;
  const totalPages = Math.max(1, productsQuery.data?.totalPages ?? 1);
  const safePage = Math.min(page, totalPages);
  const pagedProducts = products;

  const hasActiveFilters =
    search.trim().length > 0 || categoryFilter !== 'all' || statusFilter !== 'all';

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visibleIds = useMemo(() => pagedProducts.map((p) => p.id), [pagedProducts]);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedSet.has(id)) && !allVisibleSelected;

  function toggleSelectVisible() {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  function toggleSelectProduct(productId: string) {
    setSelectedIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  }

  const productColumns: TableColumn<ProductResponse>[] = [
    ...(canManageCatalog
      ? [
          {
            key: 'select',
            header: (
              <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someVisibleSelected;
                  }}
                  onChange={toggleSelectVisible}
                  aria-label={tr(
                    locale,
                    'Səhifədəki bütün məhsulları seç',
                    'Select all visible products',
                    'Выбрать все товары на странице',
                  )}
                  style={{ width: 16, height: 16, cursor: 'pointer', accentColor: 'var(--blue-600)' }}
                />
              </div>
            ),
            render: (product: ProductResponse) => (
              <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={selectedSet.has(product.id)}
                  onChange={() => toggleSelectProduct(product.id)}
                  aria-label={`${tr(locale, 'Seç', 'Select', 'Выбрать')}: ${product.title}`}
                  style={{ width: 16, height: 16, cursor: 'pointer', accentColor: 'var(--blue-600)' }}
                />
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'product',
      header: t.products.colProduct,
      render: (product) => {
        const thumb = product.imageUrls[0];
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 'var(--r-small)',
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                flexShrink: 0,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 2,
              }}
            >
              {thumb ? (
                <img
                  src={resolveMediaUrl(thumb)}
                  alt={product.title}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <Package size={16} style={{ color: 'var(--text-3)' }} />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600,
                  color: 'var(--text)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {product.title}
              </div>
              <div
                style={{
                  fontFamily: 'monospace',
                  fontSize: 'var(--fs-12)',
                  color: 'var(--text-3)',
                }}
              >
                {product.sku}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'category',
      header: t.products.category,
      render: (product) => (
        <span style={{ color: 'var(--text-2)', fontSize: 'var(--fs-13)' }}>
          {categoryNameById.get(product.categoryId) ?? '—'}
        </span>
      ),
    },
    {
      key: 'price',
      header: t.products.colPrice,
      render: (product) => (
        <span className="tabular" style={{ fontWeight: 600 }}>
          {formatCurrency(product.price, product.currency)}
        </span>
      ),
    },
    {
      key: 'stock',
      header: t.products.colStock,
      render: (product) => <span className="tabular">{product.stockQuantity}</span>,
    },
    {
      key: 'status',
      header: t.common.status,
      render: (product) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const next =
              product.status === ProductStatus.Active
                ? ProductStatus.Draft
                : ProductStatus.Active;
            statusMutation.mutate({ productId: product.id, status: next });
          }}
          style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer' }}
          title={tr(
            locale,
            'Aktiv / Qaralama dəyiş',
            'Toggle Active / Draft',
            'Переключить Активен / Черновик',
          )}
        >
          <StatusBadge
            kind="product"
            value={product.status}
            label={productStatusLabel(product.status)}
          />
        </button>
      ),
    },
    {
      key: 'actions',
      header: t.common.actions,
      align: 'right',
      render: (product) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Button
            size="sm"
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation();
              duplicateProduct(product);
            }}
            aria-label={tr(
              locale,
              `Məhsulu kopyala: ${product.title}`,
              `Duplicate ${product.title}`,
              `Дублировать ${product.title}`,
            )}
            title={tr(locale, 'Kopyala', 'Duplicate', 'Дублировать')}
            leadingIcon={<Copy size={16} />}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              setDeletingProduct(product);
            }}
            aria-label={`${tr(locale, 'Sil', 'Delete', 'Удалить')} ${product.title}`}
            title={tr(locale, 'Sil', 'Delete', 'Удалить')}
            leadingIcon={<Trash2 size={16} />}
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation();
              resetVariantForm();
              setDraft(toDraftFromProduct(product));
            }}
            aria-label={`${t.common.edit} ${product.title}`}
            title={t.common.edit}
            leadingIcon={<Pencil size={16} />}
          />
        </div>
      ),
    },
  ];

  const attributeColumns: TableColumn<AttributeDefinitionResponse>[] = [
    {
      key: 'name',
      header: tr(locale, 'Atribut', 'Attribute', 'Атрибут'),
      render: (attr) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text)' }}>{attr.displayName}</div>
          <div
            style={{
              fontFamily: 'monospace',
              fontSize: 'var(--fs-12)',
              color: 'var(--text-3)',
            }}
          >
            {attr.key}
          </div>
        </div>
      ),
    },
    {
      key: 'dataType',
      header: tr(locale, 'Tip', 'Data Type', 'Тип данных'),
      render: (attr) => <Badge tone="info">{catalogDataTypeLabel(attr.dataType)}</Badge>,
    },
    {
      key: 'unit',
      header: tr(locale, 'Ölçü vahidi', 'Unit', 'Ед. изм.'),
      render: (attr) => (
        <span style={{ color: 'var(--text-2)', fontFamily: 'monospace' }}>
          {attr.unit || '—'}
        </span>
      ),
    },
    {
      key: 'flags',
      header: tr(locale, 'Xüsusiyyətlər', 'Capabilities', 'Свойства'),
      render: (attr) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {attr.isFilterable ? (
            <Badge tone="neutral">
              {tr(locale, 'Filtrlənən', 'Filterable', 'Фильтруемый')}
            </Badge>
          ) : null}
          {attr.isSearchable ? (
            <Badge tone="neutral">
              {tr(locale, 'Axtarılan', 'Searchable', 'Индексируемый')}
            </Badge>
          ) : null}
          {attr.isRequired ? (
            <Badge tone="warning">{t.common.required}</Badge>
          ) : null}
          {!attr.isFilterable && !attr.isSearchable && !attr.isRequired ? (
            <span style={{ color: 'var(--text-3)' }}>—</span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: t.common.actions,
      align: 'right',
      render: (attr) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Button
            size="sm"
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation();
              setEditingAttribute(attr);
              setAttrEditorOpen(true);
            }}
            aria-label={`${t.common.edit} ${attr.displayName}`}
            title={t.common.edit}
            leadingIcon={<Pencil size={16} />}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              setDeletingAttribute(attr);
            }}
            aria-label={`${tr(locale, 'Sil', 'Delete', 'Удалить')} ${attr.displayName}`}
            title={tr(locale, 'Sil', 'Delete', 'Удалить')}
            leadingIcon={<Trash2 size={16} />}
          />
        </div>
      ),
    },
  ];

  if (!accessLoading && (accessError || !canViewCatalog)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(locale, 'Bu bölməyə icazəniz yoxdur', 'Access Denied', 'Нет доступа к разделу')}
          description={tr(
            locale,
            'Məhsulları və atributları görmək üçün mağaza sahibi və ya catalog.read icazəsi tələb olunur.',
            'Viewing products and attributes requires store ownership or catalog.read permission.',
            'Для просмотра товаров и атрибутов требуется роль владельца или право catalog.read.',
          )}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{t.products.title}</h1>
          <p className="page-head__desc">{t.products.subtitle}</p>
        </div>
        <div className="page-head__actions">
          {canViewCatalog ? (
            <Button
              variant="secondary"
              disabled={exportingCsv}
              leadingIcon={<Download size={18} />}
              onClick={() => void handleExportCsv()}
            >
              {exportingCsv
                ? tr(locale, 'İxrac edilir...', 'Exporting...', 'Экспорт...')
                : tr(locale, 'CSV İxrac', 'Export CSV', 'Экспорт CSV')}
            </Button>
          ) : null}
          {canManageCatalog ? (
            <>
              <Button
                variant="secondary"
                leadingIcon={<FileSpreadsheet size={18} />}
                onClick={() => setCsvOpen(true)}
              >
                {tr(locale, 'CSV İdxal', 'Import CSV', 'Импорт CSV')}
              </Button>
              <Button
                variant="primary"
                data-help-key="addProduct"
                leadingIcon={<Plus size={18} />}
                onClick={startNewProduct}
              >
                {t.products.addProduct}
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <Tabs
        label={t.products.title}
        value={activeTab}
        onChange={setActiveTab}
        options={[
          {
            value: 'products',
            label: tr(locale, 'Məhsullar', 'Products', 'Товары'),
            badge: totalCount,
          },
          {
            value: 'attributes',
            label: tr(locale, 'Atributlar', 'Attributes', 'Атрибуты'),
            badge: attributes.length,
          },
        ]}
      />

      {activeTab === 'products' ? (
        <>
          <div className="filter-bar">
            <div className="filter-bar__search">
              <TextInput
                leading={<Search size={16} />}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={tr(
                  locale,
                  'Ad, SKU və ya slug üzrə axtar...',
                  'Search by title, SKU, or slug...',
                  'Поиск по названию, SKU или slug...',
                )}
                aria-label={tr(locale, 'Məhsul axtarışı', 'Search products', 'Поиск товаров')}
              />
            </div>
            <div style={{ minWidth: 200 }}>
              <Select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                aria-label={t.products.category}
                options={[
                  { value: 'all', label: t.storefront.allCategories },
                  ...categories.map((c) => ({ value: c.id, label: c.displayName })),
                ]}
              />
            </div>
            <div style={{ minWidth: 160 }}>
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label={t.common.status}
                options={[
                  { value: 'all', label: t.common.all },
                  { value: String(ProductStatus.Active), label: t.statuses.active },
                  { value: String(ProductStatus.Draft), label: t.statuses.draft },
                  { value: String(ProductStatus.Archived), label: t.statuses.archived },
                ]}
              />
            </div>
          </div>

          {canManageCatalog && selectedIds.length > 0 ? (
            <Panel
              style={{
                position: 'sticky',
                top: 12,
                zIndex: 20,
                borderColor: 'var(--blue-500)',
                background: 'var(--surface)',
                boxShadow: 'var(--shadow-raised)',
                padding: '14px 18px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Badge tone="info" dot>
                    <span className="tabular">
                      {selectedIds.length}{' '}
                      {tr(locale, 'seçilib', 'selected', 'выбрано')}
                    </span>
                  </Badge>
                  <span style={{ fontSize: 'var(--fs-13)', fontWeight: 650, color: 'var(--text)' }}>
                    {tr(
                      locale,
                      'Toplu Əməliyyat Paneli',
                      'Bulk Actions',
                      'Массовые действия',
                    )}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 185 }}>
                    <Select
                      value={bulkAction}
                      onChange={(e) => setBulkAction(e.target.value as BulkProductActionType)}
                      aria-label={tr(
                        locale,
                        'Toplu əməliyyat növü',
                        'Bulk action type',
                        'Тип массового действия',
                      )}
                      options={[
                        {
                          value: 'SetStatus',
                          label: tr(locale, 'Status dəyiş', 'Change status', 'Изменить статус'),
                        },
                        {
                          value: 'AdjustPricePercent',
                          label: tr(locale, 'Qiymət % (+/-)', 'Adjust price % (+/-)', 'Цена % (+/-)'),
                        },
                        {
                          value: 'SetCategory',
                          label: tr(locale, 'Kateqoriya dəyiş', 'Change category', 'Сменить категорию'),
                        },
                        {
                          value: 'SetStock',
                          label: tr(locale, 'Stok təyin et', 'Set stock', 'Установить остаток'),
                        },
                        {
                          value: 'AdjustStockDelta',
                          label: tr(locale, 'Stok +/-', 'Adjust stock +/-', 'Остаток +/-'),
                        },
                      ]}
                    />
                  </div>

                  {bulkAction === 'SetStatus' ? (
                    <div style={{ minWidth: 150 }}>
                      <Select
                        value={String(bulkStatus)}
                        onChange={(e) =>
                          setBulkStatus(Number(e.target.value) as ProductStatusValue)
                        }
                        aria-label={t.common.status}
                        options={[
                          { value: String(ProductStatus.Active), label: t.statuses.active },
                          { value: String(ProductStatus.Draft), label: t.statuses.draft },
                          { value: String(ProductStatus.Archived), label: t.statuses.archived },
                        ]}
                      />
                    </div>
                  ) : null}

                  {bulkAction === 'AdjustPricePercent' ? (
                    <div style={{ width: 140 }}>
                      <TextInput
                        type="number"
                        step="0.1"
                        value={bulkPricePercent}
                        onChange={(e) => setBulkPricePercent(e.target.value)}
                        trailing="%"
                        placeholder="+10 / -15"
                        aria-label={tr(
                          locale,
                          'Qiymət faiz dəyişimi',
                          'Price percent delta',
                          'Процент изменения цены',
                        )}
                      />
                    </div>
                  ) : null}

                  {bulkAction === 'SetCategory' ? (
                    <div style={{ minWidth: 185 }}>
                      <Select
                        value={bulkCategoryId || categories[0]?.id || ''}
                        onChange={(e) => setBulkCategoryId(e.target.value)}
                        aria-label={t.products.category}
                        options={categories.map((c) => ({
                          value: c.id,
                          label: c.displayName,
                        }))}
                      />
                    </div>
                  ) : null}

                  {bulkAction === 'SetStock' ? (
                    <div style={{ width: 130 }}>
                      <TextInput
                        type="number"
                        min="0"
                        step="1"
                        value={bulkStockQuantity}
                        onChange={(e) => setBulkStockQuantity(e.target.value)}
                        aria-label={t.products.stock}
                      />
                    </div>
                  ) : null}

                  {bulkAction === 'AdjustStockDelta' ? (
                    <div style={{ width: 130 }}>
                      <TextInput
                        type="number"
                        step="1"
                        value={bulkStockDelta}
                        onChange={(e) => setBulkStockDelta(e.target.value)}
                        placeholder="+5 / -2"
                        aria-label={tr(locale, 'Stok fərqi', 'Stock delta', 'Дельта остатка')}
                      />
                    </div>
                  ) : null}

                  <Button
                    variant="primary"
                    size="sm"
                    disabled={bulkActionMutation.isPending}
                    onClick={handleApplyBulkAction}
                  >
                    {bulkActionMutation.isPending
                      ? t.common.saving
                      : tr(locale, 'Tətbiq et', 'Apply', 'Применить')}
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={bulkActionMutation.isPending}
                    onClick={() => setSelectedIds([])}
                    leadingIcon={<X size={14} />}
                  >
                    {tr(locale, 'Seçimi təmizlə', 'Clear selection', 'Сбросить выбор')}
                  </Button>
                </div>
              </div>
            </Panel>
          ) : null}

          {productsQuery.isError ? (
            <ErrorState
              title={tr(
                locale,
                'Məlumatı yükləmək mümkün olmadı',
                'Failed to load products',
                'Не удалось загрузить товары',
              )}
              description={tr(
                locale,
                'Serverlə əlaqə və ya sorğu zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.',
                'Could not fetch products. Please try again.',
                'Не удалось получить список товаров. Пожалуйста, попробуйте ещё раз.',
              )}
              retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
              onRetry={() => void productsQuery.refetch()}
            />
          ) : (
            <Panel flush>
              <Table
                columns={productColumns}
                data={pagedProducts}
                rowKey={(p) => p.id}
                loading={accessLoading || productsQuery.isLoading}
                onRowClick={(product) => {
                  resetVariantForm();
                  setDraft(toDraftFromProduct(product));
                }}
                emptyTitle={
                  hasActiveFilters ? t.storefront.emptyTitle : t.products.emptyTitle
                }
                emptyDescription={
                  hasActiveFilters ? t.storefront.emptyDesc : t.products.emptyDesc
                }
                emptyActions={
                  hasActiveFilters ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSearch('');
                        setCategoryFilter('all');
                        setStatusFilter('all');
                        setPage(1);
                      }}
                    >
                      {t.storefront.clearFilters}
                    </Button>
                  ) : canManageCatalog ? (
                    <Button
                      variant="primary"
                      leadingIcon={<Plus size={18} />}
                      onClick={startNewProduct}
                    >
                      {t.products.addProduct}
                    </Button>
                  ) : undefined
                }
              />
              {!accessLoading && !productsQuery.isLoading && totalCount > 0 ? (
                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  onPageChange={setPage}
                  label={tr(
                    locale,
                    `Səhifə ${safePage} / ${totalPages} · Cəmi ${totalCount}`,
                    `Page ${safePage} / ${totalPages} · Total ${totalCount}`,
                    `Страница ${safePage} / ${totalPages} · Всего ${totalCount}`,
                  )}
                />
              ) : null}
            </Panel>
          )}
        </>
      ) : attributesQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Məlumatı yükləmək mümkün olmadı',
            'Failed to load attributes',
            'Не удалось загрузить атрибуты',
          )}
          description={tr(
            locale,
            'Serverlə əlaqə və ya sorğu zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.',
            'Could not fetch attributes. Please try again.',
            'Не удалось получить список атрибутов. Пожалуйста, попробуйте ещё раз.',
          )}
          retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
          onRetry={() => void attributesQuery.refetch()}
        />
      ) : (
        <>
          <div className="filter-bar" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)', margin: 0 }}>
              {tr(
                locale,
                'Məhsullar üçün fərdi seçimlər, aralıqlar və xüsusiyyətlər yaradın və ya redaktə edin.',
                'Create or customize attribute definitions, choices, and numeric ranges for your catalog.',
                'Создавайте и редактируйте атрибуты, списки вариантов и диапазоны для вашего каталога.',
              )}
            </p>
            <Button
              variant="secondary"
              leadingIcon={<Plus size={16} />}
              onClick={() => {
                setEditingAttribute(null);
                setAttrEditorOpen(true);
              }}
            >
              {tr(locale, 'Yeni Atribut', 'New Attribute', 'Новый атрибут')}
            </Button>
          </div>
          <Panel flush>
            <Table
              columns={attributeColumns}
              data={attributes}
              rowKey={(attr) => attr.id}
              loading={accessLoading || attributesQuery.isLoading}
              onRowClick={(attr) => {
                setEditingAttribute(attr);
                setAttrEditorOpen(true);
              }}
              emptyTitle={tr(
                locale,
                'Hələ dinamik atribut yoxdur',
                'No dynamic attributes yet',
                'Динамических атрибутов пока нет',
              )}
              emptyDescription={t.products.noDynamicAttrsHint}
            />
          </Panel>
        </>
      )}

      <Modal
        open={Boolean(draft)}
        onClose={closeProductModal}
        size="lg"
        title={draft?.title || t.products.untitledProduct}
        description={draft?.id ? t.products.editProduct : t.products.newProduct}
        footer={
          draft ? (
            <>
              <div style={{ minWidth: 160 }}>
                <Select
                  value={String(draft.status)}
                  onChange={(e) => {
                    const nextStatus = Number(e.target.value) as ProductStatusValue;
                    if (draft.id) {
                      statusMutation.mutate({ productId: draft.id, status: nextStatus });
                    } else {
                      setDraft({ ...draft, status: nextStatus });
                    }
                  }}
                  aria-label={t.common.status}
                  options={[
                    { value: String(ProductStatus.Draft), label: t.statuses.draft },
                    { value: String(ProductStatus.Active), label: t.statuses.active },
                    { value: String(ProductStatus.Archived), label: t.statuses.archived },
                  ]}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Button variant="secondary" onClick={closeProductModal}>
                  {t.common.cancel}
                </Button>
                <Button
                  variant="primary"
                  disabled={saveMutation.isPending}
                  onClick={handleSaveProduct}
                >
                  {saveMutation.isPending
                    ? t.products.savingProduct
                    : draft.id
                      ? t.products.saveChanges
                      : t.products.createProduct}
                </Button>
              </div>
            </>
          ) : undefined
        }
      >
        {draft ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <FormSection
              title={tr(
                locale,
                'Əsas Məhsul Məlumatları',
                'Core Product Details',
                'Основные данные товара',
              )}
              columns={2}
              aside={
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={
                    !canManageCatalog ||
                    !draft.title.trim() ||
                    enrichProductMutation.isPending
                  }
                  leadingIcon={
                    enrichProductMutation.isPending ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Sparkles size={14} />
                    )
                  }
                  onClick={() => enrichProductMutation.mutate()}
                >
                  {enrichProductMutation.isPending
                    ? tr(locale, 'Doldurulur...', 'Filling...', 'Заполнение...')
                    : tr(locale, 'Memar ilə Doldur', 'Fill with Memar', 'Заполнить с Мемар')}
                </Button>
              }
            >
              <div style={{ gridColumn: '1 / -1' }}>
                <Field label={t.products.productTitle}>
                  {(id) => (
                    <TextInput
                      id={id}
                      data-autofocus
                      type="text"
                      value={draft.title}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          title: e.target.value,
                          slug: draft.id ? draft.slug : slugify(e.target.value),
                        })
                      }
                    />
                  )}
                </Field>
              </div>

              <Field label={t.products.sku}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="text"
                    value={draft.sku}
                    onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                  />
                )}
              </Field>

              <Field label={t.products.slug}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="text"
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                  />
                )}
              </Field>

              <div style={{ gridColumn: '1 / -1' }}>
                <Field label={t.products.category}>
                  {(id) => (
                    <Select
                      id={id}
                      value={draft.categoryId}
                      onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
                      options={[
                        { value: '', label: t.products.selectCategory },
                        ...categories.map((c) => ({ value: c.id, label: c.displayName })),
                      ]}
                    />
                  )}
                </Field>
              </div>

              <Field label={t.products.price}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    step="0.01"
                    value={draft.price}
                    onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                  />
                )}
              </Field>

              <Field
                label={tr(
                  locale,
                  'Köhnə Qiymət (Endirim)',
                  'Compare-At Price',
                  'Старая цена',
                )}
              >
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={tr(locale, 'İstəyə bağlı', 'Optional', 'Необязательно')}
                    value={draft.compareAtPrice}
                    onChange={(e) => setDraft({ ...draft, compareAtPrice: e.target.value })}
                  />
                )}
              </Field>

              <Field label={t.products.currency}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="text"
                    value={draft.currency}
                    onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                  />
                )}
              </Field>

              <Field label={t.products.stock}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    value={draft.stockQuantity}
                    onChange={(e) =>
                      setDraft({ ...draft, stockQuantity: Number(e.target.value) })
                    }
                  />
                )}
              </Field>

              <div style={{ gridColumn: '1 / -1' }}>
                <Field label={t.products.description}>
                  {(id) => (
                    <textarea
                      id={id}
                      rows={2}
                      value={draft.description}
                      onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        border: '1px solid var(--border-strong)',
                        borderRadius: 'var(--r-control)',
                        background: 'var(--surface)',
                        color: 'var(--text)',
                        fontSize: 'var(--fs-14)',
                        resize: 'vertical',
                      }}
                    />
                  )}
                </Field>
              </div>
            </FormSection>

            <FormSection title={t.products.dropzoneTitle} columns={1}>
              <div
                data-help-key="mediaUpload"
                data-help-label={t.products.dropzoneTitle}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileUpload(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '1.5px dashed var(--border-strong)',
                  borderRadius: 'var(--r-card)',
                  background: 'var(--surface-2)',
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => handleFileUpload(e.target.files)}
                />
                <CloudUpload size={20} style={{ color: 'var(--text-3)' }} />
                <p style={{ fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--text)' }}>
                  {uploading ? t.products.uploadingAssets : t.products.dropzoneTitle}
                </p>
                <p style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                  {t.products.dropzoneHint} {draft.sku || t.products.untitledProduct}
                </p>
                {draft.imageUrls.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 10,
                      marginTop: 8,
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {draft.imageUrls.map((url, idx) => (
                      <div
                        key={idx}
                        style={{
                          position: 'relative',
                          width: 56,
                          height: 56,
                          borderRadius: 'var(--r-small)',
                          border: '1px solid var(--border)',
                          background: 'var(--surface)',
                          padding: 4,
                        }}
                      >
                        <img
                          src={resolveMediaUrl(url)}
                          alt=""
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              imageUrls: draft.imageUrls.filter((_, i) => i !== idx),
                            })
                          }
                          aria-label={tr(locale, 'Şəkli sil', 'Remove image', 'Удалить изображение')}
                          style={{
                            position: 'absolute',
                            top: -6,
                            right: -6,
                            width: 20,
                            height: 20,
                            borderRadius: 'var(--r-pill)',
                            border: '1px solid var(--border)',
                            background: 'var(--surface)',
                            color: 'var(--text)',
                            display: 'grid',
                            placeItems: 'center',
                            padding: 0,
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </FormSection>

            {(() => {
              const selectedCategorySlug =
                categories.find((c) => c.id === draft.categoryId)?.slug?.toLowerCase() ?? null;
              const applicableAttributes = attributes.filter(
                (attr) =>
                  !attr.categoryScope ||
                  attr.categoryScope.length === 0 ||
                  !selectedCategorySlug ||
                  attr.categoryScope.some((s) => s.toLowerCase() === selectedCategorySlug),
              );

              return (
                <FormSection
                  title={`${t.products.dynamicAttributes} (${applicableAttributes.length})`}
                  columns={2}
                  aside={
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      leadingIcon={<Plus size={16} />}
                      onClick={() => {
                        setEditingAttribute(null);
                        setAttrEditorOpen(true);
                      }}
                    >
                      {tr(locale, 'Yeni atribut yarat', 'Create attribute', 'Создать атрибут')}
                    </Button>
                  }
                >
                  {applicableAttributes.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
                        {t.products.noDynamicAttrsHint}
                      </p>
                    </div>
                  ) : (
                    applicableAttributes.map((attr) => (
                      <Field
                        key={attr.id}
                        label={`${attr.displayName} (${attr.key})`}
                        aside={
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontSize: 'var(--fs-11)',
                              color: 'var(--text-3)',
                            }}
                          >
                            {catalogDataTypeLabel(attr.dataType)}
                            {attr.isRequired ? ` · ${t.common.required}` : ''}
                          </span>
                        }
                      >
                        {() => renderAttributeInput(attr)}
                      </Field>
                    ))
                  )}
                </FormSection>
              );
            })()}

            {draft.id ? (
              <FormSection
                title={
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Layers size={16} style={{ color: 'var(--text-2)' }} />
                    <span>
                      {tr(
                        locale,
                        `Məhsul Variantları (${(variantsQuery.data ?? []).length})`,
                        `Product Variants (${(variantsQuery.data ?? []).length})`,
                        `Варианты товара (${(variantsQuery.data ?? []).length})`,
                      )}
                    </span>
                  </span>
                }
                columns={1}
                aside={
                  <Button
                    size="sm"
                    variant="secondary"
                    leadingIcon={<Plus size={16} />}
                    onClick={() =>
                      variantFormOpen ? resetVariantForm() : openNewVariantForm()
                    }
                  >
                    {variantFormOpen ? t.common.close : t.common.add}
                  </Button>
                }
              >
                {variantsModuleDisabled ? (
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--r-control)',
                      border: '1px solid var(--amber-line)',
                      background: 'var(--amber-50)',
                      color: 'var(--amber-700)',
                      fontSize: 'var(--fs-12)',
                    }}
                  >
                    {tr(
                      locale,
                      'Məhsul Variantları modulu hazırda aktiv mağaza konfiqurasiyasında söndürülüb. Alıcıların vitrində variant seçə bilməsi üçün Konfiqurasiya Studiyasında onu aktivləşdirib yayımlayın.',
                      'Product Variants module is currently disabled in the active store configuration. Enable it in Configuration Studio and publish live so shoppers can select variants.',
                      'Модуль «Варианты товаров» сейчас отключён в активной конфигурации магазина. Включите его в Студии конфигурации и опубликуйте, чтобы покупатели могли выбирать варианты.',
                    )}
                  </div>
                ) : null}

                {variantFormOpen ? (
                  <Panel>
                    <FormSection
                      title={
                        editingVariantId
                          ? tr(
                              locale,
                              'Variantı Redaktə Et',
                              'Edit Variant',
                              'Редактировать вариант',
                            )
                          : tr(locale, 'Yeni Variant', 'New Variant', 'Новый вариант')
                      }
                      columns={3}
                      footer={
                        <>
                          <Button size="sm" variant="secondary" onClick={resetVariantForm}>
                            {t.common.cancel}
                          </Button>
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={
                              saveVariantMutation.isPending ||
                              !variantName.trim() ||
                              !variantSku.trim()
                            }
                            onClick={handleSaveVariant}
                          >
                            {saveVariantMutation.isPending ? t.common.saving : t.common.save}
                          </Button>
                        </>
                      }
                    >
                      <Field label={tr(locale, 'Variant Adı', 'Variant Name', 'Название варианта')}>
                        {(id) => (
                          <TextInput
                            id={id}
                            type="text"
                            value={variantName}
                            onChange={(e) => setVariantName(e.target.value)}
                            placeholder="256 GB · Black"
                          />
                        )}
                      </Field>
                      <Field label="SKU">
                        {(id) => (
                          <TextInput
                            id={id}
                            type="text"
                            value={variantSku}
                            onChange={(e) => setVariantSku(e.target.value)}
                            placeholder="SKU-256-BLK"
                          />
                        )}
                      </Field>
                      <Field label={t.products.stock}>
                        {(id) => (
                          <TextInput
                            id={id}
                            type="number"
                            min="0"
                            value={variantStock}
                            onChange={(e) => setVariantStock(e.target.value)}
                          />
                        )}
                      </Field>
                      <Field label={t.products.price}>
                        {(id) => (
                          <TextInput
                            id={id}
                            type="number"
                            step="0.01"
                            min="0"
                            value={variantPrice}
                            onChange={(e) => setVariantPrice(e.target.value)}
                          />
                        )}
                      </Field>
                      <Field label={tr(locale, 'Köhnə Qiymət', 'Compare At', 'Старая цена')}>
                        {(id) => (
                          <TextInput
                            id={id}
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="—"
                            value={variantCompareAt}
                            onChange={(e) => setVariantCompareAt(e.target.value)}
                          />
                        )}
                      </Field>
                    </FormSection>
                  </Panel>
                ) : null}

                {(variantsQuery.data ?? []).length === 0 ? (
                  <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
                    {tr(
                      locale,
                      'Hələ variant yoxdur. Ayrı qiymət və stok ilə ölçü, yaddaş və ya rəng variantı əlavə edin.',
                      'No variants yet. Add size, storage, or color variants with separate price & stock.',
                      'Вариантов пока нет. Добавьте варианты размера, памяти или цвета с отдельной ценой и остатком.',
                    )}
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(variantsQuery.data ?? []).map((v) => (
                      <div
                        key={v.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 'var(--r-control)',
                          border: '1px solid var(--border)',
                          background: 'var(--surface)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span style={{ fontWeight: 600, color: 'var(--text)' }}>
                              {v.name}
                            </span>
                            <span
                              style={{
                                fontFamily: 'monospace',
                                fontSize: 'var(--fs-12)',
                                color: 'var(--text-3)',
                              }}
                            >
                              {v.sku}
                            </span>
                            <StatusBadge
                              kind="boolean"
                              value={v.isActive}
                              label={v.isActive ? t.statuses.active : t.statuses.hidden}
                            />
                          </div>
                          <div
                            className="tabular"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              fontFamily: 'monospace',
                              fontSize: 'var(--fs-12)',
                              color: 'var(--text-2)',
                              marginTop: 4,
                            }}
                          >
                            <span style={{ color: 'var(--text)', fontWeight: 600 }}>
                              {formatCurrency(v.price, draft.currency)}
                            </span>
                            {v.compareAtPrice != null && v.compareAtPrice > v.price ? (
                              <span style={{ textDecoration: 'line-through' }}>
                                {formatCurrency(v.compareAtPrice, draft.currency)}
                              </span>
                            ) : null}
                            <span>·</span>
                            <span>
                              {tr(locale, 'Stok', 'Stock', 'Остаток')}: {v.stockQuantity}
                            </span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEditVariantForm(v)}
                            aria-label={t.common.edit}
                            leadingIcon={<Pencil size={16} />}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={deleteVariantMutation.isPending}
                            onClick={() => deleteVariantMutation.mutate(v.id)}
                            aria-label={tr(locale, 'Variantı sil', 'Delete variant', 'Удалить вариант')}
                            leadingIcon={<Trash2 size={16} />}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </FormSection>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <AttributeEditorModal
        open={attrEditorOpen}
        onClose={() => {
          setAttrEditorOpen(false);
          setEditingAttribute(null);
        }}
        tenantId={tenantId!}
        attribute={editingAttribute}
        categories={categories}
      />

      <ConfirmDialog
        open={Boolean(deletingAttribute)}
        onClose={() => setDeletingAttribute(null)}
        onConfirm={() => {
          if (deletingAttribute) {
            deleteAttributeMutation.mutate(deletingAttribute.id);
          }
        }}
        tone="danger"
        loading={deleteAttributeMutation.isPending}
        title={tr(
          locale,
          `Atributu sil: ${deletingAttribute?.displayName ?? ''}`,
          `Delete attribute: ${deletingAttribute?.displayName ?? ''}`,
          `Удалить атрибут: ${deletingAttribute?.displayName ?? ''}`,
        )}
        description={tr(
          locale,
          'Bu atributu silmək istədiyinizə əminsiniz? Məhsullarda istifadə edilən atributları silmək mümkün deyil.',
          'Are you sure you want to delete this attribute? Attributes already used by products cannot be deleted.',
          'Вы уверены, что хотите удалить этот атрибут? Атрибуты, используемые в товарах, удалить нельзя.',
        )}
        confirmLabel={tr(locale, 'Sil', 'Delete', 'Удалить')}
      />

      <ConfirmDialog
        open={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        onConfirm={() => {
          if (deletingProduct) deleteProductMutation.mutate(deletingProduct.id);
        }}
        tone="danger"
        loading={deleteProductMutation.isPending}
        title={tr(
          locale,
          `Məhsulu sil: ${deletingProduct?.title ?? ''}`,
          `Delete product: ${deletingProduct?.title ?? ''}`,
          `Удалить товар: ${deletingProduct?.title ?? ''}`,
        )}
        description={tr(
          locale,
          'Bu məhsulu tamamilə silmək istədiyinizə əminsiniz?',
          'Are you sure you want to permanently delete this product?',
          'Вы уверены, что хотите навсегда удалить этот товар?',
        )}
        confirmLabel={tr(locale, 'Sil', 'Delete', 'Удалить')}
      />

      <CsvProductImportModal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        tenantId={tenantId!}
        categories={categories}
        onImported={() => {
          queryClient.invalidateQueries({ queryKey: ['products', tenantId] });
          queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
        }}
      />
    </div>
  );
}
