import { Lock, ShoppingBag } from "lucide-react";
import { CARS } from "@/game/catalog";
import ScreenShell from "@/components/game/ScreenShell";
import { GameButton } from "@/components/game/ui";
import { cn } from "@/lib/utils";

const TIER_STYLE = {
  D: "border-slate-400/30 text-slate-300",
  C: "border-emerald-400/30 text-emerald-300",
  B: "border-sky-400/30 text-sky-300",
  A: "border-violet-400/30 text-violet-300",
  S: "border-primary/40 text-primary",
};

export default function ShopScreen({ profile, onBack, onBuyCar, onSelectCar }) {
  return (
    <ScreenShell title="Mağaza" subtitle="Araç Galerisi" player={profile} onBack={onBack}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CARS.map((car) => {
          const owned = profile.owned_cars.includes(car.id);
          const active = profile.active_car === car.id;
          const affordable = profile.gold >= car.price;
          return (
            <div key={car.id} className="glass group relative overflow-hidden rounded-[26px] p-5">
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-25 blur-3xl transition group-hover:opacity-45"
                style={{ background: car.color }}
              />
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.3em] text-muted-foreground">{car.brand}</p>
                  <h3 className="font-heading text-lg font-semibold leading-tight">{car.name}</h3>
                </div>
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest",
                    TIER_STYLE[car.tier],
                  )}
                >
                  {car.tier}
                </span>
              </div>

              <div className="relative my-4 flex h-24 items-center justify-center">
                <div
                  className="h-16 w-full max-w-[180px] rounded-[40%] opacity-90 blur-[2px]"
                  style={{
                    background: `radial-gradient(60% 70% at 50% 60%, ${car.color}, transparent 75%)`,
                  }}
                />
                <div
                  className="absolute h-10 w-40 rounded-full"
                  style={{
                    background: `linear-gradient(180deg, ${car.accent}22, ${car.color})`,
                    boxShadow: `0 18px 40px -18px ${car.color}`,
                  }}
                />
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  ["GÜÇ", car.stats.power],
                  ["HIZ", car.stats.accel],
                  ["TUT", car.stats.grip],
                  ["NIT", car.stats.nitro],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-[8px] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
                    <p className="font-heading text-[13px] font-semibold tabular-nums">{value.toFixed(1)}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-muted-foreground">Fiyat</p>
                  <p className="font-heading text-sm font-bold tabular-nums">
                    {car.price === 0 ? "Başlangıç" : `${car.price.toLocaleString("tr-TR")} ₺`}
                  </p>
                </div>
                {active ? (
                  <span className="rounded-2xl border border-primary/40 bg-primary/12 px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-primary">
                    Aktif
                  </span>
                ) : owned ? (
                  <GameButton variant="glass" size="sm" onClick={() => onSelectCar(car.id)}>
                    Kullan
                  </GameButton>
                ) : (
                  <GameButton
                    variant="gold"
                    size="sm"
                    icon={affordable ? ShoppingBag : Lock}
                    disabled={!affordable}
                    onClick={() => onBuyCar(car.id)}
                  >
                    Satın Al
                  </GameButton>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ScreenShell>
  );
}