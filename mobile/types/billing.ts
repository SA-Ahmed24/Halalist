import { User } from '../services/api';

export interface Receipt {
  id: string;
  user_id: string;
  image_url: string;
  outing_id?: string;
  status: 'uploaded' | 'processing' | 'completed' | 'failed';
  subtotal?: number;
  tax?: number;
  tip?: number;
  total?: number;
  items?: ReceiptItem[];
  created_at: string;
  updated_at: string;
}

export interface ReceiptItem {
  id: string;
  receipt_id: string;
  name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  category?: string;
}

export interface ReceiptUploadPayload {
  image: string; // base64 or URI
  outing_id?: string;
}

export interface ReceiptUpdatePayload {
  items: ReceiptItemInput[];
  subtotal?: number;
  tax?: number;
  tip?: number;
}

export interface ReceiptItemInput {
  name: string;
  quantity: number;
  unit_price: number;
}

export interface BillSplit {
  id: string;
  receipt_id: string;
  mode: 'equal' | 'by_item' | 'single_payer' | 'treat';
  payer_id?: string;
  splits: SplitEntry[];
  created_at: string;
  updated_at: string;
}

export interface SplitEntry {
  user_id: string;
  amount: number;
  items?: string[]; // item IDs if by_item mode
  user?: User;
}

export interface BillSplitPayload {
  mode: 'equal' | 'by_item' | 'single_payer' | 'treat';
  splits: {
    user_id: string;
    amount?: number;
    items?: string[];
  }[];
  payer_id?: string;
}

export interface Balance {
  id: string;
  user_id: string;
  other_user_id: string;
  amount: number; // positive = user owes, negative = user is owed
  status: 'pending' | 'settled';
  created_at: string;
  updated_at: string;
  settled_at?: string;
  other_user?: User;
}

export interface BalanceSettlePayload {
  settle_date?: string;
}

export interface BalancesSummary {
  total_owed: number; // sum of amounts where you owe
  total_owed_to_you: number; // sum of amounts where others owe you
  net_balance: number; // owed - owed_to_you
  you_owe: Balance[];
  owed_to_you: Balance[];
}

export interface ReceiptsListResponse {
  results: Receipt[];
  count: number;
  next?: string;
  previous?: string;
}

export interface BalancesListResponse {
  results: Balance[];
  count: number;
  next?: string;
  previous?: string;
}
