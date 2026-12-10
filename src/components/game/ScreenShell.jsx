import { ArrowLeft, Gem, Gauge } from "lucide-react";
import { StatPill } from "@/components/game/ui";

export default function ScreenShell({ title, subtitle, player, onBack, right, children }) {
  return (
    <div className="relative min-h-screen w-full game-shell no-select">
      <div className="pointer-events-none absolute inset-0 speed-grid opacity-30" />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1400px] flex-col px-4 pb-10 pt-5 sm:px-8 sm:pt-7">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Geri"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-black/30 text-muted-foreground transition hover:text-foreground"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              {subtitle ? (
                <p className="text-[9px] uppercase tracking-[0.3em] text-primary/80">{subtitle}</p>
              ) : null}
              <h1 className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {right}
            {player ? (
              <>
                <StatPill icon={Gem} value={player.gems} tone="cyan" />
                <StatPill icon={Gauge} value={Math.round(player.gold).toLocaleString("tr-TR")} tone="gold" />
              </>
            ) : null}
          </div>
        </header>

        <div className="mt-6 flex-1">{children}</div>
      </div>
    </div>
  );
}