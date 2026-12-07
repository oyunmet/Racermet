import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { trackCurve } from '../track/spline';

const PAINTS = ['#52d3c2', '#f6c44a', '#ec594b', '#a8d7f0', '#ed7e42', '#c4df5e', '#e7e5df'];
const STARTS = [0.09, 0.18, 0.29, 0.41, 0.53, 0.66, 0.78];

interface RacersProps {
  active: boolean;
  positions: React.MutableRefObject<THREE.Vector3[]>;
  progress: React.MutableRefObject<number[]>;
  playerProgress: React.MutableRefObject<number>;
  knockedOut: React.MutableRefObject<boolean[]>;
}

export function Racers({ active, positions, progress: progressOutput, playerProgress, knockedOut }: RacersProps) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const progress = useRef([...STARTS]);
  const trackLength = useMemo(() => trackCurve.getLength(), []);

  useEffect(() => {
    if (active) knockedOut.current = Array(STARTS.length).fill(false);
  }, [active, knockedOut]);

  useFrame((_, delta) => {
    const dt = Math.min(Math.max(delta, 0), 0.05);
    groups.current.forEach((group, index) => {
      if (!group || knockedOut.current[index]) {
        if (group) group.visible = false;
        return;
      }
      group.visible = true;
      if (active) {
        const gap = playerProgress.current - progress.current[index];
        const rubberBand = THREE.MathUtils.clamp(gap * 0.08, -0.16, 0.16);
        const skillSpeed = 43 + (index % 4) * 3.5;
        progress.current[index] += (skillSpeed * (1 + rubberBand) * dt) / trackLength;
      }
      const t = ((progress.current[index] % 1) + 1) % 1;
      const position = trackCurve.getPointAt(t);
      const tangent = trackCurve.getTangentAt(t);
      const lane = (index % 2 === 0 ? 2.2 : -2.2) + Math.sin(t * Math.PI * 12 + index) * 0.3;
      position.x += tangent.z * lane;
      position.z -= tangent.x * lane;
      position.y = 0.08;
      group.position.copy(position);
      group.rotation.y = Math.atan2(tangent.x, tangent.z);
      positions.current[index] = group.position;
      progressOutput.current[index] = progress.current[index];
    });
  });

  return <group>
    {STARTS.map((_, index) => (
      <group key={index} ref={(group) => { groups.current[index] = group; }}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[1.8, 0.65, 3.5]} />
          <meshPhysicalMaterial color={PAINTS[index]} metalness={0.65} roughness={0.28} clearcoat={0.8} />
        </mesh>
        <mesh position={[0, 0.9, -0.15]}>
          <boxGeometry args={[1.3, 0.48, 1.4]} />
          <meshStandardMaterial color="#182126" metalness={0.7} roughness={0.15} />
        </mesh>
        <mesh position={[0, 0.78, 1.45]}>
          <boxGeometry args={[2, 0.12, 0.35]} />
          <meshStandardMaterial color="#171a1a" metalness={0.4} roughness={0.35} />
        </mesh>
        {[-0.94, 0.94].map((x) => [-1, 1].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.27, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.29, 0.29, 0.22, 12]} />
            <meshStandardMaterial color="#17191a" roughness={0.85} />
          </mesh>
        )))}
        <pointLight position={[0, 0.45, -1.6]} color={PAINTS[index]} intensity={0.7} distance={5} />
      </group>
    ))}
  </group>;
}