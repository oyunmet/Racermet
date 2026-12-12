import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Flag, Gauge, MapPin, Target, Timer, Trophy, Wrench } from "lucide-react";
import Layout from "@/components/Layout";
import { Image } from "@/components/ui/image";
import MedalBoard from "@/components/game/MedalBoard";
import ObjectiveList from "@/components/game/ObjectiveList";
import RankChip from "@/components/game/RankChip";
import SeasonStrip from "@/components/game/SeasonStrip";
import { CARS, TRACKS, formatGold, formatTime, getCar, getPaint, getTheme } from "@/game/catalog";
import { MEDALS, medalFor } from "@/game/season";
import { useSave } from "@/lib/gameStore";

const HERO_IMAGE =
  "https://media.base44.com/images/public/6b1bc296c0f729c0e1284c44/e2079730e61b2e66134e137a05d3a549_generated_image.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "APEX ANADOLU — 3D Anadolu Yarış Oyunu" },
      {
        name: "description",
        content:
          "Anadolu'nun beş bölgesinde, altı özgün otomobille mobil öncelikli 3D yarış. Kariyer, garaj, yükseltme ve pist rekorları.",
      },
    ],
  }),
  component: HomePage,
});

function StatBar({ label, value }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 shrink-0 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary/70 to-primary"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="w-7 text-right font-mono-num text-[11px] text-muted-foreground">
        {value}
      </span>
    </div>
  );
}

function HomePage() {
  const [save, updateSave] = useSave();
  const activeCar = getCar(save?.activeCar || "tulpar");
  const paint = getPaint(getPaintId(save, activeCar.id));
  const ownedCount = save?.cars?.length || 1;

  return (
    <Layout>
      {/* HERO */}
      <section className="relative overflow-hidden rounded-3xl border border-border/70">
        <Image
          src={HERO_IMAGE}
          alt="Anadolu sahil yolu"
          className="absolute inset-0 h-full w-full"
          fittingType="fill"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/45 to-transparent" />
        <div className="grid-lines absolute inset-0 opacity-[0.07]" />

        <div className="relative px-6 py-14 sm:px-10 sm:py-20 lg:py-24">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">
            <span className="h-px w-8 bg-primary" />
            MET PRODUCTION
          </div>
          <h1 className="mt-5 font-display text-[clamp(3.2rem,11vw,7.5rem)] leading-[0.86] text-foreground">
            APEX
            <br />
            <span className="text-primary text-glow">ANADOLU</span>
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Boğaz'ın sahil yolundan Kapadokya'nın vadilerine, Erzurum'un buzlu
            zirvelerine. Altı özgün otomobil, beş bölge, tek bir rekor: seninki.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/yaris"
              search={{ track: "bogaz", car: activeCar.id, laps: 3, mode: "quick" }}
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] active:scale-[0.99]"
            >
              <Flag className="h-4 w-4" />
              HIZLI YARIŞ
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/kariyer"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card/60 px-6 text-sm font-semibold text-foreground backdrop-blur transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Trophy className="h-4 w-4" />
              Şampiyona
            </Link>
            <Link
              to="/garaj"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card/60 px-6 text-sm font-semibold text-foreground backdrop-blur transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Wrench className="h-4 w-4" />
              Garaj
            </Link>
          </div>

          <dl className="mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-border/60 pt-6">
            {[
              { k: "Araç", v: `${ownedCount}/${CARS.length}` },
              { k: "Pist", v: String(TRACKS.length) },
              { k: "Galibiyet", v: String(save?.stats?.wins || 0) },
            ].map((s) => (
              <div key={s.k}>
                <dd className="font-mono-num text-2xl font-semibold text-foreground">{s.v}</dd>
                <dt className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  {s.k}
                </dt>
              </div>
            ))}
          </dl>

          <div className="relative mt-5">
            <RankChip xp={save?.xp || 0} />
          </div>
        </div>
      </section>

      {/* SEZON / ŞAMPİYONA */}
      <SeasonStrip save={save} carId={activeCar.id} />

      {/* GÜNLÜK GÖREVLER + MADALYALAR */}
      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-border/70 bg-card/50 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl leading-none text-foreground">
              <Target className="h-4 w-4 text-muted-foreground" />
              GÜNÜN GÖREVLERİ
            </h2>
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              her gün yenilenir
            </span>
          </div>
          <div className="mt-4">
            <ObjectiveList save={save} updateSave={updateSave} carId={activeCar.id} />
          </div>
        </div>

        <div className="rounded-3xl border border-border/70 bg-card/50 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl leading-none text-foreground">
              <Timer className="h-4 w-4 text-muted-foreground" />
              PİST MADALYALARI
            </h2>
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              zaman denemesi
            </span>
          </div>
          <div className="mt-4">
            <MedalBoard save={save} carId={activeCar.id} />
          </div>
        </div>
      </section>

      {/* ACTIVE CAR + QUICK TRACKS */}
      <section className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/60 p-6 lg:col-span-3 sm:p-8">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl"
            style={{ background: `${paint.hex}33` }}
          />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                Aktif Araç
              </p>
              <h2 className="mt-2 font-display text-5xl leading-none text-foreground">
                {activeCar.name}
              </h2>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-primary">
                {activeCar.klass}
              </p>
            </div>
            <span
              className="h-9 w-9 rounded-full border border-white/25 shadow-inner"
              style={{ background: paint.hex }}
              title={paint.name}
            />
          </div>

          <p className="relative mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            {activeCar.blurb}
          </p>

          <div className="relative mt-6 space-y-2.5">
            <StatBar label="Hız" value={activeCar.stats.speed} />
            <StatBar label="İvme" value={activeCar.stats.accel} />
            <StatBar label="Tutuş" value={activeCar.stats.grip} />
            <StatBar label="Fren" value={activeCar.stats.brake} />
          </div>

          <div className="relative mt-6 flex items-center gap-3 border-t border-border/60 pt-5">
            <Gauge className="h-4 w-4 text-muted-foreground" />
            <span className="font-mono-num text-sm text-foreground">
              {activeCar.topSpeed} km/s
            </span>
            <Link
              to="/garaj"
              className="ml-auto text-xs font-semibold uppercase tracking-wider text-primary hover:underline"
            >
              Modifiye et
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-border/70 bg-card/60 p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl leading-none text-foreground">Pist Rekorları</h3>
            <Timer className="h-4 w-4 text-muted-foreground" />
          </div>
          <ul className="mt-5 space-y-1">
            {TRACKS.slice(0, 4).map((t) => {
              const theme = getTheme(t.theme);
              return (
                <li key={t.id}>
                  <Link
                    to="/yaris"
                    search={{ track: t.id, car: activeCar.id, laps: t.laps, mode: "quick" }}
                    className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-secondary/60"
                  >
                    <span
                      className="h-8 w-1 rounded-full"
                      style={{ background: theme.accent }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {t.name}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {t.city} · {t.laps} tur
                      </span>
                    </span>
                    <span className="font-mono-num text-xs text-muted-foreground">
                      {save?.best?.[t.id] ? formatTime(save.best[t.id]) : "—"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* TRACKS */}
      <section className="mt-10">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-3xl leading-none text-foreground sm:text-4xl">
            Bölgeler
          </h2>
          <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            {TRACKS.length} pist
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRACKS.map((track) => {
            const theme = getTheme(track.theme);
            return (
              <Link
                key={track.id}
                to="/yaris"
                search={{ track: track.id, car: activeCar.id, laps: track.laps, mode: "quick" }}
                className="group relative overflow-hidden rounded-2xl border border-border/70 p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40"
              >
                <div
                  className="absolute inset-0 opacity-90 transition-opacity group-hover:opacity-100"
                  style={{
                    background: `linear-gradient(150deg, ${theme.skyTop} 0%, ${theme.fog} 55%, ${theme.ground} 100%)`,
                  }}
                />
                <div className="absolute inset-0 bg-background/35" />
                <div className="relative">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-white/70">
                    <MapPin className="h-3 w-3" />
                    {track.city}
                  </div>
                  <h3 className="mt-2 font-display text-2xl leading-none text-white">
                    {track.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/70">
                    {track.blurb}
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white/85">
                      {track.laps} tur
                    </span>
                    <span className="rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white/85">
                      {"★".repeat(track.difficulty)}
                    </span>
                    <span className="ml-auto flex items-center gap-1.5 font-mono-num text-[11px] text-white/80">
                      {medalFor(track.id, save?.best?.[track.id]) && (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            background: MEDALS[medalFor(track.id, save?.best?.[track.id])].color,
                          }}
                        />
                      )}
                      {save?.best?.[track.id] ? formatTime(save.best[track.id]) : "yeni"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <footer className="mt-14 flex flex-col items-center gap-1 border-t border-border/60 pt-8 text-center">
        <p className="font-display text-xl tracking-wide text-muted-foreground">
          MET PRODUCTION
        </p>
        <p className="text-xs text-muted-foreground">Muhammed Emin Türkoğlu</p>
        <p className="mt-3 font-mono-num text-[10px] uppercase tracking-[0.25em] text-muted-foreground/60">
          {save ? `${formatGold(save.gold)} altın · ${save.stats.races} yarış` : "yükleniyor"}
        </p>
      </footer>
    </Layout>
  );
}

function getPaintId(save, carId) {
  return (save?.paints || {})[carId] || "turkuaz";
}