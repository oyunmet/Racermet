import { Canvas, useFrame, useThree } from "@react-three/fiber/native";
import { Suspense, useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import * as THREE from "three";
import { SURFACE_PROFILES, TEST_TRACK_SURFACE_ZONES } from "../constants/vehiclePhysics";
import type { DriveSceneProps } from "./driveSceneTypes";
import { getTestTrackSurface, stepVehicleMotion } from "./physics/arcadePhysics";
import {
  getSteeringInput,
  RAMP_Z_POSITIONS,
  VEHICLE_FIXED_STEP_SECONDS,
} from "./vehicleMotion";

const ROAD_LENGTH = 12_000;

function makeVehicleBody(): THREE.BufferGeometry {
  const sections = [
    { z: -1.85, width: 0.72, roof: 0.45, shoulder: 0.38 },
    { z: -1.45, width: 0.86, roof: 0.59, shoulder: 0.48 },
    { z: -0.92, width: 0.91, roof: 0.92, shoulder: 0.57 },
    { z: -0.3, width: 0.92, roof: 1.3, shoulder: 0.59 },
    { z: 0.43, width: 0.92, roof: 1.28, shoulder: 0.58 },
    { z: 1.1, width: 0.88, roof: 0.83, shoulder: 0.52 },
    { z: 1.62, width: 0.79, roof: 0.65, shoulder: 0.43 },
    { z: 1.85, width: 0.7, roof: 0.52, shoulder: 0.34 },
  ];
  const positions: number[] = [];
  const indices: number[] = [];

  for (const section of sections) {
    const { width, roof, shoulder, z } = section;
    const ring: [number, number][] = [
      [-width * 0.84, 0.17],
      [width * 0.84, 0.17],
      [width, 0.34],
      [width * 0.96, shoulder],
      [width * 0.7, roof],
      [-width * 0.7, roof],
      [-width * 0.96, shoulder],
      [-width, 0.34],
    ];
    for (const [x, y] of ring) positions.push(x, y, z);
  }

  const ringSize = 8;
  for (let section = 0; section < sections.length - 1; section += 1) {
    for (let point = 0; point < ringSize; point += 1) {
      const nextPoint = (point + 1) % ringSize;
      const a = section * ringSize + point;
      const b = section * ringSize + nextPoint;
      const c = (section + 1) * ringSize + nextPoint;
      const d = (section + 1) * ringSize + point;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function Wheel({
  x,
  z,
  front,
  motionRef,
  controlsRef,
}: {
  x: number;
  z: number;
  front: boolean;
  motionRef: DriveSceneProps["motionRef"];
  controlsRef: DriveSceneProps["controlsRef"];
}) {
  const steeringPivot = useRef<THREE.Group>(null);
  const wheel = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (steeringPivot.current && front) {
      steeringPivot.current.rotation.y = getSteeringInput(controlsRef.current) * 0.34;
    }
    if (wheel.current) {
      wheel.current.rotation.x -= (motionRef.current.speedMps * delta) / 0.36;
    }
  });

  return (
    <group ref={steeringPivot} position={[x, 0.36, z]}>
      <mesh ref={wheel} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.36, 0.36, 0.23, 20]} />
        <meshStandardMaterial color="#11151B" roughness={0.88} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[x > 0 ? 0.12 : -0.12, 0, 0]}>
        <cylinderGeometry args={[0.205, 0.205, 0.025, 16]} />
        <meshStandardMaterial color="#A9B4C2" metalness={0.85} roughness={0.27} />
      </mesh>
      <mesh position={[0, 0, -0.015]}>
        <cylinderGeometry args={[0.075, 0.075, 0.035, 12]} />
        <meshStandardMaterial color="#D8AA55" metalness={0.72} roughness={0.3} />
      </mesh>
    </group>
  );
}

function TulparPrototype({ motionRef, controlsRef }: DriveSceneProps) {
  const car = useRef<THREE.Group>(null);
  const bodyGeometry = useMemo(makeVehicleBody, []);

  useFrame((_, delta) => {
    let remaining = Math.min(delta, 0.12);
    while (remaining > 0) {
      const step = Math.min(remaining, VEHICLE_FIXED_STEP_SECONDS);
      stepVehicleMotion(motionRef.current, controlsRef.current, step);
      remaining -= step;
    }

    const motion = motionRef.current;
    if (car.current) {
      car.current.position.set(
        motion.x,
        motion.height + motion.suspensionOffset,
        motion.z,
      );
      car.current.rotation.y = motion.heading;
      car.current.rotation.z =
        -getSteeringInput(controlsRef.current) * 0.055 -
        motion.lateralSpeedMps * 0.006 +
        motion.bodyRoll;
      car.current.rotation.x =
        motion.bodyPitch + (motion.airborne ? -motion.verticalSpeed * 0.014 : 0);
    }
  });

  return (
    <group ref={car}>
      <mesh geometry={bodyGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#C93235"
          metalness={0.64}
          roughness={0.25}
          clearcoat={0.95}
          clearcoatRoughness={0.18}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0.21, 0]} castShadow>
        <boxGeometry args={[1.62, 0.22, 3.45]} />
        <meshStandardMaterial color="#8E2028" metalness={0.45} roughness={0.34} />
      </mesh>
      <mesh position={[0, 1.28, 0.04]} castShadow>
        <boxGeometry args={[1.12, 0.13, 0.92]} />
        <meshPhysicalMaterial color="#92252B" metalness={0.52} roughness={0.25} clearcoat={0.8} />
      </mesh>
      <mesh position={[0, 0.94, -0.79]} rotation={[0.48, 0, 0]}>
        <boxGeometry args={[1.02, 0.5, 0.065]} />
        <meshPhysicalMaterial color="#79AAB4" metalness={0.2} roughness={0.14} transparent opacity={0.76} />
      </mesh>
      <mesh position={[0, 0.94, 0.84]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[0.98, 0.43, 0.06]} />
        <meshPhysicalMaterial color="#6E9BA6" metalness={0.2} roughness={0.15} transparent opacity={0.72} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.77, 0.91, 0.02]} rotation={[0, 0, side * 0.12]}>
            <boxGeometry args={[0.06, 0.39, 0.7]} />
            <meshPhysicalMaterial color="#46727D" roughness={0.2} transparent opacity={0.8} />
          </mesh>
          <Wheel
            x={side * 0.78}
            z={-1.12}
            front
            motionRef={motionRef}
            controlsRef={controlsRef}
          />
          <Wheel
            x={side * 0.78}
            z={1.12}
            front={false}
            motionRef={motionRef}
            controlsRef={controlsRef}
          />
          <mesh position={[side * 0.52, 0.43, -1.72]}>
            <boxGeometry args={[0.42, 0.13, 0.08]} />
            <meshStandardMaterial
              color="#FFF0C9"
              emissive="#F3D994"
              emissiveIntensity={1.2}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[side * 0.54, 0.43, 1.72]}>
            <boxGeometry args={[0.4, 0.12, 0.08]} />
            <meshStandardMaterial color="#E74A42" emissive="#D52329" emissiveIntensity={0.75} />
          </mesh>
          <mesh position={[side * 0.99, 0.82, -0.56]} rotation={[0, 0, side * 0.18]}>
            <boxGeometry args={[0.28, 0.09, 0.2]} />
            <meshStandardMaterial color="#D8AA55" metalness={0.62} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.28, -1.89]}>
        <boxGeometry args={[1.45, 0.17, 0.16]} />
        <meshStandardMaterial color="#D8AA55" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.94, 1.47]}>
        <boxGeometry args={[1.4, 0.06, 0.12]} />
        <meshStandardMaterial color="#232A35" metalness={0.52} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.03, 1.47]}>
        <boxGeometry args={[1.58, 0.09, 0.2]} />
        <meshStandardMaterial color="#C93235" metalness={0.56} roughness={0.28} />
      </mesh>
    </group>
  );
}

function TestRoad({ motionRef }: Pick<DriveSceneProps, "motionRef">) {
  const road = useRef<THREE.Mesh>(null);
  const laneMarks = useMemo(() => Array.from({ length: 360 }, (_, index) => -18 - index * 32), []);

  useFrame(() => {
    if (road.current) {
      road.current.position.z = motionRef.current.z - ROAD_LENGTH / 2;
    }
    motionRef.current.surface = getTestTrackSurface(motionRef.current.z);
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, -ROAD_LENGTH / 2]} receiveShadow>
        <planeGeometry args={[220, ROAD_LENGTH]} />
        <meshStandardMaterial color="#111B28" roughness={0.96} />
      </mesh>
      <mesh
        ref={road}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.055, -ROAD_LENGTH / 2]}
        receiveShadow
      >
        <planeGeometry args={[15, ROAD_LENGTH]} />
        <meshStandardMaterial color="#252C36" roughness={0.88} />
      </mesh>
      {TEST_TRACK_SURFACE_ZONES.map((zone) => {
        const profile = SURFACE_PROFILES[zone.surface];
        return (
          <mesh
            key={`${zone.surface}-${zone.startZ}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.047, (zone.startZ + zone.endZ) / 2]}
          >
            <planeGeometry args={[14.8, Math.abs(zone.endZ - zone.startZ)]} />
            <meshStandardMaterial
              color={profile.color}
              roughness={zone.surface.includes("wet") ? 0.24 : 0.84}
              metalness={zone.surface.includes("wet") ? 0.22 : 0.03}
            />
          </mesh>
        );
      })}
      {RAMP_Z_POSITIONS.map((z) => (
        <mesh key={z} position={[0, 0.15, z]} rotation={[0.16, 0, 0]} castShadow>
          <boxGeometry args={[8, 0.3, 7]} />
          <meshStandardMaterial color="#46505B" metalness={0.25} roughness={0.48} />
        </mesh>
      ))}
      {[-7.2, 7.2].map((x) => (
        <mesh key={x} position={[x, 0.005, -ROAD_LENGTH / 2]}>
          <boxGeometry args={[0.18, 0.035, ROAD_LENGTH]} />
          <meshStandardMaterial color="#D8AA55" emissive="#4E3E20" emissiveIntensity={0.18} />
        </mesh>
      ))}
      {laneMarks.map((z) => (
        <mesh key={z} position={[0, 0.012, z]}>
          <boxGeometry args={[0.12, 0.026, 13]} />
          <meshStandardMaterial color="#D5D6D0" emissive="#67635A" emissiveIntensity={0.12} />
        </mesh>
      ))}
      {Array.from({ length: 70 }, (_, index) => {
        const z = -35 - index * 165;
        const height = 2.4 + (index % 4) * 0.45;
        return (
          <group key={index}>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * (11 + (index % 3) * 2), 0, z]}>
                <mesh position={[0, height / 2, 0]} castShadow>
                  <boxGeometry args={[0.28, height, 0.28]} />
                  <meshStandardMaterial color={index % 2 ? "#243448" : "#342C27"} roughness={0.8} />
                </mesh>
                <mesh position={[0, height + 0.22, 0]}>
                  <sphereGeometry args={[0.3, 8, 6]} />
                  <meshStandardMaterial
                    color={index % 3 ? "#274B43" : "#665333"}
                    emissive={index % 3 ? "#163125" : "#2A2110"}
                    emissiveIntensity={0.25}
                  />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function FollowCamera({ motionRef, cameraMode }: Pick<DriveSceneProps, "motionRef" | "cameraMode">) {
  const { camera } = useThree();
  const desiredPosition = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const { x, z, heading } = motionRef.current;
    const isHood = cameraMode === "hood";
    const distance = cameraMode === "wide" ? 13 : 8.4;
    const height = cameraMode === "wide" ? 6.4 : 3.5;
    const localZ = isHood ? -0.2 : distance;
    const localY = isHood ? 1.55 : height;
    const offsetX = -Math.sin(heading) * localZ;
    const offsetZ = Math.cos(heading) * localZ;
    desiredPosition.set(x + offsetX, localY, z + offsetZ);
    target.set(
      x - Math.sin(heading) * (isHood ? 11 : 5.5),
      isHood ? 1.38 : 0.72,
      z - Math.cos(heading) * (isHood ? 11 : 5.5),
    );
    camera.position.lerp(desiredPosition, 1 - Math.exp(-delta * 5.5));
    camera.lookAt(target);
  });

  return null;
}

function SceneContents(props: DriveSceneProps) {
  return (
    <>
      <color attach="background" args={["#111B2B"]} />
      <fog attach="fog" args={["#111B2B", 70, 260]} />
      <ambientLight intensity={1.05} />
      <hemisphereLight args={["#A7C4E2", "#20261F", 1.1]} />
      <directionalLight color="#F5D7A1" intensity={2.1} position={[-8, 14, 7]} />
      <TestRoad motionRef={props.motionRef} />
      <TulparPrototype {...props} />
      <FollowCamera motionRef={props.motionRef} cameraMode={props.cameraMode} />
    </>
  );
}

export function DriveScene(props: DriveSceneProps) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Canvas camera={{ position: [0, 4, 9], fov: 54, near: 0.1, far: 340 }}>
        <Suspense fallback={null}>
          <SceneContents {...props} />
        </Suspense>
      </Canvas>
    </View>
  );
}
