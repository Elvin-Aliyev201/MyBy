import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { ordersApi } from '@/api/ordersApi';
import { useTranslation } from '@/i18n/useTranslation';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { extractProblemMessage, formatCurrency } from '@/lib/format';
import { PaymentMethod, type PaymentMethodValue } from '@/types/api';

export function StorefrontCheckoutPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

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

  const cartQuery = useQuery({
    queryKey: ['cart', slug],
    queryFn: () => ordersApi.getCart(slug!),
    enabled: Boolean(slug),
  });

  const {
    register,
    watch,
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

  const checkoutMutation = useMutation({
    mutationFn: (values: CheckoutValues) =>
      ordersApi.checkout(slug!, {
        customerName: values.customerName,
        customerPhone: values.customerPhone,
        customerEmail: values.customerEmail || null,
        shippingAddress: values.shippingAddress,
        notes: values.notes || null,
        paymentMethod: values.paymentMethod as PaymentMethodValue,
      }),
    onSuccess: (order) => {
      toast.success(`${order.orderNumber} ${t.checkout.orderPlacedToast}`);
      queryClient.invalidateQueries({ queryKey: ['cart', slug] });
      navigate(
        `/s/${slug}/orders/${encodeURIComponent(order.orderNumber)}?phone=${encodeURIComponent(
          order.customerPhone,
        )}`,
      );
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const cart = cartQuery.data;
  const items = cart?.items ?? [];
  const currency = cart?.currency ?? items[0]?.currency ?? 'AZN';
  const selectedPayment = watch('paymentMethod');

  return (
    <div className="min-h-screen flex flex-col bg-surface-container-low text-on-surface">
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

      <main className="flex-1 max-w-5xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit((values) => checkoutMutation.mutate(values))}
          className="lg:col-span-7 bg-surface border border-outline rounded-xl p-6 flex flex-col gap-6"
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
                  className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] focus:border-primary focus:outline-none"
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
                  className="px-3 py-2 bg-surface border border-outline rounded-sm font-mono text-[13px] focus:border-primary focus:outline-none"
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
                className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] focus:border-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">
                {t.checkout.deliveryAddress}
              </span>
              <input
                type="text"
                placeholder="28 May küç., mən. 14, Bakı"
                {...register('shippingAddress')}
                className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] focus:border-primary focus:outline-none"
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
                className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
          </section>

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
            className="w-full py-3 px-6 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-40"
          >
            {checkoutMutation.isPending
              ? t.checkout.placingOrder
              : `${t.checkout.completeOrderPrefix} ${formatCurrency(
                  cart?.totalAmount ?? 0,
                  currency,
                )}`}
          </button>
        </form>

        <aside className="lg:col-span-5 bg-surface border border-outline rounded-xl p-6 flex flex-col gap-4 sticky top-24">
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
                  <span className="font-body text-[13px] text-on-surface truncate">
                    {item.productTitleSnapshot} × {item.quantity}
                  </span>
                  <span className="font-mono text-[13px] text-on-surface tabular-nums shrink-0">
                    {formatCurrency(item.lineTotal, item.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-outline flex items-center justify-between">
            <span className="font-title text-[15px] font-semibold">{t.cart.total}</span>
            <span className="font-mono text-[18px] font-semibold tabular-nums">
              {formatCurrency(cart?.totalAmount ?? 0, currency)}
            </span>
          </div>
        </aside>
      </main>
    </div>
  );
}
