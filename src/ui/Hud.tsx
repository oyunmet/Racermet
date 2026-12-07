import { useRef, useState } from 'react';
import { input } from '../input';
import type { InputKey } from '../input';
import type { PointerEvent } from 'react';
import { MiniMap } from './MiniMap';
import './Hud.css';

interface HudProps {
  speed: number;
  lap: number;
  lapTime: number;
  raceTime: number;
  nitro: number;
  score: number;
  wrongWay: boolean;
  countdown: number;
  rank: number;
  progress: number;
  fieldSize: number;
}

function TouchButton({ label, keyName }: { label: string; keyName: InputKey }) {
  const release = () => input.setTouch(keyName, false);
  return <button
    className="touch-button"
    onPointerDown={(event) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      input.setTouch(keyName, true);
    }}
    onPointerUp={release}
    onPointerCancel={release}
    onLostPointerCapture={release}
    onContextMenu={(event) => event.preventDefault()}
    aria-label={label}
  >{label}</button>;
}

function SteeringJoystick() {
  const [axis, setAxis] = useState(0);
  const baseRef = useRef<HTMLDivElement>(null);
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = baseRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const radius = bounds.width * 0.36;
    const value = Math.max(-1, Math.min(1, (event.clientX - (bounds.left + bounds.width / 2)) / radius));
    setAxis(value);
    input.setTouchSteer(value);
  };
  const release = () => { setAxis(0); input.setTouchSteer(0); };
  return <div
    ref={baseRef}
    className="joystick-base"
    onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); move(event); }}
    onPointerMove={(event) => { if (event.buttons > 0) move(event); }}
    onPointerUp={release}
    onPointerCancel={release}
    onLostPointerCapture={release}
    role="slider"
    aria-label="Direksiyon"
    aria-valuemin={-1}
    aria-valuemax={1}
    aria-valuenow={Number(axis.toFixed(1))}
  >
    <span className="joystick-axis"><i /><i /><i /></span>
    <span className="joystick-thumb" style={{ transform: `translateX(${axis * 46}px)` }}><b /><b /><b /></span>
  </div>;
}

export function Hud({ speed, lap, lapTime, raceTime, nitro, score, wrongWay, countdown, rank, progress, fieldSize }: HudProps) {
  const kmh = Math.abs(speed) * 3.6;
  const gear = Math.abs(speed) < 1 ? 'N' : String(Math.min(6, Math.floor(Math.abs(speed) / 14) + 1));
  const lapMin = Math.floor(lapTime / 60);
  const lapSec = Math.floor(lapTime % 60);
  const raceMin = Math.floor(raceTime / 1000 / 60);
  const raceSec = Math.floor((raceTime / 1000) % 60);

  return (
    <div className="race-hud">
      <div className={`speed-streaks ${kmh > 190 ? 'active' : ''}`} aria-hidden="true" />
      <div className="hud-topline"><strong>MET <span>RACE CONTROL</span></strong><span>SIRA {rank}/{fieldSize} <i /> PUAN {score.toLocaleString('tr-TR')}</span></div>
      {wrongWay ? <div className="wrong-way-alert">YANLIŞ YÖN</div> : null}
      {countdown > 0 ? <div className="race-countdown" aria-live="assertive">{countdown}</div> : null}
      <div className="hud-dashboard">
        <div className="hud-speed"><strong>{Math.round(kmh)}</strong><span>KM/SA <b>VİTES {gear}</b></span></div>
        <div className="hud-stats"><b>TUR {Math.min(lap, 3)} <small>/ 3</small></b><span>{lapMin}:{lapSec.toString().padStart(2, '0')} / {raceMin}:{raceSec.toString().padStart(2, '0')}</span><div className="nitro-label"><span>NITRO</span><span>{Math.round(nitro)}%</span></div><div className="nitro-track"><i style={{ width: `${Math.max(0, Math.min(100, nitro))}%` }} /></div></div>
      </div>
      <MiniMap progress={progress} />
      <div className="orientation-warning"><strong>EKRANI YATAY ÇEVİR</strong><span>MET RACING</span></div>
      <div className="race-touch-controls" aria-label="Dokunmatik sürüş kontrolleri">
        <div className="touch-steering"><SteeringJoystick /></div>
        <div className="touch-pedals"><TouchButton label="FREN" keyName="down" /><TouchButton label="GAZ" keyName="up" /><TouchButton label="NOS" keyName="shift" /><TouchButton label="EL FRENİ" keyName="space" /></div>
      </div>
    </div>
  );
}
