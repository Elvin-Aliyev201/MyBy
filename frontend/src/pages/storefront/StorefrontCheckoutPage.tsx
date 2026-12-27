import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Check, CheckCircle2, Copy, CreditCard, Flame, Lock, RotateCcw, ShieldCheck, ShoppingBag, TicketPercent, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { couponsApi } from '@/api/couponsApi';
import { growthApi } from '@/api/growthApi';
import { ordersApi } from '@/api/ordersApi';
import { paymentsApi } from '@/api/paymentsApi';
import { storefrontApi } from '@/api/storefrontApi';
import { useCustomerAuthStore } from '@/stores/customerAuthStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { useStorefrontBranding } from '@/hooks/useStorefrontTheme';
import { StorefrontBrandMark } from '@/components/storefront/StorefrontNavItems';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import {
  themeConfigToTokens,
  themeDataAttributes,
  themeToCssVars,
} from '@/lib/themeVars';
import { extractProblemMessage, formatCurrency, parseUtcDate } from '@/lib/format';
import {
  CouponDiscountType,
  PaymentMethod,
  type CouponValidationResponse,
  type PaymentMethodValue,
} from '@/types/api';

export function StorefrontCheckoutPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [selectedShippingId, setSelectedShippingId] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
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

  const activeCampaignsQuery = useQuery({
    queryKey: ['storefront', 'campaigns', slug],
    queryFn: () => growthApi.getStorefrontActiveCampaigns(slug!),
    enabled: Boolean(slug && modules?.orders !== false),
    retry: false,
  });

  const paymentOptionsQuery = useQuery({
    queryKey: ['storefront', 'payment-options', slug],
    queryFn: () => paymentsApi.getStorefrontOptions(slug!),
    enabled: Boolean(slug),
    retry: false,
  });

  const paymentOptions = paymentOptionsQuery.data;
  const paymentCards = paymentOptions?.cards ?? [];

  useEffect(() => {
    if (paymentCards.length > 0 && (!selectedCardId || !paymentCards.some((c) => c.id === selectedCardId))) {
      setSelectedCardId(paymentCards[0].id);
    }
  }, [paymentCards, selectedCardId]);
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

  const bestCampaign = useMemo(() => {
    if (appliedCoupon || subtotal <= 0) return null;
    const campaigns = activeCampaignsQuery.data ?? [];
    const nowMs = Date.now();
    const eligible = campaigns
      .filter((c) => {
        if (!c.isActive) return false;
        const startMs = parseUtcDate(c.startsAtUtc).getTime();
        const endMs = parseUtcDate(c.endsAtUtc).getTime();
        if (!Number.isNaN(startMs) && startMs > nowMs) return false;
        if (!Number.isNaN(endMs) && endMs < nowMs) return false;
        if (c.minOrderAmount != null && subtotal < c.minOrderAmount) return false;
        return true;
      })
      .map((c) => {
        const raw =
          c.discountType === CouponDiscountType.Percentage
            ? subtotal * (c.discountValue / 100)
            : c.discountValue;
        const capped = Math.min(subtotal, Math.max(0, raw));
        const computed = Math.round(capped * 100) / 100;
        return { campaign: c, discountAmount: computed };
      })
      .filter((x) => x.discountAmount > 0)
      .sort((a, b) => {
        if (b.discountAmount !== a.discountAmount) {
          return b.discountAmount - a.discountAmount;
        }
        if (b.campaign.priority !== a.campaign.priority) {
          return b.campaign.priority - a.campaign.priority;
        }
        return (
          parseUtcDate(a.campaign.endsAtUtc).getTime() -
          parseUtcDate(b.campaign.endsAtUtc).getTime()
        );
      });

    return eligible[0] ?? null;
  }, [appliedCoupon, activeCampaignsQuery.data, subtotal]);

  const discountAmount = appliedCoupon
    ? appliedCoupon.discountAmount
    : (bestCampaign?.discountAmount ?? 0);
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  useEffect(() => {
    if (appliedCoupon && appliedSubtotal !== null && subtotal !== appliedSubtotal) {
      setAppliedCoupon(null);
      setAppliedSubtotal(null);
      toast.info(
        tr(
          locale,
          'Səbət məbləği dəyişdiyi üçün promo kod sıfırlandı. Zəhmət olmasa yenidən tətbiq edin.',
          'Your cart subtotal changed. Please re-apply your promo code.',
          'Сумма корзины изменилась. Пожалуйста, примените промокод повторно.',
        ),
      );
    }
  }, [subtotal, appliedCoupon, appliedSubtotal, locale]);

  const validateCouponMutation = useMutation({
    mutationFn: ({ code, subtotal: currentSubtotal }: { code: string; subtotal: number }) =>
      couponsApi.validateStorefrontCoupon(slug!, { code, subtotal: currentSubtotal }),
    onSuccess: (res, variables) => {
      setAppliedCoupon(res);
      setAppliedSubtotal(variables.subtotal);
      setPromoError(null);
      toast.success(
        tr(
          locale,
          `${res.code} promo kodu tətbiq edildi`,
          `Promo code ${res.code} applied`,
          `Промокод ${res.code} применён`,
        ),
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
    onSuccess: async (order, variables) => {
      if (variables.paymentMethod !== PaymentMethod.CashOnDelivery && slug) {
        try {
          await paymentsApi.recordStorefrontPayment(slug, {
            orderId: order.id,
            orderNumber: order.orderNumber,
            paymentMethod: variables.paymentMethod,
            grossAmount: order.totalAmount,
            currency: order.currency,
            cardId: selectedCardId,
            markAsPaid: false,
          });
        } catch {
        }
      }
      toast.success(`${order.orderNumber} ${t.checkout.orderPlacedToast}`);
      queryClient.invalidateQueries({ queryKey: ['cart', slug] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'customer-me', slug] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['abandoned-carts'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-customer-detail'] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'search', slug] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'featured', slug] });
      navigate(
        `/s/${slug}/orders/${encodeURIComponent(order.orderNumber)}?phone=${encodeURIComponent(
          order.customerPhone,
        )}`,
      );
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const selectedPayment = watch('paymentMethod');

  useEffect(() => {
    if (!paymentOptions) return;
    const isEnabled = (method: number) => {
      if (method === PaymentMethod.CashOnDelivery) return paymentOptions.cashOnDeliveryEnabled;
      if (method === PaymentMethod.ManualTransfer) return paymentOptions.manualTransferEnabled;
      if (method === PaymentMethod.OnlineCard) return paymentOptions.onlineCardEnabled;
      return false;
    };
    if (isEnabled(selectedPayment)) return;
    const candidates: PaymentMethodValue[] = [
      PaymentMethod.CashOnDelivery,
      PaymentMethod.ManualTransfer,
      PaymentMethod.OnlineCard,
    ];
    const firstEnabled = candidates.find((m) => isEnabled(m));
    if (firstEnabled !== undefined) {
      setValue('paymentMethod', firstEnabled);
    }
  }, [paymentOptions, selectedPayment, setValue]);

  const sfTokens = themeConfigToTokens(configQuery.data?.config.theme);
  const sfStyle = themeToCssVars(sfTokens);
  const sfAttrs = themeDataAttributes(sfTokens);
  const storeName = configQuery.data?.storeName ?? slug ?? '';
  const activeStep = checkoutMutation.isSuccess ? 4 : checkoutMutation.isPending ? 3 : 2;
  const checkoutSteps = [
    {
      step: 1,
      label: tr(locale, 'Səbət', 'Cart', 'Корзина'),
      to: `/s/${slug}/cart`,
    },
    {
      step: 2,
      label: tr(locale, 'Məlumatlar', 'Details', 'Данные'),
    },
    {
      step: 3,
      label: tr(locale, 'Ödəniş', 'Payment', 'Оплата'),
    },
    {
      step: 4,
      label: tr(locale, 'Təsdiq', 'Confirm', 'Подтверждение'),
    },
  ];

  useStorefrontBranding(
    configQuery.data?.storeName,
    configQuery.data?.faviconUrl,
    configQuery.data?.logoUrl,
  );

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[14px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)] focus:border-[var(--sf-primary)] focus:outline-none';

  return (
    <div
      className="sf sf--live min-h-screen flex flex-col"
      style={sfStyle}
      {...sfAttrs}
    >
      <header className="sf-header">
        <div className="sf-header__bar">
          <Link to={`/s/${slug}`} className="sf-brand">
            <StorefrontBrandMark name={storeName} logoUrl={configQuery.data?.logoUrl} />
            <span className="sf-brand__name">{storeName}</span>
          </Link>

          <div className="sf-header__actions ml-auto">
            <LanguageSwitcher />
            <Link to={`/s/${slug}/cart`} className="sf-btn sf-btn--outline">
              <ArrowLeft aria-hidden />
              <span>{t.checkout.returnToCart}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="sf-page flex-1 w-full">
        {configQuery.isLoading || (cartEnabled && ordersEnabled && cartQuery.isLoading) ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-7 sf-card h-96 bg-[var(--sf-surface-muted)] animate-pulse" />
            <div className="lg:col-span-5 sf-card h-72 bg-[var(--sf-surface-muted)] animate-pulse" />
          </div>
        ) : configQuery.data && (!cartEnabled || !ordersEnabled) ? (
          <div className="sf-empty">
            <ShoppingBag aria-hidden />
            <h3>
              {tr(
                locale,
                'Sifariş və ya Səbət Söndürülüb',
                'Checkout Unavailable',
                'Оформление заказа недоступно',
              )}
            </h3>
            <p>
              {tr(
                locale,
                'Bu mağaza hazırda səbət və ya sifariş modulunu söndürüb.',
                'This storefront currently has cart or order checkout turned off.',
                'На этой витрине корзина или оформление заказов сейчас отключены.',
              )}
            </p>
            <Link to={`/s/${slug}`} className="sf-btn sf-btn--primary">
              {t.cart.browseStorefront}
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="sf-empty">
            <ShoppingBag aria-hidden />
            <h3>{t.cart.emptyTitle}</h3>
            <p>{t.checkout.cartEmpty}</p>
            <Link to={`/s/${slug}`} className="sf-btn sf-btn--primary">
              {t.cart.browseStorefront}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <nav
              aria-label={tr(locale, 'Sifariş mərhələləri', 'Checkout progress', 'Этапы оформления заказа')}
              className="sf-card px-4 py-3.5 sm:px-6"
            >
              <ol className="flex items-center justify-between gap-2">
                {checkoutSteps.map((item, idx) => {
                  const isCompleted = item.step < activeStep || (activeStep === 4 && item.step === 4);
                  const isActive =
                    item.step === activeStep ||
                    (activeStep === 2 && item.step === 3);
                  const content = (
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 border transition-colors ${
                          isCompleted && item.step < activeStep
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : isActive || item.step === 4 && activeStep === 4
                              ? 'bg-[var(--sf-primary)] border-[var(--sf-primary)] text-white'
                              : 'bg-[var(--sf-surface-muted)] border-[var(--sf-border)] text-[var(--sf-text-muted)]'
                        }`}
                      >
                        {isCompleted && item.step < activeStep ? (
                          <Check className="w-3.5 h-3.5" aria-hidden />
                        ) : (
                          item.step
                        )}
                      </span>
                      <span
                        className={`text-[12px] sm:text-[13px] truncate ${
                          isActive || isCompleted
                            ? 'font-semibold text-[var(--sf-text)]'
                            : 'font-medium text-[var(--sf-text-muted)]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>
                  );

                  return (
                    <li key={item.step} className="flex items-center gap-2 flex-1 last:flex-none min-w-0">
                      {item.to && item.step < activeStep ? (
                        <Link to={item.to} className="hover:opacity-80 transition-opacity min-w-0">
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                      {idx < checkoutSteps.length - 1 ? (
                        <span
                          aria-hidden
                          className={`hidden sm:block h-[2px] flex-1 rounded-full transition-colors ${
                            item.step < activeStep
                              ? 'bg-emerald-500/70'
                              : item.step === 2 && activeStep === 2
                                ? 'bg-[var(--sf-primary)]/40'
                                : 'bg-[var(--sf-border)]'
                          }`}
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </nav>

            <form
              onSubmit={handleSubmit((values) => checkoutMutation.mutate(values))}
              className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start"
            >
            <div className="lg:col-span-7 sf-card p-6 gap-6">
              <h1 className="text-[28px] font-bold tracking-[-0.025em]">
                {t.checkout.title}
              </h1>

              <section className="flex flex-col gap-4">
                <h2 className="text-[16px] font-semibold">
                  {t.checkout.shippingSection}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                      {t.checkout.fullName}
                    </span>
                    <input
                      type="text"
                      placeholder={tr(locale, 'Rəşad Məmmədov', 'John Smith', 'Иван Петров')}
                      {...register('customerName')}
                      className={inputClass}
                    />
                    {errors.customerName ? (
                      <span className="text-[12px] font-medium text-rose-600">
                        {errors.customerName.message}
                      </span>
                    ) : null}
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                      {t.checkout.phoneNumber}
                    </span>
                    <input
                      type="tel"
                      placeholder="+994 50 412 88 10"
                      {...register('customerPhone')}
                      className={`${inputClass} tabular-nums`}
                    />
                    {errors.customerPhone ? (
                      <span className="text-[12px] font-medium text-rose-600">
                        {errors.customerPhone.message}
                      </span>
                    ) : null}
                  </label>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {t.checkout.emailOptional}
                  </span>
                  <input
                    type="email"
                    placeholder="rashad@example.com"
                    {...register('customerEmail')}
                    className={inputClass}
                  />
                  {errors.customerEmail ? (
                    <span className="text-[12px] font-medium text-rose-600">
                      {errors.customerEmail.message}
                    </span>
                  ) : null}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {t.checkout.deliveryAddress}
                  </span>
                  <input
                    type="text"
                    placeholder={tr(
                      locale,
                      '28 May küç., mən. 14, Bakı',
                      '123 Main St, Apt 4, Baku',
                      'ул. 28 Мая, д. 14, Баку',
                    )}
                    {...register('shippingAddress')}
                    className={inputClass}
                  />
                  {errors.shippingAddress ? (
                    <span className="text-[12px] font-medium text-rose-600">
                      {errors.shippingAddress.message}
                    </span>
                  ) : null}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {t.checkout.deliveryNotes}
                  </span>
                  <textarea
                    rows={2}
                    {...register('notes')}
                    className={inputClass}
                  />
                </label>
              </section>

              {shippingEnabled && enabledShippingMethods.length > 0 ? (
                <section className="flex flex-col gap-3 pt-4 border-t border-[var(--sf-border)]">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[var(--sf-text-muted)]" />
                    <h2 className="text-[16px] font-semibold">
                      {tr(locale, 'Çatdırılma Üsulu', 'Shipping Method', 'Способ доставки')}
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
                          className={`p-3.5 rounded-[var(--sf-radius-control)] border flex items-center justify-between gap-3 text-left transition-colors ${
                            isSelected
                              ? 'border-[var(--sf-primary)] bg-[var(--sf-primary-soft)]'
                              : 'border-[var(--sf-border)] bg-[var(--sf-surface)] hover:border-[var(--sf-text-muted)]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[14px] font-semibold text-[var(--sf-text)]">
                                {method.name}
                              </span>
                              {method.estimatedDays ? (
                                <span className="sf-chip">
                                  {method.estimatedDays}
                                </span>
                              ) : null}
                            </div>
                            {method.description ? (
                              <p className="text-[12px] text-[var(--sf-text-muted)] mt-0.5">
                                {method.description}
                              </p>
                            ) : null}
                          </div>
                          <span className="text-[14px] font-semibold text-[var(--sf-text)] tabular-nums shrink-0">
                            {isFree
                              ? tr(locale, 'Pulsuz', 'Free', 'Бесплатно')
                              : formatCurrency(method.price, currency)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              <section className="flex flex-col gap-3 pt-4 border-t border-[var(--sf-border)]">
                <h2 className="text-[16px] font-semibold">
                  {t.checkout.paymentMethod}
                </h2>

                {(paymentOptions?.cashOnDeliveryEnabled ?? true) ? (
                  <button
                    type="button"
                    onClick={() => setValue('paymentMethod', PaymentMethod.CashOnDelivery)}
                    className={`p-3.5 rounded-[var(--sf-radius-control)] border flex items-center justify-between gap-3 text-left transition-colors ${
                      selectedPayment === PaymentMethod.CashOnDelivery
                        ? 'border-[var(--sf-primary)] bg-[var(--sf-primary-soft)]'
                        : 'border-[var(--sf-border)] bg-[var(--sf-surface)] hover:border-[var(--sf-text-muted)]'
                    }`}
                  >
                    <span className="text-[14px] font-semibold text-[var(--sf-text)]">
                      {t.statuses.cashOnDelivery}
                    </span>
                    <span className="text-[12px] text-[var(--sf-text-muted)]">
                      {t.checkout.cashDesc}
                    </span>
                  </button>
                ) : null}

                {(paymentOptions?.manualTransferEnabled ?? true) ? (
                  <button
                    type="button"
                    onClick={() => setValue('paymentMethod', PaymentMethod.ManualTransfer)}
                    className={`p-3.5 rounded-[var(--sf-radius-control)] border flex items-center justify-between gap-3 text-left transition-colors ${
                      selectedPayment === PaymentMethod.ManualTransfer
                        ? 'border-[var(--sf-primary)] bg-[var(--sf-primary-soft)]'
                        : 'border-[var(--sf-border)] bg-[var(--sf-surface)] hover:border-[var(--sf-text-muted)]'
                    }`}
                  >
                    <span className="text-[14px] font-semibold text-[var(--sf-text)]">
                      {t.statuses.manualTransfer}
                    </span>
                    <span className="text-[12px] text-[var(--sf-text-muted)]">
                      {t.checkout.transferDesc}
                    </span>
                  </button>
                ) : null}

                {(paymentOptions?.onlineCardEnabled ?? false) ? (
                  <button
                    type="button"
                    onClick={() => setValue('paymentMethod', PaymentMethod.OnlineCard)}
                    className={`p-3.5 rounded-[var(--sf-radius-control)] border flex items-center justify-between gap-3 text-left transition-colors ${
                      selectedPayment === PaymentMethod.OnlineCard
                        ? 'border-[var(--sf-primary)] bg-[var(--sf-primary-soft)]'
                        : 'border-[var(--sf-border)] bg-[var(--sf-surface)] hover:border-[var(--sf-text-muted)]'
                    }`}
                  >
                    <span className="text-[14px] font-semibold text-[var(--sf-text)] flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      {tr(locale, 'Karta birbaşa köçürmə', 'Direct Card Transfer', 'Прямой перевод на карту')}
                    </span>
                    <span className="text-[12px] text-[var(--sf-text-muted)]">
                      {tr(locale, 'Mağaza kartına köçürmə', 'Transfer to store card', 'Перевод на карту магазина')}
                    </span>
                  </button>
                ) : null}

                {(selectedPayment === PaymentMethod.ManualTransfer ||
                  selectedPayment === PaymentMethod.OnlineCard) ? (
                  <div className="p-4 rounded-[var(--sf-radius-control)] border border-[var(--sf-primary)] bg-[var(--sf-primary-soft)] flex flex-col gap-3">
                    <div className="text-[13px] font-semibold text-[var(--sf-text)] flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[var(--sf-primary)]" />
                      <span>
                        {tr(locale, 'Ödəniş ediləcək kart', 'Card to Transfer Payment To', 'Карта для перевода оплаты')}
                      </span>
                    </div>

                    {paymentCards.length > 0 ? (
                      <div
                        role="radiogroup"
                        aria-label={tr(locale, 'Ödəniş ediləcək kart', 'Card to Transfer Payment To', 'Карта для перевода оплаты')}
                        className="flex flex-col gap-2"
                      >
                        {paymentCards.map((card) => {
                          const isSelected = card.id === selectedCardId;
                          return (
                            <div
                              key={card.id}
                              role="radio"
                              aria-checked={isSelected}
                              tabIndex={0}
                              onClick={() => setSelectedCardId(card.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedCardId(card.id);
                                }
                              }}
                              className={`p-3 rounded-[var(--sf-radius-control)] border bg-[var(--sf-surface)] flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sf-primary)] ${
                                isSelected ? 'border-[var(--sf-primary)]' : 'border-[var(--sf-border)]'
                              }`}
                            >
                              <div className="flex flex-col gap-0.5 min-w-0">
                                <span className="text-[12px] font-semibold text-[var(--sf-text-muted)]">
                                  {card.bankName} · {card.cardHolderName}
                                </span>
                                <span className="text-[15px] font-bold tracking-wider text-[var(--sf-text)] tabular-nums">
                                  {card.cardNumber}
                                </span>
                                {card.iban ? (
                                  <span className="text-[11px] text-[var(--sf-text-muted)] break-all">
                                    IBAN: {card.iban}
                                  </span>
                                ) : null}
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void navigator.clipboard.writeText(card.cardNumber);
                                  toast.success(
                                    tr(locale, 'Kart nömrəsi kopyalandı.', 'Card number copied.', 'Номер карты скопирован.'),
                                  );
                                }}
                                className="sf-btn sf-btn--outline shrink-0 flex items-center gap-1.5"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>{tr(locale, 'Kopyala', 'Copy', 'Копировать')}</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[12px] text-[var(--sf-text-muted)] m-0">
                        {tr(
                          locale,
                          'Mağaza hələ kart nömrəsi əlavə etməyib. Sifariş təsdiqləndikdən sonra ödəniş məlumatları sizə göndəriləcək.',
                          'No card number configured yet. Payment details will be shared after confirmation.',
                          'Номер карты ещё не указан. Реквизиты будут отправлены после подтверждения.',
                        )}
                      </p>
                    )}

                    {paymentOptions?.paymentInstructions ? (
                      <p className="text-[12px] text-[var(--sf-text-muted)] m-0">
                        {paymentOptions.paymentInstructions}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </section>
            </div>

            <aside className="lg:col-span-5 sf-card p-6 gap-4 lg:sticky lg:top-24">
              <h2 className="text-[18px] font-bold pb-3 border-b border-[var(--sf-border)]">
                {t.checkout.orderSummary}
              </h2>

              <div className="flex flex-col gap-2.5">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[14px] text-[var(--sf-text)] truncate">
                        {item.productTitleSnapshot} × {item.quantity}
                      </span>
                      {item.variantNameSnapshot ? (
                        <span className="sf-chip shrink-0">
                          {item.variantNameSnapshot}
                        </span>
                      ) : null}
                    </div>
                    <span className="text-[14px] font-medium text-[var(--sf-text)] tabular-nums shrink-0">
                      {formatCurrency(item.lineTotal, item.currency)}
                    </span>
                  </div>
                ))}
              </div>

              {couponsEnabled && items.length > 0 ? (
                <div className="pt-3 border-t border-[var(--sf-border)] flex flex-col gap-2">
                  <label className="text-[12px] font-semibold flex items-center gap-1.5 text-[var(--sf-text)]">
                    <TicketPercent className="w-3.5 h-3.5 text-[var(--sf-text-muted)]" />
                    <span>{tr(locale, 'Promo Kod', 'Promo Code', 'Промокод')}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={promoCodeInput}
                      onChange={(e) => {
                        setPromoCodeInput(e.target.value.toUpperCase());
                        if (promoError) setPromoError(null);
                      }}
                      placeholder={tr(locale, 'Məs: WELCOME15', 'e.g. WELCOME15', 'Напр.: WELCOME15')}
                      className="flex-1 min-w-0 h-[42px] px-3 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[13px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)] uppercase tracking-wider focus:border-[var(--sf-primary)] focus:outline-none"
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
                      className="sf-btn sf-btn--outline shrink-0"
                    >
                      {validateCouponMutation.isPending
                        ? '...'
                        : tr(locale, 'Tətbiq Et', 'Apply', 'Применить')}
                    </button>
                  </div>
                  {appliedCoupon ? (
                    <div className="px-3 py-2 rounded-[var(--sf-radius-control)] border border-[var(--sf-primary)] bg-[var(--sf-primary-soft)] flex items-center justify-between gap-2 text-[var(--sf-text)]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-[var(--sf-primary)] shrink-0" />
                        <span className="text-[12px] font-semibold truncate tabular-nums">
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
                        aria-label={tr(locale, 'Kuponu sil', 'Remove coupon', 'Удалить купон')}
                        className="p-0.5 text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : null}
                  {promoError ? (
                    <p className="text-[12px] font-medium text-rose-600 whitespace-pre-line">
                      {promoError}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="pt-3 border-t border-[var(--sf-border)] flex flex-col gap-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[var(--sf-text-muted)]">
                    {tr(locale, 'Ara cəm', 'Subtotal', 'Подытог')}
                  </span>
                  <span className="text-[var(--sf-text)] tabular-nums">
                    {formatCurrency(subtotal, currency)}
                  </span>
                </div>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[var(--sf-text-muted)]">
                      {tr(
                        locale,
                        `Kupon endirimi (${appliedCoupon.code})`,
                        `Promo discount (${appliedCoupon.code})`,
                        `Скидка по купону (${appliedCoupon.code})`,
                      )}
                    </span>
                    <span className="text-[var(--sf-primary)] font-semibold tabular-nums">
                      -{formatCurrency(discountAmount, currency)}
                    </span>
                  </div>
                ) : bestCampaign ? (
                  <div className="flex items-center justify-between text-[13px] gap-2">
                    <span className="text-[var(--sf-text-muted)] inline-flex items-center gap-1.5 min-w-0 truncate">
                      <Flame className="w-3.5 h-3.5 text-[var(--sf-primary)] shrink-0" aria-hidden />
                      <span className="truncate">
                        {tr(
                          locale,
                          `Kampaniya endirimi (${bestCampaign.campaign.name})`,
                          `Campaign discount (${bestCampaign.campaign.name})`,
                          `Скидка по акции (${bestCampaign.campaign.name})`,
                        )}
                      </span>
                    </span>
                    <span className="text-[var(--sf-primary)] font-semibold tabular-nums shrink-0">
                      -{formatCurrency(bestCampaign.discountAmount, currency)}
                    </span>
                  </div>
                ) : null}
                {shippingEnabled && selectedShipping ? (
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[var(--sf-text-muted)] truncate pr-2">
                      {tr(locale, 'Çatdırılma', 'Shipping', 'Доставка')} ({selectedShipping.name})
                    </span>
                    <span className="text-[var(--sf-text)] tabular-nums shrink-0">
                      {shippingFee === 0
                        ? tr(locale, 'Pulsuz', 'Free', 'Бесплатно')
                        : formatCurrency(shippingFee, currency)}
                    </span>
                  </div>
                ) : null}
                <div className="pt-2.5 border-t border-[var(--sf-border)] flex items-center justify-between">
                  <span className="text-[15px] font-semibold">
                    {tr(locale, 'Yekun Məbləğ', t.cart.total, 'Итого')}
                  </span>
                  <span className="text-[20px] font-bold tabular-nums">
                    {formatCurrency(finalTotal, currency)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={items.length === 0 || checkoutMutation.isPending}
                className="sf-btn sf-btn--primary sf-btn--block sf-btn--lg mt-1"
              >
                {checkoutMutation.isPending
                  ? t.checkout.placingOrder
                  : `${t.checkout.completeOrderPrefix} ${formatCurrency(
                      finalTotal,
                      currency,
                    )}`}
              </button>

              <div className="pt-3 border-t border-[var(--sf-border)] grid grid-cols-3 gap-2">
                <div className="flex flex-col items-center text-center gap-1">
                  <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  <span className="text-[11px] font-medium text-[var(--sf-text-muted)] leading-tight">
                    {tr(locale, 'Təhlükəsiz sifariş', 'Secure checkout', 'Безопасная оплата')}
                  </span>
                </div>
                <div className="flex flex-col items-center text-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  <span className="text-[11px] font-medium text-[var(--sf-text-muted)] leading-tight">
                    {tr(locale, 'Alıcı qoruması', 'Buyer protection', 'Защита покупателя')}
                  </span>
                </div>
                <div className="flex flex-col items-center text-center gap-1">
                  <RotateCcw className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  <span className="text-[11px] font-medium text-[var(--sf-text-muted)] leading-tight">
                    {tr(locale, 'Asan qaytarma', 'Easy returns', 'Лёгкий возврат')}
                  </span>
                </div>
              </div>
            </aside>
          </form>
          </div>
        )}
      </main>

      <footer className="sf-footer w-full">
        <span>{storeName}</span>
        <span>{tr(locale, 'HPS Ticarət Platforması', 'Powered by HPS', 'На платформе HPS')}</span>
      </footer>
    </div>
  );
}
