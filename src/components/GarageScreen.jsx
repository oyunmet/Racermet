import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Coins, Gauge, Play, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import GarageViewer from "@/game/GarageViewer";
import { UPGRADES, UPGRADE_COST, carStats } from "@/game/config";
import { PAINTS, formatGold, levelFromXp, loadSave, writeSave } from "@/lib/gameStore";

const MAX_LEVEL = 5;

function StatBar({ label, value, max, suffix }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] tracking-[0.18em] text-muted-foreground">{label}</span>
        <span className="font-mono text-[11px] text-white/80">
          {Math.round(value)}
          {suffix}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-[width] duration-500"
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
    const viewer = new GarageViewer(containerRef.current, PAINTS[save.paint]?.hex ?? 0xc8102e);
    viewerRef.current = viewer;
    viewer.init().then(() => {
      if (viewerRef.current === viewer) setViewerReady(true);
    });
    return () => {
      viewerRef.current = null;
      viewer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save === null]);

  if (!save) return <div className="min-h-[100dvh] bg-[#05070c]" />;

  const stats = carStats(save.upgrades);
  const paint = PAINTS[save.paint] || PAINTS[0];

  const selectPaint = (index) => {
    const next = writeSave({ paint: index });
    setSave(next);
    viewerRef.current?.setPaint(PAINTS[index].hex);
  };

  const buyUpgrade = (key) => {
    const level = save.upgrades[key] || 0;
    if (level >= MAX_LEVEL) {
      toast("Bu yükseltme zaten maksimumda.");
      return;
    }
    const cost = UPGRADE_COST(level);
    if ((save.gold || 0) < cost) {
      toast.error(`Yetersiz altın — ${formatGold(cost - save.gold)} altın daha gerekli.`);
      return;
    }
    const next = writeSave({
      gold: save.gold - cost,
      upgrades: { ...save.upgrades, [key]: level + 1 },
    });
    setSave(next);
    toast.success(`${UPGRADES.find((u) => u.key === key)?.name} seviye ${level + 1}`);
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#05070c]">
      <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,#12203a_0%,#05070c_70%)]" />
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 py-5 sm:px-8 sm:py-8">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              aria-label="Menüye dön"
              className="apex-btn h-9 w-9 rounded-full border border-white/15 text-white/80 hover:bg-white/5"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="apex-eyebrow text-accent">Apex Anadolu</p>
              <h1 className="font-display text-3xl font-extrabold uppercase leading-none sm:text-4xl">Garaj</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5">
              <Coins className="h-3.5 w-3.5 text-accent" />
              <span className="font-mono text-[12px] font-semibold text-accent">{formatGold(save.gold)}</span>
            </div>
            <div className="hidden items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 sm:flex">
              <Sparkles className="h-3.5 w-3.5 text-[#63b8ff]" />
              <span className="font-mono text-[12px] text-white/80">Seviye {levelFromXp(save.xp)}</span>
            </div>
          </div>
        </header>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          {/* 3D araç */}
          <section className="apex-glass relative overflow-hidden rounded-2xl">
            <div ref={containerRef} className="h-[280px] w-full sm:h-[400px] lg:h-[460px]" />
            {!viewerReady && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-primary" />
              </div>
            )}
            <div className="pointer-events-none absolute left-4 top-4">
              <p className="apex-eyebrow text-white/45">Araç</p>
              <p className="font-display text-xl font-bold uppercase leading-none">Boğaz GT</p>
            </div>
            <div className="pointer-events-none absolute bottom-4 right-4 text-right">
              <p className="text-[9px] tracking-[0.2em] text-white/40">BOYA</p>
              <p className="text-[12px] font-medium text-white/80">{paint.name}</p>
            </div>
          </section>

          {/* Ayarlar */}
          <section className="space-y-4">
            <div className="apex-glass rounded-2xl p-4">
              <p className="apex-eyebrow mb-3 text-muted-foreground">Boya</p>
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
                        active ? "border-accent" : "border-white/15"
                      }`}
                      style={{ backgroundColor: `#${option.hex.toString(16).padStart(6, "0")}` }}
                    >
                      {active && <span className="absolute inset-0 m-auto h-1.5 w-1.5 rounded-full bg-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="apex-glass rounded-2xl p-4">
              <p className="apex-eyebrow mb-3 text-muted-foreground">Yükseltmeler</p>
              <div className="space-y-2">
                {UPGRADES.map((upgrade) => {
                  const level = save.upgrades[upgrade.key] || 0;
                  const maxed = level >= MAX_LEVEL;
                  const cost = UPGRADE_COST(level);
                  return (
                    <div
                      key={upgrade.key}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-display text-[15px] font-bold uppercase leading-none">{upgrade.name}</p>
                          <div className="flex gap-0.5">
                            {Array.from({ length: MAX_LEVEL }).map((_, i) => (
                              <span
                                key={i}
                                className={`h-1 w-2.5 rounded-full ${i < level ? "bg-accent" : "bg-white/15"}`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{upgrade.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={maxed}
                        onClick={() => buyUpgrade(upgrade.key)}
                        className={`apex-btn shrink-0 rounded-lg px-3 py-2 text-[11px] ${
                          maxed
                            ? "cursor-default border border-white/10 text-white/30"
                            : "bg-accent text-accent-foreground hover:bg-[#f0b93c]"
                        }`}
                      >
                        {maxed ? "MAX" : `${formatGold(cost)}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="apex-glass rounded-2xl p-4">
              <p className="apex-eyebrow mb-3 flex items-center gap-1.5 text-muted-foreground">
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
              className="apex-btn w-full rounded-xl bg-primary px-6 py-3.5 text-[14px] text-white shadow-[0_16px_40px_-18px_hsl(var(--primary))] hover:bg-[#e5161f]"
            >
              <Play className="h-4 w-4 fill-current" /> Pistte Dene
            </button>
            <p className="flex items-center justify-center gap-1.5 text-[10px] tracking-[0.16em] text-muted-foreground">
              <Zap className="h-3 w-3" /> Yükseltmeler sürüşe anında yansır
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}