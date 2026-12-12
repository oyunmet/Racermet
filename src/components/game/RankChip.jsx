import { RANKS, rankFromXp } from "@/game/season";

export default function RankChip({ xp = 0, compact = false }) {
  const rank = rankFromXp(xp);
  return (
    <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card/70 px-3 py-1.5">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 font-mono-num text-[10px] font-bold text-primary">
        {rank.short}
      </span>
      {!compact && (
        <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground sm:block">
          {rank.title}
        </span>
      )}
      <span className="font-mono-num text-[11px] text-muted-foreground">
        {Math.round(xp)}
        {rank.next ? ` / ${rank.next.xp}` : ""}
      </span>
      <span className="sr-only">{RANKS[rank.index].title}</span>
    </div>
  );
}