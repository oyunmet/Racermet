export default function WreckOverlay({ onRepair, onFinish, health = 0, coins = 0 }) {
 const ratio = 1 - Math.max(0, Math.min(100, health)) / 100;
 const cost = Math.max(60, Math.round(ratio * 300));
 const canPay = coins >= cost;
 return (
 <div className="absolute inset-0 z-50 grid place-items-center bg-black/72 px-4
backdrop-blur-sm">
 <div className="w-full max-w-sm rounded-2xl border border-[#ff3d57]/40 bg-
[#160b0f]/95 p-5 text-center shadow-[0_40px_90px_-30px_rgba(0,0,0,1)]">
 <p className="font-display text-[10px] font-semibold uppercase tracking-[0.35em]
text-[#ff6b7d]">
 Kritik Hasar
 </p>
 <h2 className="mt-1 font-display text-2xl font-extrabold uppercase italic textwhite">
 Araç Durdu
 </h2>
 <p className="mt-2 text-sm text-white/55">
 Devam etmek için aracı tamir et. Tamir {cost} altın.
 </p>
 <div className="mt-4 space-y-2">
 <button
 onClick={onRepair}
 disabled={!canPay}
 className="w-full rounded-xl bg-gradient-to-r from-[#ffc25a] to-[#f07a08] py-
3 font-display text-sm font-bold uppercase tracking-widest text-black disabled:opacity-
45"
 >
 {cost} Altınla Tamir Et
 </button>
 <button
 onClick={onFinish}
 className="w-full rounded-xl border border-white/15 py-2.5 font-display textxs font-semibold uppercase tracking-[0.25em] text-white/50 transition hover:text-white"
 >
 Yarışı Bitir
 </button>
 </div>
 </div>
 </div>
 );
}