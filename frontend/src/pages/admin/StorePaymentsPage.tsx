import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { paymentsApi } from '@/api/paymentsApi';
import { PaymentCardsManager } from '@/components/payments/PaymentCardsManager';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';
import { TENANT_PERMISSIONS } from '@/types/api';

export function StorePaymentsPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const { locale } = useTranslation();
  const queryClient = useQueryClient();
  const { isOwner, can, isLoading: accessLoading } = useTenantAccess(tenantId);
  const canManage = isOwner || can(TENANT_PERMISSIONS.PaymentsManage);
  const [page, setPage] = useState(1);

  const [codEnabled, setCodEnabled] = useState(true);
  const [transferEnabled, setTransferEnabled] = useState(true);
  const [onlineCardEnabled, setOnlineCardEnabled] = useState(true);
  const [customMerchantId, setCustomMerchantId] = useState('');
  const [customApiKey, setCustomApiKey] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');

  const configQuery = useQuery({
    queryKey: ['payments', tenantId, 'config'],
    queryFn: () => paymentsApi.getMerchantConfig(tenantId!),
    enabled: Boolean(tenantId),
  });

  const cardsQuery = useQuery({
    queryKey: ['payments', tenantId, 'cards'],
    queryFn: () => paymentsApi.getMerchantCards(tenantId!),
    enabled: Boolean(tenantId),
  });

  const txQuery = useQuery({
    queryKey: ['payments', tenantId, 'transactions', page],
    queryFn: () => paymentsApi.getMerchantTransactions(tenantId!, page, 15),
    enabled: Boolean(tenantId),
  });

  useEffect(() => {
    if (configQuery.data) {
      setCodEnabled(configQuery.data.cashOnDeliveryEnabled);
      setTransferEnabled(configQuery.data.manualTransferEnabled);
      setOnlineCardEnabled(configQuery.data.onlineCardEnabled);
      setCustomMerchantId(configQuery.data.customMerchantId ?? '');
      setPaymentInstructions(configQuery.data.paymentInstructions ?? '');
    }
  }, [configQuery.data]);

  const saveConfigMutation = useMutation({
    mutationFn: () =>
      paymentsApi.updateMerchantConfig(tenantId!, {
        cashOnDeliveryEnabled: codEnabled,
        manualTransferEnabled: transferEnabled,
        onlineCardEnabled,
        customMerchantId: customMerchantId.trim() || null,
        customApiKey: customApiKey.trim() || null,
        paymentInstructions: paymentInstructions.trim() || null,
      }),
    onSuccess: () => {
      toast.success(tr(locale, 'Ödəniş ayarları yadda saxlandı.', 'Payment settings saved.', 'Настройки оплаты сохранены.'));
      setCustomApiKey('');
      void queryClient.invalidateQueries({ queryKey: ['payments', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const markPaidMutation = useMutation({
    mutationFn: (transactionId: string) => paymentsApi.markMerchantTransactionPaid(tenantId!, transactionId),
    onSuccess: () => {
      toast.success(tr(locale, 'Ödəniş təsdiqləndi.', 'Payment marked as paid.', 'Оплата подтверждена.'));
      void queryClient.invalidateQueries({ queryKey: ['payments', tenantId, 'transactions'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  if (!tenantId) return null;

  const txData = txQuery.data;
  const totalPages = txData ? Math.max(1, Math.ceil(txData.totalCount / txData.pageSize)) : 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: '20px 24px 96px' }}>
      <div className="sa-header">
        <div>
          <h1>{tr(locale, 'Ödənişlər və Kartlar', 'Payments & Cards', 'Платежи и карты')}</h1>
          <p>
            {tr(
              locale,
              'Müştərilərin ödəniş edəcəyi kartları və aktiv ödəniş üsullarını idarə edin.',
              'Manage receiving bank cards and active checkout payment methods.',
              'Управляйте картами для получения оплаты и способами оплаты.',
            )}
          </p>
        </div>
      </div>

      {!accessLoading && !canManage ? (
        <div
          className="sa-card"
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            color: '#92400e',
            fontSize: 13,
          }}
        >
          {tr(
            locale,
            'Yalnız oxuma rejimi: ödəniş ayarlarını və kartları dəyişmək üçün icazəniz yoxdur.',
            'Read-only mode: you do not have permission to manage payment settings or cards.',
            'Режим только для чтения: у вас нет прав на изменение настроек оплаты и карт.',
          )}
        </div>
      ) : null}

      {cardsQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Kartlar yüklənmədi',
            'Failed to load payment cards',
            'Не удалось загрузить карты',
          )}
          description={extractProblemMessage(cardsQuery.error)}
          retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
          onRetry={() => void cardsQuery.refetch()}
        />
      ) : (
        <PaymentCardsManager
          title={tr(locale, 'Mağazanın Qəbul Kartları', 'Store Receiving Cards', 'Карты магазина')}
          subtitle={tr(
            locale,
            'Müştəri səbətdən ödənişə keçdikdə seçilmiş əsas kart nömrəsi ekranda göstəriləcək.',
            'The default active card number will be displayed to customers at checkout.',
            'Номер основной карты будет показан покупателям при оформлении заказа.',
          )}
          cards={cardsQuery.data ?? []}
          isLoading={cardsQuery.isLoading}
          readOnly={!canManage}
          onCreate={async (payload) => {
            if (!canManage) return;
            try {
              await paymentsApi.createMerchantCard(tenantId, payload);
              toast.success(tr(locale, 'Kart əlavə edildi.', 'Card added.', 'Карта добавлена.'));
              await queryClient.invalidateQueries({ queryKey: ['payments', tenantId, 'cards'] });
            } catch (err) {
              toast.error(extractProblemMessage(err));
              throw err;
            }
          }}
          onUpdate={async (cardId, payload) => {
            if (!canManage) return;
            try {
              await paymentsApi.updateMerchantCard(tenantId, cardId, payload);
              toast.success(tr(locale, 'Kart yeniləndi.', 'Card updated.', 'Карта обновлена.'));
              await queryClient.invalidateQueries({ queryKey: ['payments', tenantId, 'cards'] });
            } catch (err) {
              toast.error(extractProblemMessage(err));
              throw err;
            }
          }}
          onDelete={async (cardId) => {
            if (!canManage) return;
            try {
              await paymentsApi.deleteMerchantCard(tenantId, cardId);
              toast.success(tr(locale, 'Kart silindi.', 'Card deleted.', 'Карта удалена.'));
              await queryClient.invalidateQueries({ queryKey: ['payments', tenantId, 'cards'] });
            } catch (err) {
              toast.error(extractProblemMessage(err));
            }
          }}
          onSetDefault={async (cardId) => {
            if (!canManage) return;
            try {
              await paymentsApi.setDefaultMerchantCard(tenantId, cardId);
              toast.success(tr(locale, 'Əsas kart seçildi.', 'Default card updated.', 'Основная карта обновлена.'));
              await queryClient.invalidateQueries({ queryKey: ['payments', tenantId, 'cards'] });
            } catch (err) {
              toast.error(extractProblemMessage(err));
            }
          }}
        />
      )}

      <div className="sa-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>
          {tr(locale, 'Ödəniş Üsulları və Gələcək Bank API', 'Payment Methods & Future Bank API', 'Способы оплаты и API банка')}
        </h2>
        {configQuery.isLoading ? (
          <div style={{ fontSize: 13, color: '#64748b' }}>
            {tr(locale, 'Ödəniş ayarları yüklənir...', 'Loading payment settings...', 'Загрузка настроек оплаты...')}
          </div>
        ) : configQuery.isError ? (
          <ErrorState
            title={tr(
              locale,
              'Ödəniş ayarları yüklənmədi',
              'Failed to load payment settings',
              'Не удалось загрузить настройки оплаты',
            )}
            description={extractProblemMessage(configQuery.error)}
            retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
            onRetry={() => void configQuery.refetch()}
          />
        ) : (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={codEnabled}
                  disabled={!canManage}
                  onChange={(e) => setCodEnabled(e.target.checked)}
                />
                {tr(locale, 'Çatdırılmada nağd', 'Cash on Delivery', 'Наличными при доставке')}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={transferEnabled}
                  disabled={!canManage}
                  onChange={(e) => setTransferEnabled(e.target.checked)}
                />
                {tr(locale, 'Karta köçürmə', 'Manual Card Transfer', 'Перевод на карту')}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={onlineCardEnabled}
                  disabled={!canManage}
                  onChange={(e) => setOnlineCardEnabled(e.target.checked)}
                />
                {tr(locale, 'Karta birbaşa köçürmə', 'Direct Card Transfer', 'Прямой перевод на карту')}
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
                {tr(locale, 'Öz Merchant ID (opsional)', 'Custom Merchant ID (optional)', 'Merchant ID (опционально)')}
                <input
                  name="hps-merchant-id"
                  autoComplete="off"
                  className="sa-input"
                  disabled={!canManage}
                  value={customMerchantId}
                  onChange={(e) => setCustomMerchantId(e.target.value)}
                  placeholder={tr(locale, 'Bank API aldıqda...', 'When you get bank API...', 'После получения API...')}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
                <span>
                  {tr(locale, 'Öz API Key (opsional)', 'Custom API Key (optional)', 'API Key (опционально)')}{' '}
                  {configQuery.data?.hasCustomApiKey ? (
                    <span className="sa-pill sa-pill--green">
                      {tr(locale, 'yadda saxlanılıb', 'saved', 'сохранено')}
                    </span>
                  ) : null}
                </span>
                <input
                  name="hps-merchant-api-key"
                  type="password"
                  autoComplete="new-password"
                  className="sa-input"
                  disabled={!canManage}
                  value={customApiKey}
                  onChange={(e) => setCustomApiKey(e.target.value)}
                  placeholder="••••••••"
                />
              </label>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              {tr(locale, 'Müştəri üçün ödəniş təlimatı', 'Customer Payment Instructions', 'Инструкция для покупателя')}
              <textarea
                className="sa-textarea"
                disabled={!canManage}
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
                placeholder={tr(
                  locale,
                  'Məbləği kart nömrəsinə köçürdükdən sonra sifarişiniz təsdiqlənəcək.',
                  'Your order will be confirmed after transfer to the card above.',
                  'Заказ будет подтверждён после перевода на указанную карту.',
                )}
              />
            </label>
          </>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="primary"
            disabled={
              !canManage ||
              configQuery.isLoading ||
              configQuery.isError ||
              saveConfigMutation.isPending
            }
            onClick={() => saveConfigMutation.mutate()}
          >
            {tr(locale, 'Yadda saxla', 'Save', 'Сохранить')}
          </Button>
        </div>
      </div>

      {txQuery.isLoading ? (
        <div className="sa-card" style={{ fontSize: 13, color: '#64748b' }}>
          {tr(locale, 'Əməliyyatlar yüklənir...', 'Loading transactions...', 'Загрузка транзакций...')}
        </div>
      ) : txQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Əməliyyatlar yüklənmədi',
            'Failed to load transactions',
            'Не удалось загрузить транзакции',
          )}
          description={extractProblemMessage(txQuery.error)}
          retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
          onRetry={() => void txQuery.refetch()}
        />
      ) : txData ? (
        <>
          <div className="sa-kpi-grid">
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Ümumi Ödəniş', 'Gross Payments', 'Общая сумма')}</div>
              <div className="sa-kpi__value">{txData.summary.totalGross.toLocaleString()} {txData.summary.currency}</div>
            </div>
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Karta Düşən Xalis', 'Net to Your Card', 'На вашу карту')}</div>
              <div className="sa-kpi__value">{txData.summary.totalMerchantNet.toLocaleString()} {txData.summary.currency}</div>
              <div className="sa-kpi__meta">
                {txData.summary.paidCount} {tr(locale, 'ödənilib', 'paid', 'оплачено')} ·{' '}
                {txData.summary.pendingCount} {tr(locale, 'gözləyir', 'pending', 'ожидает')}
              </div>
            </div>
          </div>

          {txData.items.length === 0 ? (
            <div
              className="sa-card"
              style={{ textAlign: 'center', padding: 28, fontSize: 13, color: '#64748b' }}
            >
              {tr(
                locale,
                'Hələ ödəniş əməliyyatı yoxdur.',
                'No payment transactions yet.',
                'Платёжных операций пока нет.',
              )}
            </div>
          ) : (
            <>
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead>
                    <tr>
                      <th>{tr(locale, 'Sifariş #', 'Order #', 'Заказ #')}</th>
                      <th>{tr(locale, 'Qəbul Kartı', 'Receiving Card', 'Карта')}</th>
                      <th>{tr(locale, 'Məbləğ', 'Amount', 'Сумма')}</th>
                      <th>{tr(locale, 'Status', 'Status', 'Статус')}</th>
                      <th>{tr(locale, 'Əməliyyat', 'Action', 'Действие')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txData.items.map((tx) => (
                      <tr key={tx.id}>
                        <td style={{ fontWeight: 600 }}>{tx.orderNumber}</td>
                        <td>
                          <div>{tx.destinationBankName ?? '—'}</div>
                          <div style={{ fontSize: 12, color: '#64748b', fontVariantNumeric: 'tabular-nums' }}>
                            {tx.destinationCardNumber ?? '—'}
                          </div>
                        </td>
                        <td>{tx.merchantNetAmount.toLocaleString()} {tx.currency}</td>
                        <td>
                          <span className={`sa-pill ${tx.status === 'Paid' ? 'sa-pill--green' : 'sa-pill--amber'}`}>
                            {tx.status === 'Paid'
                              ? tr(locale, 'Ödənilib', 'Paid', 'Оплачено')
                              : tr(locale, 'Gözləyir', 'Pending', 'Ожидает')}
                          </span>
                        </td>
                        <td>
                          {canManage && tx.status === 'Pending' ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              leadingIcon={<CheckCircle2 size={14} />}
                              disabled={markPaidMutation.isPending}
                              onClick={() => markPaidMutation.mutate(tx.id)}
                            >
                              {tr(locale, 'Ödənildi', 'Mark Paid', 'Оплачено')}
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="sa-pagination">
                <span>{tr(locale, 'Ümumi:', 'Total:', 'Всего:')} {txData.totalCount}</span>
                <div className="sa-actions">
                  <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    {tr(locale, 'Əvvəlki', 'Prev', 'Назад')}
                  </Button>
                  <span>{page} / {totalPages}</span>
                  <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    {tr(locale, 'Növbəti', 'Next', 'Далее')}
                  </Button>
                </div>
              </div>
            </>
          )}
        </>
      ) : null}
    </div>
  );
}
