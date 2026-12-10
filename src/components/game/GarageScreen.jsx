import { useState } from "react";
import { Check, Cog, Disc3, Shield, Sparkles, Wrench, Zap, Wind } from "lucide-react";
import { CARS, UPGRADES, MAX_UPGRADE, carDamage, carStatsWithUpgrades, getCar, repairCost, upgradeLevel } from "@/game/catalog";
import CarViewer from "@/components/game/CarViewer";
import ScreenShell from "@/components/game/ScreenShell";
import { GameButton, IconBubble, StatBar } from "@/components/game/ui";
import { cn } from "@/lib/utils";

const ICONS = { engine: Cog, turbo: Wind, nitro: Zap, tires: Disc3, brakes: Shield, armor: Wrench };

export default function GarageScreen({ profile, onBack, onSelectCar, onBuyUpgrade, onRepair }) {
  const ownedCars = profile.owned_cars.map(getCar);
  const [selectedId, setSelectedId] = useState(profile.active_car || ownedCars[0]?.id || CARS[0].id);
  const car = getCar(selectedId);
  const stats = carStatsWithUpgrades(car, profile);
  const damage = carDamage(profile, selectedId);
  const cost = repairCost(damage);

  return (
    <ScreenShell title="Garaj" subtitle="Araç & Yükseltme" player={profile} onBack={onBack}>
      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="glass overflow-hidden rounded-[28px]">
          <div className="relative h-[260px] w-full sm:h-[340px]">
            <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,rgba(242,194,92,0.16),transparent_70%)]" />
            <CarViewer car={car} className="h-full w-full" />
            <div className="absolute left-5 top-5">
              <p className="text-[9px] uppercase tracking-[0.34em] text-muted-foreground">{car.brand}</p>
              <h2 className="font-heading text-2xl font-semibold tracking-tight">{car.name}</h2>
              <p className="mt-1 text-[11px] uppercase tracking-[0.22em] text-primary/80">
                {car.tier} SINIFI · {car.topSpeed} km/s
              </p>
            </div>
            <div className="absolute right-5 top-5 rounded-full border border-white/10 bg-black/40 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {profile.active_car === car.id ? "Aktif" : "Seçili"}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3 px-5 pb-5 sm:grid-cols-4">
            <StatBar label="Güç" value={stats.power} />
            <StatBar label="Hızlanma" value={stats.accel} />
            <StatBar label="Tutuş" value={stats.grip} />
            <StatBar label="Nitro" value={stats.nitro} tone="cyan" />
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-white/8 px-5 py-4">
            {ownedCars.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={cn(
                  "rounded-2xl border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition",
                  selectedId === c.id
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground",
                )}
              >
                {c.brand} {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="glass rounded-[24px] p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[9px] uppercase tracking-[0.3em] text-muted-foreground">Araç Durumu</p>
                <p className="mt-1 font-heading text-lg font-semibold">
                  {damage > 0 ? `%${damage} hasar` : "Kusursuz"}
                </p>
              </div>
              <IconBubble icon={Wrench} tone={damage > 60 ? "red" : damage > 0 ? "gold" : "cyan"} />
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/8">
              <div
                className={cn(
                  "h-full rounded-full",
                  damage > 60 ? "bg-gradient-to-r from-rose-300 to-rose-600" : "bg-gradient-to-r from-amber-200 to-amber-500",
                )}
                style={{ width: `${damage}%` }}
              />
            </div>
            <div className="mt-4 flex gap-2">
              <GameButton
                variant="gold"
                size="sm"
                className="flex-1"
                disabled={damage <= 0 || profile.gold < cost}
                onClick={() => onRepair(car.id)}
              >
                {damage > 0 ? `Onar · ${cost.toLocaleString("tr-TR")}` : "Onarım gerekmiyor"}
              </GameButton>
              <GameButton
                variant="glass"
                size="sm"
                className="flex-1"
                disabled={profile.active_car === car.id}
                onClick={() => onSelectCar(car.id)}
              >
                {profile.active_car === car.id ? "Aktif Araç" : "Aracı Seç"}
              </GameButton>
            </div>
          </div>

          <div className="glass rounded-[24px] p-5">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <p className="font-heading text-sm font-semibold tracking-tight">Yükseltmeler</p>
            </div>
            <div className="space-y-2.5">
              {UPGRADES.map((u) => {
                const level = upgradeLevel(profile, car.id, u.id);
                const price = u.prices[Math.min(level, MAX_UPGRADE - 1)];
                const maxed = level >= MAX_UPGRADE;
                const canBuy = !maxed && profile.gold >= price;
                const Icon = ICONS[u.icon] || Cog;
                return (
                  <div
                    key={u.id}
                    className="flex items-center gap-3 rounded-2xl border border-white/7 bg-black/25 px-3 py-2.5"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                      <Icon className="h-4 w-4 text-primary" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold leading-tight">{u.name}</p>
                      <div className="mt-1 flex gap-1">
                        {Array.from({ length: MAX_UPGRADE }).map((_, i) => (
                          <span
                            key={i}
                            className={cn("h-1 w-5 rounded-full", i < level ? "bg-primary" : "bg-white/12")}
                          />
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyUpgrade(car.id, u.id)}
                      className={cn(
                        "rounded-xl px-3 py-1.5 text-[11px] font-bold tabular-nums transition",
                        maxed
                          ? "bg-white/5 text-muted-foreground"
                          : canBuy
                            ? "gold-fill"
                            : "bg-white/5 text-muted-foreground",
                      )}
                    >
                      {maxed ? <Check className="h-3.5 w-3.5" /> : price.toLocaleString("tr-TR")}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </ScreenShell>
  );
}