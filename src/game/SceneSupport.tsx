import * as THREE from 'three';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Hud } from '../ui/Hud';
import { input } from '../input';
import { raceAudio } from './RaceAudio';
import { useGameStore } from './store';
import type { GameState } from '../vehicle/Vehicle';

export function FpsText() {
  const [fps, setFps] = useState(0);
  const last = useRef(performance.now());
  const frames = useRef(0);
  const tick = useCallback(() => {
    frames.current++;
    const now = performance.now();
    if (now - last.current >= 1000) {
      setFps(frames.current);
      frames.current = 0;
      last.current = now;
    }
  }, []);
  useFrame(tick);
  return <Html><div style={{ position: 'absolute', top: 10, left: 10, color: '#b2c4b8', fontFamily: 'monospace', fontSize: 11, pointerEvents: 'none' }}>FPS {fps}</div></Html>;
}

export function Sun({ targetRef }: { targetRef: React.MutableRefObject<{ position: THREE.Vector3; yaw: number; speed: number }> }) {
  const lightRef = useRef<THREE.DirectionalLight>(null!);
  useFrame(() => {
    if (!lightRef.current) return;
    const position = targetRef.current.position;
    lightRef.current.position.set(position.x + 10, position.y + 20, position.z + 10);
    lightRef.current.target.position.copy(position);
    lightRef.current.target.updateMatrixWorld();
  });
  return <directionalLight ref={lightRef} position={[10, 20, 10]} intensity={0.9} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-near={0.5} shadow-camera-far={50} />;
}

interface GameHudProps {
  gameRef: React.MutableRefObject<GameState>;
  racerProgress: React.MutableRefObject<number[]>;
  playerProgress: React.MutableRefObject<number>;
  knockedOut: React.MutableRefObject<boolean[]>;
}

export function GameHud({ gameRef, racerProgress, playerProgress, knockedOut }: GameHudProps) {
  const [game, setGame] = useState<GameState>(() => ({ ...gameRef.current }));
  const [rank, setRank] = useState(8);
  const score = useGameStore((state) => state.score);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const raceMode = useGameStore((state) => state.raceMode);
  const fieldSize = raceMode === 'timeTrial' ? 1 : 8;

  useEffect(() => {
    const interval = window.setInterval(() => {
      setGame({ ...gameRef.current });
      raceAudio.update(gameRef.current.speed, input.nitro, input.handbrake && input.steer !== 0, soundEnabled);
      const ahead = fieldSize === 1 ? 0 : racerProgress.current.filter((progress, index) => !knockedOut.current[index] && progress > playerProgress.current).length;
      setRank(ahead + 1);
    }, 100);
    return () => { window.clearInterval(interval); raceAudio.stop(); };
  }, [fieldSize, gameRef, knockedOut, playerProgress, racerProgress, soundEnabled]);

  return <Hud speed={game.speed} lap={game.lap} lapTime={game.lapTime} raceTime={game.raceTime} nitro={game.nitro} score={score} wrongWay={game.wrongWay} countdown={game.countdown} rank={rank} progress={playerProgress.current} fieldSize={fieldSize} />;
}