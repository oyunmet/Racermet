import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, ChevronRight, Coins, Cog, Diamond, Flag, Play, ShoppingBag, Wrench } from "lucide-react";
import MenuStats from "@/components/menu/MenuStats";
import ModePicker from "@/components/menu/ModePicker";
import SettingsPanel from "@/components/SettingsPanel";
import IntroSplash from "@/components/IntroSplash";
import { modeConfig } from "@/lib/gameStore";
import { DEFAULT_SAVE, formatGold, loadSave, writeSave } from "@/lib/gameStore";

const HERO =
  "https://media.base44.com/images/public/6b1f916187d734c98ba7dc70/cf205dd49028f4d9deae6f14017b8fb4_generated_image.png";

export default function MainMenu() {
  const navigate = useNavigate();
  const [save, setSave] = useState(DEFAULT_SAVE);
  const [showSettings, setShowSettings] = useState(false);
  const [intro, setIntro] = useState(false);

  useEffect(() => {
    setSave(loadSave());
    const onSave = (event) => setSave(event.detail);
    window.addEventListener("apex-save", onSave);
    try {
      if (!window.sessionStorage.getItem("apex_intro_seen")) {
        setIntro(true);
        window.sessionStorage.setItem("apex_intro_seen", "1");
      }
    } catch {
      /* yoksay */
    }
    return () => window.removeEventListener("apex-save", onSave);
  }, []);

  const patchSettings = (patch) => {
    setSave(writeSave({ settings: { ...save.settings, ...patch } }));
  };

  const mode = modeConfig(save.settings.mode);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-menu-bg text-menu-ink">
      {intro && <IntroSplash onDone={() => setIntro(false)} />}

      {/* Arka plan */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-25"
        style={{ backgroundImage: `url(${HERO})` }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-menu-bg/85 via-menu-bg/92 to-menu-bg" />
      <div className="absolute inset-x-0 top-0 h-[3px] menu-gold-rule" />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[1360px] flex-col px-4 pb-8 pt-4 sm:px-8 lg:px-12">
        {/* Üst bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-menu-ink shadow-[0_14px_30px_-18px_hsl(var(--menu-ink))]">
              <span className="font-display text-lg font-extrabold leading-none text-gold-soft">A</span>
            </div>
            <div className="leading-tight">
              <p className="font-display text-[15px] font-extrabold uppercase tracking-[0.2em] text-menu-ink">Apex Anadolu</p>
              <p className="text-[9px] uppercase tracking-[0.3em] text-menu-muted">MET Production</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-menu-border bg-menu-surface px-3 py-1.5">
              <Coins className="h-3.5 w-3.5 text-gold" />
              <span className="font-mono text-[12px] font-semibold text-menu-ink">{formatGold(save.money)}</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-menu-border bg-menu-surface px-3 py-1.5">
              <Diamond className="h-3.5 w-3.5 text-gold" />
              <span className="font-mono text-[12px] font-semibold text-menu-ink">{formatGold(save.diamonds)}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              aria-label="Ayarlar"
              className="apex-btn h-9 w-9 rounded-full border border-menu-border bg-menu-surface text-menu-ink hover:border-gold"
            >
              <Cog className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mt-6 grid flex-1 items-start gap-6 pb-6 lg:grid-cols-[1.4fr_0.85fr] lg:gap-10 lg:pt-6">
          <section className="animate-rise">
            <p className="apex-eyebrow flex items-center gap-2 text-gold">
              <span className="h-1.5 w-1.5 rounded-full bg-gold animate-pulse-soft" />
              Sezon 01 · Boğaz Pisti
            </p>

            <h1 className="apex-display mt-2 text-[17vw] leading-[0.8] text-menu-ink sm:text-[7rem] xl:text-[8.5rem]">
              APEX
              <span className="block text-gold">ANADOLU</span>
            </h1>

            <div className="mt-3 h-[1px] w-24 menu-gold-rule" />

            <p className="mt-4 max-w-md text-[13px] leading-relaxed text-menu-muted sm:text-sm">
              İstanbul'da gün ışığında 8 araç, 4 mod, tek şampiyon. Koniler, neon kapılar, kontrol
              kemerleri ve yuvarlanan variller — her modda pist bambaşka.
            </p>

            <div className="mt-6 max-w-2xl">
              <ModePicker
                mode={save.settings.mode}
                onMode={(next) => patchSettings({ mode: next })}
                difficulty={save.settings.difficulty}
                onDifficulty={(difficulty) => patchSettings({ difficulty })}
              />
            </div>

            <p className="mt-4 rounded-xl border border-menu-border bg-menu-surface/70 px-3 py-2 text-[11px] text-menu-muted">
              <span className="font-semibold text-menu-ink">{mode.name}:</span> {mode.detail}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate({ to: "/race" })}
                className="apex-btn group relative overflow-hidden rounded-xl bg-menu-ink px-7 py-3.5 text-[14px] text-gold-soft shadow-[0_18px_44px_-22px_hsl(var(--menu-ink))] hover:bg-menu-ink/90"
              >
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-gold/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                <Play className="h-4 w-4 fill-current" /> Yarışa Başla
              </button>
              <Link
                to="/story"
                className="apex-btn rounded-xl border border-menu-border bg-menu-surface px-5 py-3.5 text-[13px] text-menu-ink hover:border-gold"
              >
                <BookOpen className="h-4 w-4" /> Hikâye Atölyesi
              </Link>
              <Link
                to="/garage"
                className="apex-btn rounded-xl border border-menu-border bg-menu-surface px-5 py-3.5 text-[13px] text-menu-ink hover:border-gold"
              >
                <Wrench className="h-4 w-4" /> Garaj
              </Link>
              <Link
                to="/shop"
                className="apex-btn rounded-xl border border-gold/60 bg-gold-soft px-5 py-3.5 text-[13px] text-menu-ink hover:bg-gold/25"
              >
                <ShoppingBag className="h-4 w-4" /> Mağaza
              </Link>
              <Link
                to="/race"
                search={{ quick: true }}
                className="apex-btn rounded-xl px-2 py-3.5 text-[12px] text-menu-muted hover:text-menu-ink"
              >
                <Flag className="h-3.5 w-3.5" /> Hızlı tur
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <p className="mt-5 hidden text-[10px] uppercase tracking-[0.16em] text-menu-muted/80 sm:block">
              WASD / OKLAR · SPACE EL FRENİ · SHIFT NİTRO · C KAMERA · ESC DURAKLAT
            </p>
          </section>

          <section className="animate-rise space-y-3 [animation-delay:120ms]">
            {showSettings ? (
              <div className="rounded-2xl bg-secondary p-4 text-secondary-foreground">
                <div className="mb-3 flex items-center justify-between">
                  <p className="apex-eyebrow text-accent">Ayarlar</p>
                  <button
                    type="button"
                    onClick={() => setShowSettings(false)}
                    className="text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
                  >
                    Kapat
                  </button>
                </div>
                <SettingsPanel settings={save.settings} onChange={patchSettings} />
              </div>
            ) : (
              <MenuStats save={save} />
            )}

            <div className="menu-card rounded-2xl p-4">
              <p className="apex-eyebrow text-menu-muted">Kontroller</p>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-menu-ink/80">
                <span>Gaz / Fren</span>
                <span className="text-right font-mono text-menu-muted">W · S</span>
                <span>Direksiyon</span>
                <span className="text-right font-mono text-menu-muted">A · D</span>
                <span>El freni / Drift</span>
                <span className="text-right font-mono text-menu-muted">SPACE</span>
                <span>Nitro</span>
                <span className="text-right font-mono text-menu-muted">SHIFT</span>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}