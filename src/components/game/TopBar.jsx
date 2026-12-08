import { Link } from "@tanstack/react-router";
import { Coins, Star, ChevronLeft } from "lucide-react";
import { useProfile, totalStars } from "@/lib/gameStore";

export default function TopBar({ title, back = "/", right = null }) {
  const profile = useProfile();

  return (
    <header className="mb-6 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {back && (
          <Link
            to={back}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/12 bg-white/[0.05] text-white/60 transition hover:border-white/30 hover:text-white"
            aria-label="Geri"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
        )}
        <div className="min-w-0">
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.42em] text-primary">
            Apex Anadolu
          </p>
          <h1 className="truncate font-display text-2xl font-extrabold uppercase italic leading-none tracking-wide text-white sm:text-3xl">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5">
          <Coins className="h-3.5 w-3.5 text-[#ffc93c]" />
          <span className="font-display text-sm font-bold tracking-wide text-white">
            {profile.coins.toLocaleString("tr-TR")}
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5">
          <Star className="h-3.5 w-3.5 text-accent" />
          <span className="font-display text-sm font-bold tracking-wide text-white">
            {totalStars(profile)}
          </span>
        </div>
        {right}
      </div>
    </header>
  );
}