import { apiClient } from '@/lib/api';

export interface PlatformPaymentConfigDto {
  provider: string;
  commissionPercent: number;
  merchantId: string | null;
  hasApiKey: boolean;
  hasSecretKey: boolean;
  hasWebhookSecret: boolean;
  isSandboxMode: boolean;
  defaultInstructions: string | null;
  updatedAtUtc: string | null;
}

export interface MerchantPaymentConfigDto {
  tenantId: string;
  cashOnDeliveryEnabled: boolean;
  manualTransferEnabled: boolean;
  onlineCardEnabled: boolean;
  customMerchantId: string | null;
  hasCustomApiKey: boolean;
  paymentInstructions: string | null;
  updatedAtUtc: string | null;
}

export interface PaymentCardDto {
  id: string;
  ownerScope: string;
  tenantId: string | null;
  bankName: string;
  cardHolderName: string;
  cardNumber: string;
  last4: string;
  iban: string | null;
  currency: string;
  isDefault: boolean;
  isActive: boolean;
  createdAtUtc: string;
}

export interface UpsertPaymentCardPayload {
  bankName: string;
  cardHolderName: string;
  cardNumber: string;
  iban?: string | null;
  currency: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface PaymentTransactionDto {
  id: string;
  tenantId: string;
  orderId: string;
  orderNumber: string;
  provider: string;
  paymentMethod: number;
  grossAmount: number;
  platformFeeAmount: number;
  merchantNetAmount: number;
  currency: string;
  destinationCardId: string | null;
  destinationBankName: string | null;
  destinationCardNumber: string | null;
  destinationCardHolder: string | null;
  status: string;
  paidAtUtc: string | null;
  createdAtUtc: string;
}

export interface PaymentSummaryDto {
  totalGross: number;
  totalPlatformFees: number;
  totalMerchantNet: number;
  totalCount: number;
  paidCount: number;
  pendingCount: number;
  currency: string;
}

export interface PaymentTransactionsPageDto {
  items: PaymentTransactionDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  summary: PaymentSummaryDto;
}

export interface StorefrontPaymentCardDto {
  id: string;
  bankName: string;
  cardHolderName: string;
  cardNumber: string;
  iban: string | null;
  currency: string;
}

export interface StorefrontPaymentOptionsDto {
  cashOnDeliveryEnabled: boolean;
  manualTransferEnabled: boolean;
  onlineCardEnabled: boolean;
  activeProvider: string;
  paymentInstructions: string | null;
  cards: StorefrontPaymentCardDto[];
}

export const paymentsApi = {
  async getPlatformConfig(): Promise<PlatformPaymentConfigDto> {
    const { data } = await apiClient.get<PlatformPaymentConfigDto>('/api/v1/superadmin/payments/config');
    return data;
  },

  async updatePlatformConfig(payload: {
    provider: string;
    commissionPercent: number;
    merchantId?: string | null;
    apiKey?: string | null;
    secretKey?: string | null;
    webhookSecret?: string | null;
    isSandboxMode: boolean;
    defaultInstructions?: string | null;
  }): Promise<PlatformPaymentConfigDto> {
    const { data } = await apiClient.put<PlatformPaymentConfigDto>('/api/v1/superadmin/payments/config', payload);
    return data;
  },

  async getPlatformCards(): Promise<PaymentCardDto[]> {
    const { data } = await apiClient.get<PaymentCardDto[]>('/api/v1/superadmin/payments/cards');
    return data;
  },

  async createPlatformCard(payload: UpsertPaymentCardPayload): Promise<PaymentCardDto> {
    const { data } = await apiClient.post<PaymentCardDto>('/api/v1/superadmin/payments/cards', payload);
    return data;
  },

  async updatePlatformCard(cardId: string, payload: UpsertPaymentCardPayload): Promise<PaymentCardDto> {
    const { data } = await apiClient.put<PaymentCardDto>(`/api/v1/superadmin/payments/cards/${cardId}`, payload);
    return data;
  },

  async deletePlatformCard(cardId: string): Promise<void> {
    await apiClient.delete(`/api/v1/superadmin/payments/cards/${cardId}`);
  },

  async setDefaultPlatformCard(cardId: string): Promise<void> {
    await apiClient.post(`/api/v1/superadmin/payments/cards/${cardId}/default`);
  },

  async getPlatformTransactions(page = 1, pageSize = 20): Promise<PaymentTransactionsPageDto> {
    const { data } = await apiClient.get<PaymentTransactionsPageDto>('/api/v1/superadmin/payments/transactions', {
      params: { page, pageSize },
    });
    return data;
  },

  async getMerchantConfig(tenantId: string): Promise<MerchantPaymentConfigDto> {
    const { data } = await apiClient.get<MerchantPaymentConfigDto>(`/api/v1/tenants/${tenantId}/payments/config`);
    return data;
  },

  async updateMerchantConfig(
    tenantId: string,
    payload: {
      cashOnDeliveryEnabled: boolean;
      manualTransferEnabled: boolean;
      onlineCardEnabled: boolean;
      customMerchantId?: string | null;
      customApiKey?: string | null;
      paymentInstructions?: string | null;
    },
  ): Promise<MerchantPaymentConfigDto> {
    const { data } = await apiClient.put<MerchantPaymentConfigDto>(
      `/api/v1/tenants/${tenantId}/payments/config`,
      payload,
    );
    return data;
  },

  async getMerchantCards(tenantId: string): Promise<PaymentCardDto[]> {
    const { data } = await apiClient.get<PaymentCardDto[]>(`/api/v1/tenants/${tenantId}/payments/cards`);
    return data;
  },

  async createMerchantCard(tenantId: string, payload: UpsertPaymentCardPayload): Promise<PaymentCardDto> {
    const { data } = await apiClient.post<PaymentCardDto>(`/api/v1/tenants/${tenantId}/payments/cards`, payload);
    return data;
  },

  async updateMerchantCard(
    tenantId: string,
    cardId: string,
    payload: UpsertPaymentCardPayload,
  ): Promise<PaymentCardDto> {
    const { data } = await apiClient.put<PaymentCardDto>(
      `/api/v1/tenants/${tenantId}/payments/cards/${cardId}`,
      payload,
    );
    return data;
  },

  async deleteMerchantCard(tenantId: string, cardId: string): Promise<void> {
    await apiClient.delete(`/api/v1/tenants/${tenantId}/payments/cards/${cardId}`);
  },

  async setDefaultMerchantCard(tenantId: string, cardId: string): Promise<void> {
    await apiClient.post(`/api/v1/tenants/${tenantId}/payments/cards/${cardId}/default`);
  },

  async getMerchantTransactions(
    tenantId: string,
    page = 1,
    pageSize = 20,
  ): Promise<PaymentTransactionsPageDto> {
    const { data } = await apiClient.get<PaymentTransactionsPageDto>(
      `/api/v1/tenants/${tenantId}/payments/transactions`,
      { params: { page, pageSize } },
    );
    return data;
  },

  async markMerchantTransactionPaid(tenantId: string, transactionId: string): Promise<PaymentTransactionDto> {
    const { data } = await apiClient.post<PaymentTransactionDto>(
      `/api/v1/tenants/${tenantId}/payments/transactions/${transactionId}/mark-paid`,
    );
    return data;
  },

  async getStorefrontOptions(slug: string): Promise<StorefrontPaymentOptionsDto> {
    const { data } = await apiClient.get<StorefrontPaymentOptionsDto>(
      `/api/v1/storefront/${slug}/payments/options`,
    );
    return data;
  },

  async recordStorefrontPayment(
    slug: string,
    payload: {
      orderId: string;
      orderNumber: string;
      paymentMethod: number;
      grossAmount: number;
      currency: string;
      cardId?: string | null;
      markAsPaid?: boolean;
    },
    idempotencyKey?: string,
  ): Promise<PaymentTransactionDto> {
    const { data } = await apiClient.post<PaymentTransactionDto>(
      `/api/v1/storefront/${slug}/payments/record`,
      payload,
      {
        headers: {
          'Idempotency-Key': idempotencyKey ?? crypto.randomUUID(),
        },
      },
    );
    return data;
  },
};
