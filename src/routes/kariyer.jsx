import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Coins, Crown, Flag, Medal, Target, Trophy } from "lucide-react";
import Layout from "@/components/Layout";
import MedalBoard from "@/components/game/MedalBoard";
import ObjectiveList from "@/components/game/ObjectiveList";
import RankChip from "@/components/game/RankChip";
import SeasonCalendar from "@/components/game/SeasonCalendar";
import StandingsTable from "@/components/game/StandingsTable";
import { formatGold, getCar } from "@/game/catalog";
import {
  SEASON_EVENTS,
  SEASON_NAME,
  SEASON_YEAR,
  completedEvents,
  isChampion,
  medalCount,
  nextEvent,
  playerStanding,
} from "@/game/season";
import { useSave } from "@/lib/gameStore";

export const Route = createFileRoute("/kariyer")({
  head: () => ({
    meta: [
      { title: "Şampiyona — APEX ANADOLU" },
      {
        name: "description",
        content:
          "Anadolu Kupası: 12 etaplık şampiyona, rakip sürücüler, puan sıralaması, madalyalar ve günlük görevler.",
      },
    ],
  }),
  component: SeasonPage,
});

function StatTile({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card/60 px-4 py-3">
      <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p className="mt-1.5 font-mono-num text-lg font-semibold text-foreground">{value}</p>
      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SeasonPage() {
  const [save, updateSave] = useSave();
  const carId = save?.activeCar || "tulpar";
  const car = getCar(carId);
  const standing = playerStanding(save);
  const upcoming = nextEvent(save);
  const done = completedEvents(save);
  const medals = medalCount(save);
  const champion = isChampion(save);

  return (
    <Layout>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-primary">
            {SEASON_NAME} · {SEASON_YEAR}
          </p>
          <h1 className="mt-2 font-display text-4xl leading-none text-foreground sm:text-5xl">
            ŞAMPİYONA
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
            On iki etap, yedi rakip sürücü, tek kupa. Her yarış sıralamaya puan yazar;
            sezon sonunda en çok puanı toplayan Anadolu Kupası'nı alır.
          </p>
        </div>
        <RankChip xp={save?.xp || 0} />
      </div>

      {champion && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[hsl(var(--gold))]/40 bg-[hsl(var(--gold))]/10 px-5 py-4">
          <Crown className="h-6 w-6 text-[hsl(var(--gold))]" />
          <div>
            <p className="font-display text-2xl leading-none text-[hsl(var(--gold))]">
              ANADOLU KUPASI ŞAMPİYONU
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Sezonu zirvede bitirdin. Şimdi pist rekorları senin.
            </p>
          </div>
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatTile
          icon={Trophy}
          label="Sıralama"
          value={`${standing.index + 1}.`}
          hint={`${standing.row?.points || 0} puan`}
        />
        <StatTile
          icon={Flag}
          label="Etap"
          value={`${done}/${SEASON_EVENTS.length}`}
          hint={upcoming ? `sıradaki: ${upcoming.event.round}. tur` : "sezon tamam"}
        />
        <StatTile
          icon={Medal}
          label="Madalya"
          value={medals.total}
          hint={`${medals.gold} altın · ${medals.silver} gümüş`}
        />
        <StatTile
          icon={Coins}
          label="Kasa"
          value={formatGold(save?.gold || 0)}
          hint={`${car.name} ile yarışıyorsun`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl leading-none text-foreground">SÜRÜCÜLER</h2>
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              G: galibiyet · P: puan
            </span>
          </div>
          <div className="mt-3">
            <StandingsTable table={standing.table} limit={8} />
          </div>

          <div className="mt-6 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl leading-none text-foreground">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              TAKVİM
            </h2>
            {upcoming && (
              <Link
                to="/yaris"
                search={{
                  track: upcoming.event.trackId,
                  car: carId,
                  laps: upcoming.event.laps,
                  mode: "season",
                  event: upcoming.event.id,
                }}
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary hover:underline"
              >
                sıradaki etaba çık
              </Link>
            )}
          </div>
          <div className="mt-3">
            <SeasonCalendar save={save} carId={carId} />
          </div>
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-2xl leading-none text-foreground">
              <Target className="h-4 w-4 text-muted-foreground" />
              GÜNÜN GÖREVLERİ
            </h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Her gün üç yeni hedef. Gece yarısı yenilenir.
            </p>
            <div className="mt-3">
              <ObjectiveList save={save} updateSave={updateSave} carId={carId} />
            </div>
          </div>

          <div>
            <h2 className="flex items-center gap-2 font-display text-2xl leading-none text-foreground">
              <Medal className="h-4 w-4 text-muted-foreground" />
              PİST MADALYALARI
            </h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              En hızlı turuna göre altın, gümüş veya bronz.
            </p>
            <div className="mt-3">
              <MedalBoard save={save} carId={carId} />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}