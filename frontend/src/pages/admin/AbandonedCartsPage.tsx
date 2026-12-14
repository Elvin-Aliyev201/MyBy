import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { growthApi } from '@/api/growthApi';
import { tenantsApi } from '@/api/tenantsApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, formatCurrency, formatDateTime } from '@/lib/format';
import type { AbandonedCartSummaryItem } from '@/types/growth';

const PAGE_SIZE = 15;

export function AbandonedCartsPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const { locale } = useTranslation();

  const [includeActive, setIncludeActive] = useState(false);
  const [page, setPage] = useState(1);
  const [expandedCartIds, setExpandedCartIds] = useState<Record<string, boolean>>({});

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: () => tenantsApi.getMyTenants(),
    enabled: Boolean(tenantId),
  });

  const cartsQuery = useQuery({
    queryKey: ['abandoned-carts', tenantId, includeActive, page],
    queryFn: () =>
      growthApi.getAbandonedCarts(tenantId!, {
        includeActive,
        page,
        pageSize: PAGE_SIZE,
      }),
    enabled: Boolean(tenantId),
  });

  const storeTenant = useMemo(
    () => (tenantsQuery.data ?? []).find((item) => item.id === tenantId),
    [tenantsQuery.data, tenantId],
  );

  const storeUrl = storeTenant
    ? `${window.location.origin}/s/${storeTenant.slug}`
    : window.location.origin;

  const data = cartsQuery.data;
  const carts = data?.items ?? [];
  const defaultCurrency = carts[0]?.currency || 'AZN';

  function toggleExpanded(cartId: string) {
    setExpandedCartIds((prev) => ({
      ...prev,
      [cartId]: !prev[cartId],
    }));
  }

  function buildRecoveryMessage(cart: AbandonedCartSummaryItem): string {
    const storeName = storeTenant?.name ?? 'HPS Store';
    const itemsLines = cart.items
      .map((item) => {
        const variantPart = item.variantName ? ` (${item.variantName})` : '';
        return `• ${item.productTitle}${variantPart} × ${item.quantity} — ${formatCurrency(item.lineTotal, cart.currency || 'AZN')}`;
      })
      .join('\n');

    const totalText = formatCurrency(cart.totalAmount, cart.currency || 'AZN');

    return tr(
      locale,
      `Salam! ${storeName} mağazasındakı səbətinizdə seçdiyiniz məhsullar sizi gözləyir:\n\n${itemsLines}\n\nCəmi: ${totalText}\nSifarişi tamamlamaq üçün linkə keçid edin: ${storeUrl}`,
      `Hello! Your items are still waiting in your cart at ${storeName}:\n\n${itemsLines}\n\nTotal: ${totalText}\nComplete your order here: ${storeUrl}`,
      `Здравствуйте! Товары в вашей корзине в магазине ${storeName} всё ещё ждут вас:\n\n${itemsLines}\n\nИтого: ${totalText}\nЗавершить оформление заказа: ${storeUrl}`,
    );
  }

  async function handleCopyRecovery(cart: AbandonedCartSummaryItem) {
    const message = buildRecoveryMessage(cart);
    try {
      await navigator.clipboard.writeText(message);
      toast.success(
        tr(
          locale,
          'Xatırlatma mesajı panoya kopyalandı',
          'Recovery message copied to clipboard',
          'Сообщение-напоминание скопировано в буфер обмена',
        ),
      );
    } catch {
      toast.error(
        tr(
          locale,
          'Panoya kopyalamaq mümkün olmadı',
          'Could not copy to clipboard',
          'Не удалось скопировать в буфер обмена',
        ),
      );
    }
  }

  function isCartAbandoned(cart: AbandonedCartSummaryItem): boolean {
    const label = (cart.status ?? '').toLowerCase();
    if (label.includes('abandon') || label.includes('expired')) return true;
    return new Date(cart.expiresAtUtc).getTime() <= Date.now();
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">
            {tr(locale, 'Tərk edilmiş səbətlər', 'Abandoned Carts', 'Брошенные корзины')}
          </h1>
          <p className="page-head__desc">
            {tr(
              locale,
              'Tamamlanmamış alış-veriş səbətlərini izləyin, məhsul tərkibinə baxın və bir kliklə xatırlatma mesajı göndərin.',
              'Track incomplete shopping carts, inspect line items, and copy one-click recovery messages.',
              'Отслеживайте незавершённые корзины, просматривайте состав и копируйте напоминания в один клик.',
            )}
          </p>
        </div>
        <div className="page-head__actions">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={cartsQuery.isFetching}
            leadingIcon={
              <RefreshCw size={15} className={cartsQuery.isFetching ? 'animate-spin' : undefined} />
            }
            onClick={() => void cartsQuery.refetch()}
          >
            {tr(locale, 'Yenilə', 'Refresh', 'Обновить')}
          </Button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
        }}
      >
        <div className="analytics-kpi">
          <div className="analytics-kpi__top">
            <span className="analytics-kpi__label">
              {tr(
                locale,
                'Tərk edilmiş məhsul dəyəri',
                'Abandoned Cart Value',
                'Сумма брошенных корзин',
              )}
            </span>
            <span className="analytics-kpi__icon">
              <Wallet size={18} />
            </span>
          </div>
          <div className="analytics-kpi__value tabular">
            {cartsQuery.isLoading ? '—' : formatCurrency(data?.totalAbandonedValue ?? 0, defaultCurrency)}
          </div>
        </div>

        <div className="analytics-kpi">
          <div className="analytics-kpi__top">
            <span className="analytics-kpi__label">
              {tr(
                locale,
                'Tərk edilmiş (müddəti bitmiş) səbətlər',
                'Abandoned / Expired Carts',
                'Брошенные (просроченные) корзины',
              )}
            </span>
            <span className="analytics-kpi__icon">
              <ShoppingCart size={18} />
            </span>
          </div>
          <div className="analytics-kpi__value tabular">
            {cartsQuery.isLoading ? '—' : (data?.abandonedCount ?? 0)}
          </div>
        </div>

        <div className="analytics-kpi">
          <div className="analytics-kpi__top">
            <span className="analytics-kpi__label">
              {tr(
                locale,
                'Aktiv açıq səbətlər',
                'Active Open Carts',
                'Активные открытые корзины',
              )}
            </span>
            <span className="analytics-kpi__icon">
              <ShoppingBag size={18} />
            </span>
          </div>
          <div className="analytics-kpi__value tabular">
            {cartsQuery.isLoading ? '—' : (data?.activeCount ?? 0)}
          </div>
        </div>
      </div>

      <Panel>
        <PanelSection>
          <Switch
            checked={includeActive}
            onChange={(next) => {
              setIncludeActive(next);
              setPage(1);
            }}
            label={tr(
              locale,
              'Aktiv səbətləri də göstər',
              'Include active open carts',
              'Показывать также активные корзины',
            )}
            description={tr(
              locale,
              'Açıq olduqda hələ müddəti bitməmiş canlı səbətlər də siyahıya daxil edilir.',
              'When enabled, active storefront carts that have not yet expired are also displayed.',
              'Если включено, отображаются и активные корзины с неистёкшим сроком.',
            )}
          />
        </PanelSection>
      </Panel>

      {cartsQuery.isLoading ? (
        <Panel flush>
          <div className="skeleton-stack" aria-busy="true">
            {[0, 1, 2, 3].map((idx) => (
              <Skeleton key={idx} height={74} />
            ))}
          </div>
        </Panel>
      ) : cartsQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Səbətləri yükləmək mümkün olmadı',
            'Failed to load carts',
            'Не удалось загрузить корзины',
          )}
          description={extractProblemMessage(cartsQuery.error)}
          onRetry={() => void cartsQuery.refetch()}
        />
      ) : carts.length === 0 ? (
        <Panel>
          <div className="empty">
            <span className="empty__icon" aria-hidden>
              <ShoppingCart size={22} />
            </span>
            <h3 className="empty__title">
              {tr(
                locale,
                'Tərk edilmiş səbət tapılmadı',
                'No abandoned carts found',
                'Брошенные корзины не найдены',
              )}
            </h3>
            <p className="empty__text">
              {tr(
                locale,
                'Hazırda bərpa edilə biləcək tərk edilmiş səbət yoxdur.',
                'There are currently no abandoned carts matching the selected filter.',
                'Сейчас нет брошенных корзин по выбранному фильтру.',
              )}
            </p>
          </div>
        </Panel>
      ) : (
        <Panel flush>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {carts.map((cart, idx) => {
              const abandoned = isCartAbandoned(cart);
              const isExpanded = expandedCartIds[cart.cartId] ?? true;
              const shortId = cart.cartId.slice(0, 8);
              const totalUnits = cart.items.reduce((sum, i) => sum + i.quantity, 0);

              return (
                <div
                  key={cart.cartId}
                  style={{
                    padding: '18px 22px',
                    borderTop: idx > 0 ? '1px solid var(--border)' : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleExpanded(cart.cartId)}
                        aria-expanded={isExpanded}
                        leadingIcon={
                          isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />
                        }
                      >
                        <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 700 }}>
                          #{shortId}
                        </span>
                      </Button>

                      <Badge tone={abandoned ? 'warning' : 'info'} dot>
                        {abandoned
                          ? tr(locale, 'Tərk edilmiş', 'Abandoned', 'Брошена')
                          : tr(locale, 'Aktiv', 'Active', 'Активна')}
                      </Badge>

                      <Badge tone="neutral" className="tabular">
                        {cart.itemsCount} {tr(locale, 'növ', 'items', 'поз.')} · {totalUnits}{' '}
                        {tr(locale, 'ədəd', 'pcs', 'шт.')}
                      </Badge>

                      <span
                        className="tabular"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 'var(--fs-12)',
                          color: 'var(--text-2)',
                        }}
                      >
                        <Clock size={13} aria-hidden />
                        <span>
                          {tr(locale, 'Yenilənib', 'Updated', 'Обновлена')}:{' '}
                          {formatDateTime(cart.updatedAtUtc ?? cart.createdAtUtc)}
                        </span>
                        <span>·</span>
                        <span>
                          {tr(locale, 'Bitmə', 'Expires', 'Истекает')}:{' '}
                          {formatDateTime(cart.expiresAtUtc)}
                        </span>
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span
                        className="tabular"
                        style={{ fontSize: 'var(--fs-17)', fontWeight: 750, color: 'var(--text)' }}
                      >
                        {formatCurrency(cart.totalAmount, cart.currency || 'AZN')}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        leadingIcon={<Copy size={14} />}
                        onClick={() => void handleCopyRecovery(cart)}
                      >
                        {tr(
                          locale,
                          'Xatırlatma Mesajını Kopyala',
                          'Copy Recovery Message',
                          'Копировать напоминание',
                        )}
                      </Button>
                    </div>
                  </div>

                  {isExpanded && cart.items.length > 0 ? (
                    <div
                      style={{
                        borderRadius: 'var(--r-control)',
                        border: '1px solid var(--border)',
                        background: 'var(--surface-2)',
                        padding: '10px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      {cart.items.map((item, itemIdx) => (
                        <div
                          key={`${cart.cartId}-${item.productId}-${itemIdx}`}
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            paddingTop: itemIdx > 0 ? 8 : 0,
                            borderTop: itemIdx > 0 ? '1px solid var(--border)' : undefined,
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
                              {item.productTitle}
                              {item.variantName ? (
                                <span style={{ color: 'var(--text-2)', fontWeight: 500 }}>
                                  {' '}
                                  · {item.variantName}
                                </span>
                              ) : null}
                            </div>
                            <div
                              style={{
                                fontFamily: 'ui-monospace, monospace',
                                fontSize: 'var(--fs-11)',
                                color: 'var(--text-3)',
                              }}
                            >
                              SKU: {item.sku}
                            </div>
                          </div>
                          <div
                            className="tabular"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 14,
                              fontSize: 'var(--fs-13)',
                              color: 'var(--text-2)',
                            }}
                          >
                            <span>
                              {item.quantity} ×{' '}
                              {formatCurrency(item.unitPrice, cart.currency || 'AZN')}
                            </span>
                            <span style={{ fontWeight: 700, color: 'var(--text)' }}>
                              {formatCurrency(item.lineTotal, cart.currency || 'AZN')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {data && data.totalPages > 1 ? (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalCount={data.totalCount}
              onPageChange={setPage}
              label={tr(
                locale,
                `Səhifə ${data.page} / ${data.totalPages} · Cəmi ${data.totalCount}`,
                `Page ${data.page} / ${data.totalPages} · Total ${data.totalCount}`,
                `Страница ${data.page} / ${data.totalPages} · Всего ${data.totalCount}`,
              )}
            />
          ) : null}
        </Panel>
      )}
    </div>
  );
}
