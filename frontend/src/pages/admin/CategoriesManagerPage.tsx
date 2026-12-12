import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, FolderTree, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { catalogApi } from '@/api/catalogApi';
import { useTranslation } from '@/i18n/useTranslation';
import { EmptyState, Modal, StatusPill } from '@/components/ui/Primitives';
import { extractProblemMessage, slugify } from '@/lib/format';
import type { CategoryResponse } from '@/types/api';

export function CategoriesManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const [modalOpen, setModalOpen] = useState(false);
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

  function openCreate() {
    setEditing(null);
    setDisplayName('');
    setSlug('');
    setParentId('');
    setSortOrder((categoriesQuery.data?.length ?? 0) + 1);
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(category: CategoryResponse) {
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

  return (
    <div className="p-6 max-w-5xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            {t.categories.title}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">
            {t.categories.subtitle}
          </p>
        </div>
        <button
          type="button"
          data-help-key="newCategory"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          <span>{t.categories.newCategory}</span>
        </button>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          icon={<FolderTree className="w-5 h-5" />}
          title={t.categories.emptyTitle}
          description={t.categories.emptyDesc}
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>{t.categories.createCategory}</span>
            </button>
          }
        />
      ) : (
        <div className="glass-surface border border-outline rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {t.categories.colNameHierarchy}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {t.categories.colSlug}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {t.categories.colSort}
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
              {categories.map((cat) => {
                const parent = categories.find((c) => c.id === cat.parentId);
                return (
                  <tr
                    key={cat.id}
                    className="hover:bg-surface-container-low transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {parent ? (
                          <span className="font-mono text-[11px] text-on-surface-variant">
                            {parent.displayName} →
                          </span>
                        ) : null}
                        <span className="font-label text-[13px] font-medium text-on-surface">
                          {cat.displayName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface-variant">
                      /{cat.slug}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface tabular-nums">
                      {cat.sortOrder}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill
                        tone={cat.isActive ? 'active' : 'neutral'}
                        label={cat.isActive ? t.statuses.active : t.statuses.hidden}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          className="p-1.5 rounded border border-outline hover:bg-surface-container text-on-surface"
                          aria-label={`${t.common.edit} ${cat.displayName}`}
                          title={t.common.edit}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={toggleActiveMutation.isPending}
                          onClick={() => toggleActiveMutation.mutate(cat)}
                          className="p-1.5 rounded border border-outline hover:bg-surface-container text-on-surface-variant hover:text-on-surface"
                          aria-label={`${cat.displayName} status`}
                        >
                          {cat.isActive ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? t.categories.editTitle : t.categories.createTitle}
      >
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">
              {t.categories.displayNameLabel}
            </span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (!editing) setSlug(slugify(e.target.value));
              }}
              placeholder="Noutbuklar"
              className="px-3 py-2 border border-outline rounded-sm font-body text-[14px] focus:border-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.categories.slugLabel}
              </span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="noutbuklar"
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.categories.sortOrderLabel}
              </span>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px]"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">
              {t.categories.parentLabel}
            </span>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] bg-surface"
            >
              <option value="">{t.categories.topLevel}</option>
              {categories
                .filter((c) => c.id !== editing?.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.displayName}
                  </option>
                ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded-sm border-outline-strong text-primary focus:ring-primary"
            />
            <span className="font-label text-[13px] text-on-surface">
              {t.categories.visibleOnStorefront}
            </span>
          </label>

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
              onClick={() => saveMutation.mutate()}
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium disabled:opacity-50"
            >
              {saveMutation.isPending ? t.common.saving : t.categories.saveCategory}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
