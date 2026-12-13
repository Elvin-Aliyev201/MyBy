import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { couponsApi } from '@/api/couponsApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Modal } from '@/components/ui/Modal';
import { Panel } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { useTranslation } from '@/i18n/useTranslation';
import { cn } from '@/lib/cn';
import { extractProblemMessage, formatCurrency, formatDateTime } from '@/lib/format';
import {
  CouponDiscountType,
  type CouponDiscountTypeValue,
  type CouponResponse,
} from '@/types/api';

type CouponStatusFilter = 'all' | 'active' | 'inactive';

export function CouponsManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const isAz = locale === 'az';

  const copy = {
    title: isAz ? 'Kuponlar & Promo Kodlar' : 'Coupons & Promo Codes',
    subtitle: isAz
      ? 'Faiz və ya sabit məbləğli endirim kodları yaradın, limitləri və aktivlik statusunu idarə edin.'
      : 'Create percentage or fixed-amount promo codes, configure limits, and toggle availability.',
    newCoupon: isAz ? 'Yeni Kupon' : 'New Coupon',
    searchPlaceholder: isAz ? 'Kupon kodu ilə axtar...' : 'Search by coupon code...',
    emptyTitle: isAz ? 'Hələ kupon yoxdur' : 'No coupons yet',
    emptyDesc: isAz
      ? 'Müştərilərin checkout zamanı endirim əldə etməsi üçün ilk promo kodunuzu yaradın.'
      : 'Create your first promo code so shoppers can apply discounts during checkout.',
    createCoupon: isAz ? 'Kupon Yarat' : 'Create Coupon',
    colCode: isAz ? 'Kod' : 'Code',
    colDiscount: isAz ? 'Endirim' : 'Discount',
    colMinOrder: isAz ? 'Min. Sifariş' : 'Min. Order',
    colUsage: isAz ? 'İstifadə' : 'Usage',
    colExpires: isAz ? 'Son Tarix' : 'Expires',
    modalTitle: isAz ? 'Yeni Endirim Kuponu' : 'Create Discount Coupon',
    modalSubtitle: isAz
      ? 'Kupon kodunu və endirim şərtlərini təyin edin.'
      : 'Configure the promo code, discount rule, and optional usage limits.',
    sectionRule: isAz ? 'Endirim qaydası' : 'Discount rule',
    sectionLimits: isAz ? 'Limitlər və aktivlik' : 'Limits & availability',
    codeLabel: isAz ? 'Promo Kod' : 'Promo Code',
    typeLabel: isAz ? 'Endirim Növü' : 'Discount Type',
    percentageLabel: isAz ? 'Faiz (%)' : 'Percentage (%)',
    fixedLabel: isAz ? 'Sabit Məbləğ (AZN)' : 'Fixed Amount (AZN)',
    valueLabel: isAz ? 'Endirim Dəyəri' : 'Discount Value',
    minOrderLabel: isAz ? 'Minimum Sifariş (İstəyə bağlı)' : 'Minimum Order Amount (Optional)',
    maxUsageLabel: isAz ? 'Maksimum İstifadə Sayı (İstəyə bağlı)' : 'Max Usage Count (Optional)',
    expiresLabel: isAz ? 'Bitmə Tarixi (İstəyə bağlı)' : 'Expiration Date (Optional)',
    activeLabel: isAz ? 'Dərhal aktivləşdir' : 'Activate immediately',
    saveCoupon: isAz ? 'Kuponu Yarat' : 'Create Coupon',
    createdToast: isAz ? 'Kupon yaradıldı' : 'Coupon created',
    activatedToast: isAz ? 'Kupon aktivləşdirildi' : 'Coupon activated',
    deactivatedToast: isAz ? 'Kupon deaktiv edildi' : 'Coupon deactivated',
    deletedToast: isAz ? 'Kupon silindi' : 'Coupon deleted',
    validationErr: isAz
      ? 'Kupon kodu və müsbət endirim dəyəri daxil edin'
      : 'Enter a promo code and positive discount value',
    deleteAria: isAz ? 'Kuponu sil' : 'Delete coupon',
    toggleAria: isAz ? 'Kupon statusunu dəyiş' : 'Toggle coupon active state',
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<CouponStatusFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountTypeValue>(
    CouponDiscountType.Percentage,
  );
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [maxUsageCount, setMaxUsageCount] = useState('');
  const [expiresAtLocal, setExpiresAtLocal] = useState('');
  const [isActive, setIsActive] = useState(true);

  const couponsQuery = useQuery({
    queryKey: ['coupons', tenantId],
    queryFn: () => couponsApi.getAdminCoupons(tenantId!),
    enabled: Boolean(tenantId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      couponsApi.createCoupon(tenantId!, {
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: minOrderAmount.trim() ? Number(minOrderAmount) : null,
        maxUsageCount: maxUsageCount.trim() ? Number(maxUsageCount) : null,
        expiresAtUtc: expiresAtLocal ? new Date(expiresAtLocal).toISOString() : null,
        isActive,
      }),
    onSuccess: () => {
      toast.success(copy.createdToast);
      queryClient.invalidateQueries({ queryKey: ['coupons', tenantId] });
      closeModal();
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ couponId, nextActive }: { couponId: string; nextActive: boolean }) =>
      couponsApi.setCouponActive(tenantId!, couponId, nextActive),
    onSuccess: (updated) => {
      toast.success(updated.isActive ? copy.activatedToast : copy.deactivatedToast);
      queryClient.invalidateQueries({ queryKey: ['coupons', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (couponId: string) => couponsApi.deleteCoupon(tenantId!, couponId),
    onSuccess: () => {
      toast.success(copy.deletedToast);
      queryClient.invalidateQueries({ queryKey: ['coupons', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function openCreate() {
    setCode('');
    setDiscountType(CouponDiscountType.Percentage);
    setDiscountValue('10');
    setMinOrderAmount('');
    setMaxUsageCount('');
    setExpiresAtLocal('');
    setIsActive(true);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
  }

  function handleCreate() {
    const parsedVal = Number(discountValue);
    if (!code.trim() || !Number.isFinite(parsedVal) || parsedVal <= 0) {
      toast.error(copy.validationErr);
      return;
    }
    if (discountType === CouponDiscountType.Percentage && parsedVal > 100) {
      toast.error(
        isAz
          ? 'Faiz endirimi 100-dən böyük ola bilməz'
          : 'Percentage discount cannot exceed 100%',
      );
      return;
    }
    if (Math.round(parsedVal * 100) / 100 !== parsedVal) {
      toast.error(
        isAz
          ? 'Endirim dəyəri ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır'
          : 'Discount value must have at most 2 decimal places',
      );
      return;
    }
    if (minOrderAmount.trim()) {
      const parsedMin = Number(minOrderAmount);
      if (
        !Number.isFinite(parsedMin) ||
        parsedMin < 0 ||
        Math.round(parsedMin * 100) / 100 !== parsedMin
      ) {
        toast.error(
          isAz
            ? 'Minimum sifariş məbləği 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır'
            : 'Minimum order amount must be non-negative with at most 2 decimal places',
        );
        return;
      }
    }
    createMutation.mutate();
  }

  const coupons = couponsQuery.data ?? [];

  const filteredCoupons = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return coupons.filter((coupon) => {
      if (statusFilter === 'active' && !coupon.isActive) return false;
      if (statusFilter === 'inactive' && coupon.isActive) return false;
      if (q && !coupon.code.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [coupons, searchTerm, statusFilter]);

  const columns: TableColumn<CouponResponse>[] = [
    {
      key: 'code',
      header: copy.colCode,
      render: (coupon) => (
        <Badge tone="neutral">
          <span
            style={{
              fontFamily: 'ui-monospace, monospace',
              letterSpacing: '0.06em',
            }}
          >
            {coupon.code}
          </span>
        </Badge>
      ),
    },
    {
      key: 'discount',
      header: copy.colDiscount,
      render: (coupon) => {
        const discountText =
          coupon.discountType === CouponDiscountType.Percentage
            ? `${coupon.discountValue}%`
            : formatCurrency(coupon.discountValue);
        return (
          <span className="tabular" style={{ fontWeight: 650, color: 'var(--text)' }}>
            {discountText}
          </span>
        );
      },
    },
    {
      key: 'minOrder',
      header: copy.colMinOrder,
      render: (coupon) => (
        <span className="tabular" style={{ color: 'var(--text-2)', fontSize: 'var(--fs-13)' }}>
          {coupon.minOrderAmount !== null ? formatCurrency(coupon.minOrderAmount) : '—'}
        </span>
      ),
    },
    {
      key: 'usage',
      header: copy.colUsage,
      render: (coupon) => (
        <span className="tabular" style={{ color: 'var(--text)', fontSize: 'var(--fs-13)' }}>
          {coupon.currentUsageCount} / {coupon.maxUsageCount ?? '∞'}
        </span>
      ),
    },
    {
      key: 'expires',
      header: copy.colExpires,
      render: (coupon) => (
        <span
          className="tabular"
          style={{
            color: 'var(--text-2)',
            fontSize: 'var(--fs-12)',
            whiteSpace: 'nowrap',
          }}
        >
          {coupon.expiresAtUtc ? formatDateTime(coupon.expiresAtUtc) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: t.common.status,
      render: (coupon) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            role="switch"
            aria-checked={coupon.isActive}
            aria-label={`${copy.toggleAria} ${coupon.code}`}
            disabled={toggleMutation.isPending}
            onClick={() =>
              toggleMutation.mutate({
                couponId: coupon.id,
                nextActive: !coupon.isActive,
              })
            }
            className={cn('switch', coupon.isActive && 'is-on')}
          >
            <span className="switch__thumb" />
          </button>
          <StatusBadge
            kind="boolean"
            value={coupon.isActive}
            label={coupon.isActive ? t.statuses.active : t.statuses.hidden}
          />
        </div>
      ),
    },
    {
      key: 'actions',
      header: t.common.actions,
      align: 'right',
      render: (coupon) => (
        <Button
          variant="danger"
          size="sm"
          disabled={deleteMutation.isPending}
          onClick={() => deleteMutation.mutate(coupon.id)}
          aria-label={`${copy.deleteAria} ${coupon.code}`}
          title={copy.deleteAria}
          leadingIcon={<Trash2 size={16} />}
        />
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
        <div className="page-head__actions">
          <Button
            variant="primary"
            leadingIcon={<Plus size={18} />}
            onClick={openCreate}
          >
            {copy.newCoupon}
          </Button>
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
        <Segmented
          value={statusFilter}
          onChange={setStatusFilter}
          label={t.common.status}
          options={[
            { value: 'all', label: t.common.all },
            { value: 'active', label: t.statuses.active },
            { value: 'inactive', label: t.statuses.hidden },
          ]}
        />
      </div>

      {couponsQuery.isError ? (
        <ErrorState
          title={isAz ? undefined : 'Failed to load coupons'}
          description={isAz ? undefined : 'Could not fetch promo codes. Please try again.'}
          retryLabel={isAz ? undefined : 'Retry'}
          onRetry={() => void couponsQuery.refetch()}
        />
      ) : (
        <Panel flush>
          <Table
            columns={columns}
            data={filteredCoupons}
            rowKey={(coupon) => coupon.id}
            loading={couponsQuery.isLoading}
            emptyTitle={copy.emptyTitle}
            emptyDescription={copy.emptyDesc}
            emptyActions={
              coupons.length === 0 ? (
                <Button
                  variant="primary"
                  leadingIcon={<Plus size={16} />}
                  onClick={openCreate}
                >
                  {copy.createCoupon}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                  }}
                >
                  {isAz ? 'Filtrləri sıfırla' : 'Reset filters'}
                </Button>
              )
            }
          />
        </Panel>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={copy.modalTitle}
        description={copy.modalSubtitle}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              {t.common.cancel}
            </Button>
            <Button
              variant="primary"
              disabled={createMutation.isPending}
              onClick={handleCreate}
            >
              {createMutation.isPending ? t.common.saving : copy.saveCoupon}
            </Button>
          </>
        }
      >
        <Panel flush>
          <FormSection title={copy.sectionRule} columns={2}>
            <div style={{ gridColumn: '1 / -1' }}>
              <Field label={copy.codeLabel}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="WELCOME15"
                    style={{
                      fontFamily: 'ui-monospace, monospace',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}
                  />
                )}
              </Field>
            </div>

            <Field label={copy.typeLabel}>
              {(id) => (
                <Select
                  id={id}
                  value={String(discountType)}
                  onChange={(e) =>
                    setDiscountType(Number(e.target.value) as CouponDiscountTypeValue)
                  }
                  options={[
                    { value: String(CouponDiscountType.Percentage), label: copy.percentageLabel },
                    { value: String(CouponDiscountType.FixedAmount), label: copy.fixedLabel },
                  ]}
                />
              )}
            </Field>

            <Field label={copy.valueLabel}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
              )}
            </Field>
          </FormSection>

          <FormSection title={copy.sectionLimits} columns={2}>
            <Field label={copy.minOrderLabel}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="100"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                />
              )}
            </Field>

            <Field label={copy.maxUsageLabel}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min="1"
                  step="1"
                  placeholder="50"
                  value={maxUsageCount}
                  onChange={(e) => setMaxUsageCount(e.target.value)}
                />
              )}
            </Field>

            <div style={{ gridColumn: '1 / -1' }}>
              <Field label={copy.expiresLabel}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="datetime-local"
                    value={expiresAtLocal}
                    onChange={(e) => setExpiresAtLocal(e.target.value)}
                  />
                )}
              </Field>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <Switch
                checked={isActive}
                onChange={setIsActive}
                label={copy.activeLabel}
              />
            </div>
          </FormSection>
        </Panel>
      </Modal>
    </div>
  );
}
