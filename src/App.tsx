import * as THREE from 'three';
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, PerformanceMonitor, Environment } from '@react-three/drei';
import { DebugOverlay, GameErrorBoundary } from './debug';
import { Vehicle } from './vehicle/Vehicle';
import type { GameState } from './vehicle/Vehicle';
import { FollowCam } from './camera/FollowCam';
import { useInputListeners } from './input';
import { Track } from './track/Track';
import { getTrackStart } from './track/spline';
import { Hud } from './ui/Hud';
import { loadVehicleCatalog, VehicleModel } from './models/catalog';
import { useGameStore } from './game/store';
import Intro from './ui/Intro';
import { Menu } from './ui/Menu';
import { RaceItems } from './game/RaceItems';
import { Racers } from './ai/Racers';

const PREFERRED_DEFAULT_IDS = ['race-future', 'sedan-sports', 'hatchback-sports'];
const NON_DEFAULT_IDS = ['ambulance', 'firetruck', 'garbage', 'tractor', 'delivery'];

function pickDefaultVehicle(list: VehicleModel[]): VehicleModel | null {
  for (const id of PREFERRED_DEFAULT_IDS) {
    const found = list.find((v) => v.id === id);
    if (found) return found;
  }
  const firstAllowed = list.find((v) => !NON_DEFAULT_IDS.includes(v.id));
  return firstAllowed ?? list[0] ?? null;
}

function FpsText() {
  const [fps, setFps] = useState(0);
  const last = useRef(performance.now());
  const frames = useRef(0);

  const tick = useCallback(() => {
    frames.current += 1;
    const now = performance.now();
    if (now - last.current >= 1000) {
      setFps(frames.current);
      frames.current = 0;
      last.current = now;
    }
  }, []);

  useFrame(tick);

  return (
    <Html>
      <div style={{
        position: 'absolute',
        top: 10,
        left: 10,
        color: '#0f0',
        fontFamily: 'monospace',
        fontSize: '14px',
        background: 'rgba(0, 30, 0, 0.7)',
        padding: '6px 10px',
        borderRadius: '4px',
        border: '1px solid #0f0',
        pointerEvents: 'none',
      }}>
        FPS: {fps}
      </div>
    </Html>
  );
}

function Sun({ targetRef }: { targetRef: React.MutableRefObject<{ position: THREE.Vector3; yaw: number; speed: number }> }) {
  const lightRef = useRef<THREE.DirectionalLight>(null!);

  useFrame(() => {
    if (lightRef.current && targetRef.current) {
      const p = targetRef.current.position;
      lightRef.current.position.set(p.x + 10, p.y + 20, p.z + 10);
      lightRef.current.target.position.set(p.x, p.y, p.z);
      lightRef.current.target.updateMatrixWorld();
    }
  });

  return (
    <directionalLight
      ref={lightRef}
      position={[10, 20, 10]}
      intensity={0.9}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-12}
      shadow-camera-right={12}
      shadow-camera-top={12}
      shadow-camera-bottom={-12}
      shadow-camera-near={0.5}
      shadow-camera-far={50}
    />
  );
}

function GameHud({ gameRef }: { gameRef: React.MutableRefObject<GameState> }) {
  const [game, setGame] = useState<GameState>(() => ({ ...gameRef.current }));
  const score = useGameStore((state) => state.score);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setGame({ ...gameRef.current });
    }, 100);

    return () => window.clearInterval(interval);
  }, [gameRef]);

  return (
    <Hud
      speed={game.speed}
      lap={game.lap}
      lapTime={game.lapTime}
      raceTime={game.raceTime}
      nitro={game.nitro}
      score={score}
      wrongWay={game.wrongWay}
    />
  );
}

export default function App() {
  useInputListeners();

  const screen = useGameStore((s) => s.screen);
  const selectVehicle = useGameStore((s) => s.selectVehicle);
  const equippedAccessories = useGameStore((s) => s.equippedAccessories);
  const [catalog, setCatalog] = useState<VehicleModel[]>([]);
  const [selected, setSelected] = useState<VehicleModel | null>(null);
  const [canvasDpr, setCanvasDpr] = useState<number | [number, number]>([1, 1.5]);
  const [shadowsEnabled, setShadowsEnabled] = useState(true);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('metracing-intro-seen')) {
        useGameStore.getState().setScreen('menu');
      }
    } catch {
      // sessionStorage kullanılamıyor
    }
  }, []);

  useEffect(() => {
    loadVehicleCatalog()
      .then((list) => {
        setCatalog(list);
          const savedVehicleId = useGameStore.getState().selectedVehicleId;
          setSelected((prev) => prev ?? list.find((vehicle) => vehicle.id === savedVehicleId) ?? pickDefaultVehicle(list));
      })
      .catch(console.error);
    }, []);

  const targetRef = useRef<{ position: THREE.Vector3; yaw: number; speed: number }>({
    position: new THREE.Vector3(0, 1, 0),
    yaw: 0,
    speed: 0,
  });

  const gameRef = useRef<GameState>({
    speed: 0,
    lap: 1,
    lapTime: 0,
    raceTime: 0,
    nitro: 100,
    nitroPickup: 0,
    jumpTrigger: 0,
    wrongWay: false,
  });
  const racerPositions = useRef<THREE.Vector3[]>([]);
  const knockedOut = useRef<boolean[]>([]);

  const start = getTrackStart();
  const startPos: [number, number, number] = [
    start.position.x,
    0.05,
    start.position.z,
  ];
  const startYaw = Math.atan2(start.tangent.x, start.tangent.z);

  if (screen === 'intro') {
    return <Intro />;
  }

  return (
    <GameErrorBoundary>
      <DebugOverlay>
        <div style={{ width: '100vw', height: '100vh', background: '#000000', position: 'relative' }}>
          <div style={{
            position: 'absolute',
            bottom: 10,
            left: 10,
            pointerEvents: 'auto',
            background: 'rgba(0, 0, 0, 0.6)',
            padding: '8px',
            borderRadius: '6px',
            color: '#fff',
            fontFamily: 'sans-serif',
            fontSize: '12px',
            minWidth: '140px',
          }}>
            <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>Araç</div>
            <select
              value={selected?.id ?? ''}
              onChange={(e) => {
                const id = e.target.value;
                const m = catalog.find((c) => c.id === id);
                setSelected(m ?? null);
                if (m) selectVehicle(m.id);
              }}
              style={{
                width: '100%',
                pointerEvents: 'auto',
                padding: '4px',
                background: '#222',
                color: '#fff',
                border: '1px solid #555',
                borderRadius: '4px',
              }}
            >
              <option value="">Prosedürel</option>
              {catalog.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <Canvas
            dpr={canvasDpr}
            shadows={shadowsEnabled}
            camera={{ position: [0, 6, 12], fov: 60 }}
            gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance', outputColorSpace: THREE.SRGBColorSpace, toneMappingExposure: 0.9 }}
          >
            <ambientLight intensity={0.25} />
            <Sun targetRef={targetRef} />
            <Environment preset="sunset" environmentIntensity={0.4} />
            <Suspense fallback={null}>
              <Track />
              <RaceItems targetRef={targetRef} gameRef={gameRef} />
              <Racers active={screen === 'race'} positions={racerPositions} knockedOut={knockedOut} />
              <Vehicle
                targetRef={targetRef}
                gameRef={gameRef}
                startPosition={startPos}
                startYaw={startYaw}
                model={selected ?? undefined}
                active={screen === 'race'}
                racerPositions={racerPositions}
                knockedOut={knockedOut}
                accessories={equippedAccessories}
              />
              <FollowCam target={targetRef.current} />
            </Suspense>
            <FpsText />
            <PerformanceMonitor
              bounds={() => [45, 60]}
              onDecline={() => {
                setCanvasDpr(1);
                setShadowsEnabled(false);
              }}
            />
          </Canvas>
          {screen === 'race' ? <GameHud gameRef={gameRef} /> : null}
          {screen !== 'race' ? (
            <Menu
              catalog={catalog}
              selected={selected}
              onSelect={(vehicle) => {
                setSelected(vehicle);
                selectVehicle(vehicle.id);
              }}
            />
          ) : null}
        </div>
      </DebugOverlay>
    </GameErrorBoundary>
  );
}
