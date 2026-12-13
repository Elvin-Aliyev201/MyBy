import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, ShoppingBag, TicketPercent, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { couponsApi } from '@/api/couponsApi';
import { ordersApi } from '@/api/ordersApi';
import { storefrontApi } from '@/api/storefrontApi';
import { useCustomerAuthStore } from '@/stores/customerAuthStore';
import { useStorefrontTheme } from '@/hooks/useStorefrontTheme';
import { useTranslation } from '@/i18n/useTranslation';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { EmptyState } from '@/components/ui/Primitives';
import { extractProblemMessage, formatCurrency } from '@/lib/format';
import {
  PaymentMethod,
  type CouponValidationResponse,
  type PaymentMethodValue,
} from '@/types/api';

export function StorefrontCheckoutPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const isAz = locale === 'az';

  const [selectedShippingId, setSelectedShippingId] = useState<string | null>(null);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResponse | null>(null);
  const [appliedSubtotal, setAppliedSubtotal] = useState<number | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const checkoutSchema = useMemo(
    () =>
      z.object({
        customerName: z.string().min(2, t.checkout.errName),
        customerPhone: z.string().min(6, t.checkout.errPhone),
        customerEmail: z.string().email(t.checkout.errEmail).or(z.literal('')),
        shippingAddress: z.string().min(5, t.checkout.errAddress),
        notes: z.string().optional(),
        paymentMethod: z.number(),
      }),
    [t],
  );

  type CheckoutValues = z.infer<typeof checkoutSchema>;

  const configQuery = useQuery({
    queryKey: ['storefront', 'config', slug],
    queryFn: () => storefrontApi.getConfig(slug!),
    enabled: Boolean(slug),
    retry: false,
  });

  const modules = configQuery.data?.config.modules;
  const cartEnabled = Boolean(modules?.cart);
  const ordersEnabled = Boolean(modules?.orders);
  const shippingEnabled = Boolean(modules?.shipping);
  const couponsEnabled = Boolean(modules?.coupons);

  const cartQuery = useQuery({
    queryKey: ['cart', slug],
    queryFn: () => ordersApi.getCart(slug!),
    enabled: Boolean(slug && cartEnabled && ordersEnabled),
    retry: false,
  });
  const enabledShippingMethods = useMemo(
    () => (configQuery.data?.config.shippingMethods ?? []).filter((m) => m.enabled),
    [configQuery.data],
  );

  useEffect(() => {
    if (
      shippingEnabled &&
      enabledShippingMethods.length > 0 &&
      (!selectedShippingId || !enabledShippingMethods.some((m) => m.id === selectedShippingId))
    ) {
      setSelectedShippingId(enabledShippingMethods[0].id);
    }
  }, [shippingEnabled, enabledShippingMethods, selectedShippingId]);

  const {
    register,
    watch,
    getValues,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      shippingAddress: '',
      notes: '',
      paymentMethod: PaymentMethod.CashOnDelivery,
    },
  });

  const customerSession = useCustomerAuthStore((s) => (slug ? s.bySlug[slug] : undefined));

  useEffect(() => {
    if (!customerSession) return;
    const current = getValues();
    if (!current.customerName && customerSession.fullName) {
      setValue('customerName', customerSession.fullName);
    }
    if (!current.customerPhone && customerSession.phone) {
      setValue('customerPhone', customerSession.phone);
    }
    if (!current.customerEmail && customerSession.email) {
      setValue('customerEmail', customerSession.email);
    }
    if (!current.shippingAddress && customerSession.defaultAddress) {
      setValue('shippingAddress', customerSession.defaultAddress);
    }
  }, [customerSession, getValues, setValue]);

  const cart = cartQuery.data;
  const items = cart?.items ?? [];
  const currency = cart?.currency ?? items[0]?.currency ?? 'AZN';
  const subtotal = cart?.totalAmount ?? 0;

  const selectedShipping =
    shippingEnabled && enabledShippingMethods.length > 0
      ? (enabledShippingMethods.find((m) => m.id === selectedShippingId) ??
        enabledShippingMethods[0])
      : null;

  const shippingFee = selectedShipping
    ? selectedShipping.freeOverAmount != null && subtotal >= selectedShipping.freeOverAmount
      ? 0
      : selectedShipping.price
    : 0;

  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  useEffect(() => {
    if (appliedCoupon && appliedSubtotal !== null && subtotal !== appliedSubtotal) {
      setAppliedCoupon(null);
      setAppliedSubtotal(null);
      toast.info(
        isAz
          ? 'Səbət məbləği dəyişdiyi üçün promo kod sıfırlandı. Zəhmət olmasa yenidən tətbiq edin.'
          : 'Your cart subtotal changed. Please re-apply your promo code.',
      );
    }
  }, [subtotal, appliedCoupon, appliedSubtotal, isAz]);

  const validateCouponMutation = useMutation({
    mutationFn: ({ code, subtotal: currentSubtotal }: { code: string; subtotal: number }) =>
      couponsApi.validateStorefrontCoupon(slug!, { code, subtotal: currentSubtotal }),
    onSuccess: (res, variables) => {
      setAppliedCoupon(res);
      setAppliedSubtotal(variables.subtotal);
      setPromoError(null);
      toast.success(
        isAz
          ? `${res.code} promo kodu tətbiq edildi`
          : `Promo code ${res.code} applied`,
      );
    },
    onError: (err) => {
      setAppliedCoupon(null);
      setAppliedSubtotal(null);
      setPromoError(extractProblemMessage(err));
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: (values: CheckoutValues) =>
      ordersApi.checkout(slug!, {
        customerName: values.customerName,
        customerPhone: values.customerPhone,
        customerEmail: values.customerEmail || null,
        shippingAddress: values.shippingAddress,
        notes: values.notes || null,
        paymentMethod: values.paymentMethod as PaymentMethodValue,
        couponCode: couponsEnabled ? (appliedCoupon?.code ?? null) : null,
        shippingMethodId: selectedShipping?.id ?? null,
      }),
    onSuccess: (order) => {
      toast.success(`${order.orderNumber} ${t.checkout.orderPlacedToast}`);
      queryClient.invalidateQueries({ queryKey: ['cart', slug] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'customer-me', slug] });
      navigate(
        `/s/${slug}/orders/${encodeURIComponent(order.orderNumber)}?phone=${encodeURIComponent(
          order.customerPhone,
        )}`,
      );
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const selectedPayment = watch('paymentMethod');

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
          className="font-headline text-[16px] font-bold tracking-tight uppercase"
        >
          {slug}
        </Link>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <Link
            to={`/s/${slug}/cart`}
            className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.checkout.returnToCart}</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-6">
        {configQuery.isLoading ? (
          <div className="h-96 glass-surface border border-outline rounded-xl animate-pulse" />
        ) : configQuery.data && (!cartEnabled || !ordersEnabled) ? (
          <EmptyState
            icon={<ShoppingBag className="w-5 h-5" />}
            title={
              isAz ? 'Sifariş və ya Səbət Söndürülüb' : 'Checkout Unavailable'
            }
            description={
              isAz
                ? 'Bu mağaza hazırda səbət və ya sifariş modulunu söndürüb.'
                : 'This storefront currently has cart or order checkout turned off.'
            }
            action={
              <Link
                to={`/s/${slug}`}
                className="sf-btn-primary px-4 py-2 font-label text-[13px] font-medium"
              >
                {t.cart.browseStorefront}
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit((values) => checkoutMutation.mutate(values))}
          className="lg:col-span-7 glass-surface border border-outline rounded-xl p-6 flex flex-col gap-6"
        >
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em]">
            {t.checkout.title}
          </h1>

          <section className="flex flex-col gap-4">
            <h2 className="font-headline text-[15px] font-semibold">
              {t.checkout.shippingSection}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">
                  {t.checkout.fullName}
                </span>
                <input
                  type="text"
                  placeholder="Rəşad Məmmədov"
                  {...register('customerName')}
                  className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                />
                {errors.customerName ? (
                  <span className="font-mono text-[11px] text-status-error">
                    {errors.customerName.message}
                  </span>
                ) : null}
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">
                  {t.checkout.phoneNumber}
                </span>
                <input
                  type="tel"
                  placeholder="+994 50 412 88 10"
                  {...register('customerPhone')}
                  className="px-3 py-2 bg-surface border border-outline rounded-sm font-mono text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                />
                {errors.customerPhone ? (
                  <span className="font-mono text-[11px] text-status-error">
                    {errors.customerPhone.message}
                  </span>
                ) : null}
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.checkout.emailOptional}
              </span>
              <input
                type="email"
                placeholder="rashad@example.com"
                {...register('customerEmail')}
                className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              />
              {errors.customerEmail ? (
                <span className="font-mono text-[11px] text-status-error">
                  {errors.customerEmail.message}
                </span>
              ) : null}
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.checkout.deliveryAddress}
              </span>
              <input
                type="text"
                placeholder="28 May küç., mən. 14, Bakı"
                {...register('shippingAddress')}
                className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              />
              {errors.shippingAddress ? (
                <span className="font-mono text-[11px] text-status-error">
                  {errors.shippingAddress.message}
                </span>
              ) : null}
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.checkout.deliveryNotes}
              </span>
              <textarea
                rows={2}
                {...register('notes')}
                className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              />
            </label>
          </section>

          {shippingEnabled && enabledShippingMethods.length > 0 ? (
            <section className="flex flex-col gap-3 pt-4 border-t border-outline">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-on-surface-variant" />
                <h2 className="font-headline text-[15px] font-semibold">
                  {isAz ? 'Çatdırılma Üsulu' : 'Shipping Method'}
                </h2>
              </div>
              <div className="flex flex-col gap-2">
                {enabledShippingMethods.map((method) => {
                  const isSelected = selectedShipping?.id === method.id;
                  const isFree =
                    method.price === 0 ||
                    (method.freeOverAmount != null && subtotal >= method.freeOverAmount);
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedShippingId(method.id)}
                      className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 text-left transition-colors ${
                        isSelected
                          ? 'border-primary bg-surface-container-low'
                          : 'border-outline bg-surface hover:border-outline-strong'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-label text-[13px] font-medium text-on-surface">
                            {method.name}
                          </span>
                          {method.estimatedDays ? (
                            <span className="px-2 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[10px] text-on-surface-variant">
                              {method.estimatedDays}
                            </span>
                          ) : null}
                        </div>
                        {method.description ? (
                          <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
                            {method.description}
                          </p>
                        ) : null}
                      </div>
                      <span className="font-mono text-[13px] font-semibold text-on-surface tabular-nums shrink-0">
                        {isFree
                          ? isAz
                            ? 'Pulsuz'
                            : 'Free'
                          : formatCurrency(method.price, currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section className="flex flex-col gap-3 pt-4 border-t border-outline">
            <h2 className="font-headline text-[15px] font-semibold">
              {t.checkout.paymentMethod}
            </h2>

            <button
              type="button"
              onClick={() => setValue('paymentMethod', PaymentMethod.CashOnDelivery)}
              className={`p-3.5 rounded-lg border flex items-center justify-between text-left transition-colors ${
                selectedPayment === PaymentMethod.CashOnDelivery
                  ? 'border-primary bg-surface-container-low'
                  : 'border-outline bg-surface'
              }`}
            >
              <span className="font-label text-[13px] font-medium">
                {t.statuses.cashOnDelivery}
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant">
                {t.checkout.cashDesc}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setValue('paymentMethod', PaymentMethod.ManualTransfer)}
              className={`p-3.5 rounded-lg border flex items-center justify-between text-left transition-colors ${
                selectedPayment === PaymentMethod.ManualTransfer
                  ? 'border-primary bg-surface-container-low'
                  : 'border-outline bg-surface'
              }`}
            >
              <span className="font-label text-[13px] font-medium">
                {t.statuses.manualTransfer}
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant">
                {t.checkout.transferDesc}
              </span>
            </button>
          </section>

          <button
            type="submit"
            disabled={items.length === 0 || checkoutMutation.isPending}
            className="sf-btn-primary w-full py-3 px-6 font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-40"
          >
            {checkoutMutation.isPending
              ? t.checkout.placingOrder
              : `${t.checkout.completeOrderPrefix} ${formatCurrency(
                  finalTotal,
                  currency,
                )}`}
          </button>
        </form>

        <aside className="lg:col-span-5 glass-surface border border-outline rounded-xl p-6 flex flex-col gap-4 sticky top-24">
          <h2 className="font-headline text-[18px] font-semibold pb-3 border-b border-outline">
            {t.checkout.orderSummary}
          </h2>

          {items.length === 0 ? (
            <p className="font-body text-[13px] text-on-surface-variant">
              {t.checkout.cartEmpty}
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                    <span className="font-body text-[13px] text-on-surface truncate">
                      {item.productTitleSnapshot} × {item.quantity}
                    </span>
                    {item.variantNameSnapshot ? (
                      <span className="px-2 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[10px] text-on-surface-variant shrink-0">
                        {item.variantNameSnapshot}
                      </span>
                    ) : null}
                  </div>
                  <span className="font-mono text-[13px] text-on-surface tabular-nums shrink-0">
                    {formatCurrency(item.lineTotal, item.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {couponsEnabled && items.length > 0 ? (
            <div className="pt-3 border-t border-outline flex flex-col gap-2">
              <label className="font-label text-[12px] font-medium flex items-center gap-1.5 text-on-surface">
                <TicketPercent className="w-3.5 h-3.5 text-on-surface-variant" />
                <span>{isAz ? 'Promo Kod' : 'Promo Code'}</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={promoCodeInput}
                  onChange={(e) => {
                    setPromoCodeInput(e.target.value.toUpperCase());
                    if (promoError) setPromoError(null);
                  }}
                  placeholder={isAz ? 'Məs: WELCOME15' : 'e.g. WELCOME15'}
                  className="flex-1 min-w-0 px-3 py-1.5 bg-surface border border-outline rounded-sm font-mono text-[12px] text-on-surface placeholder:text-on-surface-variant uppercase tracking-wider focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!promoCodeInput.trim() || validateCouponMutation.isPending}
                  onClick={() =>
                    validateCouponMutation.mutate({
                      code: promoCodeInput.trim().toUpperCase(),
                      subtotal,
                    })
                  }
                  className="sf-btn-primary px-3.5 py-1.5 font-label text-[12px] font-medium hover:opacity-90 disabled:opacity-40 shrink-0"
                >
                  {validateCouponMutation.isPending
                    ? '...'
                    : isAz
                      ? 'Tətbiq Et'
                      : 'Apply'}
                </button>
              </div>
              {appliedCoupon ? (
                <div className="px-3 py-2 rounded-lg bg-emerald-surface border border-outline flex items-center justify-between gap-2 text-on-emerald-surface">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-mono text-[11px] font-semibold truncate">
                      {appliedCoupon.code} (-{formatCurrency(appliedCoupon.discountAmount, currency)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setAppliedSubtotal(null);
                      setPromoCodeInput('');
                      setPromoError(null);
                    }}
                    aria-label={isAz ? 'Kuponu sil' : 'Remove coupon'}
                    className="p-0.5 hover:opacity-75"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : null}
              {promoError ? (
                <p className="font-body text-[11px] text-status-error whitespace-pre-line">
                  {promoError}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="pt-3 border-t border-outline flex flex-col gap-2">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-body text-on-surface-variant">
                {isAz ? 'Ara cəm' : 'Subtotal'}
              </span>
              <span className="font-mono text-on-surface tabular-nums">
                {formatCurrency(subtotal, currency)}
              </span>
            </div>
            {appliedCoupon ? (
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-body text-on-surface-variant">
                  {isAz ? `Kupon endirimi (${appliedCoupon.code})` : `Promo discount (${appliedCoupon.code})`}
                </span>
                <span className="font-mono text-status-active tabular-nums">
                  -{formatCurrency(discountAmount, currency)}
                </span>
              </div>
            ) : null}
            {shippingEnabled && selectedShipping ? (
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-body text-on-surface-variant truncate pr-2">
                  {isAz ? 'Çatdırılma' : 'Shipping'} ({selectedShipping.name})
                </span>
                <span className="font-mono text-on-surface tabular-nums shrink-0">
                  {shippingFee === 0
                    ? isAz
                      ? 'Pulsuz'
                      : 'Free'
                    : formatCurrency(shippingFee, currency)}
                </span>
              </div>
            ) : null}
            <div className="pt-2 border-t border-outline flex items-center justify-between">
              <span className="font-title text-[15px] font-semibold">
                {isAz ? 'Yekun Məbləğ' : t.cart.total}
              </span>
              <span className="font-mono text-[18px] font-semibold tabular-nums">
                {formatCurrency(finalTotal, currency)}
              </span>
            </div>
          </div>
        </aside>
          </div>
        )}
      </main>
    </div>
  );
}
