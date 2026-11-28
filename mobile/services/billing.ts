import { apiGet, apiPost, apiPatch } from './api';
import {
  Receipt,
  ReceiptUploadPayload,
  ReceiptUpdatePayload,
  BillSplitPayload,
  Balance,
  BalanceSettlePayload,
  BalancesSummary,
  ReceiptsListResponse,
  BalancesListResponse,
} from '../types/billing';

const RECEIPTS_URL = 'billing/receipts/';
const BALANCES_URL = 'billing/balances/';

export const billingService = {
  // Upload a receipt
  async uploadReceipt(payload: ReceiptUploadPayload): Promise<Receipt> {
    return apiPost(RECEIPTS_URL, payload);
  },

  // List all receipts
  async listReceipts(): Promise<ReceiptsListResponse> {
    return apiGet(RECEIPTS_URL);
  },

  // Get receipt detail
  async getReceipt(receiptId: string): Promise<Receipt> {
    return apiGet(`${RECEIPTS_URL}${receiptId}/`);
  },

  // Process OCR on receipt
  async processOCR(receiptId: string): Promise<Receipt> {
    return apiPost(`${RECEIPTS_URL}${receiptId}/process_ocr/`, {});
  },

  // Update receipt items
  async updateReceipt(receiptId: string, payload: ReceiptUpdatePayload): Promise<Receipt> {
    return apiPatch(`${RECEIPTS_URL}${receiptId}/`, payload);
  },

  // Create a bill split
  async createBillSplit(receiptId: string, payload: BillSplitPayload): Promise<any> {
    return apiPost(`${RECEIPTS_URL}${receiptId}/split/`, payload);
  },

  // List all balances
  async listBalances(): Promise<BalancesListResponse> {
    return apiGet(BALANCES_URL);
  },

  // Get balance summary
  async getBalancesSummary(): Promise<BalancesSummary> {
    return apiGet(`${BALANCES_URL}summary/`);
  },

  // Settle a balance
  async settleBalance(balanceId: string, payload: BalanceSettlePayload = {}): Promise<Balance> {
    return apiPost(`${BALANCES_URL}${balanceId}/settle/`, payload);
  },
};
