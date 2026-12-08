import { useState } from "react";
import TouchControls from "@/components/game/TouchControls";

export default function ControlTester() {
  const [steer, setSteer] = useState(0);
  const [brake, setBrake] = useState(false);
  const [nitro, setNitro] = useState(false);
  const [gas, setGas] = useState(false);

  const label = steer < -0.15 ? "SOL" : steer > 0.15 ? "SAĞ" : "DÜZ";

  return (
    <div className="relative h-64 overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(120%_90%_at_50%_0%,#16203a,#070b12_72%)]">
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
        <p className="font-display text-[10px] uppercase tracking-[0.35em] text-white/40">
          Direksiyon
        </p>
        <div className="relative h-2 w-44 rounded-full bg-white/10 sm:w-52">
          <div
            className="absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-gradient-to-br from-[#ffc25a] to-[#f07a08] shadow-[0_6px_16px_-4px_rgba(240,122,8,0.9)] transition-[left] duration-75"
            style={{ left: `calc(${50 + steer * 46}% - 10px)` }}
          />
        </div>
        <p className="font-display text-lg font-bold uppercase italic tracking-[0.2em] text-primary">
          {label}
        </p>
        <div className="flex gap-2 font-display text-[10px] uppercase tracking-[0.2em]">
          <span className={gas ? "text-primary" : "text-white/30"}>Gaz</span>
          <span className="text-white/20">·</span>
          <span className={brake ? "text-destructive" : "text-white/30"}>Fren</span>
          <span className="text-white/20">·</span>
          <span className={nitro ? "text-accent" : "text-white/30"}>Nitro</span>
        </div>
      </div>
      <TouchControls
        onSteer={setSteer}
        onBrake={setBrake}
        onNitro={setNitro}
        onGas={setGas}
      />
    </div>
  );
}