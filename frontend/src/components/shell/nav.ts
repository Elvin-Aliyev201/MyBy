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

export interface ShellNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  match?: string;
  matchFn?: (pathname: string) => boolean;
  end?: boolean;
}

export function buildPlatformTopNav(tenantId: string | null): ShellNavItem[] {
  return [
    { to: '/admin/stores', label: 'Mağazalarım', icon: Store, end: true },
    {
      to: tenantId ? `/admin/stores/${tenantId}/studio` : '/admin/stores',
      label: 'Visual Studio',
      icon: Code2,
      match: '/studio',
    },
    {
      to: tenantId ? `/admin/stores/${tenantId}/products` : '/admin/stores',
      label: 'Admin Panel',
      icon: Box,
      matchFn: (pathname) => /^\/admin\/stores\/[^/]+\/(?!studio(?:\/|$))/.test(pathname),
    },
    { to: '/admin/metrics', label: 'Analitika', icon: BarChart3 },
    { to: '/about', label: 'Haqqımızda', icon: BookOpen },
  ];
}

export function buildPlatformSidebarNav(tenantId: string | null): ShellNavItem[] {
  return [
    { to: '/admin/stores', label: 'Mağazalarım', icon: Store, end: true },
    { to: '/admin/metrics', label: 'Pilot Metrikalar', icon: BarChart3 },
    ...(tenantId
      ? [
          {
            to: `/admin/stores/${tenantId}/studio`,
            label: 'Visual Studio',
            icon: Code2,
            match: '/studio',
          },
          {
            to: `/admin/stores/${tenantId}/products`,
            label: 'Mağaza Admini',
            icon: Package,
            matchFn: (pathname: string) => /^\/admin\/stores\/[^/]+\/(?!studio(?:\/|$))/.test(pathname),
          },
        ]
      : []),
    { to: '/admin/security', label: 'Hesab və təhlükəsizlik', icon: ShieldCheck },
    { to: '/about', label: 'Platforma haqqında', icon: BookOpen },
  ];
}

export function buildStudioSidebarNav(tenantId: string): ShellNavItem[] {
  const base = `/admin/stores/${tenantId}/studio`;
  return [
    { to: `${base}?section=builder`, label: 'Semantik Builder (D&D)', icon: Blocks },
    { to: `${base}?section=layout`, label: 'Layout və widget-lər', icon: PanelsTopLeft },
    { to: `${base}?section=theme`, label: 'Tema və dizayn', icon: Palette },
    { to: `${base}?section=modules`, label: 'Modullar', icon: LayoutGrid, count: 17 },
    { to: `${base}?section=attributes`, label: 'Dinamik atributlar', icon: SlidersHorizontal },
    { to: `${base}?section=versions`, label: 'Yoxlama və versiyalar', icon: CheckCircle2 },
  ];
}

export function buildStoreAdminSidebarNav(
  tenantId: string,
  modules: ModulesConfig | null,
): ShellNavItem[] {
  const base = `/admin/stores/${tenantId}`;
  const isOn = (key: keyof ModulesConfig) => (modules ? Boolean(modules[key]) : true);

  return [
    ...(isOn('products')
      ? [{ to: `${base}/products`, label: 'Məhsullar və atributlar', icon: Package }]
      : []),
    ...(isOn('orders')
      ? [{ to: `${base}/orders`, label: 'Sifarişlər', icon: ReceiptText }]
      : []),
    ...(isOn('categories')
      ? [{ to: `${base}/categories`, label: 'Kateqoriyalar', icon: FolderTree }]
      : []),
    ...(isOn('brands')
      ? [{ to: `${base}/brands`, label: 'Brendlər', icon: Award }]
      : []),
    ...(isOn('coupons')
      ? [{ to: `${base}/coupons`, label: 'Kuponlar', icon: TicketPercent }]
      : []),
    ...(isOn('reviews')
      ? [{ to: `${base}/reviews`, label: 'Məhsul rəyləri', icon: MessageSquareText }]
      : []),
    ...(isOn('customers')
      ? [{ to: `${base}/customers`, label: 'Müştərilər', icon: Users }]
      : []),
    { to: `${base}/shipping-support`, label: 'Çatdırılma və dəstək', icon: Truck },
    { to: `${base}/settings`, label: 'Mağaza ayarları', icon: Settings },
  ];
}
