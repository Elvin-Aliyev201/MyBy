import { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { tenantsApi } from '@/api/tenantsApi';
import { useTranslation } from '@/i18n/useTranslation';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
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

  if (tenantsQuery.isLoading) {
    return (
      <div className="page" aria-busy="true">
        <div className="page-head">
          <div className="flex flex-col gap-2">
            <Skeleton width={220} height={36} />
            <Skeleton width={280} height={18} />
          </div>
          <div className="page-head__actions">
            <Skeleton width={96} height={26} style={{ borderRadius: 'var(--r-pill)' }} />
          </div>
        </div>
        <Panel>
          <div className="skeleton-stack">
            <Skeleton width="35%" height={20} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton height={42} />
              <Skeleton height={42} />
            </div>
          </div>
        </Panel>
        <Panel>
          <div className="skeleton-stack">
            <Skeleton width="40%" height={20} />
            <Skeleton width="70%" height={16} />
          </div>
        </Panel>
      </div>
    );
  }

  if (tenantsQuery.isError) {
    return (
      <div className="page">
        <ErrorState onRetry={() => void tenantsQuery.refetch()} />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="page">
        <Panel>
          <PanelSection>
            <p style={{ fontSize: 'var(--fs-14)', color: 'var(--text-2)' }}>
              {t.settings.loading}
            </p>
          </PanelSection>
        </Panel>
      </div>
    );
  }

  const isActive = tenant.status === TenantStatus.Active;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{t.settings.title}</h1>
          <p className="page-head__desc tabular">
            /s/{tenant.slug} · ID {tenant.id}
          </p>
        </div>
        <div className="page-head__actions">
          <StatusBadge
            kind="tenant"
            value={tenant.status}
            label={tenantStatusLabel(tenant.status)}
          />
        </div>
      </div>

      <Panel flush>
        <form onSubmit={handleSubmit((values) => renameMutation.mutate(values))}>
          <FormSection
            title={t.settings.generalIdentity}
            columns={2}
            footer={
              <Button
                type="submit"
                variant="primary"
                disabled={renameMutation.isPending}
              >
                {renameMutation.isPending
                  ? t.common.saving
                  : t.settings.saveStoreName}
              </Button>
            }
          >
            <Field label={t.settings.displayName} error={errors.name?.message}>
              {(id, describedBy) => (
                <TextInput
                  id={id}
                  aria-describedby={describedBy}
                  type="text"
                  {...register('name')}
                />
              )}
            </Field>

            <Field label={t.settings.immutableSlug}>
              {(id) => (
                <TextInput
                  id={id}
                  type="text"
                  value={tenant.slug}
                  disabled
                  style={{
                    background: 'var(--surface-2)',
                    color: 'var(--text-3)',
                    cursor: 'not-allowed',
                  }}
                />
              )}
            </Field>
          </FormSection>
        </form>
      </Panel>

      <Panel>
        <PanelSection>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1 max-w-xl">
              <h2 className="panel__title">{t.settings.operationalState}</h2>
              <p className="panel__desc">
                {isActive ? t.settings.activeDesc : t.settings.suspendedDesc}
              </p>
            </div>

            <Button
              type="button"
              variant={isActive ? 'danger' : 'primary'}
              disabled={statusMutation.isPending}
              onClick={() =>
                statusMutation.mutate(
                  isActive ? TenantStatus.Suspended : TenantStatus.Active,
                )
              }
            >
              {statusMutation.isPending
                ? t.common.saving
                : isActive
                  ? t.settings.suspendBtn
                  : t.settings.activateBtn}
            </Button>
          </div>
        </PanelSection>
      </Panel>
    </div>
  );
}
