import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { COLORS } from '../config';

interface CarProps {
  steerAngle: number;
  wheelRotation: number;
  color?: number;
}

export function Car({ steerAngle, wheelRotation, color = COLORS.BODY }: CarProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const wheelFLRef = useRef<THREE.Group>(null!);
  const wheelFRRef = useRef<THREE.Group>(null!);
  const wheelRLRef = useRef<THREE.Group>(null!);
  const wheelRRRef = useRef<THREE.Group>(null!);

  useFrame(() => {
    const steer = Number.isFinite(steerAngle) ? steerAngle : 0;
    const rot = Number.isFinite(wheelRotation) ? wheelRotation : 0;
    if (wheelFLRef.current) wheelFLRef.current.rotation.y = steer;
    if (wheelFRRef.current) wheelFRRef.current.rotation.y = steer;
    if (wheelRLRef.current) wheelRLRef.current.rotation.x += rot;
    if (wheelRRRef.current) wheelRRRef.current.rotation.x += rot;
  });

  return (
    <group ref={groupRef}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.9, 4.2]} />
        <meshPhysicalMaterial
          color={color}
          metalness={0.8}
          roughness={0.25}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>

      <mesh position={[0, 0.6, -0.3]}>
        <boxGeometry args={[1.6, 0.6, 1.4]} />
        <meshStandardMaterial color={COLORS.WINDOW} roughness={0.1} metalness={0.9} />
      </mesh>

      <mesh position={[0, 0.8, 1.8]} rotation={[-0.3, 0, 0]}>
        <boxGeometry args={[2.4, 0.2, 0.6]} />
        <meshStandardMaterial color={0x111111} />
      </mesh>

      <pointLight position={[1.1, 0.2, -1.9]} intensity={2} distance={10} color={0xffffff} />
      <pointLight position={[-1.1, 0.2, -1.9]} intensity={2} distance={10} color={0xffffff} />

      <mesh position={[1.1, 0.3, 1.9]}>
        <boxGeometry args={[0.3, 0.2, 0.1]} />
        <meshStandardMaterial color={0xff0000} emissive={0xff0000} emissiveIntensity={2} />
      </mesh>
      <mesh position={[-1.1, 0.3, 1.9]}>
        <boxGeometry args={[0.3, 0.2, 0.1]} />
        <meshStandardMaterial color={0xff0000} emissive={0xff0000} emissiveIntensity={2} />
      </mesh>

      <group ref={wheelFLRef} position={[1.2, 0.1, -1.2]}>
        <mesh>
          <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
          <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.48, 16]} />
          <meshStandardMaterial color={0x888888} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>

      <group ref={wheelFRRef} position={[-1.2, 0.1, -1.2]}>
        <mesh>
          <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
          <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.48, 16]} />
          <meshStandardMaterial color={0x888888} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>

      <group ref={wheelRLRef} position={[1.2, 0.1, 1.2]}>
        <mesh>
          <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
          <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.48, 16]} />
          <meshStandardMaterial color={0x888888} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>

      <group ref={wheelRRRef} position={[-1.2, 0.1, 1.2]}>
        <mesh>
          <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
          <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.48, 16]} />
          <meshStandardMaterial color={0x888888} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>
    </group>
  );
}
