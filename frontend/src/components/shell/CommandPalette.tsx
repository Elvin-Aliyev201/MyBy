import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  BarChart3,
  CornerDownLeft,
  CreditCard,
  ExternalLink,
  Flame,
  FolderTree,
  MessageSquareText,
  Package,
  Palette,
  ReceiptText,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Store,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import { tenantsApi } from '@/api/tenantsApi';
import { useAuthStore } from '@/stores/authStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { isSuperAdminRole } from '@/types/api';

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type CommandGroup = 'store' | 'stores' | 'platform';

interface CommandItem {
  id: string;
  group: CommandGroup;
  label: string;
  subtitle?: string;
  keywords?: string;
  icon: ReactNode;
  external?: boolean;
  onSelect: () => void;
}

function extractTenantIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/admin\/stores\/([^/]+)/);
  return match?.[1] ?? null;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { tenantId: paramTenantId } = useParams<{ tenantId?: string }>();
  const { locale } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const activeTenantId = paramTenantId ?? extractTenantIdFromPath(location.pathname);

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: tenantsApi.getMyTenants,
    enabled: open,
    staleTime: 60_000,
  });

  const tenants = tenantsQuery.data ?? [];
  const activeTenant = useMemo(
    () => (activeTenantId ? tenants.find((t) => t.id === activeTenantId) ?? null : null),
    [tenants, activeTenantId],
  );

  const isSuperAdmin = isSuperAdminRole(user?.platformRole);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const close = () => onOpenChange(false);
    const list: CommandItem[] = [];

    if (activeTenantId) {
      const base = `/admin/stores/${activeTenantId}`;
      const storeHint = activeTenant?.name ?? tr(locale, 'Aktiv mağaza', 'Active store', 'Активный магазин');
      const go = (path: string) => () => {
        navigate(path);
        close();
      };

      const storePages: Array<{
        id: string;
        path: string;
        label: string;
        keywords: string;
        icon: ReactNode;
      }> = [
        {
          id: 'store-studio',
          path: `${base}/studio`,
          label: tr(locale, 'Səhifə Redaktoru (Studio)', 'Studio', 'Редактор (Studio)'),
          keywords: 'studio editor builder theme layout design dizayn tema',
          icon: <Palette size={16} aria-hidden />,
        },
        {
          id: 'store-products',
          path: `${base}/products`,
          label: tr(locale, 'Məhsullar', 'Products', 'Товары'),
          keywords: 'products catalog sku attributes mehsul товар',
          icon: <Package size={16} aria-hidden />,
        },
        {
          id: 'store-categories',
          path: `${base}/categories`,
          label: tr(locale, 'Kateqoriyalar', 'Categories', 'Категории'),
          keywords: 'categories tree kateqoriya категории',
          icon: <FolderTree size={16} aria-hidden />,
        },
        {
          id: 'store-brands',
          path: `${base}/brands`,
          label: tr(locale, 'Brendlər', 'Brands', 'Бренды'),
          keywords: 'brands brend бренды',
          icon: <Award size={16} aria-hidden />,
        },
        {
          id: 'store-orders',
          path: `${base}/orders`,
          label: tr(locale, 'Sifarişlər', 'Orders', 'Заказы'),
          keywords: 'orders checkout sifaris заказы',
          icon: <ReceiptText size={16} aria-hidden />,
        },
        {
          id: 'store-customers',
          path: `${base}/customers`,
          label: tr(locale, 'Müştərilər', 'Customers', 'Клиенты'),
          keywords: 'customers users crm musteri клиенты',
          icon: <Users size={16} aria-hidden />,
        },
        {
          id: 'store-coupons',
          path: `${base}/coupons`,
          label: tr(locale, 'Kuponlar', 'Coupons', 'Купоны'),
          keywords: 'coupons promo discount kupon купоны',
          icon: <TicketPercent size={16} aria-hidden />,
        },
        {
          id: 'store-campaigns',
          path: `${base}/campaigns`,
          label: tr(locale, 'Kampaniyalar', 'Campaigns', 'Кампании'),
          keywords: 'campaigns sales promo kampaniya кампании',
          icon: <Flame size={16} aria-hidden />,
        },
        {
          id: 'store-reviews',
          path: `${base}/reviews`,
          label: tr(locale, 'Rəylər', 'Reviews', 'Отзывы'),
          keywords: 'reviews ratings reyler отзывы',
          icon: <MessageSquareText size={16} aria-hidden />,
        },
        {
          id: 'store-payments',
          path: `${base}/payments`,
          label: tr(locale, 'Ödənişlər', 'Payments', 'Платежи'),
          keywords: 'payments cards billing odenis платежи',
          icon: <CreditCard size={16} aria-hidden />,
        },
        {
          id: 'store-analytics',
          path: `${base}/analytics`,
          label: tr(locale, 'Analitika', 'Analytics', 'Аналитика'),
          keywords: 'analytics reports revenue statistika аналитика',
          icon: <BarChart3 size={16} aria-hidden />,
        },
        {
          id: 'store-team',
          path: `${base}/team`,
          label: tr(locale, 'Komanda', 'Team', 'Команда'),
          keywords: 'team members roles permissions komanda команда',
          icon: <ShieldCheck size={16} aria-hidden />,
        },
        {
          id: 'store-settings',
          path: `${base}/settings`,
          label: tr(locale, 'Ayarlar', 'Settings', 'Настройки'),
          keywords: 'settings config logo favicon ayarlar настройки',
          icon: <Settings size={16} aria-hidden />,
        },
      ];

      for (const page of storePages) {
        list.push({
          id: page.id,
          group: 'store',
          label: page.label,
          subtitle: storeHint,
          keywords: page.keywords,
          icon: page.icon,
          onSelect: go(page.path),
        });
      }

      if (activeTenant?.slug) {
        list.push({
          id: 'store-live-storefront',
          group: 'store',
          label: tr(locale, 'Canlı Vitrini Aç', 'Open Live Storefront', 'Открыть витрину'),
          subtitle: `/s/${activeTenant.slug}`,
          keywords: `live storefront preview site vitrin витрина ${activeTenant.slug}`,
          icon: <ExternalLink size={16} aria-hidden />,
          external: true,
          onSelect: () => {
            window.open(`/s/${activeTenant.slug}`, '_blank', 'noopener,noreferrer');
            close();
          },
        });
      }
    }

    for (const store of tenants) {
      list.push({
        id: `tenant-${store.id}`,
        group: 'stores',
        label: store.name,
        subtitle: `/s/${store.slug}`,
        keywords: `${store.name} ${store.slug} store magaza магазин`,
        icon: <Store size={16} aria-hidden />,
        onSelect: () => {
          navigate(`/admin/stores/${store.id}`);
          close();
        },
      });
    }

    list.push({
      id: 'platform-stores',
      group: 'platform',
      label: tr(locale, 'Bütün Mağazalar', 'All Stores', 'Все магазины'),
      subtitle: '/admin/stores',
      keywords: 'stores dashboard home magaza магазины',
      icon: <Store size={16} aria-hidden />,
      onSelect: () => {
        navigate('/admin/stores');
        close();
      },
    });

    if (isSuperAdmin) {
      list.push({
        id: 'platform-superadmin',
        group: 'platform',
        label: tr(locale, 'SuperAdmin İcmalı', 'SuperAdmin Overview', 'Обзор SuperAdmin'),
        subtitle: '/superadmin',
        keywords: 'superadmin platform admin control',
        icon: <Shield size={16} aria-hidden />,
        onSelect: () => {
          navigate('/superadmin');
          close();
        },
      });
    }

    return list;
  }, [activeTenantId, activeTenant, tenants, locale, isSuperAdmin, navigate, onOpenChange]);

  const filteredItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return items;
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      const haystack = `${item.label} ${item.subtitle ?? ''} ${item.keywords ?? ''}`.toLowerCase();
      return tokens.every((tok) => haystack.includes(tok));
    });
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(`[data-cp-index="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onOpenChange(false);
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (filteredItems.length === 0) return;
        setActiveIndex((prev) => (prev + 1) % filteredItems.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (filteredItems.length === 0) return;
        setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
        return;
      }
      if (event.key === 'Enter') {
        if (filteredItems.length === 0) return;
        const target = filteredItems[activeIndex];
        if (target) {
          event.preventDefault();
          target.onSelect();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, filteredItems, activeIndex, onOpenChange]);

  if (!open) return null;

  const groupLabels: Record<CommandGroup, string> = {
    store: tr(locale, 'Aktiv mağaza', 'Active store', 'Активный магазин'),
    stores: tr(locale, 'Mağazalarım', 'My stores', 'Мои магазины'),
    platform: tr(locale, 'Platforma', 'Platform', 'Платформа'),
  };

  const groups: Array<{ key: CommandGroup; items: Array<{ item: CommandItem; flatIndex: number }> }> = [];
  let cursor = 0;
  for (const key of ['store', 'stores', 'platform'] as const) {
    const bucket = filteredItems
      .filter((item) => item.group === key)
      .map((item) => ({ item, flatIndex: -1 }));
    if (bucket.length > 0) {
      groups.push({ key, items: bucket });
    }
  }
  const orderedWithIndices = groups.map((group) => ({
    key: group.key,
    items: group.items.map(({ item }) => {
      const idx = cursor;
      cursor += 1;
      return { item, flatIndex: idx };
    }),
  }));
  const flatOrdered = orderedWithIndices.flatMap((g) => g.items.map((x) => x.item));

  const runItemAt = (index: number) => {
    const target = flatOrdered[index] ?? filteredItems[index];
    target?.onSelect();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center pt-[10vh] px-4"
      style={{ zIndex: 120 }}
      role="dialog"
      aria-modal="true"
      aria-label={tr(locale, 'Sürətli keçid və əmrlər', 'Command palette', 'Палитра команд')}
    >
      <button
        type="button"
        aria-label={tr(locale, 'Bağla', 'Close', 'Закрыть')}
        className="fixed inset-0 border-0 cursor-default"
        style={{ background: 'rgba(7, 18, 36, 0.52)', backdropFilter: 'blur(4px)' }}
        onClick={() => onOpenChange(false)}
      />

      <div
        className="relative w-full max-w-[600px] overflow-hidden rounded-2xl border"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--border)',
          color: 'var(--text)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        <div
          className="flex items-center gap-3 px-4 border-b"
          style={{ borderColor: 'var(--border)', height: 54 }}
        >
          <Search size={18} style={{ color: 'var(--blue-600)', flexShrink: 0 }} aria-hidden />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(
              locale,
              'Səhifə, mağaza və ya əməliyyat axtar...',
              'Search pages, stores, or actions...',
              'Поиск страниц, магазинов и действий...',
            )}
            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px]"
            style={{ color: 'var(--text)' }}
            aria-label={tr(locale, 'Əmr axtarışı', 'Search commands', 'Поиск команд')}
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="inline-grid place-items-center w-7 h-7 rounded-lg border cursor-pointer"
            style={{
              background: 'var(--surface-2)',
              borderColor: 'var(--border)',
              color: 'var(--text-2)',
            }}
            aria-label={tr(locale, 'Bağla', 'Close', 'Закрыть')}
          >
            <X size={14} aria-hidden />
          </button>
        </div>

        <div
          ref={listRef}
          className="max-h-[58vh] overflow-y-auto p-2"
          role="listbox"
          aria-label={tr(locale, 'Nəticələr', 'Results', 'Результаты')}
        >
          {orderedWithIndices.length === 0 ? (
            <div
              className="py-10 px-4 text-center text-[13px]"
              style={{ color: 'var(--text-2)' }}
            >
              {tenantsQuery.isLoading
                ? tr(locale, 'Mağazalar yüklənir...', 'Loading stores...', 'Загрузка магазинов...')
                : tr(locale, 'Heç bir nəticə tapılmadı.', 'No matching results found.', 'Ничего не найдено.')}
            </div>
          ) : (
            orderedWithIndices.map((group) => (
              <div key={group.key} className="mb-2 last:mb-0">
                <div
                  className="px-2.5 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-3)' }}
                >
                  {groupLabels[group.key]}
                </div>
                {group.items.map(({ item, flatIndex }) => {
                  const isActive = flatIndex === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      data-cp-index={flatIndex}
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => runItemAt(flatIndex)}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left border transition-colors cursor-pointer"
                      style={{
                        background: isActive ? 'var(--blue-50)' : 'transparent',
                        borderColor: isActive ? 'var(--blue-200)' : 'transparent',
                        color: 'var(--text)',
                      }}
                    >
                      <span
                        className="inline-grid place-items-center w-8 h-8 rounded-lg border shrink-0"
                        style={{
                          background: isActive ? 'var(--surface)' : 'var(--surface-2)',
                          borderColor: isActive ? 'var(--blue-200)' : 'var(--border)',
                          color: isActive ? 'var(--blue-600)' : 'var(--text-2)',
                        }}
                      >
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1 flex flex-col">
                        <span className="text-[13px] font-semibold truncate">{item.label}</span>
                        {item.subtitle ? (
                          <span
                            className="text-[11px] truncate font-mono"
                            style={{ color: 'var(--text-2)' }}
                          >
                            {item.subtitle}
                          </span>
                        ) : null}
                      </span>
                      {isActive ? (
                        <CornerDownLeft
                          size={14}
                          style={{ color: 'var(--blue-600)', flexShrink: 0 }}
                          aria-hidden
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div
          className="flex items-center justify-between gap-3 px-4 py-2 border-t text-[11px]"
          style={{
            borderColor: 'var(--border)',
            background: 'var(--surface-2)',
            color: 'var(--text-2)',
          }}
        >
          <span className="flex items-center gap-3">
            <span>↑↓ {tr(locale, 'Keçid', 'Navigate', 'Навигация')}</span>
            <span>↵ {tr(locale, 'Aç', 'Open', 'Открыть')}</span>
            <span>Esc {tr(locale, 'Bağla', 'Close', 'Закрыть')}</span>
          </span>
          {tenantsQuery.isFetching ? (
            <span>{tr(locale, 'Yenilənir...', 'Syncing...', 'Синхронизация...')}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
