import React from 'react';

interface HudProps {
  speed: number;
  lap: number;
  lapTime: number;
  raceTime: number;
}

export function Hud({ speed, lap, lapTime, raceTime }: HudProps) {
  const kmh = Math.abs(speed) * 3.6;
  const lapMin = Math.floor(lapTime / 60);
  const lapSec = Math.floor(lapTime % 60);
  const raceMin = Math.floor(raceTime / 1000 / 60);
  const raceSec = Math.floor((raceTime / 1000) % 60);

  return (
    <div style={{
      position: 'absolute',
      top: 10,
      left: 10,
      color: '#0f0',
      fontFamily: 'monospace',
      fontSize: '16px',
      background: 'rgba(0, 30, 0, 0.8)',
      padding: '10px 14px',
      borderRadius: '6px',
      border: '1px solid #0f0',
      pointerEvents: 'none',
      minWidth: '180px',
    }}>
      <div style={{ fontWeight: 'bold', marginBottom: '6px', color: '#fff' }}>YARIŞ</div>
      <div>Hız: {Math.round(kmh)} km/sa</div>
      <div>Tur: {lap}</div>
      <div>Tur Süresi: {lapMin}:{lapSec.toString().padStart(2, '0')}</div>
      <div>Toplam: {raceMin}:{raceSec.toString().padStart(2, '0')}</div>
    </div>
  );
}
