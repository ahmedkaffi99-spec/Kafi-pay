"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, orderBy, query, updateDoc, doc, serverTimestamp } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { Order, OrderStatus } from "@/types";

const TABS: { key: OrderStatus | "all"; label: string }[] = [
  { key: "all", label: "Tous" },
  { key: "pending", label: "En attente" },
  { key: "validated", label: "Validé" },
  { key: "rejected", label: "Rejeté" },
];

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400",
  validated: "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400",
  rejected: "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400",
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "En attente",
  validated: "Validé",
  rejected: "Rejeté",
};

function formatDate(order: Order): string {
  const ts = order.createdAt;
  if (!ts) return "—";
  try {
    return ts.toDate().toLocaleString("fr-FR");
  } catch {
    return "—";
  }
}

export default function OrdersTable() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<OrderStatus | "all">("all");
  const [actioningId, setActioningId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(getDb(), "orders"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
        setOrders(next);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsubscribe;
  }, []);

  const filteredOrders = useMemo(
    () => (activeTab === "all" ? orders : orders.filter((o) => o.status === activeTab)),
    [orders, activeTab]
  );

  async function handleValidate(orderId: string) {
    setActioningId(orderId);
    try {
      await updateDoc(doc(getDb(), "orders", orderId), {
        status: "validated",
        updatedAt: serverTimestamp(),
      });
    } finally {
      setActioningId(null);
    }
  }

  async function handleReject(orderId: string) {
    const note = window.prompt("Raison du rejet (optionnel) :") ?? "";
    setActioningId(orderId);
    try {
      await updateDoc(doc(getDb(), "orders", orderId), {
        status: "rejected",
        adminNote: note,
        updatedAt: serverTimestamp(),
      });
    } finally {
      setActioningId(null);
    }
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow ring-1 ring-zinc-200 dark:ring-zinc-800">
      <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Ordres</h2>

      <div className="mt-3 flex gap-2 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === tab.key
                ? "bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto">
        {loading ? (
          <p className="text-sm text-zinc-500">Chargement des ordres...</p>
        ) : filteredOrders.length === 0 ? (
          <p className="text-sm text-zinc-500">Aucun ordre.</p>
        ) : (
          <table className="w-full min-w-[800px] text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-400">
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">Sens</th>
                <th className="py-2 pr-3 font-medium">Envoyé</th>
                <th className="py-2 pr-3 font-medium">Reçu</th>
                <th className="py-2 pr-3 font-medium">Destination</th>
                <th className="py-2 pr-3 font-medium">Statut</th>
                <th className="py-2 pr-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-zinc-100 dark:border-zinc-800/60 text-zinc-700 dark:text-zinc-300"
                >
                  <td className="py-2 pr-3 whitespace-nowrap">{formatDate(order)}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    {order.direction === "crypto_to_djf" ? "Crypto → DJF" : "DJF → Crypto"}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap font-semibold">
                    {order.sendAmount.toLocaleString("fr-FR", { maximumFractionDigits: 6 })}{" "}
                    {order.sendCurrency}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap font-semibold">
                    {order.receiveAmount.toLocaleString("fr-FR", { maximumFractionDigits: 6 })}{" "}
                    {order.receiveCurrency}
                  </td>
                  <td className="py-2 pr-3 max-w-[180px] truncate font-mono">
                    {order.waafiNumber || order.walletAddress || "—"}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[order.status]}`}
                    >
                      {STATUS_LABEL[order.status]}
                    </span>
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    {order.status === "pending" ? (
                      <div className="flex gap-2">
                        <button
                          disabled={actioningId === order.id}
                          onClick={() => handleValidate(order.id)}
                          className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Valider
                        </button>
                        <button
                          disabled={actioningId === order.id}
                          onClick={() => handleReject(order.id)}
                          className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                        >
                          Rejeter
                        </button>
                      </div>
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
