import { cn } from "@/lib/utils";

const VARIANTS = {
  gold: "gold-fill border-transparent shadow-[0_18px_40px_-18px_rgba(242,194,92,0.75)] hover:brightness-110",
  glass: "glass text-foreground hover:border-white/20 hover:bg-white/[0.06]",
  ghost: "bg-transparent text-muted-foreground hover:text-foreground hover:bg-white/5",
  danger: "bg-destructive/15 text-destructive border border-destructive/30 hover:bg-destructive/25",
};

const SIZES = {
  sm: "h-10 px-4 text-[13px] gap-2 rounded-2xl",
  md: "h-12 px-5 text-sm gap-2.5 rounded-2xl",
  lg: "h-14 px-5 text-[15px] gap-3 rounded-[20px] sm:h-16 sm:px-7 sm:text-base sm:gap-3.5 sm:rounded-[22px]",
};

export function GameButton({ children, icon: Icon, variant = "glass", size = "md", className, ...rest }) {
  return (
    <button
      type="button"
      className={cn(
        "group relative inline-flex touch-manipulation items-center justify-center overflow-hidden border font-semibold tracking-tight transition-[transform,filter,background-color,border-color,box-shadow] duration-300 ease-out hover:-translate-y-px active:translate-y-0 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {Icon ? <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2.1} /> : null}
      <span className="relative">{children}</span>
    </button>
  );
}

export function IconBubble({ icon: Icon, tone = "gold", className }) {
  const tones = {
    gold: "bg-primary/12 text-primary border-primary/25",
    cyan: "bg-cyan-400/10 text-cyan-300 border-cyan-400/25",
    red: "bg-destructive/12 text-destructive border-destructive/25",
    muted: "bg-white/5 text-muted-foreground border-white/10",
  };
  return (
    <span
      className={cn(
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border",
        tones[tone] || tones.gold,
        className,
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={2.1} />
    </span>
  );
}

export function StatPill({ icon: Icon, value, label, tone = "gold" }) {
  const tones = {
    gold: "text-primary",
    cyan: "text-cyan-300",
    red: "text-destructive",
    muted: "text-foreground",
  };
  return (
    <div className="flex items-center gap-2 rounded-full border border-white/8 bg-black/35 px-3 py-1.5 backdrop-blur-md">
      <Icon className={cn("h-4 w-4", tones[tone])} strokeWidth={2.2} />
      <span className="font-heading text-[13px] font-semibold leading-none tabular-nums">{value}</span>
      {label ? <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{label}</span> : null}
    </div>
  );
}

export function StatBar({ label, value, max = 10, tone = "gold" }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const tones = {
    gold: "from-[#ffe9a8] to-[#c8922f]",
    cyan: "from-cyan-200 to-cyan-500",
    red: "from-rose-300 to-rose-600",
  };
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</span>
        <span className="font-heading text-[11px] font-semibold tabular-nums text-foreground/80">{value.toFixed(1)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/8">
        <div
          className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-500", tones[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function SectionTitle({ eyebrow, title, right }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-primary/80">{eyebrow}</p>
        ) : null}
        <h2 className="font-heading text-2xl font-semibold tracking-tight">{title}</h2>
      </div>
      {right}
    </div>
  );
}