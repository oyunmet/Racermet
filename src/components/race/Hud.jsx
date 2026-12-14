import { AlertTriangle, Flag, Timer } from "lucide-react";
import Minimap from "./Minimap";
import Speedometer from "./Speedometer";
import { formatLap } from "@/game/utils";

function StatCard({ label, children, accent }) {
  return (
    <div className="apex-glass rounded-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2">
      <p className="text-[8px] tracking-[0.22em] text-white/45 sm:text-[9px]">{label}</p>
      <p className={`font-display text-lg leading-none sm:text-2xl ${accent || "text-white"}`}>{children}</p>
    </div>
  );
}

export default function Hud({ data, trackPath }) {
  if (!data) return null;
  const totalCars = data.totalCars || 8;

  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      {/* Sol üst: tur + sıra + drift */}
      <div className="absolute left-2.5 top-2.5 flex flex-col gap-1.5 sm:left-5 sm:top-5 sm:gap-2">
        <div className="flex gap-1.5 sm:gap-2">
          <StatCard label="TUR">
            {data.lap}
            <span className="text-xs text-white/35">/{data.totalLaps}</span>
          </StatCard>
          <StatCard label="SIRA" accent="text-accent">
            {data.position}
            <span className="text-xs text-white/35">/{totalCars}</span>
          </StatCard>
        </div>
        {data.driftScore > 0 && (
          <div className="apex-glass flex items-center gap-1.5 rounded-lg px-2 py-1">
            <span className="text-[8px] tracking-[0.2em] text-white/45">DRIFT</span>
            <span className="font-mono text-[11px] font-semibold text-accent">{data.driftScore}</span>
            {data.driftCombo > 1.15 && (
              <span className="rounded bg-accent/20 px-1 text-[9px] font-bold text-accent">
                x{data.driftCombo.toFixed(1)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Orta üst: süreler (masaüstü) */}
      <div className="absolute left-1/2 top-3 hidden -translate-x-1/2 items-center gap-4 sm:flex">
        <div className="apex-glass rounded-xl px-4 py-1.5 text-center">
          <p className="text-[8px] tracking-[0.24em] text-white/45">YARIŞ</p>
          <p className="font-mono text-sm font-semibold tabular-nums text-white">{formatLap(data.raceTime)}</p>
        </div>
        <div className="apex-glass rounded-xl px-4 py-1.5 text-center">
          <p className="text-[8px] tracking-[0.24em] text-white/45">TUR</p>
          <p className="font-mono text-sm font-semibold tabular-nums text-white">{formatLap(data.lapTime)}</p>
        </div>
        <div className="apex-glass rounded-xl px-4 py-1.5 text-center">
          <p className="text-[8px] tracking-[0.24em] text-white/45">EN İYİ</p>
          <p className="font-mono text-sm font-semibold tabular-nums text-accent">{formatLap(data.bestLap)}</p>
        </div>
      </div>

      {/* Sağ üst: minimap + mobil süre */}
      <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1.5 sm:right-5 sm:top-5">
        <Minimap
          path={trackPath}
          player={data.player}
          rivals={data.rivals}
          className="h-[74px] w-[74px] sm:h-[116px] sm:w-[116px]"
        />
        <div className="apex-glass rounded-lg px-2 py-1 text-right sm:hidden">
          <p className="font-mono text-[11px] font-semibold tabular-nums text-white">{formatLap(data.lapTime)}</p>
          <p className="font-mono text-[9px] tabular-nums text-accent">{formatLap(data.bestLap)}</p>
        </div>
      </div>

      {/* Sağ alt: gösterge (masaüstü) */}
      <div className="absolute bottom-1 right-3 hidden sm:block">
        <Speedometer
          speed={data.speed}
          gear={data.gear}
          rpm={data.rpm}
          nitro={data.nitro}
          boost={data.nitroActive}
        />
      </div>

      {/* Mobil: hız kutusu */}
      <div className="absolute bottom-[112px] left-1/2 -translate-x-1/2 sm:hidden">
        <div className="apex-glass flex items-end gap-2 rounded-xl px-3 py-1.5">
          <div className="text-center">
            <p className={`font-mono text-2xl font-semibold leading-none tabular-nums ${data.nitroActive ? "text-accent" : "text-white"}`}>
              {Math.round(data.speed)}
            </p>
            <p className="text-[7px] tracking-[0.2em] text-white/40">KM/H</p>
          </div>
          <div className="mb-0.5 rounded border border-white/15 px-1.5 py-0.5 font-mono text-[11px] text-white/85">
            {data.gear === 0 ? "R" : data.gear}
          </div>
          <div className="mb-1 h-1 w-12 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.round(data.nitro * 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Kamera / FPS (masaüstü, sol alt) */}
      <div className="absolute bottom-4 left-5 hidden items-center gap-2 text-[10px] tracking-[0.18em] text-white/35 sm:flex">
        <span>{data.camera}</span>
        <span className="h-1 w-1 rounded-full bg-white/25" />
        <span>{data.fps} FPS</span>
      </div>

      {/* Ters yön uyarısı */}
      {data.wrongWay && (
        <div className="absolute left-1/2 top-1/3 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-primary/60 bg-primary/20 px-4 py-2 backdrop-blur-sm">
          <AlertTriangle className="h-4 w-4 text-primary" />
          <span className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white">Ters yön!</span>
        </div>
      )}

      {/* Yol dışı */}
      {data.offTrack && !data.wrongWay && (
        <div className="absolute bottom-1/3 left-1/2 -translate-x-1/2 text-center">
          <span className="rounded-full bg-black/45 px-3 py-1 text-[10px] tracking-[0.2em] text-white/60">
            YOL DIŞI
          </span>
        </div>
      )}

      {/* Tur geçişi */}
      {data.state === "racing" && data.lapTime < 1.6 && (
        <div className="absolute left-1/2 top-[22%] -translate-x-1/2 animate-fade text-center">
          <p className="flex items-center justify-center gap-2 font-display text-2xl font-extrabold uppercase tracking-[0.1em] text-white/90">
            <Flag className="h-5 w-5 text-accent" /> Tur {data.lap}
          </p>
        </div>
      )}

      <span className="sr-only">
        <Timer />
      </span>
    </div>
  );
}