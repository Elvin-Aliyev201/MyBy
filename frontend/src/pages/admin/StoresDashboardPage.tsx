import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ExternalLink, Plus, Settings, Store } from 'lucide-react';
import { toast } from 'sonner';
import { tenantsApi } from '@/api/tenantsApi';
import { useAuthStore } from '@/stores/authStore';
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

const createStoreSchema = z.object({
  name: z.string().min(2, 'Store name must be at least 2 characters'),
  slug: z
    .string()
    .min(2, 'Slug must be at least 2 characters')
    .regex(/^[a-z0-9-]+$/, 'Lowercase letters, digits, and hyphens only'),
});

type CreateStoreValues = z.infer<typeof createStoreSchema>;

export function StoresDashboardPage() {
  const queryClient = useQueryClient();
  const setActiveTenantId = useAuthStore((s) => s.setActiveTenantId);
  const [createOpen, setCreateOpen] = useState(false);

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
      toast.success(`Store "${created.name}" created`);
      setActiveTenantId(created.id);
      queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
      reset();
      setCreateOpen(false);
    },
    onError: (err) => {
      toast.error(extractProblemMessage(err, 'Failed to create store'));
    },
  });

  const tenants = tenantsQuery.data ?? [];

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            My Stores
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">
            Select a tenant storefront to configure its 6-slot layout, custom attributes, and catalog.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 active:scale-[0.98] transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Create Store</span>
        </button>
      </div>

      {tenantsQuery.isLoading ? (
        <LoadingCardSkeleton count={3} />
      ) : tenants.length === 0 ? (
        <EmptyState
          icon={<Store className="w-5 h-5" />}
          title="No storefronts yet"
          description="Create your first multi-tenant storefront to launch the Visual Configuration Studio and 6-Slot Discovery Engine."
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Store</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {tenants.map((tenant) => {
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
                        Active Config
                      </span>
                      <span className="font-mono text-[11px] text-on-surface">
                        {tenant.activeConfigVersionId ? 'Published Live' : 'Not Published'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-label text-[11px] text-on-surface-variant">
                        Created
                      </span>
                      <span className="font-mono text-[11px] text-on-surface tabular-nums">
                        {formatDateTime(tenant.createdAtUtc)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-label text-[11px] text-on-surface-variant">
                        Storefront URL
                      </span>
                      <Link
                        to={`/s/${tenant.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-on-surface hover:underline"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>

                <footer className="flex items-center gap-2 pt-3 border-t border-outline">
                  <Link
                    to={`/admin/stores/${tenant.id}/studio`}
                    onClick={() => setActiveTenantId(tenant.id)}
                    className="flex-1 inline-flex items-center justify-center py-2 px-4 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 transition-opacity"
                  >
                    Open Studio
                  </Link>
                  <Link
                    to={`/admin/stores/${tenant.id}/products`}
                    onClick={() => setActiveTenantId(tenant.id)}
                    className="inline-flex items-center justify-center py-2 px-3 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container transition-colors"
                  >
                    Catalog
                  </Link>
                  <Link
                    to={`/admin/stores/${tenant.id}/settings`}
                    onClick={() => setActiveTenantId(tenant.id)}
                    aria-label={`${tenant.name} Settings`}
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
        title="Create Storefront Tenant"
        subtitle="Provision a new vertical-agnostic merchant workspace with isolated catalog, config, and orders."
      >
        <form
          onSubmit={handleSubmit((values) => createMutation.mutate(values))}
          className="flex flex-col gap-4"
        >
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Store Display Name
            </span>
            <input
              type="text"
              placeholder="Apex Electronics"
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
              Storefront Slug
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
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
            >
              {createMutation.isPending ? 'Provisioning...' : 'Create Storefront'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
