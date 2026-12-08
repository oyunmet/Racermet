import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock, Play, Star, Coins } from "lucide-react";
import AppShell from "@/components/AppShell";
import TopBar from "@/components/game/TopBar";
import TrackShape from "@/components/game/TrackShape";
import { CUPS } from "@/game/career";
import { getTrack } from "@/game/tracks";
import { cupStars, cupUnlocked, totalStars, useProfile } from "@/lib/gameStore";

export const Route = createFileRoute("/kariyer")({
  ssr: false,
  head: () => ({ meta: [{ title: "Kariyer · APEX ANADOLU" }] }),
  component: CareerPage,
});

function CareerPage() {
  const profile = useProfile();
  const stars = totalStars(profile);

  return (
    <AppShell wide>
      <TopBar title="Kariyer" back="/" />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-sm text-white/50">
          Her yarışta ilk üçe girerek yıldız kazan. Yıldızlar yeni kupaların kilidini açar.
        </p>
        <div className="flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2">
          <Star className="h-4 w-4 text-accent" />
          <span className="font-display text-sm font-bold text-accent">
            {stars} / {CUPS.length * 9} yıldız
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {CUPS.map((cup) => {
          const unlocked = cupUnlocked(profile, cup);
          const track = getTrack(cup.track);
          const earned = cupStars(profile, cup);
          return (
            <div
              key={cup.id}
              className={`panel relative overflow-hidden rounded-2xl p-4 ${
                unlocked ? "" : "opacity-95"
              }`}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                  background: `radial-gradient(110% 70% at 100% -10%, ${track.swatch[1]}33, transparent 60%)`,
                }}
              />
              <div className="relative flex items-start justify-between">
                <div>
                  <p className="font-display text-[10px] uppercase tracking-[0.3em] text-white/40">
                    {cup.subtitle}
                  </p>
                  <h2 className="font-display text-xl font-extrabold uppercase italic leading-tight text-white">
                    {cup.name}
                  </h2>
                </div>
                <TrackShape
                  points={track.points}
                  stroke={unlocked ? track.accent : "#5b6474"}
                  className="h-16 w-16 opacity-90"
                  width={2.4}
                />
              </div>

              <div className="relative mt-2 flex items-center gap-1">
                {Array.from({ length: 9 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${i < earned ? "fill-accent text-accent" : "text-white/12"}`}
                  />
                ))}
              </div>

              <div className="relative mt-3 space-y-1.5">
                {cup.events.map((ev) => {
                  const evStars = profile.stars?.[ev.id] || 0;
                  const best = profile.best?.[ev.id];
                  return (
                    <Link
                      key={ev.id}
                      to="/oyun"
                      search={{ track: ev.track, mode: "kariyer", event: ev.id }}
                      disabled={!unlocked}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 transition ${
                        unlocked
                          ? "border-white/10 bg-white/[0.05] hover:border-primary/50 hover:bg-[#ff8a0d]/12"
                          : "pointer-events-none border-white/5 bg-white/[0.02] opacity-50"
                      }`}
                    >
                      <Play className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-semibold uppercase tracking-wide text-white">
                          {ev.name}
                        </p>
                        <p className="flex items-center gap-1 font-display text-[9px] uppercase tracking-[0.18em] text-white/40">
                          <Coins className="h-2.5 w-2.5" /> {ev.reward}
                          {best ? ` · ${best.toFixed(1)}s` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-0.5">
                        {[1, 2, 3].map((i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              i <= evStars ? "fill-primary text-primary" : "text-white/12"
                            }`}
                          />
                        ))}
                      </div>
                    </Link>
                  );
                })}
              </div>

              {!unlocked && (
                <div className="absolute inset-0 grid place-items-center bg-[#05080f]/78 backdrop-blur-[2px]">
                  <div className="text-center">
                    <Lock className="mx-auto h-5 w-5 text-white/45" />
                    <p className="mt-1.5 font-display text-xs font-bold uppercase tracking-[0.2em] text-white/60">
                      {cup.requiredStars} yıldız gerekli
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}