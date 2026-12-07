import * as THREE from 'three';
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Car } from './Car';
import type { DriveState } from './Car';
import { CarPhysics } from './physics';
import { trackCurve, getNearestT } from '../track/spline';
import { TRACK } from '../config';
import { VehicleModel } from '../models/catalog';
import { useGameStore } from '../game/store';
import { useRaceProgress } from './useRaceProgress';
import { raceAudio } from '../game/RaceAudio';
import { VehicleEffects } from './VehicleEffects';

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
  nitro: number;
  nitroPickup: number;
  jumpTrigger: number;
  wrongWay: boolean;
  countdown: number;
}

const RADIUS = TRACK.WIDTH / 2;

interface VehicleProps {
  targetRef: React.MutableRefObject<VehicleTarget>;
  gameRef: React.MutableRefObject<GameState>;
  startPosition?: [number, number, number];
  startYaw?: number;
  model?: VehicleModel;
  active?: boolean;
  racerPositions?: React.MutableRefObject<THREE.Vector3[]>;
  playerProgress?: React.MutableRefObject<number>;
  knockedOut?: React.MutableRefObject<boolean[]>;
  accessories?: string[];
}

export function Vehicle({ targetRef, gameRef, startPosition = [0, 1, 0], startYaw = 0, model, active = true, racerPositions, playerProgress, knockedOut, accessories = [] }: VehicleProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const physicsRef = useRef(new CarPhysics());
  const physics = physicsRef.current;
  const nearestPoint = useRef(new THREE.Vector3());
  const trackTangent = useRef(new THREE.Vector3());
  const carForward = useRef(new THREE.Vector3());
  const started = useRef(false);
  const race = useRaceProgress({ active, gameRef, targetRef, physics, startPosition, startYaw });
  const driveRef = useRef<DriveState>({ speed: 0, steer: 0 });
  const lastNitroPickup = useRef(0);
  const lastJumpTrigger = useRef(0);
  const jumpTime = useRef<number | null>(null);
  const sparkRef = useRef<THREE.Group>(null!);
  const sparkTime = useRef(0);
  const touchingBarrier = useRef(false);

  useFrame((_, delta) => {
    if (!started.current) {
      physics.state.position.set(startPosition[0], startPosition[1], startPosition[2]);
      physics.state.yaw = startYaw;
      started.current = true;
    }

    const dt = Number.isFinite(delta)
      ? Math.min(Math.max(delta, 0), 0.05)
      : 0;
    if (active && gameRef.current.countdown <= 0) {
      physics.update(dt);
    } else {
      physics.state.speed = 0;
      physics.state.velocity.set(0, 0, 0);
    }

    const p = physics.state.position;
    if (gameRef.current.nitroPickup !== lastNitroPickup.current) {
      physics.state.nitro = Math.min(100, physics.state.nitro + 35);
      lastNitroPickup.current = gameRef.current.nitroPickup;
    }
    if (gameRef.current.jumpTrigger !== lastJumpTrigger.current) {
      jumpTime.current = 0;
      lastJumpTrigger.current = gameRef.current.jumpTrigger;
    }
    if (jumpTime.current !== null) {
      jumpTime.current += dt;
      const progress = Math.min(jumpTime.current / 0.9, 1);
      p.y = startPosition[1] + Math.sin(progress * Math.PI) * 2.6;
      if (progress === 1) jumpTime.current = null;
    }

    if (active && racerPositions && knockedOut) {
      racerPositions.current.forEach((position, index) => {
        if (knockedOut.current[index] || !position) return;
        if (p.distanceTo(position) < 2.8 && Math.abs(physics.state.speed) > 8) {
          knockedOut.current[index] = true;
          physics.state.speed *= 0.58;
          useGameStore.getState().addScore(500);
          useGameStore.getState().addCoins(75);
          raceAudio.impact();
        }
      });
    }
    const y = physics.state.yaw;

    const g = groupRef.current;
    if (!g) return;

    if (Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
      g.position.set(p.x, p.y, p.z);
    } else {
      g.position.set(0, 1, 0);
    }

    g.rotation.y = Number.isFinite(y) ? y : 0;

    const t = getNearestT(p);
    if (playerProgress) playerProgress.current = Math.max(0, gameRef.current.lap - 1 + t);
    const nearest = trackCurve.getPoint(t, nearestPoint.current);
    const distToTrack = p.distanceTo(nearest);
    const barrierContact = active && distToTrack > RADIUS + TRACK.BARRIER_OFFSET - 1;
    if (barrierContact && !touchingBarrier.current) {
      physics.state.speed *= TRACK.BARRIER_SPEED_FACTOR;
      raceAudio.impact();
      sparkTime.current = 0.24;
      if (sparkRef.current) {
        sparkRef.current.position.set(0.9, 0.4, 0);
        sparkRef.current.visible = true;
      }
    }
    touchingBarrier.current = barrierContact;
    if (sparkTime.current > 0) {
      sparkTime.current = Math.max(0, sparkTime.current - dt);
      if (sparkRef.current) {
        sparkRef.current.visible = true;
        const scale = 0.7 + Math.sin((0.24 - sparkTime.current) * 55) * 0.3;
        sparkRef.current.scale.setScalar(scale);
      }
    } else if (sparkRef.current) {
      sparkRef.current.visible = false;
    }

    const currentSpeed = physics.state.speed;
    const tangent = trackCurve.getTangent(t, trackTangent.current);
    const forward = carForward.current.set(Math.sin(y), 0, Math.cos(y));
    const travelAlignment = forward.dot(tangent) * (currentSpeed < 0 ? -1 : 1);
    gameRef.current.wrongWay = active && Math.abs(currentSpeed) > 5 && travelAlignment < -0.25;

    let surface = 1;
    if (distToTrack > RADIUS + TRACK.BARRIER_OFFSET - 1) {
      surface = TRACK.BARRIER_SPEED_FACTOR;
    } else if (distToTrack > RADIUS + TRACK.OFF_TRACK_MARGIN) {
      surface = TRACK.OFF_TRACK_SPEED_FACTOR;
    }
    physics.setSurface(surface);

    if (active) race.update(p, dt);

    if (targetRef.current) {
      if (Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
        targetRef.current.position.set(p.x, p.y, p.z);
      }
      targetRef.current.yaw = Number.isFinite(y) ? y : 0;
      targetRef.current.speed = Number.isFinite(currentSpeed) ? currentSpeed : 0;
    }

    const game = gameRef.current;
    game.speed = Number.isFinite(currentSpeed) ? currentSpeed : 0;
    game.nitro = physics.state.nitro;

    driveRef.current.speed = Number.isFinite(currentSpeed) ? currentSpeed : 0;
    driveRef.current.steer = Number.isFinite(physics.state.steerAngle) ? physics.state.steerAngle : 0;
  });

  return (
    <group ref={groupRef}>
      <group ref={sparkRef} visible={false}>
        {[0, Math.PI / 3, -Math.PI / 3].map((angle) => (
          <mesh key={angle} rotation={[0, angle, 0]}>
            <boxGeometry args={[0.045, 0.045, 1.25]} />
            <meshBasicMaterial color="#ffb347" />
          </mesh>
        ))}
      </group>
      <Car
        model={model}
        driveRef={driveRef}
        accessories={accessories}
      />
      <VehicleEffects target={targetRef.current} />
    </group>
  );
}
