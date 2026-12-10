import { useEffect, useRef, useState } from "react";
import { Home, Play } from "lucide-react";
import { RaceEngine } from "@/game/engine";
import Hud from "@/components/game/Hud";
import ResultsModal from "@/components/game/ResultsModal";
import { GameButton } from "@/components/game/ui";

export default function RaceScreen({ car, profile, chapter, onExit, onFinish, onRepair, onRetry, repairPrice, gold, muted }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const eventRef = useRef(() => {});
  const finishRef = useRef(onFinish);
  const popupTimer = useRef(null);

  const [hud, setHud] = useState({ speed: 0, nitro: 100, damage: 0, score: 0, distance: 0, combo: 1, progress: 0 });
  const [countdown, setCountdown] = useState(3);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState(null);
  const [flash, setFlash] = useState(false);
  const [popup, setPopup] = useState(null);

  finishRef.current = onFinish;

  const showPopup = (text, tone) => {
    setPopup({ text, tone, id: Date.now() });
    clearTimeout(popupTimer.current);
    popupTimer.current = setTimeout(() => setPopup(null), 850);
  };

  const togglePause = () => {
    const e = engineRef.current;
    if (!e || result) return;
    if (e.state === "running") {
      e.pause();
      setPaused(true);
    } else if (e.state === "paused") {
      e.resume();
      setPaused(false);
    }
  };

  eventRef.current = (type, payload) => {
    if (type === "finish") {
      setResult(payload);
      finishRef.current?.(payload);
    } else if (type === "wreck") {
      setResult({ ...payload, completed: false });
      finishRef.current?.({ ...payload, completed: false });
    } else if (type === "crash") {
      setFlash(true);
      setTimeout(() => setFlash(false), 200);
      showPopup("ÇARPIŞMA", "red");
    } else if (type === "side") {
      showPopup(`+${payload.points} YANDAN`, "gold");
    } else if (type === "jump") {
      showPopup("ZIPLAMA!", "cyan");
    } else if (type === "coin") {
      showPopup("+30 ALTIN", "gold");
    } else if (type === "nitroPickup") {
      showPopup("+NITRO", "cyan");
    } else if (type === "pauseRequest") {
      togglePause();
    }
  };

  useEffect(() => {
    const engine = new RaceEngine({
      canvas: canvasRef.current,
      car,
      profile,
      theme: chapter.theme,
      chapter,
      muted,
      onHud: setHud,
      onEvent: (type, payload) => eventRef.current(type, payload),
    });
    engineRef.current = engine;

    let n = 3;
    setCountdown(3);
    const id = setInterval(() => {
      n -= 1;
      setCountdown(n);
      if (n <= 0) {
        clearInterval(id);
        engine.start();
      }
    }, 800);

    return () => {
      clearInterval(id);
      clearTimeout(popupTimer.current);
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const control = (key, value) => engineRef.current?.setControl(key, value);

  return (
    <div className="fixed inset-0 z-30 overflow-hidden bg-black" style={{ touchAction: "none" }}>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(120%_90%_at_50%_10%,transparent_35%,rgba(0,0,0,0.55)_100%)]" />
      <div
        className={`pointer-events-none absolute inset-0 z-30 bg-rose-600/40 transition-opacity duration-150 ${
          flash ? "opacity-100" : "opacity-0"
        }`}
      />

      {!result ? <Hud hud={hud} chapter={chapter} onPause={togglePause} onControl={control} /> : null}

      {countdown > 0 ? (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/45 backdrop-blur-sm">
          <p className="text-[10px] uppercase tracking-[0.5em] text-muted-foreground">Hazır ol</p>
          <p className="mt-3 font-heading text-[120px] font-extrabold leading-none gold-text">{countdown}</p>
          <p className="mt-2 text-[11px] uppercase tracking-[0.34em] text-muted-foreground">{chapter.name}</p>
        </div>
      ) : null}

      {popup ? (
        <div className="pointer-events-none absolute left-1/2 top-1/3 z-30 -translate-x-1/2">
          <span
            className={`font-heading text-2xl font-extrabold uppercase tracking-[0.1em] drop-shadow-[0_2px_18px_rgba(0,0,0,0.8)] ${
              popup.tone === "red" ? "text-rose-300" : popup.tone === "cyan" ? "text-cyan-300" : "text-primary"
            }`}
          >
            {popup.text}
          </span>
        </div>
      ) : null}

      {paused && !result ? (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="glass w-full max-w-sm rounded-[28px] p-7 text-center">
            <p className="text-[10px] uppercase tracking-[0.34em] text-muted-foreground">Duraklatıldı</p>
            <h3 className="mt-2 font-heading text-2xl font-semibold">Mola</h3>
            <div className="mt-6 flex flex-col gap-2.5">
              <GameButton variant="gold" size="lg" icon={Play} onClick={togglePause}>
                Devam Et
              </GameButton>
              <GameButton variant="glass" size="md" icon={Home} onClick={onExit}>
                Menüye Dön
              </GameButton>
            </div>
          </div>
        </div>
      ) : null}

      {result ? (
        <ResultsModal
          result={result}
          gold={gold}
          repairPrice={repairPrice}
          onRetry={() => {
            setResult(null);
            onRetry?.();
          }}
          onExit={onExit}
          onRepair={onRepair}
        />
      ) : null}
    </div>
  );
}