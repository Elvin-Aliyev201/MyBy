import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ExternalLink, Plus, Settings, Store } from 'lucide-react';
import { toast } from 'sonner';
import { tenantsApi } from '@/api/tenantsApi';
import { useAuthStore } from '@/stores/authStore';
import { useTranslation } from '@/i18n/useTranslation';
import {
  EmptyState,
  LoadingCardSkeleton,
  Modal,
  StatusPill,
} from '@/components/ui/Primitives';
import {
  extractProblemMessage,
  formatDateTime,
  slugify,
  tenantStatusLabel,
} from '@/lib/format';
import { TenantStatus } from '@/types/api';

export function StoresDashboardPage() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const setActiveTenantId = useAuthStore((s) => s.setActiveTenantId);
  const [createOpen, setCreateOpen] = useState(false);

  const createStoreSchema = useMemo(
    () =>
      z.object({
        name: z.string().min(2, t.stores.errNameMin),
        slug: z
          .string()
          .min(2, t.stores.errSlugFormat)
          .regex(/^[a-z0-9-]+$/, t.stores.errSlugFormat),
      }),
    [t],
  );

  type CreateStoreValues = z.infer<typeof createStoreSchema>;

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: tenantsApi.getMyTenants,
  });

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateStoreValues>({
    resolver: zodResolver(createStoreSchema),
    defaultValues: { name: '', slug: '' },
  });

  const createMutation = useMutation({
    mutationFn: tenantsApi.createTenant,
    onSuccess: (created) => {
      toast.success(`"${created.name}" ${t.stores.storeCreated}`);
      setActiveTenantId(created.id);
      queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
      reset();
      setCreateOpen(false);
    },
    onError: (err) => {
      toast.error(extractProblemMessage(err));
    },
  });

  const tenants = tenantsQuery.data ?? [];

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            {t.stores.title}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">
            {t.stores.subtitle}
          </p>
        </div>
        <button
          type="button"
          data-help-key="createStore"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 active:scale-[0.98] transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t.stores.createStore}</span>
        </button>
      </div>

      {tenantsQuery.isLoading ? (
        <LoadingCardSkeleton count={3} />
      ) : tenants.length === 0 ? (
        <EmptyState
          icon={<Store className="w-5 h-5" />}
          title={t.stores.emptyTitle}
          description={t.stores.emptyDesc}
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>{t.stores.createFirst}</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {tenants.map((tenant, idx) => {
            const isActive = tenant.status === TenantStatus.Active;
            return (
              <article
                key={tenant.id}
                className="bg-surface border border-outline rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-outline-strong transition-colors"
              >
                <div className="flex flex-col gap-4">
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-headline text-[18px] font-semibold text-on-surface truncate">
                        {tenant.name}
                      </h2>
                      <p className="font-mono text-[12px] text-on-surface-variant truncate">
                        /s/{tenant.slug}
                      </p>
                    </div>
                    <StatusPill
                      tone={isActive ? 'active' : 'draft'}
                      label={tenantStatusLabel(tenant.status)}
                      breathe={isActive}
                    />
                  </header>

                  <div className="p-3 bg-surface-container-low border border-outline rounded-lg flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-[11px] text-on-surface-variant">
                        {t.stores.activeConfig}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface">
                        {tenant.activeConfigVersionId
                          ? t.stores.publishedLive
                          : t.stores.notPublished}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-label text-[11px] text-on-surface-variant">
                        {t.stores.createdAt}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface tabular-nums">
                        {formatDateTime(tenant.createdAtUtc)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-label text-[11px] text-on-surface-variant">
                        {t.stores.storefrontUrl}
                      </span>
                      <Link
                        to={`/s/${tenant.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-on-surface hover:underline"
                      >
                        <span>{t.common.open}</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>

                <footer className="flex items-center gap-2 pt-3 border-t border-outline">
                  <Link
                    to={`/admin/stores/${tenant.id}/studio`}
                    data-help-key={idx === 0 ? 'openStudio' : undefined}
                    onClick={() => setActiveTenantId(tenant.id)}
                    className="flex-1 inline-flex items-center justify-center py-2 px-4 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 transition-opacity"
                  >
                    {t.stores.openStudio}
                  </Link>
                  <Link
                    to={`/admin/stores/${tenant.id}/products`}
                    onClick={() => setActiveTenantId(tenant.id)}
                    className="inline-flex items-center justify-center py-2 px-3 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container transition-colors"
                  >
                    {t.stores.catalogBtn}
                  </Link>
                  <Link
                    to={`/admin/stores/${tenant.id}/settings`}
                    onClick={() => setActiveTenantId(tenant.id)}
                    aria-label={`${tenant.name} ${t.admin.navSettings}`}
                    className="inline-flex items-center justify-center w-9 h-9 bg-surface border border-outline rounded hover:bg-surface-container transition-colors"
                  >
                    <Settings className="w-4 h-4 text-on-surface" />
                  </Link>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t.stores.modalTitle}
        subtitle={t.stores.modalSubtitle}
      >
        <form
          onSubmit={handleSubmit((values) => createMutation.mutate(values))}
          className="flex flex-col gap-4"
        >
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium text-on-surface">
              {t.stores.displayNameLabel}
            </span>
            <input
              type="text"
              placeholder={t.stores.displayNamePlaceholder}
              {...register('name', {
                onChange: (e) => setValue('slug', slugify(e.target.value)),
              })}
              className="w-full px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] focus:border-primary focus:outline-none"
            />
            {errors.name ? (
              <span className="font-mono text-[11px] text-status-error">
                {errors.name.message}
              </span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium text-on-surface">
              {t.stores.slugLabel}
            </span>
            <div className="flex items-center border border-outline rounded-sm bg-surface-container-low overflow-hidden focus-within:border-primary">
              <span className="px-3 py-2 font-mono text-[12px] text-on-surface-variant border-r border-outline">
                /s/
              </span>
              <input
                type="text"
                placeholder="apex-electronics"
                {...register('slug')}
                className="flex-1 px-3 py-2 bg-surface font-mono text-[13px] text-on-surface focus:outline-none"
              />
            </div>
            {errors.slug ? (
              <span className="font-mono text-[11px] text-status-error">
                {errors.slug.message}
              </span>
            ) : null}
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 bg-surface border border-outline rounded font-label text-[13px] text-on-surface hover:bg-surface-container"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
            >
              {createMutation.isPending ? t.stores.provisioning : t.stores.createStorefront}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
