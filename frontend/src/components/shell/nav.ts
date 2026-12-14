import {
  Award,
  BarChart3,
  Blocks,
  BookOpen,
  Box,
  CheckCircle2,
  Code2,
  Flame,
  FolderTree,
  LayoutGrid,
  MessageSquareText,
  Package,
  Palette,
  ReceiptText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  TicketPercent,
  Truck,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { TENANT_PERMISSIONS, type ModulesConfig } from '@/types/api';
import type { Locale } from '@/i18n/types';
import { tr } from '@/i18n/useTranslation';

export interface ShellNavItem {
  id: string;
  to: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  match?: string;
  matchFn?: (pathname: string) => boolean;
  end?: boolean;
}

export function buildPlatformTopNav(
  tenantId: string | null,
  locale: Locale,
  modules: ModulesConfig | null = null,
  access?: StoreAccessFilter,
): ShellNavItem[] {
  const defaultStoreRoute = tenantId
    ? getDefaultStoreAdminRoute(tenantId, modules, locale, access)
    : '/admin/stores';

  return [
    {
      id: 'stores',
      to: '/admin/stores',
      label: tr(locale, 'Mağazalarım', 'My Stores', 'Магазины'),
      icon: Store,
      end: true,
    },
    {
      id: 'studio',
      to: tenantId ? `/admin/stores/${tenantId}/studio` : '/admin/stores',
      label: tr(locale, 'Visual Studio', 'Visual Studio', 'Visual Studio'),
      icon: Code2,
      match: '/studio',
    },
    {
      id: 'admin',
      to: defaultStoreRoute,
      label: tr(locale, 'Admin Panel', 'Admin Panel', 'Админ-панель'),
      icon: Box,
      matchFn: (pathname) => /^\/admin\/stores\/[^/]+\/(?!studio(?:\/|$)|analytics(?:\/|$))/.test(pathname),
    },
    {
      id: 'analytics',
      to: tenantId ? `/admin/stores/${tenantId}/analytics` : '/admin/metrics',
      label: tr(locale, 'Analitika', 'Analytics', 'Аналитика'),
      icon: BarChart3,
      match: '/analytics',
      matchFn: (pathname) => pathname.includes('/analytics') || pathname === '/admin/metrics',
    },
    {
      id: 'about',
      to: '/about',
      label: tr(locale, 'Haqqımızda', 'About', 'О платформе'),
      icon: BookOpen,
    },
  ];
}

export function buildPlatformSidebarNav(
  tenantId: string | null,
  locale: Locale,
  modules: ModulesConfig | null = null,
  access?: StoreAccessFilter,
): ShellNavItem[] {
  const defaultStoreRoute = tenantId
    ? getDefaultStoreAdminRoute(tenantId, modules, locale, access)
    : '/admin/stores';

  return [
    {
      id: 'stores',
      to: '/admin/stores',
      label: tr(locale, 'Mağazalarım', 'My Stores', 'Мои магазины'),
      icon: Store,
      end: true,
    },
    {
      id: 'metrics',
      to: '/admin/metrics',
      label: tr(locale, 'Pilot Metrikalar', 'Pilot Metrics', 'Пилотные метрики'),
      icon: BarChart3,
    },
    ...(tenantId
      ? [
          {
            id: 'studio',
            to: `/admin/stores/${tenantId}/studio`,
            label: tr(locale, 'Visual Studio', 'Visual Studio', 'Visual Studio'),
            icon: Code2,
            match: '/studio',
          },
          {
            id: 'store-admin',
            to: defaultStoreRoute,
            label: tr(locale, 'Mağaza Admini', 'Store Admin', 'Админка магазина'),
            icon: Package,
            matchFn: (pathname: string) => /^\/admin\/stores\/[^/]+\/(?!studio(?:\/|$))/.test(pathname),
          },
        ]
      : []),
    {
      id: 'security',
      to: '/admin/security',
      label: tr(locale, 'Hesab və təhlükəsizlik', 'Account & Security', 'Аккаунт и безопасность'),
      icon: ShieldCheck,
    },
    {
      id: 'about',
      to: '/about',
      label: tr(locale, 'Platforma haqqında', 'About Platform', 'О платформе'),
      icon: BookOpen,
    },
  ];
}

export function buildStudioSidebarNav(tenantId: string, locale: Locale): ShellNavItem[] {
  const base = `/admin/stores/${tenantId}/studio`;
  return [
    {
      id: 'builder',
      to: `${base}?section=builder`,
      label: tr(locale, 'Semantik Builder (D&D)', 'Semantic Builder (D&D)', 'Семантический Builder (D&D)'),
      icon: Blocks,
    },
    {
      id: 'theme',
      to: `${base}?section=theme`,
      label: tr(locale, 'Tema və dizayn', 'Theme & Design', 'Тема и дизайн'),
      icon: Palette,
    },
    {
      id: 'modules',
      to: `${base}?section=modules`,
      label: tr(locale, 'Modullar', 'Modules', 'Модули'),
      icon: LayoutGrid,
      count: 17,
    },
    {
      id: 'attributes',
      to: `${base}?section=attributes`,
      label: tr(locale, 'Dinamik atributlar', 'Dynamic Attributes', 'Динамические атрибуты'),
      icon: SlidersHorizontal,
    },
    {
      id: 'versions',
      to: `${base}?section=versions`,
      label: tr(locale, 'Yoxlama və versiyalar', 'Validation & Versions', 'Проверка и версии'),
      icon: CheckCircle2,
    },
  ];
}

export interface StoreAccessFilter {
  isOwner: boolean;
  can: (permission: string) => boolean;
}

export function buildStoreAdminSidebarNav(
  tenantId: string,
  modules: ModulesConfig | null,
  locale: Locale,
  access?: StoreAccessFilter,
): ShellNavItem[] {
  const base = `/admin/stores/${tenantId}`;
  const isOn = (key: keyof ModulesConfig) => (modules ? Boolean(modules[key]) : true);
  const can = (permission: string) => (!access || access.isOwner ? true : access.can(permission));

  return [
    ...(can(TENANT_PERMISSIONS.AnalyticsView) || can(TENANT_PERMISSIONS.OrdersRead)
      ? [
          {
            id: 'analytics',
            to: `${base}/analytics`,
            label: tr(locale, 'Analitika', 'Analytics', 'Аналитика'),
            icon: BarChart3,
          },
        ]
      : []),
    ...(isOn('products') && can(TENANT_PERMISSIONS.CatalogRead)
      ? [
          {
            id: 'products',
            to: `${base}/products`,
            label: tr(locale, 'Məhsullar və atributlar', 'Products & Attributes', 'Товары и атрибуты'),
            icon: Package,
          },
        ]
      : []),
    ...(isOn('orders') && can(TENANT_PERMISSIONS.OrdersRead)
      ? [
          {
            id: 'orders',
            to: `${base}/orders`,
            label: tr(locale, 'Sifarişlər', 'Orders', 'Заказы'),
            icon: ReceiptText,
          },
        ]
      : []),
    ...(isOn('categories') && can(TENANT_PERMISSIONS.CatalogRead)
      ? [
          {
            id: 'categories',
            to: `${base}/categories`,
            label: tr(locale, 'Kateqoriyalar', 'Categories', 'Категории'),
            icon: FolderTree,
          },
        ]
      : []),
    ...(isOn('brands') && can(TENANT_PERMISSIONS.CatalogRead)
      ? [
          {
            id: 'brands',
            to: `${base}/brands`,
            label: tr(locale, 'Brendlər', 'Brands', 'Бренды'),
            icon: Award,
          },
        ]
      : []),
    ...(isOn('coupons') && can(TENANT_PERMISSIONS.OrdersRead)
      ? [
          {
            id: 'coupons',
            to: `${base}/coupons`,
            label: tr(locale, 'Kuponlar', 'Coupons', 'Купоны'),
            icon: TicketPercent,
          },
        ]
      : []),
    ...(can(TENANT_PERMISSIONS.OrdersRead)
      ? [
          {
            id: 'campaigns',
            to: `${base}/campaigns`,
            label: tr(locale, 'Kampaniyalar', 'Campaigns', 'Кампании'),
            icon: Flame,
          },
        ]
      : []),
    ...(isOn('reviews') && can(TENANT_PERMISSIONS.CatalogRead)
      ? [
          {
            id: 'reviews',
            to: `${base}/reviews`,
            label: tr(locale, 'Məhsul rəyləri', 'Product Reviews', 'Отзывы о товарах'),
            icon: MessageSquareText,
          },
        ]
      : []),
    ...(isOn('customers') && can(TENANT_PERMISSIONS.OrdersRead)
      ? [
          {
            id: 'customers',
            to: `${base}/customers`,
            label: tr(locale, 'Müştərilər', 'Customers', 'Клиенты'),
            icon: Users,
          },
        ]
      : []),
    ...(can(TENANT_PERMISSIONS.SettingsManage)
      ? [
          {
            id: 'shipping-support',
            to: `${base}/shipping-support`,
            label: tr(locale, 'Çatdırılma və dəstək', 'Shipping & Support', 'Доставка и поддержка'),
            icon: Truck,
          },
        ]
      : []),
    ...(can(TENANT_PERMISSIONS.TeamManage)
      ? [
          {
            id: 'team',
            to: `${base}/team`,
            label: tr(locale, 'Komanda və icazələr', 'Team & Permissions', 'Команда и права'),
            icon: UserCog,
          },
        ]
      : []),
    ...(can(TENANT_PERMISSIONS.SettingsManage)
      ? [
          {
            id: 'settings',
            to: `${base}/settings`,
            label: tr(locale, 'Mağaza ayarları', 'Store Settings', 'Настройки магазина'),
            icon: Settings,
          },
        ]
      : []),
  ];
}

export function getDefaultStoreAdminRoute(
  tenantId: string,
  modules: ModulesConfig | null,
  locale: Locale,
  access?: StoreAccessFilter,
): string {
  const items = buildStoreAdminSidebarNav(tenantId, modules, locale, access);
  return items[0]?.to ?? '/admin/stores';
}
