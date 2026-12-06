import * as THREE from 'three';
import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Car } from './Car';
import { CarPhysics } from './physics';
import { trackCurve, getNearestT, getCheckpoints } from '../track/spline';
import { TRACK } from '../config';
import { VehicleModel } from '../models/catalog';

export interface VehicleTarget {
  position: THREE.Vector3;
  yaw: number;
  speed: number;
}

export interface GameState {
  speed: number;
  lap: number;
  lapTime: number;
  raceTime: number;
}

const RADIUS = TRACK.WIDTH / 2;
const WHEEL_RADIUS = 0.35;

interface VehicleProps {
  targetRef: React.MutableRefObject<VehicleTarget>;
  gameRef: React.MutableRefObject<GameState>;
  startPosition?: [number, number, number];
  startYaw?: number;
  model?: VehicleModel;
}

export function Vehicle({ targetRef, gameRef, startPosition = [0, 1, 0], startYaw = 0, model }: VehicleProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const physicsRef = useRef(new CarPhysics());
  const physics = physicsRef.current;
  const started = useRef(false);
  const checkpoints = getCheckpoints();
  const nextCp = useRef(0);
  const lap = useRef(1);
  const lapTime = useRef(0);
  const raceTime = useRef(0);
  const startTime = useRef(performance.now());
  const steerAngleRef = useRef(0);
  const wheelRotationRef = useRef(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r') {
        physics.reset();
        physics.state.position.set(startPosition[0], startPosition[1], startPosition[2]);
        physics.state.yaw = startYaw;
        nextCp.current = 0;
        lap.current = 1;
        lapTime.current = 0;
        raceTime.current = 0;
        startTime.current = performance.now();

        gameRef.current.speed = 0;
        gameRef.current.lap = 1;
        gameRef.current.lapTime = 0;
        gameRef.current.raceTime = 0;

        if (targetRef.current) {
          targetRef.current.position.set(startPosition[0], startPosition[1], startPosition[2]);
          targetRef.current.yaw = startYaw;
          targetRef.current.speed = 0;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startPosition, startYaw, targetRef, gameRef]);

  useFrame((_, delta) => {
    if (!started.current) {
      physics.state.position.set(startPosition[0], startPosition[1], startPosition[2]);
      physics.state.yaw = startYaw;
      started.current = true;
    }

    const dt = Number.isFinite(delta)
      ? Math.min(Math.max(delta, 0), 0.05)
      : 0;
    physics.update(dt);

    const p = physics.state.position;
    const y = physics.state.yaw;
    const s = physics.state.speed;

    const g = groupRef.current;
    if (!g) return;

    if (Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
      g.position.set(p.x, p.y, p.z);
    } else {
      g.position.set(0, 1, 0);
    }

    g.rotation.y = Number.isFinite(y) ? y : 0;

    const t = getNearestT(p);
    const nearest = trackCurve.getPoint(t);
    const distToTrack = p.distanceTo(nearest);

    let surface = 1;
    if (distToTrack > RADIUS + TRACK.BARRIER_OFFSET - 1) {
      surface = TRACK.BARRIER_SPEED_FACTOR;
    } else if (distToTrack > RADIUS + TRACK.OFF_TRACK_MARGIN) {
      surface = TRACK.OFF_TRACK_SPEED_FACTOR;
    }
    physics.setSurface(surface);

    const cpIndex = nextCp.current;
    const cp = checkpoints[cpIndex];
    if (cp && p.distanceTo(cp.position) < 3) {
      nextCp.current = (cpIndex + 1) % checkpoints.length;
      if (nextCp.current === 0) {
        lap.current += 1;
        lapTime.current = 0;
      }
    }

    lapTime.current += dt;
    raceTime.current = performance.now() - startTime.current;

    if (targetRef.current) {
      if (Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
        targetRef.current.position.set(p.x, p.y, p.z);
      }
      targetRef.current.yaw = Number.isFinite(y) ? y : 0;
      targetRef.current.speed = Number.isFinite(s) ? s : 0;
    }

    const game = gameRef.current;
    game.speed = Number.isFinite(s) ? s : 0;
    game.lap = lap.current;
    game.lapTime = lapTime.current;
    game.raceTime = raceTime.current;

    steerAngleRef.current = Number.isFinite(physics.state.steerAngle) ? physics.state.steerAngle : 0;
    wheelRotationRef.current = Number.isFinite(s) ? (s * dt) / WHEEL_RADIUS : 0;
  });

  return (
    <group ref={groupRef}>
      <Car
        model={model}
        steerAngle={steerAngleRef.current}
        wheelRotation={wheelRotationRef.current}
      />
    </group>
  );
}
