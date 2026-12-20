import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CreditCard,
  Download,
  Lock,
  Minus,
  Package,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Star,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { analyticsApi } from '@/api/analyticsApi';
import { AnalyticsAbandonedCartsTab } from '@/components/analytics/AnalyticsAbandonedCartsTab';
import { AnalyticsRevenueChart } from '@/components/analytics/AnalyticsRevenueChart';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented, type SegmentOption } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { Tabs, type TabOption } from '@/components/ui/Tabs';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import type { Locale } from '@/i18n/types';
import { tr, useTranslation } from '@/i18n/useTranslation';
import {
  extractProblemMessage,
  extractProblemMessageAsync,
  formatCurrency,
  formatDateTime,
  formatNumber,
  orderStatusLabel,
  parseUtcDate,
  paymentMethodLabel,
  productStatusLabel,
} from '@/lib/format';
import {
  OrderStatus,
  PaymentMethod,
  ProductStatus,
  TENANT_PERMISSIONS,
} from '@/types/api';
import type {
  AnalyticsRangeKey,
  AnalyticsTopProductItem,
} from '@/types/analytics';

function normalizeOrderStatus(raw: string): {
  enumValue: (typeof OrderStatus)[keyof typeof OrderStatus];
  canonical: string;
  barTone: 'success' | 'info' | 'warning' | 'danger' | 'neutral';
} {
  const key = raw.trim().toLowerCase();
  if (key === 'completed' || key === '3') {
    return {
      enumValue: OrderStatus.Completed,
      canonical: 'Completed',
      barTone: 'success',
    };
  }
  if (key === 'confirmed' || key === '2') {
    return {
      enumValue: OrderStatus.Confirmed,
      canonical: 'Confirmed',
      barTone: 'info',
    };
  }
  if (key === 'cancelled' || key === 'canceled' || key === '4') {
    return {
      enumValue: OrderStatus.Cancelled,
      canonical: 'Cancelled',
      barTone: 'danger',
    };
  }
  return {
    enumValue: OrderStatus.Pending,
    canonical: 'Pending',
    barTone: 'warning',
  };
}

function normalizeProductStatus(raw: string): {
  enumValue: (typeof ProductStatus)[keyof typeof ProductStatus];
  canonical: string;
} {
  const key = raw.trim().toLowerCase();
  if (key === 'active' || key === '2') {
    return { enumValue: ProductStatus.Active, canonical: 'Active' };
  }
  if (key === 'archived' || key === '3') {
    return { enumValue: ProductStatus.Archived, canonical: 'Archived' };
  }
  return { enumValue: ProductStatus.Draft, canonical: 'Draft' };
}

function formatPaymentLabel(raw: string): string {
  const key = raw.trim().toLowerCase().replace(/[\s_-]/g, '');
  if (key === 'cashondelivery' || key === 'cod' || key === '1') {
    return paymentMethodLabel(PaymentMethod.CashOnDelivery);
  }
  if (key === 'manualtransfer' || key === 'banktransfer' || key === '2') {
    return paymentMethodLabel(PaymentMethod.ManualTransfer);
  }
  return raw;
}

function formatShortDate(iso: string, locale: Locale): string {
  const date = parseUtcDate(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const intlLocale =
    locale === 'az' ? 'az-AZ' : locale === 'ru' ? 'ru-RU' : 'en-GB';
  return new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function DeltaPill({
  changePct,
  locale,
}: {
  changePct: number | null;
  locale: Locale;
}) {
  if (changePct === null || Number.isNaN(changePct)) {
    return (
      <span className="analytics-delta analytics-delta--neutral tabular">
        <Minus size={13} aria-hidden />
        <span>{tr(locale, 'Müqayisə yoxdur', 'No prior period', 'Нет базы')}</span>
      </span>
    );
  }

  const rounded = Number(changePct.toFixed(1));
  const isPositive = rounded > 0;
  const isNegative = rounded < 0;
  const toneClass = isPositive
    ? 'analytics-delta--positive'
    : isNegative
      ? 'analytics-delta--negative'
      : 'analytics-delta--neutral';

  return (
    <span className={`analytics-delta ${toneClass} tabular`}>
      {isPositive ? (
        <ArrowUpRight size={13} aria-hidden />
      ) : isNegative ? (
        <ArrowDownRight size={13} aria-hidden />
      ) : (
        <Minus size={13} aria-hidden />
      )}
      <span>
        {isPositive ? '+' : ''}
        {rounded}%
      </span>
    </span>
  );
}

type AnalyticsTab = 'overview' | 'abandoned-carts';

export function StoreAnalyticsPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);

  const [range, setRange] = useState<AnalyticsRangeKey>('30d');
  const [isExporting, setIsExporting] = useState(false);
  const [tabAbandonedCount, setTabAbandonedCount] = useState<number | null>(null);

  const canViewAnalytics = !accessLoading && !accessError && can(TENANT_PERMISSIONS.AnalyticsView);
  const canViewAbandonedCarts =
    !accessLoading &&
    !accessError &&
    (can(TENANT_PERMISSIONS.OrdersRead) || can(TENANT_PERMISSIONS.AnalyticsView));

  const requestedTab = searchParams.get('tab');
  const activeTab: AnalyticsTab =
    requestedTab === 'abandoned-carts' && canViewAbandonedCarts
      ? 'abandoned-carts'
      : canViewAnalytics
        ? 'overview'
        : 'abandoned-carts';

  function handleTabChange(nextTab: AnalyticsTab) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextTab === 'overview') {
          next.delete('tab');
        } else {
          next.set('tab', nextTab);
        }
        return next;
      },
      { replace: true },
    );
  }

  const overviewQuery = useQuery({
    queryKey: ['analytics', 'overview', tenantId, range],
    queryFn: () => analyticsApi.getStoreOverview(tenantId!, range),
    enabled: Boolean(tenantId) && !accessLoading && !accessError && canViewAnalytics,
  });

  const abandonedCartsFetching = useIsFetching({
    queryKey: ['abandoned-carts', tenantId],
  });

  const rangeOptions: SegmentOption<AnalyticsRangeKey>[] = [
    { value: '7d', label: tr(locale, '7 gün', '7 days', '7 дней') },
    { value: '30d', label: tr(locale, '30 gün', '30 days', '30 дней') },
    { value: '90d', label: tr(locale, '90 gün', '90 days', '90 дней') },
    { value: 'ytd', label: tr(locale, 'Bu il', 'YTD', 'Этот год') },
    { value: 'all', label: tr(locale, 'Hamısı', 'All time', 'Всё время') },
  ];

  async function handleExportCsv() {
    if (!tenantId) return;
    setIsExporting(true);
    try {
      const blob = await analyticsApi.downloadCsvExport(tenantId, range);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `store-analytics-${range}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success(
        tr(
          locale,
          'Analitika CSV faylı endirildi',
          'Analytics CSV exported',
          'CSV-отчёт аналитики скачан',
        ),
      );
    } catch (error) {
      toast.error(await extractProblemMessageAsync(error));
    } finally {
      setIsExporting(false);
    }
  }

  const data = overviewQuery.data;
  const currency = data?.currency || 'AZN';

  const topProductColumns: TableColumn<AnalyticsTopProductItem>[] = useMemo(
    () => [
      {
        key: 'product',
        header: tr(locale, 'Məhsul', 'Product', 'Товар'),
        render: (item) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
            <span style={{ fontWeight: 650, color: 'var(--text)' }}>
              {item.title}
            </span>
            <span
              className="tabular"
              style={{
                fontSize: 'var(--fs-12)',
                color: 'var(--text-3)',
                fontFamily: 'ui-monospace, monospace',
              }}
            >
              {item.sku}
            </span>
          </div>
        ),
      },
      {
        key: 'units',
        header: tr(locale, 'Satılıb', 'Units', 'Продано'),
        align: 'right',
        render: (item) => (
          <span className="tabular" style={{ fontWeight: 650 }}>
            {formatNumber(item.unitsSold)}
          </span>
        ),
      },
      {
        key: 'revenue',
        header: tr(locale, 'Gəlir və pay', 'Revenue & Share', 'Выручка и доля'),
        align: 'right',
        render: (item) => (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 4,
              minWidth: 112,
            }}
          >
            <span className="tabular" style={{ fontWeight: 650, color: 'var(--text)' }}>
              {formatCurrency(item.revenue, currency)}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
              <div className="analytics-share-bar" style={{ height: 5 }}>
                <div
                  className="analytics-share-bar__fill"
                  style={{ width: `${Math.min(100, Math.max(0, item.revenueSharePct))}%` }}
                />
              </div>
              <span
                className="tabular"
                style={{ fontSize: 'var(--fs-11)', color: 'var(--text-3)', minWidth: 34, textAlign: 'right' }}
              >
                {item.revenueSharePct.toFixed(1)}%
              </span>
            </div>
          </div>
        ),
      },
      {
        key: 'stock',
        header: tr(locale, 'Qalıq', 'Stock', 'Остаток'),
        align: 'right',
        render: (item) => {
          const tone =
            item.currentStock <= 0
              ? 'danger'
              : item.currentStock <= 5
                ? 'warning'
                : 'success';
          return (
            <Badge tone={tone} dot>
              <span className="tabular">
                {item.currentStock <= 0
                  ? tr(locale, 'Bitib', 'Out', 'Нет')
                  : `${formatNumber(item.currentStock)} ${tr(locale, 'əd.', 'pcs', 'шт.')}`}
              </span>
            </Badge>
          );
        },
      },
    ],
    [locale, currency],
  );

  if (!accessLoading && (accessError || (!canViewAnalytics && !canViewAbandonedCarts))) {
    return (
      <div className="page analytics-page">
        <Panel>
          <div className="empty">
            <span className="empty__icon" aria-hidden>
              <Lock size={22} />
            </span>
            <h2 className="empty__title">
              {tr(
                locale,
                'Analitika bölməsinə giriş icazəniz yoxdur',
                'You do not have permission to view store analytics',
                'У вас нет доступа к просмотру аналитики магазина',
              )}
            </h2>
            <p className="empty__text">
              {tr(
                locale,
                'Bu bölməyə daxil olmaq üçün mağaza sahibindən "analytics.view" və ya "orders.read" icazəsini tələb edin.',
                'Request the "analytics.view" or "orders.read" permission from your store owner to access reports.',
                'Запросите разрешение «analytics.view» или «orders.read» у владельца магазина для доступа к отчётам.',
              )}
            </p>
          </div>
        </Panel>
      </div>
    );
  }

  const totalCarts =
    (data?.convertedCartsCount ?? 0) +
    (data?.activeCartsCount ?? 0) +
    (data?.abandonedCartsCount ?? 0);

  const convertedPct =
    totalCarts > 0 ? ((data?.convertedCartsCount ?? 0) / totalCarts) * 100 : 0;
  const activeCartPct =
    totalCarts > 0 ? ((data?.activeCartsCount ?? 0) / totalCarts) * 100 : 0;
  const abandonedCartPct =
    totalCarts > 0 ? ((data?.abandonedCartsCount ?? 0) / totalCarts) * 100 : 0;

  const abandonedBadgeCount = data?.abandonedCartsCount ?? tabAbandonedCount ?? 0;

  const tabOptions: TabOption<AnalyticsTab>[] = [
    ...(canViewAnalytics
      ? [
          {
            value: 'overview' as const,
            label: (
              <span className="inline-flex items-center gap-1.5">
                <BarChart3 size={15} aria-hidden />
                <span>{tr(locale, 'Ümumi Analitika', 'Overview', 'Обзор')}</span>
              </span>
            ),
          },
        ]
      : []),
    ...(canViewAbandonedCarts
      ? [
          {
            value: 'abandoned-carts' as const,
            label: (
              <span className="inline-flex items-center gap-1.5">
                <ShoppingCart size={15} aria-hidden />
                <span>
                  {tr(locale, 'Tərk edilmiş səbətlər', 'Abandoned Carts', 'Брошенные корзины')}
                </span>
              </span>
            ),
            badge: abandonedBadgeCount > 0 ? abandonedBadgeCount : undefined,
          },
        ]
      : []),
  ];

  const isOverviewLoading = accessLoading || overviewQuery.isLoading;
  const isRefreshing =
    activeTab === 'abandoned-carts'
      ? abandonedCartsFetching > 0 || overviewQuery.isFetching
      : overviewQuery.isFetching;

  function handleRefresh() {
    if (!tenantId) return;
    if (activeTab === 'abandoned-carts') {
      void queryClient.invalidateQueries({ queryKey: ['abandoned-carts', tenantId] });
      if (canViewAnalytics) {
        void queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
      }
      return;
    }
    void overviewQuery.refetch();
  }

  return (
    <div className="page analytics-page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title inline-flex items-center gap-2.5">
            <BarChart3 size={24} style={{ color: 'var(--accent, var(--blue-600))' }} aria-hidden />
            <span>
              {tr(locale, 'Mağaza Analitikası', 'Store Analytics', 'Аналитика магазина')}
            </span>
          </h1>
          <p className="page-head__desc">
            {tr(
              locale,
              'Gəlir dinamikası, sifariş konversiyası, kateqoriya payları, kupon effektivliyi və tərk edilmiş səbətlər.',
              'Revenue velocity, cart conversion funnel, category share, coupon ROI, and abandoned cart recovery.',
              'Динамика выручки, воронка конверсии корзин, доли категорий, купоны и брошенные корзины.',
            )}
          </p>
          {activeTab === 'overview' && data && (
            <div style={{ marginTop: 10 }}>
              <span className="analytics-period-pill tabular">
                <Calendar size={13} aria-hidden />
                <span>
                  {formatShortDate(data.fromUtc, locale)} — {formatShortDate(data.toUtc, locale)}
                </span>
              </span>
            </div>
          )}
        </div>

        <div className="page-head__actions">
          {activeTab === 'overview' && canViewAnalytics ? (
            <Segmented
              size="sm"
              label={tr(locale, 'Hesabat dövrü', 'Reporting range', 'Период отчёта')}
              options={rangeOptions}
              value={range}
              onChange={setRange}
            />
          ) : null}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing || accessLoading}
            leadingIcon={
              <RefreshCw
                size={15}
                className={isRefreshing ? 'animate-spin' : undefined}
              />
            }
          >
            {tr(locale, 'Yenilə', 'Refresh', 'Обновить')}
          </Button>
          {activeTab === 'overview' && canViewAnalytics ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => void handleExportCsv()}
              disabled={isExporting || isOverviewLoading || !data}
              leadingIcon={<Download size={15} />}
            >
              {isExporting
                ? tr(locale, 'Hazırlanır...', 'Exporting...', 'Экспорт...')
                : tr(locale, 'CSV Yüklə', 'Export CSV', 'Скачать CSV')}
            </Button>
          ) : null}
        </div>
      </div>

      {!accessLoading && tabOptions.length > 0 ? (
        <Tabs
          label={tr(locale, 'Analitika bölmələri', 'Analytics sections', 'Разделы аналитики')}
          value={activeTab}
          onChange={handleTabChange}
          options={tabOptions}
        />
      ) : null}

      {activeTab === 'abandoned-carts' && !accessLoading && canViewAbandonedCarts && tenantId ? (
        <AnalyticsAbandonedCartsTab
          tenantId={tenantId}
          enabled={canViewAbandonedCarts}
          onAbandonedCountChange={setTabAbandonedCount}
        />
      ) : isOverviewLoading ? (
        <div className="flex flex-col gap-5" aria-busy="true">
          <div className="analytics-kpis">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="analytics-kpi">
                <Skeleton width="45%" height={14} />
                <Skeleton width="62%" height={30} />
                <Skeleton width="80%" height={14} />
              </div>
            ))}
          </div>
          <Panel>
            <PanelSection className="flex flex-col gap-4">
              <Skeleton width="35%" height={18} />
              <Skeleton height={260} />
              <div className="analytics-finance-strip">
                {[0, 1, 2, 3].map((item) => (
                  <Skeleton key={item} height={64} />
                ))}
              </div>
            </PanelSection>
          </Panel>
          <div className="analytics-split-asymmetric">
            <Panel>
              <PanelSection className="flex flex-col gap-3">
                <Skeleton width="50%" height={18} />
                <Skeleton height={160} />
              </PanelSection>
            </Panel>
            <Panel>
              <PanelSection className="flex flex-col gap-3">
                <Skeleton width="50%" height={18} />
                <Skeleton height={160} />
              </PanelSection>
            </Panel>
          </div>
        </div>
      ) : overviewQuery.isError || !data ? (
        <ErrorState
          title={tr(
            locale,
            'Mağaza analitikasını yükləmək mümkün olmadı',
            'Unable to load store analytics',
            'Не удалось загрузить аналитику магазина',
          )}
          description={
            overviewQuery.error
              ? extractProblemMessage(overviewQuery.error)
              : undefined
          }
          onRetry={() => void overviewQuery.refetch()}
        />
      ) : (
        <>
          <section
            className="analytics-kpis"
            aria-label={tr(
              locale,
              'Əsas performans göstəriciləri',
              'Executive performance metrics',
              'Ключевые показатели эффективности',
            )}
          >
            <article className="analytics-kpi">
              <div className="analytics-kpi__top">
                <span className="analytics-kpi__label">
                  {tr(locale, 'Ümumi Gəlir (GMV)', 'Gross Revenue (GMV)', 'Валовая выручка (GMV)')}
                </span>
                <span className="analytics-kpi__icon" aria-hidden>
                  <TrendingUp size={17} />
                </span>
              </div>
              <div className="analytics-kpi__value-row">
                <span className="analytics-kpi__value tabular">
                  {formatCurrency(data.grossRevenue, currency)}
                </span>
              </div>
              <div className="analytics-kpi__foot">
                <span className="analytics-kpi__sub tabular">
                  {tr(locale, 'Tamamlanmış:', 'Completed:', 'Выполнено:')}{' '}
                  <strong style={{ color: 'var(--text)' }}>
                    {formatCurrency(data.completedRevenue, currency)}
                  </strong>
                </span>
                <DeltaPill changePct={data.revenueChangePct} locale={locale} />
              </div>
            </article>

            <article className="analytics-kpi">
              <div className="analytics-kpi__top">
                <span className="analytics-kpi__label">
                  {tr(locale, 'Sifarişlər', 'Orders', 'Заказы')}
                </span>
                <span className="analytics-kpi__icon" aria-hidden>
                  <ShoppingBag size={17} />
                </span>
              </div>
              <div className="analytics-kpi__value-row">
                <span className="analytics-kpi__value tabular">
                  {formatNumber(data.totalOrders)}
                </span>
                <DeltaPill changePct={data.ordersChangePct} locale={locale} />
              </div>
              <div className="analytics-kpi__foot">
                <span className="analytics-kpi__sub tabular">
                  AOV:{' '}
                  <strong style={{ color: 'var(--text)' }}>
                    {formatCurrency(data.averageOrderValue, currency)}
                  </strong>
                </span>
                <DeltaPill changePct={data.aovChangePct} locale={locale} />
              </div>
            </article>

            <article className="analytics-kpi">
              <div className="analytics-kpi__top">
                <span className="analytics-kpi__label">
                  {tr(locale, 'Səbət Konversiyası', 'Cart Conversion', 'Конверсия корзин')}
                </span>
                <span className="analytics-kpi__icon" aria-hidden>
                  <ShoppingCart size={17} />
                </span>
              </div>
              <div className="analytics-kpi__value-row">
                <span className="analytics-kpi__value tabular">
                  {data.cartConversionRatePct.toFixed(1)}%
                </span>
              </div>
              <div className="analytics-funnel-bar" aria-hidden>
                {convertedPct > 0 && (
                  <div
                    className="analytics-funnel-bar__segment analytics-funnel-bar__segment--converted"
                    style={{ width: `${convertedPct}%` }}
                  />
                )}
                {activeCartPct > 0 && (
                  <div
                    className="analytics-funnel-bar__segment analytics-funnel-bar__segment--active"
                    style={{ width: `${activeCartPct}%` }}
                  />
                )}
                {abandonedCartPct > 0 && (
                  <div
                    className="analytics-funnel-bar__segment analytics-funnel-bar__segment--abandoned"
                    style={{ width: `${abandonedCartPct}%` }}
                  />
                )}
              </div>
              <div className="analytics-kpi__foot" style={{ paddingTop: 6, borderTop: 0 }}>
                <span className="analytics-kpi__sub tabular">
                  {formatNumber(data.convertedCartsCount)}{' '}
                  {tr(locale, 'satış', 'converted', 'оформлено')} ·{' '}
                  {formatNumber(data.activeCartsCount)}{' '}
                  {tr(locale, 'aktiv', 'active', 'актив.')} ·{' '}
                  {canViewAbandonedCarts ? (
                    <button
                      type="button"
                      onClick={() => handleTabChange('abandoned-carts')}
                      style={{
                        border: 0,
                        background: 'transparent',
                        padding: 0,
                        color: 'var(--accent, var(--blue-600))',
                        fontWeight: 650,
                        textDecoration: 'underline',
                        textUnderlineOffset: 2,
                        cursor: 'pointer',
                      }}
                    >
                      {formatNumber(data.abandonedCartsCount)}{' '}
                      {tr(locale, 'tərk edilib', 'abandoned', 'брошено')}
                    </button>
                  ) : (
                    <>
                      {formatNumber(data.abandonedCartsCount)}{' '}
                      {tr(locale, 'tərk edilib', 'abandoned', 'брошено')}
                    </>
                  )}
                </span>
              </div>
            </article>

            <article className="analytics-kpi">
              <div className="analytics-kpi__top">
                <span className="analytics-kpi__label">
                  {tr(locale, 'Müştərilər', 'Customers', 'Клиенты')}
                </span>
                <span className="analytics-kpi__icon" aria-hidden>
                  <Users size={17} />
                </span>
              </div>
              <div className="analytics-kpi__value-row">
                <span className="analytics-kpi__value tabular">
                  {formatNumber(data.periodUniqueCustomers)}
                </span>
                <Badge tone="info">
                  <span className="tabular">
                    {data.repeatCustomerRatePct.toFixed(1)}%{' '}
                    {tr(locale, 'təkrar', 'repeat', 'повтор.')}
                  </span>
                </Badge>
              </div>
              <div className="analytics-kpi__foot">
                <span className="analytics-kpi__sub tabular">
                  {tr(locale, 'Qeydiyyatlı:', 'Registered:', 'Зарег.:')}{' '}
                  <strong style={{ color: 'var(--text)' }}>
                    {formatNumber(data.registeredCustomersTotal)}
                  </strong>
                </span>
                <span className="analytics-kpi__sub tabular">
                  {formatNumber(data.repeatCustomersCount)}{' '}
                  {tr(locale, 'təkrar alıcı', 'repeat buyers', 'повторных')}
                </span>
              </div>
            </article>
          </section>

          <Panel
            title={tr(
              locale,
              'Gəlir və Sifariş Dinamikası',
              'Revenue & Order Velocity',
              'Динамика выручки и заказов',
            )}
            description={tr(
              locale,
              'Seçilmiş dövr üzrə zaman axını, tamamlanmış gəlir müqayisəsi və maliyyə bölgüsü.',
              'Time-series performance across the selected window with net financial breakdown.',
              'Временной ряд за выбранный период и структура финансовых показателей.',
            )}
          >
            <PanelSection className="flex flex-col gap-5">
              <AnalyticsRevenueChart
                points={data.revenueTrend}
                currency={currency}
                locale={locale}
              />

              <div className="analytics-finance-strip">
                <div className="analytics-finance-cell">
                  <span className="analytics-finance-cell__label">
                    {tr(locale, 'Məhsul cəmi', 'Items Subtotal', 'Сумма товаров')}
                  </span>
                  <span className="analytics-finance-cell__value tabular">
                    {formatCurrency(data.netSubtotal, currency)}
                  </span>
                </div>
                <div className="analytics-finance-cell">
                  <span className="analytics-finance-cell__label">
                    {tr(locale, 'Endirimlər', 'Discounts', 'Скидки')}
                  </span>
                  <span className="analytics-finance-cell__value analytics-finance-cell__value--warning tabular">
                    −{formatCurrency(data.totalDiscounts, currency)}
                  </span>
                </div>
                <div className="analytics-finance-cell">
                  <span className="analytics-finance-cell__label">
                    {tr(locale, 'Çatdırılma gəliri', 'Shipping Revenue', 'Доставка')}
                  </span>
                  <span className="analytics-finance-cell__value tabular">
                    {formatCurrency(data.shippingRevenue, currency)}
                  </span>
                </div>
                <div className="analytics-finance-cell">
                  <span className="analytics-finance-cell__label">
                    {tr(locale, 'Ləğv edilən məbləğ', 'Cancelled Volume', 'Отменено')}
                  </span>
                  <span className="analytics-finance-cell__value analytics-finance-cell__value--danger tabular">
                    {formatCurrency(data.cancelledRevenue, currency)}
                  </span>
                </div>
              </div>
            </PanelSection>
          </Panel>

          <div className="analytics-split-asymmetric">
            <Panel
              title={tr(
                locale,
                'Sifariş Statusları, Ödəniş və Kuponlar',
                'Order Mix, Payments & Coupons',
                'Статусы заказов, оплата и купоны',
              )}
              description={tr(
                locale,
                'Sifariş axınının statuslara, ödəniş üsullarına və promo kodlara görə paylanması.',
                'Order pipeline distribution, payment method split, and promo code performance.',
                'Распределение заказов по статусам, способам оплаты и промокодам.',
              )}
            >
              <PanelSection
                title={tr(locale, 'Sifariş Statusları', 'Order Statuses', 'Статусы заказов')}
              >
                {data.statusBreakdown.length === 0 ? (
                  <div className="analytics-empty-inline">
                    {tr(
                      locale,
                      'Bu dövrdə sifariş statusu qeydə alınmayıb.',
                      'No order statuses recorded in this period.',
                      'За этот период статусы заказов отсутствуют.',
                    )}
                  </div>
                ) : (
                  <div className="analytics-breakdown-list">
                    {data.statusBreakdown.map((item) => {
                      const normalized = normalizeOrderStatus(item.status);
                      return (
                        <div key={item.status} className="analytics-breakdown-item">
                          <div className="analytics-breakdown-item__head">
                            <StatusBadge
                              kind="order"
                              value={normalized.canonical}
                              label={orderStatusLabel(normalized.enumValue)}
                            />
                            <span className="analytics-breakdown-item__meta tabular">
                              <span>
                                {formatNumber(item.count)}{' '}
                                {tr(locale, 'sifariş', 'orders', 'зак.')}
                              </span>
                              <span>·</span>
                              <strong style={{ color: 'var(--text)' }}>
                                {formatCurrency(item.revenue, currency)}
                              </strong>
                              <span>({item.sharePct.toFixed(1)}%)</span>
                            </span>
                          </div>
                          <div className="analytics-share-bar">
                            <div
                              className={`analytics-share-bar__fill ${
                                normalized.barTone === 'success'
                                  ? 'analytics-share-bar__fill--success'
                                  : normalized.barTone === 'warning'
                                    ? 'analytics-share-bar__fill--warning'
                                    : normalized.barTone === 'danger'
                                      ? 'analytics-share-bar__fill--danger'
                                      : ''
                              }`}
                              style={{
                                width: `${Math.min(100, Math.max(0, item.sharePct))}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </PanelSection>

              <PanelSection
                title={tr(locale, 'Ödəniş Üsulları', 'Payment Methods', 'Способы оплаты')}
              >
                {data.paymentMethods.length === 0 ? (
                  <div className="analytics-empty-inline">
                    {tr(
                      locale,
                      'Ödəniş üsulu məlumatı yoxdur.',
                      'No payment method data in this period.',
                      'Нет данных по способам оплаты за этот период.',
                    )}
                  </div>
                ) : (
                  <div className="analytics-breakdown-list">
                    {data.paymentMethods.map((item) => (
                      <div key={item.paymentMethod} className="analytics-breakdown-item">
                        <div className="analytics-breakdown-item__head">
                          <span className="inline-flex items-center gap-2" style={{ fontWeight: 600 }}>
                            <CreditCard size={14} style={{ color: 'var(--text-3)' }} aria-hidden />
                            <span>{formatPaymentLabel(item.paymentMethod)}</span>
                          </span>
                          <span className="analytics-breakdown-item__meta tabular">
                            <span>
                              {formatNumber(item.count)}{' '}
                              {tr(locale, 'əməliyyat', 'txns', 'оплат')}
                            </span>
                            <span>·</span>
                            <strong style={{ color: 'var(--text)' }}>
                              {formatCurrency(item.revenue, currency)}
                            </strong>
                            <span>({item.sharePct.toFixed(1)}%)</span>
                          </span>
                        </div>
                        <div className="analytics-share-bar">
                          <div
                            className="analytics-share-bar__fill"
                            style={{
                              width: `${Math.min(100, Math.max(0, item.sharePct))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </PanelSection>

              <PanelSection
                title={tr(
                  locale,
                  'Aktiv Kupon Performansı',
                  'Coupon Performance',
                  'Эффективность купонов',
                )}
              >
                {data.topCoupons.length === 0 ? (
                  <div className="analytics-empty-inline">
                    {tr(
                      locale,
                      'Bu dövrdə kupon istifadə edilməyib.',
                      'No coupon redemptions during this period.',
                      'Купоны не использовались за этот период.',
                    )}
                  </div>
                ) : (
                  <div className="analytics-coupon-grid">
                    {data.topCoupons.map((coupon) => (
                      <div key={coupon.couponCode} className="analytics-coupon-row">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="analytics-coupon-code">
                            <Tag size={12} aria-hidden />
                            <span>{coupon.couponCode}</span>
                          </span>
                          <span
                            className="tabular"
                            style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}
                          >
                            {formatNumber(coupon.ordersCount)}{' '}
                            {tr(locale, 'sifariş', 'orders', 'заказов')}
                          </span>
                        </div>
                        <div className="flex flex-col items-end tabular">
                          <span style={{ fontWeight: 700, fontSize: 'var(--fs-13)' }}>
                            {formatCurrency(coupon.revenueTotal, currency)}
                          </span>
                          <span style={{ fontSize: 'var(--fs-11)', color: 'var(--amber-700)' }}>
                            {tr(locale, 'Endirim:', 'Discount:', 'Скидка:')}{' '}
                            {formatCurrency(coupon.discountTotal, currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </PanelSection>
            </Panel>

            <Panel
              title={tr(
                locale,
                'Kateqoriya Payı & Kataloq Sağlamlığı',
                'Category Share & Catalog Health',
                'Доля категорий и состояние каталога',
              )}
              description={tr(
                locale,
                'Kateqoriyalar üzrə satış töhfəsi, məhsul statusları, stok dəyəri və müştəri rəyləri.',
                'Category revenue contribution, SKU status distribution, stock valuation, and review ratings.',
                'Вклад категорий в выручку, статусы товаров, оценка запасов и рейтинг отзывов.',
              )}
            >
              <PanelSection
                title={tr(
                  locale,
                  'Kateqoriya Performansı',
                  'Category Performance',
                  'Продажи по категориям',
                )}
              >
                {data.categoryPerformance.length === 0 ? (
                  <div className="analytics-empty-inline">
                    {tr(
                      locale,
                      'Kateqoriya üzrə satış qeydə alınmayıb.',
                      'No category sales recorded in this period.',
                      'Нет продаж по категориям за этот период.',
                    )}
                  </div>
                ) : (
                  <div className="analytics-breakdown-list">
                    {data.categoryPerformance.map((cat) => (
                      <div key={cat.categoryId} className="analytics-breakdown-item">
                        <div className="analytics-breakdown-item__head">
                          <span style={{ fontWeight: 650, color: 'var(--text)' }}>
                            {cat.categoryName}
                          </span>
                          <span className="analytics-breakdown-item__meta tabular">
                            <span>
                              {formatNumber(cat.unitsSold)}{' '}
                              {tr(locale, 'əd.', 'units', 'шт.')}
                            </span>
                            <span>·</span>
                            <strong style={{ color: 'var(--text)' }}>
                              {formatCurrency(cat.revenue, currency)}
                            </strong>
                            <span>({cat.revenueSharePct.toFixed(1)}%)</span>
                          </span>
                        </div>
                        <div className="analytics-share-bar">
                          <div
                            className="analytics-share-bar__fill"
                            style={{
                              width: `${Math.min(100, Math.max(0, cat.revenueSharePct))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </PanelSection>

              <PanelSection
                title={tr(
                  locale,
                  'Kataloq & Stok Sağlamlığı',
                  'Catalog & Inventory Health',
                  'Состояние каталога и склада',
                )}
              >
                <div className="flex flex-col gap-3">
                  <div className="analytics-rating-banner">
                    <div className="flex items-center gap-2.5">
                      <div className="analytics-rating-stars" aria-hidden>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={15}
                            fill={
                              star <= Math.round(data.inventory.averageRating)
                                ? 'currentColor'
                                : 'none'
                            }
                          />
                        ))}
                      </div>
                      <span className="tabular" style={{ fontWeight: 750, fontSize: 'var(--fs-15)' }}>
                        {data.inventory.averageRating.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge tone="success">
                        <span className="tabular">
                          {formatNumber(data.inventory.approvedReviewsCount)}{' '}
                          {tr(locale, 'təsdiqli rəy', 'approved', 'одобрено')}
                        </span>
                      </Badge>
                      {data.inventory.pendingReviewsCount > 0 && (
                        <Badge tone="warning">
                          <span className="tabular">
                            {formatNumber(data.inventory.pendingReviewsCount)}{' '}
                            {tr(locale, 'gözləyən', 'pending', 'ожидает')}
                          </span>
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="analytics-health-grid">
                    <div className="analytics-health-stat">
                      <span className="analytics-health-stat__label">
                        {tr(locale, 'Aktiv / Cəmi məhsul', 'Active / Total SKUs', 'Активные / Всего SKU')}
                      </span>
                      <span className="analytics-health-stat__value tabular">
                        {formatNumber(data.inventory.activeProducts)}{' '}
                        <span style={{ fontSize: 'var(--fs-13)', color: 'var(--text-3)', fontWeight: 600 }}>
                          / {formatNumber(data.inventory.totalProducts)}
                        </span>
                      </span>
                      <span style={{ fontSize: 'var(--fs-11)', color: 'var(--text-3)' }}>
                        {formatNumber(data.inventory.draftProducts)}{' '}
                        {tr(locale, 'qaralama', 'draft', 'черновик')} ·{' '}
                        {formatNumber(data.inventory.archivedProducts)}{' '}
                        {tr(locale, 'arxiv', 'archived', 'архив')}
                      </span>
                    </div>

                    <div className="analytics-health-stat">
                      <span className="analytics-health-stat__label">
                        {tr(locale, 'Ümumi stok dəyəri', 'Total Inventory Value', 'Стоимость запасов')}
                      </span>
                      <span className="analytics-health-stat__value tabular">
                        {formatCurrency(data.inventory.totalInventoryValue, currency)}
                      </span>
                      <span style={{ fontSize: 'var(--fs-11)', color: 'var(--text-3)' }} className="tabular">
                        {formatNumber(data.inventory.totalInventoryUnits)}{' '}
                        {tr(locale, 'ədəd anbar qalığı', 'units in stock', 'ед. на складе')}
                      </span>
                    </div>

                    <div className="analytics-health-stat">
                      <span className="analytics-health-stat__label">
                        {tr(locale, 'Bitmiş məhsullar', 'Out of Stock', 'Нет в наличии')}
                      </span>
                      <span
                        className="analytics-health-stat__value tabular"
                        style={{
                          color:
                            data.inventory.outOfStockCount > 0
                              ? 'var(--red-700)'
                              : 'var(--text)',
                        }}
                      >
                        {formatNumber(data.inventory.outOfStockCount)}
                      </span>
                    </div>

                    <div className="analytics-health-stat">
                      <span className="analytics-health-stat__label">
                        {tr(locale, 'Aşağı stok (≤ 5)', 'Low Stock (≤ 5)', 'Мало на складе (≤ 5)')}
                      </span>
                      <span
                        className="analytics-health-stat__value tabular"
                        style={{
                          color:
                            data.inventory.lowStockCount > 0
                              ? 'var(--amber-700)'
                              : 'var(--text)',
                        }}
                      >
                        {formatNumber(data.inventory.lowStockCount)}
                      </span>
                    </div>
                  </div>
                </div>
              </PanelSection>
            </Panel>
          </div>

          <div className="analytics-split-even">
            <Panel
              flush
              title={tr(
                locale,
                'Ən Çox Satılan Məhsullar',
                'Top Selling Products',
                'Лидеры продаж',
              )}
              description={tr(
                locale,
                'Gəlir payı, satılan miqdar və cari anbar qalığına görə lider SKU-lar.',
                'Top performing SKUs ranked by revenue contribution and remaining stock.',
                'Самые продаваемые SKU по вкладу в выручку и остатку на складе.',
              )}
              actions={
                tenantId && can(TENANT_PERMISSIONS.CatalogRead) ? (
                  <Link
                    to={`/admin/stores/${tenantId}/products`}
                    className="btn btn--secondary btn--sm"
                  >
                    <span>{tr(locale, 'Kataloq', 'Catalog', 'Каталог')}</span>
                    <ArrowRight size={14} aria-hidden />
                  </Link>
                ) : null
              }
            >
              <Table
                columns={topProductColumns}
                data={data.topProducts}
                rowKey={(item) => item.productId}
                emptyTitle={tr(
                  locale,
                  'Bu dövrdə satış qeydə alınmayıb',
                  'No product sales in this period',
                  'Нет продаж товаров за этот период',
                )}
                emptyDescription={tr(
                  locale,
                  'Sifarişlər tamamlandıqca ən çox gəlir gətirən məhsullar burada görünəcək.',
                  'Best-selling SKUs will rank here once orders are placed.',
                  'Здесь отобразятся товары с наибольшими продажами после оформления заказов.',
                )}
              />
            </Panel>

            <div className="flex flex-col gap-5">
              <Panel
                title={tr(
                  locale,
                  'Aşağı Stok Xəbərdarlıqları',
                  'Low Stock Alerts',
                  'Уведомления об остатках',
                )}
                description={tr(
                  locale,
                  'Anbar qalığı 5 ədəd və ya daha az olan aktiv məhsullar.',
                  'Products with stock quantity at or below 5 units requiring replenishment.',
                  'Товары с остатком 5 единиц и менее, требующие пополнения.',
                )}
                actions={
                  tenantId && can(TENANT_PERMISSIONS.CatalogRead) ? (
                    <Link
                      to={`/admin/stores/${tenantId}/products`}
                      className="btn btn--secondary btn--sm"
                    >
                      <Package size={14} aria-hidden />
                      <span>{tr(locale, 'Stoku yenilə', 'Manage stock', 'К товарам')}</span>
                    </Link>
                  ) : null
                }
              >
                <PanelSection>
                  {data.lowStockProducts.length === 0 ? (
                    <div className="analytics-empty-inline">
                      {tr(
                        locale,
                        'Aşağı stok xəbərdarlığı yoxdur — bütün məhsulların qalığı kifayətdir.',
                        'No low stock alerts — inventory levels look healthy.',
                        'Предупреждений нет — остатки всех товаров в норме.',
                      )}
                    </div>
                  ) : (
                    <div className="analytics-list">
                      {data.lowStockProducts.map((item) => {
                        const prodStatus = normalizeProductStatus(item.status);
                        return (
                          <div key={item.productId} className="analytics-list__row">
                            <div className="analytics-list__main">
                              <span className="analytics-list__title">{item.title}</span>
                              <span className="analytics-list__sub tabular">
                                {item.sku} · {item.categoryName} · {formatCurrency(item.price, currency)}
                              </span>
                            </div>
                            <div className="analytics-list__aside">
                              <Badge
                                tone={item.stockQuantity <= 0 ? 'danger' : 'warning'}
                                icon={<AlertTriangle size={12} />}
                              >
                                <span className="tabular">
                                  {item.stockQuantity <= 0
                                    ? tr(locale, '0 ədəd (Bitib)', '0 left (Out)', '0 шт. (Нет)')
                                    : `${formatNumber(item.stockQuantity)} ${tr(locale, 'ədəd qalıb', 'left', 'шт.')}`}
                                </span>
                              </Badge>
                              <StatusBadge
                                kind="product"
                                value={prodStatus.canonical}
                                label={productStatusLabel(prodStatus.enumValue)}
                                dot={false}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </PanelSection>
              </Panel>

              <Panel
                title={tr(
                  locale,
                  'Son Sifarişlər',
                  'Recent Orders',
                  'Последние заказы',
                )}
                description={tr(
                  locale,
                  'Mağazaya daxil olan ən son sifarişlər və ödəniş xülasəsi.',
                  'Latest storefront orders placed within the selected window.',
                  'Последние заказы в магазине за выбранный период.',
                )}
                actions={
                  tenantId && can(TENANT_PERMISSIONS.OrdersRead) ? (
                    <Link
                      to={`/admin/stores/${tenantId}/orders`}
                      className="btn btn--secondary btn--sm"
                    >
                      <span>{tr(locale, 'Bütün sifarişlər', 'All orders', 'Все заказы')}</span>
                      <ArrowRight size={14} aria-hidden />
                    </Link>
                  ) : null
                }
              >
                <PanelSection>
                  {data.recentOrders.length === 0 ? (
                    <div className="analytics-empty-inline">
                      {tr(
                        locale,
                        'Seçilmiş dövrdə son sifariş tapılmadı.',
                        'No recent orders recorded in this period.',
                        'За выбранный период заказы не найдены.',
                      )}
                    </div>
                  ) : (
                    <div className="analytics-list">
                      {data.recentOrders.map((order) => {
                        const ordStatus = normalizeOrderStatus(order.status);
                        return (
                          <div key={order.orderId} className="analytics-list__row">
                            <div className="analytics-list__main">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className="tabular"
                                  style={{
                                    fontWeight: 700,
                                    fontFamily: 'ui-monospace, monospace',
                                    color: 'var(--text)',
                                  }}
                                >
                                  {order.orderNumber}
                                </span>
                                <StatusBadge
                                  kind="order"
                                  value={ordStatus.canonical}
                                  label={orderStatusLabel(ordStatus.enumValue)}
                                />
                              </div>
                              <span className="analytics-list__sub tabular">
                                {order.customerName} · {formatNumber(order.itemCount)}{' '}
                                {tr(locale, 'məhsul', 'items', 'поз.')} ·{' '}
                                {formatPaymentLabel(order.paymentMethod)}
                              </span>
                            </div>
                            <div className="analytics-list__aside">
                              <span
                                className="tabular"
                                style={{ fontWeight: 700, color: 'var(--text)' }}
                              >
                                {formatCurrency(order.totalAmount, order.currency || currency)}
                              </span>
                              <span className="analytics-list__sub tabular">
                                {formatDateTime(order.createdAtUtc)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </PanelSection>
              </Panel>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
