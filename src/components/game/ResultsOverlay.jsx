import { Coins, Flag, Medal, RotateCcw, Star, Timer, Trophy } from "lucide-react";
import { formatGold, formatTime } from "@/game/catalog";
import { MEDALS } from "@/game/season";
import { cn } from "@/lib/utils";

export default function ResultsOverlay({ result, track, car, onRestart, onMenu, onGarage, onCareer }) {
  const podium = result.position <= 3;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/90 px-4 backdrop-blur-md">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-border/80 bg-card/95 shadow-2xl">
        <div className="relative border-b border-border/70 px-6 py-6 text-center">
          <div className="flex items-center justify-center gap-1">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={cn(
                  "h-5 w-5",
                  result.stars >= s ? "fill-[hsl(var(--gold))] text-[hsl(var(--gold))]" : "text-border"
                )}
              />
            ))}
          </div>
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            {track.name}
          </p>
          <h2 className="mt-1 font-display text-4xl leading-none text-foreground">
            {result.position === 1
              ? "ZAFER"
              : result.position <= 3
                ? "PODYUM"
                : "YARIŞ BİTTİ"}
          </h2>
          <p className="mt-2 font-mono-num text-sm text-primary">
            {result.position}. sıra · {result.total} araç
          </p>
        </div>

        {(result.medal || result.points > 0) && (
          <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-secondary/30 px-5 py-3">
            <div className="flex items-center gap-2">
              <Medal
                className="h-4 w-4"
                style={{ color: result.medal ? MEDALS[result.medal].color : "#6b6f76" }}
              />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground">
                {result.medal ? `${MEDALS[result.medal].label} madalya` : "madalya yok"}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              {result.points > 0 && (
                <span className="font-mono-num font-semibold text-[hsl(var(--gold))]">
                  +{result.points} puan
                </span>
              )}
              {result.standing && (
                <span className="font-mono-num text-muted-foreground">
                  {result.standing}/{result.standingOf}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-px bg-border/60">
          <div className="bg-card px-4 py-4">
            <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              <Timer className="h-3 w-3" /> Toplam
            </p>
            <p className="mt-1 font-mono-num text-base font-semibold text-foreground">
              {formatTime(result.time)}
            </p>
          </div>
          <div className="bg-card px-4 py-4">
            <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              <Flag className="h-3 w-3" /> En iyi tur
            </p>
            <p className="mt-1 font-mono-num text-base font-semibold text-foreground">
              {formatTime(result.bestLap)}
            </p>
          </div>
          <div className="bg-card px-4 py-4">
            <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              <Trophy className="h-3 w-3" /> Takedown
            </p>
            <p className="mt-1 font-mono-num text-base font-semibold text-foreground">
              {result.takedowns || 0}
            </p>
          </div>
          <div className="bg-card px-4 py-4">
            <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              <Coins className="h-3 w-3" /> Kazanç
            </p>
            <p className="mt-1 font-mono-num text-base font-semibold text-[hsl(var(--gold))]">
              +{formatGold(result.gold || 0)}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 p-4">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground"
          >
            <RotateCcw className="h-4 w-4" /> Tekrar yarış
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={podium ? onCareer : onGarage}
              className="h-11 rounded-full border border-border bg-secondary text-sm font-semibold text-foreground"
            >
              {podium ? "Şampiyona" : "Garaj"}
            </button>
            <button
              type="button"
              onClick={onMenu}
              className="h-11 rounded-full border border-border/70 text-sm font-semibold text-muted-foreground"
            >
              Ana menü
            </button>
          </div>
          <p className="pt-1 text-center text-[10px] uppercase tracking-[0.2em] text-muted-foreground/70">
            {car.name} · {result.rank ? `${result.rank.title} · ` : ""}sonuç kaydedildi
          </p>
        </div>
      </div>
    </div>
  );
}