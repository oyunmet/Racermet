import * as THREE from 'three';
import { Component, Suspense, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { CAR, COLORS } from '../config';
import { VehicleModel } from '../models/catalog';

export interface DriveState {
  speed: number;
  steer: number;
}

const WHEEL_RADIUS = 0.35;

class ModelBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

interface CarProps {
  driveRef: React.MutableRefObject<DriveState>;
  color?: number;
  model?: VehicleModel;
  accessories?: string[];
}

interface ProceduralCarProps {
  driveRef: React.MutableRefObject<DriveState>;
  color: number;
  accessories: string[];
}

function ProceduralCar({ driveRef, color, accessories }: ProceduralCarProps) {
  const wheelFLRef = useRef<THREE.Group>(null!);
  const wheelFRRef = useRef<THREE.Group>(null!);
  const wheelRLRef = useRef<THREE.Group>(null!);
  const wheelRRRef = useRef<THREE.Group>(null!);
  const wheelAngleRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Number.isFinite(delta) ? delta : 0;
    const speed = Number.isFinite(driveRef.current.speed) ? driveRef.current.speed : 0;
    const steer = Number.isFinite(driveRef.current.steer) ? driveRef.current.steer : 0;

    wheelAngleRef.current += (speed * dt) / WHEEL_RADIUS;

    if (wheelFLRef.current) {
      wheelFLRef.current.rotation.y = steer;
      wheelFLRef.current.rotation.x = wheelAngleRef.current;
    }
    if (wheelFRRef.current) {
      wheelFRRef.current.rotation.y = steer;
      wheelFRRef.current.rotation.x = wheelAngleRef.current;
    }
    if (wheelRLRef.current) {
      wheelRLRef.current.rotation.x = wheelAngleRef.current;
    }
    if (wheelRRRef.current) {
      wheelRRRef.current.rotation.x = wheelAngleRef.current;
    }
  });

  return (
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
          <meshStandardMaterial color={accessories.includes('rims') ? 0xf5c64c : 0x888888} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>
      <group ref={wheelFRRef} position={[-1.2, 0.1, -1.2]}>
        <mesh>
          <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
          <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.48, 16]} />
          <meshStandardMaterial color={accessories.includes('rims') ? 0xf5c64c : 0x888888} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>
      <group ref={wheelRLRef} position={[1.2, 0.1, 1.2]}>
        <mesh>
          <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
          <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.48, 16]} />
          <meshStandardMaterial color={accessories.includes('rims') ? 0xf5c64c : 0x888888} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>
      <group ref={wheelRRRef} position={[-1.2, 0.1, 1.2]}>
        <mesh>
          <cylinderGeometry args={[0.35, 0.35, 0.5, 16]} />
          <meshStandardMaterial color={COLORS.WHEEL} roughness={0.8} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.48, 16]} />
          <meshStandardMaterial color={accessories.includes('rims') ? 0xf5c64c : 0x888888} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>
    </>
  );
}

interface GltfCarProps { model: VehicleModel; }

function GltfCar({ model }: GltfCarProps) {
  const gltf = useGLTF(model.path);

  const scene = useMemo(() => {
    if (!gltf.scene) return null;
    try {
      const cloned = gltf.scene.clone();
      const bounds = new THREE.Box3().setFromObject(cloned);
      const size = bounds.getSize(new THREE.Vector3());
      const length = Number.isFinite(size.z) && size.z > 0.001 ? size.z : 1;
      cloned.scale.multiplyScalar(CAR.MODEL_LENGTH / length);
      cloned.updateMatrixWorld();

      const scaledBounds = new THREE.Box3().setFromObject(cloned);
      const center = scaledBounds.getCenter(new THREE.Vector3());
      cloned.position.x -= center.x;
      cloned.position.z -= center.z;
      cloned.position.y -= scaledBounds.min.y;

      cloned.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });
      return cloned;
    } catch (err) {
      console.error('GLB işleme hatası:', err);
      throw err;
    }
  }, [gltf.scene]);

  if (!scene) return null;
  return <primitive object={scene} />;
}

function AccessoryParts({ accessories }: { accessories: string[] }) {
  return <group>
    {accessories.includes('spoiler') ? <mesh position={[0, 0.8, 1.8]} rotation={[-0.3, 0, 0]}>
      <boxGeometry args={[2.4, 0.2, 0.6]} />
      <meshStandardMaterial color="#15191b" metalness={0.8} roughness={0.2} />
    </mesh> : null}
    {accessories.includes('neon') ? <pointLight position={[0, -0.15, 0]} color="#40d8e1" intensity={2.2} distance={7} /> : null}
    {accessories.includes('rims') ? [-1, 1].flatMap((side) => [-1, 1].map((front) => (
      <mesh key={`${side}-${front}`} position={[side * 1.23, 0.3, front * 1.2]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.2, 0.045, 8, 16]} />
        <meshStandardMaterial color="#f5c64c" metalness={0.9} roughness={0.2} />
      </mesh>
    ))) : null}
  </group>;
}

export function Car({ driveRef, color = COLORS.BODY, model, accessories = [] }: CarProps) {
  if (!model) {
    return <group>
      <ProceduralCar driveRef={driveRef} color={color} accessories={accessories} />
      <AccessoryParts accessories={accessories} />
    </group>;
  }

  const fallback = (
    <ProceduralCar driveRef={driveRef} color={color} accessories={accessories} />
  );

  return (
    <group>
      <ModelBoundary key={model.path} fallback={fallback}>
        <Suspense fallback={fallback}>
          <GltfCar model={model} />
        </Suspense>
      </ModelBoundary>
      <AccessoryParts accessories={accessories} />
    </group>
  );
}
