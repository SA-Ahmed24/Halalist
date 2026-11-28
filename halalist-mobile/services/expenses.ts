/**
 * Expenses Service - API calls for receipts, bills, payments, and balances
 */

import api from './api';
import { Receipt, BillSplit, Payment, Balance } from '../types';
import { API_ENDPOINTS } from '../utils/constants';

/**
 * Receipt upload request data
 */
export interface UploadReceiptData {
  outing_id: number;
  image_uri: string;
}

/**
 * Receipt items update request
 */
export interface UpdateReceiptItemsData {
  items: Array<{
    name: string;
    price: number;
    quantity: number;
  }>;
}

/**
 * Bill split creation request
 */
export interface CreateBillSplitData {
  outing_id: number;
  receipt_id?: number;
  split_mode: 'equal' | 'by_item' | 'single_payer' | 'treat';
  payer_id: number;
  total_amount: number;
}

/**
 * Bill split update request
 */
export interface UpdateBillSplitData {
  split_mode?: 'equal' | 'by_item' | 'single_payer' | 'treat';
  payer_id?: number;
  total_amount?: number;
}

/**
 * Item assignment request (for by_item split mode)
 */
export interface AssignItemData {
  item_id: number;
  assigned_to_user_id: number;
}

/**
 * Balance detail response
 */
export interface BalanceDetail {
  user: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
  };
  amount: number;
  direction: 'owe' | 'owed';
  transactions: Array<{
    id: number;
    amount: number;
    is_settled: boolean;
    settled_at?: string;
    created_at: string;
  }>;
}

export const expensesService = {
  /**
   * Upload receipt with OCR processing
   */
  async uploadReceipt(outingId: number, imageUri: string): Promise<Receipt> {
    const formData = new FormData();
    formData.append('outing', outingId.toString());
    formData.append('image', {
      uri: imageUri,
      type: 'image/jpeg',
      name: `receipt-${outingId}-${Date.now()}.jpg`,
    } as any);

    const response = await api.post<Receipt>(
      API_ENDPOINTS.RECEIPTS,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  /**
   * Get receipt for an outing
   */
  async getReceipt(outingId: number): Promise<Receipt> {
    const response = await api.get<Receipt>(
      API_ENDPOINTS.RECEIPT_DETAIL(outingId)
    );
    return response.data;
  },

  /**
   * Update receipt items (after OCR review)
   */
  async updateReceiptItems(
    receiptId: number,
    data: UpdateReceiptItemsData
  ): Promise<Receipt> {
    const response = await api.put<Receipt>(
      API_ENDPOINTS.RECEIPT_ITEMS(receiptId),
      data
    );
    return response.data;
  },

  /**
   * Create a bill split for an outing
   */
  async createBillSplit(data: CreateBillSplitData): Promise<BillSplit> {
    const response = await api.post<BillSplit>(API_ENDPOINTS.BILLS, data);
    return response.data;
  },

  /**
   * Get bill split details
   */
  async getBillSplit(billId: number): Promise<BillSplit> {
    const response = await api.get<BillSplit>(API_ENDPOINTS.BILL_DETAIL(billId));
    return response.data;
  },

  /**
   * Update bill split configuration
   */
  async updateBillSplit(
    billId: number,
    data: UpdateBillSplitData
  ): Promise<BillSplit> {
    const response = await api.put<BillSplit>(
      API_ENDPOINTS.BILL_DETAIL(billId),
      data
    );
    return response.data;
  },

  /**
   * Assign an item to a user (for by_item split mode)
   */
  async assignItem(billId: number, data: AssignItemData): Promise<BillSplit> {
    const response = await api.post<BillSplit>(
      API_ENDPOINTS.BILL_ASSIGN_ITEMS(billId),
      data
    );
    return response.data;
  },

  /**
   * Get all unsettled balances for current user
   */
  async getBalances(): Promise<Balance[]> {
    const response = await api.get(API_ENDPOINTS.BALANCES);
    const data: any = response.data;
    // Handle paginated or direct array response
    if (Array.isArray(data)) {
      return data;
    } else if (data?.results && Array.isArray(data.results)) {
      return data.results;
    } else {
      console.error('Unexpected balances response format:', data);
      return [];
    }
  },

  /**
   * Get balance details with a specific user (all transactions)
   */
  async getBalanceDetail(userId: number): Promise<BalanceDetail> {
    const response = await api.get<BalanceDetail>(
      API_ENDPOINTS.BALANCE_DETAIL(userId)
    );
    return response.data;
  },

  /**
   * Get payment history
   */
  async getPaymentHistory(): Promise<Payment[]> {
    const response = await api.get(API_ENDPOINTS.PAYMENT_HISTORY);
    const data: any = response.data;
    // Handle paginated or direct array response
    if (Array.isArray(data)) {
      return data;
    } else if (data?.results && Array.isArray(data.results)) {
      return data.results;
    } else {
      console.error('Unexpected payment history response format:', data);
      return [];
    }
  },

  /**
   * Mark a payment as settled
   */
  async settlePayment(paymentId: number): Promise<Payment> {
    const response = await api.post<Payment>(
      API_ENDPOINTS.PAYMENT_SETTLE(paymentId)
    );
    return response.data;
  },
};
