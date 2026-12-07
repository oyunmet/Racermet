import * as THREE from 'three';
import { useCallback, useMemo } from 'react';
import { TRACK } from '../config';
import { useGameStore } from '../game/store';
import { raceAudio } from '../game/RaceAudio';
import type { CarPhysics } from './physics';
import { confineToBarrier, hasSweptVehicleCollision } from './collision';

interface CollisionOptions {
  active: boolean;
  physics: CarPhysics;
  positions?: React.MutableRefObject<THREE.Vector3[]>;
  previousPositions?: React.MutableRefObject<THREE.Vector3[]>;
  knockedOut?: React.MutableRefObject<boolean[]>;
}

export function useVehicleCollisions({ active, physics, positions, previousPositions, knockedOut }: CollisionOptions) {
  const scratch = useMemo(() => ({
    normal: new THREE.Vector3(),
    playerPrevious: new THREE.Vector3(),
    relativeStart: new THREE.Vector3(),
    relativeEnd: new THREE.Vector3(),
    travel: new THREE.Vector3(),
  }), []);
  const hasPreviousPlayer = useMemo(() => ({ value: false }), []);

  const resolveRacers = useCallback((playerPosition: THREE.Vector3) => {
    if (!active || !positions || !knockedOut) {
      scratch.playerPrevious.copy(playerPosition);
      hasPreviousPlayer.value = false;
      return;
    }
    positions.current.forEach((opponentPosition, index) => {
      if (knockedOut.current[index] || !opponentPosition) return;
      const opponentPrevious = previousPositions?.current[index] ?? opponentPosition;
      const lastPlayerPosition = hasPreviousPlayer.value ? scratch.playerPrevious : playerPosition;
      if (!hasSweptVehicleCollision(lastPlayerPosition, playerPosition, opponentPrevious, opponentPosition, TRACK.AI_COLLISION_RADIUS, scratch.relativeStart, scratch.relativeEnd, scratch.travel, scratch.normal)) return;
      const height = playerPosition.y;
      const exitDirection = scratch.relativeEnd.lengthSq() > 0.0001 ? scratch.relativeEnd : scratch.normal;
      scratch.normal.copy(exitDirection).setY(0);
      if (scratch.normal.lengthSq() < 0.0001) scratch.normal.set(1, 0, 0);
      scratch.normal.normalize();
      playerPosition.copy(opponentPosition).addScaledVector(scratch.normal, TRACK.AI_COLLISION_RADIUS);
      playerPosition.y = height;
      physics.state.position.copy(playerPosition);
      if (Math.abs(physics.state.speed) > TRACK.AI_KNOCKOUT_SPEED) {
        knockedOut.current[index] = true;
        physics.state.speed *= 0.58;
        physics.state.velocity.multiplyScalar(0.58);
        useGameStore.getState().addScore(500);
        useGameStore.getState().addCoins(75);
        raceAudio.impact();
        return;
      }
      physics.state.velocity.multiplyScalar(0.72);
      physics.state.speed *= 0.82;
    });
    scratch.playerPrevious.copy(playerPosition);
    hasPreviousPlayer.value = true;
  }, [active, hasPreviousPlayer, knockedOut, physics, positions, previousPositions, scratch]);

  const confine = useCallback((position: THREE.Vector3, trackPoint: THREE.Vector3, radius: number) => (
    confineToBarrier(position, physics.state.velocity, trackPoint, radius, scratch.normal)
  ), [physics, scratch]);

  return { resolveRacers, confine };
}