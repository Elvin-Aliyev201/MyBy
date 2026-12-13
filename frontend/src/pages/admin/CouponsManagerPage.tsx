import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, TicketPercent, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { couponsApi } from '@/api/couponsApi';
import { EmptyState, LoadingCardSkeleton, Modal, StatusPill } from '@/components/ui/Primitives';
import { useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, formatCurrency, formatDateTime } from '@/lib/format';
import { CouponDiscountType, type CouponDiscountTypeValue } from '@/types/api';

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

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            {copy.title}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">{copy.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          <span>{copy.newCoupon}</span>
        </button>
      </div>

      {couponsQuery.isLoading ? (
        <LoadingCardSkeleton count={3} />
      ) : coupons.length === 0 ? (
        <EmptyState
          icon={<TicketPercent className="w-5 h-5" />}
          title={copy.emptyTitle}
          description={copy.emptyDesc}
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.createCoupon}</span>
            </button>
          }
        />
      ) : (
        <div className="glass-surface border border-outline rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colCode}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colDiscount}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colMinOrder}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colUsage}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colExpires}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {t.common.status}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant text-right">
                  {t.common.actions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {coupons.map((coupon) => {
                const discountText =
                  coupon.discountType === CouponDiscountType.Percentage
                    ? `${coupon.discountValue}%`
                    : formatCurrency(coupon.discountValue);
                return (
                  <tr
                    key={coupon.id}
                    className="hover:bg-surface-container-low transition-colors"
                  >
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2.5 py-1 rounded bg-surface-container border border-outline font-mono text-[12px] font-semibold text-on-surface tracking-wider">
                        {coupon.code}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] font-medium text-on-surface tabular-nums">
                      {discountText}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {coupon.minOrderAmount !== null
                        ? formatCurrency(coupon.minOrderAmount)
                        : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface tabular-nums">
                      {coupon.currentUsageCount} / {coupon.maxUsageCount ?? '∞'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant tabular-nums whitespace-nowrap">
                      {coupon.expiresAtUtc ? formatDateTime(coupon.expiresAtUtc) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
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
                          className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                            coupon.isActive
                              ? 'bg-primary justify-end'
                              : 'bg-outline-strong justify-start'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full bg-on-primary" />
                        </button>
                        <StatusPill
                          tone={coupon.isActive ? 'active' : 'neutral'}
                          label={coupon.isActive ? t.statuses.active : t.statuses.hidden}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(coupon.id)}
                        aria-label={`${copy.deleteAria} ${coupon.code}`}
                        title={copy.deleteAria}
                        className="p-1.5 rounded border border-outline bg-surface text-on-surface-variant hover:text-status-error hover:border-status-error/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={copy.modalTitle}
        subtitle={copy.modalSubtitle}
      >
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">{copy.codeLabel}</span>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="WELCOME15"
              className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] uppercase tracking-wider focus:border-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">{copy.typeLabel}</span>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(Number(e.target.value) as CouponDiscountTypeValue)
                }
                className="px-3 py-2 border border-outline rounded-sm font-body text-[13px] bg-surface focus:border-primary focus:outline-none"
              >
                <option value={CouponDiscountType.Percentage}>{copy.percentageLabel}</option>
                <option value={CouponDiscountType.FixedAmount}>{copy.fixedLabel}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">{copy.valueLabel}</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">{copy.minOrderLabel}</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="100"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">{copy.maxUsageLabel}</span>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="50"
                value={maxUsageCount}
                onChange={(e) => setMaxUsageCount(e.target.value)}
                className="px-3 py-2 border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">{copy.expiresLabel}</span>
            <input
              type="datetime-local"
              value={expiresAtLocal}
              onChange={(e) => setExpiresAtLocal(e.target.value)}
              className="px-3 py-2 border border-outline rounded-sm font-mono text-[12px] focus:border-primary focus:outline-none"
            />
          </label>

          <div className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-outline bg-surface-container-low">
            <span className="font-label text-[13px] font-medium text-on-surface">
              {copy.activeLabel}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((prev) => !prev)}
              className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                isActive ? 'bg-primary justify-end' : 'bg-outline-strong justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-on-primary" />
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-outline">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 border border-outline rounded font-label text-[13px]"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              disabled={createMutation.isPending}
              onClick={handleCreate}
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-[13px] font-medium disabled:opacity-50"
            >
              {createMutation.isPending ? t.common.saving : copy.saveCoupon}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
