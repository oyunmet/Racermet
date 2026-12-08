import { createFileRoute, Link } from "@tanstack/react-router";
import { Coins, Flag, Zap } from "lucide-react";
import AppShell from "@/components/AppShell";
import TopBar from "@/components/game/TopBar";
import TrackShape from "@/components/game/TrackShape";
import { TRACKS } from "@/game/tracks";
import { useProfile } from "@/lib/gameStore";
import { getCar } from "@/game/cars";

export const Route = createFileRoute("/yaris")({
  ssr: false,
  head: () => ({ meta: [{ title: "Hızlı Yarış · APEX ANADOLU" }] }),
  component: QuickRacePage,
});

function QuickRacePage() {
  const profile = useProfile();
  const car = getCar(profile.selectedCar);

  return (
    <AppShell wide>
      <TopBar title="Hızlı Yarış" back="/" />

      <p className="mb-5 max-w-lg text-sm text-white/50">
        Bir parkur seç, 3 tur boyunca 5 rakiple yarış. Altınları topla, engellerden kaç, rampalardan
        atla.
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        {TRACKS.map((t) => (
          <Link
            key={t.id}
            to="/oyun"
            search={{ track: t.id, mode: "quick" }}
            className="panel panel-hover group relative overflow-hidden rounded-2xl p-4 hover:-translate-y-0.5"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-70 transition group-hover:opacity-100"
              style={{
                background: `radial-gradient(120% 85% at 85% -10%, ${t.swatch[1]}55, transparent 62%), linear-gradient(165deg, ${t.swatch[0]}2e, rgba(6,10,18,0.9))`,
              }}
            />
            <div className="relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-display text-[10px] uppercase tracking-[0.3em] text-white/45">
                    {t.city}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-extrabold uppercase italic leading-tight text-white">
                    {t.name}
                  </h2>
                </div>
                <TrackShape
                  points={t.points}
                  stroke={t.accent}
                  className="h-16 w-16 opacity-90"
                  width={2.6}
                />
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-white/50">{t.subtitle}</p>

              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-3 font-display text-[9px] uppercase tracking-[0.2em] text-white/45">
                  <span className="flex items-center gap-1">
                    <Flag className="h-3 w-3" /> 3 tur
                  </span>
                  <span className="flex items-center gap-1">
                    <Zap className="h-3 w-3" /> 3 rampa
                  </span>
                  <span className="flex items-center gap-1">
                    <Coins className="h-3 w-3" /> altın
                  </span>
                </div>
                <span className="rounded-lg bg-gradient-to-r from-[#ffc25a] to-[#f07a08] px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-black shadow-[0_10px_24px_-12px_rgba(240,122,8,0.95)]">
                  Yarış
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="panel mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl px-4 py-3 font-display text-[10px] uppercase tracking-[0.22em] text-white/45">
        <span>
          Araç: <span className="text-white">{car.name}</span>
        </span>
        <span>
          Kontroller: <span className="text-white">Ayarlar</span>
        </span>
        <span className="hidden sm:inline">Klavye: W gaz · S fren · Space nitro</span>
      </div>
    </AppShell>
  );
}