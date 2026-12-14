import { useId, useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { Segmented, type SegmentOption } from '@/components/ui/Segmented';
import { tr } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';
import { formatCurrency, formatNumber } from '@/lib/format';
import type { AnalyticsTimePoint } from '@/types/analytics';

type ChartMetric = 'revenue' | 'orders' | 'units';

interface AnalyticsRevenueChartProps {
  points: AnalyticsTimePoint[];
  currency: string;
  locale: Locale;
}

const VIEW_WIDTH = 860;
const VIEW_HEIGHT = 264;
const PAD_LEFT = 68;
const PAD_RIGHT = 20;
const PAD_TOP = 18;
const PAD_BOTTOM = 34;
const PLOT_WIDTH = VIEW_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = VIEW_HEIGHT - PAD_TOP - PAD_BOTTOM;
const TICK_COUNT = 4;

function computeNiceMax(rawMax: number): number {
  if (rawMax <= 0) return 4;
  const roughStep = rawMax / TICK_COUNT;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const residual = roughStep / magnitude;
  let niceResidual = 10;
  if (residual <= 1) niceResidual = 1;
  else if (residual <= 2) niceResidual = 2;
  else if (residual <= 2.5) niceResidual = 2.5;
  else if (residual <= 5) niceResidual = 5;
  return niceResidual * magnitude * TICK_COUNT;
}

function formatCompactAxisValue(value: number, metric: ChartMetric, currency: string): string {
  if (value === 0) return metric === 'revenue' ? `0 ${currency}` : '0';
  if (value >= 1_000_000) {
    const scaled = value / 1_000_000;
    return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}M`;
  }
  if (value >= 1_000) {
    const scaled = value / 1_000;
    return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}K`;
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function buildSmoothLinePath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) {
    return `M ${coords[0]!.x.toFixed(2)} ${coords[0]!.y.toFixed(2)}`;
  }
  const parts: string[] = [`M ${coords[0]!.x.toFixed(2)} ${coords[0]!.y.toFixed(2)}`];
  for (let i = 0; i < coords.length - 1; i += 1) {
    const curr = coords[i]!;
    const next = coords[i + 1]!;
    const dx = (next.x - curr.x) * 0.42;
    const cp1x = curr.x + dx;
    const cp2x = next.x - dx;
    parts.push(
      `C ${cp1x.toFixed(2)} ${curr.y.toFixed(2)}, ${cp2x.toFixed(2)} ${next.y.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`,
    );
  }
  return parts.join(' ');
}

function buildAreaPath(
  coords: Array<{ x: number; y: number }>,
  baselineY: number,
): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) {
    const only = coords[0]!;
    return `M ${only.x.toFixed(2)} ${baselineY.toFixed(2)} L ${only.x.toFixed(2)} ${only.y.toFixed(2)} Z`;
  }
  const first = coords[0]!;
  const last = coords[coords.length - 1]!;
  const line = buildSmoothLinePath(coords);
  return `${line} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(2)} ${baselineY.toFixed(2)} Z`;
}

export function AnalyticsRevenueChart({
  points,
  currency,
  locale,
}: AnalyticsRevenueChartProps) {
  const gradientId = useId();
  const [metric, setMetric] = useState<ChartMetric>('revenue');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const metricOptions: SegmentOption<ChartMetric>[] = [
    {
      value: 'revenue',
      label: tr(locale, 'Gəlir', 'Revenue', 'Выручка'),
    },
    {
      value: 'orders',
      label: tr(locale, 'Sifarişlər', 'Orders', 'Заказы'),
    },
    {
      value: 'units',
      label: tr(locale, 'Satılan ədəd', 'Units Sold', 'Продано шт.'),
    },
  ];

  const hasAnyActivity = useMemo(
    () =>
      points.some(
        (p) =>
          p.revenue > 0 ||
          p.completedRevenue > 0 ||
          p.ordersCount > 0 ||
          p.unitsSold > 0,
      ),
    [points],
  );

  const chartData = useMemo(() => {
    const getPrimaryValue = (point: AnalyticsTimePoint) => {
      if (metric === 'orders') return point.ordersCount;
      if (metric === 'units') return point.unitsSold;
      return point.revenue;
    };

    const rawMax = points.reduce((acc, point) => {
      const primary = getPrimaryValue(point);
      const secondary = metric === 'revenue' ? point.completedRevenue : 0;
      return Math.max(acc, primary, secondary);
    }, 0);

    const niceMax = computeNiceMax(rawMax);
    const baselineY = PAD_TOP + PLOT_HEIGHT;

    const coords = points.map((point, index) => {
      const x =
        points.length === 1
          ? PAD_LEFT + PLOT_WIDTH / 2
          : PAD_LEFT + (index / (points.length - 1)) * PLOT_WIDTH;
      const primaryValue = getPrimaryValue(point);
      const y = baselineY - (primaryValue / niceMax) * PLOT_HEIGHT;
      const completedY =
        baselineY - (point.completedRevenue / niceMax) * PLOT_HEIGHT;

      return {
        x,
        y,
        completedY,
        point,
      };
    });

    const ticks = Array.from({ length: TICK_COUNT + 1 }, (_, i) => {
      const ratio = i / TICK_COUNT;
      const value = niceMax * ratio;
      const y = baselineY - ratio * PLOT_HEIGHT;
      return { value, y };
    });

    const labelStep = Math.max(1, Math.ceil(points.length / 8));
    const sliceWidth =
      points.length > 0 ? PLOT_WIDTH / Math.max(points.length, 1) : PLOT_WIDTH;

    return {
      coords,
      ticks,
      baselineY,
      labelStep,
      sliceWidth,
      primaryPath: buildSmoothLinePath(coords.map((c) => ({ x: c.x, y: c.y }))),
      areaPath: buildAreaPath(
        coords.map((c) => ({ x: c.x, y: c.y })),
        baselineY,
      ),
      secondaryPath:
        metric === 'revenue'
          ? buildSmoothLinePath(
              coords.map((c) => ({ x: c.x, y: c.completedY })),
            )
          : '',
    };
  }, [points, metric]);

  const activeCoord =
    activeIndex !== null && chartData.coords[activeIndex]
      ? chartData.coords[activeIndex]
      : null;

  const tooltipLeftPct = activeCoord
    ? Math.min(Math.max((activeCoord.x / VIEW_WIDTH) * 100, 12), 88)
    : 50;
  const flipTooltipLeft = tooltipLeftPct > 65;

  return (
    <div className="analytics-chart">
      <div className="analytics-chart__head">
        <div className="analytics-chart__legend">
          <span className="analytics-chart__legend-item">
            <span className="analytics-chart__swatch" aria-hidden />
            <span>
              {metric === 'revenue'
                ? tr(locale, 'Ümumi gəlir (GMV)', 'Gross Revenue (GMV)', 'Валовая выручка (GMV)')
                : metric === 'orders'
                  ? tr(locale, 'Sifariş sayı', 'Order Count', 'Количество заказов')
                  : tr(locale, 'Satılan məhsul sayı', 'Units Sold', 'Продано единиц')}
            </span>
          </span>
          {metric === 'revenue' && (
            <span className="analytics-chart__legend-item">
              <span className="analytics-chart__swatch--secondary" aria-hidden />
              <span>
                {tr(
                  locale,
                  'Tamamlanmış gəlir',
                  'Completed Revenue',
                  'Выполненная выручка',
                )}
              </span>
            </span>
          )}
        </div>

        <Segmented
          size="sm"
          role="tablist"
          label={tr(locale, 'Qrafik göstəricisi', 'Chart metric', 'Метрика графика')}
          options={metricOptions}
          value={metric}
          onChange={(next) => {
            setMetric(next);
            setActiveIndex(null);
          }}
        />
      </div>

      <div className="analytics-chart__canvas">
        {!hasAnyActivity || points.length === 0 ? (
          <div className="analytics-chart__empty">
            <span className="analytics-chart__empty-icon" aria-hidden>
              <TrendingUp size={20} />
            </span>
            <p style={{ fontWeight: 650, color: 'var(--text)' }}>
              {tr(
                locale,
                'Bu dövr üçün hələ dinamik satış məlumatı yoxdur',
                'No sales trend activity recorded for this period yet',
                'За этот период пока нет данных о динамике продаж',
              )}
            </p>
            <p style={{ fontSize: 'var(--fs-13)', maxWidth: '46ch' }}>
              {tr(
                locale,
                'Mağaza sifarişləri daxil olduqca gəlir, sifariş sayı və satılan məhsul qrafiki avtomatik formalaşacaq.',
                'As orders arrive in your storefront, revenue, order volume, and unit velocity curves will populate here.',
                'По мере поступления заказов здесь автоматически появятся графики выручки, количества заказов и продаж.',
              )}
            </p>
          </div>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
              className="analytics-chart__svg"
              role="img"
              aria-label={tr(
                locale,
                'Mağaza gəlir və sifariş dinamikası qrafiki',
                'Store revenue and order trend chart',
                'График динамики выручки и заказов магазина',
              )}
              onMouseLeave={() => setActiveIndex(null)}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--accent, var(--blue-600))"
                    stopOpacity="0.24"
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--accent, var(--blue-600))"
                    stopOpacity="0.01"
                  />
                </linearGradient>
              </defs>

              {chartData.ticks.map((tick, index) => (
                <g key={index}>
                  <line
                    x1={PAD_LEFT}
                    y1={tick.y}
                    x2={VIEW_WIDTH - PAD_RIGHT}
                    y2={tick.y}
                    className="analytics-chart__gridline"
                  />
                  <text
                    x={PAD_LEFT - 10}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="analytics-chart__axis-label tabular"
                  >
                    {formatCompactAxisValue(tick.value, metric, currency)}
                  </text>
                </g>
              ))}

              {chartData.areaPath && (
                <path d={chartData.areaPath} fill={`url(#${gradientId})`} />
              )}

              {metric === 'revenue' && chartData.secondaryPath && (
                <path
                  d={chartData.secondaryPath}
                  className="analytics-chart__line--secondary"
                />
              )}

              {chartData.primaryPath && (
                <path
                  d={chartData.primaryPath}
                  className="analytics-chart__line"
                />
              )}

              {chartData.coords.map((coord, index) => {
                const showTick =
                  index === 0 ||
                  index === chartData.coords.length - 1 ||
                  index % chartData.labelStep === 0;
                if (!showTick) return null;
                return (
                  <text
                    key={`${coord.point.bucketStartUtc}-label`}
                    x={coord.x}
                    y={VIEW_HEIGHT - 10}
                    textAnchor="middle"
                    className="analytics-chart__axis-label"
                  >
                    {coord.point.label}
                  </text>
                );
              })}

              {activeCoord && (
                <g>
                  <line
                    x1={activeCoord.x}
                    y1={PAD_TOP}
                    x2={activeCoord.x}
                    y2={chartData.baselineY}
                    className="analytics-chart__crosshair"
                  />
                  {metric === 'revenue' && (
                    <circle
                      cx={activeCoord.x}
                      cy={activeCoord.completedY}
                      r={4}
                      fill="var(--green-600)"
                      stroke="var(--surface)"
                      strokeWidth={2}
                    />
                  )}
                  <circle
                    cx={activeCoord.x}
                    cy={activeCoord.y}
                    r={5.5}
                    className="analytics-chart__dot--active"
                  />
                </g>
              )}

              {chartData.coords.map((coord, index) => {
                const hitX = Math.max(
                  PAD_LEFT,
                  coord.x - chartData.sliceWidth / 2,
                );
                const hitWidth = Math.min(
                  chartData.sliceWidth,
                  VIEW_WIDTH - PAD_RIGHT - hitX,
                );
                return (
                  <g key={coord.point.bucketStartUtc}>
                    {points.length <= 35 && activeIndex !== index && (
                      <circle
                        cx={coord.x}
                        cy={coord.y}
                        r={3}
                        className="analytics-chart__dot"
                      />
                    )}
                    <rect
                      x={hitX}
                      y={PAD_TOP}
                      width={Math.max(12, hitWidth)}
                      height={PLOT_HEIGHT}
                      tabIndex={0}
                      className="analytics-chart__hit"
                      aria-label={`${coord.point.label}: ${formatCurrency(coord.point.revenue, currency)}, ${coord.point.ordersCount} ${tr(locale, 'sifariş', 'orders', 'заказов')}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onFocus={() => setActiveIndex(index)}
                      onBlur={() => setActiveIndex(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {activeCoord && (
              <div
                className="analytics-chart__tooltip"
                style={{
                  left: `${tooltipLeftPct}%`,
                  transform: flipTooltipLeft
                    ? 'translateX(calc(-100% - 10px))'
                    : 'translateX(10px)',
                }}
                role="status"
                aria-live="polite"
              >
                <div className="analytics-chart__tooltip-title">
                  {activeCoord.point.label}
                </div>
                <div className="analytics-chart__tooltip-row">
                  <span>{tr(locale, 'Ümumi gəlir', 'Gross revenue', 'Валовая выручка')}</span>
                  <strong className="tabular">
                    {formatCurrency(activeCoord.point.revenue, currency)}
                  </strong>
                </div>
                <div className="analytics-chart__tooltip-row">
                  <span>{tr(locale, 'Tamamlanmış', 'Completed', 'Выполнено')}</span>
                  <strong className="tabular">
                    {formatCurrency(activeCoord.point.completedRevenue, currency)}
                  </strong>
                </div>
                <div className="analytics-chart__tooltip-row">
                  <span>{tr(locale, 'Sifarişlər', 'Orders', 'Заказы')}</span>
                  <strong className="tabular">
                    {formatNumber(activeCoord.point.ordersCount)}
                  </strong>
                </div>
                <div className="analytics-chart__tooltip-row">
                  <span>{tr(locale, 'Satılan ədəd', 'Units sold', 'Продано шт.')}</span>
                  <strong className="tabular">
                    {formatNumber(activeCoord.point.unitsSold)}
                  </strong>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
