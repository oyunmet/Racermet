import { motion } from "framer-motion";
import { Coins, Gauge, RotateCcw, ShieldAlert, Trophy, Wrench, X } from "lucide-react";
import { GameButton, IconBubble } from "@/components/game/ui";

export default function ResultsModal({ result, onRetry, onExit, onRepair, repairPrice, gold }) {
  const wrecked = !result.completed;
  const canRepair = wrecked && gold >= repairPrice;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, y: 26, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="glass w-full max-w-lg rounded-[28px] p-6 sm:p-8"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <IconBubble icon={wrecked ? ShieldAlert : Trophy} tone={wrecked ? "red" : "gold"} />
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                {wrecked ? "Yarış Bitti" : "Bölüm Tamamlandı"}
              </p>
              <h3 className="font-heading text-2xl font-semibold tracking-tight">
                {wrecked ? "Araç kullanılamaz" : "Mükemmel sürüş"}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-muted-foreground transition hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {wrecked ? (
          <p className="mt-4 rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-[13px] leading-relaxed text-rose-200">
            Hasar %100'e ulaştı. Devam etmek için aracı onarman gerekiyor.
          </p>
        ) : null}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Stat label="Skor" value={result.score.toLocaleString("tr-TR")} icon={Trophy} />
          <Stat label="Mesafe" value={`${(result.distance / 1000).toFixed(2)} km`} icon={Gauge} />
          <Stat label="Kazanç" value={`${result.gold.toLocaleString("tr-TR")} ₺`} icon={Coins} />
          <Stat label="Hasar" value={`${result.damage}%`} icon={ShieldAlert} />
        </div>

        <div className="mt-7 flex flex-col gap-2.5">
          {wrecked ? (
            <GameButton variant="gold" size="lg" icon={Wrench} onClick={onRepair} disabled={!canRepair}>
              {canRepair ? `Onar · ${repairPrice.toLocaleString("tr-TR")} altın` : "Onarmak için altın yetersiz"}
            </GameButton>
          ) : null}
          <div className="flex gap-2.5">
            <GameButton variant="glass" size="md" icon={RotateCcw} onClick={onRetry} className="flex-1">
              Tekrar Dene
            </GameButton>
            <GameButton variant={wrecked ? "glass" : "gold"} size="md" onClick={onExit} className="flex-1">
              Menüye Dön
            </GameButton>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Stat({ label, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-black/25 px-4 py-3">
      <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.24em] text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <p className="mt-1 font-heading text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}