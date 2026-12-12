import { Link, useLocation } from "@tanstack/react-router";
import { Coins, Home, Settings as SettingsIcon, Trophy, Wrench } from "lucide-react";
import RankChip from "@/components/game/RankChip";
import { formatGold } from "@/game/catalog";
import { useSave } from "@/lib/gameStore";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Ana Menü", icon: Home },
  { to: "/kariyer", label: "Şampiyona", icon: Trophy },
  { to: "/garaj", label: "Garaj", icon: Wrench },
  { to: "/ayarlar", label: "Ayarlar", icon: SettingsIcon },
];

export default function Layout({ children }) {
  const [save] = useSave();
  const location = useLocation();
  const path = location.pathname;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="group flex items-baseline gap-2">
            <span className="font-display text-2xl leading-none tracking-wide text-foreground">
              APEX
            </span>
            <span className="font-display text-2xl leading-none tracking-wide text-primary">
              ANADOLU
            </span>
          </Link>

          <nav className="ml-2 hidden items-center gap-1 md:flex">
            {NAV.map((item) => {
              const active = item.to === "/" ? path === "/" : path.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden sm:block">
              <RankChip xp={save?.xp || 0} compact />
            </div>
            <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1.5">
              <Coins className="h-4 w-4 text-[hsl(var(--gold))]" />
              <span className="font-mono-num text-sm font-semibold text-foreground">
                {save ? formatGold(save.gold) : "—"}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pb-12">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/95 backdrop-blur-xl md:hidden">
        <div className="flex items-stretch">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = item.to === "/" ? path === "/" : path.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}