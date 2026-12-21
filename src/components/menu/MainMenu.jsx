import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, Coins, Cog, Diamond, Flag, Play, ShoppingBag, Wrench, Gauge, Trophy, ArrowUpRight } from "lucide-react";
import MenuStats from "@/components/menu/MenuStats";
import MenuCarShowcase from "@/components/menu/MenuCarShowcase";
import ModePicker from "@/components/menu/ModePicker";
import SettingsPanel from "@/components/SettingsPanel";
import IntroSplash from "@/components/IntroSplash";
import { modeConfig } from "@/lib/gameStore";
import { DEFAULT_SAVE, formatGold, loadSave, writeSave } from "@/lib/gameStore";

const HERO = "https://media.base44.com/images/public/6b1f916187d734c98ba7dc70/cf205dd49028f4d9deae6f14017b8fb4_generated_image.png";

export default function MainMenu() {
  const navigate = useNavigate();
  const [save, setSave] = useState(DEFAULT_SAVE);
  const [showSettings, setShowSettings] = useState(false);
  const [intro, setIntro] = useState(false);
  useEffect(() => {
    setSave(loadSave());
    const onSave = (event) => setSave(event.detail);
    window.addEventListener("apex-save", onSave);
    try { if (!window.sessionStorage.getItem("apex_intro_seen")) { setIntro(true); window.sessionStorage.setItem("apex_intro_seen", "1"); } } catch (error) { console.warn("[APEX] Intro durumu saklanamadı:", error); }
    return () => window.removeEventListener("apex-save", onSave);
  }, []);
  const patchSettings = (patch) => setSave(writeSave({ settings: { ...save.settings, ...patch } }));
  const mode = modeConfig(save.settings.mode);

  return (
    <div className="apex-menu relative min-h-[100dvh] w-full overflow-hidden bg-[#080b10] text-white">
      {intro && <IntroSplash onDone={() => setIntro(false)} />}
      <div className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-45 animate-intro-pan" style={{ backgroundImage: `url(${HERO})` }} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_42%,rgba(220,38,38,.2),transparent_38%)]" />
      <div className="pointer-events-none absolute -left-1/4 top-[42%] h-px w-[150%] rotate-[-12deg] bg-gradient-to-r from-transparent via-red-500/35 to-transparent blur-[1px] animate-pulse" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#080b10] to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080b10] via-[#080b10]/90 to-[#080b10]/45" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#080b10]/55 via-transparent to-[#080b10]" />
      <div className="apex-menu-grid pointer-events-none absolute inset-0 opacity-30" />
      <div className="apex-menu-glow pointer-events-none absolute -right-40 top-10 h-[32rem] w-[32rem] rounded-full bg-red-600/20 blur-[100px]" />
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-red-500 to-transparent" />
      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[1440px] flex-col px-4 pb-7 pt-4 sm:px-8 lg:px-12">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center border border-red-500/70 bg-red-600/15 shadow-[0_0_35px_-12px_rgba(239,68,68,.8)]"><span className="font-display text-2xl font-black text-white">A</span></div>
            <div className="leading-tight"><p className="font-display text-lg font-black uppercase tracking-[0.22em]">APEX ANADOLU</p><p className="text-[9px] uppercase tracking-[0.34em] text-white/45">MET PRODUCTION · RACING DIVISION</p></div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/35 px-3 py-2"><Coins className="h-3.5 w-3.5 text-amber-400"/><span className="font-mono text-xs">{formatGold(save.money)}</span></div>
            <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/35 px-3 py-2"><Diamond className="h-3.5 w-3.5 text-cyan-300"/><span className="font-mono text-xs">{formatGold(save.diamonds)}</span></div>
            <button type="button" onClick={() => setShowSettings(v => !v)} aria-label="Ayarlar" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/40 hover:border-red-400"><Cog className="h-4 w-4"/></button>
          </div>
        </header>
        <main className="grid flex-1 items-center gap-7 py-7 lg:grid-cols-[1.05fr_.95fr] lg:gap-12">
          <section className="animate-rise">
            <div className="mb-4 flex items-center gap-3"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500 shadow-[0_0_14px_#ef4444]"/><p className="text-[10px] font-bold uppercase tracking-[.42em] text-red-400">Season 01 · Bosphorus Grand Prix</p></div>
            <h1 className="font-display text-[15vw] font-black leading-[.78] tracking-[-.055em] sm:text-[6.8rem] xl:text-[8rem]">APEX<span className="block text-red-500">ANADOLU</span></h1>
            <div className="mt-6 flex items-center gap-3"><span className="h-[2px] w-16 bg-red-500"/><p className="text-[10px] font-bold uppercase tracking-[.28em] text-white/55">Drive beyond limits</p></div>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/65">Boğaz'ın kıyısında hız, rekabet ve saf yarış heyecanı. Garajını hazırla, pistte iz bırak ve şampiyonluğa uzan.</p>
            <div className="mt-7 max-w-2xl rounded-2xl border border-white/10 bg-black/35 p-4 backdrop-blur-xl"><ModePicker mode={save.settings.mode} onMode={next => patchSettings({mode:next})} difficulty={save.settings.difficulty} onDifficulty={difficulty => patchSettings({difficulty})}/><p className="mt-3 text-[11px] text-white/50"><span className="font-bold text-white">{mode.name}:</span> {mode.detail}</p></div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => navigate({to:"/race"})} className="group relative col-span-2 flex min-h-[112px] items-end justify-between overflow-hidden rounded-2xl border border-red-400/60 bg-gradient-to-r from-red-800 via-red-600 to-orange-500 p-4 text-left shadow-[0_18px_55px_-24px_rgba(239,68,68,.8)] transition-transform hover:-translate-y-1 sm:min-h-[126px] sm:p-5">
                <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_20%,rgba(255,255,255,.16)_48%,transparent_65%)] opacity-70 transition-transform duration-700 group-hover:translate-x-8"/>
                <span className="relative"><span className="mb-2 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.3em] text-white/70"><span className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_12px_white]"/> Yarışa hazır</span><span className="block font-display text-4xl font-black uppercase leading-none sm:text-5xl">PİSTE ÇIK</span><span className="mt-1 block text-[10px] font-semibold uppercase tracking-[.2em] text-white/75">Motorları çalıştır · Şampiyonluğa sür</span></span>
                <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/15 transition-transform group-hover:scale-110"><Play className="h-5 w-5 fill-current"/></span>
              </button>
              <Link to="/garage" className="group relative flex min-h-[104px] flex-col justify-between overflow-hidden rounded-2xl border border-white/20 bg-[#172333]/90 p-3 shadow-xl transition-all hover:-translate-y-1 hover:border-red-400 sm:p-4">
                <span className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30 transition-transform duration-700 group-hover:scale-110" style={{backgroundImage:`url(${HERO})`}}/>
                <span className="relative flex items-center justify-between"><Wrench className="h-5 w-5 text-red-300"/><ArrowUpRight className="h-4 w-4 text-white/50"/></span>
                <span className="relative"><span className="block font-display text-2xl font-black uppercase">GARAJ</span><span className="text-[9px] font-semibold uppercase tracking-[.16em] text-white/55">Aracını geliştir & tamir et</span></span>
              </Link>
              <Link to="/shop" className="group relative flex min-h-[104px] flex-col justify-between overflow-hidden rounded-2xl border border-amber-200/25 bg-gradient-to-br from-[#34302a] to-[#12161d] p-3 shadow-xl transition-all hover:-translate-y-1 hover:border-amber-300 sm:p-4">
                <span className="pointer-events-none absolute -right-5 -top-7 h-28 w-28 rounded-full border-[14px] border-amber-300/10 transition-transform duration-700 group-hover:scale-125"/>
                <span className="relative flex items-center justify-between"><ShoppingBag className="h-5 w-5 text-amber-300"/><ArrowUpRight className="h-4 w-4 text-white/50"/></span>
                <span className="relative"><span className="block font-display text-2xl font-black uppercase">SHOWROOM</span><span className="text-[9px] font-semibold uppercase tracking-[.16em] text-white/55">Yeni araçları keşfet</span></span>
              </Link>
            </div>
            <p className="mt-5 text-[9px] font-semibold uppercase tracking-[.2em] text-white/35">WASD / ARROWS · SPACE HANDBRAKE · SHIFT NITRO · C CAMERA · ESC PAUSE</p>
          </section>
          <section className="animate-rise space-y-4 [animation-delay:120ms]">
            <div className="group relative overflow-hidden rounded-2xl border border-white/15 bg-black/30 shadow-2xl">
              <div className="aspect-[16/10] overflow-hidden"><img src={HERO} alt="Apex Anadolu yarış aracı" className="h-full w-full object-cover transition-transform duration-[1800ms] group-hover:scale-105" /></div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#080b10] via-transparent to-black/10"/>
              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5"><div className="flex items-center justify-between"><span className="text-[9px] font-bold uppercase tracking-[.3em] text-red-300">Featured machine</span><span className="flex items-center gap-1 text-[10px] text-white/70"><Gauge className="h-3 w-3"/> APEX GT</span></div><p className="mt-1 font-display text-3xl font-black uppercase tracking-wide">Built to dominate</p></div>
              <div className="absolute right-3 top-3 rounded-full border border-white/20 bg-black/45 px-3 py-1 text-[9px] uppercase tracking-[.22em] backdrop-blur">01 / 08 · Race collection</div>
            </div>
            <MenuCarShowcase />
            {showSettings ? <div className="rounded-2xl border border-white/10 bg-black/65 p-4 backdrop-blur-xl"><div className="mb-3 flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-widest text-red-300">Settings</p><button type="button" onClick={() => setShowSettings(false)} className="text-[10px] uppercase tracking-widest text-white/50">Close</button></div><SettingsPanel settings={save.settings} onChange={patchSettings}/></div> : <div className="rounded-2xl border border-white/10 bg-black/50 p-3 backdrop-blur-xl"><MenuStats save={save}/></div>}
          </section>
        </main>
      </div>
    </div>
  );
}
