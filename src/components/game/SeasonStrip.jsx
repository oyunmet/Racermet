import { Link } from "@tanstack/react-router";
import { ArrowRight, Flag, Trophy } from "lucide-react";
import { getTheme, getTrack } from "@/game/catalog";
import {
  POINTS,
  SEASON_EVENTS,
  completedEvents,
  isChampion,
  nextEvent,
  playerStanding,
} from "@/game/season";
import RankChip from "@/components/game/RankChip";

export default function SeasonStrip({ save, carId }) {
  const standing = playerStanding(save);
  const upcoming = nextEvent(save);
  const done = completedEvents(save);
  const champion = isChampion(save);

  const event = upcoming?.event || SEASON_EVENTS[SEASON_EVENTS.length - 1];
  const track = getTrack(event.trackId);
  const theme = getTheme(track.theme);

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-border/70 bg-card/50">
      <div className="grid gap-0 lg:grid-cols-5">
        <div className="relative p-6 lg:col-span-3 sm:p-8">
          <div
            className="pointer-events-none absolute -left-10 -top-14 h-48 w-48 rounded-full blur-3xl"
            style={{ background: `${theme.accent}22` }}
          />
          <div className="relative flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-primary">
            <Trophy className="h-3.5 w-3.5" />
            Anadolu Kupası · {done}/{SEASON_EVENTS.length}
          </div>

          <h2 className="relative mt-3 font-display text-4xl leading-none text-foreground sm:text-5xl">
            {champion ? "ŞAMPİYON" : upcoming ? event.name.toUpperCase() : "SEZON TAMAM"}
          </h2>
          <p className="relative mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {champion
              ? "Anadolu Kupası senin. Şimdi rekorları kırma zamanı."
              : event.note}
          </p>

          <div className="relative mt-5 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            <span className="rounded-full bg-secondary/70 px-2.5 py-1">{track.name}</span>
            <span className="rounded-full bg-secondary/70 px-2.5 py-1">{event.laps} tur</span>
            <span className="rounded-full bg-secondary/70 px-2.5 py-1">
              {event.opponents} rakip
            </span>
            <span className="rounded-full bg-secondary/70 px-2.5 py-1">{event.tier}</span>
          </div>

          <div className="relative mt-6 flex flex-wrap items-center gap-3">
            {upcoming ? (
              <Link
                to="/yaris"
                search={{
                  track: event.trackId,
                  car: carId,
                  laps: event.laps,
                  mode: "season",
                  event: event.id,
                }}
                className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
              >
                <Flag className="h-4 w-4" />
                Etafa çık
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <Link
                to="/kariyer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
              >
                <Trophy className="h-4 w-4" />
                Sıralamayı gör
              </Link>
            )}
            <Link
              to="/kariyer"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card/60 px-5 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary"
            >
              Şampiyona
            </Link>
          </div>
        </div>

        <div className="relative border-t border-border/60 bg-secondary/20 p-6 lg:col-span-2 lg:border-l lg:border-t-0 sm:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
            Şampiyona sıralaması
          </p>
          <div className="mt-3 flex items-end gap-2">
            <span className="font-display text-6xl leading-none text-foreground">
              {standing.index + 1}
              <span className="text-2xl text-muted-foreground">/{standing.of}</span>
            </span>
            <span className="mb-1 font-mono-num text-sm text-[hsl(var(--gold))]">
              {standing.row?.points || 0} puan
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Lider: {standing.table[0]?.name} · {standing.table[0]?.points} puan
          </p>

          <div className="mt-5 space-y-2">
            {standing.table.slice(0, 3).map((row, index) => (
              <div key={row.id} className="flex items-center gap-2 text-xs">
                <span className="w-3 font-mono-num text-muted-foreground">{index + 1}</span>
                <span
                  className="h-3.5 w-0.5 rounded-full"
                  style={{ background: row.color || "#6b6f76" }}
                />
                <span className={row.isPlayer ? "font-semibold text-primary" : "text-foreground"}>
                  {row.name}
                </span>
                <span className="ml-auto font-mono-num text-muted-foreground">{row.points}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4">
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Zafer ödülü
            </span>
            <span className="font-mono-num text-xs text-foreground">{POINTS[0]} puan</span>
          </div>
          <div className="mt-3">
            <RankChip xp={save?.xp || 0} />
          </div>
        </div>
      </div>
    </section>
  );
}