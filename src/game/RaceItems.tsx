import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { trackCurve } from '../track/spline';
import { useGameStore } from './store';
import type { MutableRefObject } from 'react';
import type { GameState, VehicleTarget } from '../vehicle/Vehicle';

interface RaceItemsProps {
  targetRef: MutableRefObject<VehicleTarget>;
  gameRef: MutableRefObject<GameState>;
}

type Item = { kind: 'gold' | 'nitro' | 'ramp'; position: THREE.Vector3; yaw: number };

function createItems(): Item[] {
  const items: Item[] = [];
  for (let i = 0; i < 32; i++) {
    const t = (i + 1) / 34;
    const position = trackCurve.getPointAt(t);
    const tangent = trackCurve.getTangentAt(t);
    const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    position.addScaledVector(lateral, i % 2 ? 2 : -2);
    position.y = 1.1;
    items.push({ kind: 'gold', position, yaw: Math.atan2(tangent.x, tangent.z) });
  }
  for (let i = 0; i < 4; i++) {
    const t = (i + 1) / 5;
    const position = trackCurve.getPointAt(t);
    const tangent = trackCurve.getTangentAt(t);
    position.y = 0.25;
    items.push({ kind: 'ramp', position, yaw: Math.atan2(tangent.x, tangent.z) });
  }
  for (let i = 0; i < 5; i++) {
    const t = (i + 1) / 6 - 0.04;
    const position = trackCurve.getPointAt(t);
    const tangent = trackCurve.getTangentAt(t);
    const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    position.addScaledVector(lateral, i % 2 ? -2.5 : 2.5);
    position.y = 1.2;
    items.push({ kind: 'nitro', position, yaw: Math.atan2(tangent.x, tangent.z) });
  }
  return items;
}

export function RaceItems({ targetRef, gameRef }: RaceItemsProps) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const collected = useRef(new Set<number>());
  const screen = useGameStore((state) => state.screen);
  const addCoins = useGameStore((state) => state.addCoins);
  const addScore = useGameStore((state) => state.addScore);
  const items = useMemo(createItems, []);

  useEffect(() => {
    if (screen !== 'race') {
      collected.current.clear();
      groups.current.forEach((group) => { if (group) group.visible = true; });
    }
  }, [screen]);

  useFrame((_, delta) => {
    const dt = Math.min(Math.max(delta, 0), 0.05);
    items.forEach((item, index) => {
      const group = groups.current[index];
      if (!group) return;
      if (item.kind !== 'ramp') group.rotation.y += dt * 1.8;
      if (screen !== 'race' || collected.current.has(index)) return;
      if (targetRef.current.position.distanceTo(item.position) > 2.5) return;
      collected.current.add(index);
      if (item.kind === 'ramp') {
        gameRef.current.jumpTrigger += 1;
      } else {
        group.visible = false;
      }
      if (item.kind === 'gold') {
        addCoins(25);
        addScore(100);
      } else if (item.kind === 'nitro') {
        gameRef.current.nitroPickup += 35;
        addScore(150);
      }
    });
  });

  return <group>
    {items.map((item, index) => (
      <group key={index} ref={(group) => { groups.current[index] = group; }} position={item.position}>
        {item.kind === 'ramp' ? (
          <mesh rotation={[0, item.yaw, -0.16]}>
            <boxGeometry args={[5, 0.45, 3.5]} />
            <meshStandardMaterial color="#f25c38" emissive="#7c2418" emissiveIntensity={0.45} roughness={0.55} />
          </mesh>
        ) : (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[item.kind === 'gold' ? 0.48 : 0.6, item.kind === 'gold' ? 0.13 : 0.18, 12, 24]} />
            <meshStandardMaterial color={item.kind === 'gold' ? '#f5c64c' : '#53dbe1'} emissive={item.kind === 'gold' ? '#996a14' : '#116d7a'} emissiveIntensity={1.2} metalness={0.75} roughness={0.2} />
          </mesh>
        )}
      </group>
    ))}
  </group>;
}