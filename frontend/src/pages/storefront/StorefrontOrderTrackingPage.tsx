import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Lightbulb, Search, ShieldAlert } from 'lucide-react';
import { ordersApi } from '@/api/ordersApi';
import { storefrontApi } from '@/api/storefrontApi';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { useStorefrontBranding } from '@/hooks/useStorefrontTheme';
import { StorefrontBrandMark } from '@/components/storefront/StorefrontNavItems';
import type { Locale } from '@/i18n/types';
import { getErrorHelpLabels } from '@/i18n/errorHelp';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  extractProblemDetails,
  formatCurrency,
  formatDateTime,
  orderStatusLabel,
  paymentMethodLabel,
  safeParseJson,
} from '@/lib/format';
import {
  themeConfigToTokens,
  themeDataAttributes,
  themeToCssVars,
} from '@/lib/themeVars';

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
  locale: Locale,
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
            ? tr(locale, 'Bəli', 'Yes', 'Да')
            : tr(locale, 'Xeyr', 'No', 'Нет');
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

  const urlOrder = paramOrderNumber ?? searchParams.get('orderNumber') ?? '';
  const urlPhone = searchParams.get('phone') ?? '';

  const [orderNumberInput, setOrderNumberInput] = useState(urlOrder);
  const [phoneInput, setPhoneInput] = useState(urlPhone);
  const [queryTarget, setQueryTarget] = useState<{
    orderNumber: string;
    phone: string;
  } | null>(
    urlOrder && urlPhone
      ? { orderNumber: urlOrder, phone: urlPhone }
      : null,
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    setOrderNumberInput(urlOrder);
    setPhoneInput(urlPhone);
    if (urlOrder && urlPhone) {
      setQueryTarget((prev) =>
        prev && prev.orderNumber === urlOrder && prev.phone === urlPhone
          ? prev
          : { orderNumber: urlOrder, phone: urlPhone },
      );
    } else {
      setQueryTarget(null);
    }
  }, [urlOrder, urlPhone]);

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
  const themeTokens = themeConfigToTokens(configQuery.data?.config.theme);
  const sfStyle = themeToCssVars(themeTokens);
  const sfAttrs = themeDataAttributes(themeTokens);
  const storeDisplayName = configQuery.data?.storeName ?? slug ?? 'Store';

  useStorefrontBranding(
    configQuery.data?.storeName,
    configQuery.data?.faviconUrl,
    configQuery.data?.logoUrl,
  );

  return (
    <div className="sf sf--live min-h-screen flex flex-col" style={sfStyle} {...sfAttrs}>
      <header className="sf-header">
        <div className="sf-header__bar justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={`/s/${slug}`} className="sf-brand">
              <StorefrontBrandMark
                name={storeDisplayName}
                logoUrl={configQuery.data?.logoUrl}
              />
              <span className="sf-brand__name">{storeDisplayName}</span>
            </Link>
            <Link
              to={`/s/${slug}`}
              className="sf-btn sf-btn--outline h-9 px-3 text-[13px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {t.tracking.backToPrefix} {slug}
              </span>
            </Link>
          </div>
          <div className="sf-header__actions">
            <span className="font-mono text-[12px] text-[var(--sf-text-muted)] uppercase hidden sm:inline">
              {t.tracking.headerLabel}
            </span>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="sf-page flex-1 w-full max-w-4xl">
        {ordersDisabled ? (
          <div className="sf-empty bg-[var(--sf-surface)]">
            <ShieldAlert aria-hidden="true" />
            <h3>
              {tr(
                locale,
                'Sifariş İzləmə Modulu Söndürülüb',
                'Order Tracking Disabled',
                'Отслеживание заказов отключено',
              )}
            </h3>
            <p className="max-w-md text-[14px]">
              {tr(
                locale,
                'Bu mağaza hazırda sifarişlər modulunu söndürüb.',
                'This storefront currently has the orders module turned off.',
                'На этой витрине модуль заказов сейчас отключен.',
              )}
            </p>
            <Link to={`/s/${slug}`} className="sf-btn sf-btn--primary">
              {t.storefront.backToCatalog}
            </Link>
          </div>
        ) : (
          <>
            <section className="sf-card p-6 flex flex-col gap-5 border border-[var(--sf-border)]">
              <div className="flex flex-col gap-1">
                <h1 className="text-[24px] font-bold tracking-[-0.025em]">
                  {t.tracking.title}
                </h1>
                <p className="text-[14px] text-[var(--sf-text-muted)]">
                  {t.tracking.subtitle}
                </p>
              </div>

              <form
                onSubmit={handleLookup}
                className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
              >
                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {t.tracking.orderNumber}
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="HPS-20261212-..."
                    value={orderNumberInput}
                    onChange={(e) => setOrderNumberInput(e.target.value)}
                    className="w-full h-[42px] px-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] font-mono text-[13px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {t.tracking.phoneNumber}
                  </span>
                  <input
                    type="tel"
                    required
                    placeholder="+994 50 412 88 10"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full h-[42px] px-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] font-mono text-[13px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>
                <button type="submit" className="sf-btn sf-btn--primary">
                  <Search className="w-4 h-4" />
                  <span>{t.tracking.trackBtn}</span>
                </button>
              </form>
            </section>

            {orderQuery.isLoading ? (
              <div className="sf-card p-6 border border-[var(--sf-border)] flex flex-col gap-4 animate-pulse">
                <div className="h-7 w-48 rounded bg-[var(--sf-surface-muted)]" />
                <div className="h-20 w-full rounded bg-[var(--sf-surface-muted)]" />
                <div className="h-16 w-full rounded bg-[var(--sf-surface-muted)]" />
              </div>
            ) : null}

            {orderQuery.isError ? (() => {
              const details = extractProblemDetails(orderQuery.error, t.tracking.notFoundFallback);
              return (
                <div
                  className="p-4 border rounded-[var(--sf-radius-card)] flex flex-col gap-2.5"
                  style={{
                    background: 'var(--red-50)',
                    borderColor: 'var(--red-line)',
                    color: 'var(--red-700)',
                  }}
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[13px] font-semibold">
                        {details.title}
                      </p>
                      {details.summary && details.summary !== details.title ? (
                        <p className="text-[12px] mt-0.5">{details.summary}</p>
                      ) : null}
                    </div>
                  </div>
                  {details.fix ? (
                    <div
                      className="p-2.5 rounded-[var(--sf-radius-control)] border flex items-start gap-2"
                      style={{
                        background: 'var(--sf-surface)',
                        borderColor: 'var(--sf-border)',
                        color: 'var(--sf-text)',
                      }}
                    >
                      <Lightbulb
                        className="w-4 h-4 shrink-0 mt-0.5"
                        style={{ color: 'var(--sf-primary)' }}
                      />
                      <p className="text-[12px]">
                        <span className="font-semibold">{helpLabels.fixLabel}: </span>
                        {details.fix}
                      </p>
                    </div>
                  ) : null}
                </div>
              );
            })() : null}

            {order ? (
              <section className="sf-card p-6 flex flex-col gap-6 border border-[var(--sf-border)]">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--sf-border)]">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-6 h-6" style={{ color: 'var(--green-600)' }} />
                    <div>
                      <span className="font-mono text-[12px] text-[var(--sf-text-muted)] block">
                        {formatDateTime(order.createdAtUtc)}
                      </span>
                      <h2 className="font-mono text-[20px] font-semibold text-[var(--sf-text)]">
                        {order.orderNumber}
                      </h2>
                    </div>
                  </div>

                  <StatusBadge
                    kind="order"
                    value={order.status}
                    label={orderStatusLabel(order.status)}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-[var(--sf-surface-muted)] border border-[var(--sf-border)] rounded-[var(--sf-radius-control)]">
                  <div>
                    <span className="text-[11px] font-medium text-[var(--sf-text-muted)] block">
                      {t.tracking.recipient}
                    </span>
                    <span className="text-[13px] font-semibold text-[var(--sf-text)]">
                      {order.customerName}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-[var(--sf-text-muted)] block">
                      {t.tracking.address}
                    </span>
                    <span className="text-[13px] text-[var(--sf-text)]">
                      {order.shippingAddress}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-[var(--sf-text-muted)] block">
                      {t.tracking.payment}
                    </span>
                    <span className="text-[13px] text-[var(--sf-text)]">
                      {paymentMethodLabel(order.paymentMethod)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <span className="font-mono text-[11px] text-[var(--sf-text-muted)] uppercase">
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
                        className="p-3.5 border border-[var(--sf-border)] bg-[var(--sf-surface)] rounded-[var(--sf-radius-control)] flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-[13px] font-semibold text-[var(--sf-text)]">
                              {item.productTitleSnapshot} × {item.quantity}
                            </p>
                            {item.variantNameSnapshot ? (
                              <span className="sf-chip font-mono text-[10px]">
                                {item.variantNameSnapshot}
                              </span>
                            ) : null}
                          </div>
                          <p className="font-mono text-[11px] text-[var(--sf-text-muted)]">
                            {item.skuSnapshot}
                          </p>
                          {attrLabels.length > 0 ? (
                            <p className="font-mono text-[11px] text-[var(--sf-text-muted)] mt-1">
                              {attrLabels.join(' · ')}
                            </p>
                          ) : null}
                        </div>
                        <span className="font-mono text-[14px] font-semibold text-[var(--sf-text)] tabular-nums">
                          {formatCurrency(item.lineTotal, order.currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-2 pt-4 border-t border-[var(--sf-border)]">
                  {((order.discountAmount ?? 0) > 0 ||
                    order.shippingMethodName ||
                    (order.shippingFee ?? 0) > 0) ? (
                    <>
                      {order.subtotalAmount !== undefined ? (
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-[var(--sf-text-muted)]">
                            {tr(locale, 'Ara cəm', 'Subtotal', 'Подытог')}
                          </span>
                          <span className="font-mono text-[var(--sf-text)] tabular-nums">
                            {formatCurrency(order.subtotalAmount, order.currency)}
                          </span>
                        </div>
                      ) : null}
                      {(order.discountAmount ?? 0) > 0 ? (
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-[var(--sf-text-muted)]">
                            {tr(locale, 'Kupon endirimi', 'Discount', 'Скидка по купону')}
                            {order.couponCode ? (
                              <span className="sf-chip ml-1.5 font-mono text-[11px] text-[var(--sf-text)]">
                                {order.couponCode}
                              </span>
                            ) : null}
                          </span>
                          <span
                            className="font-mono tabular-nums"
                            style={{ color: 'var(--green-700)' }}
                          >
                            -{formatCurrency(order.discountAmount ?? 0, order.currency)}
                          </span>
                        </div>
                      ) : null}
                      {order.shippingMethodName || (order.shippingFee ?? 0) > 0 ? (
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-[var(--sf-text-muted)]">
                            {tr(locale, 'Çatdırılma', 'Shipping', 'Доставка')}
                            {order.shippingMethodName ? ` (${order.shippingMethodName})` : ''}
                          </span>
                          <span className="font-mono text-[var(--sf-text)] tabular-nums">
                            {(order.shippingFee ?? 0) === 0
                              ? tr(locale, 'Pulsuz', 'Free', 'Бесплатно')
                              : formatCurrency(order.shippingFee ?? 0, order.currency)}
                          </span>
                        </div>
                      ) : null}
                    </>
                  ) : null}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[15px] font-semibold text-[var(--sf-text)]">
                      {t.tracking.totalLabel}
                    </span>
                    <span className="font-mono text-[20px] font-semibold text-[var(--sf-text)] tabular-nums">
                      {formatCurrency(order.totalAmount, order.currency)}
                    </span>
                  </div>
                </div>
              </section>
            ) : null}
          </>
        )}
      </main>

      <footer className="sf-footer w-full">
        <span>{storeDisplayName}</span>
        <span>{t.tracking.headerLabel}</span>
      </footer>
    </div>
  );
}
