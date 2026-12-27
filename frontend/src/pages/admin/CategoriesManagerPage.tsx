import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { catalogApi } from '@/api/catalogApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Switch } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Modal } from '@/components/ui/Modal';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, slugify } from '@/lib/format';
import { TENANT_PERMISSIONS, type CategoryResponse } from '@/types/api';

export function CategoriesManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);
  const canManageCatalog = !accessLoading && !accessError && can(TENANT_PERMISSIONS.CatalogManage);

  const [modalOpen, setModalOpen] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<CategoryResponse | null>(null);
  const [editing, setEditing] = useState<CategoryResponse | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const categoriesQuery = useQuery({
    queryKey: ['categories', tenantId],
    queryFn: () => catalogApi.getCategories(tenantId!),
    enabled: Boolean(tenantId),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        parentId: parentId || null,
        slug: slug.trim(),
        displayName: displayName.trim(),
        sortOrder,
        isActive,
      };
      if (editing) {
        return catalogApi.updateCategory(tenantId!, editing.id, payload);
      }
      return catalogApi.createCategory(tenantId!, payload);
    },
    onSuccess: () => {
      toast.success(editing ? t.categories.savedUpdate : t.categories.savedCreate);
      queryClient.invalidateQueries({ queryKey: ['categories', tenantId] });
      closeModal();
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (cat: CategoryResponse) =>
      catalogApi.updateCategory(tenantId!, cat.id, {
        parentId: cat.parentId,
        slug: cat.slug,
        displayName: cat.displayName,
        sortOrder: cat.sortOrder,
        isActive: !cat.isActive,
      }),
    onSuccess: (updated) => {
      toast.success(
        `${updated.displayName}: ${updated.isActive ? t.statuses.active : t.statuses.hidden}`,
      );
      queryClient.invalidateQueries({ queryKey: ['categories', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (categoryId: string) => catalogApi.deleteCategory(tenantId!, categoryId),
    onSuccess: () => {
      toast.success(tr(locale, 'Kateqoriya silindi', 'Category deleted', 'Категория удалена'));
      setDeletingCategory(null);
      queryClient.invalidateQueries({ queryKey: ['categories', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function openCreate() {
    if (!canManageCatalog) return;
    setEditing(null);
    setDisplayName('');
    setSlug('');
    setParentId('');
    setSortOrder((categoriesQuery.data?.length ?? 0) + 1);
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(category: CategoryResponse) {
    if (!canManageCatalog) return;
    setEditing(category);
    setDisplayName(category.displayName);
    setSlug(category.slug);
    setParentId(category.parentId ?? '');
    setSortOrder(category.sortOrder);
    setIsActive(category.isActive);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  const categories = categoriesQuery.data ?? [];

  const columns: TableColumn<CategoryResponse>[] = [
    {
      key: 'name',
      header: t.categories.colNameHierarchy,
      render: (cat) => {
        const parent = categories.find((c) => c.id === cat.parentId);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {parent ? (
              <span
                style={{
                  color: 'var(--text-3)',
                  fontSize: 'var(--fs-12)',
                  fontFamily: 'monospace',
                }}
              >
                {parent.displayName} →
              </span>
            ) : null}
            <span style={{ fontWeight: 600, color: 'var(--text)' }}>{cat.displayName}</span>
          </div>
        );
      },
    },
    {
      key: 'slug',
      header: t.categories.colSlug,
      render: (cat) => (
        <span
          style={{
            color: 'var(--text-2)',
            fontSize: 'var(--fs-13)',
            fontFamily: 'monospace',
          }}
        >
          /{cat.slug}
        </span>
      ),
    },
    {
      key: 'sortOrder',
      header: t.categories.colSort,
      render: (cat) => (
        <span className="tabular" style={{ fontFamily: 'monospace', fontSize: 'var(--fs-13)' }}>
          {cat.sortOrder}
        </span>
      ),
    },
    {
      key: 'status',
      header: t.common.status,
      render: (cat) => (
        <StatusBadge
          kind="boolean"
          value={cat.isActive}
          label={cat.isActive ? t.statuses.active : t.statuses.hidden}
        />
      ),
    },
    {
      key: 'actions',
      header: t.common.actions,
      align: 'right',
      render: (cat) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Button
            size="sm"
            variant="secondary"
            disabled={!canManageCatalog}
            onClick={() => openEdit(cat)}
            aria-label={`${t.common.edit} ${cat.displayName}`}
            title={t.common.edit}
            leadingIcon={<Pencil size={16} />}
          />
          <Button
            size="sm"
            variant="ghost"
            disabled={!canManageCatalog || toggleActiveMutation.isPending}
            onClick={() => toggleActiveMutation.mutate(cat)}
            aria-label={`${cat.displayName} status`}
            leadingIcon={cat.isActive ? <EyeOff size={16} /> : <Eye size={16} />}
          />
          <Button
            size="sm"
            variant="ghost"
            disabled={!canManageCatalog}
            onClick={() => setDeletingCategory(cat)}
            aria-label={`${tr(locale, 'Sil', 'Delete', 'Удалить')} ${cat.displayName}`}
            title={tr(locale, 'Sil', 'Delete', 'Удалить')}
            leadingIcon={<Trash2 size={16} />}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{t.categories.title}</h1>
          <p className="page-head__desc">{t.categories.subtitle}</p>
        </div>
        <div className="page-head__actions">
          <Button
            variant="primary"
            disabled={!canManageCatalog}
            data-help-key="newCategory"
            leadingIcon={<Plus size={18} />}
            onClick={openCreate}
          >
            {t.categories.newCategory}
          </Button>
        </div>
      </div>

      {categoriesQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Məlumatı yükləmək mümkün olmadı',
            'Failed to load categories',
            'Не удалось загрузить категории',
          )}
          description={tr(
            locale,
            'Serverlə əlaqə və ya sorğu zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.',
            'Could not fetch categories. Please try again.',
            'Не удалось получить список категорий. Пожалуйста, попробуйте ещё раз.',
          )}
          retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
          onRetry={() => void categoriesQuery.refetch()}
        />
      ) : (
        <Panel flush>
          <Table
            columns={columns}
            data={categories}
            rowKey={(cat) => cat.id}
            loading={categoriesQuery.isLoading}
            emptyTitle={t.categories.emptyTitle}
            emptyDescription={t.categories.emptyDesc}
            emptyActions={
              canManageCatalog ? (
                <Button
                  variant="primary"
                  leadingIcon={<Plus size={18} />}
                  onClick={openCreate}
                >
                  {t.categories.createCategory}
                </Button>
              ) : undefined
            }
          />
        </Panel>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? t.categories.editTitle : t.categories.createTitle}
        footer={
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
            <Button variant="secondary" onClick={closeModal}>
              {t.common.cancel}
            </Button>
            <Button
              variant="primary"
              disabled={!canManageCatalog || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? t.common.saving : t.categories.saveCategory}
            </Button>
          </div>
        }
      >
        <FormSection
          title={tr(
            locale,
            'Kateqoriya Məlumatları',
            'Category Details',
            'Данные категории',
          )}
          columns={2}
        >
          <div style={{ gridColumn: '1 / -1' }}>
            <Field label={t.categories.displayNameLabel}>
              {(id) => (
                <TextInput
                  id={id}
                  data-autofocus
                  type="text"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    if (!editing) setSlug(slugify(e.target.value));
                  }}
                  placeholder={tr(locale, 'Noutbuklar', 'Laptops', 'Ноутбуки')}
                />
              )}
            </Field>
          </div>

          <Field label={t.categories.slugLabel}>
            {(id) => (
              <TextInput
                id={id}
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={tr(locale, 'noutbuklar', 'laptops', 'laptops')}
              />
            )}
          </Field>

          <Field label={t.categories.sortOrderLabel}>
            {(id) => (
              <TextInput
                id={id}
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            )}
          </Field>

          <div style={{ gridColumn: '1 / -1' }}>
            <Field label={t.categories.parentLabel}>
              {(id) => (
                <Select
                  id={id}
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  options={[
                    { value: '', label: t.categories.topLevel },
                    ...categories
                      .filter((c) => c.id !== editing?.id)
                      .map((c) => ({ value: c.id, label: c.displayName })),
                  ]}
                />
              )}
            </Field>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <Switch
              checked={isActive}
              onChange={setIsActive}
              label={t.categories.visibleOnStorefront}
            />
          </div>
        </FormSection>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingCategory)}
        onClose={() => setDeletingCategory(null)}
        onConfirm={() => {
          if (deletingCategory && canManageCatalog) deleteMutation.mutate(deletingCategory.id);
        }}
        tone="danger"
        loading={deleteMutation.isPending}
        title={tr(
          locale,
          `Kateqoriyanı sil: ${deletingCategory?.displayName ?? ''}`,
          `Delete category: ${deletingCategory?.displayName ?? ''}`,
          `Удалить категорию: ${deletingCategory?.displayName ?? ''}`,
        )}
        description={tr(
          locale,
          'İçində məhsul və ya alt-kateqoriya olmayan kateqoriya tamamilə silinəcək.',
          'Only categories without products or subcategories can be deleted.',
          'Можно удалить только категории без товаров и подкатегорий.',
        )}
        confirmLabel={tr(locale, 'Sil', 'Delete', 'Удалить')}
      />
    </div>
  );
}
