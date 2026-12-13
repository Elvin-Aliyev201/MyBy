import { useEffect, useMemo, type ReactNode } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Blocks,
  BookOpen,
  ChevronDown,
  Cpu,
  ExternalLink,
  FileCode2,
  FolderTree,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MessageSquareText,
  Package,
  Palette,
  ReceiptText,
  Settings,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Store,
  TicketPercent,
  Truck,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { tenantsApi } from '@/api/tenantsApi';
import { authApi } from '@/api/authApi';
import { configApi } from '@/api/configApi';
import { useAuthStore } from '@/stores/authStore';
import { useTranslation } from '@/i18n/useTranslation';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { StatusPill } from '@/components/ui/Primitives';
import { configStatusLabel, safeParseJson } from '@/lib/format';
import {
  ConfigVersionStatus,
  type ModulesConfig,
  type StoreConfigDocument,
} from '@/types/api';

type WorkspaceMode = 'platform' | 'storeAdmin' | 'studio';
type StudioSectionKey = 'layout' | 'theme' | 'modules' | 'attributes' | 'engine' | 'versions';

interface AdminNavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export function AdminLayout() {
  const { tenantId: routeTenantId } = useParams<{ tenantId: string }>();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { user, activeTenantId, refreshToken, setActiveTenantId, clearSession } =
    useAuthStore();

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: tenantsApi.getMyTenants,
  });

  const tenants = tenantsQuery.data ?? [];
  const resolvedTenantId = routeTenantId ?? activeTenantId ?? tenants[0]?.id ?? null;
  const activeTenant = tenants.find((item) => item.id === resolvedTenantId) ?? null;

  useEffect(() => {
    if (routeTenantId && routeTenantId !== activeTenantId) {
      setActiveTenantId(routeTenantId);
    } else if (!routeTenantId && !activeTenantId && tenants.length > 0) {
      setActiveTenantId(tenants[0].id);
    }
  }, [routeTenantId, activeTenantId, tenants, setActiveTenantId]);

  const activeConfigQuery = useQuery({
    queryKey: ['config', 'active', activeTenant?.id],
    queryFn: () => configApi.getActiveConfig(activeTenant!.id),
    enabled: Boolean(activeTenant?.id),
    retry: false,
  });

  const parsedConfig = useMemo(() => {
    if (!activeConfigQuery.data?.configJson) return null;
    return safeParseJson<StoreConfigDocument | null>(
      activeConfigQuery.data.configJson,
      null,
    );
  }, [activeConfigQuery.data?.configJson]);

  const activeModules: ModulesConfig | null = parsedConfig?.modules ?? null;

  const isStudio = location.pathname.includes('/studio');
  const mode: WorkspaceMode = isStudio
    ? 'studio'
    : routeTenantId
      ? 'storeAdmin'
      : 'platform';

  const rawSection = searchParams.get('section');
  const currentStudioSection: StudioSectionKey =
    rawSection === 'theme' ||
    rawSection === 'modules' ||
    rawSection === 'attributes' ||
    rawSection === 'engine' ||
    rawSection === 'versions'
      ? rawSection
      : 'layout';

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
      const suffix = location.search || '?section=layout';
      navigate(`/admin/stores/${nextTenantId}/studio${suffix}`);
    } else if (mode === 'storeAdmin' && routeTenantId) {
      navigate(location.pathname.replace(routeTenantId, nextTenantId));
    } else {
      navigate(`/admin/stores/${nextTenantId}/products`);
    }
  }

  const storeAdminGroups = useMemo<AdminNavGroup[]>(() => {
    if (!activeTenant) return [];
    const base = `/admin/stores/${activeTenant.id}`;

    const catalogItems: AdminNavItem[] = [
      {
        to: `${base}/products`,
        label: t.admin.navProducts,
        icon: <Package className="w-4 h-4" />,
      },
    ];
    if (!activeModules || activeModules.categories !== false) {
      catalogItems.push({
        to: `${base}/categories`,
        label: t.admin.navCategories,
        icon: <FolderTree className="w-4 h-4" />,
      });
    }
    if (!activeModules || activeModules.brands) {
      catalogItems.push({
        to: `${base}/brands`,
        label: locale === 'en' ? 'Brands' : 'Brendlər',
        icon: <Award className="w-4 h-4" />,
      });
    }

    const salesItems: AdminNavItem[] = [];
    if (!activeModules || activeModules.orders !== false) {
      salesItems.push({
        to: `${base}/orders`,
        label: t.admin.navOrders,
        icon: <ReceiptText className="w-4 h-4" />,
      });
    }
    if (!activeModules || activeModules.customers) {
      salesItems.push({
        to: `${base}/customers`,
        label: locale === 'en' ? 'Customers' : 'Müştərilər',
        icon: <Users className="w-4 h-4" />,
      });
    }

    const marketingItems: AdminNavItem[] = [];
    if (!activeModules || activeModules.coupons) {
      marketingItems.push({
        to: `${base}/coupons`,
        label: locale === 'en' ? 'Coupons' : 'Kuponlar',
        icon: <TicketPercent className="w-4 h-4" />,
      });
    }
    if (!activeModules || activeModules.reviews) {
      marketingItems.push({
        to: `${base}/reviews`,
        label: locale === 'en' ? 'Reviews' : 'Rəylər',
        icon: <MessageSquareText className="w-4 h-4" />,
      });
    }

    const storeItems: AdminNavItem[] = [
      {
        to: `${base}/settings`,
        label: t.admin.navSettings,
        icon: <Settings className="w-4 h-4" />,
      },
    ];

    const groups: AdminNavGroup[] = [
      { label: locale === 'en' ? 'Catalog' : 'Kataloq', items: catalogItems },
      { label: locale === 'en' ? 'Sales' : 'Satış', items: salesItems },
      { label: locale === 'en' ? 'Marketing' : 'Marketinq', items: marketingItems },
      { label: locale === 'en' ? 'Store' : 'Mağaza', items: storeItems },
    ];

    return groups.filter((group) => group.items.length > 0);
  }, [activeTenant, activeModules, locale, t.admin]);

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

  const studioSections = useMemo<
    { key: StudioSectionKey; label: string; icon: ReactNode }[]
  >(
    () => [
      {
        key: 'layout',
        label:
          locale === 'en' ? 'Layout & Widgets (6 Slots)' : 'Layout & Widget-lər (6 Slot)',
        icon: <LayoutGrid className="w-4 h-4" />,
      },
      {
        key: 'theme',
        label: locale === 'en' ? 'Theme & Design' : 'Tema & Dizayn',
        icon: <Palette className="w-4 h-4" />,
      },
      {
        key: 'modules',
        label: locale === 'en' ? 'Modules (17)' : 'Modullar (17)',
        icon: <Blocks className="w-4 h-4" />,
      },
      {
        key: 'attributes',
        label: locale === 'en' ? 'Custom Attributes' : 'Dinamik Atributlar',
        icon: <Sliders className="w-4 h-4" />,
      },
      {
        key: 'engine',
        label: locale === 'en' ? 'Shipping & Support' : 'Çatdırılma & Dəstək',
        icon: <Truck className="w-4 h-4" />,
      },
      {
        key: 'versions',
        label:
          locale === 'en'
            ? 'Validation, JSON & Versions'
            : 'Yoxlama, JSON & Versiyalar',
        icon: <FileCode2 className="w-4 h-4" />,
      },
    ],
    [locale],
  );

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded font-label text-[13px] font-medium transition-colors ${
      isActive
        ? 'bg-primary text-on-primary shadow-sm'
        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
    }`;

  const mobilePillClass = ({ isActive }: { isActive: boolean }) =>
    `shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-[12px] font-medium border transition-colors ${
      isActive
        ? 'bg-primary text-on-primary border-primary'
        : 'bg-surface border-outline text-on-surface-variant hover:text-on-surface'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-on-surface">
      <header className="sticky top-0 z-20 glass-bar border-b border-outline px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <Link to="/admin/stores" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded bg-primary text-on-primary flex items-center justify-center font-mono text-[11px] font-medium">
              {t.common.brandShort}
            </div>
            <span className="font-headline text-[15px] font-semibold text-on-surface tracking-tight hidden xl:inline">
              {t.admin.studioBrand}
            </span>
          </Link>

          {tenants.length > 0 ? (
            <div className="relative flex items-center min-w-0">
              <select
                value={activeTenant?.id ?? ''}
                onChange={(e) => handleStoreSwitch(e.target.value)}
                aria-label={t.admin.storePrefix}
                data-help-key="storeSwitcher"
                className="appearance-none max-w-[165px] sm:max-w-[220px] truncate pl-3 pr-7 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface focus:border-primary focus:outline-none cursor-pointer"
              >
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant absolute right-2 pointer-events-none" />
            </div>
          ) : null}

          {activeTenant ? (
            <nav
              aria-label={locale === 'en' ? 'Workspace switcher' : 'İş sahəsi keçidi'}
              className="hidden sm:inline-flex items-center p-0.5 rounded-lg border border-outline bg-surface-container-low shrink-0"
            >
              <Link
                to={`/admin/stores/${activeTenant.id}/products`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-label text-[12px] font-medium transition-all ${
                  mode === 'storeAdmin'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>{locale === 'en' ? 'Store Admin' : 'Mağaza Admini'}</span>
              </Link>
              <Link
                to={`/admin/stores/${activeTenant.id}/studio?section=layout`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-label text-[12px] font-medium transition-all ${
                  mode === 'studio'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>{locale === 'en' ? 'Visual Studio' : 'Vizual Studio'}</span>
              </Link>
            </nav>
          ) : (
            <StatusPill
              tone="neutral"
              label={t.admin.multiTenantControl}
              mono
              className="hidden md:inline-flex"
            />
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeConfigQuery.data ? (
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 bg-surface border border-outline rounded font-mono text-[11px] text-on-surface tabular-nums">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activeConfigQuery.data.status === ConfigVersionStatus.Published
                    ? 'bg-status-active'
                    : 'bg-status-draft'
                }`}
              />
              v{activeConfigQuery.data.versionNumber}.0 ·{' '}
              {configStatusLabel(activeConfigQuery.data.status)}
            </span>
          ) : null}

          {activeTenant ? (
            <Link
              to={`/s/${activeTenant.slug}`}
              target="_blank"
              data-help-key="liveStorefront"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container transition-colors"
            >
              <span className="hidden lg:inline">{t.admin.viewLiveStorefront}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          ) : null}

          <Link
            to="/about"
            data-help-key="aboutLink"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-on-surface-variant" />
            <span className="hidden xl:inline">{t.help.aboutLinkLabel}</span>
          </Link>

          <HelpTriggerButton />
          <div data-help-key="languageSwitcher" data-help-label="AZ / EN">
            <LanguageSwitcher />
          </div>

          <Link
            to="/admin/security"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-on-surface-variant" />
            <span className="hidden md:inline max-w-[120px] truncate">
              {user?.fullName ?? t.admin.accountFallback}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={t.admin.signOutTitle}
            aria-label={t.admin.signOutTitle}
            data-help-key="signOut"
            className="inline-flex items-center justify-center w-8 h-8 bg-surface border border-outline rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Mobile Workspace Navigation Bar */}
      <div className="md:hidden glass-bar border-b border-outline/70 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {mode === 'storeAdmin' && activeTenant ? (
          <>
            <Link
              to="/admin/stores"
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-surface border border-outline font-label text-[12px] text-on-surface-variant"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'Stores' : 'Mağazalar'}</span>
            </Link>
            {storeAdminGroups.flatMap((g) =>
              g.items.map((item) => (
                <NavLink key={item.to} to={item.to} className={mobilePillClass}>
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              )),
            )}
            <Link
              to={`/admin/stores/${activeTenant.id}/studio?section=layout`}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container border border-outline font-label text-[12px] font-medium text-on-surface"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'Studio' : 'Studio'}</span>
            </Link>
          </>
        ) : mode === 'studio' && activeTenant ? (
          <>
            <Link
              to="/admin/stores"
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-surface border border-outline font-label text-[12px] text-on-surface-variant"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'Stores' : 'Mağazalar'}</span>
            </Link>
            {studioSections.map((sec) => (
              <Link
                key={sec.key}
                to={`/admin/stores/${activeTenant.id}/studio?section=${sec.key}`}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-[12px] font-medium border transition-colors ${
                  currentStudioSection === sec.key
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface border-outline text-on-surface-variant'
                }`}
              >
                {sec.icon}
                <span>{sec.label}</span>
              </Link>
            ))}
            <Link
              to={`/admin/stores/${activeTenant.id}/products`}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container border border-outline font-label text-[12px] font-medium text-on-surface"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'Admin' : 'Admin'}</span>
            </Link>
          </>
        ) : (
          <>
            <NavLink to="/admin/stores" end className={mobilePillClass}>
              <Store className="w-3.5 h-3.5" />
              <span>{t.admin.navDashboard}</span>
            </NavLink>
            <NavLink to="/admin/metrics" className={mobilePillClass}>
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'Pilot Metrics' : 'Pilot Metrikləri'}</span>
            </NavLink>
            <NavLink to="/admin/security" className={mobilePillClass}>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.admin.navSecurity}</span>
            </NavLink>
          </>
        )}
      </div>

      <div className="flex-1 flex">
        <aside className="w-60 shrink-0 glass-sidebar border-r border-outline/70 p-4 hidden md:flex flex-col justify-between gap-4">
          {mode === 'storeAdmin' && activeTenant ? (
            <>
              <div className="flex flex-col gap-3">
                <Link
                  to="/admin/stores"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-[12px] font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>
                    {locale === 'en' ? 'All Stores' : 'Bütün Mağazalar'}
                  </span>
                </Link>

                <div className="px-3 py-2.5 rounded-lg border border-outline bg-surface-container-low flex flex-col gap-0.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">
                    {locale === 'en' ? 'STORE ADMIN PANEL' : 'MAĞAZA ADMİN PANELİ'}
                  </span>
                  <span className="font-headline text-[14px] font-semibold text-on-surface truncate">
                    {activeTenant.name}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant truncate">
                    /s/{activeTenant.slug}
                  </span>
                </div>

                <nav className="flex flex-col gap-3">
                  {storeAdminGroups.map((group) => (
                    <div key={group.label} className="flex flex-col gap-1">
                      <span className="font-mono text-[10px] font-semibold text-on-surface-variant uppercase tracking-[0.06em] px-2.5">
                        {group.label}
                      </span>
                      {group.items.map((item) => (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.end}
                          className={navItemClass}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </NavLink>
                      ))}
                    </div>
                  ))}
                </nav>
              </div>

              <div className="flex flex-col gap-2.5">
                {hiddenModuleCount > 0 ? (
                  <div className="p-3 glass-surface border border-outline/70 rounded-lg flex flex-col gap-1.5">
                    <span className="font-body text-[11px] text-on-surface-variant leading-snug">
                      {locale === 'en'
                        ? `${hiddenModuleCount} module${hiddenModuleCount > 1 ? 's' : ''} disabled in Studio.`
                        : `${hiddenModuleCount} modul Studio-da deaktivdir.`}
                    </span>
                    <Link
                      to={`/admin/stores/${activeTenant.id}/studio?section=modules`}
                      className="inline-flex items-center gap-1 font-label text-[11px] font-semibold text-primary hover:underline"
                    >
                      <span>
                        {locale === 'en' ? 'Enable modules' : 'Modulları aktiv et'}
                      </span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                ) : null}

                <Link
                  to={`/admin/stores/${activeTenant.id}/studio?section=layout`}
                  className="p-3 rounded-lg border border-outline bg-surface hover:bg-surface-container transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-on-surface-variant block">
                      {locale === 'en' ? 'E-Commerce Engine' : 'E-Ticarət Mühərriki'}
                    </span>
                    <span className="font-label text-[12px] font-semibold text-on-surface flex items-center gap-1.5 mt-0.5">
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>
                        {locale === 'en' ? 'Open Visual Studio' : 'Vizual Studio-ya Keç'}
                      </span>
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-on-surface-variant shrink-0" />
                </Link>
              </div>
            </>
          ) : mode === 'studio' && activeTenant ? (
            <>
              <div className="flex flex-col gap-3">
                <Link
                  to="/admin/stores"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-[12px] font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>
                    {locale === 'en' ? 'All Stores' : 'Bütün Mağazalar'}
                  </span>
                </Link>

                <div className="px-3 py-2.5 rounded-lg border border-outline bg-surface-container-low flex flex-col gap-0.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">
                    {locale === 'en' ? 'VISUAL STUDIO · ENGINE' : 'VİZUAL STUDİO · ENGİNE'}
                  </span>
                  <span className="font-headline text-[14px] font-semibold text-on-surface truncate">
                    {activeTenant.name}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant truncate">
                    /s/{activeTenant.slug}
                  </span>
                </div>

                <nav className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] font-semibold text-on-surface-variant uppercase tracking-[0.06em] px-2.5 mb-1">
                    {locale === 'en' ? 'Engine Sections' : 'Studio Bölmələri'}
                  </span>
                  {studioSections.map((sec) => {
                    const active = currentStudioSection === sec.key;
                    return (
                      <Link
                        key={sec.key}
                        to={`/admin/stores/${activeTenant.id}/studio?section=${sec.key}`}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded font-label text-[13px] font-medium transition-colors ${
                          active
                            ? 'bg-primary text-on-primary shadow-sm'
                            : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                        }`}
                      >
                        {sec.icon}
                        <span className="truncate">{sec.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="flex flex-col gap-2.5">
                <Link
                  to={`/admin/stores/${activeTenant.id}/products`}
                  className="p-3 rounded-lg border border-outline bg-surface hover:bg-surface-container transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-on-surface-variant block">
                      {locale === 'en' ? 'Catalog & Orders' : 'Kataloq & Sifarişlər'}
                    </span>
                    <span className="font-label text-[12px] font-semibold text-on-surface flex items-center gap-1.5 mt-0.5">
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span>
                        {locale === 'en'
                          ? 'Go to Store Admin'
                          : 'Mağaza Admin Panelinə Keç'}
                      </span>
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-on-surface-variant shrink-0" />
                </Link>
              </div>
            </>
          ) : (
            <>
              <nav className="flex flex-col gap-1">
                <span className="font-mono text-[10px] font-semibold text-on-surface-variant uppercase tracking-[0.06em] px-2.5 mb-1">
                  {locale === 'en' ? 'Platform' : 'Platforma'}
                </span>
                <NavLink to="/admin/stores" end className={navItemClass}>
                  <Store className="w-4 h-4" />
                  <span>{t.admin.navDashboard}</span>
                </NavLink>
                <NavLink to="/admin/metrics" className={navItemClass}>
                  <BarChart3 className="w-4 h-4" />
                  <span>{locale === 'en' ? 'Pilot Metrics' : 'Pilot Metrikləri'}</span>
                </NavLink>

                <span className="font-mono text-[10px] font-semibold text-on-surface-variant uppercase tracking-[0.06em] px-2.5 mt-4 mb-1">
                  {t.admin.identityGroup}
                </span>
                <NavLink to="/admin/security" className={navItemClass}>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t.admin.navSecurity}</span>
                </NavLink>
                <NavLink to="/about" className={navItemClass}>
                  <BookOpen className="w-4 h-4" />
                  <span>{t.help.aboutLinkLabel}</span>
                </NavLink>
              </nav>

              <div className="flex flex-col gap-2.5">
                {activeTenant ? (
                  <div className="p-3 glass-surface border border-outline/70 rounded-lg flex flex-col gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-on-surface-variant block">
                        {locale === 'en' ? 'Active Store' : 'Aktiv Mağaza'}
                      </span>
                      <span className="font-headline text-[13px] font-semibold text-on-surface truncate block">
                        {activeTenant.name}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Link
                        to={`/admin/stores/${activeTenant.id}/products`}
                        className="inline-flex items-center justify-center px-2 py-1.5 rounded bg-primary text-on-primary font-label text-[11px] font-medium hover:opacity-90"
                      >
                        {locale === 'en' ? 'Admin' : 'Admin Panel'}
                      </Link>
                      <Link
                        to={`/admin/stores/${activeTenant.id}/studio?section=layout`}
                        className="inline-flex items-center justify-center px-2 py-1.5 rounded bg-surface border border-outline font-label text-[11px] font-medium text-on-surface hover:bg-surface-container"
                      >
                        {locale === 'en' ? 'Studio' : 'Studio'}
                      </Link>
                    </div>
                  </div>
                ) : null}

                <div className="p-3 glass-surface border border-outline/60 rounded-lg flex flex-col gap-1">
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    {t.admin.engineLabel}
                  </span>
                  <span className="font-mono text-[12px] text-on-surface tabular-nums">
                    {tenants.length}{' '}
                    {tenants.length === 1 ? t.admin.storeSingular : t.admin.storePlural}
                  </span>
                </div>
              </div>
            </>
          )}
        </aside>

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
