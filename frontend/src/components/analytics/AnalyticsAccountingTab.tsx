import { useState, type JSX } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Pencil, Plus, Save, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import {
  accountingApi,
  EXPENSE_CATEGORIES,
  type StoreExpenseResponse,
  type UpsertExpensePayload,
} from '@/api/accountingApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Switch } from '@/components/ui/Controls';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Locale } from '@/i18n/types';
import { tr } from '@/i18n/useTranslation';
import { extractProblemMessage, formatCurrency } from '@/lib/format';

const CATEGORY_LABELS: Record<string, { az: string; en: string; ru: string }> = {
  Rent: { az: 'İcarə', en: 'Rent', ru: 'Аренда' },
  Salary: { az: 'Əmək haqqı', en: 'Salary', ru: 'Зарплата' },
  Marketing: { az: 'Marketinq', en: 'Marketing', ru: 'Маркетинг' },
  Logistics: { az: 'Logistika', en: 'Logistics', ru: 'Логистика' },
  Utilities: { az: 'Kommunal', en: 'Utilities', ru: 'Коммунальные' },
  Software: { az: 'Proqram / SaaS', en: 'Software', ru: 'ПО / SaaS' },
  Packaging: { az: 'Qablaşdırma', en: 'Packaging', ru: 'Упаковка' },
  Other: { az: 'Digər', en: 'Other', ru: 'Другое' },
};

export interface AnalyticsAccountingTabProps {
  tenantId: string;
  locale: Locale;
}

export function AnalyticsAccountingTab({
  tenantId,
  locale,
}: AnalyticsAccountingTabProps): JSX.Element {
  const queryClient = useQueryClient();
  const [days, setDays] = useState<number>(30);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<StoreExpenseResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StoreExpenseResponse | null>(null);
  const [costDrafts, setCostDrafts] = useState<Record<string, string>>({});

  const [formCategory, setFormCategory] = useState<string>('Marketing');
  const [formTitle, setFormTitle] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formRecurring, setFormRecurring] = useState(false);
  const [formNotes, setFormNotes] = useState('');

  const pnlQuery = useQuery({
    queryKey: ['accounting', 'pnl', tenantId, days],
    queryFn: () => accountingApi.getProfitLoss(tenantId, days),
    enabled: Boolean(tenantId),
  });

  const expensesQuery = useQuery({
    queryKey: ['accounting', 'expenses', tenantId, days],
    queryFn: () => accountingApi.getExpenses(tenantId, days),
    enabled: Boolean(tenantId),
  });

  const saveExpenseMutation = useMutation({
    mutationFn: (payload: UpsertExpensePayload) =>
      editingExpense
        ? accountingApi.updateExpense(tenantId, editingExpense.id, payload)
        : accountingApi.createExpense(tenantId, payload),
    onSuccess: () => {
      toast.success(tr(locale, 'Xərc yadda saxlanıldı.', 'Expense saved.', 'Расход сохранён.'));
      setExpenseModalOpen(false);
      setEditingExpense(null);
      void queryClient.invalidateQueries({ queryKey: ['accounting', 'pnl', tenantId] });
      void queryClient.invalidateQueries({ queryKey: ['accounting', 'expenses', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (expenseId: string) => accountingApi.deleteExpense(tenantId, expenseId),
    onSuccess: () => {
      toast.success(tr(locale, 'Xərc silindi.', 'Expense deleted.', 'Расход удалён.'));
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['accounting', 'pnl', tenantId] });
      void queryClient.invalidateQueries({ queryKey: ['accounting', 'expenses', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const saveCostMutation = useMutation({
    mutationFn: ({ productId, unitCost }: { productId: string; unitCost: number }) =>
      accountingApi.upsertProductCost(tenantId, productId, unitCost, 'AZN'),
    onSuccess: () => {
      toast.success(tr(locale, 'Maya dəyəri yeniləndi.', 'Unit cost updated.', 'Себестоимость обновлена.'));
      void queryClient.invalidateQueries({ queryKey: ['accounting', 'pnl', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function openCreateModal() {
    setEditingExpense(null);
    setFormCategory('Marketing');
    setFormTitle('');
    setFormAmount('');
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormRecurring(false);
    setFormNotes('');
    setExpenseModalOpen(true);
  }

  function openEditModal(exp: StoreExpenseResponse) {
    setEditingExpense(exp);
    setFormCategory(exp.category);
    setFormTitle(exp.title);
    setFormAmount(String(exp.amount));
    setFormDate(exp.incurredOnUtc.slice(0, 10));
    setFormRecurring(exp.isRecurringMonthly);
    setFormNotes(exp.notes ?? '');
    setExpenseModalOpen(true);
  }

  function handleSaveExpense(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(formAmount);
    if (!formTitle.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error(tr(locale, 'Başlıq və düzgün məbləğ daxil edin.', 'Enter a valid title and amount.', 'Введите название и корректную сумму.'));
      return;
    }
    saveExpenseMutation.mutate({
      category: formCategory,
      title: formTitle.trim(),
      amount: numericAmount,
      currency: 'AZN',
      incurredOnUtc: `${formDate}T00:00:00Z`,
      isRecurringMonthly: formRecurring,
      notes: formNotes.trim() || null,
    });
  }

  const pnl = pnlQuery.data;
  const expenses = expensesQuery.data ?? [];
  const categoryLabel = (cat: string) => {
    const entry = CATEGORY_LABELS[cat];
    return entry ? tr(locale, entry.az, entry.en, entry.ru) : cat;
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={tr(locale, 'Dövr seçimi', 'Period', 'Период')}
          value={String(days)}
          onChange={(val) => setDays(Number(val))}
          options={[
            { value: '7', label: tr(locale, '7 gün', '7d', '7 дн') },
            { value: '30', label: tr(locale, '30 gün', '30d', '30 дн') },
            { value: '90', label: tr(locale, '90 gün', '90d', '90 дн') },
            { value: '365', label: tr(locale, '1 il', '1y', '1 год') },
          ]}
        />
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<Download size={14} />}
            onClick={() => void accountingApi.downloadCsv(tenantId, days)}
          >
            {tr(locale, 'CSV İxrac', 'Export CSV', 'Экспорт CSV')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            leadingIcon={<Plus size={14} />}
            onClick={openCreateModal}
          >
            {tr(locale, 'Yeni Xərc', 'Add Expense', 'Добавить расход')}
          </Button>
        </div>
      </div>

      {pnlQuery.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height={100} />
          ))}
        </div>
      ) : pnl ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Panel>
              <PanelSection>
                <span className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                  {tr(locale, 'Ümumi Gəlir', 'Gross Revenue', 'Валовая выручка')}
                </span>
                <div className="text-[22px] font-bold tabular mt-1" style={{ color: 'var(--text)' }}>
                  {formatCurrency(pnl.grossRevenue, pnl.currency)}
                </div>
                <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
                  {pnl.ordersCount} {tr(locale, 'sifariş', 'orders', 'заказов')}
                </span>
              </PanelSection>
            </Panel>

            <Panel>
              <PanelSection>
                <span className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                  {tr(locale, 'Maya Dəyəri (COGS)', 'Cost of Goods Sold', 'Себестоимость (COGS)')}
                </span>
                <div className="text-[22px] font-bold tabular mt-1" style={{ color: 'var(--text)' }}>
                  {formatCurrency(pnl.costOfGoodsSold, pnl.currency)}
                </div>
                <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
                  {pnl.productsWithCostCount}/{pnl.totalProductsCount}{' '}
                  {tr(locale, 'məhsulda maya təyin edilib', 'products with cost', 'товаров с ценой')}
                </span>
              </PanelSection>
            </Panel>

            <Panel>
              <PanelSection>
                <span className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                  {tr(locale, 'Əməliyyat Xərcləri', 'Operating Expenses', 'Операционные расходы')}
                </span>
                <div className="text-[22px] font-bold tabular mt-1" style={{ color: 'var(--text)' }}>
                  {formatCurrency(pnl.totalExpenses, pnl.currency)}
                </div>
                <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
                  {pnl.expensesByCategory.length} {tr(locale, 'kateqoriya', 'categories', 'категорий')}
                </span>
              </PanelSection>
            </Panel>

            <Panel>
              <PanelSection>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                    {tr(locale, 'Xalis Mənfəət', 'Net Profit', 'Чистая прибыль')}
                  </span>
                  <Badge tone={pnl.netProfit >= 0 ? 'success' : 'danger'}>
                    {pnl.netMarginPct}%
                  </Badge>
                </div>
                <div
                  className="text-[22px] font-bold tabular mt-1 flex items-center gap-1.5"
                  style={{ color: pnl.netProfit >= 0 ? 'var(--green-600, #16a34a)' : 'var(--red-600, #dc2626)' }}
                >
                  {pnl.netProfit >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                  {formatCurrency(pnl.netProfit, pnl.currency)}
                </div>
                <span className="text-[11px]" style={{ color: 'var(--text-2)' }}>
                  {tr(locale, 'Brüt marja', 'Gross margin', 'Валовая маржа')}: {pnl.grossMarginPct}%
                </span>
              </PanelSection>
            </Panel>
          </div>

          {pnl.expensesByCategory.length > 0 ? (
            <Panel>
              <PanelSection title={tr(locale, 'Xərc Bölgüsü', 'Expenses by Category', 'Расходы по категориям')}>
                <div className="flex flex-col gap-2.5">
                  {pnl.expensesByCategory.map((item) => (
                    <div key={item.category} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span style={{ color: 'var(--text)' }}>
                          {categoryLabel(item.category)} ({item.count})
                        </span>
                        <span className="tabular font-semibold" style={{ color: 'var(--text)' }}>
                          {formatCurrency(item.amount, pnl.currency)} · {item.sharePct}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, item.sharePct)}%`, background: 'var(--accent, #2563eb)' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </PanelSection>
            </Panel>
          ) : null}
        </>
      ) : null}

      <Panel>
        <PanelSection title={tr(locale, 'Əməliyyat Xərcləri', 'Operating Expenses Ledger', 'Журнал расходов')}>
          {expenses.length === 0 ? (
            <p className="text-[13px] m-0" style={{ color: 'var(--text-2)' }}>
              {tr(
                locale,
                'Bu dövr üçün qeydə alınmış xərc yoxdur. "Yeni Xərc" düyməsi ilə əlavə edin.',
                'No expenses recorded for this period. Click "Add Expense" to start.',
                'За этот период расходов нет. Нажмите «Добавить расход».',
              )}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px] border-collapse">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-2)' }}>
                    <th className="text-left py-2 pr-3 font-medium">{tr(locale, 'Tarix', 'Date', 'Дата')}</th>
                    <th className="text-left py-2 pr-3 font-medium">{tr(locale, 'Kateqoriya', 'Category', 'Категория')}</th>
                    <th className="text-left py-2 pr-3 font-medium">{tr(locale, 'Başlıq', 'Title', 'Название')}</th>
                    <th className="text-right py-2 pr-3 font-medium">{tr(locale, 'Məbləğ', 'Amount', 'Сумма')}</th>
                    <th className="text-right py-2 font-medium">{tr(locale, 'Əməliyyat', 'Actions', 'Действия')}</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((exp) => (
                    <tr key={exp.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="py-2 pr-3 tabular whitespace-nowrap">{exp.incurredOnUtc.slice(0, 10)}</td>
                      <td className="py-2 pr-3">
                        <Badge tone="neutral">{categoryLabel(exp.category)}</Badge>
                        {exp.isRecurringMonthly ? (
                          <span className="ml-1.5 text-[10px]" style={{ color: 'var(--text-2)' }}>
                            {tr(locale, 'Aylıq', 'Monthly', 'Ежемес.')}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2 pr-3">{exp.title}</td>
                      <td className="py-2 pr-3 text-right tabular font-semibold">
                        {formatCurrency(exp.amount, exp.currency)}
                      </td>
                      <td className="py-2 text-right whitespace-nowrap">
                        <Button variant="ghost" size="sm" leadingIcon={<Pencil size={13} />} onClick={() => openEditModal(exp)} />
                        <Button variant="ghost" size="sm" leadingIcon={<Trash2 size={13} />} onClick={() => setDeleteTarget(exp)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PanelSection>
      </Panel>

      {pnl && pnl.productMargins.length > 0 ? (
        <Panel>
          <PanelSection title={tr(locale, 'Məhsul Maya Dəyəri və Marja', 'Product Unit Cost & Margin', 'Себестоимость и маржа товаров')}>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px] border-collapse">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-2)' }}>
                    <th className="text-left py-2 pr-3 font-medium">{tr(locale, 'Məhsul', 'Product', 'Товар')}</th>
                    <th className="text-right py-2 pr-3 font-medium">{tr(locale, 'Satış qiyməti', 'Price', 'Цена')}</th>
                    <th className="text-right py-2 pr-3 font-medium">{tr(locale, 'Maya dəyəri', 'Unit Cost', 'Себестоимость')}</th>
                    <th className="text-right py-2 pr-3 font-medium">{tr(locale, 'Marja', 'Margin', 'Маржа')}</th>
                    <th className="text-right py-2 pr-3 font-medium">{tr(locale, 'Satılıb', 'Sold', 'Продано')}</th>
                    <th className="text-right py-2 font-medium">{tr(locale, 'Xalis mənfəət', 'Profit', 'Прибыль')}</th>
                  </tr>
                </thead>
                <tbody>
                  {pnl.productMargins.map((pm) => {
                    const draftVal = costDrafts[pm.productId] ?? (pm.unitCost != null ? String(pm.unitCost) : '');
                    return (
                      <tr key={pm.productId} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td className="py-2 pr-3">
                          <div className="font-medium" style={{ color: 'var(--text)' }}>{pm.title}</div>
                          <div className="text-[11px] font-mono" style={{ color: 'var(--text-2)' }}>{pm.sku}</div>
                        </td>
                        <td className="py-2 pr-3 text-right tabular">{formatCurrency(pm.price, pnl.currency)}</td>
                        <td className="py-2 pr-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={draftVal}
                              placeholder="0.00"
                              onChange={(e) =>
                                setCostDrafts((prev) => ({ ...prev, [pm.productId]: e.target.value }))
                              }
                              className="w-24 h-8 px-2 text-right tabular text-[12px] border rounded-md bg-transparent"
                              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                            />
                            <Button
                              variant="secondary"
                              size="sm"
                              aria-label={tr(locale, 'Saxla', 'Save', 'Сохранить')}
                              leadingIcon={<Save size={12} />}
                              onClick={() => {
                                const parsed = Number(draftVal);
                                if (!Number.isFinite(parsed) || parsed < 0) return;
                                saveCostMutation.mutate({ productId: pm.productId, unitCost: parsed });
                              }}
                            />
                          </div>
                        </td>
                        <td className="py-2 pr-3 text-right tabular">
                          {pm.marginPct != null ? (
                            <Badge tone={pm.marginPct >= 20 ? 'success' : pm.marginPct >= 0 ? 'warning' : 'danger'}>
                              {pm.marginPct}%
                            </Badge>
                          ) : (
                            <span style={{ color: 'var(--text-2)' }}>—</span>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-right tabular">{pm.unitsSold}</td>
                        <td className="py-2 text-right tabular font-semibold">
                          {pm.totalProfit != null ? formatCurrency(pm.totalProfit, pnl.currency) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </PanelSection>
        </Panel>
      ) : null}

      <Modal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        title={
          editingExpense
            ? tr(locale, 'Xərci Redaktə Et', 'Edit Expense', 'Редактировать расход')
            : tr(locale, 'Yeni Xərc Əlavə Et', 'Add Expense', 'Добавить расход')
        }
      >
        <form className="flex flex-col gap-3" onSubmit={handleSaveExpense}>
          <Field label={tr(locale, 'Kateqoriya', 'Category', 'Категория')}>
            {(id) => (
              <Select
                id={id}
                value={formCategory}
                options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: categoryLabel(c) }))}
                onChange={(e) => setFormCategory(e.target.value)}
              />
            )}
          </Field>
          <Field label={tr(locale, 'Başlıq', 'Title', 'Название')}>
            {(id) => (
              <TextInput
                id={id}
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder={tr(locale, 'Məs: İnstagram reklamı', 'e.g. Instagram ads', 'Напр. Реклама Instagram')}
                required
              />
            )}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tr(locale, 'Məbləğ (AZN)', 'Amount (AZN)', 'Сумма (AZN)')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={0.01}
                  step="0.01"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  required
                />
              )}
            </Field>
            <Field label={tr(locale, 'Tarix', 'Date', 'Дата')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  required
                />
              )}
            </Field>
          </div>
          <Switch
            checked={formRecurring}
            onChange={setFormRecurring}
            label={tr(locale, 'Hər ay təkrarlanan xərc', 'Recurring monthly expense', 'Ежемесячный расход')}
          />
          <Field label={tr(locale, 'Qeyd', 'Notes', 'Заметка')}>
            {(id) => (
              <TextInput id={id} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} />
            )}
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setExpenseModalOpen(false)}>
              {tr(locale, 'Ləğv et', 'Cancel', 'Отмена')}
            </Button>
            <Button type="submit" variant="primary" disabled={saveExpenseMutation.isPending}>
              {tr(locale, 'Saxla', 'Save', 'Сохранить')}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={tr(locale, 'Xərci sil?', 'Delete expense?', 'Удалить расход?')}
        description={deleteTarget?.title ?? ''}
        confirmLabel={tr(locale, 'Sil', 'Delete', 'Удалить')}
        tone="danger"
        onConfirm={() => {
          if (deleteTarget) deleteExpenseMutation.mutate(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
