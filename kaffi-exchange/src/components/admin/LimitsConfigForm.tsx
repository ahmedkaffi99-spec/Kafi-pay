"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { Limits } from "@/types";

const FIELDS: { key: keyof Limits; label: string }[] = [
  { key: "minDjf", label: "Min DJF" },
  { key: "maxDjf", label: "Max DJF" },
  { key: "minUsdt", label: "Min USDT" },
  { key: "maxUsdt", label: "Max USDT" },
  { key: "minUsdc", label: "Min USDC" },
  { key: "maxUsdc", label: "Max USDC" },
];

type LimitsFormState = Record<keyof Limits, string>;

const EMPTY_STATE: LimitsFormState = {
  minDjf: "",
  maxDjf: "",
  minUsdt: "",
  maxUsdt: "",
  minUsdc: "",
  maxUsdc: "",
};

export default function LimitsConfigForm() {
  const [values, setValues] = useState<LimitsFormState>(EMPTY_STATE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const snap = await getDoc(doc(getDb(), "config", "limits"));
      if (snap.exists()) {
        const data = snap.data() as Limits;
        const next: LimitsFormState = { ...EMPTY_STATE };
        for (const { key } of FIELDS) {
          next[key] = String(data[key] ?? "");
        }
        setValues(next);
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
      const payload = Object.fromEntries(
        FIELDS.map(({ key }) => [key, parseFloat(values[key]) || 0])
      ) as unknown as Limits;
      await setDoc(doc(getDb(), "config", "limits"), payload);
      setMessage("Limites enregistrées.");
    } catch {
      setMessage("Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-zinc-500">Chargement des limites...</p>;
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow ring-1 ring-zinc-200 dark:ring-zinc-800"
    >
      <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
        Limites min / max
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {FIELDS.map(({ key, label }) => (
          <div key={key}>
            <label className="mb-1 block text-xs font-medium text-zinc-500">{label}</label>
            <input
              type="text"
              inputMode="decimal"
              value={values[key]}
              onChange={(e) =>
                setValues((prev) => ({
                  ...prev,
                  [key]: e.target.value.replace(/[^0-9.]/g, ""),
                }))
              }
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        ))}
      </div>
      {message ? <p className="mt-2 text-xs font-medium text-emerald-600">{message}</p> : null}
      <button
        type="submit"
        disabled={saving}
        className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
      >
        {saving ? "Enregistrement..." : "Enregistrer les limites"}
      </button>
    </form>
  );
}
