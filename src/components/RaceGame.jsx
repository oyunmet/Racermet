import { useCallback, useEffect, useRef, useState } from "react";
import { RaceEngine } from "@/game/RaceEngine";
import { getTrack } from "@/game/tracks";
import { useProfile, recordResult } from "@/lib/gameStore";
import RaceHud from "@/components/game/RaceHud";
import Minimap from "@/components/game/Minimap";
import TouchControls from "@/components/game/TouchControls";
import { ResultsOverlay, PauseOverlay, RotateNotice } from "@/components/game/RaceOverlays";
import { spendGold } from "@/lib/gameStore";
import WreckOverlay from "@/components/game/WreckOverlay";

export default function RaceGame({ trackId, mode, event, onExit }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const finishedOnce = useRef(false);
  const finishRef = useRef(null);
  const profile = useProfile();
  const setupRef = useRef({
    carId: profile.selectedCar,
    paintId: profile.paints?.[profile.selectedCar],
settings: { ...profile.settings, playerUpgrades: profile.upgrades?.
[profile.selectedCar] || null },
  });

  const [state, setState] = useState(null);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState(null);
  const [runKey, setRunKey] = useState(0);
  const [portrait, setPortrait] = useState(false);

  const track = getTrack(trackId);

  finishRef.current = (r) => {
    const finishedOnce = useRef(false); 
   
    if (finishedOnce.current) return;
 finishedOnce.current = true;
    const stars = r.position === 1 ? 3 : r.position === 2 ? 2 : r.position === 3 ? 1 : 0;
    const base = event?.reward ?? 650;
    const mult = r.position === 1 ? 1 : r.position === 2 ? 0.7 : r.position === 3 ? 0.5 : 0.3;
    const coins = Math.round(base * mult + r.driftScore * 0.08) + (r.pickups || 0) * 4;
    recordResult({
      mode,
      trackId,
      eventId: event?.id,
      position: r.position,
      time: r.time,
      stars,
      coins,
    });
    setResult({ ...r, stars, coins });
    engineRef.current?.pause();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const setup = setupRef.current;
    const engine = new RaceEngine({
      canvas,
      trackDef: track,
      carId: setup.carId,
      paintId: setup.paintId,
      settings: setup.settings,
      rivalSkill: event?.rivalSkill ?? 0.95,
      laps: 3,
      onState: setState,
      onFinish: (r) => finishRef.current?.(r),
    });
    engineRef.current = engine;
    setState(null);
    setResult(null);
    setPaused(false);

    try {
      if (screen?.orientation?.lock) screen.orientation.lock("landscape").catch(() => {});
    } catch {
      /* not supported */
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [runKey, track, event?.id]);

  useEffect(() => {
    const check = () => setPortrait(window.innerHeight > window.innerWidth * 1.04);
    check();
    window.addEventListener("resize", check);
    window.addEventListener("orientationchange", check);
    return () => {
      window.removeEventListener("resize", check);
      window.removeEventListener("orientationchange", check);
    };
  }, []);

  const togglePause = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || result) return;
    if (eng.paused) {
      eng.resume();
      setPaused(false);
    } else {
      eng.pause();
      setPaused(true);
    }
  }, [result]);

  const restart = useCallback(() => {
    setResult(null);
    setPaused(false);
    setRunKey((k) => k + 1);
  }, []);

  // keyboard
  useEffect(() => {
    const keys = new Set();
    const applySteer = () => {
      let v = 0;
      if (keys.has("ArrowLeft") || keys.has("KeyA")) v -= 1;
      if (keys.has("ArrowRight") || keys.has("KeyD")) v += 1;
      engineRef.current?.setSteer(v);
    };
    const onDown = (e) => {
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Space",
          "KeyA",
          "KeyD",
          "KeyS",
          "KeyW",
        ].includes(e.code)
      ) {
        e.preventDefault();
      }
      if (e.code === "Escape") {
        togglePause();
        return;
      }
      keys.add(e.code);
      if (e.code === "Space") engineRef.current?.setNitro(true);
      if (e.code === "ArrowDown" || e.code === "KeyS") engineRef.current?.setBrake(true);
      if (e.code === "ArrowUp" || e.code === "KeyW") engineRef.current?.setThrottle(1);
      applySteer();
    };
    const onUp = (e) => {
      keys.delete(e.code);
      if (e.code === "Space") engineRef.current?.setNitro(false);
      if (e.code === "ArrowDown" || e.code === "KeyS") engineRef.current?.setBrake(false);
      if (e.code === "ArrowUp" || e.code === "KeyW") engineRef.current?.setThrottle(0);
      applySteer();
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [togglePause]);

  // tilt steering
  useEffect(() => {
    if (profile.settings.steering !== "tilt") return undefined;
    let neutral = null;
    const onTilt = (e) => {
      const angle =
        (typeof window !== "undefined" && window.screen?.orientation?.angle) ||
        window.orientation ||
        0;
      const raw = Math.abs(angle) === 90 || Math.abs(angle) === 270 ? e.beta : e.gamma;
      if (raw == null) return;
      if (neutral === null) neutral = raw;
      const d = (raw - neutral) * (profile.settings.tiltInvert ? -1 : 1);
      const v = Math.max(-1, Math.min(1, d / 16));
      engineRef.current?.setSteer(Math.abs(v) < 0.08 ? 0 : v);
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, [profile.settings.steering, profile.settings.tiltInvert]);

  const onSteer = useCallback((v) => engineRef.current?.setSteer(v), []);
  const onBrake = useCallback((v) => engineRef.current?.setBrake(v), []);
  const onNitro = useCallback((v) => engineRef.current?.setNitro(v), []);
  const onGas = useCallback((v) => engineRef.current?.setThrottle(v ? 1 : 0), []);

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-black">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />

      {state?.nitroActive && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <div className="absolute inset-0 animate-[streak_0.6s_linear_infinite] opacity-60 [background:repeating-linear-gradient(100deg,transparent_0px,transparent_22px,rgba(255,255,255,0.10)_23px,transparent_24px)] [mask-image:radial-gradient(58%_58%_at_50%_50%,transparent_30%,black_100%)]" />
          <div className="absolute inset-0 shadow-[inset_0_0_140px_50px_rgba(45,225,194,0.22)]" />
        </div>
      )}

      <RaceHud state={state} onPause={togglePause} />
{state?.wrecked && !result && (
 <WreckOverlay
 health={state.health || 0}
 coins={profile.coins}
 onRepair={() => {
 const cost = Math.max(60, Math.round((1 - (state.health || 0) / 100) * 300));
 if (spendGold(cost)) engineRef.current?.repair();
 }}
 onFinish={() => engineRef.current?.forceFinish?.()}
 />
 )}
      <div className="pointer-events-none absolute right-3 top-14 z-20">
        <Minimap engineRef={engineRef} size={84} />
      </div>

      <TouchControls
        onSteer={onSteer}
        onBrake={onBrake}
        onNitro={onNitro}
        onGas={onGas}
        autoAccel={profile.settings.autoAccel === true}
        tiltMode={profile.settings.steering === "tilt"}
      />

      {paused && !result && (
        <PauseOverlay
          onResume={togglePause}
          onRestart={restart}
          onExit={onExit}
          trackName={track.name}
        />
      )}

      {result && (
        <ResultsOverlay result={result} onRestart={restart} onExit={onExit} />
      )}

      {portrait && <RotateNotice />}
    </div>
  );
}