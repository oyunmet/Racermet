import { createFileRoute } from "@tanstack/react-router";
import { Coins, Gauge, Lock, PaintBucket, Wrench, Zap } from "lucide-react";
import Layout from "@/components/Layout";
import GaragePreview from "@/components/GaragePreview";
import { Image } from "@/components/ui/image";
import { CARS, PAINTS, formatGold, getCar, getPaint } from "@/game/catalog";
import {
  MAX_UPGRADE,
  UPGRADE_KEYS,
  UPGRADE_LABELS,
  buyCar,
  buyUpgrade,
  carPaintId,
  carUpgrades,
  setPaint as setPaintInSave,
  upgradeCost,
  useSave,
} from "@/lib/gameStore";
import { cn } from "@/lib/utils";

const STUDIO =
  "https://media.base44.com/images/public/6b1bc296c0f729c0e1284c44/a33eb0d0ba15d23a2c49f9f31d3d16a1_generated_image.png";

export const Route = createFileRoute("/garaj")({
  head: () => ({
    meta: [
      { title: "Garaj — APEX ANADOLU" },
      { name: "description", content: "Araç seç, boya değiştir, motor ve lastik yükselt." },
    ],
  }),
  component: GaragePage,
});

function StatRow({ label, value }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-14 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary/60 to-primary"
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
      <span className="w-7 text-right font-mono-num text-[10px] text-muted-foreground">
        {Math.round(value)}
      </span>
    </div>
  );
}

function GaragePage() {
  const [save, updateSave] = useSave();

  if (!save) {
    return (
      <Layout>
        <div className="py-24 text-center text-sm text-muted-foreground">Garaj açılıyor…</div>
      </Layout>
    );
  }

  const activeId = save.activeCar;
  const car = getCar(activeId);
  const paintId = carPaintId(save, activeId);
  const paint = getPaint(paintId);
  const upgrades = carUpgrades(save, activeId);

  const upgradeBoost = {
    speed: (upgrades.engine / MAX_UPGRADE) * 8,
    accel: (upgrades.engine / MAX_UPGRADE) * 10,
    grip: (upgrades.tires / MAX_UPGRADE) * 10,
    brake: (upgrades.brakes / MAX_UPGRADE) * 10,
  };

  return (
    <Layout>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-primary">
            Atölye
          </p>
          <h1 className="mt-2 font-display text-4xl leading-none text-foreground sm:text-5xl">
            GARAJ
          </h1>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1.5">
          <Coins className="h-4 w-4 text-[hsl(var(--gold))]" />
          <span className="font-mono-num text-sm font-semibold">{formatGold(save.gold)}</span>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        {/* ÖNİZLEME */}
        <div className="relative overflow-hidden rounded-3xl border border-border/70 lg:col-span-3">
          <Image src={STUDIO} alt="Stüdyo" className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-background/85 via-background/20 to-transparent" />
          <div className="relative h-[280px] w-full sm:h-[360px]">
            <GaragePreview car={car} paint={paint} />
          </div>
          <div className="relative flex items-end justify-between gap-4 px-5 pb-5">
            <div>
              <h2 className="font-display text-4xl leading-none text-foreground">{car.name}</h2>
              <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-primary">
                {car.klass}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono-num text-lg font-semibold text-foreground">
                {car.topSpeed}
              </p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                km/s
              </p>
            </div>
          </div>
        </div>

        {/* BOYA + STAT */}
        <div className="rounded-3xl border border-border/70 bg-card/60 p-5 lg:col-span-2">
          <div className="flex items-center gap-2">
            <PaintBucket className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Boya
            </h3>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {PAINTS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-label={p.name}
                onClick={() => updateSave((prev) => setPaintInSave(prev, activeId, p.id))}
                className={cn(
                  "group relative flex h-11 items-center justify-center rounded-xl border transition-all",
                  paintId === p.id
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border/60 hover:border-border"
                )}
              >
                <span
                  className="h-6 w-6 rounded-full border border-white/20"
                  style={{ background: p.hex }}
                />
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">{paint.name}</p>

          <div className="mt-5 space-y-2.5">
            <StatRow label="Hız" value={car.stats.speed + upgradeBoost.speed} />
            <StatRow label="İvme" value={car.stats.accel + upgradeBoost.accel} />
            <StatRow label="Tutuş" value={car.stats.grip + upgradeBoost.grip} />
            <StatRow label="Fren" value={car.stats.brake + upgradeBoost.brake} />
          </div>

          <p className="mt-4 border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">
            {car.blurb}
          </p>
        </div>
      </div>

      {/* YÜKSELTMELER */}
      <section className="mt-6 rounded-3xl border border-border/70 bg-card/60 p-5">
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-primary" />
          <h3 className="font-display text-2xl leading-none text-foreground">Yükseltmeler</h3>
          <span className="ml-auto text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            {car.name}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {UPGRADE_KEYS.map((key) => {
            const level = upgrades[key] || 0;
            const maxed = level >= MAX_UPGRADE;
            const cost = upgradeCost(level);
            const affordable = save.gold >= cost;
            return (
              <div
                key={key}
                className="rounded-2xl border border-border/60 bg-secondary/30 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">
                    {UPGRADE_LABELS[key]}
                  </span>
                  <span className="font-mono-num text-[11px] text-muted-foreground">
                    {level}/{MAX_UPGRADE}
                  </span>
                </div>
                <div className="mt-2 flex gap-1">
                  {Array.from({ length: MAX_UPGRADE }).map((_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1.5 flex-1 rounded-full",
                        i < level ? "bg-primary" : "bg-border"
                      )}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  disabled={maxed || !affordable}
                  onClick={() => updateSave((prev) => buyUpgrade(prev, activeId, key))}
                  className={cn(
                    "mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider transition-colors",
                    maxed
                      ? "bg-secondary text-muted-foreground"
                      : affordable
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground/60"
                  )}
                >
                  {maxed ? (
                    "Tam seviye"
                  ) : (
                    <>
                      <Zap className="h-3 w-3" /> {formatGold(cost)} altın
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ARAÇ LİSTESİ */}
      <section className="mt-8">
        <div className="flex items-end justify-between">
          <h3 className="font-display text-2xl leading-none text-foreground">Koleksiyon</h3>
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            {save.cars.length}/{CARS.length} sahip
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CARS.map((item) => {
            const owned = save.cars.includes(item.id);
            const active = save.activeCar === item.id;
            const canBuy = save.gold >= item.price;
            return (
              <div
                key={item.id}
                className={cn(
                  "rounded-2xl border p-4 transition-colors",
                  active
                    ? "border-primary/60 bg-primary/5"
                    : "border-border/60 bg-card/50 hover:border-border"
                )}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-display text-2xl leading-none text-foreground">
                      {item.name}
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                      {item.klass}
                    </p>
                  </div>
                  {!owned && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <Gauge className="h-3 w-3 text-muted-foreground" />
                  <span className="font-mono-num text-[11px] text-muted-foreground">
                    {item.topSpeed} km/s
                  </span>
                </div>

                <div className="mt-3">
                  {owned ? (
                    <button
                      type="button"
                      disabled={active}
                      onClick={() =>
                        updateSave((prev) => ({ ...prev, activeCar: item.id }))
                      }
                      className={cn(
                        "h-9 w-full rounded-full text-[11px] font-semibold uppercase tracking-wider",
                        active
                          ? "bg-secondary text-muted-foreground"
                          : "border border-border text-foreground hover:border-primary/60 hover:text-primary"
                      )}
                    >
                      {active ? "Aktif araç" : "Seç"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => updateSave((prev) => buyCar(prev, item))}
                      className={cn(
                        "flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider",
                        canBuy
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground/60"
                      )}
                    >
                      <Coins className="h-3 w-3" /> {formatGold(item.price)}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </Layout>
  );
}