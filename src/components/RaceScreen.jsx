import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Pause } from "lucide-react";
import RaceEngine from "@/game/Engine";
import Hud from "@/components/race/Hud";
import TouchControls from "@/components/race/TouchControls";
import Countdown from "@/components/race/Countdown";
import PauseMenu from "@/components/race/PauseMenu";
import ResultsOverlay from "@/components/race/ResultsOverlay";
import { DEFAULT_SAVE, PAINTS, loadSave, writeSave } from "@/lib/gameStore";

export default function RaceScreen() {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const [runId, setRunId] = useState(0);
  const [save, setSave] = useState(() => (typeof window === "undefined" ? DEFAULT_SAVE : loadSave()));
  const [hud, setHud] = useState(null);
  const [trackInfo, setTrackInfo] = useState(null);
  const [state, setState] = useState("intro");
  const [paused, setPaused] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [musicInfo, setMusicInfo] = useState({ name: "Apex Overdrive", style: "Hard Rock", index: 1, total: 4 });

  useEffect(() => {
    if (!containerRef.current) return;
    let engine;
    let active = true;
    try {
      engine = new RaceEngine({
        container: containerRef.current,
        settings: save.settings,
        save,
        mode: save.settings.mode,
        difficulty: save.settings.difficulty,
        paintHex: PAINTS[save.paint]?.hex ?? 0xc8102e,
        onHud: (data) => setHud(data),
        onState: (next) => {
          setState(next);
          setPaused(next === "paused");
        },
        onReady: (info) => setTrackInfo(info),
        onError: (message) => setError(message),
        onFinish: (result) => {
          setResults(result);
          const next = writeSave({
            money: (save.money || 0) + (result.money ?? result.gold ?? 0),
            diamonds: (save.diamonds || 0) + (result.diamonds || 0),
            xp: (save.xp || 0) + result.xp,
            races: (save.races || 0) + 1,
            wins: (save.wins || 0) + (result.position === 1 ? 1 : 0),
            bestLap:
              result.bestLap && (!save.bestLap || result.bestLap < save.bestLap)
                ? result.bestLap
                : save.bestLap,
          });
          setSave(next);
        },
      });
      engineRef.current = engine;
      if (typeof window !== "undefined") window.__apex = engine;
      // init() contains asynchronous WebGL, post-processing and scene setup.
      // Catch failures here as well as synchronous constructor errors; otherwise a
      // rejected init promise leaves the loading spinner on screen indefinitely.
      Promise.resolve(engine.init())
        .then(() => {
          if (!active || engineRef.current !== engine || engine.disposed) return;
          return Promise.resolve(engine.audio?.start?.()).catch(() => {});
        })
        .catch((err) => {
          if (!active || engine.disposed) return;
          console.error("[APEX] Engine async init hatası:", err);
          setError("Yarış yüklenirken bir hata oluştu. Tekrar deneyebilir veya menüye dönebilirsin.");
        });
    } catch (err) {
      setError("Yarış motoru başlatılamadı. Sayfayı yenileyip tekrar dene.");
      console.warn("[APEX] Engine init hatası:", err);
    }

    return () => {
      active = false;
      engineRef.current = null;
      try {
        engine?.dispose();
      } catch (err) {
        console.warn("[APEX] Engine dispose hatası:", err);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const info = engineRef.current?.audio?.getMusicInfo?.();
      if (info) setMusicInfo(info);
    }, 650);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const startAudio = () => engineRef.current?.audio?.start?.().catch?.(() => {});
    window.addEventListener("pointerdown", startAudio, { once: true });
    window.addEventListener("keydown", startAudio, { once: true });
    return () => {
      window.removeEventListener("pointerdown", startAudio);
      window.removeEventListener("keydown", startAudio);
    };
  }, []);

  const changeSettings = (patch) => {
    const next = writeSave({ settings: { ...save.settings, ...patch } });
    setSave(next);
    engineRef.current?.setSettings(next.settings);
  };

  const restart = () => {
    setResults(null);
    setHud(null);
    setState("intro");
    setPaused(false);
    setRunId((n) => n + 1);
  };

  const resume = () => {
    engineRef.current?.setPaused(false);
    setPaused(false);
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#05070c] select-none">
      <div ref={containerRef} className="absolute inset-0" />

      <Hud data={hud} trackPath={trackInfo?.trackPath} />
      <Countdown data={hud} />
      <TouchControls onTouch={(key, value) => engineRef.current?.input?.setTouch(key, value)} />

      <button
        type="button"
        onClick={() => engineRef.current?.setPaused(true)}
        aria-label="Duraklat"
        className="absolute left-1/2 top-2.5 z-20 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white/80 backdrop-blur sm:hidden"
      >
        <Pause className="h-3.5 w-3.5" />
      </button>

      {paused && !results && (
        <PauseMenu
          settings={save.settings}
          onSettingsChange={changeSettings}
          musicInfo={musicInfo}
          onNextTrack={() => engineRef.current?.audio?.nextTrack?.()}
          camera={hud?.camera}
          onCamera={() => {
            engineRef.current?.cycleCamera();
            setHud((prev) => (prev ? { ...prev, camera: engineRef.current?.rig?.modeName } : prev));
          }}
          onResume={resume}
          onRestart={restart}
          onGarage={() => navigate({ to: "/garage" })}
          onMenu={() => navigate({ to: "/" })}
        />
      )}

      {results && (
        <ResultsOverlay
          results={results}
          onRestart={restart}
          onGarage={() => navigate({ to: "/garage" })}
          onMenu={() => navigate({ to: "/" })}
        />
      )}

      {error && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#04060b]/90 px-6">
          <div className="apex-glass max-w-sm rounded-2xl p-6 text-center">
            <AlertTriangle className="mx-auto h-7 w-7 text-primary" />
            <p className="mt-3 font-display text-xl font-bold uppercase">Bir sorun oluştu</p>
            <p className="mt-2 text-sm text-white/60">{error}</p>
            <button
              type="button"
              onClick={() => navigate({ to: "/" })}
              className="apex-btn mt-5 w-full rounded-xl bg-primary px-4 py-2.5 text-sm text-white"
            >
              Menüye dön
            </button>
          </div>
        </div>
      )}

      {!hud && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-primary" />
        </div>
      )}

      {state === "intro" && !error && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#04060b] via-transparent to-[#04060b]/60" />
      )}
    </div>
  );
}