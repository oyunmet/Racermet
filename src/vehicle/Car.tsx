import * as THREE from 'three';
import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { COLORS } from '../config';
import { VehicleModel } from '../models/catalog';

interface CarProps {
  steerAngle: number;
  wheelRotation: number;
  color?: number;
  model?: VehicleModel;
}

export function Car({ steerAngle, wheelRotation, color = COLORS.BODY, model }: CarProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const [glbScene, setGlbScene] = useState<THREE.Group | null>(null);
  const [glbError, setGlbError] = useState(false);
  const wheelMeshes = useRef<THREE.Mesh[]>([]);
  const steerMeshes = useRef<THREE.Mesh[]>([]);

  const wheelFLRef = useRef<THREE.Group>(null!);
  const wheelFRRef = useRef<THREE.Group>(null!);
  const wheelRLRef = useRef<THREE.Group>(null!);
  const wheelRRRef = useRef<THREE.Group>(null!);

  const gltf = useGLTF(model ? model.path : '/models/car.glb');

  useEffect(() => {
    if (!gltf.scene) return;
    try {
      const scene = gltf.scene.clone();
      const box = new THREE.Box3().setFromObject(scene);
      const size = new THREE.Vector3();
      box.getSize(size);

      const targetLength = 4.2;
      const s = targetLength / size.z;
      scene.scale.set(s, s, s);
      scene.updateMatrixWorld();

      const box2 = new THREE.Box3().setFromObject(scene);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      scene.position.sub(center);

      const box3 = new THREE.Box3().setFromObject(scene);
      scene.position.y = -box3.min.y;

      scene.traverse((child) => {
        if (child.isMesh) {
          const name = child.name.toLowerCase();
          if (
            name.includes('wheel') ||
            name.includes('tyre') ||
            name.includes('tire') ||
            name.includes('jant')
          ) {
            wheelMeshes.current.push(child);
          }
          if (name.includes('front') || name.includes('steer') || name.includes('ön')) {
            steerMeshes.current.push(child);
          }
        }
      });

      setGlbScene(scene);
      setGlbError(false);
    } catch (err) {
      console.error('GLB işleme hatası:', err);
      setGlbError(true);
    }
  }, [gltf.scene]);

  useFrame(() => {
    const steer = Number.isFinite(steerAngle) ? steerAngle : 0;
    const rot = Number.isFinite(wheelRotation) ? wheelRotation : 0;

    if (glbScene) {
      wheelMeshes.current.forEach((m) => {
        m.rotation.x += rot;
      });
      steerMeshes.current.forEach((m) => {
        m.rotation.y = steer;
      });
    } else {
      if (wheelFLRef.current) wheelFLRef.current.rotation.y = steer;
      if (wheelFRRef.current) wheelFRRef.current.rotation.y = steer;
      if (wheelRLRef.current) wheelRLRef.current.rotation.x += rot;
      if (wheelRRRef.current) wheelRRRef.current.rotation.x += rot;
    }
  });

  return (
    <group ref={groupRef}>
      {glbScene && !glbError ? (
        <primitive object={glbScene} />
      ) : (
        <>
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
        </>
      )}
    </group>
  );
}
