import { Check, Flag, Lock, MapPin, Trophy } from "lucide-react";
import { CHAPTERS } from "@/game/catalog";
import ScreenShell from "@/components/game/ScreenShell";
import { GameButton } from "@/components/game/ui";
import { cn } from "@/lib/utils";

const THEME_LABEL = { city: "Şehir", night: "Gece", riverside: "Sahil", desert: "Çöl" };

export default function StoryScreen({ profile, onBack, onStart }) {
  return (
    <ScreenShell title="Hikâye" subtitle="Sezon 1 · Şehir Efsanesi" player={profile} onBack={onBack}>
      <div className="grid gap-4 md:grid-cols-2">
        {CHAPTERS.map((ch, index) => {
          const unlocked = index <= profile.chapter_index;
          const done = index < profile.chapter_index;
          return (
            <div
              key={ch.id}
              className={cn(
                "glass relative overflow-hidden rounded-[26px] p-5 transition",
                unlocked ? "" : "opacity-60",
              )}
            >
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border font-heading text-lg font-bold",
                    done
                      ? "border-primary/40 bg-primary/12 text-primary"
                      : unlocked
                        ? "border-white/12 bg-white/6 text-foreground"
                        : "border-white/8 bg-black/30 text-muted-foreground",
                  )}
                >
                  {done ? <Check className="h-5 w-5" /> : unlocked ? ch.id : <Lock className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-base font-semibold tracking-tight">{ch.name}</h3>
                    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                      {THEME_LABEL[ch.theme]}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{ch.desc}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {(ch.target / 1000).toFixed(1)} km
                    </span>
                    <span className="flex items-center gap-1 text-primary">
                      <Trophy className="h-3 w-3" /> {ch.reward.toLocaleString("tr-TR")} altın
                    </span>
                    <span>{ch.xp} XP</span>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <GameButton
                  variant={unlocked ? "gold" : "glass"}
                  size="sm"
                  icon={unlocked ? Flag : Lock}
                  disabled={!unlocked}
                  onClick={() => onStart(ch)}
                  className="w-full"
                >
                  {done ? "Tekrar Yarış" : unlocked ? "Bölümü Başlat" : "Kilitli"}
                </GameButton>
              </div>
            </div>
          );
        })}
      </div>
    </ScreenShell>
  );
}