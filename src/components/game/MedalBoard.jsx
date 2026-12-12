import { Link } from "@tanstack/react-router";
import { Timer } from "lucide-react";
import { TRACKS, formatTime } from "@/game/catalog";
import { MEDALS, medalFor, medalTimes } from "@/game/season";
import { cn } from "@/lib/utils";

function MedalDot({ medal }) {
  const meta = medal ? MEDALS[medal] : null;
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold uppercase",
        meta ? "border-transparent text-[#17181a]" : "border-border/70 text-muted-foreground"
      )}
      style={meta ? { background: meta.color } : undefined}
    >
      {meta ? meta.label.slice(0, 3) : "—"}
    </span>
  );
}

export default function MedalBoard({ save, carId }) {
  return (
    <div className="space-y-2">
      {TRACKS.map((track) => {
        const best = save?.best?.[track.id];
        const medal = medalFor(track.id, best);
        const targets = medalTimes(track.id);
        return (
          <Link
            key={track.id}
            to="/yaris"
            search={{ track: track.id, car: carId, laps: 3, mode: "time" }}
            className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card/50 px-4 py-3 transition-colors hover:border-primary/40"
          >
            <MedalDot medal={medal} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{track.name}</p>
              <p className="font-mono-num text-[11px] text-muted-foreground">
                {best ? formatTime(best) : "kayıt yok"}
              </p>
            </div>
            <div className="hidden gap-3 text-right sm:flex">
              {["gold", "silver", "bronze"].map((key) => (
                <div key={key}>
                  <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                    {MEDALS[key].label}
                  </p>
                  <p
                    className="font-mono-num text-[11px]"
                    style={{ color: MEDALS[key].color }}
                  >
                    {formatTime(targets[key])}
                  </p>
                </div>
              ))}
            </div>
            <Timer className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        );
      })}
      <p className="pt-1 text-[11px] text-muted-foreground">
        Tek başına çık, en hızlı turunu kır. Her pistin altın, gümüş ve bronz hedefi var.
      </p>
    </div>
  );
}