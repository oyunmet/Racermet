import * as THREE from 'three';
import React, { useRef, useFrame } from 'react';
import { COLORS } from '../../config';

interface CarProps {
  steerAngle: number;
  wheelRotation: number;
  color?: number;
}

export function Car({ steerAngle, wheelRotation, color = COLORS.BODY }: CarProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const wheelFLRef = useRef<THREE.Mesh>(null!);
  const wheelFRRef = useRef<THREE.Mesh>(null!);
  const wheelRLRef = useRef<THREE.Mesh>(null!);
  const wheelRRRef = useRef<THREE.Mesh>(null!);

  useFrame(() => {
    if (wheelFLRef.current) wheelFLRef.current.rotation.y = steerAngle;
    if (wheelFRRef.current) wheelFRRef.current.rotation.y = steerAngle;
    if (wheelRLRef.current) wheelRLRef.current.rotation.x += wheelRotation;
    if (wheelRRRef.current) wheelRRRef.current.rotation.x += wheelRotation;
  });

  return (
    <group ref={groupRef}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.9, 4.2]} />
        <meshPhysicalMaterial color={color} metalness={0.7} roughness={0.25} clearcoat={1} clearcoatRoughness={0.1} />
      </mesh>
      <mesh position={[0, 0.7, -0.2]}>
        <boxGeometry args={[1.6, 0.7, 1.8]} />
        <meshStandardMaterial color={COLORS.WINDOW} roughness={0.1} metalness={0.9} />
      </mesh>
      <mesh position={[0, 0.9, 1.8]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[2.4, 0.2, 0.6]} />
        <meshStandardMaterial color={0x111111} />
      </mesh>
      <pointLight position={[1.1, 0.2, -1.9]} intensity={2} distance={10} />
      <pointLight position={[-1.1, 0.2, -1.9]} intensity={2} distance={10} />
      <mesh ref={wheelFLRef} position={[1.2, 0.1, -1.2]}>
        <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
        <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
      </mesh>
      <mesh ref={wheelFRRef} position={[-1.2, 0.1, -1.2]}>
        <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
        <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
      </mesh>
      <mesh ref={wheelRLRef} position={[1.2, 0.1, 1.2]}>
        <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
        <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
      </mesh>
      <mesh ref={wheelRRRef} position={[-1.2, 0.1, 1.2]}>
        <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
        <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
      </mesh>
    </group>
  );
}
