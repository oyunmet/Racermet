export default function StatBar({ label, value, tone = "primary" }) {
  const colors =
    tone === "accent"
      ? "linear-gradient(90deg,#12b3a0,#5fd8e8)"
      : "linear-gradient(90deg,#ffb63d,#f08a12)";
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 shrink-0 font-display text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value}%`, background: colors }}
        />
      </div>
      <span className="w-6 shrink-0 text-right font-display text-[10px] font-bold tabular-nums text-foreground/60">
        {value}
      </span>
    </div>
  );
}