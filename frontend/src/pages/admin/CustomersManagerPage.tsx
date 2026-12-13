import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { customersApi } from '@/api/customersApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { TextInput } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, type TableColumn } from '@/components/ui/Table';
import { useTranslation } from '@/i18n/useTranslation';
import { formatDateTime } from '@/lib/format';
import type { AdminCustomerSummaryResponse } from '@/types/api';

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

  const columns: TableColumn<AdminCustomerSummaryResponse>[] = [
    {
      key: 'fullName',
      header: copy.colName,
      render: (customer) => (
        <span style={{ fontWeight: 650, color: 'var(--text)' }}>{customer.fullName}</span>
      ),
    },
    {
      key: 'email',
      header: copy.colEmail,
      render: (customer) => (
        <span style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
          {customer.email}
        </span>
      ),
    },
    {
      key: 'phone',
      header: copy.colPhone,
      render: (customer) => (
        <span
          className="tabular"
          style={{
            fontSize: 'var(--fs-13)',
            color: 'var(--text)',
            whiteSpace: 'nowrap',
          }}
        >
          {customer.phone}
        </span>
      ),
    },
    {
      key: 'defaultAddress',
      header: copy.colAddress,
      render: (customer) => (
        <span
          style={{
            display: 'block',
            maxWidth: 240,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontSize: 'var(--fs-13)',
            color: 'var(--text-2)',
          }}
        >
          {customer.defaultAddress || '—'}
        </span>
      ),
    },
    {
      key: 'ordersCount',
      header: copy.colOrders,
      render: (customer) => (
        <Badge tone="info" className="tabular">
          {customer.ordersCount}
        </Badge>
      ),
    },
    {
      key: 'createdAtUtc',
      header: copy.colCreated,
      align: 'right',
      render: (customer) => (
        <span
          className="tabular"
          style={{
            fontSize: 'var(--fs-12)',
            color: 'var(--text-2)',
            whiteSpace: 'nowrap',
          }}
        >
          {formatDateTime(customer.createdAtUtc)}
        </span>
      ),
    },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{copy.title}</h1>
          <p className="page-head__desc">{copy.subtitle}</p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-bar__search">
          <TextInput
            type="search"
            leading={<Search size={16} />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
          />
        </div>
        <Badge tone="neutral" className="tabular">
          {filtered.length} {copy.totalSuffix}
        </Badge>
      </div>

      {customersQuery.isLoading ? (
        <Panel flush>
          <div className="skeleton-stack" aria-busy="true">
            {[0, 1, 2, 3, 4].map((index) => (
              <Skeleton key={index} height={42} />
            ))}
          </div>
        </Panel>
      ) : customersQuery.isError ? (
        <ErrorState
          title={isAz ? undefined : 'Failed to load customers'}
          description={
            isAz ? undefined : 'Could not fetch registered customers. Please try again.'
          }
          retryLabel={isAz ? undefined : 'Retry'}
          onRetry={() => void customersQuery.refetch()}
        />
      ) : (
        <Panel flush>
          <Table
            columns={columns}
            data={filtered}
            rowKey={(customer) => customer.id}
            emptyTitle={copy.emptyTitle}
            emptyDescription={copy.emptyDesc}
            emptyActions={
              q ? (
                <Button variant="secondary" size="sm" onClick={() => setSearchTerm('')}>
                  {isAz ? 'Axtarışı sıfırla' : 'Clear search'}
                </Button>
              ) : undefined
            }
          />
        </Panel>
      )}
    </div>
  );
}
