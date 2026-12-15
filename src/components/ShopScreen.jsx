import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Coins, Diamond, Gauge, ShoppingBag, Sparkles, Wrench, Zap } from "lucide-react";
import { toast } from "sonner";
import { ACCESSORIES, CARS, MAX_UPGRADE_LEVEL, UPGRADES, UPGRADE_COST } from "@/game/config";
import { formatGold, loadSave, writeSave } from "@/lib/gameStore";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "cars", label: "Arabalar", icon: Gauge },
  { id: "accessories", label: "Aksesuar", icon: Sparkles },
  { id: "upgrades", label: "Yükseltme", icon: Wrench },
];

function Price({ price, currency, afford }) {
  const Icon = currency === "diamonds" ? Diamond : Coins;
  return (
    <span className={cn("flex items-center gap-1 font-mono text-[12px] font-semibold", afford ? "text-menu-ink" : "text-destructive")}>
      <Icon className="h-3.5 w-3.5" /> {formatGold(price)}
    </span>
  );
}

export default function ShopScreen() {
  const [save, setSave] = useState(null);
  const [tab, setTab] = useState("cars");

  useEffect(() => {
    setSave(loadSave());
    const onSave = (event) => setSave(event.detail);
    window.addEventListener("apex-save", onSave);
    return () => window.removeEventListener("apex-save", onSave);
  }, []);

  if (!save) return <div className="min-h-[100dvh] bg-menu-bg" />;

  const buyCar = (car) => {
    if (save.ownedCars.includes(car.id)) {
      setSave(writeSave({ carId: car.id }));
      toast.success(`${car.name} seçildi`);
      return;
    }
    if (save.money < car.price) {
      toast.error(`Yetersiz para — ${formatGold(car.price - save.money)} daha gerekli.`);
      return;
    }
    setSave(writeSave({ money: save.money - car.price, ownedCars: [...save.ownedCars, car.id], carId: car.id }));
    toast.success(`${car.name} satın alındı`);
  };

  const buyAccessory = (item) => {
    const owned = !!save.accessories[item.id];
    if (owned) {
      setSave(writeSave({ accessories: { ...save.accessories, [item.id]: false } }));
      toast(`${item.name} kaldırıldı`);
      return;
    }
    const balance = item.currency === "diamonds" ? save.diamonds : save.money;
    if (balance < item.price) {
      toast.error(`Yetersiz ${item.currency === "diamonds" ? "elmas" : "para"}.`);
      return;
    }
    setSave(
      writeSave({
        [item.currency === "diamonds" ? "diamonds" : "money"]: balance - item.price,
        accessories: { ...save.accessories, [item.id]: true },
      })
    );
    toast.success(`${item.name} takıldı`);
  };

  const buyUpgrade = (upgrade) => {
    const level = save.upgrades[upgrade.key] || 0;
    if (level >= MAX_UPGRADE_LEVEL) return;
    const cost = UPGRADE_COST(level);
    if (save.money < cost) {
      toast.error(`Yetersiz para — ${formatGold(cost - save.money)} daha gerekli.`);
      return;
    }
    setSave(writeSave({ money: save.money - cost, upgrades: { ...save.upgrades, [upgrade.key]: level + 1 } }));
    toast.success(`${upgrade.name} seviye ${level + 1}`);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-menu-bg text-menu-ink">
      <div className="absolute inset-x-0 top-0 h-[3px] menu-gold-rule" />
      <div className="mx-auto w-full max-w-[1100px] px-4 py-5 sm:px-8 sm:py-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              aria-label="Menüye dön"
              className="apex-btn h-9 w-9 rounded-full border border-menu-border bg-menu-surface text-menu-ink hover:border-gold"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="apex-eyebrow text-gold">Apex Anadolu</p>
              <h1 className="font-display text-3xl font-extrabold uppercase leading-none sm:text-4xl">Mağaza</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-menu-border bg-menu-surface px-3 py-1.5">
              <Coins className="h-3.5 w-3.5 text-gold" />
              <span className="font-mono text-[12px] font-semibold">{formatGold(save.money)}</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-menu-border bg-menu-surface px-3 py-1.5">
              <Diamond className="h-3.5 w-3.5 text-gold" />
              <span className="font-mono text-[12px] font-semibold">{formatGold(save.diamonds)}</span>
            </div>
          </div>
        </header>

        <div className="mt-5 flex gap-1 rounded-xl border border-menu-border bg-menu-surface p-1">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-pressed={active}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
                  active ? "bg-menu-ink text-gold-soft" : "text-menu-muted hover:text-menu-ink"
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {item.label}
              </button>
            );
          })}
        </div>

        {tab === "cars" && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CARS.map((car) => {
              const owned = save.ownedCars.includes(car.id);
              const selected = save.carId === car.id;
              const afford = save.money >= car.price;
              return (
                <article
                  key={car.id}
                  className={cn(
                    "menu-card relative overflow-hidden rounded-2xl p-4",
                    selected && "border-gold ring-1 ring-gold/40"
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.22em] text-menu-muted">{car.tier}</p>
                      <h2 className="font-display text-xl font-bold uppercase leading-none">{car.name}</h2>
                    </div>
                    {selected && (
                      <span className="flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-gold">
                        <Check className="h-3 w-3" /> Seçili
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-menu-muted">{car.desc}</p>

                  <div className="mt-3 flex gap-3 text-[10px] uppercase tracking-[0.12em] text-menu-muted">
                    <span className="flex items-center gap-1">
                      <Zap className="h-3 w-3 text-gold" /> Güç {Math.round(car.power * 100)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Gauge className="h-3 w-3 text-gold" /> Tutuş {Math.round(car.grip * 100)}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    {owned ? (
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-menu-muted">
                        {selected ? "Garajda" : "Sahipsin"}
                      </span>
                    ) : (
                      <Price price={car.price} currency="money" afford={afford} />
                    )}
                    <button
                      type="button"
                      onClick={() => buyCar(car)}
                      disabled={selected || (!owned && !afford)}
                      className={cn(
                        "apex-btn rounded-lg px-3 py-2 text-[11px]",
                        selected
                          ? "cursor-default border border-menu-border text-menu-muted"
                          : owned
                            ? "bg-menu-ink text-gold-soft"
                            : afford
                              ? "bg-gold text-menu-surface hover:bg-gold/90"
                              : "cursor-not-allowed border border-menu-border text-menu-muted"
                      )}
                    >
                      {selected ? "Seçili" : owned ? "Seç" : "Satın al"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === "accessories" && (
          <div className="mt-4 space-y-2">
            {ACCESSORIES.map((item) => {
              const owned = !!save.accessories[item.id];
              const balance = item.currency === "diamonds" ? save.diamonds : save.money;
              const afford = balance >= item.price;
              return (
                <div
                  key={item.id}
                  className="menu-card flex items-center gap-3 rounded-2xl px-4 py-3"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-display text-[16px] font-bold uppercase leading-none">{item.name}</p>
                      {owned && (
                        <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-gold">
                          Takılı
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-menu-muted">{item.desc}</p>
                  </div>
                  {!owned && <Price price={item.price} currency={item.currency} afford={afford} />}
                  <button
                    type="button"
                    onClick={() => buyAccessory(item)}
                    disabled={!owned && !afford}
                    className={cn(
                      "apex-btn shrink-0 rounded-lg px-3 py-2 text-[11px]",
                      owned
                        ? "border border-menu-border text-menu-ink"
                        : afford
                          ? "bg-gold text-menu-surface hover:bg-gold/90"
                          : "cursor-not-allowed border border-menu-border text-menu-muted"
                    )}
                  >
                    {owned ? "Çıkar" : "Al"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === "upgrades" && (
          <div className="mt-4 space-y-2">
            {UPGRADES.map((upgrade) => {
              const level = save.upgrades[upgrade.key] || 0;
              const maxed = level >= MAX_UPGRADE_LEVEL;
              const cost = UPGRADE_COST(level);
              const afford = save.money >= cost;
              return (
                <div key={upgrade.key} className="menu-card flex items-center gap-3 rounded-2xl px-4 py-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-display text-[16px] font-bold uppercase leading-none">{upgrade.name}</p>
                      <div className="flex gap-0.5">
                        {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, i) => (
                          <span
                            key={i}
                            className={cn("h-1 w-2.5 rounded-full", i < level ? "bg-gold" : "bg-menu-border")}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-1 text-[11px] text-menu-muted">{upgrade.desc}</p>
                  </div>
                  {!maxed && <Price price={cost} currency="money" afford={afford} />}
                  <button
                    type="button"
                    onClick={() => buyUpgrade(upgrade)}
                    disabled={maxed || !afford}
                    className={cn(
                      "apex-btn shrink-0 rounded-lg px-3 py-2 text-[11px]",
                      maxed
                        ? "cursor-default border border-menu-border text-menu-muted"
                        : afford
                          ? "bg-gold text-menu-surface hover:bg-gold/90"
                          : "cursor-not-allowed border border-menu-border text-menu-muted"
                    )}
                  >
                    {maxed ? "MAX" : "Yükselt"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-5 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-menu-muted">
          <ShoppingBag className="h-3 w-3" /> Para ve elmas yarışlardan kazanılır
        </p>
      </div>
    </div>
  );
}