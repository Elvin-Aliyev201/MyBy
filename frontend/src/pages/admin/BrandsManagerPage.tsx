import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { brandsApi } from '@/api/brandsApi';
import { EmptyState, LoadingCardSkeleton, Modal, StatusPill } from '@/components/ui/Primitives';
import { useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, resolveMediaUrl, slugify } from '@/lib/format';
import type { BrandResponse } from '@/types/api';

export function BrandsManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const isAz = locale === 'az';

  const copy = {
    title: isAz ? 'Brendlər' : 'Brands',
    subtitle: isAz
      ? 'Mağazanızdakı brendləri, loqoları və vitrin sıralamasını idarə edin.'
      : 'Manage store brands, logos, and storefront showcase ordering.',
    newBrand: isAz ? 'Yeni Brend' : 'New Brand',
    emptyTitle: isAz ? 'Hələ brend yoxdur' : 'No brands yet',
    emptyDesc: isAz
      ? 'Vitrin səhifəsində brend zolağı göstərmək üçün ilk brendinizi əlavə edin.'
      : 'Create your first brand to showcase trusted labels on the storefront.',
    createBrand: isAz ? 'Brend Yarat' : 'Create Brand',
    colBrand: isAz ? 'Brend' : 'Brand',
    colSlug: isAz ? 'Slug' : 'Slug',
    colSort: isAz ? 'Sıra' : 'Sort',
    editTitle: isAz ? 'Brendi Redaktə Et' : 'Edit Brand',
    createTitle: isAz ? 'Yeni Brend Yarat' : 'Create Brand',
    nameLabel: isAz ? 'Brendin Adı' : 'Brand Name',
    slugLabel: isAz ? 'Slug' : 'Slug',
    logoUrlLabel: isAz ? 'Loqo URL (İstəyə bağlı)' : 'Logo URL (Optional)',
    sortOrderLabel: isAz ? 'Sıralama Nömrəsi' : 'Sort Order',
    activeLabel: isAz ? 'Vitrində aktivdir' : 'Active on storefront',
    saveBrand: isAz ? 'Brendi Saxla' : 'Save Brand',
    savedUpdate: isAz ? 'Brend yeniləndi' : 'Brand updated',
    savedCreate: isAz ? 'Brend yaradıldı' : 'Brand created',
    deletedToast: isAz ? 'Brend silindi' : 'Brand deleted',
    nameRequired: isAz ? 'Brend adı və slug tələb olunur' : 'Brand name and slug are required',
    deleteAria: isAz ? 'Brendi sil' : 'Delete brand',
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BrandResponse | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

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
    setEditing(null);
    setName('');
    setSlug('');
    setLogoUrl('');
    setSortOrder((brandsQuery.data?.length ?? 0) + 1);
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(brand: BrandResponse) {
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
    if (!name.trim() || !slug.trim()) {
      toast.error(copy.nameRequired);
      return;
    }
    saveMutation.mutate();
  }

  const brands = brandsQuery.data ?? [];

  return (
    <div className="p-6 max-w-5xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            {copy.title}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">{copy.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          <span>{copy.newBrand}</span>
        </button>
      </div>

      {brandsQuery.isLoading ? (
        <LoadingCardSkeleton count={3} />
      ) : brands.length === 0 ? (
        <EmptyState
          icon={<Award className="w-5 h-5" />}
          title={copy.emptyTitle}
          description={copy.emptyDesc}
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.createBrand}</span>
            </button>
          }
        />
      ) : (
        <div className="glass-surface border border-outline rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colBrand}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colSlug}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colSort}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {t.common.status}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant text-right">
                  {t.common.actions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {brands.map((brand) => (
                <tr
                  key={brand.id}
                  className="hover:bg-surface-container-low transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-surface-container border border-outline shrink-0 overflow-hidden flex items-center justify-center p-1">
                        {brand.logoUrl ? (
                          <img
                            src={resolveMediaUrl(brand.logoUrl)}
                            alt={brand.name}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Award className="w-4 h-4 text-on-surface-variant" />
                        )}
                      </div>
                      <span className="font-label text-[13px] font-medium text-on-surface">
                        {brand.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-on-surface-variant">
                    /{brand.slug}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-on-surface tabular-nums">
                    {brand.sortOrder}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      tone={brand.isActive ? 'active' : 'neutral'}
                      label={brand.isActive ? t.statuses.active : t.statuses.hidden}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(brand)}
                        className="p-1.5 rounded border border-outline bg-surface hover:bg-surface-container text-on-surface"
                        aria-label={`${t.common.edit} ${brand.name}`}
                        title={t.common.edit}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(brand.id)}
                        className="p-1.5 rounded border border-outline bg-surface text-on-surface-variant hover:text-status-error hover:border-status-error/40 transition-colors"
                        aria-label={`${copy.deleteAria} ${brand.name}`}
                        title={copy.deleteAria}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? copy.editTitle : copy.createTitle}
      >
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">{copy.nameLabel}</span>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editing) setSlug(slugify(e.target.value));
              }}
              placeholder="Apple"
              className="px-3 py-2 border border-outline rounded-sm font-body text-[14px] focus:border-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">{copy.slugLabel}</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="apple"
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">{copy.sortOrderLabel}</span>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">{copy.logoUrlLabel}</span>
            <div className="flex items-center gap-2.5">
              <input
                type="text"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 px-3 py-2 border border-outline rounded-sm font-mono text-[12px] focus:border-primary focus:outline-none"
              />
              {logoUrl.trim() ? (
                <div className="w-9 h-9 rounded border border-outline bg-surface-container p-1 shrink-0 flex items-center justify-center overflow-hidden">
                  <img
                    src={resolveMediaUrl(logoUrl.trim())}
                    alt=""
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : null}
            </div>
          </label>

          <div className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-outline bg-surface-container-low">
            <span className="font-label text-[13px] font-medium text-on-surface">
              {copy.activeLabel}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((prev) => !prev)}
              className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                isActive ? 'bg-primary justify-end' : 'bg-outline-strong justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-on-primary" />
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-outline">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 border border-outline rounded font-label text-[13px]"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={handleSave}
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium disabled:opacity-50"
            >
              {saveMutation.isPending ? t.common.saving : copy.saveBrand}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
