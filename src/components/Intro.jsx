import { useEffect, useState } from "react";

const KEY = "apex.intro.v1";
const STEPS = [
  { id: "studio", label: "MET PRODUCTION", sub: null },
  { id: "name", label: "Muhammed Emin Türkoğlu", sub: null },
  { id: "presents", label: "sunar", sub: null },
  { id: "title", label: "APEX ANADOLU", sub: "Anadolu'nun hızı" },
];

export default function Intro() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.sessionStorage.getItem(KEY)) return;
    window.sessionStorage.setItem(KEY, "1");
    setVisible(true);
    const timers = [
      setTimeout(() => setStep(1), 950),
      setTimeout(() => setStep(2), 1900),
      setTimeout(() => setStep(3), 2650),
      setTimeout(() => setVisible(false), 3800),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  if (!visible) return null;

  const current = STEPS[step];

  return (
    <div
      className="fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#04060a]"
      onClick={() => setVisible(false)}
      role="presentation"
    >
      <div className="absolute inset-0 opacity-40">
        <div className="absolute left-1/2 top-1/2 h-[1px] w-[70%] -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-primary to-transparent" />
        <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/25 blur-[70px]" />
      </div>

      <div className="relative px-6 text-center">
        <p
          key={current.id}
          className={
            step === 3
              ? "font-display text-[clamp(2.8rem,12vw,6rem)] leading-none text-foreground animate-in fade-in zoom-in-95 duration-500"
              : "animate-in fade-in slide-in-from-bottom-2 text-sm font-semibold uppercase tracking-[0.4em] text-white/85 duration-500"
          }
        >
          {current.label}
        </p>
        {current.sub && (
          <p className="mt-3 text-[10px] uppercase tracking-[0.45em] text-primary">
            {current.sub}
          </p>
        )}
      </div>

      <p className="absolute bottom-8 text-[9px] uppercase tracking-[0.35em] text-white/30">
        geçmek için dokun
      </p>
    </div>
  );
}