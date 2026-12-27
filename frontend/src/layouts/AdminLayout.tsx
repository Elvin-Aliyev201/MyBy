import { useEffect, useMemo } from 'react';
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, BookOpen, ExternalLink, HelpCircle, PlayCircle, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { tenantsApi } from '@/api/tenantsApi';
import { authApi } from '@/api/authApi';
import { configApi } from '@/api/configApi';
import { useAuthStore } from '@/stores/authStore';
import { useHelpModeStore } from '@/stores/helpModeStore';
import { useLiveTourStore } from '@/stores/liveTourStore';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { AppShell } from '@/components/shell/AppShell';
import {
  buildPlatformSidebarNav,
  buildPlatformTopNav,
  buildStoreAdminSidebarNav,
  buildStudioSidebarNav,
  getDefaultStoreAdminRoute,
} from '@/components/shell/nav';
import type { ShellStoreSummary } from '@/components/shell/Sidebar';
import type { MenuItem } from '@/components/ui/Menu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { configStatusLabel, safeParseJson } from '@/lib/format';
import {
  ConfigVersionStatus,
  TENANT_PERMISSIONS,
  isSuperAdminRole,
  type ModulesConfig,
  type StoreConfigDocument,
} from '@/types/api';

type WorkspaceMode = 'platform' | 'storeAdmin' | 'studio';

function computeUserInitials(nameOrEmail: string): string {
  const trimmed = nameOrEmail.trim();
  const parts = trimmed.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  }
  return (trimmed.slice(0, 2) || 'HP').toUpperCase();
}

export function AdminLayout() {
  const { tenantId: routeTenantId } = useParams<{ tenantId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, locale, setLocale } = useTranslation();
  const startTour = useLiveTourStore((s) => s.startTour);
  const helpEnabled = useHelpModeStore((s) => s.enabled);
  const toggleHelpMode = useHelpModeStore((s) => s.toggle);
  const {
    user,
    activeTenantId,
    refreshToken,
    setActiveTenantId,
    updateUser,
    clearSession,
  } = useAuthStore();

  const meQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.getMe,
    staleTime: 5 * 60_000,
    retry: false,
  });

  useEffect(() => {
    if (!meQuery.data) return;
    const nextAvatarUrl = meQuery.data.avatarUrl ?? null;
    const nextPlatformRole = meQuery.data.platformRole ?? null;
    if (
      user?.fullName !== meQuery.data.fullName ||
      (user?.avatarUrl ?? null) !== nextAvatarUrl ||
      (user?.platformRole ?? null) !== nextPlatformRole
    ) {
      updateUser({
        fullName: meQuery.data.fullName,
        avatarUrl: nextAvatarUrl,
        platformRole: nextPlatformRole,
      });
    }
  }, [meQuery.data, user?.fullName, user?.avatarUrl, user?.platformRole, updateUser]);

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: tenantsApi.getMyTenants,
  });

  const tenants = tenantsQuery.data ?? [];
  const validActiveTenantId =
    activeTenantId && tenants.some((item) => item.id === activeTenantId)
      ? activeTenantId
      : null;
  const resolvedTenantId = routeTenantId ?? validActiveTenantId ?? tenants[0]?.id ?? null;
  const activeTenant = tenants.find((item) => item.id === resolvedTenantId) ?? null;
  const {
    isOwner,
    can,
    isLoading: accessLoading,
    isError: accessError,
  } = useTenantAccess(resolvedTenantId);

  useEffect(() => {
    if (routeTenantId) {
      if (tenantsQuery.isSuccess) {
        if (tenants.some((item) => item.id === routeTenantId)) {
          if (routeTenantId !== activeTenantId) {
            setActiveTenantId(routeTenantId);
          }
          return;
        }
        if (tenants.length > 0) {
          const fallbackId = tenants[0].id;
          setActiveTenantId(fallbackId);
          navigate(
            `${location.pathname.replace(routeTenantId, fallbackId)}${location.search}`,
            { replace: true },
          );
          return;
        }
        setActiveTenantId(null);
        navigate('/admin/stores', { replace: true });
        return;
      }
      if (routeTenantId !== activeTenantId) {
        setActiveTenantId(routeTenantId);
      }
      return;
    }

    if (
      tenantsQuery.isSuccess &&
      tenants.length > 0 &&
      (!activeTenantId || !tenants.some((item) => item.id === activeTenantId))
    ) {
      setActiveTenantId(tenants[0].id);
    }
  }, [
    routeTenantId,
    activeTenantId,
    tenantsQuery.isSuccess,
    tenants,
    location.pathname,
    location.search,
    navigate,
    setActiveTenantId,
  ]);

  const versionsQuery = useQuery({
    queryKey: ['configs', activeTenant?.id],
    queryFn: () => configApi.getVersions(activeTenant!.id),
    enabled:
      Boolean(activeTenant?.id) &&
      !accessLoading &&
      !accessError &&
      can(TENANT_PERMISSIONS.StudioRead),
    retry: false,
  });

  const publishedConfig = useMemo(
    () =>
      (versionsQuery.data ?? []).find(
        (v) => v.status === ConfigVersionStatus.Published,
      ) ?? null,
    [versionsQuery.data],
  );

  const parsedConfig = useMemo(() => {
    if (!publishedConfig?.configJson) return null;
    return safeParseJson<StoreConfigDocument | null>(
      publishedConfig.configJson,
      null,
    );
  }, [publishedConfig?.configJson]);

  const activeModules: ModulesConfig | null = parsedConfig?.modules ?? null;

  const isStudio = location.pathname.includes('/studio');
  const mode: WorkspaceMode = isStudio
    ? 'studio'
    : routeTenantId
      ? 'storeAdmin'
      : 'platform';

  async function handleLogout() {
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
    } finally {
      clearSession();
      queryClient.clear();
      toast.success(t.auth.signedOut);
      navigate('/login');
    }
  }

  function handleStoreSwitch(nextTenantId: string) {
    setActiveTenantId(nextTenantId);
    if (mode === 'studio') {
      const suffix = location.search || '?section=builder';
      navigate(`/admin/stores/${nextTenantId}/studio${suffix}`);
    } else if (mode === 'storeAdmin' && routeTenantId) {
      navigate(location.pathname.replace(routeTenantId, nextTenantId));
    } else if (nextTenantId === resolvedTenantId && !accessLoading && !accessError) {
      navigate(
        getDefaultStoreAdminRoute(nextTenantId, activeModules, locale, {
          isOwner,
          can,
        }),
      );
    } else {
      navigate(`/admin/stores/${nextTenantId}`);
    }
  }

  const hiddenModuleCount = useMemo(() => {
    if (!activeModules) return 0;
    const checks: boolean[] = [
      activeModules.categories === false,
      !activeModules.brands,
      activeModules.orders === false,
      !activeModules.customers,
      !activeModules.coupons,
      !activeModules.reviews,
    ];
    return checks.filter(Boolean).length;
  }, [activeModules]);

  const storeSummaries = useMemo<ShellStoreSummary[]>(
    () =>
      tenants.map((item) => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
        logoUrl: item.logoUrl ?? null,
      })),
    [tenants],
  );

  const activeStoreSummary: ShellStoreSummary | null = activeTenant
    ? {
        id: activeTenant.id,
        name: activeTenant.name,
        slug: activeTenant.slug,
        logoUrl: activeTenant.logoUrl ?? null,
      }
    : null;

  const sidebarItems = useMemo(() => {
    if (mode === 'studio' && resolvedTenantId) {
      return buildStudioSidebarNav(resolvedTenantId, locale);
    }
    if (mode === 'storeAdmin' && resolvedTenantId) {
      return buildStoreAdminSidebarNav(resolvedTenantId, activeModules, locale, {
        isOwner,
        can,
      });
    }
    return buildPlatformSidebarNav(resolvedTenantId, locale, activeModules, {
      isOwner,
      can,
    });
  }, [mode, resolvedTenantId, activeModules, locale, isOwner, can]);

  const displayFullName = meQuery.data?.fullName ?? user?.fullName;
  const userName =
    displayFullName ||
    user?.email ||
    tr(locale, 'HPS İstifadəçi', 'HPS User', 'Пользователь HPS');
  const userEmail = meQuery.data?.email || user?.email || '';
  const userAvatarUrl = meQuery.data?.avatarUrl ?? user?.avatarUrl ?? null;
  const userInitials = useMemo(
    () => computeUserInitials(displayFullName || userEmail || 'HPS'),
    [displayFullName, userEmail],
  );

  const canReadStudio =
    !accessLoading && !accessError && can(TENANT_PERMISSIONS.StudioRead);

  const footerCard =
    mode === 'platform' ? (
      <div className="plan-card glass glass--dark" data-glass-pointer>
        <div className="plan-card__label">{t.admin.engineLabel}</div>
        <div className="plan-card__value tabular">
          {tenants.length}{' '}
          {tenants.length === 1 ? t.admin.storeSingular : t.admin.storePlural}
        </div>
        {activeTenant ? (
          <div className="plan-card__plan">{activeTenant.name}</div>
        ) : null}
      </div>
    ) : mode === 'storeAdmin' && activeTenant && canReadStudio && hiddenModuleCount > 0 ? (
      <div className="plan-card glass glass--dark" data-glass-pointer>
        <div className="plan-card__plan">
          {tr(
            locale,
            `${hiddenModuleCount} modul Studio-da deaktivdir.`,
            `${hiddenModuleCount} module${hiddenModuleCount > 1 ? 's' : ''} disabled in Studio.`,
            `Отключено модулей в Studio: ${hiddenModuleCount}.`,
          )}
        </div>
        <Link
          to={`/admin/stores/${activeTenant.id}/studio?section=modules`}
          className="sidebar__back"
          style={{ marginTop: 8, marginLeft: 0 }}
        >
          <span>{tr(locale, 'Modulları aktiv et', 'Enable modules', 'Включить модули')}</span>
          <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    ) : undefined;

  const helpItems = useMemo<MenuItem[]>(
    () => [
      {
        id: 'live-tour',
        label: tr(locale, 'Canlı Tur', 'Live Tour', 'Живой тур'),
        icon: <PlayCircle />,
        onSelect: () => startTour(resolvedTenantId),
      },
      {
        id: 'help-guide',
        label: helpEnabled
          ? `${t.help.triggerLabel} (F1) · ${tr(locale, 'Açıq', 'On', 'Вкл')}`
          : `${t.help.triggerLabel} (F1)`,
        icon: <HelpCircle />,
        selected: helpEnabled ? true : undefined,
        onSelect: toggleHelpMode,
      },
      {
        id: 'about',
        label: tr(locale, 'Haqqımızda', 'About', 'О платформе'),
        icon: <BookOpen />,
        onSelect: () => navigate('/about'),
      },
    ],
    [locale, startTour, resolvedTenantId, helpEnabled, t.help.triggerLabel, toggleHelpMode, navigate],
  );

  return (
    <AppShell
      topBar={{
        navItems: buildPlatformTopNav(resolvedTenantId, locale, activeModules, {
          isOwner,
          can,
        }),
        locale,
        onChangeLocale: setLocale,
        userName,
        userEmail,
        userInitials,
        userAvatarUrl,
        onNavigateSecurity: () => navigate('/admin/security'),
        onLogout: handleLogout,
        helpItems,
        rightExtras:
          mode !== 'studio' ? (
            <>
              {isSuperAdminRole(meQuery.data?.platformRole ?? user?.platformRole) ? (
                <Link to="/superadmin" className="btn btn--secondary btn--sm">
                  <span className="btn__icon" aria-hidden>
                    <Shield size={15} />
                  </span>
                  <span className="btn__label hidden lg:inline">SuperAdmin</span>
                </Link>
              ) : null}
              {publishedConfig ? (
                <span className="topbar__status-badge">
                  <StatusBadge
                    kind="config"
                    value={publishedConfig.status}
                    label={`v${publishedConfig.versionNumber} · ${configStatusLabel(publishedConfig.status)}`}
                  />
                </span>
              ) : null}
              {activeTenant ? (
                <a
                  href={`/s/${activeTenant.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  data-help-key="liveStorefront"
                  className="btn btn--secondary btn--sm"
                >
                  <span className="btn__label hidden lg:inline">
                    {t.admin.viewLiveStorefront}
                  </span>
                  <span className="btn__icon" aria-hidden>
                    <ExternalLink size={16} />
                  </span>
                </a>
              ) : null}
            </>
          ) : null,
      }}
      sidebar={{
        variant: mode,
        items: sidebarItems,
        stores: storeSummaries,
        activeStore: activeStoreSummary,
        onSelectStore: handleStoreSwitch,
        backLabel: tr(locale, 'Bütün mağazalar', 'All Stores', 'Все магазины'),
        footerCard,
      }}
      mobilePlatformNav={{
        variant: 'platform',
        items: buildPlatformSidebarNav(resolvedTenantId, locale, activeModules, {
          isOwner,
          can,
        }),
        stores: storeSummaries,
        activeStore: activeStoreSummary,
        onSelectStore: handleStoreSwitch,
      }}
    >
      {(shellContext) => <Outlet context={shellContext} />}
    </AppShell>
  );
}
