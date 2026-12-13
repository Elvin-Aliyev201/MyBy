import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Lightbulb, Search, ShieldAlert } from 'lucide-react';
import { ordersApi } from '@/api/ordersApi';
import { storefrontApi } from '@/api/storefrontApi';
import { useStorefrontTheme } from '@/hooks/useStorefrontTheme';
import { useTranslation } from '@/i18n/useTranslation';
import { getErrorHelpLabels } from '@/i18n/errorHelp';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { EmptyState, StatusPill } from '@/components/ui/Primitives';
import {
  extractProblemDetails,
  formatCurrency,
  formatDateTime,
  orderStatusLabel,
  paymentMethodLabel,
  safeParseJson,
} from '@/lib/format';
import { OrderStatus } from '@/types/api';

interface AttributeSnapshotEntry {
  key?: string;
  displayName?: string;
  unit?: string | null;
  valueText?: string | null;
  valueNumber?: number | null;
  valueBoolean?: boolean | null;
  valueArray?: string[] | null;
}

function formatSnapshotAttributes(
  rawJson: string | null | undefined,
  locale: 'az' | 'en',
): string[] {
  const parsed = safeParseJson<unknown>(rawJson, null);
  if (!parsed) return [];

  if (Array.isArray(parsed)) {
    return parsed
      .map((entry) => {
        if (!entry || typeof entry !== 'object') return null;
        const item = entry as AttributeSnapshotEntry;
        const label = item.displayName || item.key;
        if (!label) return null;

        let valStr: string | null = null;
        if (Array.isArray(item.valueArray) && item.valueArray.length > 0) {
          valStr = item.valueArray.join(', ');
        } else if (item.valueText !== null && item.valueText !== undefined && item.valueText !== '') {
          valStr = item.valueText;
        } else if (item.valueNumber !== null && item.valueNumber !== undefined) {
          valStr = String(item.valueNumber);
        } else if (item.valueBoolean !== null && item.valueBoolean !== undefined) {
          valStr = item.valueBoolean
            ? locale === 'en'
              ? 'Yes'
              : 'Bəli'
            : locale === 'en'
              ? 'No'
              : 'Xeyr';
        }

        if (!valStr) return null;
        return item.unit ? `${label}: ${valStr} ${item.unit}` : `${label}: ${valStr}`;
      })
      .filter((line): line is string => Boolean(line));
  }

  if (typeof parsed === 'object') {
    return Object.entries(parsed as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`);
  }

  return [];
}

export function StorefrontOrderTrackingPage() {
  const { slug, orderNumber: paramOrderNumber } = useParams<{
    slug: string;
    orderNumber: string;
  }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, locale } = useTranslation();
  const helpLabels = getErrorHelpLabels(locale);

  const initialOrder = paramOrderNumber ?? searchParams.get('orderNumber') ?? '';
  const initialPhone = searchParams.get('phone') ?? '';

  const [orderNumberInput, setOrderNumberInput] = useState(initialOrder);
  const [phoneInput, setPhoneInput] = useState(initialPhone);
  const [queryTarget, setQueryTarget] = useState<{
    orderNumber: string;
    phone: string;
  } | null>(
    initialOrder && initialPhone
      ? { orderNumber: initialOrder, phone: initialPhone }
      : null,
  );

  const configQuery = useQuery({
    queryKey: ['storefront', 'config', slug],
    queryFn: () => storefrontApi.getConfig(slug!),
    enabled: Boolean(slug),
    retry: false,
  });

  const ordersEnabled = Boolean(configQuery.data?.config.modules?.orders);
  const ordersDisabled = Boolean(
    configQuery.data && configQuery.data.config.modules?.orders === false,
  );

  const orderQuery = useQuery({
    queryKey: ['storefront', 'order', slug, queryTarget],
    queryFn: () =>
      ordersApi.getStorefrontOrder(
        slug!,
        queryTarget!.orderNumber,
        queryTarget!.phone,
      ),
    enabled: Boolean(slug && queryTarget && ordersEnabled),
    retry: false,
  });

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!orderNumberInput.trim() || !phoneInput.trim()) return;
    setSearchParams({
      orderNumber: orderNumberInput.trim(),
      phone: phoneInput.trim(),
    });
    setQueryTarget({
      orderNumber: orderNumberInput.trim(),
      phone: phoneInput.trim(),
    });
  }

  const order = orderQuery.data;
  const themeEngine = useStorefrontTheme(configQuery.data?.config.theme);

  return (
    <div
      className="min-h-screen flex flex-col text-on-surface"
      style={themeEngine.containerStyle}
      {...themeEngine.dataAttributes}
    >
      <header className="sticky top-0 z-20 glass-bar border-b border-outline px-6 h-16 flex items-center justify-between">
        <Link
          to={`/s/${slug}`}
          className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {t.tracking.backToPrefix} {slug}
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[12px] text-on-surface-variant uppercase hidden sm:inline">
            {t.tracking.headerLabel}
          </span>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-6 flex flex-col gap-6">
        {ordersDisabled ? (
          <EmptyState
            icon={<ShieldAlert className="w-5 h-5" />}
            title={
              locale === 'en' ? 'Order Tracking Disabled' : 'Sifariş İzləmə Modulu Söndürülüb'
            }
            description={
              locale === 'en'
                ? 'This storefront currently has the orders module turned off.'
                : 'Bu mağaza hazırda sifarişlər modulunu söndürüb.'
            }
            action={
              <Link
                to={`/s/${slug}`}
                className="sf-btn-primary px-4 py-2 font-label text-[13px] font-medium"
              >
                {t.storefront.backToCatalog}
              </Link>
            }
          />
        ) : (
          <>
        <section className="glass-surface border border-outline rounded-xl p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[24px] font-bold tracking-[-0.025em]">
              {t.tracking.title}
            </h1>
            <p className="font-body text-[13px] text-on-surface-variant">
              {t.tracking.subtitle}
            </p>
          </div>

          <form
            onSubmit={handleLookup}
            className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
          >
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.tracking.orderNumber}
              </span>
              <input
                type="text"
                required
                placeholder="HPS-20261212-..."
                value={orderNumberInput}
                onChange={(e) => setOrderNumberInput(e.target.value)}
                className="px-3 py-2 bg-surface border border-outline rounded-sm font-mono text-[13px] text-on-surface placeholder:text-on-surface-variant"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.tracking.phoneNumber}
              </span>
              <input
                type="tel"
                required
                placeholder="+994 50 412 88 10"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="px-3 py-2 bg-surface border border-outline rounded-sm font-mono text-[13px] text-on-surface placeholder:text-on-surface-variant"
              />
            </label>
            <button
              type="submit"
              className="sf-btn-primary inline-flex items-center justify-center gap-2 py-2.5 px-4 font-label text-[13px] font-medium hover:opacity-90"
            >
              <Search className="w-4 h-4" />
              <span>{t.tracking.trackBtn}</span>
            </button>
          </form>
        </section>

        {orderQuery.isError ? (() => {
          const details = extractProblemDetails(orderQuery.error, t.tracking.notFoundFallback);
          return (
            <div className="p-4 bg-rose-surface border border-outline rounded-xl flex flex-col gap-2.5 text-on-rose-surface">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-status-error shrink-0 mt-0.5" />
                <div>
                  <p className="font-headline text-[13px] font-semibold">
                    {details.code ? `[${details.code}] ` : ''}
                    {details.title}
                  </p>
                  {details.summary && details.summary !== details.title ? (
                    <p className="font-body text-[12px] mt-0.5">{details.summary}</p>
                  ) : null}
                </div>
              </div>
              {details.fix ? (
                <div className="p-2.5 rounded-lg bg-surface/90 border border-outline flex items-start gap-2 text-on-surface">
                  <Lightbulb className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <p className="font-body text-[12px]">
                    <span className="font-semibold">{helpLabels.fixLabel}: </span>
                    {details.fix}
                  </p>
                </div>
              ) : null}
            </div>
          );
        })() : null}

        {order ? (
          <section className="glass-surface border border-outline rounded-xl p-6 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-status-active" />
                <div>
                  <span className="font-mono text-[12px] text-on-surface-variant block">
                    {formatDateTime(order.createdAtUtc)}
                  </span>
                  <h2 className="font-mono text-[20px] font-semibold text-on-surface">
                    {order.orderNumber}
                  </h2>
                </div>
              </div>

              <StatusPill
                tone={
                  order.status === OrderStatus.Completed
                    ? 'active'
                    : order.status === OrderStatus.Cancelled
                      ? 'error'
                      : 'draft'
                }
                label={orderStatusLabel(order.status)}
                breathe={order.status !== OrderStatus.Cancelled}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-surface-container-low border border-outline rounded-lg">
              <div>
                <span className="font-label text-[11px] text-on-surface-variant block">
                  {t.tracking.recipient}
                </span>
                <span className="font-label text-[13px] font-medium text-on-surface">
                  {order.customerName}
                </span>
              </div>
              <div>
                <span className="font-label text-[11px] text-on-surface-variant block">
                  {t.tracking.address}
                </span>
                <span className="font-body text-[13px] text-on-surface">
                  {order.shippingAddress}
                </span>
              </div>
              <div>
                <span className="font-label text-[11px] text-on-surface-variant block">
                  {t.tracking.payment}
                </span>
                <span className="font-body text-[13px] text-on-surface">
                  {paymentMethodLabel(order.paymentMethod)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                {t.tracking.orderItems}
              </span>
              {order.items.map((item) => {
                const attrLabels = formatSnapshotAttributes(
                  item.attributesSnapshotJson,
                  locale,
                );
                return (
                  <div
                    key={item.id}
                    className="p-3.5 border border-outline rounded-lg flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-label text-[13px] font-medium text-on-surface">
                          {item.productTitleSnapshot} × {item.quantity}
                        </p>
                        {item.variantNameSnapshot ? (
                          <span className="px-2 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[10px] text-on-surface-variant">
                            {item.variantNameSnapshot}
                          </span>
                        ) : null}
                      </div>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        {item.skuSnapshot}
                      </p>
                      {attrLabels.length > 0 ? (
                        <p className="font-mono text-[11px] text-on-surface-variant mt-1">
                          {attrLabels.join(' · ')}
                        </p>
                      ) : null}
                    </div>
                    <span className="font-mono text-[14px] font-medium tabular-nums">
                      {formatCurrency(item.lineTotal, order.currency)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 pt-4 border-t border-outline">
              {((order.discountAmount ?? 0) > 0 ||
                order.shippingMethodName ||
                (order.shippingFee ?? 0) > 0) ? (
                <>
                  {order.subtotalAmount !== undefined ? (
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-body text-on-surface-variant">
                        {locale === 'en' ? 'Subtotal' : 'Ara cəm'}
                      </span>
                      <span className="font-mono text-on-surface tabular-nums">
                        {formatCurrency(order.subtotalAmount, order.currency)}
                      </span>
                    </div>
                  ) : null}
                  {(order.discountAmount ?? 0) > 0 ? (
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-body text-on-surface-variant">
                        {locale === 'en' ? 'Discount' : 'Kupon endirimi'}
                        {order.couponCode ? (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-surface-container border border-outline font-mono text-[11px] text-on-surface">
                            {order.couponCode}
                          </span>
                        ) : null}
                      </span>
                      <span className="font-mono text-status-active tabular-nums">
                        -{formatCurrency(order.discountAmount ?? 0, order.currency)}
                      </span>
                    </div>
                  ) : null}
                  {order.shippingMethodName || (order.shippingFee ?? 0) > 0 ? (
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-body text-on-surface-variant">
                        {locale === 'en' ? 'Shipping' : 'Çatdırılma'}
                        {order.shippingMethodName ? ` (${order.shippingMethodName})` : ''}
                      </span>
                      <span className="font-mono text-on-surface tabular-nums">
                        {(order.shippingFee ?? 0) === 0
                          ? locale === 'en'
                            ? 'Free'
                            : 'Pulsuz'
                          : formatCurrency(order.shippingFee ?? 0, order.currency)}
                      </span>
                    </div>
                  ) : null}
                </>
              ) : null}

              <div className="flex items-center justify-between pt-1">
                <span className="font-title text-[15px] font-semibold">
                  {t.tracking.totalLabel}
                </span>
                <span className="font-mono text-[20px] font-semibold tabular-nums">
                  {formatCurrency(order.totalAmount, order.currency)}
                </span>
              </div>
            </div>
          </section>
        ) : null}
          </>
        )}
      </main>
    </div>
  );
}
