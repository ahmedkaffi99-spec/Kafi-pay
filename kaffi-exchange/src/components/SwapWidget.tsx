"use client";

import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, doc, getDoc, serverTimestamp } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type {
  Currency,
  ExchangeRates,
  Limits,
  OrderDirection,
  PayoutAddresses,
} from "@/types";
import { computeReceiveAmount, formatRateDisplay } from "@/lib/rates";
import { isNonEmptyWalletAddress, isValidWaafiNumber, validateAmount } from "@/lib/validation";
import CurrencySelect from "./CurrencySelect";
import AmountField from "./AmountField";

const CRYPTO_OPTIONS: Currency[] = ["USDT", "USDC"];
const DJF_OPTIONS: Currency[] = ["DJF"];

interface OrderReceipt {
  id: string;
  direction: OrderDirection;
  sendCurrency: Currency;
  sendAmount: number;
  receiveCurrency: Currency;
  receiveAmount: number;
  waafiNumber?: string;
  walletAddress?: string;
}

export default function SwapWidget() {
  // direction: which side is crypto. 'crypto_to_djf' => send crypto, receive DJF.
  const [direction, setDirection] = useState<OrderDirection>("crypto_to_djf");
  const [sendCurrency, setSendCurrency] = useState<Currency>("USDT");
  const [receiveCurrency, setReceiveCurrency] = useState<Currency>("DJF");
  const [sendAmount, setSendAmount] = useState("");
  const [waafiNumber, setWaafiNumber] = useState("");
  const [walletAddress, setWalletAddress] = useState("");

  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [limits, setLimits] = useState<Limits | null>(null);
  const [payoutAddresses, setPayoutAddresses] = useState<PayoutAddresses | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  useEffect(() => {
    async function loadConfig() {
      try {
        const [ratesSnap, limitsSnap, payoutSnap] = await Promise.all([
          getDoc(doc(getDb(), "config", "exchangeRates")),
          getDoc(doc(getDb(), "config", "limits")),
          getDoc(doc(getDb(), "config", "payoutAddresses")),
        ]);
        if (ratesSnap.exists()) setRates(ratesSnap.data() as ExchangeRates);
        if (limitsSnap.exists()) setLimits(limitsSnap.data() as Limits);
        if (payoutSnap.exists()) setPayoutAddresses(payoutSnap.data() as PayoutAddresses);
      } catch {
        setSubmitError(
          "Impossible de charger la configuration. Vérifiez votre connexion ou la configuration Firebase."
        );
      } finally {
        setLoadingConfig(false);
      }
    }
    loadConfig();
  }, []);

  const sendAmountNumber = parseFloat(sendAmount) || 0;

  const { amount: receiveAmountNumber, rateUsed } = useMemo(
    () => computeReceiveAmount(sendCurrency, sendAmountNumber, receiveCurrency, rates),
    [sendCurrency, sendAmountNumber, receiveCurrency, rates]
  );

  const amountValidation = useMemo(
    () => validateAmount(sendCurrency, sendAmountNumber, limits),
    [sendCurrency, sendAmountNumber, limits]
  );

  const sendAmountError =
    sendAmount.length > 0 && !amountValidation.valid ? amountValidation.error ?? null : null;

  const rateDisplay = formatRateDisplay(sendCurrency, receiveCurrency, rates);

  const receivingDjf = receiveCurrency === "DJF";

  const waafiError =
    receivingDjf && waafiNumber.length > 0 && !isValidWaafiNumber(waafiNumber)
      ? "Numéro Waafi invalide (8 chiffres, commence par 77)."
      : null;

  const walletError =
    !receivingDjf && walletAddress.length > 0 && !isNonEmptyWalletAddress(walletAddress)
      ? "Adresse de portefeuille invalide."
      : null;

  const canSubmit =
    !loadingConfig &&
    !submitting &&
    sendAmountNumber > 0 &&
    amountValidation.valid &&
    receiveAmountNumber !== null &&
    rateUsed !== null &&
    (receivingDjf ? isValidWaafiNumber(waafiNumber) : isNonEmptyWalletAddress(walletAddress));

  function handleSwap() {
    setDirection((prev) => (prev === "crypto_to_djf" ? "djf_to_crypto" : "crypto_to_djf"));
    setSendCurrency((prevSend) => {
      const newSend = receiveCurrency;
      setReceiveCurrency(prevSend);
      return newSend;
    });
    setSendAmount("");
    setWaafiNumber("");
    setWalletAddress("");
    setSubmitError(null);
  }

  function handleSendCurrencyChange(value: Currency) {
    setSendCurrency(value);
    if (value === "DJF") {
      setDirection("djf_to_crypto");
      setReceiveCurrency((prev) => (prev === "DJF" ? "USDT" : prev));
    } else {
      setDirection("crypto_to_djf");
      setReceiveCurrency("DJF");
    }
    setSendAmount("");
  }

  function handleReceiveCurrencyChange(value: Currency) {
    setReceiveCurrency(value);
  }

  async function handleSubmit() {
    if (!canSubmit || receiveAmountNumber === null || rateUsed === null) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const orderData = {
        direction,
        sendCurrency,
        sendAmount: sendAmountNumber,
        receiveCurrency,
        receiveAmount: receiveAmountNumber,
        rateUsed,
        ...(receivingDjf ? { waafiNumber } : { walletAddress }),
        status: "pending" as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(getDb(), "orders"), orderData);
      setReceipt({
        id: ref.id,
        direction,
        sendCurrency,
        sendAmount: sendAmountNumber,
        receiveCurrency,
        receiveAmount: receiveAmountNumber,
        waafiNumber: receivingDjf ? waafiNumber : undefined,
        walletAddress: !receivingDjf ? walletAddress : undefined,
      });
    } catch {
      setSubmitError(
        "Une erreur est survenue lors de la création de l'ordre. Veuillez réessayer."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setReceipt(null);
    setSendAmount("");
    setWaafiNumber("");
    setWalletAddress("");
  }

  if (receipt) {
    return (
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 p-6 shadow-xl ring-1 ring-zinc-200 dark:ring-zinc-800">
        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <span className="text-2xl">✓</span>
          <h2 className="text-lg font-bold">Ordre créé</h2>
        </div>
        <p className="mt-1 text-sm text-zinc-500">
          Référence : <span className="font-mono">{receipt.id}</span>
        </p>

        <div className="mt-4 space-y-2 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-500">Vous envoyez</span>
            <span className="font-semibold">
              {receipt.sendAmount.toLocaleString("fr-FR", { maximumFractionDigits: 6 })}{" "}
              {receipt.sendCurrency}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">Vous recevez</span>
            <span className="font-semibold">
              {receipt.receiveAmount.toLocaleString("fr-FR", { maximumFractionDigits: 6 })}{" "}
              {receipt.receiveCurrency}
            </span>
          </div>
          {receipt.waafiNumber ? (
            <div className="flex justify-between">
              <span className="text-zinc-500">Numéro Waafi (réception)</span>
              <span className="font-semibold">{receipt.waafiNumber}</span>
            </div>
          ) : null}
          {receipt.walletAddress ? (
            <div className="flex justify-between gap-2">
              <span className="text-zinc-500">Adresse (réception)</span>
              <span className="break-all text-right font-mono text-xs">
                {receipt.walletAddress}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span className="text-zinc-500">Statut</span>
            <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
              En attente
            </span>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-800 dark:text-emerald-300">
          {receipt.direction === "djf_to_crypto" && payoutAddresses ? (
            <>
              <p className="font-semibold">Instructions de paiement</p>
              <p className="mt-1">
                Envoyez {receipt.sendAmount.toLocaleString("fr-FR")} DJF via Waafi au numéro :
              </p>
              <p className="mt-1 font-mono text-base font-bold">
                {payoutAddresses.waafiReceiveNumber}
              </p>
              <p className="mt-2 text-xs">
                Une fois le paiement reçu, notre équipe validera votre ordre manuellement et
                enverra vos {receipt.receiveCurrency} à l&apos;adresse indiquée.
              </p>
            </>
          ) : null}
          {receipt.direction === "crypto_to_djf" && payoutAddresses ? (
            <>
              <p className="font-semibold">Instructions de paiement</p>
              <p className="mt-1">
                Envoyez {receipt.sendAmount.toLocaleString("fr-FR")} {receipt.sendCurrency} à
                l&apos;adresse de dépôt suivante :
              </p>
              <p className="mt-1 break-all font-mono text-xs font-bold">
                {receipt.sendCurrency === "USDT"
                  ? payoutAddresses.usdtDepositAddress
                  : payoutAddresses.usdcDepositAddress}
              </p>
              <p className="mt-2 text-xs">
                Une fois le paiement reçu, notre équipe validera votre ordre manuellement et
                enverra vos DJF au numéro Waafi indiqué.
              </p>
            </>
          ) : null}
        </div>

        <button
          onClick={handleReset}
          className="mt-5 w-full rounded-xl bg-zinc-900 dark:bg-zinc-50 py-3 text-sm font-semibold text-white dark:text-zinc-900 transition hover:opacity-90"
        >
          Nouvel ordre
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 p-6 shadow-xl ring-1 ring-zinc-200 dark:ring-zinc-800">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Échanger</h1>
        <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-3 py-1 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
          {rateDisplay}
        </span>
      </div>

      {/* Send block */}
      <div className="mt-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
          Vous envoyez
        </p>
        <div className="flex items-center gap-3">
          <AmountField
            value={sendAmount}
            onChange={setSendAmount}
            error={sendAmountError}
          />
          <CurrencySelect
            value={sendCurrency}
            options={sendCurrency === "DJF" ? DJF_OPTIONS : CRYPTO_OPTIONS}
            onChange={handleSendCurrencyChange}
            label="Devise envoyée"
          />
        </div>
      </div>

      {/* Swap button */}
      <div className="relative z-10 -my-3 flex justify-center">
        <button
          type="button"
          onClick={handleSwap}
          aria-label="Inverser le sens de l'échange"
          className="flex h-10 w-10 items-center justify-center rounded-full border-4 border-white dark:border-zinc-900 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 shadow-md transition hover:rotate-180"
        >
          ⇅
        </button>
      </div>

      {/* Receive block */}
      <div className="mt-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
          Vous recevez
        </p>
        <div className="flex items-center gap-3">
          <AmountField
            value={
              receiveAmountNumber !== null
                ? receiveAmountNumber.toLocaleString("fr-FR", { maximumFractionDigits: 6 })
                : ""
            }
            readOnly
          />
          <CurrencySelect
            value={receiveCurrency}
            options={receiveCurrency === "DJF" ? DJF_OPTIONS : CRYPTO_OPTIONS}
            onChange={handleReceiveCurrencyChange}
            label="Devise reçue"
          />
        </div>
      </div>

      {/* Conditional destination field */}
      <div className="mt-4">
        {receivingDjf ? (
          <>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Numéro Waafi (réception)
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={8}
              placeholder="77000000"
              value={waafiNumber}
              onChange={(e) => setWaafiNumber(e.target.value.replace(/[^0-9]/g, ""))}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {waafiError ? (
              <p className="mt-1 text-xs font-medium text-red-500">{waafiError}</p>
            ) : null}
          </>
        ) : (
          <>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              {receiveCurrency === "USDT" ? "Adresse USDT (TRC20)" : "Adresse USDC"}
            </label>
            <input
              type="text"
              placeholder={
                receiveCurrency === "USDT"
                  ? "TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
                  : "0xXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
              }
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value.trim())}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm font-mono text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {walletError ? (
              <p className="mt-1 text-xs font-medium text-red-500">{walletError}</p>
            ) : null}
          </>
        )}
      </div>

      {submitError ? (
        <p className="mt-3 text-sm font-medium text-red-500">{submitError}</p>
      ) : null}

      <button
        type="button"
        disabled={!canSubmit}
        onClick={handleSubmit}
        className="mt-5 w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {submitting ? "Création de l'ordre..." : "Confirmer l'échange"}
      </button>

      <p className="mt-3 text-center text-[11px] text-zinc-400">
        Les ordres sont traités manuellement par notre équipe après vérification du paiement.
      </p>
    </div>
  );
}
