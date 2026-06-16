interface AmountFieldProps {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  error?: string | null;
}

export default function AmountField({
  value,
  onChange,
  readOnly,
  placeholder = "0.00",
  error,
}: AmountFieldProps) {
  return (
    <div className="flex-1">
      <input
        type="text"
        inputMode="decimal"
        value={value}
        readOnly={readOnly}
        placeholder={placeholder}
        onChange={(e) => {
          if (!onChange) return;
          const cleaned = e.target.value.replace(/[^0-9.]/g, "");
          onChange(cleaned);
        }}
        className={`w-full bg-transparent text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none ${
          readOnly ? "cursor-default opacity-90" : ""
        }`}
      />
      {error ? (
        <p className="mt-1 text-xs font-medium text-red-500">{error}</p>
      ) : null}
    </div>
  );
}
