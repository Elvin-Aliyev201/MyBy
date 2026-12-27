import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { superAdminApi } from '@/api/superAdminApi';
import { tr, useTranslation } from '@/i18n/useTranslation';

export function SuperAdminOverviewPage() {
  const { locale } = useTranslation();
  const [days, setDays] = useState(30);

  const overviewQuery = useQuery({
    queryKey: ['superadmin', 'overview', days],
    queryFn: () => superAdminApi.getOverview(days),
  });

  const data = overviewQuery.data;
  const maxOrders = Math.max(1, ...(data?.dailyTrend ?? []).map((p) => p.ordersCount + p.newTenants + p.newUsers));

  return (
    <>
      <div className="sa-header">
        <div>
          <h1>{tr(locale, 'Platforma İcmalı', 'Platform Overview', 'Обзор платформы')}</h1>
          <p>
            {tr(
              locale,
              'Bütün mağazalar, istifadəçilər və dövriyyə üzrə canlı göstəricilər.',
              'Live metrics across all stores, users, and platform volume.',
              'Актуальные показатели по всем магазинам, пользователям и обороту.',
            )}
          </p>
        </div>
        <select
          className="sa-select"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        >
          <option value={7}>{tr(locale, 'Son 7 gün', 'Last 7 days', 'Последние 7 дней')}</option>
          <option value={30}>{tr(locale, 'Son 30 gün', 'Last 30 days', 'Последние 30 дней')}</option>
          <option value={90}>{tr(locale, 'Son 90 gün', 'Last 90 days', 'Последние 90 дней')}</option>
        </select>
      </div>

      {overviewQuery.isLoading ? (
        <div className="sa-card">{tr(locale, 'Yüklənir...', 'Loading...', 'Загрузка...')}</div>
      ) : data ? (
        <>
          <div className="sa-kpi-grid">
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Mağazalar', 'Stores', 'Магазины')}</div>
              <div className="sa-kpi__value">{data.totalTenants}</div>
              <div className="sa-kpi__meta">
                {tr(
                  locale,
                  `${data.activeTenants} aktiv · ${data.publishedTenants} yayımlanıb · ${data.suspendedTenants} dayandırılıb`,
                  `${data.activeTenants} active · ${data.publishedTenants} published · ${data.suspendedTenants} suspended`,
                  `${data.activeTenants} актив. · ${data.publishedTenants} опубл. · ${data.suspendedTenants} приост.`,
                )}
              </div>
            </div>

            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'İstifadəçilər', 'Users', 'Пользователи')}</div>
              <div className="sa-kpi__value">{data.totalUsers}</div>
              <div className="sa-kpi__meta">
                {tr(
                  locale,
                  `${data.activeUsers} aktiv · ${data.superAdminUsers} SuperAdmin · ${data.suspendedUsers} bloklanıb`,
                  `${data.activeUsers} active · ${data.superAdminUsers} SuperAdmin · ${data.suspendedUsers} suspended`,
                  `${data.activeUsers} актив. · ${data.superAdminUsers} SuperAdmin · ${data.suspendedUsers} заблок.`,
                )}
              </div>
            </div>

            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Məhsullar', 'Products', 'Товары')}</div>
              <div className="sa-kpi__value">{data.totalProducts}</div>
              <div className="sa-kpi__meta">
                {tr(locale, 'Bütün mağazalar üzrə', 'Across all stores', 'По всем магазинам')}
              </div>
            </div>

            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Sifarişlər və GMV', 'Orders & GMV', 'Заказы и GMV')}</div>
              <div className="sa-kpi__value">{data.totalOrders}</div>
              <div className="sa-kpi__meta">
                {data.gmvByCurrency.length > 0
                  ? data.gmvByCurrency
                      .map((g) => `${g.grossVolume.toLocaleString()} ${g.currency}`)
                      .join(' · ')
                  : '0 AZN'}
              </div>
            </div>
          </div>

          <div className="sa-card">
            <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>
              {tr(locale, 'Günlük Aktivlik Trendi', 'Daily Activity Trend', 'Тренд активности по дням')}
            </h2>
            <div className="sa-trend">
              {data.dailyTrend.map((pt) => {
                const total = pt.ordersCount + pt.newTenants + pt.newUsers;
                const heightPct = Math.max(4, Math.round((total / maxOrders) * 100));
                return (
                  <div
                    key={pt.date}
                    className="sa-trend__col"
                    title={`${pt.date}: ${pt.newUsers} users, ${pt.newTenants} stores, ${pt.ordersCount} orders`}
                  >
                    <div className="sa-trend__bar" style={{ height: `${heightPct}%` }} />
                    <span className="sa-trend__lbl">{pt.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>{tr(locale, 'Top Mağaza', 'Top Store', 'Топ магазин')}</th>
                  <th>Status</th>
                  <th>{tr(locale, 'Məhsul', 'Products', 'Товары')}</th>
                  <th>{tr(locale, 'Sifariş', 'Orders', 'Заказы')}</th>
                  <th>{tr(locale, 'Dövriyyə', 'Revenue', 'Оборот')}</th>
                  <th>{tr(locale, 'Vitrin', 'Storefront', 'Витрина')}</th>
                </tr>
              </thead>
              <tbody>
                {data.topStores.map((store) => (
                  <tr key={store.tenantId}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{store.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>/{store.slug}</div>
                    </td>
                    <td>
                      <span
                        className={`sa-pill ${
                          store.status === 'Active' ? 'sa-pill--green' : 'sa-pill--red'
                        }`}
                      >
                        {store.status}
                      </span>
                    </td>
                    <td>{store.productsCount}</td>
                    <td>{store.ordersCount}</td>
                    <td>
                      {store.revenue.toLocaleString()} {store.currency}
                    </td>
                    <td>
                      <Link
                        to={`/s/${store.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="sa-pill sa-pill--blue"
                      >
                        <ExternalLink size={12} />
                        {tr(locale, 'Aç', 'Open', 'Открыть')}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </>
  );
}
