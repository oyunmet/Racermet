import * as THREE from 'three';
import { useCallback, useMemo } from 'react';
import { TRACK } from '../config';
import { useGameStore } from '../game/store';
import { raceAudio } from '../game/RaceAudio';
import type { CarPhysics } from './physics';
import { confineToBarrier, separateVehicleCollision } from './collision';

interface CollisionOptions {
  active: boolean;
  physics: CarPhysics;
  positions?: React.MutableRefObject<THREE.Vector3[]>;
  knockedOut?: React.MutableRefObject<boolean[]>;
}

export function useVehicleCollisions({ active, physics, positions, knockedOut }: CollisionOptions) {
  const normal = useMemo(() => new THREE.Vector3(), []);

  const resolveRacers = useCallback((playerPosition: THREE.Vector3) => {
    if (!active || !positions || !knockedOut) return;
    positions.current.forEach((opponentPosition, index) => {
      if (knockedOut.current[index] || !opponentPosition) return;
      const distance = playerPosition.distanceTo(opponentPosition);
      if (distance >= TRACK.AI_COLLISION_RADIUS) return;
      if (Math.abs(physics.state.speed) > TRACK.AI_KNOCKOUT_SPEED) {
        knockedOut.current[index] = true;
        physics.state.speed *= 0.58;
        physics.state.velocity.multiplyScalar(0.58);
        useGameStore.getState().addScore(500);
        useGameStore.getState().addCoins(75);
        raceAudio.impact();
        return;
      }
      separateVehicleCollision(playerPosition, physics.state.velocity, opponentPosition, TRACK.AI_COLLISION_RADIUS, normal);
      physics.state.velocity.multiplyScalar(0.72);
      physics.state.speed *= 0.82;
    });
  }, [active, knockedOut, normal, physics, positions]);

  const confine = useCallback((position: THREE.Vector3, trackPoint: THREE.Vector3, radius: number) => (
    confineToBarrier(position, physics.state.velocity, trackPoint, radius, normal)
  ), [normal, physics]);

  return { resolveRacers, confine };
}