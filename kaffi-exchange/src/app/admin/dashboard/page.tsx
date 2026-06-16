"use client";

// Firebase Auth/Firestore are only usable in the browser; skip static prerendering.
export const dynamic = "force-dynamic";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import RateConfigForm from "@/components/admin/RateConfigForm";
import LimitsConfigForm from "@/components/admin/LimitsConfigForm";
import OrdersTable from "@/components/admin/OrdersTable";

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading } = useAdminAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/admin");
    }
  }, [loading, user, router]);

  async function handleLogout() {
    await signOut(getFirebaseAuth());
    router.replace("/admin");
  }

  if (loading || !user) {
    return (
      <div className="flex flex-1 items-center justify-center bg-zinc-100 dark:bg-zinc-950">
        <p className="text-sm text-zinc-500">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-zinc-100 dark:bg-zinc-950 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              Tableau de bord administrateur
            </h1>
            <p className="text-xs text-zinc-500">{user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-xl bg-zinc-900 dark:bg-zinc-50 px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900 transition hover:opacity-90"
          >
            Déconnexion
          </button>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <RateConfigForm />
          <LimitsConfigForm />
        </div>

        <div className="mt-5">
          <OrdersTable />
        </div>
      </div>
    </div>
  );
}
