import { apiClient } from '@/lib/api';

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Salary',
  'Marketing',
  'Logistics',
  'Utilities',
  'Software',
  'Packaging',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface StoreExpenseResponse {
  id: string;
  tenantId: string;
  category: string;
  title: string;
  amount: number;
  currency: string;
  incurredOnUtc: string;
  isRecurringMonthly: boolean;
  notes?: string | null;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
}

export interface ExpenseCategoryBreakdownItem {
  category: string;
  amount: number;
  sharePct: number;
  count: number;
}

export interface ProductMarginItem {
  productId: string;
  title: string;
  sku: string;
  price: number;
  unitCost?: number | null;
  unitMargin?: number | null;
  marginPct?: number | null;
  unitsSold: number;
  revenue: number;
  totalCost?: number | null;
  totalProfit?: number | null;
}

export interface ProfitLossReportResponse {
  tenantId: string;
  days: number;
  fromUtc: string;
  toUtc: string;
  currency: string;
  grossRevenue: number;
  costOfGoodsSold: number;
  grossProfit: number;
  grossMarginPct: number;
  totalExpenses: number;
  netProfit: number;
  netMarginPct: number;
  ordersCount: number;
  productsWithCostCount: number;
  totalProductsCount: number;
  expensesByCategory: ExpenseCategoryBreakdownItem[];
  productMargins: ProductMarginItem[];
}

export interface UpsertExpensePayload {
  category: string;
  title: string;
  amount: number;
  currency?: string;
  incurredOnUtc: string;
  isRecurringMonthly: boolean;
  notes?: string | null;
}

export const accountingApi = {
  async getProfitLoss(tenantId: string, days = 30): Promise<ProfitLossReportResponse> {
    const { data } = await apiClient.get<ProfitLossReportResponse>(
      `/api/v1/tenants/${tenantId}/accounting/profit-loss`,
      { params: { days } },
    );
    return data;
  },

  async getExpenses(tenantId: string, days = 90): Promise<StoreExpenseResponse[]> {
    const { data } = await apiClient.get<StoreExpenseResponse[]>(
      `/api/v1/tenants/${tenantId}/accounting/expenses`,
      { params: { days } },
    );
    return data;
  },

  async createExpense(tenantId: string, payload: UpsertExpensePayload): Promise<StoreExpenseResponse> {
    const { data } = await apiClient.post<StoreExpenseResponse>(
      `/api/v1/tenants/${tenantId}/accounting/expenses`,
      payload,
    );
    return data;
  },

  async updateExpense(
    tenantId: string,
    expenseId: string,
    payload: UpsertExpensePayload,
  ): Promise<StoreExpenseResponse> {
    const { data } = await apiClient.put<StoreExpenseResponse>(
      `/api/v1/tenants/${tenantId}/accounting/expenses/${expenseId}`,
      payload,
    );
    return data;
  },

  async deleteExpense(tenantId: string, expenseId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/accounting/expenses/${expenseId}`);
  },

  async upsertProductCost(
    tenantId: string,
    productId: string,
    unitCost: number,
    currency = 'AZN',
  ): Promise<void> {
    await apiClient.put(`/api/v1/tenants/${tenantId}/accounting/product-costs/${productId}`, {
      unitCost,
      currency,
    });
  },

  async downloadCsv(tenantId: string, days = 30): Promise<void> {
    const { data } = await apiClient.get<Blob>(
      `/api/v1/tenants/${tenantId}/accounting/export-csv`,
      { params: { days }, responseType: 'blob' },
    );
    const url = window.URL.createObjectURL(data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `accounting-pnl-${days}d.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
