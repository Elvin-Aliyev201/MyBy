import { useState } from 'react';
import { Copy, CreditCard, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { PaymentCardDto, UpsertPaymentCardPayload } from '@/api/paymentsApi';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { tr, useTranslation } from '@/i18n/useTranslation';

interface PaymentCardsManagerProps {
  title: string;
  subtitle: string;
  cards: PaymentCardDto[];
  isLoading: boolean;
  readOnly?: boolean;
  onCreate: (payload: UpsertPaymentCardPayload) => Promise<void>;
  onUpdate: (cardId: string, payload: UpsertPaymentCardPayload) => Promise<void>;
  onDelete: (cardId: string) => Promise<void>;
  onSetDefault: (cardId: string) => Promise<void>;
}

const EMPTY_FORM: UpsertPaymentCardPayload = {
  bankName: '',
  cardHolderName: '',
  cardNumber: '',
  iban: '',
  currency: 'AZN',
  isDefault: false,
  isActive: true,
};

export function PaymentCardsManager({
  title,
  subtitle,
  cards,
  isLoading,
  readOnly = false,
  onCreate,
  onUpdate,
  onDelete,
  onSetDefault,
}: PaymentCardsManagerProps) {
  const { locale } = useTranslation();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentCardDto | null>(null);
  const [form, setForm] = useState<UpsertPaymentCardPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PaymentCardDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, isDefault: cards.length === 0 });
    setModalOpen(true);
  }

  function openEdit(card: PaymentCardDto) {
    setEditing(card);
    setForm({
      bankName: card.bankName,
      cardHolderName: card.cardHolderName,
      cardNumber: card.cardNumber,
      iban: card.iban ?? '',
      currency: card.currency,
      isDefault: card.isDefault,
      isActive: card.isActive,
    });
    setModalOpen(true);
  }

  async function handleSave() {
    const digits = form.cardNumber.replace(/\D/g, '');
    if (!form.bankName.trim() || !form.cardHolderName.trim() || digits.length < 12 || digits.length > 19) {
      toast.error(
        tr(
          locale,
          'Bank adı, kart sahibi və düzgün kart nömrəsi (12–19 rəqəm) daxil edin.',
          'Enter bank name, card holder, and a valid card number (12–19 digits).',
          'Введите название банка, владельца и корректный номер карты (12–19 цифр).',
        ),
      );
      return;
    }

    setSaving(true);
    try {
      const payload: UpsertPaymentCardPayload = {
        bankName: form.bankName.trim(),
        cardHolderName: form.cardHolderName.trim(),
        cardNumber: form.cardNumber.trim(),
        iban: form.iban?.trim() || null,
        currency: form.currency || 'AZN',
        isDefault: form.isDefault,
        isActive: form.isActive,
      };
      if (editing) {
        await onUpdate(editing.id, payload);
      } else {
        await onCreate(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function copyNumber(num: string) {
    try {
      await navigator.clipboard.writeText(num);
      toast.success(tr(locale, 'Kart nömrəsi kopyalandı.', 'Card number copied.', 'Номер карты скопирован.'));
    } catch {
      toast.error(tr(locale, 'Kopyalamaq mümkün olmadı.', 'Failed to copy.', 'Не удалось скопировать.'));
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDelete(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="sa-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="sa-header" style={{ alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>{title}</h2>
          <p style={{ fontSize: 13, margin: '2px 0 0' }}>{subtitle}</p>
        </div>
        {!readOnly ? (
          <Button variant="primary" size="sm" leadingIcon={<Plus size={15} />} onClick={openCreate}>
            {tr(locale, 'Kart əlavə et', 'Add Card', 'Добавить карту')}
          </Button>
        ) : null}
      </div>

      {isLoading ? (
        <div style={{ fontSize: 13, color: '#64748b' }}>
          {tr(locale, 'Yüklənir...', 'Loading...', 'Загрузка...')}
        </div>
      ) : cards.length === 0 ? (
        <div style={{ padding: 20, border: '1px dashed #cbd5e1', borderRadius: 12, textAlign: 'center', fontSize: 13, color: '#64748b' }}>
          {tr(
            locale,
            'Hələ ödəniş kartı əlavə edilməyib. Yuxarıdakı düymə ilə ilk kartınızı əlavə edin.',
            'No payment cards added yet. Add your first card using the button above.',
            'Платёжные карты ещё не добавлены.',
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 12 }}>
          {cards.map((card) => (
            <div
              key={card.id}
              style={{
                border: card.isDefault ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
                borderRadius: 14,
                padding: 16,
                background: card.isDefault ? '#f0f9ff' : '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CreditCard size={18} color="#0284c7" />
                  <strong style={{ fontSize: 14 }}>{card.bankName}</strong>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {card.isDefault ? (
                    <span className="sa-pill sa-pill--blue">
                      {tr(locale, 'Əsas', 'Default', 'Основная')}
                    </span>
                  ) : null}
                  <span className={`sa-pill ${card.isActive ? 'sa-pill--green' : 'sa-pill--slate'}`}>
                    {card.isActive ? tr(locale, 'Aktiv', 'Active', 'Активна') : tr(locale, 'Passiv', 'Inactive', 'Неактивна')}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: '0.04em', fontVariantNumeric: 'tabular-nums' }}>
                  {card.cardNumber}
                </span>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => void copyNumber(card.cardNumber)}
                  title={tr(locale, 'Kopyala', 'Copy', 'Копировать')}
                  aria-label={tr(locale, 'Kart nömrəsini kopyala', 'Copy card number', 'Копировать номер карты')}
                >
                  <Copy size={13} />
                </button>
              </div>

              <div style={{ fontSize: 12, color: '#475569' }}>
                <div>{card.cardHolderName} · {card.currency}</div>
                {card.iban ? <div style={{ marginTop: 2, wordBreak: 'break-all' }}>IBAN: {card.iban}</div> : null}
              </div>

              {!readOnly ? (
                <div className="sa-actions" style={{ marginTop: 4 }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    leadingIcon={<Pencil size={13} />}
                    onClick={() => openEdit(card)}
                    aria-label={tr(locale, 'Kartı redaktə et', 'Edit card', 'Редактировать карту')}
                    title={tr(locale, 'Kartı redaktə et', 'Edit card', 'Редактировать карту')}
                  />
                  {!card.isDefault ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      leadingIcon={<Star size={13} />}
                      onClick={() => void onSetDefault(card.id)}
                    >
                      {tr(locale, 'Əsas et', 'Set Default', 'Основная')}
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    size="sm"
                    leadingIcon={<Trash2 size={13} />}
                    onClick={() => setPendingDelete(card)}
                    aria-label={tr(locale, 'Kartı sil', 'Delete card', 'Удалить карту')}
                    title={tr(locale, 'Kartı sil', 'Delete card', 'Удалить карту')}
                  />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? tr(locale, 'Kartı redaktə et', 'Edit Card', 'Редактировать карту')
            : tr(locale, 'Yeni kart əlavə et', 'Add New Card', 'Добавить новую карту')
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
            {tr(locale, 'Bank adı', 'Bank Name', 'Название банка')}
            <input
              className="sa-input"
              value={form.bankName}
              onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
              placeholder="Kapital Bank / Birbank"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
            {tr(locale, 'Kart sahibi (Ad Soyad)', 'Card Holder Name', 'Владелец карты')}
            <input
              className="sa-input"
              value={form.cardHolderName}
              onChange={(e) => setForm((f) => ({ ...f, cardHolderName: e.target.value }))}
              placeholder="ELVIN ALIYEV"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
            {tr(locale, 'Kart nömrəsi', 'Card Number', 'Номер карты')}
            <input
              className="sa-input"
              value={form.cardNumber}
              onChange={(e) => setForm((f) => ({ ...f, cardNumber: e.target.value }))}
              placeholder="4169 7388 1234 5678"
            />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              {tr(locale, 'IBAN (opsional)', 'IBAN (optional)', 'IBAN (опционально)')}
              <input
                className="sa-input"
                value={form.iban ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, iban: e.target.value }))}
                placeholder="AZ..."
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              {tr(locale, 'Valyuta', 'Currency', 'Валюта')}
              <select
                className="sa-select"
                value={form.currency}
                onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
              >
                <option value="AZN">AZN</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="TRY">TRY</option>
              </select>
            </label>
          </div>
          <div style={{ display: 'flex', gap: 18, fontSize: 13 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
              />
              {tr(locale, 'Əsas kart', 'Default card', 'Основная карта')}
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              {tr(locale, 'Aktiv', 'Active', 'Активна')}
            </label>
          </div>
          <div className="sa-actions" style={{ justifyContent: 'flex-end', marginTop: 6 }}>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {tr(locale, 'Ləğv et', 'Cancel', 'Отмена')}
            </Button>
            <Button variant="primary" disabled={saving} onClick={() => void handleSave()}>
              {tr(locale, 'Yadda saxla', 'Save', 'Сохранить')}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={tr(locale, 'Kartı silmək istəyirsiniz?', 'Delete this card?', 'Удалить эту карту?')}
        description={
          pendingDelete
            ? `${pendingDelete.bankName} — ${pendingDelete.cardNumber}`
            : undefined
        }
        confirmLabel={tr(locale, 'Sil', 'Delete', 'Удалить')}
        tone="danger"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
