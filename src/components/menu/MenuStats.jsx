import { Coins, Diamond, Flag, Gauge, Sparkles, Trophy, Wrench } from "lucide-react";
import { CARS } from "@/game/config";
import { formatGold, formatTime, levelFromXp, xpProgress } from "@/lib/gameStore";

function Row({ icon: Icon, label, value, accent }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-menu-border/60 py-2 last:border-0">
      <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-menu-muted">
        <Icon className="h-3.5 w-3.5" /> {label}
      </span>
      <span className={`font-mono text-[12px] font-semibold ${accent ? "text-gold" : "text-menu-ink"}`}>{value}</span>
    </div>
  );
}

export default function MenuStats({ save }) {
  const level = levelFromXp(save.xp);
  const progress = xpProgress(save.xp);
  const car = CARS.find((c) => c.id === save.carId) || CARS[0];

  return (
    <div className="menu-card rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <p className="apex-eyebrow text-gold">Sürücü Profili</p>
        <span className="flex items-center gap-1.5 rounded-full border border-menu-border bg-menu-surface px-2.5 py-1">
          <Sparkles className="h-3 w-3 text-gold" />
          <span className="font-mono text-[11px] font-semibold text-menu-ink">Seviye {level}</span>
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-menu-border bg-menu-surface px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.18em] text-menu-muted">
            <Coins className="h-3 w-3" /> Para
          </p>
          <p className="mt-0.5 font-mono text-[15px] font-bold text-menu-ink">{formatGold(save.money)}</p>
        </div>
        <div className="rounded-xl border border-menu-border bg-menu-surface px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.18em] text-menu-muted">
            <Diamond className="h-3 w-3" /> Elmas
          </p>
          <p className="mt-0.5 font-mono text-[15px] font-bold text-gold">{formatGold(save.diamonds)}</p>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-menu-muted">
          <span>Seviye ilerlemesi</span>
          <span className="font-mono">{Math.round(progress * 100)}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-menu-border">
          <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>

      <div className="mt-3">
        <Row icon={Wrench} label="Araç" value={car.name} />
        <Row icon={Flag} label="Yarış" value={`${save.races} · ${save.wins} galibiyet`} />
        <Row icon={Trophy} label="En iyi tur" value={formatTime(save.bestLap)} />
        <Row icon={Gauge} label="Pist" value="Boğaz · 3.0 km" accent />
      </div>
    </div>
  );
}