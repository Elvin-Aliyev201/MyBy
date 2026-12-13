import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Users } from 'lucide-react';
import { customersApi } from '@/api/customersApi';
import { EmptyState, LoadingCardSkeleton } from '@/components/ui/Primitives';
import { useTranslation } from '@/i18n/useTranslation';
import { formatDateTime } from '@/lib/format';

export function CustomersManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const { locale } = useTranslation();
  const isAz = locale === 'az';
  const [searchTerm, setSearchTerm] = useState('');

  const copy = {
    title: isAz ? 'Müştərilər (CRM)' : 'Customers (CRM)',
    subtitle: isAz
      ? 'Mağazada qeydiyyatdan keçmiş alıcıların profillərinə və sifariş sayına baxın.'
      : 'Browse registered storefront shoppers, contact metadata, and order counts.',
    searchPlaceholder: isAz
      ? 'Ad, e-poçt və ya telefon ilə axtar...'
      : 'Search by name, email, or phone...',
    totalSuffix: isAz ? 'müştəri' : 'customers',
    emptyTitle: isAz ? 'Hələ qeydiyyatlı müştəri yoxdur' : 'No registered customers yet',
    emptyDesc: isAz
      ? 'Alıcılar vitrində hesab yaratdıqda burada görünəcəklər.'
      : 'Shoppers who register on the public storefront will appear here.',
    colName: isAz ? 'Müştəri' : 'Customer',
    colEmail: isAz ? 'E-poçt' : 'Email',
    colPhone: isAz ? 'Telefon' : 'Phone',
    colAddress: isAz ? 'Ünvan' : 'Default Address',
    colOrders: isAz ? 'Sifarişlər' : 'Orders',
    colCreated: isAz ? 'Qeydiyyat' : 'Registered',
  };

  const customersQuery = useQuery({
    queryKey: ['admin-customers', tenantId],
    queryFn: () => customersApi.getAdminCustomers(tenantId!),
    enabled: Boolean(tenantId),
  });

  const customers = customersQuery.data ?? [];
  const q = searchTerm.trim().toLowerCase();
  const filtered = q
    ? customers.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q),
      )
    : customers;

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            {copy.title}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">{copy.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="w-64 pl-8 pr-3 py-2 bg-surface border border-outline rounded-lg font-body text-[13px] focus:border-primary focus:outline-none"
            />
          </div>
          <span className="px-3 py-1.5 rounded-full glass-surface border border-outline font-mono text-[12px] text-on-surface tabular-nums">
            {filtered.length} {copy.totalSuffix}
          </span>
        </div>
      </div>

      {customersQuery.isLoading ? (
        <LoadingCardSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title={copy.emptyTitle}
          description={copy.emptyDesc}
        />
      ) : (
        <div className="glass-surface border border-outline rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colName}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colEmail}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colPhone}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colAddress}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colOrders}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant text-right">
                  {copy.colCreated}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {filtered.map((customer) => (
                <tr
                  key={customer.id}
                  className="hover:bg-surface-container-low transition-colors"
                >
                  <td className="px-4 py-3 font-label text-[13px] font-medium text-on-surface">
                    {customer.fullName}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-on-surface-variant">
                    {customer.email}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-on-surface tabular-nums whitespace-nowrap">
                    {customer.phone}
                  </td>
                  <td className="px-4 py-3 font-body text-[12px] text-on-surface-variant max-w-[240px] truncate">
                    {customer.defaultAddress || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[12px] font-semibold text-on-surface tabular-nums">
                      {customer.ordersCount}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant tabular-nums text-right whitespace-nowrap">
                    {formatDateTime(customer.createdAtUtc)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
