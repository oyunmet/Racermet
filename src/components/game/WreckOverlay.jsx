import { Coins, Wrench } from "lucide-react";
import { formatGold } from "@/game/catalog";

export default function WreckOverlay({ cost, gold, onRepair, onFinish }) {
  const affordable = gold >= cost;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/90 px-4 backdrop-blur-md">
      <div className="w-full max-w-sm rounded-3xl border border-border/80 bg-card/95 p-6 text-center shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15">
          <Wrench className="h-5 w-5 text-destructive" />
        </div>
        <h2 className="mt-4 font-display text-3xl leading-none text-foreground">Araç hasarlı</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Gövde daha fazla dayanamadı. Tamir edip devam edebilir ya da yarışı burada
          bitirebilirsin.
        </p>

        <div className="mt-5 flex items-center justify-between rounded-2xl border border-border/70 bg-secondary/40 px-4 py-3">
          <span className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <Coins className="h-4 w-4 text-[hsl(var(--gold))]" /> Tamir
          </span>
          <span className="font-mono-num text-sm font-semibold text-foreground">
            {formatGold(cost)} altın
          </span>
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          Kasan: {formatGold(gold)} altın
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onRepair}
            disabled={!affordable}
            className="h-12 rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            {affordable ? "Altınla tamir et" : "Yetersiz altın"}
          </button>
          <button
            type="button"
            onClick={onFinish}
            className="h-11 rounded-full border border-border/70 text-sm font-semibold text-muted-foreground"
          >
            Yarışı bitir
          </button>
        </div>
      </div>
    </div>
  );
}