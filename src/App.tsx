import * as THREE from 'three';
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, PerformanceMonitor, Environment } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { DebugOverlay, GameErrorBoundary } from './debug';
import { Vehicle } from './vehicle/Vehicle';
import { FollowCam } from './camera/FollowCam';
import { useInputListeners } from './input';
import { Track } from './track/Track';
import { getTrackStart } from './track/spline';
import { Hud } from './ui/Hud';
import { loadVehicleCatalog, VehicleModel } from './models/catalog';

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
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-30}
      shadow-camera-right={30}
      shadow-camera-top={30}
      shadow-camera-bottom={-30}
      shadow-camera-near={0.5}
      shadow-camera-far={100}
    />
  );
}

export default function App() {
  useInputListeners();

  const [catalog, setCatalog] = useState<VehicleModel[]>([]);
  const [selected, setSelected] = useState<VehicleModel | null>(null);

  useEffect(() => {
    loadVehicleCatalog().then(setCatalog).catch(console.error);
  }, []);

  const targetRef = useRef<{ position: THREE.Vector3; yaw: number; speed: number }>({
    position: new THREE.Vector3(0, 1, 0),
    yaw: 0,
    speed: 0,
  });

  const [game, setGame] = useState({ speed: 0, lap: 1, lapTime: 0, raceTime: 0 });

  const start = getTrackStart();
  const startPos = [start.position.x, start.position.y, start.position.z];
  const startYaw = Math.atan2(start.tangent.x, start.tangent.z);

  return (
    <GameErrorBoundary>
      <DebugOverlay>
        <div style={{ width: '100vw', height: '100vh', background: '#000000', position: 'relative' }}>
          <div style={{
            position: 'absolute',
            bottom: 10,
            left: 10,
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
              }}
              style={{
                width: '100%',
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
            dpr={[1, 2]}
            shadows
            toneMapping={THREE.ACESFilmicToneMapping}
            camera={{ position: [0, 6, 12], fov: 60 }}
            gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance', outputColorSpace: THREE.SRGBColorSpace, toneMappingExposure: 0.9 }}
          >
            <ambientLight intensity={0.25} />
            <Sun targetRef={targetRef} />
            <Environment preset="sunset" environmentIntensity={0.4} />
            <Suspense fallback={null}>
              <Track />
              <Vehicle targetRef={targetRef} startPosition={startPos} startYaw={startYaw} onUpdate={setGame} model={selected} />
              <FollowCam target={targetRef.current} />
            </Suspense>
            <EffectComposer>
              <Bloom intensity={0.2} luminanceThreshold={0.95} luminanceSmoothing={0.2} />
              <Vignette />
            </EffectComposer>
            <FpsText />
            <PerformanceMonitor />
          </Canvas>
          <Hud speed={game.speed} lap={game.lap} lapTime={game.lapTime} raceTime={game.raceTime} />
        </div>
      </DebugOverlay>
    </GameErrorBoundary>
  );
}
