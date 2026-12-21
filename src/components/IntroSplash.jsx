import { useEffect, useState } from "react";

const HERO = "https://media.base44.com/images/public/6b1f916187d734c98ba7dc70/cf205dd49028f4d9deae6f14017b8fb4_generated_image.png";

export default function IntroSplash({ onDone }) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const a = setTimeout(() => setPhase(1), 100);
    const b = setTimeout(() => setPhase(2), 3150);
    const c = setTimeout(() => onDone?.(), 3950);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); };
  }, [onDone]);

  return (
    <div className={`fixed inset-0 z-[90] overflow-hidden bg-[#080b10] transition-opacity duration-700 ${phase >= 2 ? "pointer-events-none opacity-0" : "opacity-100"}`}>
      <div className="absolute inset-0 bg-cover bg-center opacity-55 scale-105 animate-intro-pan" style={{ backgroundImage: `url(${HERO})` }} />
      <div className="absolute inset-0 bg-gradient-to-r from-[#080b10] via-[#080b10]/65 to-[#080b10]/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#080b10] via-transparent to-[#080b10]/45" />
      <div className="absolute inset-0 apex-vignette" />
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(115deg,transparent 0%,rgba(255,255,255,.08) 48%,transparent 52%)", backgroundSize: "220% 100%", animation: "apexIntroSweep 4.2s ease-in-out infinite" }} />
      <div className="absolute left-0 top-[31%] h-px w-full origin-left bg-gradient-to-r from-transparent via-red-500/70 to-transparent transition-transform duration-[1800ms]" style={{ transform: phase >= 1 ? "scaleX(1)" : "scaleX(0)" }} />
      <div className="absolute bottom-[22%] left-0 h-px w-full origin-right bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform delay-300 duration-[2200ms]" style={{ transform: phase >= 1 ? "scaleX(1)" : "scaleX(0)" }} />
      <div className="absolute right-6 top-1/2 hidden -translate-y-1/2 rotate-90 items-center gap-3 text-[9px] font-bold uppercase tracking-[.45em] text-white/40 sm:flex"><span className="h-px w-12 bg-red-500/70"/> Racing is in our DNA <span className="h-px w-12 bg-white/25"/></div>
      <div className="relative flex min-h-full flex-col justify-between p-7 sm:p-12 lg:p-16">
        <div className={`flex items-center gap-3 transition-all duration-700 ${phase ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"}`}>
          <span className="flex h-11 w-11 items-center justify-center border border-red-500/70 bg-red-600/15 font-display text-2xl font-black text-white">A</span>
          <span className="font-display text-xs font-bold uppercase tracking-[0.38em] text-white/75">MET Production presents</span>
        </div>
        <div className="relative max-w-3xl">
          <p className={`mb-4 text-[10px] font-bold uppercase tracking-[0.55em] text-red-400 transition-all delay-100 duration-700 ${phase ? "translate-x-0 opacity-100" : "-translate-x-8 opacity-0"}`}>The streets are calling</p>
          <h1 className={`font-display text-[20vw] font-black leading-[0.76] tracking-[-0.055em] text-white transition-all duration-1000 sm:text-[10rem] ${phase ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"}`}>APEX<span className="block text-red-500">ANADOLU</span></h1>
          <div className={`mt-7 flex items-center gap-4 transition-all delay-300 duration-700 ${phase ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}>
            <span className="h-[2px] w-14 bg-red-500" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-white/65 sm:text-xs">Own the road · Claim the crown</p>
          </div>
          <div className={`mt-10 grid max-w-xl grid-cols-3 gap-2 transition-all delay-500 duration-700 ${phase ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}>
            <div className="border-l border-red-500/70 bg-black/25 px-3 py-2 backdrop-blur"><p className="font-display text-lg font-black text-white sm:text-2xl">06</p><p className="text-[8px] uppercase tracking-[.2em] text-white/45">Machines</p></div>
            <div className="border-l border-red-500/70 bg-black/25 px-3 py-2 backdrop-blur"><p className="font-display text-lg font-black text-white sm:text-2xl">01</p><p className="text-[8px] uppercase tracking-[.2em] text-white/45">Grand Prix</p></div>
            <div className="border-l border-red-500/70 bg-black/25 px-3 py-2 backdrop-blur"><p className="font-display text-lg font-black text-white sm:text-2xl">∞</p><p className="text-[8px] uppercase tracking-[.2em] text-white/45">Adrenaline</p></div>
          </div>
        </div>
        <div className={`flex items-end justify-between gap-4 transition-opacity delay-500 duration-700 ${phase ? "opacity-100" : "opacity-0"}`}>
          <p className="text-[9px] uppercase tracking-[0.25em] text-white/45">Muhammed Emin Türkoğlu · MET Production</p>
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.25em] text-white/65"><span className="h-1 w-12 overflow-hidden bg-white/15"><span className="block h-full w-full origin-left animate-intro-load bg-red-500" /></span>Start your engine</div>
        </div>
      </div>
    </div>
  );
}
