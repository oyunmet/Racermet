import { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Gauge, Wind } from "lucide-react";

const STICK = 116;
const KNOB_RANGE = 26;

export default function TouchControls({ onSteer, onBrake, onNitro, onGas, tiltMode, autoAccel }) {
  const halves = useRef(new Map());
  const stickId = useRef(null);
  const baseRef = useRef(null);

  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [dir, setDir] = useState(0);
  const [brake, setBrake] = useState(false);
  const [nitro, setNitro] = useState(false);
  const [gas, setGas] = useState(false);

  const steer = useCallback(
    (v) => {
      onSteer(v);
      setDir(v);
    },
    [onSteer]
  );

  const applyHalves = useCallback(() => {
    let v = 0;
    halves.current.forEach((side) => {
      v += side;
    });
    if (stickId.current === null) steer(Math.max(-1, Math.min(1, v)));
  }, [steer]);

  const halfDown = (side) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    halves.current.set(e.pointerId, side);
    applyHalves();
  };

  const halfUp = (e) => {
    if (halves.current.delete(e.pointerId)) applyHalves();
  };

  const stickMove = (e) => {
    const base = baseRef.current;
    if (!base) return;
    const r = base.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2);
    let dy = (e.clientY - cy) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    setKnob({ x: dx, y: dy });
    steer(Math.abs(dx) < 0.08 ? 0 : dx);
  };

  const stickDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    stickId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    stickMove(e);
  };

  const stickUp = (e) => {
    if (stickId.current !== e.pointerId) return;
    stickId.current = null;
    setKnob({ x: 0, y: 0 });
    steer(0);
  };

  useEffect(
    () => () => {
      halves.current.clear();
      onSteer(0);
      onBrake(false);
      onNitro(false);
      onGas?.(false);
    },
    [onSteer, onBrake, onNitro, onGas]
  );

  const holdProps = (setter, fn) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      setter(true);
      fn?.(true);
    },
    onPointerUp: (e) => {
      e.stopPropagation();
      setter(false);
      fn?.(false);
    },
    onPointerCancel: () => {
      setter(false);
      fn?.(false);
    },
    onLostPointerCapture: () => {
      setter(false);
      fn?.(false);
    },
    onContextMenu: (e) => e.preventDefault(),
  });

  return (
    <div className="pointer-events-none absolute inset-0 z-30 select-none">
      {!tiltMode && (
        <>
          <div className="absolute inset-x-0 bottom-0 top-[22%]">
            <div
              className="pointer-events-auto absolute inset-y-0 left-0 w-1/2 touch-none"
              onPointerDown={halfDown(-1)}
              onPointerUp={halfUp}
              onPointerCancel={halfUp}
            />
            <div
              className="pointer-events-auto absolute inset-y-0 right-0 w-1/2 touch-none"
              onPointerDown={halfDown(1)}
              onPointerUp={halfUp}
              onPointerCancel={halfUp}
            />
          </div>

          <div
            ref={baseRef}
            onPointerDown={stickDown}
            onPointerMove={(e) => {
              if (stickId.current === e.pointerId) stickMove(e);
            }}
            onPointerUp={stickUp}
            onPointerCancel={stickUp}
            style={{ width: STICK, height: STICK }}
            className="pointer-events-auto absolute bottom-4 left-4 grid touch-none place-items-center rounded-full border border-white/25 bg-black/35 shadow-[0_16px_36px_-14px_rgba(0,0,0,0.9)] backdrop-blur-md"
          >
            <div className="pointer-events-none absolute inset-2 rounded-full border border-white/15" />
            <span
              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-display text-lg leading-none ${
                dir < -0.1 ? "text-primary" : "text-white/35"
              }`}
            >
              ‹
            </span>
            <span
              className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-display text-lg leading-none ${
                dir > 0.1 ? "text-primary" : "text-white/35"
              }`}
            >
              ›
            </span>
            <div
              className="pointer-events-none grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-[#ffc25a] to-[#f07f10] shadow-[0_10px_22px_-8px_rgba(240,127,16,0.95)]"
              style={{ transform: `translate(${knob.x * KNOB_RANGE}px, ${knob.y * KNOB_RANGE}px)` }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
            </div>
          </div>
        </>
      )}

      {!autoAccel && (
        <button
          {...holdProps(setGas, onGas)}
          className={`pointer-events-auto absolute bottom-4 right-4 grid h-[88px] w-[88px] touch-none place-items-center rounded-full border-2 transition active:scale-95 ${
            gas
              ? "border-primary bg-primary text-black shadow-[0_0_34px_rgba(255,138,13,0.8)]"
              : "border-white/30 bg-black/40 text-white shadow-[0_14px_32px_-14px_rgba(0,0,0,0.9)] backdrop-blur-md"
          }`}
        >
          <Gauge className="h-6 w-6" />
          <span className="mt-0.5 font-display text-[9px] font-bold uppercase tracking-[0.18em]">
            Gaz
          </span>
        </button>
      )}

      <button
        {...holdProps(setBrake, onBrake)}
        className={`pointer-events-auto absolute bottom-[104px] right-[108px] grid h-[60px] w-[60px] touch-none place-items-center rounded-full border-2 transition active:scale-95 ${
          brake
            ? "border-destructive bg-destructive text-white shadow-[0_0_26px_rgba(232,56,79,0.7)]"
            : "border-white/30 bg-black/40 text-white shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] backdrop-blur-md"
        }`}
      >
        <Wind className="h-4 w-4" />
        <span className="mt-0.5 font-display text-[8px] font-bold uppercase tracking-[0.16em]">
          Fren
        </span>
      </button>

      <button
        {...holdProps(setNitro, onNitro)}
        className={`pointer-events-auto absolute bottom-[112px] right-4 grid h-[64px] w-[64px] touch-none place-items-center rounded-full border-2 transition active:scale-95 ${
          nitro
            ? "border-accent bg-accent text-black shadow-[0_0_30px_rgba(45,225,194,0.75)]"
            : "border-white/30 bg-black/40 text-accent shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] backdrop-blur-md"
        }`}
      >
        <Flame className="h-5 w-5" />
        <span className="mt-0.5 font-display text-[8px] font-bold uppercase tracking-[0.16em]">
          Nitro
        </span>
      </button>
    </div>
  );
}