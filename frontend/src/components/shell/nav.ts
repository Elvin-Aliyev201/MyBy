import {
  Award,
  BarChart3,
  Blocks,
  BookOpen,
  Box,
  CheckCircle2,
  Code2,
  FolderTree,
  LayoutGrid,
  MessageSquareText,
  Package,
  Palette,
  PanelsTopLeft,
  ReceiptText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  TicketPercent,
  Truck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { ModulesConfig } from '@/types/api';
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

export function buildPlatformTopNav(tenantId: string | null, locale: Locale): ShellNavItem[] {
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
      to: tenantId ? `/admin/stores/${tenantId}/products` : '/admin/stores',
      label: tr(locale, 'Admin Panel', 'Admin Panel', 'Админ-панель'),
      icon: Box,
      matchFn: (pathname) => /^\/admin\/stores\/[^/]+\/(?!studio(?:\/|$))/.test(pathname),
    },
    {
      id: 'analytics',
      to: '/admin/metrics',
      label: tr(locale, 'Analitika', 'Analytics', 'Аналитика'),
      icon: BarChart3,
    },
    {
      id: 'about',
      to: '/about',
      label: tr(locale, 'Haqqımızda', 'About', 'О платформе'),
      icon: BookOpen,
    },
  ];
}

export function buildPlatformSidebarNav(tenantId: string | null, locale: Locale): ShellNavItem[] {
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
            to: `/admin/stores/${tenantId}/products`,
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
      id: 'layout',
      to: `${base}?section=layout`,
      label: tr(locale, 'Layout və widget-lər', 'Layout & Widgets', 'Макет и виджеты'),
      icon: PanelsTopLeft,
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

export function buildStoreAdminSidebarNav(
  tenantId: string,
  modules: ModulesConfig | null,
  locale: Locale,
): ShellNavItem[] {
  const base = `/admin/stores/${tenantId}`;
  const isOn = (key: keyof ModulesConfig) => (modules ? Boolean(modules[key]) : true);

  return [
    ...(isOn('products')
      ? [
          {
            id: 'products',
            to: `${base}/products`,
            label: tr(locale, 'Məhsullar və atributlar', 'Products & Attributes', 'Товары и атрибуты'),
            icon: Package,
          },
        ]
      : []),
    ...(isOn('orders')
      ? [
          {
            id: 'orders',
            to: `${base}/orders`,
            label: tr(locale, 'Sifarişlər', 'Orders', 'Заказы'),
            icon: ReceiptText,
          },
        ]
      : []),
    ...(isOn('categories')
      ? [
          {
            id: 'categories',
            to: `${base}/categories`,
            label: tr(locale, 'Kateqoriyalar', 'Categories', 'Категории'),
            icon: FolderTree,
          },
        ]
      : []),
    ...(isOn('brands')
      ? [
          {
            id: 'brands',
            to: `${base}/brands`,
            label: tr(locale, 'Brendlər', 'Brands', 'Бренды'),
            icon: Award,
          },
        ]
      : []),
    ...(isOn('coupons')
      ? [
          {
            id: 'coupons',
            to: `${base}/coupons`,
            label: tr(locale, 'Kuponlar', 'Coupons', 'Купоны'),
            icon: TicketPercent,
          },
        ]
      : []),
    ...(isOn('reviews')
      ? [
          {
            id: 'reviews',
            to: `${base}/reviews`,
            label: tr(locale, 'Məhsul rəyləri', 'Product Reviews', 'Отзывы о товарах'),
            icon: MessageSquareText,
          },
        ]
      : []),
    ...(isOn('customers')
      ? [
          {
            id: 'customers',
            to: `${base}/customers`,
            label: tr(locale, 'Müştərilər', 'Customers', 'Клиенты'),
            icon: Users,
          },
        ]
      : []),
    {
      id: 'shipping-support',
      to: `${base}/shipping-support`,
      label: tr(locale, 'Çatdırılma və dəstək', 'Shipping & Support', 'Доставка и поддержка'),
      icon: Truck,
    },
    {
      id: 'settings',
      to: `${base}/settings`,
      label: tr(locale, 'Mağaza ayarları', 'Store Settings', 'Настройки магазина'),
      icon: Settings,
    },
  ];
}
