import { createFileRoute } from "@tanstack/react-router";
import { Check, Coins, Lock, Palette, Zap } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/AppShell";
import TopBar from "@/components/game/TopBar";
import CarPreview from "@/components/game/CarPreview";
import StatBar from "@/components/game/StatBar";
import { CARS, PAINTS, getCar, getPaint } from "@/game/cars";
import { buyCar, selectCar, setPaint, useProfile } from "@/lib/gameStore";
import { UPGRADE_DEFS, upgradeCost, carUpgrades } from "@/game/upgrades";
import { buyUpgrade } from "@/lib/gameStore";


export const Route = createFileRoute("/garaj")({
  ssr: false,
  head: () => ({ meta: [{ title: "Garaj · APEX ANADOLU" }] }),
  component: GaragePage,
});

function GaragePage() {
  const profile = useProfile();
  const car = getCar(profile.selectedCar);
  const paint = getPaint(profile.paints?.[car.id] || car.defaultPaint);
  const owned = profile.ownedCars.includes(car.id);
 const ups = carUpgrades(profile, car.id);
 const handleUpgrade = (key) => {
 const cur = ups[key] || 0;
 if (cur >= 5) return toast.error("Maksimum seviye");
 if (buyUpgrade(car.id, key)) toast.success(`${UPGRADE_DEFS.find((u) => u.key ===
key).name} Sv ${cur + 1}`);
 else toast.error("Yeterli altın yok");
 };

  const handleBuy = () => {
    if (owned) return;
    const ok = buyCar(car);
    if (ok) toast.success(`${car.name} garajına eklendi`);
    else toast.error("Yeterli altın yok");
  };

  return (
    <AppShell wide>
      <TopBar title="Garaj" back="/" />

      <div className="grid flex-1 gap-5 lg:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-[radial-gradient(120%_90%_at_50%_0%,#1b2740,#070b12_70%)] shadow-[0_32px_70px_-40px_rgba(0,0,0,1)]">
            <div className="pointer-events-none absolute inset-x-10 bottom-6 h-24 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,138,13,0.28),transparent)] blur-xl" />
            <CarPreview
              body={paint.body}
              accent={paint.accent}
              className="h-[230px] w-full sm:h-[300px]"
            />
            <div className="pointer-events-none absolute left-4 top-4">
              <p className="font-display text-[10px] uppercase tracking-[0.32em] text-primary">
                {car.tag}
              </p>
              <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-white">
                {car.name}
              </h2>
            </div>
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 space-y-1.5">
              <StatBar label="Hız" value={car.stats.speed} />
              <StatBar label="Hızlanma" value={car.stats.accel} />
              <StatBar label="Yol Tutuş" value={car.stats.grip} tone="accent" />
              <StatBar label="Nitro" value={car.stats.nitro} tone="accent" />
            </div>
          </div>

          <p className="px-1 text-xs leading-relaxed text-white/50">{car.desc}</p>

          <div className="panel rounded-2xl p-3">
            <div className="mb-2 flex items-center gap-2">
              <Palette className="h-3.5 w-3.5 text-white/40" />
              <span className="font-display text-[10px] uppercase tracking-[0.3em] text-white/45">
                Renk · {PAINTS.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PAINTS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPaint(car.id, p.id)}
                  title={p.name}
                  className={`relative h-9 w-9 rounded-full border-2 transition ${
                    paint.id === p.id
                      ? "border-primary scale-105 shadow-[0_0_0_3px_rgba(255,138,13,0.22)]"
                      : "border-white/15 hover:border-white/40"
                  }`}
                  style={{ background: `linear-gradient(135deg, ${p.body}, ${p.accent})` }}
                >
                  {paint.id === p.id && (
                    <Check className="absolute inset-0 m-auto h-4 w-4 text-white drop-shadow" />
                  )}
                </button>
              ))}
            </div>
          </div>
{owned && (
 <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
 <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-widest
text-white/80">
 Yükseltmeler
 </h3>
 <div className="grid gap-2.5">
 {UPGRADE_DEFS.map((u) => {
 const lvl = ups[u.key] || 0;
 const maxed = lvl >= 5;
 return (
 <button
 key={u.key}
 onClick={() => handleUpgrade(u.key)}
 disabled={maxed}
 className="flex items-center gap-3 rounded-2xl border border-white/10
bg-white/[0.04] p-3 text-left transition hover:border-white/25 disabled:opacity-50"
 >
 <div className="flex-1">
 <div className="flex items-center justify-between">
 <span className="font-display text-sm font-bold uppercase trackingwide text-white">
 {u.name}
 </span>
 <span className="font-display text-xs text-white/45">Sv
{lvl}/5</span>
 </div>
 <div className="mt-1.5 flex gap-1">
 {[1, 2, 3, 4, 5].map((i) => (
 <div
 key={i}
 className={`h-1.5 flex-1 rounded-full ${i <= lvl ? "bg-
[#2de1c2]" : "bg-white/10"}`}
 />
 ))}
 </div>
 </div>
 <span className="font-display text-sm font-bold text-[#ffc93c]">
 {maxed ? "MAX" : upgradeCost(lvl)}
 </span>
 </button>
 );
 })}
 </div>
 </div>
 )}

          {owned ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/10 py-3 font-display text-sm font-bold uppercase tracking-widest text-accent">
              <Check className="h-4 w-4" />
              {profile.selectedCar === car.id ? "Seçili Araç" : "Bu Araç Sende"}
            </div>
          ) : (
            <button
              onClick={handleBuy}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc25a] to-[#f07a08] py-3 font-display text-sm font-bold uppercase tracking-widest text-black shadow-[0_18px_38px_-18px_rgba(240,122,8,0.95)] transition hover:brightness-105"
            >
              <Coins className="h-4 w-4" />
              Satın Al · {car.price.toLocaleString("tr-TR")}
            </button>
          )}
        </div>

        <div className="space-y-2">
          {CARS.map((c) => {
            const isOwned = profile.ownedCars.includes(c.id);
            const isSelected = profile.selectedCar === c.id;
            const p = getPaint(profile.paints?.[c.id] || c.defaultPaint);
            return (
              <button
                key={c.id}
                onClick={() => {
                  if (isOwned) {
                    selectCar(c.id);
                  } else {
                    const ok = buyCar(c);
                    if (ok) toast.success(`${c.name} garajına eklendi`);
                    else toast.error("Yeterli altın yok");
                  }
                }}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? "border-primary/60 bg-gradient-to-r from-[#ff8a0d]/22 to-transparent"
                    : "border-white/10 bg-white/[0.035] hover:border-white/25 hover:bg-white/[0.06]"
                }`}
              >
                <div
                  className="h-10 w-10 shrink-0 rounded-lg border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                  style={{ background: `linear-gradient(135deg, ${p.body}, ${p.accent})` }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-display text-base font-bold uppercase italic leading-none text-white">
                      {c.name}
                    </p>
                    {isSelected && (
                      <span className="rounded bg-primary/20 px-1.5 py-0.5 font-display text-[8px] uppercase tracking-widest text-primary">
                        Aktif
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-display text-[9px] uppercase tracking-[0.2em] text-white/35">
                      {c.tag}
                    </span>
                    <span className="flex items-center gap-1 font-display text-[10px] text-white/40">
                      <Zap className="h-2.5 w-2.5" /> {c.stats.speed}
                    </span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  {isOwned ? (
                    <span className="font-display text-[10px] uppercase tracking-widest text-accent">
                      Sahip
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 font-display text-xs font-bold text-primary">
                      {profile.coins < c.price && <Lock className="h-3 w-3 text-white/35" />}
                      {c.price.toLocaleString("tr-TR")}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}