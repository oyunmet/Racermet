import { Star, Trophy, Coins, RotateCcw, Home, Play, Smartphone } from "lucide-react";

const fmt = (t) => {
  if (t == null || !isFinite(t)) return "--:--";
  const m = Math.floor(t / 60);
  const s = (t % 60).toFixed(2).padStart(5, "0");
  return `${m}:${s}`;
};

export function ResultsOverlay({ result, onRestart, onExit }) {
  const won = result.position === 1;
  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-black/60 px-4 py-6 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-y-auto rounded-2xl border border-white/12 bg-[#0b1220]/95 p-5 shadow-[0_40px_90px_-30px_rgba(0,0,0,1)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.35em] text-accent">
              Yarış Bitti
            </p>
            <h2 className="font-display text-3xl font-extrabold uppercase italic leading-none text-white">
              {won ? "Zafer!" : `${result.position}. Sıra`}
            </h2>
          </div>
          <div className="text-right">
            <p className="font-display text-[10px] uppercase tracking-[0.3em] text-white/40">
              Süre
            </p>
            <p className="font-display text-xl font-bold italic tabular-nums text-white">
              {fmt(result.time)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-primary/40 bg-[#ff8a0d]/12 py-3">
          {[1, 2, 3].map((i) => (
            <Star
              key={i}
              className={`h-7 w-7 ${i <= result.stars ? "fill-primary text-primary" : "text-white/15"}`}
            />
          ))}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2">
            <p className="font-display text-[9px] uppercase tracking-[0.22em] text-white/40">
              Drift
            </p>
            <p className="font-display text-lg font-bold italic text-white">{result.driftScore}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2">
            <p className="font-display text-[9px] uppercase tracking-[0.22em] text-white/40">
              Altın
            </p>
            <p className="flex items-center gap-1 font-display text-lg font-bold italic text-[#ffc93c]">
              {result.pickups || 0}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2">
            <p className="font-display text-[9px] uppercase tracking-[0.22em] text-white/40">
              Ödül
            </p>
            <p className="flex items-center gap-1 font-display text-lg font-bold italic text-primary">
              <Coins className="h-4 w-4" /> {result.coins}
            </p>
          </div>
        </div>

        <div className="mt-3 space-y-1">
          {result.results.map((r) => (
            <div
              key={r.position}
              className={`flex items-center gap-2 rounded-lg px-2 py-1 text-sm ${
                r.isPlayer ? "bg-[#ff8a0d]/15 text-primary" : "text-white/45"
              }`}
            >
              <span className="w-5 font-display font-bold italic">{r.position}</span>
              <span className="flex-1 truncate font-display uppercase tracking-wide text-white/80">
                {r.name}
              </span>
              <span className="font-display tabular-nums text-xs">{fmt(r.time)}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={onRestart}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 py-3 font-display text-sm font-bold uppercase tracking-widest text-white/70 transition hover:border-white/40 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" /> Tekrar
          </button>
          <button
            onClick={onExit}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc25a] to-[#f07a08] py-3 font-display text-sm font-bold uppercase tracking-widest text-black shadow-[0_18px_38px_-18px_rgba(240,122,8,0.95)]"
          >
            <Home className="h-4 w-4" /> Devam
          </button>
        </div>
      </div>
    </div>
  );
}

export function PauseOverlay({ onResume, onRestart, onExit, trackName }) {
  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-black/60 px-6 backdrop-blur-sm">
      <div className="w-full max-w-xs rounded-2xl border border-white/12 bg-[#0b1220]/95 p-5 text-center shadow-[0_40px_90px_-30px_rgba(0,0,0,1)]">
        <Trophy className="mx-auto h-6 w-6 text-primary" />
        <h2 className="mt-2 font-display text-2xl font-extrabold uppercase italic leading-none text-white">
          Mola
        </h2>
        <p className="mt-1 font-display text-[10px] uppercase tracking-[0.3em] text-white/40">
          {trackName}
        </p>
        <div className="mt-4 space-y-2">
          <button
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc25a] to-[#f07a08] py-3 font-display text-sm font-bold uppercase tracking-widest text-black shadow-[0_18px_38px_-18px_rgba(240,122,8,0.95)]"
          >
            <Play className="h-4 w-4" /> Devam Et
          </button>
          <button
            onClick={onRestart}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 py-3 font-display text-sm font-bold uppercase tracking-widest text-white/70 transition hover:border-white/40 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" /> Yeniden Başlat
          </button>
          <button
            onClick={onExit}
            className="w-full rounded-xl py-2 font-display text-xs font-semibold uppercase tracking-[0.25em] text-white/40 transition hover:text-white"
          >
            Yarıştan Çık
          </button>
        </div>
      </div>
    </div>
  );
}

export function RotateNotice() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-16 z-40 -translate-x-1/2 rounded-full border border-white/25 bg-black/55 px-3 py-1.5 backdrop-blur">
      <p className="flex items-center gap-1.5 whitespace-nowrap font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-white/85">
        <Smartphone className="h-3.5 w-3.5 rotate-90 text-[#ffcf6b]" />
        Yatay çevir · daha geniş görüş
      </p>
    </div>
  );
}