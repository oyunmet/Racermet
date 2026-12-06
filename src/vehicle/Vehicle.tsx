import * as THREE from 'three';
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Car } from './Car';
import { CarPhysics } from './physics';
import { input } from '../../input';

export interface VehicleTarget {
  position: THREE.Vector3;
  yaw: number;
  speed: number;
}

interface VehicleProps {
  targetRef: React.MutableRefObject<VehicleTarget>;
  startPosition?: [number, number, number];
  startYaw?: number;
}

export function Vehicle({ targetRef, startPosition = [0, 1, 0], startYaw = 0 }: VehicleProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const physicsRef = useRef(new CarPhysics());
  const physics = physicsRef.current;
  const started = useRef(false);

  useFrame((state, delta) => {
    if (!started.current) {
      physics.state.position.set(startPosition[0], startPosition[1], startPosition[2]);
      physics.state.yaw = startYaw;
      started.current = true;
    }

    const dt = Math.min(Math.max(delta, 0), 0.05);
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

    if (targetRef.current) {
      if (Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
        targetRef.current.position.set(p.x, p.y, p.z);
      }
      targetRef.current.yaw = Number.isFinite(y) ? y : 0;
      targetRef.current.speed = Number.isFinite(s) ? s : 0;
    }
  });

  return (
    <group ref={groupRef}>
      <Car
        steerAngle={Number.isFinite(physics.state.steerAngle) ? physics.state.steerAngle : 0}
        wheelRotation={Number.isFinite(physics.state.speed) ? physics.state.speed * 0.1 : 0}
      />
    </group>
  );
}
