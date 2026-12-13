import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import { HelpOverlay } from '@/components/help/HelpOverlay';
import { AdminLayout } from '@/layouts/AdminLayout';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { AccountSecurityPage } from '@/pages/auth/AccountSecurityPage';
import { StoresDashboardPage } from '@/pages/admin/StoresDashboardPage';
import { PilotMetricsPage } from '@/pages/admin/PilotMetricsPage';
import { StoreSettingsPage } from '@/pages/admin/StoreSettingsPage';
import { VisualConfigurationStudioPage } from '@/pages/admin/VisualConfigurationStudioPage';
import { CategoriesManagerPage } from '@/pages/admin/CategoriesManagerPage';
import { ProductsAttributesManagerPage } from '@/pages/admin/ProductsAttributesManagerPage';
import { OrdersManagementPage } from '@/pages/admin/OrdersManagementPage';
import { StorefrontDiscoveryPage } from '@/pages/storefront/StorefrontDiscoveryPage';
import { StorefrontProductDetailPage } from '@/pages/storefront/StorefrontProductDetailPage';
import { StorefrontCartPage } from '@/pages/storefront/StorefrontCartPage';
import { StorefrontCheckoutPage } from '@/pages/storefront/StorefrontCheckoutPage';
import { StorefrontOrderTrackingPage } from '@/pages/storefront/StorefrontOrderTrackingPage';
import { StorefrontCustomPage } from '@/pages/storefront/StorefrontCustomPage';
import { AboutPlatformPage } from '@/pages/AboutPlatformPage';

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

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <HelpOverlay />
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
            <Route path="stores/:tenantId/studio" element={<VisualConfigurationStudioPage />} />
            <Route path="stores/:tenantId/categories" element={<CategoriesManagerPage />} />
            <Route path="stores/:tenantId/products" element={<ProductsAttributesManagerPage />} />
            <Route path="stores/:tenantId/orders" element={<OrdersManagementPage />} />
            <Route path="stores/:tenantId/settings" element={<StoreSettingsPage />} />
          </Route>

          <Route path="/s/:slug" element={<StorefrontDiscoveryPage />} />
          <Route path="/s/:slug/p/:productSlug" element={<StorefrontProductDetailPage />} />
          <Route path="/s/:slug/page/:pageSlug" element={<StorefrontCustomPage />} />
          <Route path="/s/:slug/cart" element={<StorefrontCartPage />} />
          <Route path="/s/:slug/checkout" element={<StorefrontCheckoutPage />} />
          <Route path="/s/:slug/track" element={<StorefrontOrderTrackingPage />} />
          <Route path="/s/:slug/orders/:orderNumber" element={<StorefrontOrderTrackingPage />} />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="bottom-right"
        richColors
        closeButton
        duration={6500}
        toastOptions={{ className: 'whitespace-pre-line' }}
      />
    </QueryClientProvider>
  );
}

export default App;
