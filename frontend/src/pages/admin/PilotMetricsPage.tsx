import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  ExternalLink,
  Gauge,
  Layers,
  Package,
  RefreshCw,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import { toast } from 'sonner';
import { pilotApi, type PilotStoreMetricItem } from '@/api/pilotApi';
import { storefrontApi } from '@/api/storefrontApi';
import { useTranslation } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { extractProblemMessage, formatCurrency } from '@/lib/format';

interface CopyStrings {
  title: string;
  subtitle: string;
  refresh: string;
  benchmark: string;
  benchmarking: string;
  noPublishedStoresForBenchmark: string;
  benchmarkComplete: (p95: number, calls: number) => string;
  loadError: string;
  retry: string;
  kpiLiveStores: string;
  kpiLiveStoresSub: (configured: number, categories: number) => string;
  kpiActiveProducts: string;
  kpiActiveProductsSub: (total: number, avg: string) => string;
  kpiCustomWidgets: string;
  kpiCustomWidgetsSub: (attrs: number, filters: number, searches: number) => string;
  kpiDiscoveryP95: string;
  kpiGatePassed: string;
  kpiGateWarning: string;
  kpiGatePending: string;
  kpiP50Avg: (p50: number, avg: number) => string;
  gate1Title: string;
  gate1Badge: string;
  gate1PublishedStores: string;
  gate1AvgProducts: string;
  gate1Target: string;
  gate2Title: string;
  gate2Badge: string;
  gate2Profiles: string;
  gate2Widgets: string;
  gate2Validation: string;
  gate2ActiveSlots: string;
  gate2NoSlots: string;
  gate3Title: string;
  gate3Badge: string;
  gate3Orders: string;
  gate3ConfirmedSub: (count: number) => string;
  gate3Revenue: string;
  gate3DiscoveryCalls: string;
  gate3SearchSub: (count: number) => string;
  gate3LatencyTarget: string;
  tableTitle: string;
  tableSubtitle: string;
  colStore: string;
  colStatus: string;
  colSlots: string;
  colConfig: string;
  colProducts: string;
  colCommerce: string;
  colActions: string;
  statusPublished: (version: number | null) => string;
  statusDraft: string;
  noSlots: string;
  attrsShort: string;
  filtersShort: string;
  searchesShort: string;
  ordersLabel: string;
  studioLinkTitle: string;
  storefrontLinkTitle: string;
  emptyStoresTitle: string;
  emptyStoresDesc: string;
  passLabel: string;
  progressLabel: string;
  awaitingTraffic: string;
}

const COPY: Record<Locale, CopyStrings> = {
  az: {
    title: 'Pilot Metrikləri',
    subtitle:
      'Çox-şaquli mağaza qəbulu, konfiqurasiya dərinliyi, kommersiya həcmi və Discovery p95 telemetriyası.',
    refresh: 'Yenilə',
    benchmark: 'Discovery Sürətini Test Et',
    benchmarking: 'Test edilir...',
    noPublishedStoresForBenchmark:
      'Discovery testini işlətmək üçün ən azı bir dərc edilmiş mağaza tələb olunur.',
    benchmarkComplete: (p95, calls) =>
      `Benchmark tamamlandı (${calls} sorğu). Yenilənmiş Discovery p95: ${p95.toFixed(1)} ms`,
    loadError: 'Pilot metriklərini yükləmək mümkün olmadı.',
    retry: 'Yenidən cəhd et',
    kpiLiveStores: 'Canlı Mağazalar',
    kpiLiveStoresSub: (configured, categories) =>
      `${configured} konfiqurasiya olunub · ${categories} kateqoriya`,
    kpiActiveProducts: 'Aktiv Məhsullar',
    kpiActiveProductsSub: (total, avg) =>
      `${total} cəmi · mağaza başına ort. ${avg}`,
    kpiCustomWidgets: 'Fərdi Vidcetlər',
    kpiCustomWidgetsSub: (attrs, filters, searches) =>
      `${attrs} atribut · ${filters} filtr · ${searches} axtarış`,
    kpiDiscoveryP95: 'Discovery p95 Gecikməsi',
    kpiGatePassed: 'Hədəf Keçildi (≤ 300 ms)',
    kpiGateWarning: 'Hədəfi Aşır (> 300 ms)',
    kpiGatePending: 'Telemetriya Gözlənilir',
    kpiP50Avg: (p50, avg) =>
      `p50: ${p50.toFixed(1)} ms · orta: ${avg.toFixed(1)} ms`,
    gate1Title: 'Qapı 1 — Qəbul və Kataloq',
    gate1Badge: 'Funnel & Adoption',
    gate1PublishedStores: 'Dərc Edilmiş Mağazalar',
    gate1AvgProducts: 'Mağaza başına aktiv məhsul',
    gate1Target: 'Hədəf ≥ 15',
    gate2Title: 'Qapı 2 — Çox-Şaquli Konfiqurasiya',
    gate2Badge: 'Configurability',
    gate2Profiles: 'Fərqli Yerləşdirmə Profilləri',
    gate2Widgets: 'Fərdi Filtr + Axtarış Vidcetləri',
    gate2Validation: 'Validasiya Cəhdləri / Xətalar',
    gate2ActiveSlots: 'Aktiv Yerləşdirmə Slotları',
    gate2NoSlots: 'Hələ aktiv slot yoxdur',
    gate3Title: 'Qapı 3 — Kommersiya və Telemetriya',
    gate3Badge: 'Commerce & Latency',
    gate3Orders: 'Ümumi Sifarişlər',
    gate3ConfirmedSub: (count) => `${count} təsdiqlənmiş / tamamlanmış`,
    gate3Revenue: 'Ümumi Gəlir',
    gate3DiscoveryCalls: 'Discovery Sorğuları',
    gate3SearchSub: (count) => `${count} axtarış icrası`,
    gate3LatencyTarget: 'p95 Hədəfi (≤ 300 ms)',
    tableTitle: 'Mağazalar üzrə Çox-Şaquli İcmal',
    tableSubtitle:
      'Hər mağaza üçün yerləşdirmə slotları, fərdi sxem elementləri, aktiv məhsullar və sifariş gəliri.',
    colStore: 'Mağaza',
    colStatus: 'Status',
    colSlots: 'Yerləşdirmə Slotları',
    colConfig: 'Atribut / Filtr / Axtarış',
    colProducts: 'Aktiv Məhsul',
    colCommerce: 'Sifariş və Gəlir',
    colActions: 'Keçidlər',
    statusPublished: (v) => (v !== null ? `Dərc edilib v${v}` : 'Dərc edilib'),
    statusDraft: 'Qaralama',
    noSlots: 'Slot yoxdur',
    attrsShort: 'atr',
    filtersShort: 'filtr',
    searchesShort: 'axtarış',
    ordersLabel: 'sifariş',
    studioLinkTitle: 'Konfiqurasiya Studiyası',
    storefrontLinkTitle: 'Canlı Vitrin',
    emptyStoresTitle: 'Hələ mağaza yoxdur',
    emptyStoresDesc:
      'Pilot metriklərini görmək üçün İdarə Panelindən ilk mağazanızı yaradın.',
    passLabel: 'Keçdi',
    progressLabel: 'İcra olunur',
    awaitingTraffic: 'Sorğu gözlənilir',
  },
  en: {
    title: 'Pilot Metrics',
    subtitle:
      'Cross-vertical store adoption, schema configurability depth, commerce throughput, and Discovery p95 telemetry.',
    refresh: 'Refresh',
    benchmark: 'Benchmark Discovery',
    benchmarking: 'Benchmarking...',
    noPublishedStoresForBenchmark:
      'At least one published store is required to run the Discovery benchmark.',
    benchmarkComplete: (p95, calls) =>
      `Benchmark completed (${calls} requests). Updated Discovery p95: ${p95.toFixed(1)} ms`,
    loadError: 'Unable to load pilot metrics.',
    retry: 'Retry',
    kpiLiveStores: 'Live Stores',
    kpiLiveStoresSub: (configured, categories) =>
      `${configured} configured · ${categories} categories`,
    kpiActiveProducts: 'Active Products',
    kpiActiveProductsSub: (total, avg) =>
      `${total} total · ${avg} avg per store`,
    kpiCustomWidgets: 'Custom Widgets',
    kpiCustomWidgetsSub: (attrs, filters, searches) =>
      `${attrs} attributes · ${filters} filters · ${searches} searches`,
    kpiDiscoveryP95: 'Discovery p95 Latency',
    kpiGatePassed: 'Gate Passed (≤ 300 ms)',
    kpiGateWarning: 'Exceeds Target (> 300 ms)',
    kpiGatePending: 'Awaiting Telemetry',
    kpiP50Avg: (p50, avg) =>
      `p50: ${p50.toFixed(1)} ms · avg: ${avg.toFixed(1)} ms`,
    gate1Title: 'Gate 1 — Funnel & Adoption',
    gate1Badge: 'Adoption',
    gate1PublishedStores: 'Stores Published',
    gate1AvgProducts: 'Active products per store avg',
    gate1Target: 'Target ≥ 15',
    gate2Title: 'Gate 2 — Cross-Vertical Configurability',
    gate2Badge: 'Configurability',
    gate2Profiles: 'Distinct Placement Profiles',
    gate2Widgets: 'Custom Filters + Searches',
    gate2Validation: 'Validation Attempts / Failures',
    gate2ActiveSlots: 'Active Placement Slots',
    gate2NoSlots: 'No active slots recorded yet',
    gate3Title: 'Gate 3 — Commerce & Telemetry',
    gate3Badge: 'Commerce & SLA',
    gate3Orders: 'Total Orders',
    gate3ConfirmedSub: (count) => `${count} confirmed / completed`,
    gate3Revenue: 'Total Revenue',
    gate3DiscoveryCalls: 'Discovery Calls',
    gate3SearchSub: (count) => `${count} search executions`,
    gate3LatencyTarget: 'p95 Gate (≤ 300 ms)',
    tableTitle: 'Store-by-Store Cross-Vertical Breakdown',
    tableSubtitle:
      'Per-store placement slots, custom attributes, filters, searches, active products, orders, and revenue.',
    colStore: 'Store',
    colStatus: 'Status',
    colSlots: 'Placement Slots',
    colConfig: 'Attrs / Filters / Searches',
    colProducts: 'Active Products',
    colCommerce: 'Orders & Revenue',
    colActions: 'Links',
    statusPublished: (v) => (v !== null ? `Published v${v}` : 'Published'),
    statusDraft: 'Draft',
    noSlots: 'No slots',
    attrsShort: 'attr',
    filtersShort: 'flt',
    searchesShort: 'srch',
    ordersLabel: 'orders',
    studioLinkTitle: 'Open Studio',
    storefrontLinkTitle: 'Live Storefront',
    emptyStoresTitle: 'No stores found',
    emptyStoresDesc:
      'Create and publish stores from the dashboard to observe cross-vertical pilot telemetry.',
    passLabel: 'Passed',
    progressLabel: 'In Progress',
    awaitingTraffic: 'No samples yet',
  },
  ru: {
    title: 'Пилотные метрики',
    subtitle:
      'Внедрение по вертикалям, глубина настройки схем, объем продаж и телеметрия Discovery p95.',
    refresh: 'Обновить',
    benchmark: 'Тест скорости Discovery',
    benchmarking: 'Тестирование...',
    noPublishedStoresForBenchmark:
      'Для запуска бенчмарка Discovery требуется хотя бы один опубликованный магазин.',
    benchmarkComplete: (p95, calls) =>
      `Бенчмарк завершен (${calls} запросов). Актуальный Discovery p95: ${p95.toFixed(1)} мс`,
    loadError: 'Не удалось загрузить пилотные метрики.',
    retry: 'Повторить',
    kpiLiveStores: 'Активные магазины',
    kpiLiveStoresSub: (configured, categories) =>
      `${configured} настроено · ${categories} категорий`,
    kpiActiveProducts: 'Активные товары',
    kpiActiveProductsSub: (total, avg) =>
      `${total} всего · в ср. ${avg} на магазин`,
    kpiCustomWidgets: 'Польз. виджеты',
    kpiCustomWidgetsSub: (attrs, filters, searches) =>
      `${attrs} атриб. · ${filters} фильтр. · ${searches} поисков`,
    kpiDiscoveryP95: 'Задержка Discovery p95',
    kpiGatePassed: 'Цель достигнута (≤ 300 мс)',
    kpiGateWarning: 'Превышает цель (> 300 мс)',
    kpiGatePending: 'Ожидание телеметрии',
    kpiP50Avg: (p50, avg) =>
      `p50: ${p50.toFixed(1)} мс · ср.: ${avg.toFixed(1)} мс`,
    gate1Title: 'Этап 1 — Воронка и внедрение',
    gate1Badge: 'Adoption',
    gate1PublishedStores: 'Опубликованные магазины',
    gate1AvgProducts: 'Ср. активных товаров на магазин',
    gate1Target: 'Цель ≥ 15',
    gate2Title: 'Этап 2 — Кросс-вертикальная настройка',
    gate2Badge: 'Configurability',
    gate2Profiles: 'Уникальные профили размещения',
    gate2Widgets: 'Польз. фильтры + поиски',
    gate2Validation: 'Попытки / ошибки валидации',
    gate2ActiveSlots: 'Активные слоты размещения',
    gate2NoSlots: 'Активных слотов пока нет',
    gate3Title: 'Этап 3 — Коммерция и телеметрия',
    gate3Badge: 'Commerce & SLA',
    gate3Orders: 'Всего заказов',
    gate3ConfirmedSub: (count) => `${count} подтверждено / завершено`,
    gate3Revenue: 'Общая выручка',
    gate3DiscoveryCalls: 'Запросы Discovery',
    gate3SearchSub: (count) => `${count} поисковых запросов`,
    gate3LatencyTarget: 'Цель p95 (≤ 300 мс)',
    tableTitle: 'Сводка по магазинам и вертикалям',
    tableSubtitle:
      'Слоты размещения, пользовательские атрибуты, фильтры, поиск, активные товары, заказы и выручка по магазинам.',
    colStore: 'Магазин',
    colStatus: 'Статус',
    colSlots: 'Слоты размещения',
    colConfig: 'Атр. / Фильтры / Поиск',
    colProducts: 'Активные товары',
    colCommerce: 'Заказы и выручка',
    colActions: 'Ссылки',
    statusPublished: (v) => (v !== null ? `Опубликовано v${v}` : 'Опубликовано'),
    statusDraft: 'Черновик',
    noSlots: 'Нет слотов',
    attrsShort: 'атр',
    filtersShort: 'флт',
    searchesShort: 'пск',
    ordersLabel: 'заказов',
    studioLinkTitle: 'Открыть студию',
    storefrontLinkTitle: 'Открыть витрину',
    emptyStoresTitle: 'Магазины не найдены',
    emptyStoresDesc:
      'Создайте и опубликуйте магазины в панели управления, чтобы видеть телеметрию пилота.',
    passLabel: 'Пройден',
    progressLabel: 'В процессе',
    awaitingTraffic: 'Нет замеров',
  },
};

export function PilotMetricsPage() {
  const { locale } = useTranslation();
  const copy = COPY[locale];
  const queryClient = useQueryClient();
  const [isBenchmarking, setIsBenchmarking] = useState(false);

  const metricsQuery = useQuery({
    queryKey: ['pilot', 'metrics'],
    queryFn: pilotApi.getMetrics,
  });

  async function handleBenchmark() {
    const stores = metricsQuery.data?.stores ?? [];
    const publishedStores = stores.filter((s) => s.hasPublishedConfig);
    if (publishedStores.length === 0) {
      toast.info(copy.noPublishedStoresForBenchmark);
      return;
    }

    setIsBenchmarking(true);
    try {
      let totalCalls = 0;
      for (const store of publishedStores) {
        for (let iteration = 0; iteration < 3; iteration += 1) {
          await storefrontApi.getDiscoveryLayout(store.slug);
          await storefrontApi.searchDiscovery(store.slug, {
            page: 1,
            pageSize: 12,
          });
          totalCalls += 2;
        }
      }

      await queryClient.invalidateQueries({ queryKey: ['pilot', 'metrics'] });
      const refreshed = await metricsQuery.refetch();
      const updatedP95 =
        refreshed.data?.commerceAndPerformance.discoveryP95Ms ?? 0;
      toast.success(copy.benchmarkComplete(updatedP95, totalCalls));
    } catch (error) {
      toast.error(extractProblemMessage(error));
    } finally {
      setIsBenchmarking(false);
    }
  }

  const metrics = metricsQuery.data;

  const avgProductsPerStore =
    metrics && metrics.funnel.totalStores > 0
      ? metrics.funnel.activeProducts / metrics.funnel.totalStores
      : 0;
  const avgProductsProgress = Math.min(
    100,
    Math.round((avgProductsPerStore / 15) * 100),
  );

  const totalWidgets = metrics
    ? metrics.configurability.totalCustomFilters +
      metrics.configurability.totalCustomSearches
    : 0;

  const hasTelemetry =
    (metrics?.commerceAndPerformance.discoveryRequestCount ?? 0) > 0;
  const p95TargetMs = metrics?.commerceAndPerformance.p95TargetMs ?? 300;
  const p95Passed = Boolean(
    hasTelemetry && metrics?.commerceAndPerformance.p95GatePassed,
  );

  const gate1Passed = Boolean(
    metrics &&
      metrics.funnel.publishedStores > 0 &&
      avgProductsPerStore >= 15,
  );
  const gate2Passed = Boolean(
    metrics &&
      metrics.configurability.distinctPlacementProfiles >= 2 &&
      totalWidgets >= 12,
  );
  const gate3Passed = Boolean(
    metrics &&
      p95Passed &&
      metrics.commerceAndPerformance.totalOrders > 0,
  );

  const storeColumns: TableColumn<PilotStoreMetricItem>[] = [
    {
      key: 'store',
      header: copy.colStore,
      render: (store) => (
        <div className="flex flex-col">
          <span style={{ fontSize: 'var(--fs-14)', fontWeight: 650, color: 'var(--text)' }}>
            {store.name}
          </span>
          <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}>
            /s/{store.slug}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: copy.colStatus,
      render: (store) => (
        <StatusBadge
          kind="config"
          value={store.hasPublishedConfig ? 'Published' : 'Draft'}
          label={
            store.hasPublishedConfig
              ? copy.statusPublished(store.publishedVersionNumber)
              : copy.statusDraft
          }
        />
      ),
    },
    {
      key: 'slots',
      header: copy.colSlots,
      render: (store) =>
        store.activeSlots.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {store.activeSlots.map((slot) => (
              <Badge key={slot} tone="neutral">
                {slot}
              </Badge>
            ))}
          </div>
        ) : (
          <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}>
            {copy.noSlots}
          </span>
        ),
    },
    {
      key: 'config',
      header: copy.colConfig,
      render: (store) => (
        <div className="flex flex-wrap items-center gap-1.5 tabular">
          <Badge tone="neutral">
            {store.customAttributesCount} {copy.attrsShort}
          </Badge>
          <Badge tone="neutral">
            {store.customFiltersCount} {copy.filtersShort}
          </Badge>
          <Badge tone="neutral">
            {store.customSearchesCount} {copy.searchesShort}
          </Badge>
        </div>
      ),
    },
    {
      key: 'products',
      header: copy.colProducts,
      align: 'right',
      render: (store) => (
        <span className="tabular" style={{ fontWeight: 600, color: 'var(--text)' }}>
          {store.activeProductsCount}
        </span>
      ),
    },
    {
      key: 'commerce',
      header: copy.colCommerce,
      align: 'right',
      render: (store) => (
        <div className="flex flex-col items-end tabular">
          <span style={{ fontWeight: 600, color: 'var(--text)' }}>
            {formatCurrency(store.revenue)}
          </span>
          <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}>
            {store.ordersCount} {copy.ordersLabel}
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: copy.colActions,
      align: 'right',
      render: (store) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            to={`/admin/stores/${store.tenantId}/studio`}
            title={copy.studioLinkTitle}
            aria-label={copy.studioLinkTitle}
            className="icon-btn icon-btn--light"
          >
            <SlidersHorizontal size={16} aria-hidden />
          </Link>
          <Link
            to={`/s/${store.slug}`}
            target="_blank"
            title={copy.storefrontLinkTitle}
            aria-label={copy.storefrontLinkTitle}
            className="icon-btn icon-btn--light"
          >
            <ExternalLink size={16} aria-hidden />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title inline-flex items-center gap-2.5">
            <BarChart3 size={20} style={{ color: 'var(--blue-600)' }} aria-hidden />
            <span>{copy.title}</span>
          </h1>
          <p className="page-head__desc">{copy.subtitle}</p>
        </div>

        <div className="page-head__actions">
          <Button
            type="button"
            variant="secondary"
            onClick={() => void metricsQuery.refetch()}
            disabled={metricsQuery.isFetching}
            leadingIcon={
              <RefreshCw
                size={16}
                className={metricsQuery.isFetching ? 'animate-spin' : undefined}
              />
            }
          >
            {copy.refresh}
          </Button>

          <Button
            type="button"
            variant="primary"
            onClick={() => void handleBenchmark()}
            disabled={isBenchmarking || metricsQuery.isLoading}
            leadingIcon={
              <Gauge
                size={16}
                className={isBenchmarking ? 'animate-pulse' : undefined}
              />
            }
          >
            {isBenchmarking ? copy.benchmarking : copy.benchmark}
          </Button>
        </div>
      </div>

      {metricsQuery.isLoading ? (
        <div className="flex flex-col gap-6" aria-busy="true">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((item) => (
              <Panel key={item}>
                <PanelSection className="flex flex-col gap-3">
                  <Skeleton width="55%" height={14} />
                  <Skeleton width="45%" height={30} />
                  <Skeleton width="75%" height={12} />
                </PanelSection>
              </Panel>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {[0, 1, 2].map((item) => (
              <Panel key={item}>
                <PanelSection className="flex flex-col gap-3">
                  <Skeleton width="40%" height={14} />
                  <Skeleton width="70%" height={20} />
                  <Skeleton height={44} />
                  <Skeleton height={44} />
                </PanelSection>
              </Panel>
            ))}
          </div>

          <Panel>
            <div className="skeleton-stack">
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} height={42} />
              ))}
            </div>
          </Panel>
        </div>
      ) : metricsQuery.isError || !metrics ? (
        <ErrorState
          title={copy.loadError}
          description={
            metricsQuery.error
              ? extractProblemMessage(metricsQuery.error, copy.loadError)
              : copy.loadError
          }
          onRetry={() => void metricsQuery.refetch()}
          retryLabel={copy.retry}
        />
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Panel as="section">
              <PanelSection className="flex flex-col justify-between gap-3 h-full">
                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{
                      fontSize: 'var(--fs-12)',
                      fontWeight: 600,
                      color: 'var(--text-2)',
                    }}
                  >
                    {copy.kpiLiveStores}
                  </span>
                  <Store size={18} style={{ color: 'var(--text-3)' }} aria-hidden />
                </div>
                <div className="flex items-baseline gap-1.5 tabular">
                  <span
                    style={{
                      fontSize: 'var(--fs-30)',
                      fontWeight: 800,
                      letterSpacing: '-0.025em',
                      color: 'var(--text)',
                    }}
                  >
                    {metrics.funnel.publishedStores}
                  </span>
                  <span style={{ fontSize: 'var(--fs-14)', color: 'var(--text-3)' }}>
                    / {metrics.funnel.totalStores}
                  </span>
                </div>
                <p
                  className="tabular"
                  style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}
                >
                  {copy.kpiLiveStoresSub(
                    metrics.funnel.configuredStores,
                    metrics.funnel.totalCategories,
                  )}
                </p>
              </PanelSection>
            </Panel>

            <Panel as="section">
              <PanelSection className="flex flex-col justify-between gap-3 h-full">
                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{
                      fontSize: 'var(--fs-12)',
                      fontWeight: 600,
                      color: 'var(--text-2)',
                    }}
                  >
                    {copy.kpiActiveProducts}
                  </span>
                  <Package size={18} style={{ color: 'var(--text-3)' }} aria-hidden />
                </div>
                <div className="flex items-baseline gap-1.5 tabular">
                  <span
                    style={{
                      fontSize: 'var(--fs-30)',
                      fontWeight: 800,
                      letterSpacing: '-0.025em',
                      color: 'var(--text)',
                    }}
                  >
                    {metrics.funnel.activeProducts}
                  </span>
                  <span style={{ fontSize: 'var(--fs-14)', color: 'var(--text-3)' }}>
                    / {metrics.funnel.totalProducts}
                  </span>
                </div>
                <p
                  className="tabular"
                  style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}
                >
                  {copy.kpiActiveProductsSub(
                    metrics.funnel.totalProducts,
                    avgProductsPerStore.toFixed(1),
                  )}
                </p>
              </PanelSection>
            </Panel>

            <Panel as="section">
              <PanelSection className="flex flex-col justify-between gap-3 h-full">
                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{
                      fontSize: 'var(--fs-12)',
                      fontWeight: 600,
                      color: 'var(--text-2)',
                    }}
                  >
                    {copy.kpiCustomWidgets}
                  </span>
                  <SlidersHorizontal
                    size={18}
                    style={{ color: 'var(--text-3)' }}
                    aria-hidden
                  />
                </div>
                <div
                  className="tabular"
                  style={{
                    fontSize: 'var(--fs-30)',
                    fontWeight: 800,
                    letterSpacing: '-0.025em',
                    color: 'var(--text)',
                  }}
                >
                  {totalWidgets}
                </div>
                <p
                  className="tabular"
                  style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}
                >
                  {copy.kpiCustomWidgetsSub(
                    metrics.configurability.totalCustomAttributes,
                    metrics.configurability.totalCustomFilters,
                    metrics.configurability.totalCustomSearches,
                  )}
                </p>
              </PanelSection>
            </Panel>

            <Panel as="section">
              <PanelSection className="flex flex-col justify-between gap-3 h-full">
                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{
                      fontSize: 'var(--fs-12)',
                      fontWeight: 600,
                      color: 'var(--text-2)',
                    }}
                  >
                    {copy.kpiDiscoveryP95}
                  </span>
                  <Activity size={18} style={{ color: 'var(--text-3)' }} aria-hidden />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="tabular"
                    style={{
                      fontSize: 'var(--fs-30)',
                      fontWeight: 800,
                      letterSpacing: '-0.025em',
                      color: 'var(--text)',
                    }}
                  >
                    {hasTelemetry
                      ? `${metrics.commerceAndPerformance.discoveryP95Ms.toFixed(1)} ms`
                      : '—'}
                  </span>
                  <Badge
                    tone={
                      !hasTelemetry
                        ? 'neutral'
                        : p95Passed
                          ? 'success'
                          : 'danger'
                    }
                    dot={hasTelemetry}
                  >
                    {!hasTelemetry
                      ? copy.kpiGatePending
                      : p95Passed
                        ? copy.kpiGatePassed
                        : copy.kpiGateWarning}
                  </Badge>
                </div>
                <p
                  className="tabular"
                  style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}
                >
                  {hasTelemetry
                    ? copy.kpiP50Avg(
                        metrics.commerceAndPerformance.discoveryP50Ms,
                        metrics.commerceAndPerformance.discoveryAvgMs,
                      )
                    : copy.awaitingTraffic}
                </p>
              </PanelSection>
            </Panel>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Panel
              as="section"
              title={copy.gate1Title}
              description={copy.gate1Badge}
              actions={
                <StatusBadge
                  kind="boolean"
                  value={gate1Passed}
                  label={gate1Passed ? copy.passLabel : copy.progressLabel}
                />
              }
              flush
            >
              <PanelSection className="flex flex-col gap-3">
                <div
                  className="flex items-center justify-between gap-2"
                  style={{
                    padding: '12px 14px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                    {copy.gate1PublishedStores}
                  </span>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 'var(--fs-13)',
                      fontWeight: 650,
                      color: 'var(--text)',
                    }}
                  >
                    {metrics.funnel.publishedStores} / {metrics.funnel.totalStores}
                  </span>
                </div>

                <div
                  className="flex flex-col gap-2"
                  style={{
                    padding: '12px 14px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                      {copy.gate1AvgProducts}
                    </span>
                    <span
                      className="tabular"
                      style={{
                        fontSize: 'var(--fs-12)',
                        fontWeight: 650,
                        color: 'var(--text)',
                      }}
                    >
                      {avgProductsPerStore.toFixed(1)} · {copy.gate1Target}
                    </span>
                  </div>
                  <div
                    className="h-2 w-full overflow-hidden"
                    style={{
                      borderRadius: 'var(--r-pill)',
                      background: 'var(--surface-3)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${avgProductsProgress}%`,
                        background:
                          avgProductsPerStore >= 15
                            ? 'var(--green-600)'
                            : 'var(--blue-600)',
                      }}
                    />
                  </div>
                </div>
              </PanelSection>
            </Panel>

            <Panel
              as="section"
              title={copy.gate2Title}
              description={copy.gate2Badge}
              actions={
                <StatusBadge
                  kind="boolean"
                  value={gate2Passed}
                  label={gate2Passed ? copy.passLabel : copy.progressLabel}
                />
              }
              flush
            >
              <PanelSection className="flex flex-col gap-2.5">
                <div
                  className="flex items-center justify-between gap-2"
                  style={{
                    padding: '10px 14px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                    {copy.gate2Profiles}
                  </span>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 'var(--fs-13)',
                      fontWeight: 650,
                      color: 'var(--text)',
                    }}
                  >
                    {metrics.configurability.distinctPlacementProfiles} / ≥ 2
                  </span>
                </div>

                <div
                  className="flex items-center justify-between gap-2"
                  style={{
                    padding: '10px 14px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                    {copy.gate2Widgets}
                  </span>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 'var(--fs-13)',
                      fontWeight: 650,
                      color: 'var(--text)',
                    }}
                  >
                    {totalWidgets} / ≥ 12
                  </span>
                </div>

                <div
                  className="flex items-center justify-between gap-2"
                  style={{
                    padding: '10px 14px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                    {copy.gate2Validation}
                  </span>
                  <span
                    className="tabular"
                    style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}
                  >
                    {metrics.configurability.validationAttempts} /{' '}
                    {metrics.configurability.validationFailures}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <span
                    className="flex items-center gap-1.5"
                    style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}
                  >
                    <Layers size={16} aria-hidden />
                    <span>{copy.gate2ActiveSlots}</span>
                  </span>
                  {metrics.configurability.uniqueActiveSlots.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {metrics.configurability.uniqueActiveSlots.map((slot) => (
                        <Badge key={slot} tone="neutral">
                          {slot}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}>
                      {copy.gate2NoSlots}
                    </span>
                  )}
                </div>
              </PanelSection>
            </Panel>

            <Panel
              as="section"
              title={copy.gate3Title}
              description={copy.gate3Badge}
              actions={
                hasTelemetry ? (
                  <StatusBadge
                    kind="boolean"
                    value={gate3Passed}
                    label={gate3Passed ? copy.passLabel : copy.progressLabel}
                  />
                ) : (
                  <Badge tone="neutral">{copy.kpiGatePending}</Badge>
                )
              }
              flush
            >
              <PanelSection className="flex flex-col gap-2.5">
                <div
                  className="flex items-center justify-between gap-2"
                  style={{
                    padding: '10px 14px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <div className="flex flex-col">
                    <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                      {copy.gate3Orders}
                    </span>
                    <span style={{ fontSize: 'var(--fs-11)', color: 'var(--text-3)' }}>
                      {copy.gate3ConfirmedSub(
                        metrics.commerceAndPerformance.completedOrConfirmedOrders,
                      )}
                    </span>
                  </div>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 'var(--fs-13)',
                      fontWeight: 650,
                      color: 'var(--text)',
                    }}
                  >
                    {metrics.commerceAndPerformance.totalOrders}
                  </span>
                </div>

                <div
                  className="flex items-center justify-between gap-2"
                  style={{
                    padding: '10px 14px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                    {copy.gate3Revenue}
                  </span>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 'var(--fs-13)',
                      fontWeight: 650,
                      color: 'var(--text)',
                    }}
                  >
                    {formatCurrency(metrics.commerceAndPerformance.totalRevenue)}
                  </span>
                </div>

                <div
                  className="flex items-center justify-between gap-2"
                  style={{
                    padding: '10px 14px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <div className="flex flex-col">
                    <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                      {copy.gate3DiscoveryCalls}
                    </span>
                    <span style={{ fontSize: 'var(--fs-11)', color: 'var(--text-3)' }}>
                      {copy.gate3SearchSub(
                        metrics.commerceAndPerformance.discoverySearchCount,
                      )}
                    </span>
                  </div>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 'var(--fs-13)',
                      fontWeight: 650,
                      color: 'var(--text)',
                    }}
                  >
                    {metrics.commerceAndPerformance.discoveryRequestCount}
                  </span>
                </div>

                <div
                  className="flex items-center justify-between gap-2"
                  style={{
                    padding: '10px 14px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
                    {copy.gate3LatencyTarget}
                  </span>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 'var(--fs-12)',
                      fontWeight: 650,
                      color: 'var(--text)',
                    }}
                  >
                    {hasTelemetry
                      ? `${metrics.commerceAndPerformance.discoveryP95Ms.toFixed(1)} / ${p95TargetMs} ms`
                      : `— / ${p95TargetMs} ms`}
                  </span>
                </div>
              </PanelSection>
            </Panel>
          </section>

          <Panel title={copy.tableTitle} description={copy.tableSubtitle} flush>
            <Table
              columns={storeColumns}
              data={metrics.stores}
              rowKey={(store) => store.tenantId}
              emptyTitle={copy.emptyStoresTitle}
              emptyDescription={copy.emptyStoresDesc}
            />
          </Panel>
        </>
      )}
    </div>
  );
}
