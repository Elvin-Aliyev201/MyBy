import { useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  ExternalLink,
  FolderTree,
  LogOut,
  Package,
  ReceiptText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import { toast } from 'sonner';
import { tenantsApi } from '@/api/tenantsApi';
import { authApi } from '@/api/authApi';
import { configApi } from '@/api/configApi';
import { useAuthStore } from '@/stores/authStore';
import { StatusPill } from '@/components/ui/Primitives';
import { configStatusLabel } from '@/lib/format';
import { ConfigVersionStatus } from '@/types/api';

export function AdminLayout() {
  const { tenantId: routeTenantId } = useParams<{ tenantId: string }>();
  const navigate = useNavigate();
  const { user, activeTenantId, refreshToken, setActiveTenantId, clearSession } =
    useAuthStore();

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: tenantsApi.getMyTenants,
  });

  const tenants = tenantsQuery.data ?? [];
  const resolvedTenantId = routeTenantId ?? activeTenantId ?? tenants[0]?.id ?? null;
  const activeTenant = tenants.find((t) => t.id === resolvedTenantId) ?? null;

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

  async function handleLogout() {
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
    } finally {
      clearSession();
      toast.success('Signed out cleanly');
      navigate('/login');
    }
  }

  function handleStoreSwitch(nextTenantId: string) {
    setActiveTenantId(nextTenantId);
    const currentPath = window.location.pathname;
    if (routeTenantId) {
      navigate(currentPath.replace(routeTenantId, nextTenantId));
    } else {
      navigate(`/admin/stores/${nextTenantId}/studio`);
    }
  }

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded font-label text-[13px] font-medium transition-colors ${
      isActive
        ? 'bg-surface-container text-on-surface'
        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-surface-container-low text-on-surface">
      <header className="sticky top-0 z-20 glass-bar border-b border-outline px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/admin/stores" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded bg-primary text-on-primary flex items-center justify-center font-mono text-[11px] font-medium">
              HPS
            </div>
            <span className="font-headline text-[15px] font-semibold text-on-surface tracking-tight hidden sm:inline">
              HPS Admin Studio
            </span>
          </Link>

          {tenants.length > 0 ? (
            <div className="relative flex items-center">
              <select
                value={activeTenant?.id ?? ''}
                onChange={(e) => handleStoreSwitch(e.target.value)}
                aria-label="Select store"
                className="appearance-none pl-3 pr-8 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface focus:border-primary focus:outline-none cursor-pointer"
              >
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    Store: {tenant.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant absolute right-2.5 pointer-events-none" />
            </div>
          ) : null}

          <StatusPill
            tone={activeTenant ? 'active' : 'neutral'}
            label={activeTenant ? 'Production' : 'Multi-Tenant Control'}
            breathe={Boolean(activeTenant)}
            mono
            className="hidden md:inline-flex"
          />
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {activeConfigQuery.data ? (
            <span
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 bg-surface border border-outline rounded font-mono text-[11px] text-on-surface tabular-nums"
              title="Active published config version"
            >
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container transition-colors"
            >
              <span className="hidden sm:inline">View Live Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          ) : null}

          <Link
            to="/admin/security"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-outline rounded font-label text-[12px] font-medium text-on-surface hover:bg-surface-container transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-on-surface-variant" />
            <span className="hidden md:inline">{user?.fullName ?? 'Account'}</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="inline-flex items-center justify-center w-8 h-8 bg-surface border border-outline rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex">
        <aside className="w-56 shrink-0 bg-surface border-r border-outline p-4 hidden md:flex flex-col justify-between">
          <nav className="flex flex-col gap-1">
            <span className="font-mono text-[11px] text-on-surface-variant uppercase px-2.5 mb-1.5">
              Workspace
            </span>
            <NavLink to="/admin/stores" end className={navItemClass}>
              <Store className="w-4 h-4" />
              <span>Dashboard</span>
            </NavLink>

            {activeTenant ? (
              <>
                <NavLink
                  to={`/admin/stores/${activeTenant.id}/studio`}
                  className={navItemClass}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Visual Studio</span>
                </NavLink>
                <NavLink
                  to={`/admin/stores/${activeTenant.id}/categories`}
                  className={navItemClass}
                >
                  <FolderTree className="w-4 h-4" />
                  <span>Categories</span>
                </NavLink>
                <NavLink
                  to={`/admin/stores/${activeTenant.id}/products`}
                  className={navItemClass}
                >
                  <Package className="w-4 h-4" />
                  <span>Products</span>
                </NavLink>
                <NavLink
                  to={`/admin/stores/${activeTenant.id}/orders`}
                  className={navItemClass}
                >
                  <ReceiptText className="w-4 h-4" />
                  <span>Orders</span>
                </NavLink>
                <NavLink
                  to={`/admin/stores/${activeTenant.id}/settings`}
                  className={navItemClass}
                >
                  <Settings className="w-4 h-4" />
                  <span>Settings</span>
                </NavLink>
              </>
            ) : null}

            <span className="font-mono text-[11px] text-on-surface-variant uppercase px-2.5 mt-4 mb-1.5">
              Identity
            </span>
            <NavLink to="/admin/security" className={navItemClass}>
              <ShieldCheck className="w-4 h-4" />
              <span>Account Security</span>
            </NavLink>
          </nav>

          <div className="p-3 bg-surface-container-low border border-outline rounded-lg flex flex-col gap-1">
            <span className="font-mono text-[11px] text-on-surface-variant">
              6-SLOT ENGINE
            </span>
            <span className="font-mono text-[12px] text-on-surface tabular-nums">
              {tenants.length} {tenants.length === 1 ? 'Store' : 'Stores'} Connected
            </span>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
