import { Camera, Heart, Pause, Zap } from "lucide-react";
import { formatTime } from "@/game/catalog";
import { cn } from "@/lib/utils";

function HoldButton({ onDown, onUp, className, children }) {
  const handleDown = (e) => {
    e.preventDefault();
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* yoksay */
      }
    }
    onDown();
  };
  const handleUp = (e) => {
    e.preventDefault();
    onUp();
  };
  return (
    <button
      type="button"
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onPointerLeave={handleUp}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        "select-none touch-none active:scale-95 transition-transform",
        className
      )}
    >
      {children}
    </button>
  );
}

export default function RaceHud({
  hud,
  track,
  car,
  status,
  count,
  paused,
  onTouch,
  onPause,
  onResume,
  onCamera,
}) {
  const health = hud?.health ?? 100;
  const healthColor =
    health > 60 ? "bg-emerald-400" : health > 30 ? "bg-amber-400" : "bg-red-500";
  const nitro = hud?.nitro ?? 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {/* Nitro hız çizgileri */}
      {hud?.nitroActive && (
        <div className="speed-lines pointer-events-none absolute inset-0 opacity-60" />
      )}

      {/* ÜST SOL */}
      <div className="absolute left-3 top-3 flex flex-col gap-2 sm:left-5 sm:top-5">
        <div className="flex items-stretch gap-2">
          <div className="rounded-2xl border border-white/10 bg-black/55 px-3 py-2 backdrop-blur-md">
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/50">
              Sıra
            </p>
            <p className="font-mono-num text-xl font-bold leading-none text-white">
              {hud?.position ?? 1}
              <span className="text-xs text-white/40">/{hud?.total ?? 1}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/55 px-3 py-2 backdrop-blur-md">
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/50">
              Tur
            </p>
            <p className="font-mono-num text-xl font-bold leading-none text-white">
              {hud?.lap ?? 1}
              <span className="text-xs text-white/40">/{hud?.laps ?? track.laps}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/55 px-3 py-2 backdrop-blur-md">
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/50">
              Süre
            </p>
            <p className="font-mono-num text-sm font-bold leading-none text-white">
              {formatTime(hud?.time || 0)}
            </p>
          </div>
        </div>

        {/* Sağlık */}
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/55 px-3 py-1.5 backdrop-blur-md">
          <Heart className="h-3 w-3 text-white/60" />
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/15">
            <div
              className={cn("h-full rounded-full transition-all", healthColor)}
              style={{ width: `${health}%` }}
            />
          </div>
          <span className="font-mono-num text-[10px] text-white/60">{Math.round(health)}</span>
        </div>
      </div>

      {/* ÜST SAĞ */}
      <div className="pointer-events-auto absolute right-3 top-3 flex items-center gap-2 sm:right-5 sm:top-5">
        <button
          type="button"
          onClick={onCamera}
          aria-label="Kamera değiştir"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-black/55 text-white/80 backdrop-blur-md active:scale-95"
        >
          <Camera className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={paused ? onResume : onPause}
          aria-label="Duraklat"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-black/55 text-white/80 backdrop-blur-md active:scale-95"
        >
          <Pause className="h-4 w-4" />
        </button>
      </div>

      {/* UYARILAR */}
      <div className="absolute left-1/2 top-20 -translate-x-1/2 text-center">
        {hud?.offTrack && (
          <span className="rounded-full bg-amber-500/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-black">
            Pist dışı
          </span>
        )}
        {hud?.drifting && !hud?.offTrack && (
          <span className="rounded-full bg-primary/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-primary-foreground">
            Drift
          </span>
        )}
      </div>

      {/* ALT: HIZ */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-center sm:bottom-6">
        <div className="flex items-end justify-center gap-2">
          <span className="font-mono-num text-5xl font-bold leading-none text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.8)] sm:text-6xl">
            {hud?.speed ?? 0}
          </span>
          <span className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">
            km/s
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-center gap-2">
          <span className="rounded-md border border-white/15 bg-black/50 px-1.5 py-0.5 font-mono-num text-[10px] text-white/70">
            {hud?.gear ?? 1}. vites
          </span>
          <div className="h-1 w-24 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary/60 to-primary"
              style={{ width: `${Math.round((hud?.rpm ?? 0) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* ALT SOL: DİREKSİYON */}
      <div className="pointer-events-auto absolute bottom-4 left-3 flex gap-2 sm:bottom-6 sm:left-5">
        <HoldButton
          onDown={() => onTouch({ left: true })}
          onUp={() => onTouch({ left: false })}
          className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/50 text-2xl text-white backdrop-blur-md"
        >
          ‹
        </HoldButton>
        <HoldButton
          onDown={() => onTouch({ right: true })}
          onUp={() => onTouch({ right: false })}
          className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/50 text-2xl text-white backdrop-blur-md"
        >
          ›
        </HoldButton>
      </div>

      {/* ALT SAĞ: GAZ / FREN / NITRO */}
      <div className="pointer-events-auto absolute bottom-4 right-3 flex items-end gap-2 sm:bottom-6 sm:right-5">
        <HoldButton
          onDown={() => onTouch({ nitro: true })}
          onUp={() => onTouch({ nitro: false })}
          className={cn(
            "flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl border text-[9px] font-bold uppercase tracking-wider backdrop-blur-md",
            nitro > 0.05
              ? "border-primary/60 bg-primary/25 text-primary"
              : "border-white/10 bg-black/50 text-white/40"
          )}
        >
          <Zap className="h-4 w-4" />
          {Math.round(nitro * 100)}
        </HoldButton>
        <HoldButton
          onDown={() => onTouch({ brake: true })}
          onUp={() => onTouch({ brake: false })}
          className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/50 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-md"
        >
          Fren
        </HoldButton>
        <HoldButton
          onDown={() => onTouch({ throttle: true })}
          onUp={() => onTouch({ throttle: false })}
          className="flex h-20 w-20 items-center justify-center rounded-2xl border border-primary/50 bg-primary/85 text-[11px] font-bold uppercase tracking-wider text-primary-foreground backdrop-blur-md"
        >
          Gaz
        </HoldButton>
      </div>

      {/* GERİ SAYIM */}
      {status === "countdown" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/40">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-white/60">
            {track.name} · {car.name}
          </p>
          <p className="font-display text-[7rem] leading-none text-white drop-shadow-[0_0_40px_rgba(47,227,196,0.5)]">
            {count > 0 ? count : "BAŞLA"}
          </p>
          <p className="max-w-xs px-6 text-center text-[11px] leading-relaxed text-white/50">
            Ok tuşları / WASD ile sür · Boşluk el freni · Shift nitro · C kamera
          </p>
        </div>
      )}
    </div>
  );
}