import { useEffect, useState } from "react";
export default function Intro({ onDone }) {
 const [phase, setPhase] = useState(0);
 useEffect(() => {
 const timers = [
 setTimeout(() => setPhase(1), 700),
 setTimeout(() => setPhase(2), 1900),
 setTimeout(() => setPhase(3), 2800),
 setTimeout(onDone, 3600),
 ];
 return () => timers.forEach(clearTimeout);
 }, [onDone]);
 return (
 <div
 onClick={onDone}
 className="fixed inset-0 z-[100] flex flex-col items-center justify-center
overflow-hidden bg-[#05070d]"
 >
 <div className="pointer-events-none absolute inset-0 opacity-70 [background:radialgradient(60%_60%_at_50%_42%,rgba(45,225,194,0.16),transparent_70%),radialgradient(50%_50%_at_50%_60%,rgba(255,138,13,0.12),transparent_72%)]" />
 <div
 className={`absolute inset-x-0 top-1/2 h-px origin-center bg-gradient-to-r fromtransparent via-[#2de1c2] to-transparent transition-all duration-[900ms] ${
 phase >= 1 ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
 }`}
 />
 <div
 className={`relative text-center transition-all duration-700 ${
 phase >= 1 ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
 }`}
 >
 <h1 className="font-display text-4xl font-black uppercase tracking-[0.18em] textwhite sm:text-6xl">
 MET <span className="text-[#2de1c2]">PRODUCTION</span>
 </h1>

 <p className="mt-3 text-[10px] uppercase tracking-[0.55em] text-white/45 sm:textxs">
 Muhammed Emin Türkoğlu
 </p>
 </div>
 <div
 className={`mt-9 transition-all duration-700 ${
 phase >= 2 ? "scale-100 opacity-100" : "scale-90 opacity-0"
 }`}
 >
 <span className="font-display text-lg font-extrabold uppercase italic tracking-
[0.3em] text-white/75">
 sunar
 </span>
 </div>
 <div
 className={`mt-4 transition-all duration-700 ${
 phase >= 3 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
 }`}
 >
 <h2 className="font-display text-xl font-black uppercase tracking-[0.25em] text-
[#ffc93c] sm:text-2xl">
 APEX ANADOLU
 </h2>
 </div>
 <button className="absolute bottom-7 right-7 font-display text-[10px] uppercase
tracking-[0.3em] text-white/30">
 Geç →
 </button>
 </div>
 );
}
