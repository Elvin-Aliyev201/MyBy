import { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Copy,
  ExternalLink,
  LayoutDashboard,
  PenSquare,
  Plus,
  Search,
  Settings,
  Store,
} from 'lucide-react';
import { toast } from 'sonner';
import { tenantsApi } from '@/api/tenantsApi';
import { useAuthStore } from '@/stores/authStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { StoreOnboardingWizardModal } from '@/components/admin/StoreOnboardingWizardModal';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { TextInput } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, resolveMediaUrl, tenantStatusLabel } from '@/lib/format';
import { TenantStatus, type TenantResponse } from '@/types/api';

type StatusFilter = 'all' | 'active' | 'suspended';

const COVER_GRADIENTS = [
  'linear-gradient(135deg, var(--navy-900), var(--blue-700))',
  'linear-gradient(135deg, var(--navy-850), var(--navy-700))',
  'linear-gradient(135deg, var(--blue-700), var(--blue-500))',
  'linear-gradient(135deg, var(--navy-950), var(--blue-600))',
] as const;

export function StoresDashboardPage() {
  const { t, locale } = useTranslation();
  const setActiveTenantId = useAuthStore((s) => s.setActiveTenantId);
  const outletContext = useOutletContext<{ search?: string } | null>();
  const topBarSearch = outletContext?.search ?? '';
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: tenantsApi.getMyTenants,
  });

  const tenants = tenantsQuery.data ?? [];

  const filteredTenants = useMemo(() => {
    const localQuery = search.trim().toLowerCase();
    const globalQuery = topBarSearch.trim().toLowerCase();
    return tenants.filter((tenant) => {
      if (statusFilter === 'active' && tenant.status !== TenantStatus.Active) return false;
      if (statusFilter === 'suspended' && tenant.status !== TenantStatus.Suspended) return false;
      const haystack = `${tenant.name} ${tenant.slug}`.toLowerCase();
      if (localQuery && !haystack.includes(localQuery)) return false;
      if (globalQuery && !haystack.includes(globalQuery)) return false;
      return true;
    });
  }, [tenants, search, topBarSearch, statusFilter]);

  const copyStorefrontUrl = async (tenant: TenantResponse) => {
    const path = `/s/${tenant.slug}`;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      toast.success(
        tr(
          locale,
          `Vitrin linki kopyalandı: ${path}`,
          `Storefront URL copied: ${path}`,
          `Ссылка на витрину скопирована: ${path}`,
        ),
      );
    } catch {
      toast.error(
        tr(
          locale,
          'Link kopyalanmadı. Brauzer mübadilə buferinə icazə vermir.',
          'Could not copy storefront URL.',
          'Не удалось скопировать ссылку. Браузер не разрешает доступ к буферу обмена.',
        ),
      );
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{t.stores.title}</h1>
          <p className="page-head__desc">{t.stores.subtitle}</p>
        </div>
        <div className="page-head__actions">
          <Button
            variant="primary"
            size="lg"
            leadingIcon={<Plus />}
            data-help-key="createStore"
            onClick={() => setCreateOpen(true)}
          >
            {t.stores.createStore}
          </Button>
        </div>
      </div>

      {!tenantsQuery.isLoading && !tenantsQuery.isError && tenants.length > 0 && (
        <div className="filter-bar">
          <div className="filter-bar__search">
            <TextInput
              leading={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr(
                locale,
                'Mağaza adı və ya slug üzrə axtar...',
                'Search by store name or slug...',
                'Поиск по названию магазина или slug...',
              )}
              aria-label={tr(locale, 'Mağaza axtarışı', 'Search stores', 'Поиск магазинов')}
            />
          </div>
          {topBarSearch.trim() ? (
            <span
              className="chip"
              role="status"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 500,
                background: 'var(--blue-50)',
                color: 'var(--blue-700)',
                border: '1px solid var(--border)',
                whiteSpace: 'nowrap',
              }}
            >
              <Search size={12} aria-hidden />
              {tr(
                locale,
                `Ümumi axtarış: "${topBarSearch.trim()}"`,
                `Global search: "${topBarSearch.trim()}"`,
                `Общий поиск: «${topBarSearch.trim()}»`,
              )}
            </span>
          ) : null}
          <Segmented
            value={statusFilter}
            onChange={setStatusFilter}
            label={t.common.status}
            options={[
              { value: 'all', label: t.common.all },
              { value: 'active', label: t.statuses.active },
              { value: 'suspended', label: t.statuses.suspended },
            ]}
          />
        </div>
      )}

      {tenantsQuery.isLoading ? (
        <div className="store-grid" aria-busy="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="store-card">
              <div className="store-card__head">
                <Skeleton width={88} height={88} style={{ borderRadius: 18, flexShrink: 0 }} />
                <div className="store-card__titles" style={{ flex: 1 }}>
                  <Skeleton width="65%" height={24} />
                  <Skeleton width="35%" height={24} />
                </div>
              </div>
              <Skeleton width="100%" height={72} style={{ borderRadius: 14 }} />
              <Skeleton width="100%" height={48} style={{ borderRadius: 14 }} />
              <div className="store-card__actions">
                <Skeleton width={120} height={46} style={{ borderRadius: 10 }} />
                <Skeleton width={140} height={46} style={{ borderRadius: 10 }} />
              </div>
            </div>
          ))}
        </div>
      ) : tenantsQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Məlumatı yükləmək mümkün olmadı',
            'Failed to load stores',
            'Не удалось загрузить магазины',
          )}
          description={tr(
            locale,
            'Serverlə əlaqə və ya sorğu zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.',
            'Could not fetch stores. Please try again.',
            'Произошла ошибка при загрузке магазинов. Пожалуйста, попробуйте ещё раз.',
          )}
          retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
          onRetry={() => void tenantsQuery.refetch()}
        />
      ) : tenants.length === 0 ? (
        <div className="panel empty">
          <span className="empty__icon">
            <Store size={24} aria-hidden />
          </span>
          <h2 className="empty__title">{t.stores.emptyTitle}</h2>
          <p className="empty__text">{t.stores.emptyDesc}</p>
          <div className="empty__actions">
            <Button
              variant="primary"
              leadingIcon={<Plus />}
              onClick={() => setCreateOpen(true)}
            >
              {t.stores.createFirst}
            </Button>
          </div>
        </div>
      ) : filteredTenants.length === 0 ? (
        <div className="panel empty">
          <span className="empty__icon">
            <Store size={24} aria-hidden />
          </span>
          <h2 className="empty__title">
            {tr(
              locale,
              'Axtarışa uyğun mağaza yoxdur',
              'No matching stores found',
              'Подходящие магазины не найдены',
            )}
          </h2>
          <p className="empty__text">
            {tr(
              locale,
              'Adı və ya vitrin linkini yoxlayın, ya da filtrləri sıfırlayın.',
              'Check the store name or slug, or reset the status filter.',
              'Проверьте название или ссылку витрины либо сбросьте фильтр статуса.',
            )}
          </p>
          <div className="empty__actions">
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
            >
              {tr(locale, 'Filtrləri sıfırla', 'Reset filters', 'Сбросить фильтры')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="store-grid">
          {filteredTenants.map((tenant, idx) => {
            const storefrontPath = `/s/${tenant.slug}`;

            return (
              <article key={tenant.id} className="store-card">
                <header className="store-card__head">
                  <div
                    className="store-cover"
                    style={{
                      background: COVER_GRADIENTS[idx % COVER_GRADIENTS.length],
                      overflow: 'hidden',
                    }}
                    aria-hidden="true"
                  >
                    {tenant.logoUrl ? (
                      <img
                        src={resolveMediaUrl(tenant.logoUrl)}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <Store size={32} />
                    )}
                  </div>
                  <div className="store-card__titles">
                    <h2 className="store-card__name">{tenant.name}</h2>
                    <div className="store-card__tags">
                      <StatusBadge
                        kind="tenant"
                        value={tenant.status}
                        label={tenantStatusLabel(tenant.status)}
                      />
                    </div>
                  </div>
                </header>

                <dl className="store-config">
                  <div>
                    <dt>{t.stores.activeConfig}</dt>
                    <dd className="tabular">
                      {tenant.activeConfigVersionId
                        ? t.stores.publishedLive
                        : t.stores.notPublished}
                    </dd>
                  </div>
                  <div>
                    <dt>{t.stores.createdAt}</dt>
                    <dd className="tabular">{formatDateTime(tenant.createdAtUtc)}</dd>
                  </div>
                </dl>

                <div className="store-url">
                  <span className="store-url__label">{t.stores.storefrontUrl}</span>
                  <Link
                    to={storefrontPath}
                    target="_blank"
                    rel="noreferrer"
                    className="store-url__link"
                  >
                    <span className="store-url__path">{storefrontPath}</span>
                    <ExternalLink size={14} aria-hidden />
                  </Link>
                  <button
                    type="button"
                    className="store-url__copy"
                    onClick={() => void copyStorefrontUrl(tenant)}
                    aria-label={`${tenant.name} ${t.stores.storefrontUrl}`}
                  >
                    <Copy size={16} aria-hidden />
                  </button>
                </div>

                <footer className="store-card__actions">
                  <Link
                    to={storefrontPath}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--ghost btn--md"
                  >
                    <span className="btn__icon" aria-hidden>
                      <ExternalLink size={16} />
                    </span>
                    <span className="btn__label">
                      {tr(locale, 'Vitrin', 'Storefront', 'Витрина')}
                    </span>
                  </Link>
                  <Link
                    to={`/admin/stores/${tenant.id}`}
                    onClick={() => setActiveTenantId(tenant.id)}
                    className="btn btn--secondary btn--md"
                  >
                    <span className="btn__icon" aria-hidden>
                      <LayoutDashboard size={16} />
                    </span>
                    <span className="btn__label">
                      {tr(locale, 'Admin Panel', 'Admin Panel', 'Админ-панель')}
                    </span>
                  </Link>
                  <Link
                    to={`/admin/stores/${tenant.id}/studio?section=builder`}
                    data-help-key={idx === 0 ? 'openStudio' : undefined}
                    onClick={() => setActiveTenantId(tenant.id)}
                    className="btn btn--soft btn--md"
                  >
                    <span className="btn__icon" aria-hidden>
                      <PenSquare size={16} />
                    </span>
                    <span className="btn__label">
                      {tr(locale, 'Səhifə Redaktoru', 'Store Studio', 'Редактор сайта')}
                    </span>
                  </Link>
                  <Link
                    to={`/admin/stores/${tenant.id}/settings`}
                    onClick={() => setActiveTenantId(tenant.id)}
                    aria-label={`${tenant.name} ${t.admin.navSettings}`}
                    title={`${tenant.name} ${t.admin.navSettings}`}
                    className="icon-btn icon-btn--light"
                  >
                    <Settings size={18} aria-hidden />
                  </Link>
                </footer>
              </article>
            );
          })}

          {!search && !topBarSearch.trim() && statusFilter === 'all' && (
            <button
              type="button"
              className="store-add"
              onClick={() => setCreateOpen(true)}
            >
              <span className="store-add__icon">
                <Plus size={22} aria-hidden />
              </span>
              <span className="store-add__title">{t.stores.createStore}</span>
              <span className="store-add__text">
                {tr(
                  locale,
                  'Öz kataloqu və Səhifə Redaktoru olan yeni vitrin yaradın.',
                  'Launch a new storefront with isolated catalog and Store Studio.',
                  'Создайте новую витрину с отдельным каталогом и Редактором сайта.',
                )}
              </span>
            </button>
          )}
        </div>
      )}

      <StoreOnboardingWizardModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
}
