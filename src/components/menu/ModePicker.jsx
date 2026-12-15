import { Flag, Timer, Wind, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { DIFFICULTIES, MODES } from "@/lib/gameStore";

const ICONS = { classic: Flag, drift: Wind, timetrial: Timer, elimination: Zap };

export default function ModePicker({ mode, onMode, difficulty, onDifficulty }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="apex-eyebrow text-gold">Oyun Modu</p>
        <p className="text-[10px] uppercase tracking-[0.18em] text-menu-muted">{MODES.length} mod</p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {MODES.map((option) => {
          const Icon = ICONS[option.id] || Flag;
          const active = mode === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onMode(option.id)}
              aria-pressed={active}
              className={cn(
                "group relative overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-all",
                active
                  ? "border-gold bg-menu-surface shadow-[0_16px_36px_-26px_hsl(var(--gold))]"
                  : "border-menu-border bg-menu-surface/60 hover:border-gold/60"
              )}
            >
              <Icon className={cn("h-4 w-4", active ? "text-gold" : "text-menu-muted")} />
              <p className="mt-1.5 font-display text-[15px] font-bold uppercase leading-none text-menu-ink">{option.name}</p>
              <p className="mt-1 text-[10px] leading-tight text-menu-muted">{option.desc}</p>
              {active && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-gold" />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] uppercase tracking-[0.18em] text-menu-muted">Zorluk</span>
        <div className="flex gap-1 rounded-lg border border-menu-border bg-menu-surface p-1">
          {DIFFICULTIES.map((option) => {
            const active = difficulty === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onDifficulty(option.id)}
                aria-pressed={active}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                  active ? "bg-gold text-menu-surface" : "text-menu-muted hover:text-menu-ink"
                )}
              >
                {option.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}