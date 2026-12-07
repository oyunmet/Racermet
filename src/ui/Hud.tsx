import { input } from '../input';
import type { InputKey } from '../input';
import './Hud.css';

interface HudProps {
  speed: number;
  lap: number;
  lapTime: number;
  raceTime: number;
  nitro: number;
  score: number;
  wrongWay: boolean;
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

export function Hud({ speed, lap, lapTime, raceTime, nitro, score, wrongWay }: HudProps) {
  const kmh = Math.abs(speed) * 3.6;
  const lapMin = Math.floor(lapTime / 60);
  const lapSec = Math.floor(lapTime % 60);
  const raceMin = Math.floor(raceTime / 1000 / 60);
  const raceSec = Math.floor((raceTime / 1000) % 60);

  return (
    <div className="race-hud">
      <div className="hud-topline"><strong>MET <span>RACE CONTROL</span></strong><span>PUAN {score.toLocaleString('tr-TR')}</span></div>
      {wrongWay ? <div className="wrong-way-alert">YANLIŞ YÖN</div> : null}
      <div className="hud-dashboard">
        <div className="hud-speed"><strong>{Math.round(kmh)}</strong><span>KM/SA</span></div>
        <div className="hud-stats"><b>TUR {Math.min(lap, 3)} <small>/ 3</small></b><span>{lapMin}:{lapSec.toString().padStart(2, '0')} / {raceMin}:{raceSec.toString().padStart(2, '0')}</span><div className="nitro-label"><span>NITRO</span><span>{Math.round(nitro)}%</span></div><div className="nitro-track"><i style={{ width: `${Math.max(0, Math.min(100, nitro))}%` }} /></div></div>
      </div>
      <div className="orientation-warning"><strong>EKRANI YATAY ÇEVİR</strong><span>MET RACING</span></div>
      <div className="race-touch-controls" aria-label="Dokunmatik surus kontrolleri">
        <div className="touch-steering"><TouchButton label="◀" keyName="left" /><TouchButton label="▶" keyName="right" /></div>
        <div className="touch-pedals"><TouchButton label="FREN" keyName="down" /><TouchButton label="GAZ" keyName="up" /><TouchButton label="NOS" keyName="shift" /><TouchButton label="EL FRENİ" keyName="space" /></div>
      </div>
    </div>
  );
}
