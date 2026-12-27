import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { paymentsApi } from '@/api/paymentsApi';
import { PaymentCardsManager } from '@/components/payments/PaymentCardsManager';
import { Button } from '@/components/ui/Button';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';

export function SuperAdminPaymentsPage() {
  const { locale } = useTranslation();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const [provider, setProvider] = useState('CardTransfer');
  const [commissionPercent, setCommissionPercent] = useState(0);
  const [isSandboxMode, setIsSandboxMode] = useState(true);
  const [merchantId, setMerchantId] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [defaultInstructions, setDefaultInstructions] = useState('');

  const configQuery = useQuery({
    queryKey: ['superadmin', 'payments', 'config'],
    queryFn: paymentsApi.getPlatformConfig,
  });

  const cardsQuery = useQuery({
    queryKey: ['superadmin', 'payments', 'cards'],
    queryFn: paymentsApi.getPlatformCards,
  });

  const txQuery = useQuery({
    queryKey: ['superadmin', 'payments', 'transactions', page],
    queryFn: () => paymentsApi.getPlatformTransactions(page, 15),
  });

  useEffect(() => {
    if (configQuery.data) {
      setProvider(configQuery.data.provider);
      setCommissionPercent(configQuery.data.commissionPercent);
      setIsSandboxMode(configQuery.data.isSandboxMode);
      setMerchantId(configQuery.data.merchantId ?? '');
      setDefaultInstructions(configQuery.data.defaultInstructions ?? '');
    }
  }, [configQuery.data]);

  const saveConfigMutation = useMutation({
    mutationFn: () =>
      paymentsApi.updatePlatformConfig({
        provider,
        commissionPercent,
        isSandboxMode,
        merchantId: merchantId.trim() || null,
        apiKey: apiKey.trim() || null,
        secretKey: secretKey.trim() || null,
        webhookSecret: webhookSecret.trim() || null,
        defaultInstructions: defaultInstructions.trim() || null,
      }),
    onSuccess: () => {
      toast.success(tr(locale, 'Platforma ödəniş ayarları yadda saxlandı.', 'Platform payment settings saved.', 'Настройки оплаты сохранены.'));
      setApiKey('');
      setSecretKey('');
      setWebhookSecret('');
      void queryClient.invalidateQueries({ queryKey: ['superadmin', 'payments'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const txData = txQuery.data;
  const totalPages = txData ? Math.max(1, Math.ceil(txData.totalCount / txData.pageSize)) : 1;

  return (
    <>
      <div className="sa-header">
        <div>
          <h1>{tr(locale, 'Ödənişlər və Kart Konfiqurasiyası', 'Payments & Card Configuration', 'Платежи и конфигурация карт')}</h1>
          <p>
            {tr(
              locale,
              'Platforma ödəniş kartları, gələcək bank API açarları və bütün tranzaksiyalar.',
              'Platform receiving cards, future gateway API credentials, and all transactions.',
              'Карты платформы, будущие API-ключи банков и все транзакции.',
            )}
          </p>
        </div>
      </div>

      <div className="sa-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>
          {tr(locale, 'Şlüz və Komissiya Ayarları', 'Gateway & Commission Settings', 'Настройки шлюза и комиссии')}
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
            {tr(locale, 'Aktiv Rejim / Provayder', 'Active Provider', 'Активный провайдер')}
            <select className="sa-select" value={provider} onChange={(e) => setProvider(e.target.value)}>
              <option value="CardTransfer">{tr(locale, 'Karta birbaşa köçürmə (Manual)', 'Direct Card Transfer (Manual)', 'Прямой перевод на карту (вручную)')}</option>
              <option value="Sandbox">Sandbox (Test 3DS)</option>
              <option value="KapitalBank">Kapital Bank (API)</option>
              <option value="Epoint">Epoint.az (API)</option>
              <option value="Stripe">Stripe (API)</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
            {tr(locale, 'Platforma komissiyası (%)', 'Platform Commission (%)', 'Комиссия платформы (%)')}
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              className="sa-input"
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(Number(e.target.value))}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
            Merchant ID
            <input
              name="hps-platform-merchant-id"
              autoComplete="off"
              className="sa-input"
              value={merchantId}
              onChange={(e) => setMerchantId(e.target.value)}
              placeholder={tr(locale, 'VÖEN / API aldıqdan sonra...', 'Optional until API issued...', 'После получения API...')}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
            <span>
              API Key {configQuery.data?.hasApiKey ? <span className="sa-pill sa-pill--green">saved</span> : null}
            </span>
            <input
              name="hps-platform-api-key"
              type="password"
              autoComplete="new-password"
              className="sa-input"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="••••••••"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
            <span>
              Secret Key {configQuery.data?.hasSecretKey ? <span className="sa-pill sa-pill--green">saved</span> : null}
            </span>
            <input
              name="hps-platform-secret-key"
              type="password"
              autoComplete="new-password"
              className="sa-input"
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              placeholder="••••••••"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
            <span>
              Webhook Secret {configQuery.data?.hasWebhookSecret ? <span className="sa-pill sa-pill--green">saved</span> : null}
            </span>
            <input
              name="hps-platform-webhook-secret"
              type="password"
              autoComplete="new-password"
              className="sa-input"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              placeholder="••••••••"
            />
          </label>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
          {tr(locale, 'Standart ödəniş təlimatı', 'Default Payment Instructions', 'Стандартная инструкция оплаты')}
          <textarea
            className="sa-textarea"
            value={defaultInstructions}
            onChange={(e) => setDefaultInstructions(e.target.value)}
            placeholder={tr(locale, 'Ödənişi yuxarıdakı karta köçürüb qeyd hissəsində sifariş nömrəsini yazın.', 'Transfer to the card above and include order number in notes.', 'Переведите на карту выше и укажите номер заказа.')}
          />
        </label>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={isSandboxMode}
              onChange={(e) => setIsSandboxMode(e.target.checked)}
            />
            {tr(locale, 'Test (Sandbox) rejimi aktivdir', 'Sandbox mode enabled', 'Тестовый режим (Sandbox)')}
          </label>
          <Button variant="primary" disabled={saveConfigMutation.isPending} onClick={() => saveConfigMutation.mutate()}>
            {tr(locale, 'Ayarları yadda saxla', 'Save Settings', 'Сохранить настройки')}
          </Button>
        </div>
      </div>

      <PaymentCardsManager
        title={tr(locale, 'Platforma Qəbul Kartları', 'Platform Receiving Cards', 'Карты платформы')}
        subtitle={tr(
          locale,
          'Mağazanın öz kartı əlavə edilmədikdə bu kart avtomatik olaraq checkout-da göstərilir.',
          'Used as fallback receiving card when a store has not added its own card.',
          'Используется по умолчанию, если магазин не добавил свою карту.',
        )}
        cards={cardsQuery.data ?? []}
        isLoading={cardsQuery.isLoading}
        onCreate={async (payload) => {
          try {
            await paymentsApi.createPlatformCard(payload);
            toast.success(tr(locale, 'Kart əlavə edildi.', 'Card added.', 'Карта добавлена.'));
            await queryClient.invalidateQueries({ queryKey: ['superadmin', 'payments', 'cards'] });
          } catch (err) {
            toast.error(extractProblemMessage(err));
            throw err;
          }
        }}
        onUpdate={async (cardId, payload) => {
          try {
            await paymentsApi.updatePlatformCard(cardId, payload);
            toast.success(tr(locale, 'Kart yeniləndi.', 'Card updated.', 'Карта обновлена.'));
            await queryClient.invalidateQueries({ queryKey: ['superadmin', 'payments', 'cards'] });
          } catch (err) {
            toast.error(extractProblemMessage(err));
            throw err;
          }
        }}
        onDelete={async (cardId) => {
          try {
            await paymentsApi.deletePlatformCard(cardId);
            toast.success(tr(locale, 'Kart silindi.', 'Card deleted.', 'Карта удалена.'));
            await queryClient.invalidateQueries({ queryKey: ['superadmin', 'payments', 'cards'] });
          } catch (err) {
            toast.error(extractProblemMessage(err));
          }
        }}
        onSetDefault={async (cardId) => {
          try {
            await paymentsApi.setDefaultPlatformCard(cardId);
            toast.success(tr(locale, 'Əsas kart yeniləndi.', 'Default card updated.', 'Основная карта обновлена.'));
            await queryClient.invalidateQueries({ queryKey: ['superadmin', 'payments', 'cards'] });
          } catch (err) {
            toast.error(extractProblemMessage(err));
          }
        }}
      />

      {txData ? (
        <>
          <div className="sa-kpi-grid">
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Ümumi Ödənişlər', 'Total Gross', 'Общая сумма')}</div>
              <div className="sa-kpi__value">{txData.summary.totalGross.toLocaleString()} {txData.summary.currency}</div>
              <div className="sa-kpi__meta">{txData.summary.totalCount} {tr(locale, 'tranzaksiya', 'transactions', 'транзакций')}</div>
            </div>
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Platforma Komissiyası', 'Platform Fees', 'Комиссия')}</div>
              <div className="sa-kpi__value">{txData.summary.totalPlatformFees.toLocaleString()} {txData.summary.currency}</div>
            </div>
            <div className="sa-card">
              <div className="sa-kpi__label">{tr(locale, 'Mağazalara Xalis', 'Merchant Net', 'Магазинам (нетто)')}</div>
              <div className="sa-kpi__value">{txData.summary.totalMerchantNet.toLocaleString()} {txData.summary.currency}</div>
              <div className="sa-kpi__meta">{txData.summary.paidCount} paid · {txData.summary.pendingCount} pending</div>
            </div>
          </div>

          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>{tr(locale, 'Sifariş #', 'Order #', 'Заказ #')}</th>
                  <th>{tr(locale, 'Hədəf Kart', 'Destination Card', 'Карта получателя')}</th>
                  <th>{tr(locale, 'Ümumi', 'Gross', 'Сумма')}</th>
                  <th>{tr(locale, 'Komissiya', 'Fee', 'Комиссия')}</th>
                  <th>{tr(locale, 'Xalis', 'Net', 'Нетто')}</th>
                  <th>Status</th>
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
                    <td>{tx.grossAmount.toLocaleString()} {tx.currency}</td>
                    <td>{tx.platformFeeAmount.toLocaleString()} {tx.currency}</td>
                    <td>{tx.merchantNetAmount.toLocaleString()} {tx.currency}</td>
                    <td>
                      <span className={`sa-pill ${tx.status === 'Paid' ? 'sa-pill--green' : 'sa-pill--amber'}`}>
                        {tx.status}
                      </span>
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
      ) : null}
    </>
  );
}
