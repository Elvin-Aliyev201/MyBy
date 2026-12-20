import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { configApi } from '@/api/configApi';
import { useAuthStore } from '@/stores/authStore';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { useTranslation } from '@/i18n/useTranslation';
import { getDefaultStoreAdminRoute } from '@/components/shell/nav';
import { safeParseJson } from '@/lib/format';
import {
  ConfigVersionStatus,
  TENANT_PERMISSIONS,
  type StoreConfigDocument,
} from '@/types/api';
import { HelpOverlay } from '@/components/help/HelpOverlay';
import { LiveSiteTourOverlay } from '@/components/guide/LiveSiteTourOverlay';
import { AdminLayout } from '@/layouts/AdminLayout';
import { useGlassPointer } from '@/lib/useGlassPointer';

const LoginPage = lazy(() => import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const AccountSecurityPage = lazy(() =>
  import('@/pages/auth/AccountSecurityPage').then((m) => ({ default: m.AccountSecurityPage })),
);
const StoresDashboardPage = lazy(() =>
  import('@/pages/admin/StoresDashboardPage').then((m) => ({ default: m.StoresDashboardPage })),
);
const PilotMetricsPage = lazy(() =>
  import('@/pages/admin/PilotMetricsPage').then((m) => ({ default: m.PilotMetricsPage })),
);
const StoreSettingsPage = lazy(() =>
  import('@/pages/admin/StoreSettingsPage').then((m) => ({ default: m.StoreSettingsPage })),
);
const StoreTeamPage = lazy(() =>
  import('@/pages/admin/StoreTeamPage').then((m) => ({ default: m.StoreTeamPage })),
);
const StoreOperationsPage = lazy(() =>
  import('@/pages/admin/StoreOperationsPage').then((m) => ({ default: m.StoreOperationsPage })),
);
const VisualConfigurationStudioPage = lazy(() =>
  import('@/pages/admin/VisualConfigurationStudioPage').then((m) => ({ default: m.VisualConfigurationStudioPage })),
);
const CategoriesManagerPage = lazy(() =>
  import('@/pages/admin/CategoriesManagerPage').then((m) => ({ default: m.CategoriesManagerPage })),
);
const ProductsAttributesManagerPage = lazy(() =>
  import('@/pages/admin/ProductsAttributesManagerPage').then((m) => ({ default: m.ProductsAttributesManagerPage })),
);
const OrdersManagementPage = lazy(() =>
  import('@/pages/admin/OrdersManagementPage').then((m) => ({ default: m.OrdersManagementPage })),
);
const BrandsManagerPage = lazy(() =>
  import('@/pages/admin/BrandsManagerPage').then((m) => ({ default: m.BrandsManagerPage })),
);
const CouponsManagerPage = lazy(() =>
  import('@/pages/admin/CouponsManagerPage').then((m) => ({ default: m.CouponsManagerPage })),
);
const CampaignsManagerPage = lazy(() =>
  import('@/pages/admin/CampaignsManagerPage').then((m) => ({ default: m.CampaignsManagerPage })),
);
const ReviewsManagementPage = lazy(() =>
  import('@/pages/admin/ReviewsManagementPage').then((m) => ({ default: m.ReviewsManagementPage })),
);
const CustomersManagerPage = lazy(() =>
  import('@/pages/admin/CustomersManagerPage').then((m) => ({ default: m.CustomersManagerPage })),
);
const StoreAnalyticsPage = lazy(() =>
  import('@/pages/admin/StoreAnalyticsPage').then((m) => ({ default: m.StoreAnalyticsPage })),
);
const StorefrontDiscoveryPage = lazy(() =>
  import('@/pages/storefront/StorefrontDiscoveryPage').then((m) => ({ default: m.StorefrontDiscoveryPage })),
);
const StorefrontProductDetailPage = lazy(() =>
  import('@/pages/storefront/StorefrontProductDetailPage').then((m) => ({ default: m.StorefrontProductDetailPage })),
);
const StorefrontAccountPage = lazy(() =>
  import('@/pages/storefront/StorefrontAccountPage').then((m) => ({ default: m.StorefrontAccountPage })),
);
const StorefrontCartPage = lazy(() =>
  import('@/pages/storefront/StorefrontCartPage').then((m) => ({ default: m.StorefrontCartPage })),
);
const StorefrontCheckoutPage = lazy(() =>
  import('@/pages/storefront/StorefrontCheckoutPage').then((m) => ({ default: m.StorefrontCheckoutPage })),
);
const StorefrontOrderTrackingPage = lazy(() =>
  import('@/pages/storefront/StorefrontOrderTrackingPage').then((m) => ({ default: m.StorefrontOrderTrackingPage })),
);
const StorefrontCustomPage = lazy(() =>
  import('@/pages/storefront/StorefrontCustomPage').then((m) => ({ default: m.StorefrontCustomPage })),
);
const AboutPlatformPage = lazy(() =>
  import('@/pages/AboutPlatformPage').then((m) => ({ default: m.AboutPlatformPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function RootRedirect() {
  const accessToken = useAuthStore((s) => s.accessToken);
  return <Navigate to={accessToken ? '/admin/stores' : '/login'} replace />;
}

function AbandonedCartsRedirect() {
  const { tenantId } = useParams<{ tenantId: string }>();
  return <Navigate to={`/admin/stores/${tenantId}/analytics?tab=abandoned-carts`} replace />;
}

function StoreAdminIndexRedirect() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const { locale } = useTranslation();
  const { isOwner, can, isLoading: accessLoading } = useTenantAccess(tenantId);

  const canReadStudio = !accessLoading && can(TENANT_PERMISSIONS.StudioRead);
  const versionsQuery = useQuery({
    queryKey: ['configs', tenantId],
    queryFn: () => configApi.getVersions(tenantId!),
    enabled: Boolean(tenantId) && canReadStudio,
    retry: false,
  });

  if (!tenantId) {
    return <Navigate to="/admin/stores" replace />;
  }

  if (accessLoading || (canReadStudio && versionsQuery.isLoading)) {
    return <RouteFallback />;
  }

  const published = (versionsQuery.data ?? []).find(
    (v) => v.status === ConfigVersionStatus.Published,
  );
  const parsed = published?.configJson
    ? safeParseJson<StoreConfigDocument | null>(published.configJson, null)
    : null;
  const target = getDefaultStoreAdminRoute(tenantId, parsed?.modules ?? null, locale, {
    isOwner,
    can,
  });
  return <Navigate to={target} replace />;
}

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div
        role="status"
        aria-live="polite"
        className="glass-surface inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-medium tracking-wide text-on-surface"
      >
        <span className="h-2 w-2 rounded-full bg-primary animate-pulse" aria-hidden="true" />
        <span>Loading view...</span>
      </div>
    </div>
  );
}

export function App() {
  useGlassPointer();

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <HelpOverlay />
        <LiveSiteTourOverlay />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/about" element={<AboutPlatformPage />} />

            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/stores" replace />} />
              <Route path="stores" element={<StoresDashboardPage />} />
              <Route path="metrics" element={<PilotMetricsPage />} />
              <Route path="security" element={<AccountSecurityPage />} />
              <Route path="stores/:tenantId" element={<StoreAdminIndexRedirect />} />
              <Route path="stores/:tenantId/studio" element={<VisualConfigurationStudioPage />} />
              <Route path="stores/:tenantId/analytics" element={<StoreAnalyticsPage />} />
              <Route path="stores/:tenantId/categories" element={<CategoriesManagerPage />} />
              <Route path="stores/:tenantId/brands" element={<BrandsManagerPage />} />
              <Route path="stores/:tenantId/products" element={<ProductsAttributesManagerPage />} />
              <Route path="stores/:tenantId/orders" element={<OrdersManagementPage />} />
              <Route path="stores/:tenantId/customers" element={<CustomersManagerPage />} />
              <Route path="stores/:tenantId/coupons" element={<CouponsManagerPage />} />
              <Route path="stores/:tenantId/campaigns" element={<CampaignsManagerPage />} />
              <Route path="stores/:tenantId/abandoned-carts" element={<AbandonedCartsRedirect />} />
              <Route path="stores/:tenantId/reviews" element={<ReviewsManagementPage />} />
              <Route path="stores/:tenantId/shipping-support" element={<StoreOperationsPage />} />
              <Route path="stores/:tenantId/team" element={<StoreTeamPage />} />
              <Route path="stores/:tenantId/settings" element={<StoreSettingsPage />} />
            </Route>

            <Route path="/s/:slug" element={<StorefrontDiscoveryPage />} />
            <Route path="/s/:slug/account" element={<StorefrontAccountPage />} />
            <Route path="/s/:slug/p/:productSlug" element={<StorefrontProductDetailPage />} />
            <Route path="/s/:slug/page/:pageSlug" element={<StorefrontCustomPage />} />
            <Route path="/s/:slug/cart" element={<StorefrontCartPage />} />
            <Route path="/s/:slug/checkout" element={<StorefrontCheckoutPage />} />
            <Route path="/s/:slug/track" element={<StorefrontOrderTrackingPage />} />
            <Route path="/s/:slug/orders/:orderNumber" element={<StorefrontOrderTrackingPage />} />

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster
        position="top-right"
        richColors
        closeButton
        duration={6500}
        toastOptions={{ className: 'whitespace-pre-line' }}
      />
    </QueryClientProvider>
  );
}

export default App;
