import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Cpu, ExternalLink, LayoutDashboard, Plus, Settings, Store } from 'lucide-react';
import { tenantsApi } from '@/api/tenantsApi';
import { useAuthStore } from '@/stores/authStore';
import { useTranslation } from '@/i18n/useTranslation';
import { StoreOnboardingWizardModal } from '@/components/admin/StoreOnboardingWizardModal';
import {
  EmptyState,
  LoadingCardSkeleton,
  StatusPill,
} from '@/components/ui/Primitives';
import {
  formatDateTime,
  tenantStatusLabel,
} from '@/lib/format';
import { TenantStatus } from '@/types/api';

export function StoresDashboardPage() {
  const { t, locale } = useTranslation();
  const setActiveTenantId = useAuthStore((s) => s.setActiveTenantId);
  const [createOpen, setCreateOpen] = useState(false);

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: tenantsApi.getMyTenants,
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
                className="glass-surface border border-outline rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-outline-strong"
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
                    to={`/admin/stores/${tenant.id}/products`}
                    onClick={() => setActiveTenantId(tenant.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-primary text-on-primary rounded font-label text-[12px] font-medium hover:opacity-90 transition-opacity"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>{locale === 'en' ? 'Admin Panel' : 'Admin Panel'}</span>
                  </Link>
                  <Link
                    to={`/admin/stores/${tenant.id}/studio?section=layout`}
                    data-help-key={idx === 0 ? 'openStudio' : undefined}
                    onClick={() => setActiveTenantId(tenant.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container transition-colors"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>{locale === 'en' ? 'Visual Studio' : 'Vizual Studio'}</span>
                  </Link>
                  <Link
                    to={`/admin/stores/${tenant.id}/settings`}
                    onClick={() => setActiveTenantId(tenant.id)}
                    aria-label={`${tenant.name} ${t.admin.navSettings}`}
                    className="inline-flex items-center justify-center w-9 h-9 bg-surface border border-outline rounded hover:bg-surface-container transition-colors shrink-0"
                  >
                    <Settings className="w-4 h-4 text-on-surface" />
                  </Link>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      <StoreOnboardingWizardModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
}
