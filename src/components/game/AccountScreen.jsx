import { useEffect, useState } from "react";
import { LogIn, LogOut, Trophy, User, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { fetchLeaderboard } from "@/lib/progress";
import ScreenShell from "@/components/game/ScreenShell";
import { GameButton, IconBubble } from "@/components/game/ui";
import { xpForLevel } from "@/game/catalog";

export default function AccountScreen({ profile, onBack, muted, onToggleMute }) {
  const { user, isAuthenticated, logout, navigateToLogin } = useAuth();
  const [board, setBoard] = useState([]);

  useEffect(() => {
    let alive = true;
    fetchLeaderboard().then((rows) => {
      if (alive) setBoard(rows);
    });
    return () => {
      alive = false;
    };
  }, []);

  const xpMax = xpForLevel(profile.level);
  const xpPct = Math.min(100, (profile.xp / xpMax) * 100);

  return (
    <ScreenShell title="Hesap" subtitle="Sürücü Profili" player={profile} onBack={onBack}>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="glass rounded-[26px] p-6">
            <div className="flex items-center gap-4">
              <IconBubble icon={User} tone="gold" className="h-14 w-14 rounded-2xl" />
              <div className="min-w-0">
                <p className="font-heading text-lg font-semibold tracking-tight">
                  {isAuthenticated ? user?.full_name || user?.email : "Misafir Sürücü"}
                </p>
                <p className="text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
                  Seviye {profile.level} · {profile.total_races} yarış
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                <span>Seviye İlerlemesi</span>
                <span className="tabular-nums">
                  {profile.xp} / {xpMax}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/8">
                <div className="h-full rounded-full bg-gradient-to-r from-[#ffe9a8] to-[#c8922f]" style={{ width: `${xpPct}%` }} />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/8 bg-black/25 px-4 py-3">
                <p className="text-[9px] uppercase tracking-[0.24em] text-muted-foreground">En Uzun Mesafe</p>
                <p className="mt-1 font-heading text-lg font-semibold tabular-nums">
                  {(profile.best_distance / 1000).toFixed(2)} km
                </p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-black/25 px-4 py-3">
                <p className="text-[9px] uppercase tracking-[0.24em] text-muted-foreground">Toplam Skor</p>
                <p className="mt-1 font-heading text-lg font-semibold tabular-nums">
                  {Math.round(profile.total_score).toLocaleString("tr-TR")}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              {isAuthenticated ? (
                <GameButton variant="glass" size="md" icon={LogOut} onClick={() => logout()}>
                  Çıkış Yap
                </GameButton>
              ) : (
                <GameButton variant="gold" size="md" icon={LogIn} onClick={() => navigateToLogin()}>
                  Giriş Yap / Kayıt Ol
                </GameButton>
              )}
              <GameButton
                variant="ghost"
                size="sm"
                icon={muted ? VolumeX : Volume2}
                onClick={onToggleMute}
                className="justify-start"
              >
                Ses {muted ? "kapalı" : "açık"}
              </GameButton>
            </div>
            {!isAuthenticated ? (
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                Misafir olarak oynayabilirsin; ilerlemen bu cihazda saklanır. Giriş yaparsan buluta kaydedilir.
              </p>
            ) : null}
          </div>
        </div>

        <div className="glass rounded-[26px] p-6">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            <p className="font-heading text-sm font-semibold tracking-tight">Liderlik Tablosu</p>
          </div>
          {board.length === 0 ? (
            <p className="rounded-2xl border border-white/8 bg-black/20 px-4 py-6 text-center text-[12px] text-muted-foreground">
              Henüz kayıtlı skor yok. Giriş yapıp yarışarak tabloya gir.
            </p>
          ) : (
            <div className="space-y-2">
              {board.map((row, i) => (
                <div
                  key={row.id || i}
                  className="flex items-center gap-3 rounded-2xl border border-white/7 bg-black/25 px-4 py-2.5"
                >
                  <span className="font-heading text-sm font-bold tabular-nums text-muted-foreground">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold">{row.player_name || "Sürücü"}</p>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                      {row.car_name || "APEX"}
                    </p>
                  </div>
                  <span className="font-heading text-sm font-bold tabular-nums gold-text">
                    {Math.round(row.score).toLocaleString("tr-TR")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ScreenShell>
  );
}