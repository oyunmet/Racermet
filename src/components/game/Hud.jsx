import { ArrowLeft, ArrowRight, Flame, Gauge, Pause, ShieldAlert, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

function TouchBtn({ onPress, children, className }) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        onPress(true);
      }}
      onPointerUp={() => onPress(false)}
      onPointerLeave={() => onPress(false)}
      onPointerCancel={() => onPress(false)}
      className={cn(
        "flex items-center justify-center rounded-2xl border border-white/12 bg-black/40 text-foreground backdrop-blur-md transition active:scale-95 active:bg-white/15",
        className,
      )}
    >
      {children}
    </button>
  );
}

export default function Hud({ hud, chapter, onPause, onControl }) {
  const speed = hud.speed || 0;
  const gear = Math.max(1, Math.min(8, Math.floor(speed / 42) + 1));
  const damage = hud.damage || 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 no-select sm:p-6">
      {/* üst bar */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onPause}
            aria-label="Duraklat"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-white/12 bg-black/45 text-foreground backdrop-blur-md transition hover:bg-white/10"
          >
            <Pause className="h-4 w-4" />
          </button>
          <div className="rounded-2xl border border-white/10 bg-black/40 px-4 py-2 backdrop-blur-md">
            <p className="text-[9px] uppercase tracking-[0.28em] text-muted-foreground">{chapter.name}</p>
            <p className="font-heading text-sm font-semibold tabular-nums">
              {(hud.distance / 1000).toFixed(2)}
              <span className="text-muted-foreground"> / {(chapter.target / 1000).toFixed(1)} km</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="rounded-2xl border border-white/10 bg-black/40 px-4 py-2 text-right backdrop-blur-md">
            <p className="text-[9px] uppercase tracking-[0.28em] text-muted-foreground">Skor</p>
            <p className="font-heading text-lg font-bold tabular-nums gold-text">{Math.round(hud.score).toLocaleString("tr-TR")}</p>
          </div>
          {hud.combo > 1.15 ? (
            <div className="rounded-full border border-primary/40 bg-primary/15 px-3 py-1 text-[11px] font-bold text-primary backdrop-blur-md">
              x{hud.combo.toFixed(2)} KOMBO
            </div>
          ) : null}
        </div>
      </div>

      {/* ilerleme */}
      <div className="mx-auto -mt-2 w-full max-w-md">
        <div className="h-1.5 overflow-hidden rounded-full bg-black/50">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ffe9a8] to-[#c8922f] transition-[width] duration-200"
            style={{ width: `${(hud.progress || 0) * 100}%` }}
          />
        </div>
      </div>

      {/* alt bar */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-end gap-3">
          <div className="rounded-3xl border border-white/10 bg-black/45 px-5 py-3 backdrop-blur-md">
            <div className="flex items-end gap-2">
              <span className="font-heading text-4xl font-extrabold leading-none tabular-nums sm:text-5xl">
                {speed}
              </span>
              <span className="pb-1 text-[10px] uppercase tracking-[0.24em] text-muted-foreground">km/h</span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
              <Gauge className="h-3 w-3" /> VİTES {gear}
              {hud.airborne ? <span className="text-primary">· HAVADA</span> : null}
            </div>
          </div>

          <div className="hidden w-44 flex-col gap-2 sm:flex">
            <div>
              <div className="mb-1 flex items-center justify-between text-[9px] uppercase tracking-[0.24em] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Flame className="h-3 w-3 text-cyan-300" /> NITRO
                </span>
                <span className="tabular-nums">{Math.round(hud.nitro)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn(
                    "h-full rounded-full bg-gradient-to-r from-cyan-200 to-cyan-500 transition-[width] duration-150",
                    hud.nitroActive && "shadow-[0_0_12px_rgba(80,220,255,0.9)]",
                  )}
                  style={{ width: `${hud.nitro}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-[9px] uppercase tracking-[0.24em] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <ShieldAlert className="h-3 w-3 text-rose-400" /> HASAR
                </span>
                <span className="tabular-nums">{damage}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-200",
                    damage > 70 ? "bg-gradient-to-r from-rose-300 to-rose-600" : "bg-gradient-to-r from-amber-200 to-amber-500",
                  )}
                  style={{ width: `${damage}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* dokunmatik kontroller */}
        <div className="pointer-events-auto flex items-end gap-2 sm:hidden">
          <div className="flex gap-2">
            <TouchBtn onPress={(v) => onControl("left", v)} className="h-14 w-14">
              <ArrowLeft className="h-5 w-5" />
            </TouchBtn>
            <TouchBtn onPress={(v) => onControl("right", v)} className="h-14 w-14">
              <ArrowRight className="h-5 w-5" />
            </TouchBtn>
          </div>
          <div className="flex flex-col gap-2">
            <TouchBtn onPress={(v) => onControl("nitro", v)} className="h-12 w-16 border-cyan-400/40 bg-cyan-500/25">
              <Zap className="h-5 w-5 text-cyan-200" />
            </TouchBtn>
            <TouchBtn onPress={(v) => onControl("throttle", v)} className="h-16 w-16 border-primary/40 bg-primary/25">
              <span className="font-heading text-[11px] font-bold uppercase tracking-widest text-primary">Gaz</span>
            </TouchBtn>
          </div>
        </div>
      </div>

      {/* masaüstü ipucu */}
      <div className="pointer-events-none absolute bottom-2 left-1/2 hidden -translate-x-1/2 text-[10px] uppercase tracking-[0.26em] text-white/35 sm:block">
        A / D · sürüş &nbsp;|&nbsp; W · gaz &nbsp;|&nbsp; SPACE · nitro
      </div>
    </div>
  );
}