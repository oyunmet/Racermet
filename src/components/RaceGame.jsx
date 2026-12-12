import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Flag, Gauge, RotateCcw, TriangleAlert } from "lucide-react";
import RaceEngine from "@/game/RaceEngine";
import { formatTime, getCar, getPaint, getTrack } from "@/game/catalog";
import { carPaintId, carUpgrades, recordRace, useSave } from "@/lib/gameStore";
import { positionReward, positionStars } from "@/game/career";
import { POINTS, medalFor, playerStanding, rankFromXp } from "@/game/season";
import RaceHud from "@/components/game/RaceHud";
import ResultsOverlay from "@/components/game/ResultsOverlay";
import WreckOverlay from "@/components/game/WreckOverlay";

export default function RaceGame({ trackId, carId, laps, mode, eventId, reward = 0, opponents, difficulty }) {
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const savedRef = useRef(false);
  const [save, updateSave] = useSave();
  const navigate = useNavigate();

  const track = getTrack(trackId);
  const car = getCar(carId || save?.activeCar || "tulpar");
  const [runId, setRunId] = useState(0);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("countdown");
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState(null);
  const [result, setResult] = useState(null);
  const [wreck, setWreck] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState(null);

  const paint = getPaint(save ? carPaintId(save, car.id) : "turkuaz");

  useEffect(() => {
    if (!containerRef.current || !save) return;
    let engine = null;
    try {
      engine = new RaceEngine({
        container: containerRef.current,
        track,
        car,
        laps: laps || track.laps,
        opponents: opponents ?? 5,
        difficulty: difficulty || track.difficulty,
        settings: save.settings,
        upgrades: carUpgrades(save, car.id),
        onEvent: (event) => {
          if (event.type === "hud") setHud(event.data);
          else if (event.type === "finish") setResult(event.data);
          else if (event.type === "wreck") setWreck(true);
          else if (event.type === "autopause") setPaused(true);
        },
      });
      engine.setPaint(paint.hex, paint.metal);
      engine.init();
      engineRef.current = engine;
      if (typeof window !== "undefined") window.__raceEngine = engine;
      setReady(true);
    } catch (err) {
      setError(err?.message || "Sahne başlatılamadı");
      return undefined;
    }

    return () => {
      setReady(false);
      engineRef.current = null;
      if (typeof window !== "undefined") window.__raceEngine = null;
      engine.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save === null, track.id, car.id, runId]);

  // Geri sayım
  useEffect(() => {
    if (!ready || status !== "countdown") return undefined;
    if (count <= 0) {
      setStatus("racing");
      engineRef.current?.setPaused(false);
      return undefined;
    }
    const timer = setTimeout(() => setCount((c) => c - 1), 800);
    return () => clearTimeout(timer);
  }, [count, status, ready]);

  const finishRace = useCallback(
    (data) => {
      if (savedRef.current) return;
      savedRef.current = true;
      const stars = positionStars(data.position);
      const gold = positionReward(reward || 800, data.position);
      const medal = medalFor(track.id, data.bestLap);
      const points = eventId ? POINTS[data.position - 1] || 0 : 0;

      let projected = null;
      if (save) {
        projected = recordRace(save, {
          trackId: track.id,
          position: data.position,
          total: data.total,
          timeMs: data.time,
          bestLapMs: data.bestLap,
          gold,
          stars,
          takedowns: data.takedowns,
          drift: data.drift,
          eventId: eventId || null,
          clean: (data.health ?? 100) >= 99,
          laps: data.laps?.length || 0,
        });
        updateSave(() => projected);
      }

      const standing = projected ? playerStanding(projected) : null;
      setResult({
        ...data,
        gold,
        stars,
        medal,
        points,
        standing: standing ? standing.index + 1 : null,
        standingOf: standing ? standing.of : null,
        rank: projected ? rankFromXp(projected.xp) : null,
      });
    },
    [eventId, reward, track.id, updateSave, save]
  );

  useEffect(() => {
    if (result && !result.gold) finishRace(result);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const restart = () => {
    savedRef.current = false;
    setResult(null);
    setWreck(false);
    setHud(null);
    setCount(3);
    setStatus("countdown");
    setRunId((n) => n + 1);
  };

  const repairCost = wreck ? Math.round(Math.min(300, Math.max(60, 60 + (100 - (hud?.health ?? 0)) * 2.4))) : 0;

  const doRepair = () => {
    if (!save || save.gold < repairCost) return;
    updateSave((prev) => ({ ...prev, gold: prev.gold - repairCost }));
    setWreck(false);
    engineRef.current?.repair();
  };

  const endRace = () => {
    if (engineRef.current) engineRef.current.setPaused(true);
    finishRace({
      position: Math.max(1, hud?.position ?? 1),
      total: hud?.total ?? 1,
      time: Math.round((engineRef.current?.time || 0) * 1000),
      bestLap: Math.round((engineRef.current?.bestLap || 0) * 1000),
      takedowns: engineRef.current?.takedowns || 0,
      drift: Math.round((engineRef.current?.longestDrift || 0) * 1000),
      health: hud?.health ?? 100,
    });
  };

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <TriangleAlert className="h-10 w-10 text-destructive" />
        <h1 className="font-display text-3xl text-foreground">Sahne açılamadı</h1>
        <p className="max-w-sm text-sm text-muted-foreground">{error}</p>
        <Link
          to="/"
          className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Ana menüye dön
        </Link>
      </div>
    );
  }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-black">
      <div ref={containerRef} className="absolute inset-0" />

      <RaceHud
        hud={hud}
        track={track}
        car={car}
        status={status}
        count={count}
        paused={paused}
        mode={mode}
        onTouch={(patch) => engineRef.current?.setTouch(patch)}
        onPause={() => {
          setPaused(true);
          engineRef.current?.setPaused(true);
        }}
        onResume={() => {
          setPaused(false);
          engineRef.current?.setPaused(false);
        }}
        onCamera={() => engineRef.current?.toggleCamera()}
      />

      {wreck && (
        <WreckOverlay
          cost={repairCost}
          gold={save?.gold || 0}
          onRepair={doRepair}
          onFinish={endRace}
        />
      )}

      {result && (
        <ResultsOverlay
          result={result}
          track={track}
          car={car}
          onRestart={restart}
          onMenu={() => navigate({ to: "/" })}
          onGarage={() => navigate({ to: "/garaj" })}
          onCareer={() => navigate({ to: "/kariyer" })}
        />
      )}

      {paused && !wreck && !result && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-background/85 backdrop-blur-md">
          <Flag className="h-8 w-8 text-primary" />
          <h2 className="font-display text-4xl text-foreground">Duraklatıldı</h2>
          <p className="max-w-xs text-center text-sm text-muted-foreground">
            {track.name} · {car.name}
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setPaused(false);
                engineRef.current?.setPaused(false);
              }}
              className="h-12 min-w-[200px] rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
            >
              Devam et
            </button>
            <button
              type="button"
              onClick={restart}
              className="inline-flex h-12 min-w-[200px] items-center justify-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground"
            >
              <RotateCcw className="h-4 w-4" /> Yeniden başlat
            </button>
            <Link
              to="/"
              className="inline-flex h-12 min-w-[200px] items-center justify-center gap-2 rounded-full border border-border/60 px-6 text-sm font-semibold text-muted-foreground"
            >
              <Gauge className="h-4 w-4" /> Ana menü
            </Link>
          </div>
          {hud?.bestLap ? (
            <p className="font-mono-num text-xs text-muted-foreground">
              En iyi tur {formatTime(hud.bestLap)}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}