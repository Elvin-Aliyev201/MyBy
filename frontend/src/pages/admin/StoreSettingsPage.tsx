import { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { tenantsApi } from '@/api/tenantsApi';
import { useTranslation } from '@/i18n/useTranslation';
import { StatusPill } from '@/components/ui/Primitives';
import { extractProblemMessage, tenantStatusLabel } from '@/lib/format';
import { TenantStatus } from '@/types/api';

export function StoreSettingsPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const settingsSchema = useMemo(
    () =>
      z.object({
        name: z.string().min(2, t.stores.errNameMin),
      }),
    [t],
  );

  type SettingsValues = z.infer<typeof settingsSchema>;

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: tenantsApi.getMyTenants,
  });

  const tenant = tenantsQuery.data?.find((item) => item.id === tenantId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { name: '' },
  });

  useEffect(() => {
    if (tenant) {
      reset({ name: tenant.name });
    }
  }, [tenant, reset]);

  const renameMutation = useMutation({
    mutationFn: (values: SettingsValues) => tenantsApi.updateTenant(tenantId!, values),
    onSuccess: (updated) => {
      toast.success(`${t.settings.renamedToast}: "${updated.name}"`);
      queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: (nextStatus: (typeof TenantStatus)[keyof typeof TenantStatus]) =>
      tenantsApi.changeStatus(tenantId!, nextStatus),
    onSuccess: (updated) => {
      toast.success(
        `${t.settings.statusChangedToast}: ${tenantStatusLabel(updated.status)}`,
      );
      queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  if (!tenant) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="glass-surface border border-outline rounded-xl p-6 font-body text-[14px] text-on-surface-variant">
          {t.settings.loading}
        </div>
      </div>
    );
  }

  const isActive = tenant.status === TenantStatus.Active;

  return (
    <div className="p-6 max-w-4xl mx-auto flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            {t.settings.title}
          </h1>
          <p className="font-mono text-[13px] text-on-surface-variant">
            /s/{tenant.slug} · ID {tenant.id}
          </p>
        </div>
        <StatusPill
          tone={isActive ? 'active' : 'draft'}
          label={tenantStatusLabel(tenant.status)}
          breathe={isActive}
        />
      </div>

      <section className="glass-surface border border-outline rounded-xl p-6 flex flex-col gap-5">
        <h2 className="font-headline text-[16px] font-semibold text-on-surface pb-3 border-b border-outline">
          {t.settings.generalIdentity}
        </h2>

        <form
          onSubmit={handleSubmit((values) => renameMutation.mutate(values))}
          className="flex flex-col gap-4 max-w-md"
        >
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium text-on-surface">
              {t.settings.displayName}
            </span>
            <input
              type="text"
              {...register('name')}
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
              {t.settings.immutableSlug}
            </span>
            <input
              type="text"
              value={tenant.slug}
              disabled
              className="w-full px-3 py-2 bg-surface-container border border-outline rounded-sm font-mono text-[13px] text-on-surface-variant cursor-not-allowed"
            />
          </label>

          <button
            type="submit"
            disabled={renameMutation.isPending}
            className="self-start px-5 py-2.5 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
          >
            {renameMutation.isPending ? t.common.saving : t.settings.saveStoreName}
          </button>
        </form>
      </section>

      <section className="glass-surface border border-outline rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1 max-w-xl">
          <h2 className="font-headline text-[16px] font-semibold text-on-surface">
            {t.settings.operationalState}
          </h2>
          <p className="font-body text-[13px] text-on-surface-variant">
            {isActive ? t.settings.activeDesc : t.settings.suspendedDesc}
          </p>
        </div>

        <button
          type="button"
          disabled={statusMutation.isPending}
          onClick={() =>
            statusMutation.mutate(isActive ? TenantStatus.Suspended : TenantStatus.Active)
          }
          className={`px-4 py-2.5 rounded font-label text-[13px] font-medium border transition-colors ${
            isActive
              ? 'bg-rose-surface text-on-rose-surface border-outline hover:opacity-90'
              : 'bg-primary text-on-primary border-primary hover:opacity-90'
          }`}
        >
          {statusMutation.isPending
            ? t.common.saving
            : isActive
              ? t.settings.suspendBtn
              : t.settings.activateBtn}
        </button>
      </section>
    </div>
  );
}
