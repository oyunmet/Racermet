import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, Cog, Flag, Play, Wrench } from "lucide-react";
import MenuStats from "@/components/menu/MenuStats";
import ModePicker from "@/components/menu/ModePicker";
import SettingsPanel from "@/components/SettingsPanel";
import { DEFAULT_SAVE, loadSave, writeSave } from "@/lib/gameStore";

const HERO = "https://media.base44.com/images/public/6b1f916187d734c98ba7dc70/cf205dd49028f4d9deae6f14017b8fb4_generated_image.png";

export default function MainMenu() {
  const navigate = useNavigate();
  const [save, setSave] = useState(DEFAULT_SAVE);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    setSave(loadSave());
    const onSave = (event) => setSave(event.detail);
    window.addEventListener("apex-save", onSave);
    return () => window.removeEventListener("apex-save", onSave);
  }, []);

  const patchSettings = (patch) => {
    setSave(writeSave({ settings: { ...save.settings, ...patch } }));
  };

  const startRace = () => {
    navigate({ to: "/race" });
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#05070c]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${HERO})` }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#04060b] via-[#04060b]/85 to-[#04060b]/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#04060b] via-transparent to-[#04060b]/80" />
      <div className="absolute inset-0 apex-vignette" />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[1400px] flex-col px-5 pb-8 pt-5 sm:px-8 lg:px-12">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary shadow-[0_0_24px_-6px_hsl(var(--primary))]">
              <span className="font-display text-lg font-extrabold leading-none text-white">A</span>
            </div>
            <div className="leading-tight">
              <p className="font-display text-sm font-bold uppercase tracking-[0.22em]">Apex Anadolu</p>
              <p className="text-[10px] tracking-[0.28em] text-muted-foreground">İSTANBUL · BOĞAZ GECESİ</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/garage"
              className="apex-btn hidden rounded-full border border-white/15 px-4 py-2 text-[12px] text-foreground/90 hover:border-white/35 hover:bg-white/5 sm:inline-flex"
            >
              <Wrench className="h-3.5 w-3.5" /> Garaj
            </Link>
            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              aria-label="Ayarlar"
              className="apex-btn h-9 w-9 rounded-full border border-white/15 text-foreground/80 hover:border-white/35 hover:bg-white/5"
            >
              <Cog className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Hero + panel */}
        <main className="mt-auto grid flex-1 items-end gap-10 pt-16 lg:grid-cols-[1.45fr_0.85fr] lg:gap-14 lg:pt-24">
          <div className="animate-rise">
            <p className="apex-eyebrow flex items-center gap-2 text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse-soft" />
              Sezon 01 · Gece Yarışı
            </p>

            <h1 className="apex-display mt-3 text-[21vw] leading-[0.78] sm:text-[9rem] xl:text-[11rem]">
              APEX
              <span className="block bg-gradient-to-r from-accent via-[#f5d98b] to-primary bg-clip-text text-transparent">
                ANADOLU
              </span>
            </h1>

            <p className="mt-4 max-w-md text-[13px] leading-relaxed text-foreground/70 sm:text-sm">
              Boğaz'ın karanlığında 8 araç, 3 tur, tek şampiyon. Asfalt ıslak, köprü ışıkları açık —
              geriye kalan tek şey gaz.
            </p>

            <div className="mt-7 max-w-xl">
              <ModePicker
                mode={save.settings.mode}
                onMode={(mode) => patchSettings({ mode })}
                difficulty={save.settings.difficulty}
                onDifficulty={(difficulty) => patchSettings({ difficulty })}
              />
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={startRace}
                className="apex-btn group relative overflow-hidden rounded-xl bg-primary px-8 py-4 text-[15px] text-white shadow-[0_18px_50px_-18px_hsl(var(--primary))] hover:bg-[#e5161f]"
              >
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                <Play className="h-4 w-4 fill-current" /> Yarışa Başla
              </button>
              <Link
                to="/garage"
                className="apex-btn rounded-xl border border-white/15 bg-white/[0.03] px-6 py-4 text-[14px] text-foreground/90 hover:border-white/35 hover:bg-white/[0.07]"
              >
                <Wrench className="h-4 w-4" /> Garaj
              </Link>
              <Link
                to="/race"
                search={{ quick: true }}
                className="apex-btn rounded-xl px-3 py-4 text-[12px] text-muted-foreground hover:text-foreground"
              >
                <Flag className="h-3.5 w-3.5" /> Hızlı tur
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <p className="mt-6 hidden text-[11px] tracking-[0.14em] text-muted-foreground/70 sm:block">
              WASD / OKLAR · SPACE EL FRENİ · SHIFT NİTRO · C KAMERA · ESC DURAKLAT
            </p>
          </div>

          <div className="animate-rise space-y-4 [animation-delay:120ms]">
            {showSettings ? (
              <div className="apex-glass rounded-2xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <p className="apex-eyebrow text-accent">Ayarlar</p>
                  <button
                    type="button"
                    onClick={() => setShowSettings(false)}
                    className="text-[11px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
                  >
                    Kapat
                  </button>
                </div>
                <SettingsPanel settings={save.settings} onChange={patchSettings} />
              </div>
            ) : (
              <MenuStats save={save} />
            )}

            <div className="apex-glass rounded-2xl p-4">
              <p className="apex-eyebrow text-muted-foreground">Kontroller</p>
              <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-foreground/75">
                <span>Gaz / Fren</span>
                <span className="text-right font-mono text-muted-foreground">W · S</span>
                <span>Direksiyon</span>
                <span className="text-right font-mono text-muted-foreground">A · D</span>
                <span>El freni / Drift</span>
                <span className="text-right font-mono text-muted-foreground">SPACE</span>
                <span>Nitro</span>
                <span className="text-right font-mono text-muted-foreground">SHIFT</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}