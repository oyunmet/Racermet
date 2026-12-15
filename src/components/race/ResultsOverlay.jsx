import { Coins, Diamond, Home, RotateCcw, Sparkles, Trophy, Wrench } from "lucide-react";
import { formatTime } from "@/lib/gameStore";

export default function ResultsOverlay({ results, onRestart, onGarage, onMenu }) {
  if (!results) return null;
  const won = results.position === 1;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#04060b]/85 px-4 backdrop-blur-md">
      <div className="apex-glass w-full max-w-lg overflow-hidden rounded-2xl animate-rise">
        <div className="relative border-b border-white/10 px-6 py-5">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent" />
          <p className="apex-eyebrow text-accent">
            {results.modeName || "Yarış"} · {results.eliminated ? "Elendin" : won ? "Zafer" : "Yarış Bitti"}
          </p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <h2 className="font-display text-5xl font-extrabold uppercase leading-none">
              {results.eliminated ? "Elendin" : `${results.position}. Sıra`}
            </h2>
            <div className="text-right">
              <p className="text-[10px] tracking-[0.2em] text-muted-foreground">SÜRE</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-white">{formatTime(results.raceTime)}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 px-6 pt-4 sm:grid-cols-4">
          {[
            ["SIRA", `${results.position}/${results.totalCars}`],
            ["TUR", `${results.laps}`],
            ["EN İYİ TUR", formatTime(results.bestLap)],
            ["DRIFT", `${results.driftScore}`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-2">
              <p className="text-[8px] tracking-[0.18em] text-muted-foreground">{label}</p>
              <p className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-white">{value}</p>
            </div>
          ))}
        </div>

        <div className="mx-6 mt-4 flex items-center justify-between rounded-xl border border-accent/25 bg-accent/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-accent" />
            <span className="text-[11px] tracking-[0.16em] text-white/70">KAZANÇ</span>
          </div>
          <div className="flex items-center gap-4 font-mono text-sm font-semibold">
            <span className="flex items-center gap-1 text-accent">
              <Coins className="h-3.5 w-3.5" /> +{results.money ?? results.gold}
            </span>
            {!!results.diamonds && (
              <span className="flex items-center gap-1 text-[#7ee0ff]">
                <Diamond className="h-3.5 w-3.5" /> +{results.diamonds}
              </span>
            )}
            <span className="flex items-center gap-1 text-[#63b8ff]">
              <Sparkles className="h-3.5 w-3.5" /> +{results.xp} XP
            </span>
          </div>
        </div>

        {results.newBest && (
          <p className="mx-6 mt-3 text-center text-[11px] tracking-[0.16em] text-accent animate-pulse-soft">
            YENİ TUR REKORU
          </p>
        )}

        <div className="mt-5 grid grid-cols-3 gap-2 px-6 pb-6">
          <button
            type="button"
            onClick={onRestart}
            className="apex-btn rounded-xl bg-primary px-3 py-3 text-[12px] text-white hover:bg-[#e5161f]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Tekrar
          </button>
          <button
            type="button"
            onClick={onGarage}
            className="apex-btn rounded-xl border border-white/15 bg-white/[0.04] px-3 py-3 text-[12px] hover:bg-white/[0.09]"
          >
            <Wrench className="h-3.5 w-3.5" /> Garaj
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="apex-btn rounded-xl border border-white/15 bg-white/[0.04] px-3 py-3 text-[12px] hover:bg-white/[0.09]"
          >
            <Home className="h-3.5 w-3.5" /> Menü
          </button>
        </div>
      </div>
    </div>
  );
}