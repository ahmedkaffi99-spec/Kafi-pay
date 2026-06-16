import type { Timestamp } from "firebase/firestore";

export type CryptoCurrency = "USDT" | "USDC";
export type Currency = CryptoCurrency | "DJF";

export type OrderDirection = "crypto_to_djf" | "djf_to_crypto";

export type OrderStatus = "pending" | "validated" | "rejected";

export interface Order {
  id: string;
  direction: OrderDirection;
  sendCurrency: Currency;
  sendAmount: number;
  receiveCurrency: Currency;
  receiveAmount: number;
  rateUsed: number;
  walletAddress?: string;
  waafiNumber?: string;
  status: OrderStatus;
  adminNote?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ExchangeRates {
  usdtToDjf: number;
  usdcToDjf: number;
  updatedAt?: Timestamp | null;
}

export interface Limits {
  minDjf: number;
  maxDjf: number;
  minUsdt: number;
  maxUsdt: number;
  minUsdc: number;
  maxUsdc: number;
}

export interface PayoutAddresses {
  waafiReceiveNumber: string;
  usdtDepositAddress: string;
  usdcDepositAddress: string;
}
