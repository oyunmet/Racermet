import { motion } from "framer-motion";
import { BookOpen, Car, ChevronRight, Cog, Flag, Gauge, Gem, Store, Wrench, Zap } from "lucide-react";
import { Image } from "@/components/ui/image";
import { GameButton, IconBubble, StatBar, StatPill } from "@/components/game/ui";

const MENU_BG =
  "https://media.base44.com/images/public/6b1a385ca3a7dc3ac9d7524a/29a9259894ce7908df74d415e68f54b1_generated_image.png";

const ACTIONS = [
  { key: "race", label: "Hızlı Yarış", hint: "Sonsuz otoban", icon: Zap, variant: "gold", size: "lg" },
  { key: "story", label: "Hikâye Modu", hint: "8 bölüm", icon: BookOpen, variant: "glass", size: "lg" },
  { key: "garage", label: "Garaj", hint: "Araç & yükseltme", icon: Car, variant: "glass", size: "lg" },
  { key: "shop", label: "Mağaza", hint: "Yeni araçlar", icon: Store, variant: "glass", size: "lg" },
];

export default function MainMenu({ player, car, onAction }) {
  const xpPct = Math.min(100, (player.xp / player.xpMax) * 100);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden no-select">
      <Image
        src={MENU_BG}
        alt=""
        fittingType="fill"
        className="absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#050507] via-[#050507]/85 to-[#050507]/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-transparent to-[#050507]/70" />
      <div className="absolute inset-0 speed-grid opacity-40" />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[1440px] flex-col px-5 py-5 sm:px-8 sm:py-6 lg:px-12">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10">
              <Flag className="h-5 w-5 text-primary" strokeWidth={2.2} />
            </div>
            <div className="leading-tight">
              <p className="font-heading text-sm font-bold tracking-[0.36em] gold-text">APEX</p>
              <p className="text-[9px] uppercase tracking-[0.3em] text-muted-foreground">MET Production</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <StatPill icon={Gem} value={player.gems} tone="cyan" />
            <StatPill icon={Gauge} value={player.gold.toLocaleString("tr-TR")} tone="gold" />
            <button
              type="button"
              onClick={() => onAction("settings")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/35 text-muted-foreground transition hover:text-foreground"
              aria-label="Ayarlar"
            >
              <Cog className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex flex-1 flex-col justify-center gap-6 pb-6 pt-6 sm:gap-10 sm:pb-8 sm:pt-10 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xl"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary apex-pulse" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-foreground/80">
                Sezon 1 · Şehir Efsanesi
              </span>
            </div>

            <h1 className="font-heading text-[54px] font-extrabold leading-[0.86] tracking-[-0.04em] sm:text-[92px] lg:text-[112px]">
              <span className="gold-text">APEX</span>
            </h1>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted-foreground sm:mt-4 sm:text-sm">
              Gerçeğe yakın araçlar, nefes kesen zıplamalar ve nitro dolu bir otoban. Gazla, drift at, yandan çarp ve
              zirveye tırman.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-black/30 px-4 py-2.5 backdrop-blur">
                <span className="font-heading text-xs font-semibold tracking-widest text-foreground/80">
                  SV {player.level}
                </span>
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#ffe9a8] to-[#c8922f]" style={{ width: `${xpPct}%` }} />
                </div>
                <span className="text-[10px] tabular-nums text-muted-foreground">{player.xp}/{player.xpMax}</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full max-w-md flex-col gap-2.5 sm:gap-3"
          >
            {ACTIONS.map((a, i) => (
              <motion.div
                key={a.key}
                initial={{ opacity: 0, x: 26 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.55, delay: 0.2 + i * 0.07 }}
              >
                <GameButton
                  variant={a.variant}
                  size={a.size}
                  onClick={() => onAction(a.key)}
                  className="w-full justify-start pl-3 pr-5"
                >
                  <span className="flex w-full items-center gap-4">
                    <span
                      className={
                        a.variant === "gold"
                          ? "flex h-11 w-11 items-center justify-center rounded-2xl bg-black/15"
                          : "flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10"
                      }
                    >
                      <a.icon className={a.variant === "gold" ? "h-5 w-5" : "h-5 w-5 text-primary"} strokeWidth={2.2} />
                    </span>
                    <span className="flex flex-1 flex-col items-start leading-tight">
                      <span className="font-heading text-[15px] font-semibold tracking-tight">{a.label}</span>
                      <span className={a.variant === "gold" ? "text-[11px] text-black/55" : "text-[11px] text-muted-foreground"}>
                        {a.hint}
                      </span>
                    </span>
                    <ChevronRight className={a.variant === "gold" ? "h-4 w-4 opacity-50" : "h-4 w-4 text-muted-foreground"} />
                  </span>
                </GameButton>
              </motion.div>
            ))}
          </motion.div>
        </main>

        <footer className="flex flex-col gap-3 border-t border-white/8 pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pt-5">
          <div className="flex items-center gap-4">
            <IconBubble icon={Wrench} tone="muted" className="h-10 w-10 rounded-xl" />
            <div className="leading-tight">
              <p className="text-[9px] uppercase tracking-[0.3em] text-muted-foreground">Aktif Araç</p>
              <p className="font-heading text-sm font-semibold">{car.name}</p>
            </div>
            <div className="hidden w-40 sm:block">
              <StatBar label="Güç" value={car.stats.power} />
            </div>
          </div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-muted-foreground/70">
            © MET Production · Muhammed Emin Türkoğlu
          </p>
        </footer>
      </div>
    </div>
  );
}