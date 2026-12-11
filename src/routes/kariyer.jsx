import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Coins, Flag, Lock, Star, Trophy } from "lucide-react";
import Layout from "@/components/Layout";
import { formatGold, getCar, getTheme, getTrack } from "@/game/catalog";
import { CAREER_EVENTS, eventUnlocked } from "@/game/career";
import { useSave } from "@/lib/gameStore";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/kariyer")({
  head: () => ({
    meta: [
      { title: "Kariyer — APEX ANADOLU" },
      { name: "description", content: "Yedi yarışlık Anadolu şampiyonası. Yıldızları topla." },
    ],
  }),
  component: CareerPage,
});

function CareerPage() {
  const [save] = useSave();
  const done = save?.career?.done || [];
  const stars = save?.career?.stars || {};
  const totalStars = Object.values(stars).reduce((a, b) => a + b, 0);
  const activeCar = getCar(save?.activeCar || "tulpar");

  return (
    <Layout>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-primary">
            Sezon 1
          </p>
          <h1 className="mt-2 font-display text-4xl leading-none text-foreground sm:text-5xl">
            KARİYER
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Yedi yarış, beş bölge. Her etabı ilk üçte bitirerek bir sonrakini aç.
          </p>
        </div>

        <div className="flex gap-2">
          <div className="rounded-2xl border border-border/70 bg-card/70 px-4 py-3">
            <p className="text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Tamamlanan</p>
            <p className="mt-1 font-mono-num text-lg font-semibold text-foreground">
              {done.length}/{CAREER_EVENTS.length}
            </p>
          </div>
          <div className="rounded-2xl border border-border/70 bg-card/70 px-4 py-3">
            <p className="text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Yıldız</p>
            <p className="mt-1 flex items-center gap-1 font-mono-num text-lg font-semibold text-[hsl(var(--gold))]">
              <Star className="h-4 w-4 fill-[hsl(var(--gold))]" />
              {totalStars}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-7 space-y-3">
        {CAREER_EVENTS.map((event, index) => {
          const track = getTrack(event.trackId);
          const theme = getTheme(track.theme);
          const unlocked = eventUnlocked(save, index);
          const completed = done.includes(event.id);
          const earned = stars[event.id] || 0;

          return (
            <div
              key={event.id}
              className={cn(
                "relative overflow-hidden rounded-2xl border transition-colors",
                unlocked ? "border-border/70 bg-card/60" : "border-border/40 bg-card/30"
              )}
            >
              <div
                className="absolute inset-y-0 left-0 w-1.5"
                style={{ background: unlocked ? theme.accent : "#2a2f35" }}
              />
              <div className="flex flex-col gap-4 p-4 pl-5 sm:flex-row sm:items-center sm:p-5 sm:pl-6">
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  <span
                    className={cn(
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-mono-num text-xs font-semibold",
                      completed
                        ? "border-primary/50 bg-primary/15 text-primary"
                        : "border-border/70 text-muted-foreground"
                    )}
                  >
                    {completed ? <Check className="h-4 w-4" /> : String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-2xl leading-none text-foreground">
                        {event.title}
                      </h3>
                      {!unlocked && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
                      {earned > 0 && (
                        <span className="flex items-center gap-0.5">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={cn(
                                "h-3 w-3",
                                earned >= s
                                  ? "fill-[hsl(var(--gold))] text-[hsl(var(--gold))]"
                                  : "text-border"
                              )}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                      {track.name} · {event.laps} tur · {"★".repeat(event.difficulty)}
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {event.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                  <span className="flex items-center gap-1 font-mono-num text-xs text-[hsl(var(--gold))]">
                    <Coins className="h-3.5 w-3.5" /> {formatGold(event.reward)}
                  </span>
                  {unlocked ? (
                    <Link
                      to="/yaris"
                      search={{
                        track: event.trackId,
                        car: activeCar.id,
                        laps: event.laps,
                        mode: "career",
                        event: event.id,
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-semibold uppercase tracking-wider text-primary-foreground"
                    >
                      <Flag className="h-3.5 w-3.5" /> Yarış
                    </Link>
                  ) : (
                    <span className="inline-flex h-10 items-center rounded-full border border-border/60 px-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Kilitli
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex items-center gap-3 rounded-2xl border border-border/60 bg-card/40 p-4">
        <Trophy className="h-5 w-5 text-[hsl(var(--gold))]" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          İlk üçe giren her etabı tamamlar. Galibiyet daha fazla altın ve üç yıldız getirir.
          Altınla garajda motor, nitro, lastik ve fren yükseltebilirsin.
        </p>
      </div>
    </Layout>
  );
}