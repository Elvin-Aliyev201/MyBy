import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Package, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { ordersApi } from '@/api/ordersApi';
import { Modal } from '@/components/ui/Modal';
import { extractProblemMessage, formatCurrency, resolveMediaUrl } from '@/lib/format';
import { generateUuid, safeGetItem, safeSetItem } from '@/lib/safeStorage';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { PaymentMethod } from '@/types/api';

interface OneClickOrderModalProps {
  open: boolean;
  onClose: () => void;
  slug: string;
  productId: string;
  productTitle: string;
  variantId?: string | null;
  variantName?: string | null;
  quantity: number;
  unitPrice: number;
  currency: string;
  imageUrl?: string | null;
}

export function OneClickOrderModal({
  open,
  onClose,
  slug,
  productId,
  productTitle,
  variantId,
  variantName,
  quantity,
  unitPrice,
  currency,
  imageUrl,
}: OneClickOrderModalProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { locale } = useTranslation();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressNote, setAddressNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFormError(null);
    }
  }, [open]);

  const orderMutation = useMutation({
    mutationFn: async () => {
      const trimmedName = customerName.trim();
      const trimmedPhone = customerPhone.trim();
      const trimmedNote = addressNote.trim();

      const storageKey = `hps_cart_session_${slug}`;
      const originalSession = safeGetItem(storageKey);
      const tempSession = `oneclick-${generateUuid()}`;
      safeSetItem(storageKey, tempSession);

      try {
        await ordersApi.addCartItem(slug, {
          productId,
          quantity,
          variantId: variantId ?? null,
        });

        const order = await ordersApi.checkout(slug, {
          customerName: trimmedName,
          customerPhone: trimmedPhone,
          customerEmail: null,
          shippingAddress:
            trimmedNote ||
            tr(
              locale,
              'Sürətli sifariş (ünvan zənglə dəqiqləşdiriləcək)',
              'Quick order (address to be confirmed by phone)',
              'Быстрый заказ (адрес уточняется по телефону)',
            ),
          notes: trimmedNote
            ? tr(
                locale,
                `1 kliklə sifariş · ${trimmedNote}`,
                `1-click order · ${trimmedNote}`,
                `Заказ в 1 клик · ${trimmedNote}`,
              )
            : tr(
                locale,
                '1 kliklə sifariş',
                '1-click order',
                'Заказ в 1 клик',
              ),
          paymentMethod: PaymentMethod.CashOnDelivery,
        });

        return { order, phone: trimmedPhone };
      } finally {
        if (originalSession !== null) {
          safeSetItem(storageKey, originalSession);
        } else {
          try {
            window.localStorage.removeItem(storageKey);
          } catch {
            /* ignore storage removal errors */
          }
        }
      }
    },
    onSuccess: ({ order, phone }) => {
      queryClient.invalidateQueries({ queryKey: ['cart', slug] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success(
        tr(
          locale,
          `Sifarişiniz qəbul edildi: #${order.orderNumber}`,
          `Order placed: #${order.orderNumber}`,
          `Заказ оформлен: #${order.orderNumber}`,
        ),
      );
      setCustomerName('');
      setCustomerPhone('');
      setAddressNote('');
      onClose();
      navigate(
        `/s/${slug}/orders/${encodeURIComponent(order.orderNumber)}?phone=${encodeURIComponent(phone)}`,
      );
    },
    onError: (err) => {
      const message = extractProblemMessage(err);
      setFormError(message);
      toast.error(message);
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!customerName.trim()) {
      setFormError(
        tr(
          locale,
          'Zəhmət olmasa adınızı daxil edin.',
          'Please enter your name.',
          'Пожалуйста, введите ваше имя.',
        ),
      );
      return;
    }
    if (!customerPhone.trim()) {
      setFormError(
        tr(
          locale,
          'Zəhmət olmasa telefon nömrənizi daxil edin.',
          'Please enter your phone number.',
          'Пожалуйста, введите номер телефона.',
        ),
      );
      return;
    }
    setFormError(null);
    orderMutation.mutate();
  }

  const total = unitPrice * quantity;
  const resolvedImage = imageUrl ? resolveMediaUrl(imageUrl) : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={
        <span className="inline-flex items-center gap-2">
          <Zap size={18} aria-hidden />
          {tr(locale, '1 kliklə sifariş', '1-Click Order', 'Заказ в 1 клик')}
        </span>
      }
      description={tr(
        locale,
        'Ad və telefon nömrənizi qeyd edin — menecerimiz qısa zamanda əlaqə saxlayacaq.',
        'Leave your name and phone number — our team will confirm your order shortly.',
        'Укажите имя и телефон — наш менеджер свяжется с вами для подтверждения.',
      )}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div
          className="flex items-center gap-3 p-3 rounded-[10px]"
          style={{
            border: '1px solid var(--sf-border, var(--border))',
            background: 'var(--sf-surface-muted, rgba(0,0,0,0.03))',
          }}
        >
          <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 flex items-center justify-center bg-white/60">
            {resolvedImage ? (
              <img
                src={resolvedImage}
                alt={productTitle}
                className="w-full h-full object-contain"
              />
            ) : (
              <Package size={22} aria-hidden style={{ opacity: 0.45 }} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold line-clamp-2">{productTitle}</p>
            {variantName ? (
              <p className="text-[12px] opacity-70 truncate">{variantName}</p>
            ) : null}
            <p className="text-[13px] font-bold tabular-nums mt-0.5">
              {quantity} × {formatCurrency(unitPrice, currency)} ={' '}
              {formatCurrency(total, currency)}
            </p>
          </div>
        </div>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>
            {tr(locale, 'Ad və Soyad', 'Full Name', 'Имя и фамилия')} *
          </span>
          <input
            type="text"
            required
            data-autofocus
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder={tr(locale, 'Məs: Əli Məmmədov', 'e.g. Alex Carter', 'Например: Али Мамедов')}
            className="input"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>
            {tr(locale, 'Telefon nömrəsi', 'Phone Number', 'Номер телефона')} *
          </span>
          <input
            type="tel"
            required
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="+994 50 000 00 00"
            className="input"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          <span>
            {tr(
              locale,
              'Ünvan və ya qeyd (istəyə bağlı)',
              'Address or note (optional)',
              'Адрес или комментарий (необязательно)',
            )}
          </span>
          <textarea
            rows={2}
            value={addressNote}
            onChange={(e) => setAddressNote(e.target.value)}
            placeholder={tr(
              locale,
              'Çatdırılma ünvanı və ya əlavə qeyd...',
              'Delivery address or extra note...',
              'Адрес доставки или комментарий...',
            )}
            className="input"
          />
        </label>

        {formError ? (
          <p className="text-[12px] font-medium text-red-600" role="alert">
            {formError}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            className="btn btn--outline"
            onClick={onClose}
            disabled={orderMutation.isPending}
          >
            {tr(locale, 'Ləğv et', 'Cancel', 'Отмена')}
          </button>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={orderMutation.isPending}
          >
            <Zap size={15} aria-hidden />
            <span>
              {orderMutation.isPending
                ? tr(locale, 'Göndərilir...', 'Placing order...', 'Оформление...')
                : tr(
                    locale,
                    'Sifarişi təsdiqlə (Qapıda ödəmə)',
                    'Confirm Order (Cash on Delivery)',
                    'Подтвердить заказ (Оплата при получении)',
                  )}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
