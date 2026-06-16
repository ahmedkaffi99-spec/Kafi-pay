import type { Currency } from "@/types";

interface CurrencySelectProps {
  value: Currency;
  options: Currency[];
  onChange: (value: Currency) => void;
  disabled?: boolean;
  label?: string;
}

export default function CurrencySelect({
  value,
  options,
  onChange,
  disabled,
  label,
}: CurrencySelectProps) {
  return (
    <select
      aria-label={label ?? "Devise"}
      value={value}
      disabled={disabled || options.length <= 1}
      onChange={(e) => onChange(e.target.value as Currency)}
      className="rounded-xl bg-zinc-100 dark:bg-zinc-800 px-3 py-2 text-sm font-semibold text-zinc-900 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-70"
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  );
}
