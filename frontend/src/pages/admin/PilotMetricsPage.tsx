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
import { pilotApi } from '@/api/pilotApi';
import { storefrontApi } from '@/api/storefrontApi';
import { useTranslation } from '@/i18n/useTranslation';
import {
  EmptyState,
  LoadingCardSkeleton,
  StatusPill,
} from '@/components/ui/Primitives';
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

const COPY: Record<'az' | 'en', CopyStrings> = {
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

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-on-surface" />
            <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
              {copy.title}
            </h1>
          </div>
          <p className="font-body text-[14px] text-on-surface-variant max-w-2xl">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void metricsQuery.refetch()}
            disabled={metricsQuery.isFetching}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-surface border border-outline rounded font-label text-[13px] font-medium text-on-surface hover:bg-surface-container disabled:opacity-50 transition-colors"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                metricsQuery.isFetching ? 'animate-spin' : ''
              }`}
            />
            <span>{copy.refresh}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleBenchmark()}
            disabled={isBenchmarking || metricsQuery.isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 active:scale-[0.98] disabled:opacity-50 transition-all"
          >
            <Gauge
              className={`w-4 h-4 ${isBenchmarking ? 'animate-pulse' : ''}`}
            />
            <span>
              {isBenchmarking ? copy.benchmarking : copy.benchmark}
            </span>
          </button>
        </div>
      </div>

      {metricsQuery.isLoading ? (
        <LoadingCardSkeleton count={4} />
      ) : metricsQuery.isError || !metrics ? (
        <div className="glass-surface border border-outline rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="font-body text-[14px] text-on-surface">
            {metricsQuery.error
              ? extractProblemMessage(metricsQuery.error, copy.loadError)
              : copy.loadError}
          </p>
          <button
            type="button"
            onClick={() => void metricsQuery.refetch()}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{copy.retry}</span>
          </button>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <article className="glass-surface border border-outline rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.kpiLiveStores}
                </span>
                <Store className="w-4 h-4 text-on-surface-variant" />
              </div>
              <div className="flex items-baseline gap-1.5 font-headline text-[28px] font-bold tracking-tight text-on-surface tabular-nums">
                <span>{metrics.funnel.publishedStores}</span>
                <span className="font-mono text-[14px] font-normal text-on-surface-variant">
                  / {metrics.funnel.totalStores}
                </span>
              </div>
              <p className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                {copy.kpiLiveStoresSub(
                  metrics.funnel.configuredStores,
                  metrics.funnel.totalCategories,
                )}
              </p>
            </article>

            <article className="glass-surface border border-outline rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.kpiActiveProducts}
                </span>
                <Package className="w-4 h-4 text-on-surface-variant" />
              </div>
              <div className="flex items-baseline gap-1.5 font-headline text-[28px] font-bold tracking-tight text-on-surface tabular-nums">
                <span>{metrics.funnel.activeProducts}</span>
                <span className="font-mono text-[14px] font-normal text-on-surface-variant">
                  / {metrics.funnel.totalProducts}
                </span>
              </div>
              <p className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                {copy.kpiActiveProductsSub(
                  metrics.funnel.totalProducts,
                  avgProductsPerStore.toFixed(1),
                )}
              </p>
            </article>

            <article className="glass-surface border border-outline rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.kpiCustomWidgets}
                </span>
                <SlidersHorizontal className="w-4 h-4 text-on-surface-variant" />
              </div>
              <div className="font-headline text-[28px] font-bold tracking-tight text-on-surface tabular-nums">
                {totalWidgets}
              </div>
              <p className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                {copy.kpiCustomWidgetsSub(
                  metrics.configurability.totalCustomAttributes,
                  metrics.configurability.totalCustomFilters,
                  metrics.configurability.totalCustomSearches,
                )}
              </p>
            </article>

            <article className="glass-surface border border-outline rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.kpiDiscoveryP95}
                </span>
                <Activity className="w-4 h-4 text-on-surface-variant" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-headline text-[28px] font-bold tracking-tight text-on-surface tabular-nums">
                  {hasTelemetry
                    ? `${metrics.commerceAndPerformance.discoveryP95Ms.toFixed(1)} ms`
                    : '—'}
                </span>
                <StatusPill
                  tone={
                    !hasTelemetry
                      ? 'neutral'
                      : p95Passed
                        ? 'active'
                        : 'error'
                  }
                  label={
                    !hasTelemetry
                      ? copy.kpiGatePending
                      : p95Passed
                        ? copy.kpiGatePassed
                        : copy.kpiGateWarning
                  }
                  breathe={p95Passed}
                  mono
                />
              </div>
              <p className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                {hasTelemetry
                  ? copy.kpiP50Avg(
                      metrics.commerceAndPerformance.discoveryP50Ms,
                      metrics.commerceAndPerformance.discoveryAvgMs,
                    )
                  : copy.awaitingTraffic}
              </p>
            </article>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <article className="glass-surface border border-outline rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                    {copy.gate1Badge}
                  </span>
                  <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                    {copy.gate1Title}
                  </h2>
                </div>
                <StatusPill
                  tone={gate1Passed ? 'active' : 'draft'}
                  label={gate1Passed ? copy.passLabel : copy.progressLabel}
                  breathe={gate1Passed}
                />
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between p-3 bg-surface-container-low border border-outline rounded-lg">
                  <span className="font-label text-[12px] text-on-surface-variant">
                    {copy.gate1PublishedStores}
                  </span>
                  <span className="font-mono text-[13px] font-medium text-on-surface tabular-nums">
                    {metrics.funnel.publishedStores} / {metrics.funnel.totalStores}
                  </span>
                </div>

                <div className="p-3 bg-surface-container-low border border-outline rounded-lg flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-[12px] text-on-surface-variant">
                      {copy.gate1AvgProducts}
                    </span>
                    <span className="font-mono text-[12px] font-medium text-on-surface tabular-nums">
                      {avgProductsPerStore.toFixed(1)} · {copy.gate1Target}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-surface-container overflow-hidden border border-outline/60">
                    <div
                      className={`h-full transition-all duration-300 ${
                        avgProductsPerStore >= 15
                          ? 'bg-status-active'
                          : 'bg-primary'
                      }`}
                      style={{ width: `${avgProductsProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </article>

            <article className="glass-surface border border-outline rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                    {copy.gate2Badge}
                  </span>
                  <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                    {copy.gate2Title}
                  </h2>
                </div>
                <StatusPill
                  tone={gate2Passed ? 'active' : 'draft'}
                  label={gate2Passed ? copy.passLabel : copy.progressLabel}
                  breathe={gate2Passed}
                />
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between p-2.5 bg-surface-container-low border border-outline rounded-lg">
                  <span className="font-label text-[12px] text-on-surface-variant">
                    {copy.gate2Profiles}
                  </span>
                  <span className="font-mono text-[12px] font-medium text-on-surface tabular-nums">
                    {metrics.configurability.distinctPlacementProfiles} / ≥ 2
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-surface-container-low border border-outline rounded-lg">
                  <span className="font-label text-[12px] text-on-surface-variant">
                    {copy.gate2Widgets}
                  </span>
                  <span className="font-mono text-[12px] font-medium text-on-surface tabular-nums">
                    {totalWidgets} / ≥ 12
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-surface-container-low border border-outline rounded-lg">
                  <span className="font-label text-[12px] text-on-surface-variant">
                    {copy.gate2Validation}
                  </span>
                  <span className="font-mono text-[12px] text-on-surface tabular-nums">
                    {metrics.configurability.validationAttempts} /{' '}
                    {metrics.configurability.validationFailures}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <span className="font-mono text-[11px] text-on-surface-variant flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    <span>{copy.gate2ActiveSlots}</span>
                  </span>
                  {metrics.configurability.uniqueActiveSlots.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {metrics.configurability.uniqueActiveSlots.map((slot) => (
                        <span
                          key={slot}
                          className="px-2 py-0.5 bg-surface border border-outline rounded font-mono text-[11px] text-on-surface"
                        >
                          {slot}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {copy.gate2NoSlots}
                    </span>
                  )}
                </div>
              </div>
            </article>

            <article className="glass-surface border border-outline rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                    {copy.gate3Badge}
                  </span>
                  <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                    {copy.gate3Title}
                  </h2>
                </div>
                <StatusPill
                  tone={
                    !hasTelemetry
                      ? 'neutral'
                      : gate3Passed
                        ? 'active'
                        : 'draft'
                  }
                  label={
                    !hasTelemetry
                      ? copy.kpiGatePending
                      : gate3Passed
                        ? copy.passLabel
                        : copy.progressLabel
                  }
                  breathe={gate3Passed}
                />
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between p-2.5 bg-surface-container-low border border-outline rounded-lg">
                  <div className="flex flex-col">
                    <span className="font-label text-[12px] text-on-surface-variant">
                      {copy.gate3Orders}
                    </span>
                    <span className="font-mono text-[10px] text-on-surface-variant">
                      {copy.gate3ConfirmedSub(
                        metrics.commerceAndPerformance.completedOrConfirmedOrders,
                      )}
                    </span>
                  </div>
                  <span className="font-mono text-[13px] font-medium text-on-surface tabular-nums">
                    {metrics.commerceAndPerformance.totalOrders}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-surface-container-low border border-outline rounded-lg">
                  <span className="font-label text-[12px] text-on-surface-variant">
                    {copy.gate3Revenue}
                  </span>
                  <span className="font-mono text-[13px] font-medium text-on-surface tabular-nums">
                    {formatCurrency(metrics.commerceAndPerformance.totalRevenue)}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-surface-container-low border border-outline rounded-lg">
                  <div className="flex flex-col">
                    <span className="font-label text-[12px] text-on-surface-variant">
                      {copy.gate3DiscoveryCalls}
                    </span>
                    <span className="font-mono text-[10px] text-on-surface-variant">
                      {copy.gate3SearchSub(
                        metrics.commerceAndPerformance.discoverySearchCount,
                      )}
                    </span>
                  </div>
                  <span className="font-mono text-[13px] font-medium text-on-surface tabular-nums">
                    {metrics.commerceAndPerformance.discoveryRequestCount}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-surface-container-low border border-outline rounded-lg">
                  <span className="font-label text-[12px] text-on-surface-variant">
                    {copy.gate3LatencyTarget}
                  </span>
                  <span className="font-mono text-[12px] font-medium text-on-surface tabular-nums">
                    {hasTelemetry
                      ? `${metrics.commerceAndPerformance.discoveryP95Ms.toFixed(1)} / ${p95TargetMs} ms`
                      : `— / ${p95TargetMs} ms`}
                  </span>
                </div>
              </div>
            </article>
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-headline text-[18px] font-semibold text-on-surface">
                {copy.tableTitle}
              </h2>
              <p className="font-body text-[13px] text-on-surface-variant">
                {copy.tableSubtitle}
              </p>
            </div>

            {metrics.stores.length === 0 ? (
              <EmptyState
                icon={<Store className="w-5 h-5" />}
                title={copy.emptyStoresTitle}
                description={copy.emptyStoresDesc}
              />
            ) : (
              <div className="glass-surface border border-outline rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline bg-surface-container-low/70">
                        <th className="py-3 px-4 font-mono text-[11px] font-medium uppercase text-on-surface-variant">
                          {copy.colStore}
                        </th>
                        <th className="py-3 px-4 font-mono text-[11px] font-medium uppercase text-on-surface-variant">
                          {copy.colStatus}
                        </th>
                        <th className="py-3 px-4 font-mono text-[11px] font-medium uppercase text-on-surface-variant">
                          {copy.colSlots}
                        </th>
                        <th className="py-3 px-4 font-mono text-[11px] font-medium uppercase text-on-surface-variant">
                          {copy.colConfig}
                        </th>
                        <th className="py-3 px-4 font-mono text-[11px] font-medium uppercase text-on-surface-variant text-right">
                          {copy.colProducts}
                        </th>
                        <th className="py-3 px-4 font-mono text-[11px] font-medium uppercase text-on-surface-variant text-right">
                          {copy.colCommerce}
                        </th>
                        <th className="py-3 px-4 font-mono text-[11px] font-medium uppercase text-on-surface-variant text-right">
                          {copy.colActions}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline/70">
                      {metrics.stores.map((store) => (
                        <tr
                          key={store.tenantId}
                          className="hover:bg-surface-container-low/50 transition-colors"
                        >
                          <td className="py-3.5 px-4 align-middle">
                            <div className="flex flex-col">
                              <span className="font-headline text-[14px] font-semibold text-on-surface">
                                {store.name}
                              </span>
                              <span className="font-mono text-[11px] text-on-surface-variant">
                                /s/{store.slug}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 align-middle">
                            <StatusPill
                              tone={store.hasPublishedConfig ? 'active' : 'draft'}
                              label={
                                store.hasPublishedConfig
                                  ? copy.statusPublished(
                                      store.publishedVersionNumber,
                                    )
                                  : copy.statusDraft
                              }
                              breathe={store.hasPublishedConfig}
                              mono
                            />
                          </td>

                          <td className="py-3.5 px-4 align-middle">
                            {store.activeSlots.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {store.activeSlots.map((slot) => (
                                  <span
                                    key={slot}
                                    className="px-2 py-0.5 bg-surface border border-outline rounded font-mono text-[11px] text-on-surface"
                                  >
                                    {slot}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="font-mono text-[11px] text-on-surface-variant">
                                {copy.noSlots}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-middle">
                            <div className="flex items-center gap-1.5 font-mono text-[11px] text-on-surface tabular-nums">
                              <span className="px-2 py-0.5 bg-surface-container border border-outline rounded">
                                {store.customAttributesCount} {copy.attrsShort}
                              </span>
                              <span className="px-2 py-0.5 bg-surface-container border border-outline rounded">
                                {store.customFiltersCount} {copy.filtersShort}
                              </span>
                              <span className="px-2 py-0.5 bg-surface-container border border-outline rounded">
                                {store.customSearchesCount} {copy.searchesShort}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 align-middle text-right font-mono text-[13px] font-medium text-on-surface tabular-nums">
                            {store.activeProductsCount}
                          </td>

                          <td className="py-3.5 px-4 align-middle text-right">
                            <div className="flex flex-col items-end font-mono tabular-nums">
                              <span className="text-[13px] font-medium text-on-surface">
                                {formatCurrency(store.revenue)}
                              </span>
                              <span className="text-[11px] text-on-surface-variant">
                                {store.ordersCount} {copy.ordersLabel}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 align-middle text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Link
                                to={`/admin/stores/${store.tenantId}/studio`}
                                title={copy.studioLinkTitle}
                                aria-label={copy.studioLinkTitle}
                                className="inline-flex items-center justify-center w-8 h-8 bg-surface border border-outline rounded text-on-surface hover:bg-surface-container transition-colors"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                              </Link>
                              <Link
                                to={`/s/${store.slug}`}
                                target="_blank"
                                title={copy.storefrontLinkTitle}
                                aria-label={copy.storefrontLinkTitle}
                                className="inline-flex items-center justify-center w-8 h-8 bg-surface border border-outline rounded text-on-surface hover:bg-surface-container transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
