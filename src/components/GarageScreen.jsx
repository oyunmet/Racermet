import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Coins, Diamond, Gauge, Play, ShoppingBag, Sparkles, Zap, Wrench } from "lucide-react";
import { toast } from "sonner";
import GarageViewer from "@/game/GarageViewer";
import { CARS, MAX_UPGRADE_LEVEL, UPGRADES, UPGRADE_COST, carStats } from "@/game/config";
import { PAINTS, formatGold, levelFromXp, loadSave, writeSave } from "@/lib/gameStore";

function StatBar({ label, value, max, suffix }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] tracking-[0.18em] text-menu-muted">{label}</span>
        <span className="font-mono text-[11px] font-semibold text-menu-ink">
          {Math.round(value)}
          {suffix}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-menu-border/80">
        <div
          className="h-full rounded-full bg-gradient-to-r from-gold to-[#e8c86a] transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function GarageScreen() {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  const [save, setSave] = useState(() => (typeof window === "undefined" ? null : loadSave()));
  const [viewerReady, setViewerReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current || !save) return;
    const viewer = new GarageViewer(containerRef.current, PAINTS[save.paint]?.hex ?? 0xc8102e, save.carId);
    viewerRef.current = viewer;
    viewer.init().then(() => {
      if (viewerRef.current === viewer) setViewerReady(true);
    });
    return () => {
      viewerRef.current = null;
      viewer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save === null, save?.carId]);

  if (!save) return <div className="min-h-[100dvh] bg-menu-bg" />;

  const stats = carStats(save.upgrades, save.carId);
  const paint = PAINTS[save.paint] || PAINTS[0];
  const car = CARS.find((c) => c.id === save.carId) || CARS[0];
  const condition = Math.max(0, Math.min(100, Number(save.vehicleCondition ?? 100)));
  const repairCost = Math.ceil((100 - condition) * 120);
  const repairVehicle = () => {
    if (condition >= 100) { toast("Aracın zaten kusursuz durumda."); return; }
    if ((save.money || 0) < repairCost) { toast.error(`Tamir için ${formatGold(repairCost - save.money)} daha gerekli.`); return; }
    const next = writeSave({ money: save.money - repairCost, vehicleCondition: 100 });
    setSave(next);
    toast.success("Araç tamamen tamir edildi. Pistte görüşürüz!");
  };

  const selectPaint = (index) => {
    const next = writeSave({ paint: index });
    setSave(next);
    viewerRef.current?.setPaint(PAINTS[index].hex);
  };

  const buyUpgrade = (key) => {
    const level = save.upgrades[key] || 0;
    if (level >= MAX_UPGRADE_LEVEL) {
      toast("Bu yükseltme zaten maksimumda.");
      return;
    }
    const cost = UPGRADE_COST(level);
    if ((save.money || 0) < cost) {
      toast.error(`Yetersiz para — ${formatGold(cost - save.money)} daha gerekli.`);
      return;
    }
    const next = writeSave({
      money: save.money - cost,
      upgrades: { ...save.upgrades, [key]: level + 1 },
    });
    setSave(next);
    toast.success(`${UPGRADES.find((u) => u.key === key)?.name} seviye ${level + 1}`);
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-menu-bg text-menu-ink">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-menu-surface via-menu-bg to-menu-bg" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] menu-gold-rule" />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 py-5 sm:px-8 sm:py-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              aria-label="Menüye dön"
              className="apex-btn h-9 w-9 rounded-full border border-menu-border bg-menu-surface text-menu-ink hover:border-gold"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="leading-tight">
              <p className="apex-eyebrow text-gold">Apex Anadolu</p>
              <h1 className="font-display text-3xl font-extrabold uppercase leading-none sm:text-4xl">Garaj</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-menu-border bg-menu-surface px-3 py-1.5">
              <Coins className="h-3.5 w-3.5 text-gold" />
              <span className="font-mono text-[12px] font-semibold text-menu-ink">{formatGold(save.money)}</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-menu-border bg-menu-surface px-3 py-1.5">
              <Diamond className="h-3.5 w-3.5 text-gold" />
              <span className="font-mono text-[12px] font-semibold text-menu-ink">{formatGold(save.diamonds)}</span>
            </div>
            <div className="hidden items-center gap-1.5 rounded-full border border-menu-border bg-menu-surface px-3 py-1.5 sm:flex">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <span className="font-mono text-[12px] text-menu-ink">Seviye {levelFromXp(save.xp)}</span>
            </div>
          </div>
        </header>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          {/* 3D araç */}
          <section className="menu-card relative overflow-hidden rounded-2xl">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_15%,hsl(var(--menu-surface))_0%,hsl(var(--gold-soft))_100%)] opacity-70" />
            <div ref={containerRef} className="relative h-[280px] w-full sm:h-[400px] lg:h-[460px]" />
            {!viewerReady && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold/25 border-t-gold" />
              </div>
            )}
            <div className="pointer-events-none absolute left-4 top-4">
              <p className="apex-eyebrow text-menu-muted">Araç</p>
              <p className="font-display text-xl font-bold uppercase leading-none text-menu-ink">{car.name}</p>
            </div>
            <div className="pointer-events-none absolute bottom-4 right-4 text-right">
              <p className="text-[9px] tracking-[0.2em] text-menu-muted">BOYA</p>
              <p className="text-[12px] font-medium text-menu-ink">{paint.name}</p>
            </div>
            <div className="pointer-events-none absolute bottom-4 left-4 text-[9px] uppercase tracking-[0.16em] text-menu-muted">
              Sürükle · döndür
            </div>
          </section>

          {/* Ayarlar */}
          <section className="space-y-4">
            <div className="menu-card rounded-2xl p-4">
              <p className="apex-eyebrow mb-3 text-menu-muted">Boya</p>
              <div className="flex flex-wrap gap-2">
                {PAINTS.map((option, index) => {
                  const active = save.paint === index;
                  return (
                    <button
                      key={option.name}
                      type="button"
                      onClick={() => selectPaint(index)}
                      aria-label={option.name}
                      aria-pressed={active}
                      className={`relative h-9 w-9 rounded-full border-2 transition-transform hover:scale-105 ${
                        active ? "border-gold" : "border-menu-border"
                      }`}
                      style={{ backgroundColor: `#${option.hex.toString(16).padStart(6, "0")}` }}
                    >
                      {active && (
                        <span className="absolute inset-0 m-auto h-1.5 w-1.5 rounded-full bg-menu-surface ring-2 ring-menu-ink/30" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="menu-card rounded-2xl border border-menu-border p-4">
              <div className="flex items-center justify-between gap-3">
                <div><p className="apex-eyebrow text-menu-muted">Araç kondisyonu</p><p className="mt-1 font-display text-2xl font-black uppercase">{condition}% <span className="text-xs font-semibold tracking-widest text-menu-muted">GÖVDE SAĞLIĞI</span></p></div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${condition < 45 ? "bg-red-500/15 text-red-500" : "bg-emerald-500/10 text-emerald-600"}`}><Wrench className="h-5 w-5"/></div>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-menu-border"><div className={`h-full rounded-full transition-all ${condition < 45 ? "bg-red-500" : condition < 75 ? "bg-amber-500" : "bg-emerald-500"}`} style={{width:`${condition}%`}}/></div>
              <div className="mt-3 flex items-center justify-between gap-3"><p className="text-[10px] leading-relaxed text-menu-muted">{condition === 100 ? "Araç yarışa hazır." : "Çarpışmalar aracına hasar verir. Yarış öncesi serviste tamir et."}</p><button type="button" onClick={repairVehicle} disabled={condition >= 100} className={`apex-btn shrink-0 rounded-lg px-3 py-2.5 text-[11px] ${condition >= 100 ? "cursor-default border border-menu-border text-menu-muted" : "bg-menu-ink text-gold-soft hover:bg-menu-ink/90"}`}>{condition >= 100 ? "SAĞLAM" : `TAMİR · ${formatGold(repairCost)}`}</button></div>
            </div>

            <div className="menu-card rounded-2xl p-4">
              <p className="apex-eyebrow mb-3 text-menu-muted">Yükseltmeler</p>
              <div className="space-y-2">
                {UPGRADES.map((upgrade) => {
                  const level = save.upgrades[upgrade.key] || 0;
                  const maxed = level >= MAX_UPGRADE_LEVEL;
                  const cost = UPGRADE_COST(level);
                  return (
                    <div
                      key={upgrade.key}
                      className="flex items-center gap-3 rounded-xl border border-menu-border bg-menu-surface px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-display text-[15px] font-bold uppercase leading-none text-menu-ink">
                            {upgrade.name}
                          </p>
                          <div className="flex gap-0.5">
                            {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, i) => (
                              <span
                                key={i}
                                className={`h-1 w-2.5 rounded-full ${i < level ? "bg-gold" : "bg-menu-border"}`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-menu-muted">{upgrade.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={maxed}
                        onClick={() => buyUpgrade(upgrade.key)}
                        className={`apex-btn shrink-0 rounded-lg px-3 py-2 text-[11px] ${
                          maxed
                            ? "cursor-default border border-menu-border text-menu-muted/60"
                            : "bg-menu-ink text-gold-soft hover:bg-menu-ink/90"
                        }`}
                      >
                        {maxed ? "MAX" : formatGold(cost)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="menu-card rounded-2xl p-4">
              <p className="apex-eyebrow mb-3 flex items-center gap-1.5 text-menu-muted">
                <Gauge className="h-3 w-3" /> Performans
              </p>
              <div className="space-y-2.5">
                <StatBar label="SON SÜRAT" value={stats.maxSpeed * 3.6} max={330} suffix=" km/s" />
                <StatBar label="HIZLANMA" value={stats.accel * 10} max={190} />
                <StatBar label="YOL TUTUŞ" value={stats.grip * 16} max={130} />
                <StatBar label="NITRO" value={stats.nitroCap} max={190} />
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate({ to: "/race" })}
              className="apex-btn w-full rounded-xl bg-menu-ink px-6 py-3.5 text-[14px] text-gold-soft shadow-[0_18px_44px_-22px_hsl(var(--menu-ink))] hover:bg-menu-ink/90"
            >
              <Play className="h-4 w-4 fill-current" /> Pistte Dene
            </button>
            <Link
              to="/shop"
              className="apex-btn w-full rounded-xl border border-gold/60 bg-gold-soft px-6 py-3 text-[12px] text-menu-ink hover:bg-gold/25"
            >
              <ShoppingBag className="h-4 w-4" /> Mağaza — yeni araç ve aksesuar
            </Link>
            <p className="flex items-center justify-center gap-1.5 text-[10px] tracking-[0.16em] text-menu-muted">
              <Zap className="h-3 w-3" /> Yükseltmeler sürüşe anında yansır
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}