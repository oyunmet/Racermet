import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, Lock, Trophy } from "lucide-react";
import { getTrack, getTheme } from "@/game/catalog";
import { SEASON_EVENTS, eventState } from "@/game/season";
import { cn } from "@/lib/utils";

export default function SeasonCalendar({ save, carId }) {
  const results = save?.season?.results || {};

  return (
    <div className="space-y-2">
      {SEASON_EVENTS.map((event, index) => {
        const track = getTrack(event.trackId);
        const theme = getTheme(track.theme);
        const state = eventState(save, index);
        const position = results[event.id];
        const locked = state === "locked";

        const body = (
          <div
            className={cn(
              "relative flex items-center gap-3 overflow-hidden rounded-2xl border px-4 py-3 transition-colors",
              locked
                ? "border-border/40 bg-card/30"
                : "border-border/70 bg-card/60 hover:border-primary/40"
            )}
          >
            <span
              className="absolute inset-y-0 left-0 w-1"
              style={{ background: locked ? "#2a2f35" : theme.accent }}
            />
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/70 font-mono-num text-xs font-semibold text-muted-foreground">
              {state === "done" ? (
                <Check className="h-4 w-4 text-primary" />
              ) : locked ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                String(event.round).padStart(2, "0")
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{event.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {track.name} · {event.laps} tur · {event.opponents} rakip · {event.tier}
              </p>
            </div>
            <div className="text-right">
              {state === "done" ? (
                <span className="font-mono-num text-sm font-semibold text-foreground">
                  P{position}
                </span>
              ) : (
                <span className="font-mono-num text-[11px] text-[hsl(var(--gold))]">
                  {event.reward}
                </span>
              )}
              <p className="text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                {state === "done" ? "bitirildi" : "altın"}
              </p>
            </div>
            {!locked && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
          </div>
        );

        if (locked) return <div key={event.id}>{body}</div>;

        return (
          <Link
            key={event.id}
            to="/yaris"
            search={{
              track: event.trackId,
              car: carId,
              laps: event.laps,
              mode: "season",
              event: event.id,
            }}
            className="block"
          >
            {body}
          </Link>
        );
      })}
      <p className="flex items-center gap-1.5 pt-1 text-[11px] text-muted-foreground">
        <Trophy className="h-3.5 w-3.5 text-[hsl(var(--gold))]" />
        Her etap, sıralamaya puan yazar: 25 · 18 · 15 · 12 · 10 · 8 · 6 · 4 · 2 · 1
      </p>
    </div>
  );
}