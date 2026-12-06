import * as THREE from 'three';
import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { COLORS } from '../config';
import { VehicleModel } from '../models/catalog';
import { applyColormap, loadColormap } from '../models/colormap';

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
}

interface ProceduralCarProps {
  driveRef: React.MutableRefObject<DriveState>;
  color: number;
}

function ProceduralCar({ driveRef, color }: ProceduralCarProps) {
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
  );
}

const WHEEL_NAMES = {
  frontLeft: 'wheel-front-left',
  frontRight: 'wheel-front-right',
  backLeft: 'wheel-back-left',
  backRight: 'wheel-back-right',
} as const;

interface GltfCarProps {
  model: VehicleModel;
  driveRef: React.MutableRefObject<DriveState>;
}

function GltfCar({ model, driveRef }: GltfCarProps) {
  const gltf = useGLTF(model.path);
  const [colormap, setColormap] = useState<THREE.Texture | null>(null);
  const wheelsRef = useRef<THREE.Object3D[]>([]);
  const frontWheelsRef = useRef<THREE.Object3D[]>([]);
  const wheelAngleRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    loadColormap().then((texture) => {
      if (!cancelled) setColormap(texture);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const scene = useMemo(() => {
    if (!gltf.scene) return null;
    try {
      const cloned = gltf.scene.clone();
      const box = new THREE.Box3().setFromObject(cloned);
      const size = new THREE.Vector3();
      box.getSize(size);

      const targetLength = 4.2;
      const s = size.z > 0 ? targetLength / size.z : 1;
      cloned.scale.set(s, s, s);
      cloned.updateMatrixWorld();

      const box2 = new THREE.Box3().setFromObject(cloned);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      cloned.position.sub(center);

      const box3 = new THREE.Box3().setFromObject(cloned);
      cloned.position.y = -box3.min.y;

      cloned.traverse((child: THREE.Object3D) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });

      const frontLeft = cloned.getObjectByName(WHEEL_NAMES.frontLeft);
      const frontRight = cloned.getObjectByName(WHEEL_NAMES.frontRight);
      const backLeft = cloned.getObjectByName(WHEEL_NAMES.backLeft);
      const backRight = cloned.getObjectByName(WHEEL_NAMES.backRight);

      const all = [frontLeft, frontRight, backLeft, backRight].filter(
        (o): o is THREE.Object3D => o !== undefined
      );
      wheelsRef.current = all;
      frontWheelsRef.current = [frontLeft, frontRight].filter(
        (o): o is THREE.Object3D => o !== undefined
      );
      for (const wheel of all) {
        wheel.rotation.order = 'YXZ';
      }
      if (all.length > 0) {
        console.log('wheels found', all.length);
      }

      return cloned;
    } catch (err) {
      console.error('GLB işleme hatası:', err);
      throw err;
    }
  }, [gltf.scene]);

  useEffect(() => {
    if (!scene) return;
    applyColormap(scene, colormap);
  }, [scene, colormap]);

  useFrame((_, delta) => {
    const dt = Number.isFinite(delta) ? delta : 0;
    const speed = Number.isFinite(driveRef.current.speed) ? driveRef.current.speed : 0;
    const steer = Number.isFinite(driveRef.current.steer) ? driveRef.current.steer : 0;

    wheelAngleRef.current += (speed * dt) / WHEEL_RADIUS;

    for (const wheel of wheelsRef.current) {
      wheel.rotation.x = wheelAngleRef.current;
    }
    for (const wheel of frontWheelsRef.current) {
      wheel.rotation.y = steer;
    }
  });

  if (!scene) return null;
  return <primitive object={scene} />;
}

export function Car({ driveRef, color = COLORS.BODY, model }: CarProps) {
  if (!model) {
    return (
      <ProceduralCar driveRef={driveRef} color={color} />
    );
  }

  const fallback = (
    <ProceduralCar driveRef={driveRef} color={color} />
  );

  return (
    <ModelBoundary key={model.path} fallback={fallback}>
      <Suspense fallback={fallback}>
        <GltfCar model={model} driveRef={driveRef} />
      </Suspense>
    </ModelBoundary>
  );
}
