import * as THREE from 'three';
import React, { Suspense, useCallback, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, PerformanceMonitor } from '@react-three/drei';
import { DebugOverlay, GameErrorBoundary } from './debug';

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

function World() {
  const cubeRef = useRef<THREE.Mesh>(null!);

  useFrame((state) => {
    const cube = cubeRef.current;
    if (!cube) return;
    cube.rotation.x += 0.01;
    cube.rotation.y += 0.015;
  });

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
      <mesh ref={cubeRef}>
        <boxGeometry args={[2, 2, 2]} />
        <meshStandardMaterial color="#ff3366" roughness={0.2} metalness={0.8} />
      </mesh>
      <mesh>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#333333" />
      </mesh>
      <gridHelper args={[200, 40]} />
      <FpsText />
    </>
  );
}

export default function App() {
  return (
    <GameErrorBoundary>
      <DebugOverlay>
        <div style={{ width: '100vw', height: '100vh', background: '#000000' }}>
          <Canvas
            shadows
            camera={{ position: [0, 6, 12], fov: 60 }}
            gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
          >
            <Suspense fallback={null}>
              <World />
            </Suspense>
            <PerformanceMonitor />
          </Canvas>
        </div>
      </DebugOverlay>
    </GameErrorBoundary>
  );
}
