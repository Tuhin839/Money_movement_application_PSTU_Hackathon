/* ================================================================
   Shared types & helpers for the MinionPay frontend
   ================================================================ */

export interface UserData {
  id: string;
  name: string;
  phone: string;
  email: string;
}

export interface WalletData {
  id: string;
  balance: string;
  currency: string;
  version?: number;
}

export interface LedgerItem {
  id: string;
  transactionId: string;
  type: 'DEBIT' | 'CREDIT';
  amount: string;
  balanceAfter: string;
  description: string;
  transactionType: string;
  status: string;
  createdAt: string;
}

export interface MoneyRequestItem {
  id: string;
  amount: string;
  note: string;
  status: string;
  requester?: { id: string; name: string; phone: string };
  payer?: { id: string; name: string; phone: string };
  createdAt: string;
}

/* ---------- Helpers ---------- */
export const isValidBDPhone = (phone: string) =>
  /^(?:\+880|880|0)(1[3-9]\d{8})$/.test(phone.trim());

export const fmtBDT = (v: string | number) =>
  Number(v).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });

export const initials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
