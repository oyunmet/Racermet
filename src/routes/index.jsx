import { createFileRoute, Link } from "@tanstack/react-router"; import { useState } from "react";
import Intro from "@/components/Intro";
import { motion } from "framer-motion";
import { Trophy, Flag, Wrench, Settings, ChevronRight, Coins, Star, Gauge } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useProfile, totalStars } from "@/lib/gameStore";
import { getCar, getPaint } from "@/game/cars";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "APEX ANADOLU — Hızın Yeni Adı" },
      {
        name: "description",
        content:
          "Mobil öncelikli 3D arcade yarış oyunu. Drift yap, altın topla, nitro bas ve Anadolu'nun üç efsane parkurunda yarış.",
      },
    ],
  }),
  component: MenuPage,
});

function MenuPage() {
 const [showIntro, setShowIntro] = useState(
 () => typeof window !== "undefined" && !sessionStorage.getItem("apexIntroSeen")
 );
 const dismissIntro = () => {
 try {
 sessionStorage.setItem("apexIntroSeen", "1");
 } catch {
 /* ignore */
 }
 setShowIntro(false);
 };

  const profile = useProfile();
  const car = getCar(profile.selectedCar);
  const paint = getPaint(profile.paints?.[car.id] || car.defaultPaint);

  return (
    <AppShell wide>
      {showIntro && <Intro onDone={dismissIntro} />}
      <div className="relative flex flex-1 flex-col">
        <header className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#ffc25a] to-[#f07a08] shadow-[0_14px_30px_-12px_rgba(240,122,8,0.9)]">
              <Gauge className="h-5 w-5 text-black" />
            </div>
            <div>
              <p className="font-display text-[10px] font-semibold uppercase leading-none tracking-[0.42em] text-primary">
                Anadolu Hız Ligi
              </p>
              <p className="font-display text-sm font-bold uppercase leading-tight tracking-[0.2em] text-white/55">
                3D Arcade Yarış
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5">
              <Coins className="h-3.5 w-3.5 text-[#ffc93c]" />
              <span className="font-display text-sm font-bold tracking-wide text-white">
                {profile.coins.toLocaleString("tr-TR")}
              </span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5">
              <Star className="h-3.5 w-3.5 text-accent" />
              <span className="font-display text-sm font-bold tracking-wide text-white">
                {totalStars(profile)}
              </span>
            </div>
          </div>
        </header>

        <main className="relative flex flex-1 flex-col justify-center gap-8 py-8 lg:flex-row lg:items-center lg:gap-14 lg:py-0">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1"
          >
            <p className="mb-2 flex items-center gap-3 font-display text-[11px] font-semibold uppercase tracking-[0.5em] text-white/45">
              <span className="h-px w-8 bg-primary/70" />
              Anadolu
            </p>
            <h1 className="brand-gradient font-display text-[26vw] font-extrabold uppercase italic leading-[0.78] tracking-[-0.045em] sm:text-[9rem] lg:text-[11rem]">
              Apex
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/55 sm:text-base">
              Boğaz'ın ışıklarından Kapadokya'nın vadilerine uzanan bir hız hikâyesi. Altınları
              topla, engellerden kaç, drift yap ve beş rakibi geride bırak.
            </p>

            <div className="panel mt-7 flex items-center gap-3 rounded-2xl p-3 pr-4">
              <div
                className="h-12 w-12 shrink-0 rounded-xl border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                style={{ background: `linear-gradient(135deg, ${paint.body}, ${paint.accent})` }}
              />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[10px] uppercase tracking-[0.32em] text-white/40">
                  Seçili Araç
                </p>
                <p className="truncate font-display text-lg font-bold uppercase italic tracking-wide text-white">
                  {car.name}
                </p>
              </div>
              <Link
                to="/garaj"
                className="shrink-0 rounded-lg border border-white/15 px-3 py-2 font-display text-xs font-semibold uppercase tracking-widest text-white/60 transition hover:border-primary/70 hover:text-primary"
              >
                Değiştir
              </Link>
            </div>
          </motion.div>

          <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-[440px] lg:grid-cols-1">
            <MenuCard
              to="/kariyer"
              label="Kariyer"
              desc="Kupalar, yıldızlar, ödüller"
              icon={Trophy}
              primary
              delay={0.05}
            />
            <MenuCard
              to="/yaris"
              label="Hızlı Yarış"
              desc="3 parkur · 5 rakip · 3 tur"
              icon={Flag}
              delay={0.12}
            />
            <MenuCard
              to="/garaj"
              label="Garaj"
              desc="9 araç · 12 renk"
              icon={Wrench}
              delay={0.19}
            />
            <MenuCard
              to="/ayarlar"
              label="Ayarlar"
              desc="Direksiyon, gaz, kalite"
              icon={Settings}
              delay={0.26}
            />
          </div>
        </main>

        <footer className="relative flex items-center justify-between pt-4 font-display text-[10px] uppercase tracking-[0.3em] text-white/30">
          <span>Altın topla · Engellerden kaç</span>
          <span className="hidden sm:block">WASD / Oklar · Space = Nitro</span>
        </footer>
      </div>
    </AppShell>
  );
}

function MenuCard({ to, label, desc, icon: Icon, primary, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        to={to}
        className={[
          "panel-hover group relative flex items-center gap-4 overflow-hidden rounded-2xl border p-4",
          primary
            ? "border-primary/55 bg-gradient-to-r from-[#ff8a0d]/25 via-[#ff8a0d]/8 to-transparent shadow-[0_24px_50px_-34px_rgba(255,138,13,0.95)]"
            : "border-white/10 bg-white/[0.04]",
        ].join(" ")}
      >
        <div
          className={[
            "grid h-12 w-12 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-105",
            primary
              ? "bg-gradient-to-br from-[#ffc25a] to-[#f07a08] text-black shadow-[0_12px_26px_-12px_rgba(240,122,8,0.95)]"
              : "bg-white/[0.07] text-white/65 group-hover:text-primary",
          ].join(" ")}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-bold uppercase italic leading-none tracking-wide text-white">
            {label}
          </p>
          <p className="mt-1 truncate text-[11px] uppercase tracking-[0.18em] text-white/40">
            {desc}
          </p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-white/35 transition group-hover:translate-x-0.5 group-hover:text-primary" />
      </Link>
    </motion.div>
  );
}