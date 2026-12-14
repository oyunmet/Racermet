import { formatLap } from "@/game/utils";

const R = 74;
const CIRC = 2 * Math.PI * R;
const SWEEP = 0.74;

export default function Speedometer({ speed = 0, gear = 1, rpm = 900, nitro = 0, boost = false }) {
  const pct = Math.min(1, speed / 320);
  const arc = CIRC * SWEEP;
  const needle = 140 + SWEEP * 360 * pct;
  const gearLabel = gear === 0 ? "R" : String(gear);

  return (
    <div className="relative h-[168px] w-[168px] sm:h-[204px] sm:w-[204px]">
      <svg viewBox="0 0 200 200" className="h-full w-full">
        <defs>
          <linearGradient id="speedGrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#f5d98b" />
            <stop offset="55%" stopColor="#e0a52a" />
            <stop offset="100%" stopColor="#e11d2b" />
          </linearGradient>
        </defs>
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${arc} ${CIRC}`}
          transform="rotate(140 100 100)"
        />
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke="url(#speedGrad)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${arc * pct} ${CIRC}`}
          transform="rotate(140 100 100)"
          style={{ transition: "stroke-dasharray 0.12s linear" }}
        />
        {Array.from({ length: 11 }).map((_, i) => {
          const angle = ((140 + (SWEEP * 360 * i) / 10) * Math.PI) / 180;
          const x1 = 100 + Math.cos(angle) * 60;
          const y1 = 100 + Math.sin(angle) * 60;
          const x2 = 100 + Math.cos(angle) * 66;
          const y2 = 100 + Math.sin(angle) * 66;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,0.28)" strokeWidth="1.4" />;
        })}
        <line
          x1="100"
          y1="100"
          x2={100 + Math.cos((needle * Math.PI) / 180) * 54}
          y2={100 + Math.sin((needle * Math.PI) / 180) * 54}
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.9"
        />
        <circle cx="100" cy="100" r="3.4" fill="#ffffff" opacity="0.85" />
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2">
        <span
          className={`font-mono text-[34px] font-semibold leading-none tabular-nums sm:text-[42px] ${
            boost ? "text-accent" : "text-white"
          }`}
        >
          {Math.round(speed)}
        </span>
        <span className="mt-0.5 text-[9px] tracking-[0.28em] text-white/50">KM/H</span>
        <div className="mt-1.5 flex items-center gap-1.5">
          <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white/90">
            {gearLabel}
          </span>
          <div className="h-1 w-14 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.min(100, (rpm / 8000) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="absolute -bottom-1 left-1/2 w-28 -translate-x-1/2">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-[width] duration-150 ${
              boost ? "bg-[#63b8ff]" : "bg-accent"
            }`}
            style={{ width: `${Math.round(nitro * 100)}%` }}
          />
        </div>
      </div>
      <span className="sr-only">{formatLap(0)}</span>
    </div>
  );
}