import { DIFFICULTIES, MODES } from "@/lib/gameStore";
import { cn } from "@/lib/utils";
import { Disc3, Flag, Ghost, Timer, Zap } from "lucide-react";

const ICONS = { classic: Flag, timetrial: Timer, drift: Disc3, elimination: Ghost };

export default function ModePicker({ mode, onMode, difficulty, onDifficulty }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="apex-eyebrow text-muted-foreground mb-2.5">Yarış Modu</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MODES.map((item) => {
            const Icon = ICONS[item.id] || Zap;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onMode(item.id)}
                aria-pressed={active}
                className={cn(
                  "group relative overflow-hidden rounded-xl border px-3 py-3 text-left transition-all duration-200",
                  active
                    ? "border-primary/70 bg-primary/12 shadow-[0_0_28px_-10px_hsl(var(--primary))]"
                    : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 mb-2 transition-colors",
                    active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                <span className="block font-display text-[15px] font-bold uppercase leading-none tracking-wide">
                  {item.name}
                </span>
                <span className="mt-1 block text-[11px] leading-tight text-muted-foreground">{item.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="apex-eyebrow text-muted-foreground mb-2.5">Zorluk</p>
        <div className="inline-flex rounded-full border border-white/10 bg-black/30 p-1">
          {DIFFICULTIES.map((level) => {
            const active = difficulty === level.id;
            return (
              <button
                key={level.id}
                type="button"
                onClick={() => onDifficulty(level.id)}
                aria-pressed={active}
                className={cn(
                  "rounded-full px-4 py-1.5 font-display text-[13px] font-bold uppercase tracking-[0.12em] transition-colors",
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {level.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}