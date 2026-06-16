import type { Currency, Limits } from "@/types";

/**
 * Djibouti Waafi mobile money numbers are 8 digits and start with "77".
 */
export function isValidWaafiNumber(value: string): boolean {
  return /^77\d{6}$/.test(value);
}

export function isNonEmptyWalletAddress(value: string): boolean {
  return value.trim().length >= 6;
}

export interface AmountValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates a send amount against the configured min/max for the given currency.
 */
export function validateAmount(
  currency: Currency,
  amount: number,
  limits: Limits | null
): AmountValidationResult {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { valid: false, error: "Veuillez saisir un montant valide." };
  }

  if (!limits) {
    // Limits not loaded yet — don't block the user, just skip range validation.
    return { valid: true };
  }

  let min: number;
  let max: number;

  switch (currency) {
    case "DJF":
      min = limits.minDjf;
      max = limits.maxDjf;
      break;
    case "USDT":
      min = limits.minUsdt;
      max = limits.maxUsdt;
      break;
    case "USDC":
      min = limits.minUsdc;
      max = limits.maxUsdc;
      break;
    default:
      return { valid: true };
  }

  if (amount < min) {
    return {
      valid: false,
      error: `Montant minimum : ${min.toLocaleString("fr-FR")} ${currency}`,
    };
  }

  if (amount > max) {
    return {
      valid: false,
      error: `Montant maximum : ${max.toLocaleString("fr-FR")} ${currency}`,
    };
  }

  return { valid: true };
}
