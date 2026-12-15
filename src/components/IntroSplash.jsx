import { useEffect, useState } from "react";

/** Açılış introsu — MET Production */
export default function IntroSplash({ onDone }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 120);
    const t2 = setTimeout(() => setPhase(2), 2000);
    const t3 = setTimeout(() => onDone?.(), 2900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[90] flex items-center justify-center overflow-hidden bg-menu-bg transition-opacity duration-700 ${
        phase >= 2 ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_45%,hsl(var(--gold-soft))_0%,transparent_70%)] opacity-70" />
      <div className="pointer-events-none absolute inset-5 rounded-[28px] border border-gold/35" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] menu-gold-rule" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] menu-gold-rule" />

      <div className="relative flex flex-col items-center px-8 text-center">
        <div
          className={`flex h-20 w-20 items-center justify-center rounded-full border border-gold/60 bg-menu-surface shadow-[0_20px_60px_-30px_hsl(var(--gold))] transition-all duration-700 ${
            phase >= 1 ? "scale-100 opacity-100" : "scale-90 opacity-0"
          }`}
        >
          <span className="font-display text-4xl font-extrabold tracking-tight text-gold">M</span>
        </div>

        <p
          className={`mt-6 font-display text-3xl font-extrabold uppercase tracking-[0.34em] text-menu-ink transition-all duration-700 sm:text-4xl ${
            phase >= 1 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          MET Production
        </p>

        <div
          className={`mt-5 h-[1px] w-40 menu-gold-rule transition-all duration-700 ${
            phase >= 1 ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
          }`}
        />

        <p
          className={`mt-5 max-w-md text-[11px] font-medium uppercase tracking-[0.3em] text-menu-muted transition-all delay-150 duration-700 ${
            phase >= 1 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          Muhammed Emin Türkoğlu yapımıdır
        </p>

        <p
          className={`mt-10 font-display text-[13px] font-bold uppercase tracking-[0.5em] text-gold/80 transition-opacity duration-700 ${
            phase >= 1 ? "opacity-100" : "opacity-0"
          }`}
        >
          Apex Anadolu
        </p>
      </div>
    </div>
  );
}