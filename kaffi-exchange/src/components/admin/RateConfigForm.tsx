"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { ExchangeRates } from "@/types";

export default function RateConfigForm() {
  const [usdtToDjf, setUsdtToDjf] = useState("");
  const [usdcToDjf, setUsdcToDjf] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const snap = await getDoc(doc(getDb(), "config", "exchangeRates"));
      if (snap.exists()) {
        const data = snap.data() as ExchangeRates;
        setUsdtToDjf(String(data.usdtToDjf ?? ""));
        setUsdcToDjf(String(data.usdcToDjf ?? ""));
      }
      setLoading(false);
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await setDoc(doc(getDb(), "config", "exchangeRates"), {
        usdtToDjf: parseFloat(usdtToDjf) || 0,
        usdcToDjf: parseFloat(usdcToDjf) || 0,
        updatedAt: serverTimestamp(),
      });
      setMessage("Taux enregistrés.");
    } catch {
      setMessage("Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-zinc-500">Chargement des taux...</p>;
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow ring-1 ring-zinc-200 dark:ring-zinc-800"
    >
      <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Taux de change</h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">
            1 USDT = ? DJF
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={usdtToDjf}
            onChange={(e) => setUsdtToDjf(e.target.value.replace(/[^0-9.]/g, ""))}
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">
            1 USDC = ? DJF
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={usdcToDjf}
            onChange={(e) => setUsdcToDjf(e.target.value.replace(/[^0-9.]/g, ""))}
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>
      {message ? <p className="mt-2 text-xs font-medium text-emerald-600">{message}</p> : null}
      <button
        type="submit"
        disabled={saving}
        className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
      >
        {saving ? "Enregistrement..." : "Enregistrer les taux"}
      </button>
    </form>
  );
}
