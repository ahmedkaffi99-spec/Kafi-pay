import type { Currency, ExchangeRates } from "@/types";

/**
 * Computes the receive amount given a send amount/currency and the receive currency,
 * using the configured USDT/USDC <-> DJF rates.
 *
 * Returns null if the rates aren't loaded yet or the pairing is invalid.
 */
export function computeReceiveAmount(
  sendCurrency: Currency,
  sendAmount: number,
  receiveCurrency: Currency,
  rates: ExchangeRates | null
): { amount: number | null; rateUsed: number | null } {
  if (!rates || !Number.isFinite(sendAmount) || sendAmount <= 0) {
    return { amount: null, rateUsed: null };
  }

  // Crypto -> DJF
  if (sendCurrency === "USDT" && receiveCurrency === "DJF") {
    return { amount: sendAmount * rates.usdtToDjf, rateUsed: rates.usdtToDjf };
  }
  if (sendCurrency === "USDC" && receiveCurrency === "DJF") {
    return { amount: sendAmount * rates.usdcToDjf, rateUsed: rates.usdcToDjf };
  }

  // DJF -> Crypto
  if (sendCurrency === "DJF" && receiveCurrency === "USDT") {
    return { amount: sendAmount / rates.usdtToDjf, rateUsed: rates.usdtToDjf };
  }
  if (sendCurrency === "DJF" && receiveCurrency === "USDC") {
    return { amount: sendAmount / rates.usdcToDjf, rateUsed: rates.usdcToDjf };
  }

  return { amount: null, rateUsed: null };
}

/** Human-readable display rate for the current currency pairing, e.g. "1 USDT = 141.50 DJF". */
export function formatRateDisplay(
  sendCurrency: Currency,
  receiveCurrency: Currency,
  rates: ExchangeRates | null
): string {
  if (!rates) return "Chargement du taux...";

  const cryptoCurrency = sendCurrency === "DJF" ? receiveCurrency : sendCurrency;
  const rate = cryptoCurrency === "USDT" ? rates.usdtToDjf : rates.usdcToDjf;

  return `1 ${cryptoCurrency} = ${rate.toLocaleString("fr-FR", {
    maximumFractionDigits: 2,
  })} DJF`;
}
