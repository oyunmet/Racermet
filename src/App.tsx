import * as THREE from 'three';
import React, { Suspense, useCallback, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, PerformanceMonitor } from '@react-three/drei';
import { DebugOverlay, GameErrorBoundary } from './debug';
import { Vehicle } from './vehicle/Vehicle';
import { FollowCam } from './camera/FollowCam';
import { useInputListeners } from './input';
import { Track } from './track/Track';
import { getTrackStart } from './track/spline';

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

export default function App() {
  useInputListeners();

  const targetRef = useRef<{ position: THREE.Vector3; yaw: number; speed: number }>({
    position: new THREE.Vector3(0, 1, 0),
    yaw: 0,
    speed: 0,
  });

  const start = getTrackStart();
  const startPos = [start.position.x, start.position.y, start.position.z];
  const startYaw = Math.atan2(start.tangent.x, start.tangent.z);

  return (
    <GameErrorBoundary>
      <DebugOverlay>
        <div style={{ width: '100vw', height: '100vh', background: '#000000' }}>
          <Canvas
            shadows
            camera={{ position: [0, 6, 12], fov: 60 }}
            gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
          >
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
            <Suspense fallback={null}>
              <Track />
              <Vehicle targetRef={targetRef} startPosition={startPos} startYaw={startYaw} />
              <FollowCam target={targetRef.current} />
            </Suspense>
            <FpsText />
            <PerformanceMonitor />
          </Canvas>
        </div>
      </DebugOverlay>
    </GameErrorBoundary>
  );
}
