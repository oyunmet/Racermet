import { Canvas, useFrame, useThree } from "@react-three/fiber/native";
import { Suspense, useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import * as THREE from "three";
import type { VehicleBodyStyle } from "../data/vehicles";
import type { DriveSceneProps } from "./driveSceneTypes";
import {
  AI_TIRE_MARK_CAPACITY,
  stepRaceField,
  type AiRacerState,
  type TrafficVehicleState,
} from "./ai/raceField";
import { stepVehicleMotion } from "./physics/arcadePhysics";
import { stepRaceMode } from "./modes/raceModeEngine";
import { getRegionSky, getWeather } from "./track/environment";
import { sampleTrackAtDistance, type SplineTrack } from "./track/splineTrack";
import {
  createPitLaneGeometry,
  createPitLaneMarkingGeometry,
  createTerrainHeightfieldGeometry,
  createTrackRunoffGeometry,
  isPitLaneMergeDistance,
} from "./track/courseGeometry";
import {
  createBillboardAnchors,
  createDistanceBoardAnchors,
  createSpectatorPlacements,
} from "./track/tracksideLayout";
import { createRampGeometry } from "./track/rampGeometry";
import { createPixelTextGeometry } from "./track/textGeometry";
import { createRaceNumberGeometry } from "./track/numberGeometry";
import { TracksideDetails } from "./track/TracksideDetails";
import { SpeedLines } from "./SpeedLines";
import {
  getVehicleForwardVector,
  getVehicleModelYaw,
  getVehicleRightVector,
  getSteeringAngle,
  VEHICLE_FIXED_STEP_SECONDS,
} from "./vehicleMotion";
import {
  advanceAdaptiveQuality,
  createAdaptiveQualityState,
  GRAPHICS_QUALITY_PRESETS,
  type GraphicsQualityTier,
} from "./performanceQuality";

function createGableRoofGeometry() {
  const leftFront: [number, number, number] = [-0.5, -0.5, -0.5];
  const leftRear: [number, number, number] = [-0.5, -0.5, 0.5];
  const ridgeFront: [number, number, number] = [0, 0.5, -0.5];
  const ridgeRear: [number, number, number] = [0, 0.5, 0.5];
  const rightFront: [number, number, number] = [0.5, -0.5, -0.5];
  const rightRear: [number, number, number] = [0.5, -0.5, 0.5];
  const faces = [
    [leftFront, leftRear, ridgeRear],
    [leftFront, ridgeRear, ridgeFront],
    [rightFront, ridgeFront, ridgeRear],
    [rightFront, ridgeRear, rightRear],
    [leftFront, ridgeFront, rightFront],
    [leftRear, rightRear, ridgeRear],
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(faces.flatMap((face) => face.flat()), 3),
  );
  geometry.computeVertexNormals();
  return geometry;
}

const houseRoofGeometry = createGableRoofGeometry();

function createRoadRibbonGeometry(
  track: SplineTrack,
  innerOffset: number,
  outerOffset: number,
  y: number,
  striped = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const red = new THREE.Color("#B93639");
  const ivory = new THREE.Color("#E5D7B8");

  for (let index = 0; index < track.samples.length; index += 1) {
    const point = track.samples[index];
    if (point === undefined) {
      throw new Error(`Track sample ${index} is missing while building road geometry.`);
    }
    for (const [side, offset] of [innerOffset, outerOffset].entries()) {
      positions.push(
        point.x + point.normalX * offset,
        point.elevation + y,
        point.z + point.normalZ * offset,
      );
      uvs.push(side, point.distance / 42);
      if (striped) {
        const color = Math.floor(index / 8) % 2 === 0 ? red : ivory;
        colors.push(color.r, color.g, color.b);
      }
    }
  }

  for (let index = 0; index < track.samples.length; index += 1) {
    const next = (index + 1) % track.samples.length;
    const a = index * 2;
    const b = a + 1;
    const c = next * 2;
    const d = c + 1;
    indices.push(a, c, b, b, c, d);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  if (striped) geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createShortcutRibbonGeometry(
  track: SplineTrack,
  shortcut: SplineTrack["shortcuts"][number],
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const ribbonWidth = 1.15;
  const laneOffset = shortcut.side * (track.roadWidth / 2 - 2.2);
  const segments = Math.max(12, Math.ceil((shortcut.exitDistance - shortcut.entryDistance) / 5));

  for (let index = 0; index <= segments; index += 1) {
    const distance =
      shortcut.entryDistance +
      ((shortcut.exitDistance - shortcut.entryDistance) * index) / segments;
    const point = sampleTrackAtDistance(track, distance);
    for (const side of [-1, 1]) {
      const offset = laneOffset + side * ribbonWidth / 2;
      positions.push(
        point.x + point.normalX * offset,
        point.elevation + 0.035,
        point.z + point.normalZ * offset,
      );
    }
  }

  for (let index = 0; index < segments; index += 1) {
    const start = index * 2;
    indices.push(start, start + 2, start + 1, start + 1, start + 2, start + 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createFivePointStarGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  for (let point = 0; point < 10; point += 1) {
    const angle = -Math.PI / 2 + point * Math.PI / 5;
    const radius = point % 2 === 0 ? 0.23 : 0.1;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function createBarrierGeometry(track: SplineTrack, side: -1 | 1): THREE.BufferGeometry {
  const roadHalfWidth = track.roadWidth / 2;
  const innerOffset = side * (roadHalfWidth + 3.05);
  const outerOffset = side * (roadHalfWidth + 3.5);
  const bottomY = 0.025;
  const topY = 1.025;
  const positions: number[] = [];
  const indices: number[] = [];

  for (const point of track.samples) {
    positions.push(
      point.x + point.normalX * innerOffset, point.elevation + bottomY, point.z + point.normalZ * innerOffset,
      point.x + point.normalX * outerOffset, point.elevation + bottomY, point.z + point.normalZ * outerOffset,
      point.x + point.normalX * innerOffset, point.elevation + topY, point.z + point.normalZ * innerOffset,
      point.x + point.normalX * outerOffset, point.elevation + topY, point.z + point.normalZ * outerOffset,
    );
  }

  for (let index = 0; index < track.samples.length; index += 1) {
    const next = (index + 1) % track.samples.length;
    if (
      track.pitLane?.side === side &&
      isPitLaneMergeDistance(track, side, track.samples[index]?.distance ?? 0)
    ) continue;
    const a = index * 4;
    const b = next * 4;
    indices.push(
      a, a + 2, b, a + 2, b + 2, b,
      a + 1, b + 1, a + 3, a + 3, b + 1, b + 3,
      a + 2, a + 3, b + 2, a + 3, b + 3, b + 2,
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeVehicleBody(style: VehicleBodyStyle): THREE.BufferGeometry {
  const baseSections = [
    { z: -1.9, width: 0.64, roof: 0.43, shoulder: 0.34 },
    { z: -1.64, width: 0.77, roof: 0.5, shoulder: 0.42 },
    { z: -1.28, width: 0.87, roof: 0.61, shoulder: 0.51 },
    { z: -0.88, width: 0.91, roof: 0.92, shoulder: 0.57 },
    { z: -0.35, width: 0.93, roof: 1.3, shoulder: 0.6 },
    { z: 0.36, width: 0.92, roof: 1.28, shoulder: 0.59 },
    { z: 0.88, width: 0.9, roof: 1.02, shoulder: 0.55 },
    { z: 1.22, width: 0.86, roof: 0.78, shoulder: 0.5 },
    { z: 1.62, width: 0.79, roof: 0.65, shoulder: 0.43 },
    { z: 1.9, width: 0.68, roof: 0.5, shoulder: 0.33 },
  ];
  const widthFactor =
    style === "muscle" ? 1.1 : style === "rally" ? 1.06 : style === "hyper" ? 0.94 : 1;
  const roofFactor = style === "rally" ? 1.05 : style === "hyper" ? 0.9 : 1;
  const sections = baseSections.map((section) => ({
    ...section,
    width: section.width * widthFactor,
    roof: section.roof * roofFactor,
    shoulder: style === "muscle" ? section.shoulder * 1.08 : section.shoulder,
  }));
  const positions: number[] = [];
  const indices: number[] = [];

  for (const section of sections) {
    const { width, roof, shoulder, z } = section;
    const ring: [number, number][] = [
      [-width * 0.78, 0.16],
      [width * 0.78, 0.16],
      [width, 0.34],
      [width * 0.96, shoulder],
      [width * 0.82, shoulder + (roof - shoulder) * 0.36],
      [width * 0.7, roof],
      [width * 0.34, roof + 0.035],
      [-width * 0.34, roof + 0.035],
      [-width * 0.7, roof],
      [-width * 0.82, shoulder + (roof - shoulder) * 0.36],
      [-width * 0.96, shoulder],
      [-width, 0.34],
    ];
    for (const [x, y] of ring) positions.push(x, y, z);
  }

  const ringSize = 12;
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
  const wheel = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (steeringPivot.current && front) {
      steeringPivot.current.rotation.y = getSteeringAngle(
        motionRef.current.speedMps,
        motionRef.current.steeringInput,
      );
    }
    if (wheel.current) {
      const direction = motionRef.current.reverse ? -1 : 1;
      wheel.current.rotation.x -=
        (motionRef.current.speedMps * direction * delta) / 0.36;
    }
  });

  return (
    <group ref={steeringPivot} position={[x, 0.36, z]}>
      <group ref={wheel}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.23, 24]} />
          <meshStandardMaterial color="#11151B" roughness={0.88} />
        </mesh>
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          position={[x > 0 ? 0.13 : -0.13, 0, 0]}
        >
          <cylinderGeometry args={[0.205, 0.205, 0.035, 20]} />
          <meshStandardMaterial color="#A9B4C2" metalness={0.85} roughness={0.27} />
        </mesh>
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          position={[x > 0 ? 0.153 : -0.153, 0, 0]}
        >
          <cylinderGeometry args={[0.074, 0.074, 0.04, 14]} />
          <meshStandardMaterial color="#D8AA55" metalness={0.72} roughness={0.3} />
        </mesh>
        {Array.from({ length: 5 }, (_, index) => (
          <mesh
            key={index}
            position={[x > 0 ? 0.153 : -0.153, 0, 0]}
            rotation={[index * ((Math.PI * 2) / 5), 0, 0]}
          >
            <boxGeometry args={[0.035, 0.04, 0.21]} />
            <meshStandardMaterial color="#D4DCE0" metalness={0.82} roughness={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function TulparPrototype(props: DriveSceneProps) {
  const { motionRef, controlsRef, raceFieldRef, track, vehicle } = props;
  const car = useRef<THREE.Group>(null);
  const brakeLightMeshes = useRef<Array<THREE.Mesh | null>>([]);
  const simulationAccumulator = useRef(0);
  const bodyGeometry = useMemo(() => makeVehicleBody(vehicle.bodyStyle), [vehicle.bodyStyle]);
  const bodyScale: [number, number, number] =
    vehicle.bodyStyle === "rally"
      ? [1.08, 1.08, 1.06]
      : vehicle.bodyStyle === "muscle"
        ? [1.05, 0.96, 1.12]
        : vehicle.bodyStyle === "hyper"
          ? [1, 0.94, 1.05]
          : [1, 1, 1];

  useFrame((_, delta) => {
    if (!props.raceActive) {
      simulationAccumulator.current = 0;
    } else {
      simulationAccumulator.current += Math.min(delta, 0.12);
      while (simulationAccumulator.current >= VEHICLE_FIXED_STEP_SECONDS) {
        stepVehicleMotion(
          motionRef.current,
          controlsRef.current,
          VEHICLE_FIXED_STEP_SECONDS,
          track,
          props.conditions.weather,
        );
        stepRaceField(
          raceFieldRef.current,
          track,
          motionRef.current,
          VEHICLE_FIXED_STEP_SECONDS,
          controlsRef.current,
        );
        stepRaceMode(
          props.modeRuntimeRef.current,
          track,
          motionRef.current,
          raceFieldRef.current,
          VEHICLE_FIXED_STEP_SECONDS,
        );
        simulationAccumulator.current -= VEHICLE_FIXED_STEP_SECONDS;
      }
    }

    const motion = motionRef.current;
    const brakeLightsOn = controlsRef.current.brake && !controlsRef.current.throttle;
    for (const mesh of brakeLightMeshes.current) {
      if (!mesh) continue;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (
          material instanceof THREE.MeshStandardMaterial ||
          material instanceof THREE.MeshPhysicalMaterial
        ) {
          material.emissiveIntensity = brakeLightsOn ? 2.4 : 0.28;
        }
      }
    }
    if (car.current) {
      car.current.position.set(
        motion.x,
        motion.trackElevation + motion.height,
        motion.z,
      );
      car.current.rotation.y = getVehicleModelYaw(motion.heading);
      car.current.rotation.z = motion.airborne
        ? -motion.steeringInput * 0.055 -
          motion.lateralSpeedMps * 0.006 +
          motion.bodyRoll
        : 0;
      car.current.rotation.x =
        motion.trackPitchRadians +
        (motion.airborne
          ? motion.bodyPitch + motion.verticalSpeed * 0.014
          : 0);
    }
  });

  return (
    <group ref={car} scale={bodyScale}>
      <mesh geometry={bodyGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={vehicle.color}
          metalness={0.64}
          roughness={0.25}
          clearcoat={0.95}
          clearcoatRoughness={0.18}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0.21, 0]} castShadow>
        <boxGeometry args={[1.62, 0.22, 3.45]} />
        <meshStandardMaterial color={vehicle.secondaryColor} metalness={0.45} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.36, -1.91]}>
        <boxGeometry args={[1.08, 0.22, 0.075]} />
        <meshStandardMaterial color="#141A21" metalness={0.32} roughness={0.62} />
      </mesh>
      {[-0.32, -0.16, 0, 0.16, 0.32].map((x) => (
        <mesh key={x} position={[x, 0.36, -1.955]}>
          <boxGeometry args={[0.035, 0.17, 0.018]} />
          <meshStandardMaterial color="#8A969E" metalness={0.76} roughness={0.34} />
        </mesh>
      ))}
      <mesh position={[0, 0.19, -1.94]}>
        <boxGeometry args={[1.62, 0.075, 0.24]} />
        <meshStandardMaterial color="#202731" metalness={0.66} roughness={0.35} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={`body-detail-${side}`}>
          <mesh position={[side * 0.92, 0.56, 0.02]}>
            <boxGeometry args={[0.025, 0.3, 1.06]} />
            <meshStandardMaterial color="#26303A" metalness={0.58} roughness={0.42} />
          </mesh>
          <mesh position={[side * 0.92, 0.28, 0.05]}>
            <boxGeometry args={[0.12, 0.14, 1.85]} />
            <meshStandardMaterial color="#252D37" metalness={0.55} roughness={0.38} />
          </mesh>
          <mesh position={[side * 0.36, 0.53, -1.2]}>
            <boxGeometry args={[0.07, 0.035, 0.46]} />
            <meshStandardMaterial color="#252D37" metalness={0.68} roughness={0.32} />
          </mesh>
          <mesh position={[side * 0.43, 0.29, 1.98]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.18, 12]} />
            <meshStandardMaterial color="#89949B" metalness={0.88} roughness={0.24} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.28, 0.04]} castShadow>
        <boxGeometry args={[1.12, 0.13, 0.92]} />
        <meshPhysicalMaterial
          color={vehicle.secondaryColor}
          metalness={0.52}
          roughness={0.25}
          clearcoat={0.8}
        />
      </mesh>
      {vehicle.bodyStyle === "muscle" && (
        <mesh position={[0, 0.72, -0.42]}>
          <boxGeometry args={[0.42, 0.14, 0.68]} />
          <meshStandardMaterial color="#171D25" metalness={0.3} roughness={0.38} />
        </mesh>
      )}
      {vehicle.bodyStyle === "rally" && (
        <mesh position={[0, 1.42, -0.54]}>
          <boxGeometry args={[1.18, 0.09, 0.13]} />
          <meshStandardMaterial
            color={vehicle.secondaryColor}
            emissive="#E7D6A6"
            emissiveIntensity={0.3}
          />
        </mesh>
      )}
      {vehicle.bodyStyle === "hyper" && (
        <mesh position={[0, 0.56, 0.02]}>
          <boxGeometry args={[0.05, 0.1, 2.8]} />
          <meshStandardMaterial color={vehicle.secondaryColor} metalness={0.65} roughness={0.28} />
        </mesh>
      )}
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
          <mesh
            ref={(mesh) => {
              brakeLightMeshes.current[side === -1 ? 0 : 1] = mesh;
            }}
            position={[side * 0.54, 0.43, 1.72]}
          >
            <boxGeometry args={[0.4, 0.12, 0.08]} />
            <meshStandardMaterial color="#E74A42" emissive="#D52329" emissiveIntensity={0.28} />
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
        <meshStandardMaterial color={vehicle.color} metalness={0.56} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.34, 1.87]}>
        <boxGeometry args={[1.5, 0.16, 0.18]} />
        <meshStandardMaterial color="#202731" metalness={0.68} roughness={0.36} />
      </mesh>
      <NativeNitroFlame motionRef={motionRef} />
    </group>
  );
}

function NativeNitroFlame({
  motionRef,
}: Pick<DriveSceneProps, "motionRef">) {
  const flame = useRef<THREE.Group>(null);
  const clock = useRef(0);

  useFrame((_, delta) => {
    if (!flame.current) return;
    const active = motionRef.current.nitroActive;
    flame.current.visible = active;
    if (!active) return;
    clock.current += delta * 24;
    flame.current.scale.set(1, 1, 0.86 + Math.sin(clock.current) * 0.14);
  });

  return (
    <group ref={flame} position={[0, 0.32, 1.92]} visible={false}>
      {[-0.42, 0.42].map((side) => (
        <group key={side} position={[side, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.17, 0.95, 8]} />
            <meshBasicMaterial
              color="#FF7A32"
              transparent
              opacity={0.78}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.075, 0.63, 7]} />
            <meshBasicMaterial
              color="#BDF8FF"
              transparent
              opacity={0.94}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

type EffectParticle = {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  lifetime: number;
  kind: "smoke" | "nitro" | "spark";
};

const EFFECT_PARTICLE_COUNT = 40;
const TIRE_MARK_COUNT = 320;

type TireMark = {
  x: number;
  z: number;
  elevation: number;
  heading: number;
  visible: boolean;
};

function VehicleEffects({ motionRef }: Pick<DriveSceneProps, "motionRef">) {
  const particlesRef = useRef<THREE.InstancedMesh>(null);
  const tireMarksRef = useRef<THREE.InstancedMesh>(null);
  const particles = useMemo<EffectParticle[]>(
    () =>
      Array.from({ length: EFFECT_PARTICLE_COUNT }, () => ({
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        life: 0,
        lifetime: 1,
        kind: "smoke",
      })),
    [],
  );
  const object = useMemo(() => new THREE.Object3D(), []);
  const smokeColor = useMemo(() => new THREE.Color("#B7C0C5"), []);
  const nitroColor = useMemo(() => new THREE.Color("#FF9B32"), []);
  const sparkColor = useMemo(() => new THREE.Color("#FFE09A"), []);
  const particleColor = useMemo(() => new THREE.Color(), []);
  const cursor = useRef(0);
  const tireMarkCursor = useRef(0);
  const tireMarkTimer = useRef(0);
  const tireMarks = useMemo<TireMark[]>(
    () => Array.from(
      { length: TIRE_MARK_COUNT },
      () => ({ x: 0, z: 0, elevation: 0, heading: 0, visible: false }),
    ),
    [],
  );
  const seed = useRef(1);
  const emitTimer = useRef(0);
  const previousDamage = useRef(motionRef.current.damage);

  useFrame((_, delta) => {
    const mesh = particlesRef.current;
    if (!mesh) return;
    const motion = motionRef.current;
    const step = Math.min(delta, 0.05);
    emitTimer.current += step;
    tireMarkTimer.current += step;
    const random = () => {
      seed.current += 1;
      const value = Math.sin(seed.current * 127.1) * 43758.5453;
      return value - Math.floor(value);
    };

    const spawn = (kind: EffectParticle["kind"], side = 0) => {
      const particle = particles[cursor.current];
      cursor.current = (cursor.current + 1) % particles.length;
      if (!particle) return;
      const forward = getVehicleForwardVector(motion.heading);
      const right = getVehicleRightVector(motion.heading);
      const rearDistance = kind === "nitro" ? 1.85 : 1.35;
      particle.kind = kind;
      particle.position.set(
        motion.x - forward.x * rearDistance + right.x * side,
        motion.trackElevation + motion.height + 0.32 + (kind === "spark" ? 0.25 : 0),
        motion.z - forward.z * rearDistance + right.z * side,
      );
      particle.lifetime = kind === "smoke" ? 0.8 : kind === "nitro" ? 0.34 : 0.5;
      particle.life = particle.lifetime;
      if (kind === "smoke") {
        particle.velocity.set((random() - 0.5) * 0.42, 0.36 + random() * 0.32, (random() - 0.5) * 0.42);
      } else if (kind === "nitro") {
        particle.velocity.set(-forward.x * (1.2 + random() * 0.7), 0.12 + random() * 0.2, -forward.z * (1.2 + random() * 0.7));
      } else {
        particle.velocity.set((random() - 0.5) * 4.2, 1 + random() * 3.2, (random() - 0.5) * 4.2);
      }
    };

    if (emitTimer.current >= 0.08) {
      emitTimer.current %= 0.08;
      if (motion.drifting) {
        spawn("smoke", -0.82);
        spawn("smoke", 0.82);
      }
      if (motion.nitroActive) spawn("nitro");
    }
    if (motion.drifting && tireMarkTimer.current >= 0.08) {
      tireMarkTimer.current %= 0.08;
      const forward = getVehicleForwardVector(motion.heading);
      const right = getVehicleRightVector(motion.heading);
      for (const side of [-1, 1] as const) {
        const mark = tireMarks[tireMarkCursor.current];
        tireMarkCursor.current = (tireMarkCursor.current + 1) % tireMarks.length;
        if (!mark) continue;
        mark.x = motion.x - forward.x * 1.18 + right.x * side * 0.78;
        mark.z = motion.z - forward.z * 1.18 + right.z * side * 0.78;
        mark.elevation = motion.trackElevation;
        mark.heading = motion.heading;
        mark.visible = true;
      }
    }

    if (motion.damage > previousDamage.current + 0.35) {
      for (let index = 0; index < 12; index += 1) spawn("spark");
    }
    previousDamage.current = motion.damage;

    for (let index = 0; index < particles.length; index += 1) {
      const particle = particles[index];
      if (!particle) continue;
      particle.life = Math.max(0, particle.life - step);
      if (particle.life > 0) {
        particle.position.addScaledVector(particle.velocity, step);
        particle.velocity.y -= particle.kind === "spark" ? 3.8 * step : 0.14 * step;
      }
      const progress = particle.life / particle.lifetime;
      const scale = particle.life > 0
        ? (particle.kind === "smoke" ? 0.08 + (1 - progress) * 0.42 : 0.12 + progress * 0.16)
        : 0;
      object.position.copy(particle.position);
      object.scale.setScalar(scale);
      object.updateMatrix();
      mesh.setMatrixAt(index, object.matrix);
      const color = particle.kind === "smoke"
        ? smokeColor
        : particle.kind === "nitro"
          ? nitroColor
          : sparkColor;
      mesh.setColorAt(index, particleColor.copy(color).multiplyScalar(0.38 + progress * 0.62));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    const markMesh = tireMarksRef.current;
    if (markMesh) {
      tireMarks.forEach((mark, index) => {
        object.position.set(mark.x, mark.elevation + 0.018, mark.z);
        object.rotation.set(0, getVehicleModelYaw(mark.heading), 0);
        object.scale.set(mark.visible ? 1 : 0, 1, 1);
        object.updateMatrix();
        markMesh.setMatrixAt(index, object.matrix);
      });
      markMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <instancedMesh ref={particlesRef} args={[undefined, undefined, EFFECT_PARTICLE_COUNT]}>
        <sphereGeometry args={[0.16, 7, 5]} />
        <meshBasicMaterial transparent opacity={0.78} />
      </instancedMesh>
      <instancedMesh ref={tireMarksRef} args={[undefined, undefined, TIRE_MARK_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.13, 0.018, 0.7]} />
        <meshStandardMaterial color="#25282A" transparent opacity={0.4} roughness={1} depthWrite={false} />
      </instancedMesh>
    </>
  );
}

type MovingTrackVehicleProps = {
  vehicle:
    | Pick<
        AiRacerState,
        | "distance"
        | "lateralOffset"
        | "color"
        | "modelId"
        | "number"
        | "speedMps"
        | "collisionPulseSeconds"
        | "skidStrength"
        | "eliminated"
      >
    | Pick<TrafficVehicleState, "distance" | "lateralOffset" | "color" | "kind">;
  track: DriveSceneProps["track"];
  motionRef: DriveSceneProps["motionRef"];
  scale?: number;
};

function MovingTrackVehicle({
  vehicle,
  track,
  motionRef,
  scale = 1,
}: MovingTrackVehicleProps) {
  const group = useRef<THREE.Group>(null);
  const detailedGroup = useRef<THREE.Group>(null);
  const lowDetailGroup = useRef<THREE.Group>(null);
  const eliminationElapsed = useRef(0);
  const isTruck = "kind" in vehicle && vehicle.kind === "truck";
  const racerNumber = "number" in vehicle ? vehicle.number : null;
  const modelId = "modelId" in vehicle ? vehicle.modelId : "";
  const isRally = modelId.includes("zirve") || modelId.includes("kervan");
  const isSupercar =
    modelId.includes("poyraz") || modelId.includes("kuzgun") || modelId.includes("formula");
  const bodyStyle: VehicleBodyStyle = isRally ? "rally" : isSupercar ? "hyper" : "coupe";
  const bodyWidth = isTruck ? 1.95 : racerNumber ? 1.48 + racerNumber * 0.025 : 1.65;
  const bodyLength = isTruck ? 4.7 : racerNumber ? 2.98 + racerNumber * 0.045 : 3.25;
  const bodyHeight = isTruck ? 1.05 : racerNumber ? 0.47 + racerNumber * 0.018 : 0.55;
  const cabinWidth = isTruck ? 1.55 : bodyWidth * (isRally ? 0.72 : isSupercar ? 0.62 : 0.68);
  const cabinHeight = isTruck ? 1.05 : isRally ? 0.52 : isSupercar ? 0.34 : 0.4;
  const cabinY = isTruck ? 1.35 : 0.9;
  const bodyGeometry = useMemo(
    () => isTruck ? null : makeVehicleBody(bodyStyle),
    [bodyStyle, isTruck],
  );
  const numberGeometry = useMemo(
    () => racerNumber === null ? null : createRaceNumberGeometry(racerNumber),
    [racerNumber],
  );
  useEffect(() => () => {
    bodyGeometry?.dispose();
    numberGeometry?.dispose();
  }, [bodyGeometry, numberGeometry]);

  useFrame((_, delta) => {
    if (!group.current) return;
    const eliminated = "eliminated" in vehicle && vehicle.eliminated;
    if (eliminated) eliminationElapsed.current += Math.max(0, delta);
    else eliminationElapsed.current = 0;
    const fade = eliminated
      ? Math.max(0, 1 - eliminationElapsed.current / 1.35)
      : 1;
    const point = sampleTrackAtDistance(track, vehicle.distance);
    group.current.position.set(
      point.x + point.normalX * vehicle.lateralOffset,
      point.elevation,
      point.z + point.normalZ * vehicle.lateralOffset,
    );
    group.current.rotation.y = getVehicleModelYaw(point.heading);
    group.current.rotation.x = point.slopeRadians;
    const player = motionRef.current;
    const dx = group.current.position.x - player.x;
    const dz = group.current.position.z - player.z;
    const farRacer = racerNumber !== null && dx * dx + dz * dz > 100 ** 2;
    group.current.visible = fade > 0;
    group.current.scale.setScalar(scale * (isTruck ? 1.18 : 1) * fade);
    if (detailedGroup.current) detailedGroup.current.visible = !farRacer && fade > 0;
    if (lowDetailGroup.current) lowDetailGroup.current.visible = farRacer && fade > 0;
  });

  return (
    <group ref={group} scale={scale * (isTruck ? 1.18 : 1)}>
      <group ref={detailedGroup}>
      {isTruck ? (
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[bodyWidth, bodyHeight, bodyLength]} />
          <meshPhysicalMaterial color={vehicle.color} metalness={0.38} roughness={0.34} clearcoat={0.56} />
        </mesh>
      ) : bodyGeometry && (
        <mesh geometry={bodyGeometry} castShadow receiveShadow scale={[bodyWidth / 1.84, 0.92, bodyLength / 3.8]}>
          <meshPhysicalMaterial
            color={vehicle.color}
            metalness={0.56}
            roughness={0.29}
            clearcoat={0.86}
            clearcoatRoughness={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      {isTruck ? (
        <mesh position={[0, cabinY, -1.35]}>
          <boxGeometry args={[cabinWidth, cabinHeight, 1.85]} />
          <meshPhysicalMaterial color="#83AAB4" roughness={0.18} metalness={0.12} transparent opacity={0.84} />
        </mesh>
      ) : (
        <>
          <mesh position={[0, 0.96, -0.72]} rotation={[0.46, 0, 0]}>
            <boxGeometry args={[cabinWidth * 0.92, cabinHeight * 0.9, 0.055]} />
            <meshPhysicalMaterial color="#78A5AF" roughness={0.15} metalness={0.16} transparent opacity={0.78} />
          </mesh>
          <mesh position={[0, 0.96, 0.74]} rotation={[-0.46, 0, 0]}>
            <boxGeometry args={[cabinWidth * 0.88, cabinHeight * 0.8, 0.05]} />
            <meshPhysicalMaterial color="#668E99" roughness={0.18} metalness={0.12} transparent opacity={0.76} />
          </mesh>
          <mesh position={[0, 1.2, 0.02]}>
            <boxGeometry args={[cabinWidth * 0.92, 0.09, 0.78]} />
            <meshPhysicalMaterial color="#26323D" metalness={0.42} roughness={0.3} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={`side-window-${side}`} position={[side * bodyWidth * 0.37, 0.99, 0.02]}>
              <boxGeometry args={[0.045, cabinHeight * 0.66, 0.68]} />
              <meshPhysicalMaterial color="#719AA3" roughness={0.18} transparent opacity={0.72} />
            </mesh>
          ))}
        </>
      )}
      {numberGeometry && (
        <mesh
          geometry={numberGeometry}
          position={[0, cabinY + cabinHeight / 2 + 0.025, -0.18]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <meshBasicMaterial color="#FFF4D8" side={THREE.DoubleSide} />
        </mesh>
      )}
      {[-1, 1].map((side) => (
        <group key={side}>
          {[-1, 1].map((axle) => (
            <group
              key={`wheel-${axle}`}
              position={[
                side * (isTruck ? 1 : 0.85),
                0.36,
                axle * (isTruck ? 1.65 : 1.25),
              ]}
            >
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[isTruck ? 0.3 : 0.33, isTruck ? 0.3 : 0.33, 0.22, 16]} />
                <meshStandardMaterial color="#11151B" roughness={0.9} />
              </mesh>
              <mesh position={[side * 0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.18, 0.18, 0.035, 16]} />
                <meshStandardMaterial color="#A9B4C2" metalness={0.82} roughness={0.27} />
              </mesh>
              <mesh position={[side * 0.143, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.065, 0.065, 0.04, 12]} />
                <meshStandardMaterial color="#D8AA55" metalness={0.76} roughness={0.26} />
              </mesh>
            </group>
          ))}
          <mesh position={[side * 0.78, 0.45, isTruck ? -2.15 : -1.57]}>
            <boxGeometry args={[0.27, 0.1, 0.06]} />
            <meshStandardMaterial color="#F4E9CB" emissive="#F1CF8D" emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[side * 0.78, 0.45, isTruck ? 2.15 : 1.57]}>
            <boxGeometry args={[0.27, 0.1, 0.06]} />
            <meshStandardMaterial color="#D23A3D" emissive="#B8232B" emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}
      </group>
      <group ref={lowDetailGroup} visible={false}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[bodyWidth, bodyHeight, bodyLength]} />
          <meshPhysicalMaterial
            color={vehicle.color}
            metalness={0.42}
            roughness={0.38}
            clearcoat={0.55}
          />
        </mesh>
        <mesh position={[0, cabinY, -0.16]}>
          <boxGeometry args={[cabinWidth, cabinHeight * 0.85, isTruck ? 1.7 : 1.2]} />
          <meshStandardMaterial color="#6C919B" roughness={0.28} />
        </mesh>
      </group>
    </group>
  );
}

function AiRacerRoadEffects(
  props: Pick<DriveSceneProps, "raceFieldRef" | "motionRef" | "track" | "raceActive">,
) {
  const markMesh = useRef<THREE.InstancedMesh>(null);
  const smokeMesh = useRef<THREE.InstancedMesh>(null);
  const impactMesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const racerCount = Math.max(1, props.raceFieldRef.current.racers.length);

  useFrame((state) => {
    const marks = markMesh.current;
    const smoke = smokeMesh.current;
    const impacts = impactMesh.current;
    if (!marks || !smoke || !impacts) return;

    props.raceFieldRef.current.racers.forEach((racer, racerIndex) => {
      const point = sampleTrackAtDistance(props.track, racer.distance);
      const carX = point.x + point.normalX * racer.lateralOffset;
      const carZ = point.z + point.normalZ * racer.lateralOffset;
      const dx = carX - props.motionRef.current.x;
      const dz = carZ - props.motionRef.current.z;
      const nearPlayer = dx * dx + dz * dz <= 100 ** 2;

      racer.skidMarks.forEach((mark, markIndex) => {
        const visible = props.raceActive && nearPlayer && mark.remainingSeconds > 0;
        const fade = visible ? Math.min(1, mark.remainingSeconds / 3.6) : 0;
        dummy.position.set(
          visible ? mark.x : 0,
          visible ? mark.elevation + 0.035 : 0,
          visible ? mark.z : 0,
        );
        dummy.rotation.set(0, getVehicleModelYaw(mark.heading), 0);
        dummy.scale.set(fade, 1, fade);
        dummy.updateMatrix();
        marks.setMatrixAt(racerIndex * AI_TIRE_MARK_CAPACITY + markIndex, dummy.matrix);
      });

      const rear = sampleTrackAtDistance(props.track, racer.distance - 1.1);
      const isSkidding =
        props.raceActive && nearPlayer && racer.skidStrength > 0.34;
      ([-1, 1] as const).forEach((side, sideIndex) => {
        const offset = racer.lateralOffset + side * 0.56;
        const puff = isSkidding
          ? 0.13 + racer.skidStrength * 0.13 + Math.sin(state.clock.elapsedTime * 12 + sideIndex) * 0.035
          : 0;
        dummy.position.set(
          isSkidding ? rear.x + rear.normalX * offset : 0,
          isSkidding
            ? rear.elevation + 0.38 + Math.sin(state.clock.elapsedTime * 9 + sideIndex) * 0.09
            : 0,
          isSkidding ? rear.z + rear.normalZ * offset : 0,
        );
        dummy.rotation.set(0, getVehicleModelYaw(rear.heading), 0);
        dummy.scale.setScalar(puff);
        dummy.updateMatrix();
        smoke.setMatrixAt(racerIndex * 2 + sideIndex, dummy.matrix);
      });

      const pulse = props.raceActive && nearPlayer
        ? Math.min(1, racer.collisionPulseSeconds / 0.42)
        : 0;
      for (let spark = 0; spark < 3; spark += 1) {
        const angle = state.clock.elapsedTime * 9 + spark * ((Math.PI * 2) / 3);
        dummy.position.set(
          carX + Math.cos(angle) * 0.48 * pulse,
          point.elevation + 0.72 + Math.sin(angle) * 0.3 * pulse,
          carZ + Math.sin(angle) * 0.48 * pulse,
        );
        dummy.rotation.set(angle, angle * 0.4, -angle * 0.25);
        dummy.scale.setScalar(0.1 * pulse);
        dummy.updateMatrix();
        impacts.setMatrixAt(racerIndex * 3 + spark, dummy.matrix);
      }
    });

    marks.instanceMatrix.needsUpdate = true;
    smoke.instanceMatrix.needsUpdate = true;
    impacts.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh
        ref={markMesh}
        args={[undefined, undefined, racerCount * AI_TIRE_MARK_CAPACITY]}
        frustumCulled={false}
        receiveShadow
      >
        <boxGeometry args={[0.08, 0.012, 0.42]} />
        <meshBasicMaterial color="#292725" transparent opacity={0.62} depthWrite={false} />
      </instancedMesh>
      <instancedMesh
        ref={smokeMesh}
        args={[undefined, undefined, racerCount * 2]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 6, 5]} />
        <meshBasicMaterial color="#B9C0C3" transparent opacity={0.28} depthWrite={false} />
      </instancedMesh>
      <instancedMesh
        ref={impactMesh}
        args={[undefined, undefined, racerCount * 3]}
        frustumCulled={false}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#FFD27A" />
      </instancedMesh>
    </>
  );
}

function RaceFieldScene({
  raceFieldRef,
  track,
  motionRef,
  raceActive,
}: Pick<DriveSceneProps, "raceFieldRef" | "track" | "motionRef" | "raceActive">) {
  return (
    <group>
      {raceFieldRef.current.racers.map((racer) => (
        <MovingTrackVehicle
          key={racer.id}
          vehicle={racer}
          track={track}
          motionRef={motionRef}
        />
      ))}
      {raceFieldRef.current.traffic.map((vehicle) => (
        <MovingTrackVehicle
          key={vehicle.id}
          vehicle={vehicle}
          track={track}
          motionRef={motionRef}
          scale={1.08}
        />
      ))}
      <AiRacerRoadEffects {...{ raceFieldRef, track, motionRef, raceActive }} />
    </group>
  );
}

type NativeLandmark = {
  id: string;
  x: number;
  elevation: number;
  z: number;
  scale: number;
  variant: number;
  kind: string;
};

function DistanceCulledLandmark({
  landmark,
  maxDistance,
  children,
}: {
  landmark: NativeLandmark;
  maxDistance: number;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const camera = useThree((state) => state.camera);
  const elapsed = useRef(0);
  const maxDistanceSquared = maxDistance * maxDistance;

  useFrame((_, delta) => {
    elapsed.current += delta;
    if (elapsed.current < 0.4 || !group.current) return;
    elapsed.current = 0;
    const dx = camera.position.x - landmark.x;
    const dz = camera.position.z - landmark.z;
    group.current.visible = dx * dx + dz * dz <= maxDistanceSquared;
  });

  return (
    <group
      ref={group}
      position={[landmark.x, landmark.elevation, landmark.z]}
      scale={landmark.scale}
    >
      {children}
    </group>
  );
}

function InstancedSceneryTrees({ landmarks }: { landmarks: NativeLandmark[] }) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const object = useMemo(() => new THREE.Object3D(), []);
  const crownColors = useMemo(
    () => [new THREE.Color("#47774D"), new THREE.Color("#638B58"), new THREE.Color("#4D8054")],
    [],
  );

  useEffect(() => {
    if (!trunks.current || !crowns.current) return;
    landmarks.forEach((landmark, index) => {
      object.position.set(
        landmark.x,
        landmark.elevation + 2.2 * landmark.scale,
        landmark.z,
      );
      object.rotation.set(0, landmark.variant * 0.7, 0);
      object.scale.set(landmark.scale, 4.4 * landmark.scale, landmark.scale);
      object.updateMatrix();
      trunks.current?.setMatrixAt(index, object.matrix);

      for (let lobe = 0; lobe < 3; lobe += 1) {
        const crownIndex = index * 3 + lobe;
        object.position.set(
          landmark.x + (lobe - 1) * 1.35 * landmark.scale,
          landmark.elevation + (5.2 + (lobe === 1 ? 0.35 : 0)) * landmark.scale,
          landmark.z,
        );
        object.rotation.set(0, 0, 0);
        object.scale.set(1.8 * landmark.scale, 1.8 * landmark.scale, 1.8 * landmark.scale);
        object.updateMatrix();
        crowns.current?.setMatrixAt(crownIndex, object.matrix);
        crowns.current?.setColorAt(crownIndex, crownColors[lobe] ?? crownColors[0]!);
      }
    });
    trunks.current.instanceMatrix.needsUpdate = true;
    crowns.current.instanceMatrix.needsUpdate = true;
    if (crowns.current.instanceColor) crowns.current.instanceColor.needsUpdate = true;
  }, [crownColors, landmarks, object]);

  if (landmarks.length === 0) return null;
  return (
    <>
      <instancedMesh
        ref={trunks}
        args={[undefined, undefined, landmarks.length]}
        castShadow={false}
        receiveShadow={false}
      >
        <cylinderGeometry args={[0.24, 0.34, 1, 7]} />
        <meshStandardMaterial color="#604B37" roughness={1} />
      </instancedMesh>
      <instancedMesh
        ref={crowns}
        args={[undefined, undefined, landmarks.length * 3]}
        castShadow={false}
        receiveShadow={false}
      >
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial roughness={0.94} />
      </instancedMesh>
    </>
  );
}

function RegionalScenery({
  track,
  region,
  quality,
}: Pick<DriveSceneProps, "track" | "region"> & { quality: GraphicsQualityTier }) {
  const city = region.theme === "istanbul" || region.theme === "ankara";
  const landmarks = useMemo(
    () => {
      const count = city
        ? quality === "low" ? 48 : quality === "medium" ? 72 : 96
        : quality === "low" ? 10 : quality === "medium" ? 16 : 24;
      return Array.from({ length: count }, (_, index) => {
        const point = sampleTrackAtDistance(
          track,
          (track.length * (index + 0.5)) / count,
        );
        const side = index % 2 === 0 ? -1 : 1;
        const kind = city
          ? index % 19 === 0
            ? "park"
            : index % 5 === 0
              ? "tree"
              : index % 7 === 0
                ? "villa"
                : index % 11 === 0
                  ? "house"
                  : "city"
          : "landmark";
        const roadsideDistance =
          track.roadWidth / 2 + (city ? 8 + (index % 3) * 2 : 12 + (index % 3) * 5);
        const offset =
          side * (roadsideDistance + (kind === "park" ? 6 : 0));
        return {
          id: `${track.id}-landmark-${index}`,
          x: point.x + point.normalX * offset,
          elevation: point.elevation,
          z: point.z + point.normalZ * offset,
          scale: city ? 0.72 + (index % 4) * 0.13 : 0.8 + (index % 4) * 0.16,
          variant: index % 3,
          kind,
        };
      });
    },
    [city, quality, track],
  );
  const treeLandmarks = useMemo(
    () => landmarks.filter((landmark) => landmark.kind === "tree"),
    [landmarks],
  );
  const sceneryDistance = GRAPHICS_QUALITY_PRESETS[quality].sceneryDistance;

  return (
    <group>
      <InstancedSceneryTrees landmarks={treeLandmarks} />
      {landmarks.map((landmark) => (
        landmark.kind === "tree" ? null : (
        <DistanceCulledLandmark
          key={landmark.id}
          landmark={landmark}
          maxDistance={sceneryDistance}
        >
          {landmark.kind === "park" ? (
            <group>
              <mesh position={[0, 0.1, 0]} receiveShadow>
                <boxGeometry args={[17, 0.2, 15]} />
                <meshStandardMaterial color="#587B50" roughness={0.98} />
              </mesh>
              <mesh position={[0, 0.22, 0]}>
                <boxGeometry args={[2.2, 0.04, 13]} />
                <meshStandardMaterial color="#C4B99F" roughness={0.9} />
              </mesh>
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 5.2, 0, side * 2.1]}>
                  <mesh position={[0, 1.75, 0]}>
                    <cylinderGeometry args={[0.24, 0.32, 3.5, 7]} />
                    <meshStandardMaterial color="#604B37" roughness={1} />
                  </mesh>
                  <mesh position={[0, 4.25, 0]}>
                    <sphereGeometry args={[1.85, 9, 7]} />
                    <meshStandardMaterial color={side < 0 ? "#47774D" : "#638B58"} roughness={0.94} />
                  </mesh>
                </group>
              ))}
              <mesh position={[3.2, 0.54, 0]}>
                <boxGeometry args={[2.1, 0.16, 0.55]} />
                <meshStandardMaterial color="#795C42" roughness={0.8} />
              </mesh>
              <mesh position={[3.2, 0.26, 0]}>
                <boxGeometry args={[1.9, 0.4, 0.12]} />
                <meshStandardMaterial color="#454B47" metalness={0.16} roughness={0.72} />
              </mesh>
            </group>
          ) : landmark.kind === "tree" ? (
            <>
              <mesh position={[0, 2.2, 0]}>
                <cylinderGeometry args={[0.24, 0.34, 4.4, 7]} />
                <meshStandardMaterial color="#604B37" roughness={1} />
              </mesh>
              {[-1, 0, 1].map((side) => (
                <mesh key={side} position={[side * 1.35, 5.2 + (side === 0 ? 0.35 : 0), 0]}>
                  <sphereGeometry args={[1.8, 9, 7]} />
                  <meshStandardMaterial color={side === 0 ? "#4D8054" : "#638B59"} roughness={0.94} />
                </mesh>
              ))}
            </>
          ) : landmark.kind === "villa" ? (
            <group>
              <mesh position={[0, 0.08, 0]} receiveShadow>
                <boxGeometry args={[25, 0.16, 24]} />
                <meshStandardMaterial color="#52764E" roughness={0.98} />
              </mesh>
              <mesh position={[0, 0.35, 0]} castShadow>
                <boxGeometry args={[15.5, 0.5, 12.8]} />
                <meshStandardMaterial color="#C7C0AF" roughness={0.78} />
              </mesh>
              <mesh position={[0, 3.9, 0]} castShadow>
                <boxGeometry args={[14, 7, 11.5]} />
                <meshStandardMaterial color="#E9E2D2" roughness={0.76} />
              </mesh>
              <mesh position={[-0.9, 8.1, 0.4]} castShadow>
                <boxGeometry args={[10.5, 3.5, 8.4]} />
                <meshStandardMaterial color="#D4D1C7" roughness={0.7} />
              </mesh>
              <mesh position={[0, 10.05, 0.1]}>
                <boxGeometry args={[16.2, 0.34, 13.5]} />
                <meshStandardMaterial color="#58666A" metalness={0.3} roughness={0.4} />
              </mesh>
              {[-1, 1].map((side) => (
                <group key={side}>
                  <mesh position={[side * 3.7, 4.05, -5.86]}>
                    <boxGeometry args={[3.5, 2.9, 0.1]} />
                    <meshStandardMaterial color="#75A8AE" metalness={0.2} roughness={0.2} />
                  </mesh>
                  <mesh position={[side * 2.7 - 0.9, 8.1, -3.86]}>
                    <boxGeometry args={[2.6, 1.65, 0.1]} />
                    <meshStandardMaterial color="#79AEB3" metalness={0.18} roughness={0.22} />
                  </mesh>
                  <mesh position={[side * 4.6, 5.55, -6.3]}>
                    <boxGeometry args={[0.2, 3.5, 0.2]} />
                    <meshStandardMaterial color="#F2E9D8" roughness={0.6} />
                  </mesh>
                  <mesh position={[side * 5.5, 1.25, -8.2]}>
                    <boxGeometry args={[5.8, 2.3, 0.24]} />
                    <meshStandardMaterial color="#52646A" metalness={0.35} roughness={0.42} />
                  </mesh>
                  <mesh position={[side * 9, 0.95, -7.5]}>
                    <sphereGeometry args={[1.7, 10, 8]} />
                    <meshStandardMaterial color={side < 0 ? "#4A754C" : "#668A56"} roughness={0.94} />
                  </mesh>
                </group>
              ))}
              <mesh position={[0, 6.2, -6.35]}>
                <boxGeometry args={[8.4, 0.18, 1.2]} />
                <meshStandardMaterial color="#D1C4A7" roughness={0.55} />
              </mesh>
              <mesh position={[0, 6.75, -6.84]}>
                <boxGeometry args={[8.2, 0.58, 0.1]} />
                <meshStandardMaterial color="#727F7F" metalness={0.6} roughness={0.36} />
              </mesh>
              <mesh position={[0, 1.65, -5.9]}>
                <boxGeometry args={[4.1, 2.6, 0.16]} />
                <meshStandardMaterial color="#46565D" metalness={0.24} roughness={0.48} />
              </mesh>
              <mesh position={[9.6, 0.18, 1.5]}>
                <boxGeometry args={[6.3, 0.16, 10]} />
                <meshStandardMaterial color="#E2D9C7" roughness={0.42} />
              </mesh>
              <mesh position={[9.6, 0.25, 1.5]}>
                <boxGeometry args={[5.6, 0.12, 9.2]} />
                <meshStandardMaterial color="#68B5BC" metalness={0.16} roughness={0.18} />
              </mesh>
              <mesh position={[0, 1.1, -10.8]}>
                <boxGeometry args={[7.2, 2.1, 0.16]} />
                <meshStandardMaterial color="#59696B" metalness={0.6} roughness={0.4} />
              </mesh>
            </group>
          ) : landmark.kind === "house" ? (
            <>
              <mesh position={[0, 2.65, 0]} castShadow>
                <boxGeometry args={[7.4, 5.3, 6.5]} />
                <meshStandardMaterial color="#D5C09D" roughness={0.92} />
              </mesh>
              <mesh position={[0, 6.35, 0]} scale={[7.9, 2.1, 7.0]} geometry={houseRoofGeometry}>
                <meshStandardMaterial color="#A35E48" roughness={0.9} />
              </mesh>
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * 1.55, 3.35, -3.3]}>
                  <boxGeometry args={[1.1, 1.15, 0.1]} />
                  <meshStandardMaterial color="#9FC5CD" metalness={0.12} roughness={0.28} />
                </mesh>
              ))}
              <mesh position={[0, 1.15, -3.32]}>
                <boxGeometry args={[1.05, 2.3, 0.12]} />
                <meshStandardMaterial color="#76543C" roughness={0.8} />
              </mesh>
            </>
          ) : landmark.kind === "city" ? (
            <group>
              <mesh position={[0, 5 + landmark.variant, 0]} castShadow>
                <boxGeometry args={[8 + landmark.variant, 10 + landmark.variant * 2, 7]} />
                <meshStandardMaterial
                  color={landmark.variant === 1 ? "#89918D" : "#727E83"}
                  roughness={0.86}
                />
              </mesh>
              {[-2.2, 0, 2.2].map((x) => (
                <mesh key={x} position={[x, 4 + landmark.variant, -3.56]}>
                  <boxGeometry args={[1.1, 1.35, 0.06]} />
                  <meshStandardMaterial color="#A9C7C9" metalness={0.12} roughness={0.3} />
                </mesh>
              ))}
              <mesh position={[0, 10 + landmark.variant * 2, 0]}>
                <boxGeometry args={[6.7, 0.28, 5.8]} />
                <meshStandardMaterial color="#B28A4D" metalness={0.28} roughness={0.5} />
              </mesh>
            </group>
          ) : region.theme === "cappadocia" ? (
            <>
              <mesh position={[0, 5, 0]} castShadow>
                <coneGeometry args={[3.4 + landmark.variant, 10 + landmark.variant, 5]} />
                <meshStandardMaterial color="#A86D4A" roughness={0.94} />
              </mesh>
              <mesh position={[0.7, 0.8, 0.4]}>
                <boxGeometry args={[1.6, 1.6, 1.5]} />
                <meshStandardMaterial color="#D0A174" roughness={0.94} />
              </mesh>
            </>
          ) : region.theme === "black-sea" || region.theme === "aegean" ? (
            <>
              <mesh position={[0, 1.7, 0]}>
                <cylinderGeometry args={[0.22, 0.38, 3.4, 7]} />
                <meshStandardMaterial color="#5C4936" roughness={1} />
              </mesh>
              <mesh position={[0, 4.2, 0]}>
                <coneGeometry args={[2.3 + landmark.variant * 0.3, 5.8, 7]} />
                <meshStandardMaterial
                  color={region.theme === "aegean" ? "#63724A" : "#315C47"}
                  roughness={0.96}
                />
              </mesh>
            </>
          ) : region.theme === "pamukkale" ? (
            <>
              {[0, 1, 2].map((step) => (
                <mesh key={step} position={[0, 0.45 + step * 0.52, 0]}>
                  <boxGeometry args={[5.4 - step * 0.8, 0.42, 3.4 - step * 0.4]} />
                  <meshStandardMaterial color="#E2E0D3" roughness={0.82} />
                </mesh>
              ))}
            </>
          ) : region.theme === "eastern-mountains" ? (
            <mesh position={[0, 6, 0]} castShadow>
              <coneGeometry args={[5 + landmark.variant, 13, 6]} />
              <meshStandardMaterial color="#D1DADD" roughness={0.94} />
            </mesh>
          ) : (
            <group>
              <mesh position={[0, 2.8, 0]} castShadow>
                <boxGeometry
                  args={[
                    5 + landmark.variant * 1.2,
                    5.6 + landmark.variant * 1.5,
                    4.2 + landmark.variant,
                  ]}
                />
                <meshStandardMaterial
                  color={
                    region.theme === "southeast"
                      ? "#9B7955"
                      : region.theme === "ankara"
                        ? "#59616A"
                        : "#524D51"
                  }
                  roughness={0.9}
                />
              </mesh>
              {region.theme === "southeast" && (
                <mesh position={[0, 6.1, 0]}>
                  <coneGeometry args={[2.2, 1.3, 4]} />
                  <meshStandardMaterial color="#B69066" roughness={0.9} />
                </mesh>
              )}
            </group>
          )}
        </DistanceCulledLandmark>
        )
      ))}
    </group>
  );
}

function TimeTrialGhost({
  modeRuntimeRef,
  track,
}: Pick<DriveSceneProps, "modeRuntimeRef" | "track">) {
  const group = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!group.current) return;
    const { ghostDistance, ghostLateralOffset } = modeRuntimeRef.current;
    if (ghostDistance === null || ghostLateralOffset === null) {
      group.current.visible = false;
      return;
    }
    const point = sampleTrackAtDistance(track, ghostDistance);
    group.current.visible = true;
    group.current.position.set(
      point.x + point.normalX * ghostLateralOffset,
      0.04,
      point.z + point.normalZ * ghostLateralOffset,
    );
    group.current.rotation.y = getVehicleModelYaw(point.heading);
  });

  return (
    <group ref={group} visible={false} scale={0.92}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.7, 0.58, 3.4]} />
        <meshStandardMaterial
          color="#73E5F0"
          emissive="#48C8D7"
          emissiveIntensity={0.42}
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 0.88, -0.08]}>
        <boxGeometry args={[1.2, 0.42, 1.3]} />
        <meshStandardMaterial
          color="#D3FBFF"
          emissive="#73E5F0"
          emissiveIntensity={0.28}
          transparent
          opacity={0.34}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function StartGate({ track }: Pick<DriveSceneProps, "track">) {
  const start = useMemo(() => sampleTrackAtDistance(track, 0), [track]);
  const lettering = useMemo(() => createPixelTextGeometry("TULPAR"), []);
  useEffect(() => () => lettering.dispose(), [lettering]);
  const postOffset = track.roadWidth / 2 + 1.75;
  return (
    <group position={[start.x, start.elevation + 0.025, start.z]} rotation={[0, start.heading, 0]}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * postOffset, 2.65, 0]} castShadow>
          <boxGeometry args={[0.42, 5.3, 0.48]} />
          <meshStandardMaterial color="#75818A" metalness={0.68} roughness={0.34} />
        </mesh>
      ))}
      <mesh position={[0, 4.95, 0]} castShadow>
        <boxGeometry args={[postOffset * 2, 0.92, 0.62]} />
        <meshStandardMaterial color="#1E2C3A" metalness={0.52} roughness={0.38} />
      </mesh>
      <mesh geometry={lettering} position={[0, 4.95, 0.32]}>
        <meshStandardMaterial
          color="#F0CC79"
          emissive="#7C5520"
          emissiveIntensity={0.35}
          roughness={0.4}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function TrackCourse({
  motionRef,
  track,
  region,
  conditions,
  eventDecoration,
  graphicsQualityTier,
}: Pick<
  DriveSceneProps,
  "motionRef" | "track" | "region" | "conditions" | "eventDecoration" | "graphicsQualityTier"
>) {
  const roadGeometry = useMemo(
    () => createRoadRibbonGeometry(track, -track.roadWidth / 2, track.roadWidth / 2, 0.025),
    [track],
  );
  const terrainGeometry = useMemo(
    () => createTerrainHeightfieldGeometry(track),
    [track],
  );
  const leftKerb = useMemo(
    () => createRoadRibbonGeometry(track, -track.roadWidth / 2 - 1.45, -track.roadWidth / 2, 0.045, true),
    [track],
  );
  const rightKerb = useMemo(
    () => createRoadRibbonGeometry(track, track.roadWidth / 2, track.roadWidth / 2 + 1.45, 0.045, true),
    [track],
  );
  const leftRunoff = useMemo(() => createTrackRunoffGeometry(track, -1), [track]);
  const rightRunoff = useMemo(() => createTrackRunoffGeometry(track, 1), [track]);
  const pitLane = useMemo(() => createPitLaneGeometry(track), [track]);
  const pitLaneMarkings = useMemo(
    () => [
      createPitLaneMarkingGeometry(track, -1),
      createPitLaneMarkingGeometry(track, 1),
    ],
    [track],
  );
  const leftBarrier = useMemo(() => createBarrierGeometry(track, -1), [track]);
  const rightBarrier = useMemo(() => createBarrierGeometry(track, 1), [track]);
  const shortcutRibbons = useMemo(
    () => track.shortcuts.map((shortcut) => createShortcutRibbonGeometry(track, shortcut)),
    [track],
  );
  const rampGeometries = useMemo(
    () => track.ramps.map((ramp) => createRampGeometry(ramp)),
    [track],
  );
  const flagStar = useMemo(createFivePointStarGeometry, []);
  const startLine = useMemo(() => sampleTrackAtDistance(track, 0), [track]);

  useEffect(
    () => () => {
      shortcutRibbons.forEach((geometry) => geometry.dispose());
      rampGeometries.forEach((geometry) => geometry.dispose());
      terrainGeometry.dispose();
      leftRunoff.dispose();
      rightRunoff.dispose();
      pitLane?.dispose();
      pitLaneMarkings.forEach((geometry) => geometry?.dispose());
      flagStar.dispose();
    },
    [
      flagStar,
      leftRunoff,
      pitLane,
      pitLaneMarkings,
      rampGeometries,
      rightRunoff,
      shortcutRibbons,
      terrainGeometry,
    ],
  );

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -14.1, -75]}>
        <planeGeometry args={[820, 820]} />
        <meshStandardMaterial color={region.groundColor} roughness={1} />
      </mesh>
      <mesh geometry={terrainGeometry} receiveShadow={false}>
        <meshStandardMaterial color={region.groundColor} roughness={0.98} />
      </mesh>
      {region.hasWater && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-185, -0.22, -100]}>
            <planeGeometry args={[210, 420]} />
            <meshStandardMaterial color={region.waterColor} metalness={0.25} roughness={0.2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[350, -0.22, -135]}>
            <planeGeometry args={[180, 390]} />
            <meshStandardMaterial color={region.waterColor} metalness={0.24} roughness={0.22} />
          </mesh>
        </>
      )}
      {region.theme === "istanbul" && <NativeBosphorusFerries />}
      <RegionalScenery
        track={track}
        region={region}
        quality={graphicsQualityTier}
      />
      <TracksideDetails
        track={track}
        quality={graphicsQualityTier}
        coastal={region.hasWater}
        istanbul={region.theme === "istanbul"}
        night={conditions.timeOfDay === "night"}
        accentColor={region.accentColor}
      />
      <mesh geometry={roadGeometry} receiveShadow>
        <meshStandardMaterial
          color={
            conditions.weather === "clear"
              ? getWeather("clear").roadColor
              : getWeather(conditions.weather).roadColor
          }
          roughness={conditions.weather === "rain" ? 0.32 : 0.88}
          metalness={conditions.weather === "rain" ? 0.35 : 0.02}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={leftRunoff}>
        <meshStandardMaterial color="#B7AD98" roughness={0.98} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rightRunoff}>
        <meshStandardMaterial color="#B7AD98" roughness={0.98} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={leftKerb}>
        <meshStandardMaterial vertexColors roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rightKerb}>
        <meshStandardMaterial vertexColors roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      {pitLane && (
        <>
          <mesh geometry={pitLane}>
            <meshStandardMaterial color="#687175" roughness={0.86} side={THREE.DoubleSide} />
          </mesh>
          {pitLaneMarkings.map((geometry, index) =>
            geometry ? (
              <mesh key={`pit-mark-${index}`} geometry={geometry}>
                <meshBasicMaterial color="#E9C76C" side={THREE.DoubleSide} />
              </mesh>
            ) : null,
          )}
        </>
      )}
      <mesh geometry={leftBarrier} castShadow>
        <meshStandardMaterial color="#37404A" metalness={0.28} roughness={0.58} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rightBarrier} castShadow>
        <meshStandardMaterial color="#37404A" metalness={0.28} roughness={0.58} side={THREE.DoubleSide} />
      </mesh>
      {shortcutRibbons.map((geometry, index) => (
        <mesh key={track.shortcuts[index]?.id ?? index} geometry={geometry}>
          <meshStandardMaterial
            color="#C9A454"
            emissive="#8F6923"
            emissiveIntensity={0.2}
            roughness={0.7}
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {eventDecoration && track.checkpoints.map((checkpoint) => {
        const point = sampleTrackAtDistance(track, checkpoint.distance);
        return (
          <group
            key={`event-${checkpoint.label}`}
            position={[point.x, point.elevation, point.z]}
            rotation={[0, point.heading, 0]}
          >
            {[-1, 1].map((side) => (
              <group
                key={side}
                position={[side * (track.roadWidth / 2 + 3.2), 0, 0]}
              >
                <mesh position={[0, 2.1, 0]}>
                  <cylinderGeometry args={[0.045, 0.045, 4.2, 6]} />
                  <meshStandardMaterial color="#D9CBA9" metalness={0.25} />
                </mesh>
                <group position={[0, 3.45, 0]}>
                  <mesh>
                    <planeGeometry args={[2.35, 1.25]} />
                    <meshBasicMaterial
                      color={eventDecoration === "national" ? "#D52D3B" : "#B48A3B"}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  {eventDecoration === "national" ? (
                    <>
                      <mesh position={[-0.34, 0, 0.012]}>
                        <circleGeometry args={[0.31, 20]} />
                        <meshBasicMaterial color="#FFF4E4" />
                      </mesh>
                      <mesh position={[-0.2, 0.045, 0.024]}>
                        <circleGeometry args={[0.25, 20]} />
                        <meshBasicMaterial color="#D52D3B" />
                      </mesh>
                      <mesh position={[0.34, 0, 0.035]} geometry={flagStar}>
                        <meshBasicMaterial color="#FFF4E4" side={THREE.DoubleSide} />
                      </mesh>
                    </>
                  ) : (
                    <mesh position={[0, 0, 0.02]}>
                      <boxGeometry args={[0.12, 0.92, 0.025]} />
                      <meshBasicMaterial color="#F3D58A" />
                    </mesh>
                  )}
                </group>
              </group>
            ))}
          </group>
        );
      })}
      <group
        position={[startLine.x, startLine.elevation + 0.07, startLine.z]}
        rotation={[0, startLine.heading, 0]}
      >
        {Array.from({ length: 18 }, (_, index) => {
          const cellWidth = track.roadWidth / 18;
          return (
            <mesh
              key={index}
              position={[-track.roadWidth / 2 + cellWidth * (index + 0.5), 0, 0]}
            >
              <boxGeometry args={[cellWidth + 0.015, 0.02, 1.2]} />
              <meshBasicMaterial color={index % 2 ? "#1C2229" : "#F2EDE2"} />
            </mesh>
          );
        })}
      </group>
      <StartGate track={track} />
      {track.checkpoints.map((checkpoint) => {
        const point = sampleTrackAtDistance(track, checkpoint.distance);
        return (
          <group
            key={checkpoint.label}
            position={[point.x, point.elevation, point.z]}
            rotation={[0, point.heading, 0]}
          >
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * (track.roadWidth / 2 - 0.45), 1.8, 0]}>
                <boxGeometry args={[0.18, 3.6, 0.18]} />
                <meshStandardMaterial
                   color={region.accentColor}
                   emissive="#6B4A16"
                  emissiveIntensity={0.42}
                />
              </mesh>
            ))}
            <mesh position={[0, 3.55, 0]}>
              <boxGeometry args={[track.roadWidth - 0.5, 0.16, 0.18]} />
              <meshStandardMaterial color={region.accentColor} metalness={0.72} roughness={0.3} />
            </mesh>
          </group>
        );
      })}
      {track.ramps.map((ramp, index) => {
        const point = sampleTrackAtDistance(track, ramp.distance);
        const geometry = rampGeometries[index];
        if (!geometry) return null;
        return (
          <group
            key={ramp.id}
            position={[point.x, point.elevation + 0.03, point.z]}
            rotation={[0, getVehicleModelYaw(point.heading), 0]}
          >
            <mesh geometry={geometry} castShadow receiveShadow>
              <meshStandardMaterial
                color="#424D59"
                metalness={0.34}
                roughness={0.42}
                side={THREE.DoubleSide}
              />
            </mesh>
            {[0.22, 0.42, 0.62, 0.82].map((progress) => (
              <mesh
                key={progress}
                position={[0, ramp.height * progress + 0.025, ramp.length / 2 - ramp.length * progress]}
                rotation={[ramp.launchAngleRadians, 0, 0]}
              >
                <boxGeometry args={[ramp.width * 0.88, 0.035, 0.2]} />
                <meshStandardMaterial
                  color={index % 2 === 0 ? "#E8B84E" : "#F0E5C9"}
                  emissive="#6D4D18"
                  emissiveIntensity={0.18}
                  roughness={0.55}
                />
              </mesh>
            ))}
          </group>
        );
      })}
      {region.theme === "istanbul" && (
        <>
          <group position={[0, 0, -43]}>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 10.2, 0, 0]}>
                <mesh position={[0, 7, 0]} castShadow>
                  <boxGeometry args={[0.9, 14, 1.2]} />
                  <meshStandardMaterial color="#56616D" metalness={0.38} roughness={0.5} />
                </mesh>
                <mesh position={[0, 13.2, 0.04]}>
                  <boxGeometry args={[1.1, 0.32, 1.4]} />
                  <meshStandardMaterial color="#E3BC6C" emissive="#C38325" emissiveIntensity={0.7} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 12.2, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.045, 0.045, 20, 8]} />
              <meshStandardMaterial color="#D7C18F" />
            </mesh>
          </group>
          {[
            { x: -112, z: -205, width: 18, height: 32, depth: 22 },
            { x: -136, z: -82, width: 25, height: 22, depth: 34 },
            { x: 310, z: -216, width: 30, height: 38, depth: 24 },
            { x: 316, z: -86, width: 22, height: 26, depth: 28 },
            { x: 116, z: 126, width: 28, height: 34, depth: 24 },
            { x: -122, z: 76, width: 23, height: 28, depth: 20 },
          ].map((building, index) => (
            <group key={index} position={[building.x, 0, building.z]}>
              <mesh position={[0, building.height / 2, 0]} castShadow>
                <boxGeometry args={[building.width, building.height, building.depth]} />
                <meshStandardMaterial color={index % 2 ? "#263343" : "#302D32"} roughness={0.88} />
              </mesh>
              <mesh position={[0, building.height + 0.22, 0]}>
                <boxGeometry args={[building.width * 0.8, 0.35, building.depth * 0.82]} />
                <meshStandardMaterial color="#B28A4D" emissive="#65451C" emissiveIntensity={0.22} />
              </mesh>
            </group>
          ))}
        </>
      )}
    </group>
  );
}

function NativeBosphorusFerries() {
  const boats = useRef<Array<THREE.Group | null>>([]);
  useFrame((_, delta) => {
    boats.current.forEach((boat, index) => {
      if (!boat) return;
      boat.position.z += (index % 2 === 0 ? 1 : -1) * delta * 2.2;
      if (boat.position.z > 310) boat.position.z = -310;
      if (boat.position.z < -310) boat.position.z = 310;
      boat.position.y = Math.sin(boat.position.z * 0.03 + index) * 0.12;
    });
  });
  return (
    <group>
      {[0, 1, 2].map((index) => (
        <group
          key={index}
          ref={(boat) => { boats.current[index] = boat; }}
          position={[index === 2 ? 350 : -185, 0, -220 + index * 210]}
          rotation={[0, index % 2 === 0 ? 0 : Math.PI, 0]}
        >
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[5.2, 0.82, 14.5]} />
            <meshStandardMaterial color="#E6E1D6" roughness={0.68} />
          </mesh>
          <mesh position={[0, 1.34, -1]}>
            <boxGeometry args={[3.4, 1.25, 5]} />
            <meshPhysicalMaterial color="#F1EEE5" roughness={0.42} />
          </mesh>
          <mesh position={[0, 1.98, -1.05]}>
            <boxGeometry args={[3.45, 0.12, 5.1]} />
            <meshStandardMaterial color="#B8493E" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function FollowCamera({
  motionRef,
  cameraMode,
  photoCamera,
}: Pick<DriveSceneProps, "motionRef" | "cameraMode" | "photoCamera">) {
  const { camera } = useThree();
  const desiredPosition = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const initialized = useRef(false);

  useFrame((_, delta) => {
    const motion = motionRef.current;
    const { x, z, heading } = motion;
    const forward = getVehicleForwardVector(heading);
    const right = getVehicleRightVector(heading);
    const speedRatio = THREE.MathUtils.clamp(
      motion.speedMps / Math.max(motion.tuning.maxSpeedMps, 1),
      0,
      1,
    );
    const isHood = cameraMode === "hood";
    const isCockpit = cameraMode === "cockpit";
    const distance =
      (cameraMode === "wide" ? 14 : cameraMode === "close" ? 6.4 : 9.6) /
      photoCamera.zoom;
    const height =
      (cameraMode === "wide" ? 7.2 : cameraMode === "close" ? 2.75 : 4) +
      photoCamera.height;
    const localZ = isHood ? -0.2 : isCockpit ? -0.46 : distance;
    const localY = (isHood ? 1.55 : isCockpit ? 1.12 : height) + photoCamera.height;
    const offsetX = -forward.x * localZ;
    const offsetZ = -forward.z * localZ;
    const sideX = right.x * photoCamera.side;
    const sideZ = right.z * photoCamera.side;
    desiredPosition.set(
      x + offsetX + sideX,
      motion.trackElevation + localY,
      z + offsetZ + sideZ,
    );
    desiredTarget.set(
      x + forward.x * ((isHood ? 11 : isCockpit ? 22 : 4.8) + photoCamera.lookAhead) + sideX,
      motion.trackElevation +
        (isHood ? 1.38 : isCockpit ? 1.15 : 0.72) + photoCamera.height,
      z + forward.z * ((isHood ? 11 : isCockpit ? 22 : 4.8) + photoCamera.lookAhead) + sideZ,
    );
    if (!initialized.current) {
      target.copy(desiredTarget);
      initialized.current = true;
    } else {
      target.lerp(desiredTarget, 1 - Math.exp(-delta * 8));
    }
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.clamp(
        (54 + speedRatio * 7 + (motion.nitroActive ? 5 : 0)) / photoCamera.zoom,
        32,
        78,
      );
      camera.updateProjectionMatrix();
    }
    camera.position.lerp(desiredPosition, 1 - Math.exp(-delta * 6));
    camera.lookAt(target);
  });

  return null;
}

function AdaptiveQuality({
  mode,
  tier,
  onTierChange,
}: {
  mode: DriveSceneProps["graphicsQualityMode"];
  tier: GraphicsQualityTier;
  onTierChange: DriveSceneProps["onGraphicsQualityChange"];
}) {
  const setDpr = useThree((state) => state.setDpr);
  const averageFrameSeconds = useRef(1 / 60);
  const sampleSeconds = useRef(0);
  const state = useRef(createAdaptiveQualityState(tier));

  useEffect(() => {
    if (mode === "auto") {
      state.current = createAdaptiveQualityState(tier);
    } else {
      state.current = createAdaptiveQualityState(mode);
      onTierChange(mode);
    }
  }, [mode, onTierChange, tier]);

  useEffect(() => {
    setDpr(GRAPHICS_QUALITY_PRESETS[tier].dpr);
  }, [setDpr, tier]);

  useFrame((_, delta) => {
    if (mode !== "auto" || delta <= 0 || delta > 0.25) return;
    averageFrameSeconds.current += (delta - averageFrameSeconds.current) * 0.08;
    sampleSeconds.current += delta;
    if (sampleSeconds.current < 1) return;
    const elapsed = sampleSeconds.current;
    sampleSeconds.current = 0;
    state.current = advanceAdaptiveQuality(
      state.current,
      1 / averageFrameSeconds.current,
      elapsed,
    );
    if (state.current.tier !== tier) onTierChange(state.current.tier);
  });

  return null;
}

function NativeSkyObjects({
  timeOfDay,
}: {
  timeOfDay: DriveSceneProps["conditions"]["timeOfDay"];
}) {
  const layer = useRef<THREE.Group>(null);
  const clouds = useRef<THREE.Group>(null);
  const camera = useThree((state) => state.camera);
  const night = timeOfDay === "night";
  useFrame((_, delta) => {
    if (!layer.current || !clouds.current) return;
    layer.current.position.set(camera.position.x, 0, camera.position.z);
    clouds.current.position.x =
      ((clouds.current.position.x + delta * 0.42 + 135) % 270) - 135;
  });
  return (
    <group ref={layer} frustumCulled={false}>
      {!night && (
        <mesh position={[72, 104, -320]}>
          <sphereGeometry args={[8, 14, 10]} />
          <meshBasicMaterial color={timeOfDay === "sunset" ? "#FFD69B" : "#FFF0C6"} />
        </mesh>
      )}
      <group ref={clouds}>
        {[
          [-82, 72, -260],
          [-22, 84, -340],
          [63, 69, -290],
          [118, 91, -390],
        ].map(([x, y, z], index) => (
          <group key={index} position={[x!, y!, z!]} scale={index % 2 === 0 ? 1 : 0.72}>
            {[-1, 0, 1].map((offset) => (
              <mesh key={offset} position={[offset * 4.2, Math.abs(offset) === 1 ? 0.2 : 0, 0]}>
                <sphereGeometry args={[4.1, 10, 7]} />
                <meshBasicMaterial
                  color={night ? "#74808E" : "#F7F5ED"}
                  transparent
                  opacity={night ? 0.34 : 0.78}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}

function SceneContents(props: DriveSceneProps) {
  const skyColor = getRegionSky(
    props.region,
    props.conditions.timeOfDay,
    props.conditions.weather,
  );
  const weather = getWeather(props.conditions.weather);
  const quality = GRAPHICS_QUALITY_PRESETS[props.graphicsQualityTier];
  return (
    <>
      <AdaptiveQuality
        mode={props.graphicsQualityMode}
        tier={props.graphicsQualityTier}
        onTierChange={props.onGraphicsQualityChange}
      />
      <NativeVehicleStudioEnvironment />
      <color attach="background" args={[skyColor]} />
      <fog
        attach="fog"
        args={[
          weather.fogDensity > 0.1 ? weather.skyTint : skyColor,
          weather.fogDensity > 0.5 ? 22 : quality.fogNear,
          weather.fogDensity > 0.5 ? 115 : quality.fogFar,
        ]}
      />
      <hemisphereLight
        args={[
          "#DDECF6",
          props.region.groundColor,
          1.65,
        ]}
      />
      <directionalLight
        color="#FFF0C9"
        intensity={2.65}
        position={[-8, 14, 7]}
        castShadow={props.graphicsQualityTier === "high"}
        shadow-mapSize-width={quality.shadowMapSize}
        shadow-mapSize-height={quality.shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={180}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />
      <NativeSkyObjects timeOfDay={props.conditions.timeOfDay} />
      <TrackCourse
        motionRef={props.motionRef}
        track={props.track}
        region={props.region}
        conditions={props.conditions}
        eventDecoration={props.eventDecoration}
        graphicsQualityTier={props.graphicsQualityTier}
      />
      <RaceFieldScene
        raceFieldRef={props.raceFieldRef}
        track={props.track}
        motionRef={props.motionRef}
        raceActive={props.raceActive}
      />
      <TimeTrialGhost modeRuntimeRef={props.modeRuntimeRef} track={props.track} />
      <TulparPrototype {...props} />
      <VehicleEffects motionRef={props.motionRef} />
      <SpeedLines motionRef={props.motionRef} />
      <FollowCamera
        motionRef={props.motionRef}
        cameraMode={props.cameraMode}
        photoCamera={props.photoCamera}
      />
    </>
  );
}

function NativeVehicleStudioEnvironment() {
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const width = 32;
    const height = 16;
    const pixels = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      const color = y < 6
        ? [166, 198, 215]
        : y < 9
          ? [238, 224, 194]
          : [86, 103, 111];
      for (let x = 0; x < width; x += 1) {
        const index = (y * width + x) * 4;
        pixels[index] = color[0]!;
        pixels[index + 1] = color[1]!;
        pixels[index + 2] = color[2]!;
        pixels[index + 3] = 255;
      }
    }
    const environment = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
    environment.mapping = THREE.EquirectangularReflectionMapping;
    environment.colorSpace = THREE.SRGBColorSpace;
    environment.needsUpdate = true;
    const previousEnvironment = scene.environment;
    scene.environment = environment;
    return () => {
      scene.environment = previousEnvironment;
      environment.dispose();
    };
  }, [scene]);
  return null;
}

export function DriveScene(props: DriveSceneProps) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Canvas
        camera={{ position: [0, 4, 9], fov: 54, near: 0.3, far: 1500 }}
        shadows={props.graphicsQualityTier === "high"}
      >
        <Suspense fallback={null}>
          <SceneContents {...props} />
        </Suspense>
      </Canvas>
    </View>
  );
}
