"use client";

export default function Chip({
  label,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
        selected
          ? "border-gold bg-gold font-medium text-bg"
          : disabled
            ? "cursor-not-allowed border-border/60 text-muted/40"
            : "border-border bg-bg text-ink hover:border-gold hover:text-gold"
      }`}
    >
      {label}
    </button>
  );
}
