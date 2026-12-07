import * as THREE from 'three';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, PerformanceMonitor } from '@react-three/drei';
import { DebugOverlay, GameErrorBoundary } from './debug';
import { useInputListeners } from './input';
import { useGameStore } from './game/store';
import { RaceItems } from './game/RaceItems';
import { GameHud, FpsText, Sun } from './game/SceneSupport';
import { Racers } from './ai/Racers';
import { Vehicle } from './vehicle/Vehicle';
import type { GameState } from './vehicle/Vehicle';
import { FollowCam } from './camera/FollowCam';
import { Track } from './track/Track';
import { getTrackStart } from './track/spline';
import { loadVehicleCatalog } from './models/catalog';
import type { VehicleModel } from './models/catalog';
import Intro from './ui/Intro';
import { Menu } from './ui/Menu';

const DEFAULT_CARS = ['race-future', 'sedan-sports', 'hatchback-sports'];
const UTILITY_CARS = ['ambulance', 'firetruck', 'garbage-truck', 'tractor', 'delivery'];

function chooseDefault(catalog: VehicleModel[]): VehicleModel | null {
  return catalog.find((vehicle) => DEFAULT_CARS.includes(vehicle.id))
    ?? catalog.find((vehicle) => !UTILITY_CARS.some((name) => vehicle.id.includes(name)))
    ?? catalog[0]
    ?? null;
}

export default function App() {
  useInputListeners();
  const screen = useGameStore((state) => state.screen);
  const quality = useGameStore((state) => state.quality);
  const raceMode = useGameStore((state) => state.raceMode);
  const selectVehicle = useGameStore((state) => state.selectVehicle);
  const equippedAccessories = useGameStore((state) => state.equippedAccessories);
  const [catalog, setCatalog] = useState<VehicleModel[]>([]);
  const [selected, setSelected] = useState<VehicleModel | null>(null);
  const [dpr, setDpr] = useState<number | [number, number]>([1, 1.5]);
  const [shadows, setShadows] = useState(true);

  useEffect(() => {
    setDpr(quality === 'high' ? 2 : quality === 'low' ? 1 : [1, 1.5]);
    setShadows(quality !== 'low');
  }, [quality]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('metracing-intro-seen')) useGameStore.getState().setScreen('menu');
    } catch { /* Depolama kullanılamıyor. */ }
  }, []);

  useEffect(() => {
    loadVehicleCatalog().then((models) => {
      setCatalog(models);
      const savedId = useGameStore.getState().selectedVehicleId;
      setSelected((current) => current ?? models.find((vehicle) => vehicle.id === savedId) ?? chooseDefault(models));
    }).catch(console.error);
  }, []);

  const targetRef = useRef({ position: new THREE.Vector3(0, 1, 0), yaw: 0, speed: 0 });
  const gameRef = useRef<GameState>({
    speed: 0, lap: 1, lapTime: 0, raceTime: 0, nitro: 100,
    nitroPickup: 0, jumpTrigger: 0, wrongWay: false, countdown: 0,
  });
  const racerPositions = useRef<THREE.Vector3[]>([]);
  const racerPreviousPositions = useRef(Array.from({ length: 7 }, () => new THREE.Vector3()));
  const racerProgress = useRef<number[]>([]);
  const playerProgress = useRef(0);
  const knockedOut = useRef<boolean[]>([]);
  const start = getTrackStart();
  const startPosition: [number, number, number] = [start.position.x, 0.05, start.position.z];
  const startYaw = Math.atan2(start.tangent.x, start.tangent.z);

  if (screen === 'intro') return <GameErrorBoundary><Intro /></GameErrorBoundary>;

  return <GameErrorBoundary><DebugOverlay>
    <div style={{ position: 'relative', width: '100vw', height: '100vh', background: '#090d0e' }}>
      <Canvas dpr={dpr} shadows={shadows} camera={{ position: [0, 6, 12], fov: 60 }} gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance', outputColorSpace: THREE.SRGBColorSpace, toneMappingExposure: 0.9 }}>
        <ambientLight intensity={0.25} />
        <Sun targetRef={targetRef} />
        <Environment preset="sunset" environmentIntensity={0.4} />
        <Suspense fallback={null}>
          <Track />
          <RaceItems targetRef={targetRef} gameRef={gameRef} />
          {raceMode === 'race' ? <Racers active={screen === 'race'} positions={racerPositions} previousPositions={racerPreviousPositions} progress={racerProgress} playerProgress={playerProgress} knockedOut={knockedOut} models={catalog} /> : null}
          <Vehicle targetRef={targetRef} gameRef={gameRef} startPosition={startPosition} startYaw={startYaw} model={selected ?? undefined} active={screen === 'race'} racerPositions={raceMode === 'race' ? racerPositions : undefined} previousRacerPositions={raceMode === 'race' ? racerPreviousPositions : undefined} playerProgress={playerProgress} knockedOut={raceMode === 'race' ? knockedOut : undefined} accessories={equippedAccessories} />
          <FollowCam target={targetRef.current} />
        </Suspense>
        <FpsText />
        <PerformanceMonitor bounds={() => [45, 60]} onDecline={() => { setDpr(1); setShadows(false); }} />
      </Canvas>
      {screen === 'race' ? <GameHud gameRef={gameRef} racerProgress={racerProgress} playerProgress={playerProgress} knockedOut={knockedOut} /> : null}
      {screen !== 'race' ? <Menu catalog={catalog} selected={selected} onSelect={(vehicle) => { setSelected(vehicle); selectVehicle(vehicle.id); }} /> : null}
    </div>
  </DebugOverlay></GameErrorBoundary>;
}