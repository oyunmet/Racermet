import * as THREE from 'three';
import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import type { ReactNode } from 'react';
import { trackCurve } from '../track/spline';
import { CAR } from '../config';
import type { VehicleModel } from '../models/catalog';

const PAINTS = ['#52d3c2', '#f6c44a', '#ec594b', '#a8d7f0', '#ed7e42', '#c4df5e', '#e7e5df'];
const STARTS = [0.09, 0.18, 0.29, 0.41, 0.53, 0.66, 0.78];

class RacerModelBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function RivalFallback({ color }: { color: string }) {
  return <>
    <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[1.8, 0.65, 3.5]} /><meshPhysicalMaterial color={color} metalness={0.65} roughness={0.28} clearcoat={0.8} /></mesh>
    <mesh position={[0, 0.9, -0.15]}><boxGeometry args={[1.3, 0.48, 1.4]} /><meshStandardMaterial color="#182126" metalness={0.7} roughness={0.15} /></mesh>
    {[-0.94, 0.94].map((x) => [-1, 1].map((z) => <mesh key={`${x}-${z}`} position={[x, 0.27, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.29, 0.29, 0.22, 12]} /><meshStandardMaterial color="#17191a" roughness={0.85} /></mesh>))}
  </>;
}

interface RacersProps {
  active: boolean;
  positions: React.MutableRefObject<THREE.Vector3[]>;
  previousPositions: React.MutableRefObject<THREE.Vector3[]>;
  progress: React.MutableRefObject<number[]>;
  playerProgress: React.MutableRefObject<number>;
  knockedOut: React.MutableRefObject<boolean[]>;
  models: VehicleModel[];
}

function RivalModel({ model }: { model: VehicleModel }) {
  const gltf = useGLTF(model.path);
  const car = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const length = model.size[2] > 0.001 ? model.size[2] : 1;
    clone.scale.setScalar(CAR.MODEL_LENGTH / length);
    clone.updateMatrixWorld(true);
    const normalized = new THREE.Box3().setFromObject(clone);
    const center = normalized.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -normalized.min.y, -center.z);
    clone.traverse((part) => {
      const mesh = part as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        const map = (material as THREE.MeshStandardMaterial).map;
        if (!map) continue;
        map.magFilter = THREE.NearestFilter;
        map.minFilter = THREE.NearestFilter;
        map.generateMipmaps = false;
        map.colorSpace = THREE.SRGBColorSpace;
        map.needsUpdate = true;
      }
    });
    return clone;
  }, [gltf.scene, model.size]);
  return <primitive object={car} />;
}

export function Racers({ active, positions, previousPositions, progress: progressOutput, playerProgress, knockedOut, models }: RacersProps) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const progress = useRef([...STARTS]);
  const wreckTime = useRef(STARTS.map(() => -1));
  const trackLength = useMemo(() => trackCurve.getLength(), []);
  const availableCars = useMemo(() => models.filter((model) => !/ambulance|firetruck|garbage|tractor|delivery/i.test(model.id)), [models]);

  useEffect(() => {
    if (active) {
      knockedOut.current = Array(STARTS.length).fill(false);
      wreckTime.current.fill(-1);
    }
  }, [active, knockedOut]);

  useFrame((_, delta) => {
    const dt = Math.min(Math.max(delta, 0), 0.05);
    groups.current.forEach((group, index) => {
      if (!group) return;
      previousPositions.current[index]?.copy(group.position);
      if (knockedOut.current[index]) {
        if (wreckTime.current[index] < 0) wreckTime.current[index] = 0;
        wreckTime.current[index] += dt;
        group.visible = wreckTime.current[index] < 0.95;
        if (group.visible) {
          group.rotation.z += dt * 5;
          group.position.y = Math.max(-1.2, 0.08 - wreckTime.current[index] * 1.4);
        }
        positions.current[index] = group.position;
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
    {STARTS.map((_, index) => {
      const model = availableCars[index % Math.max(availableCars.length, 1)];
      return <group key={index} ref={(group) => { groups.current[index] = group; }}>
        {model ? <RacerModelBoundary fallback={<RivalFallback color={PAINTS[index]} />}><Suspense fallback={<RivalFallback color={PAINTS[index]} />}><RivalModel model={model} /></Suspense></RacerModelBoundary> : <RivalFallback color={PAINTS[index]} />}
        <pointLight position={[0, 0.45, -1.6]} color={PAINTS[index]} intensity={0.7} distance={5} />
      </group>;
    })}
  </group>;
}