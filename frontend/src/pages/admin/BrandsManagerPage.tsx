import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { brandsApi } from '@/api/brandsApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Switch } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Modal } from '@/components/ui/Modal';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, resolveMediaUrl, slugify } from '@/lib/format';
import { TENANT_PERMISSIONS, type BrandResponse } from '@/types/api';

export function BrandsManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);
  const canManageCatalog = !accessLoading && !accessError && can(TENANT_PERMISSIONS.CatalogManage);

  const copy = {
    title: tr(locale, 'Brendlər', 'Brands', 'Бренды'),
    subtitle: tr(
      locale,
      'Mağazanızdakı brendləri, loqoları və vitrin sıralamasını idarə edin.',
      'Manage store brands, logos, and storefront showcase ordering.',
      'Управляйте брендами магазина, логотипами и порядком отображения на витрине.',
    ),
    newBrand: tr(locale, 'Yeni Brend', 'New Brand', 'Новый бренд'),
    emptyTitle: tr(locale, 'Hələ brend yoxdur', 'No brands yet', 'Брендов пока нет'),
    emptyDesc: tr(
      locale,
      'Vitrin səhifəsində brend zolağı göstərmək üçün ilk brendinizi əlavə edin.',
      'Create your first brand to showcase trusted labels on the storefront.',
      'Добавьте первый бренд, чтобы отображать ленту брендов на витрине.',
    ),
    createBrand: tr(locale, 'Brend Yarat', 'Create Brand', 'Создать бренд'),
    colBrand: tr(locale, 'Brend', 'Brand', 'Бренд'),
    colSlug: 'Slug',
    colSort: tr(locale, 'Sıra', 'Sort', 'Порядок'),
    editTitle: tr(locale, 'Brendi Redaktə Et', 'Edit Brand', 'Редактировать бренд'),
    createTitle: tr(locale, 'Yeni Brend Yarat', 'Create Brand', 'Создать бренд'),
    sectionTitle: tr(locale, 'Brend Məlumatları', 'Brand Details', 'Данные бренда'),
    nameLabel: tr(locale, 'Brendin Adı', 'Brand Name', 'Название бренда'),
    slugLabel: 'Slug',
    logoUrlLabel: tr(
      locale,
      'Loqo URL (İstəyə bağlı)',
      'Logo URL (Optional)',
      'URL логотипа (необязательно)',
    ),
    sortOrderLabel: tr(locale, 'Sıralama Nömrəsi', 'Sort Order', 'Порядок сортировки'),
    activeLabel: tr(locale, 'Vitrində aktivdir', 'Active on storefront', 'Активен на витрине'),
    saveBrand: tr(locale, 'Brendi Saxla', 'Save Brand', 'Сохранить бренд'),
    savedUpdate: tr(locale, 'Brend yeniləndi', 'Brand updated', 'Бренд обновлён'),
    savedCreate: tr(locale, 'Brend yaradıldı', 'Brand created', 'Бренд создан'),
    deletedToast: tr(locale, 'Brend silindi', 'Brand deleted', 'Бренд удалён'),
    nameRequired: tr(
      locale,
      'Brend adı və slug tələb olunur',
      'Brand name and slug are required',
      'Название бренда и slug обязательны',
    ),
    deleteAria: tr(locale, 'Brendi sil', 'Delete brand', 'Удалить бренд'),
    deleteConfirmDesc: tr(
      locale,
      'Bu brend mağazadan silinəcək. Davam etmək istəyirsiniz?',
      'This brand will be removed from the store. Do you want to continue?',
      'Этот бренд будет удалён из магазина. Вы хотите продолжить?',
    ),
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BrandResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BrandResponse | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const brandsQuery = useQuery({
    queryKey: ['brands', tenantId],
    queryFn: () => brandsApi.getAdminBrands(tenantId!),
    enabled: Boolean(tenantId),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        logoUrl: logoUrl.trim() || null,
        sortOrder,
        isActive,
      };
      if (editing) {
        return brandsApi.updateBrand(tenantId!, editing.id, payload);
      }
      return brandsApi.createBrand(tenantId!, payload);
    },
    onSuccess: () => {
      toast.success(editing ? copy.savedUpdate : copy.savedCreate);
      queryClient.invalidateQueries({ queryKey: ['brands', tenantId] });
      closeModal();
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (brandId: string) => brandsApi.deleteBrand(tenantId!, brandId),
    onSuccess: () => {
      toast.success(copy.deletedToast);
      queryClient.invalidateQueries({ queryKey: ['brands', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function openCreate() {
    if (!canManageCatalog) return;
    setEditing(null);
    setName('');
    setSlug('');
    setLogoUrl('');
    setSortOrder((brandsQuery.data?.length ?? 0) + 1);
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(brand: BrandResponse) {
    if (!canManageCatalog) return;
    setEditing(brand);
    setName(brand.name);
    setSlug(brand.slug);
    setLogoUrl(brand.logoUrl ?? '');
    setSortOrder(brand.sortOrder);
    setIsActive(brand.isActive);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function handleSave() {
    if (!canManageCatalog) return;
    if (!name.trim() || !slug.trim()) {
      toast.error(copy.nameRequired);
      return;
    }
    saveMutation.mutate();
  }

  const brands = brandsQuery.data ?? [];

  const columns: TableColumn<BrandResponse>[] = [
    {
      key: 'brand',
      header: copy.colBrand,
      render: (brand) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 'var(--r-small)',
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              flexShrink: 0,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 4,
            }}
          >
            {brand.logoUrl ? (
              <img
                src={resolveMediaUrl(brand.logoUrl)}
                alt={brand.name}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            ) : (
              <Award size={16} style={{ color: 'var(--text-3)' }} />
            )}
          </div>
          <span style={{ fontWeight: 600, color: 'var(--text)' }}>{brand.name}</span>
        </div>
      ),
    },
    {
      key: 'slug',
      header: copy.colSlug,
      render: (brand) => (
        <span
          style={{
            color: 'var(--text-2)',
            fontSize: 'var(--fs-13)',
            fontFamily: 'monospace',
          }}
        >
          /{brand.slug}
        </span>
      ),
    },
    {
      key: 'sortOrder',
      header: copy.colSort,
      render: (brand) => (
        <span className="tabular" style={{ fontFamily: 'monospace', fontSize: 'var(--fs-13)' }}>
          {brand.sortOrder}
        </span>
      ),
    },
    {
      key: 'status',
      header: t.common.status,
      render: (brand) => (
        <StatusBadge
          kind="boolean"
          value={brand.isActive}
          label={brand.isActive ? t.statuses.active : t.statuses.hidden}
        />
      ),
    },
    {
      key: 'actions',
      header: t.common.actions,
      align: 'right',
      render: (brand) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Button
            size="sm"
            variant="secondary"
            disabled={!canManageCatalog}
            onClick={() => openEdit(brand)}
            aria-label={`${t.common.edit} ${brand.name}`}
            title={t.common.edit}
            leadingIcon={<Pencil size={16} />}
          />
          <Button
            size="sm"
            variant="danger"
            disabled={!canManageCatalog || deleteMutation.isPending}
            onClick={() => setDeleteTarget(brand)}
            aria-label={`${copy.deleteAria} ${brand.name}`}
            title={copy.deleteAria}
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
          <h1 className="page-head__title">{copy.title}</h1>
          <p className="page-head__desc">{copy.subtitle}</p>
        </div>
        <div className="page-head__actions">
          <Button
            variant="primary"
            disabled={!canManageCatalog}
            leadingIcon={<Plus size={18} />}
            onClick={openCreate}
          >
            {copy.newBrand}
          </Button>
        </div>
      </div>

      {brandsQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Məlumatı yükləmək mümkün olmadı',
            'Failed to load brands',
            'Не удалось загрузить бренды',
          )}
          description={tr(
            locale,
            'Serverlə əlaqə və ya sorğu zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.',
            'Could not fetch brands. Please try again.',
            'Не удалось получить список брендов. Пожалуйста, попробуйте ещё раз.',
          )}
          retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
          onRetry={() => void brandsQuery.refetch()}
        />
      ) : (
        <>
          <div className="filter-bar">
            <div className="filter-bar__search">
              <TextInput
                type="search"
                leading={<Search size={16} />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={tr(locale, 'Brend axtar...', 'Search brands...', 'Поиск брендов...')}
                aria-label={tr(locale, 'Brend axtar', 'Search brands', 'Поиск брендов')}
              />
            </div>
          </div>
          <Panel flush>
            <Table
              columns={columns}
              data={brands.filter((b) => {
                const q = searchTerm.trim().toLowerCase();
                return !q || b.name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q);
              })}
              rowKey={(brand) => brand.id}
              loading={brandsQuery.isLoading}
              emptyTitle={copy.emptyTitle}
              emptyDescription={copy.emptyDesc}
              emptyActions={
                canManageCatalog ? (
                  <Button
                    variant="primary"
                    leadingIcon={<Plus size={18} />}
                    onClick={openCreate}
                  >
                    {copy.createBrand}
                  </Button>
                ) : undefined
              }
            />
          </Panel>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? copy.editTitle : copy.createTitle}
        footer={
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
            <Button variant="secondary" onClick={closeModal}>
              {t.common.cancel}
            </Button>
            <Button
              variant="primary"
              disabled={!canManageCatalog || saveMutation.isPending}
              onClick={handleSave}
            >
              {saveMutation.isPending ? t.common.saving : copy.saveBrand}
            </Button>
          </div>
        }
      >
        <FormSection title={copy.sectionTitle} columns={2}>
          <div style={{ gridColumn: '1 / -1' }}>
            <Field label={copy.nameLabel}>
              {(id) => (
                <TextInput
                  id={id}
                  data-autofocus
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editing) setSlug(slugify(e.target.value));
                  }}
                  placeholder="Apple"
                />
              )}
            </Field>
          </div>

          <Field label={copy.slugLabel}>
            {(id) => (
              <TextInput
                id={id}
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="apple"
              />
            )}
          </Field>

          <Field label={copy.sortOrderLabel}>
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
            <Field label={copy.logoUrlLabel}>
              {(id) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <TextInput
                      id={id}
                      type="text"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  {logoUrl.trim() ? (
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 'var(--r-small)',
                        border: '1px solid var(--border)',
                        background: 'var(--surface-2)',
                        padding: 4,
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={resolveMediaUrl(logoUrl.trim())}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>
                  ) : null}
                </div>
              )}
            </Field>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <Switch
              checked={isActive}
              onChange={setIsActive}
              label={copy.activeLabel}
            />
          </div>
        </FormSection>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={copy.deleteAria}
        description={
          deleteTarget
            ? `${deleteTarget.name} (/${deleteTarget.slug}) — ${copy.deleteConfirmDesc}`
            : undefined
        }
        confirmLabel={copy.deleteAria}
        cancelLabel={t.common.cancel}
        tone="danger"
        loading={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget || !canManageCatalog) return;
          deleteMutation.mutate(deleteTarget.id, {
            onSettled: () => setDeleteTarget(null),
          });
        }}
      />
    </div>
  );
}
