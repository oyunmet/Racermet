import * as THREE from 'three';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { CHAPTERS, useGameStore } from '../game/store';
import { getCheckpoints } from '../track/spline';
import type { GameState, VehicleTarget } from './Vehicle';
import type { CarPhysics } from './physics';

interface RaceProgressOptions {
  active: boolean;
  gameRef: React.MutableRefObject<GameState>;
  targetRef: React.MutableRefObject<VehicleTarget>;
  physics: CarPhysics;
  startPosition: [number, number, number];
  startYaw: number;
}

export function useRaceProgress({ active, gameRef, targetRef, physics, startPosition, startYaw }: RaceProgressOptions) {
  const checkpoints = useMemo(() => getCheckpoints(), []);
  const nextCheckpoint = useRef(0);
  const lap = useRef(1);
  const lapTime = useRef(0);
  const raceTime = useRef(0);
  const startedAt = useRef(performance.now() + 3000);
  const countdownRemaining = useRef(3);
  const finished = useRef(false);

  const reset = useCallback(() => {
    physics.reset();
    physics.state.position.set(startPosition[0], startPosition[1], startPosition[2]);
    physics.state.yaw = startYaw;
    nextCheckpoint.current = 0;
    lap.current = 1;
    lapTime.current = 0;
    raceTime.current = 0;
    countdownRemaining.current = 3;
    startedAt.current = performance.now() + 3000;
    finished.current = false;
    gameRef.current.nitroPickup = 0;
    gameRef.current.jumpTrigger = 0;
    gameRef.current.wrongWay = false;
    gameRef.current.countdown = 3;
    gameRef.current.lap = 1;
    gameRef.current.lapTime = 0;
    gameRef.current.raceTime = 0;
    targetRef.current.position.set(startPosition[0], startPosition[1], startPosition[2]);
    targetRef.current.yaw = startYaw;
    targetRef.current.speed = 0;
  }, [gameRef, physics, startPosition[0], startPosition[1], startPosition[2], startYaw, targetRef]);

  useEffect(() => {
    if (active) reset();
  }, [active, reset]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (active && event.key.toLowerCase() === 'r') reset();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, reset]);

  const update = useCallback((position: THREE.Vector3, delta: number) => {
    if (countdownRemaining.current > 0) {
      countdownRemaining.current = Math.max(0, countdownRemaining.current - delta);
      gameRef.current.countdown = Math.ceil(countdownRemaining.current);
      return;
    }
    gameRef.current.countdown = 0;
    const checkpoint = checkpoints[nextCheckpoint.current];
    if (checkpoint && position.distanceTo(checkpoint.position) < 3) {
      nextCheckpoint.current = (nextCheckpoint.current + 1) % checkpoints.length;
      if (nextCheckpoint.current === 0) {
        lap.current++;
        lapTime.current = 0;
        if (lap.current > 3 && !finished.current) {
          finished.current = true;
          const chapter = CHAPTERS.find((item) => item.id === useGameStore.getState().selectedChapter) ?? CHAPTERS[0];
          useGameStore.getState().finishRace(chapter.reward);
        }
      }
    }
    lapTime.current += delta;
    raceTime.current = Math.max(0, performance.now() - startedAt.current);
    gameRef.current.lap = lap.current;
    gameRef.current.lapTime = lapTime.current;
    gameRef.current.raceTime = raceTime.current;
  }, [checkpoints, gameRef]);

  return { lap, lapTime, raceTime, update };
}