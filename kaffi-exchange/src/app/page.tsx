import Link from "next/link";
import SwapWidget from "@/components/SwapWidget";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-100 dark:bg-zinc-950 px-4 py-10">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
          Kaffi Exchange
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Échangez DJF (Waafi) contre USDT / USDC, en toute simplicité.
        </p>
      </div>

      <SwapWidget />

      <Link
        href="/admin"
        className="mt-8 text-xs font-medium text-zinc-400 underline-offset-2 hover:underline"
      >
        Accès administrateur
      </Link>
    </div>
  );
}
