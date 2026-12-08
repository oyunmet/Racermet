import { Coins } from "lucide-react";

export default function RaceHud({ state, engineRef, onPause }) {
  if (!state) return null;
  const {
    speed,
    nitro,
    nitroActive,
    drifting,
    lap,
    laps,
    position,
    totalCars,
    message,
    countdown,
    phase,
    pickups = 0,
  } = state;

  const pct = Math.min(1, speed / 380);
  const ARC = 157;

  return (
    <div className="pointer-events-none absolute inset-0 z-40 select-none">
      {/* top left: position + lap + coins */}
      <div className="absolute left-3 top-3 flex gap-2">
        <div className="glass rounded-xl px-3 py-1.5 text-center">
          <div className="font-display text-2xl font-extrabold italic leading-none text-white">
            {position}
            <span className="text-sm font-bold text-white/40">/{totalCars}</span>
          </div>
          <div className="font-display text-[8px] uppercase tracking-[0.28em] text-white/45">
            Sıra
          </div>
        </div>
        <div className="glass rounded-xl px-3 py-1.5 text-center">
          <div className="font-display text-2xl font-extrabold italic leading-none text-white">
            {lap}
            <span className="text-sm font-bold text-white/40">/{laps}</span>
          </div>
          <div className="font-display text-[8px] uppercase tracking-[0.28em] text-white/45">
            Tur
          </div>
        </div>
        <div className="glass flex items-center gap-1.5 rounded-xl px-2.5 py-1.5">
          <Coins className="h-3.5 w-3.5 text-[#ffc93c]" />
          <span className="font-display text-lg font-extrabold italic leading-none tabular-nums text-white">
            {pickups}
          </span>
        </div>
      </div>

      {/* pause */}
      <button
        onClick={onPause}
        className="pointer-events-auto absolute right-3 top-3 rounded-lg border border-white/15 bg-black/45 px-3 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.25em] text-white/75 backdrop-blur transition hover:border-white/35 hover:text-white"
      >
        Duraklat
      </button>

      {/* message */}
      {message && (
        <div className="absolute left-1/2 top-[26%] -translate-x-1/2 text-center">
          <p className="font-display text-2xl font-extrabold uppercase italic tracking-wide text-primary drop-shadow-[0_0_18px_rgba(255,138,13,0.65)] sm:text-3xl">
            {message.text}
          </p>
          {message.sub && (
            <p className="font-display text-[11px] uppercase tracking-[0.3em] text-white/60">
              {message.sub}
            </p>
          )}
        </div>
      )}

      {/* countdown */}
      {phase === "countdown" && countdown >= 0 && (
        <div className="absolute inset-0 grid place-items-center">
          <div
            key={countdown}
            className="font-display text-[22vw] font-extrabold italic leading-none text-white/90 drop-shadow-[0_0_40px_rgba(255,138,13,0.6)] sm:text-[140px]"
          >
            {countdown > 0 ? countdown : "GİT!"}
          </div>
        </div>
      )}

      {/* speed + nitro */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-center">
        <div className="relative mx-auto h-[70px] w-[128px]">
          <svg viewBox="0 0 120 68" className="absolute inset-0 h-full w-full">
            <defs>
              <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#2de1c2" />
                <stop offset="55%" stopColor="#ffc93c" />
                <stop offset="100%" stopColor="#ff3d7f" />
              </linearGradient>
            </defs>
            <path
              d="M 10 60 A 50 50 0 0 1 110 60"
              fill="none"
              stroke="rgba(255,255,255,0.13)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 10 60 A 50 50 0 0 1 110 60"
              fill="none"
              stroke="url(#gaugeGrad)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={ARC}
              strokeDashoffset={ARC * (1 - pct)}
            />
          </svg>
          <div className="absolute inset-x-0 bottom-0">
            <div className="font-display text-3xl font-extrabold italic leading-none tabular-nums text-white">
              {speed}
            </div>
            <div className="font-display text-[8px] uppercase tracking-[0.3em] text-white/40">
              km/s
            </div>
          </div>
        </div>

        <div className="mx-auto mt-1 w-[128px]">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full"
              style={{
                width: `${nitro}%`,
                background: nitroActive
                  ? "linear-gradient(90deg,#8ae9ff,#2de1c2)"
                  : "linear-gradient(90deg,#2de1c2,#ffc93c)",
                boxShadow: nitroActive ? "0 0 14px rgba(45,225,194,0.9)" : "none",
              }}
            />
          </div>
          <div className="mt-0.5 flex items-center justify-between font-display text-[8px] uppercase tracking-[0.25em] text-white/35">
            <span>Nitro</span>
            <span className={drifting ? "text-accent" : ""}>{drifting ? "Drift" : ""}</span>
          </div>
        </div>
      </div>
    </div>
  );
}