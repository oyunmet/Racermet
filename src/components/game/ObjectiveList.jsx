import { Link } from "@tanstack/react-router";
import { Coins, Sparkles } from "lucide-react";
import { dailyObjectives } from "@/game/objectives";
import { claimObjective } from "@/lib/gameStore";
import { cn } from "@/lib/utils";

export default function ObjectiveList({ save, updateSave, carId }) {
  const objectives = dailyObjectives(save?.daily);

  return (
    <div className="space-y-2">
      {objectives.map((objective) => {
        const percent = Math.round((objective.value / objective.target) * 100);
        return (
          <div
            key={objective.id}
            className={cn(
              "rounded-2xl border px-4 py-3 transition-colors",
              objective.done ? "border-primary/40 bg-primary/[0.07]" : "border-border/70 bg-card/50"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{objective.title}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{objective.desc}</p>
              </div>
              <span className="flex shrink-0 items-center gap-1 font-mono-num text-[11px] font-semibold text-[hsl(var(--gold))]">
                <Coins className="h-3.5 w-3.5" />
                {objective.reward}
              </span>
            </div>

            <div className="mt-2.5 flex items-center gap-3">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                <div
                  className={cn(
                    "h-full rounded-full",
                    objective.done ? "bg-primary" : "bg-primary/60"
                  )}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="font-mono-num text-[10px] text-muted-foreground">
                {objective.value}/{objective.target}
              </span>
            </div>

            {objective.claimed ? (
              <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                ödül alındı
              </p>
            ) : objective.done ? (
              <button
                type="button"
                onClick={() => updateSave((prev) => claimObjective(prev, objective.id))}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ödülü al
              </button>
            ) : (
              <Link
                to="/yaris"
                search={{ track: "bogaz", car: carId, laps: 2, mode: "quick" }}
                className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary hover:underline"
              >
                yarışa çık
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}