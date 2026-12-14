import { formatGold, formatTime, levelFromXp, xpProgress } from "@/lib/gameStore";
import { Coins, Medal, Timer, Trophy } from "lucide-react";

function Row({ icon: Icon, label, value, accent }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] py-2.5 last:border-0">
      <span className="flex items-center gap-2 text-[12px] text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </span>
      <span className={`font-mono text-[13px] font-semibold tabular-nums ${accent || "text-foreground"}`}>{value}</span>
    </div>
  );
}

export default function MenuStats({ save }) {
  const level = levelFromXp(save.xp);
  const progress = xpProgress(save.xp);

  return (
    <div className="apex-glass apex-noise relative overflow-hidden rounded-2xl p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="apex-eyebrow text-muted-foreground">Sürücü Profili</p>
          <p className="mt-1 font-display text-2xl font-bold uppercase leading-none">
            Seviye {level}
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-1 text-accent">
          <Coins className="h-3.5 w-3.5" />
          <span className="font-mono text-[12px] font-semibold">{formatGold(save.gold)}</span>
        </div>
      </div>

      <div className="mt-4">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-[width] duration-500"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">{save.xp % 1200} / 1200 XP</p>
      </div>

      <div className="mt-3">
        <Row icon={Timer} label="En iyi tur" value={formatTime(save.bestLap)} accent="text-accent" />
        <Row icon={Trophy} label="Yarış / Galibiyet" value={`${save.races} / ${save.wins}`} />
        <Row icon={Medal} label="Pist" value="Boğaz Gecesi" />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          ["3.0", "KM"],
          ["3", "TUR"],
          ["8", "ARAÇ"],
        ].map(([value, label]) => (
          <div key={label} className="rounded-lg border border-white/[0.07] bg-white/[0.02] py-2">
            <p className="font-display text-lg font-bold leading-none">{value}</p>
            <p className="mt-0.5 text-[9px] tracking-[0.2em] text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}