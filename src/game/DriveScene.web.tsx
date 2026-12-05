import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { DriveSceneProps } from "./driveSceneTypes";
import { AI_TIRE_MARK_CAPACITY, stepRaceField } from "./ai/raceField";
import { stepVehicleMotion } from "./physics/arcadePhysics";
import { stepRaceMode } from "./modes/raceModeEngine";
import { getRegionSky, getWeather } from "./track/environment";
import { sampleTrackAtDistance } from "./track/splineTrack";
import {
  createPitLaneGeometry,
  createPitLaneMarkingGeometry,
  getCoastalSceneLevels,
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
import { createPhysicalPaintMaterial } from "./vehicleMaterials";
import { SpeedLines } from "./SpeedLines";
import { getVehicleModelId, getVehicleModelPath } from "../data/vehicleModels";
import {
  clamp,
  getVehicleForwardVector,
  getVehicleModelYaw,
  getVehicleRightVector,
  getVehicleVelocityVector,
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
  const positions = faces.flatMap((face) => face.flat());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const sceneryGeometry = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cone: new THREE.ConeGeometry(1, 1, 8),
  cylinder: new THREE.CylinderGeometry(0.6, 0.75, 1, 8),
  rock: new THREE.DodecahedronGeometry(1, 1),
  sphere: new THREE.IcosahedronGeometry(1, 2),
  houseRoof: createGableRoofGeometry(),
};
const vehicleModelProgress = new Map<string, number>();
const vehicleModelProgressListeners = new Set<() => void>();

function configureVehicleGLTFLoader(loader: GLTFLoader) {
  loader.setMeshoptDecoder(MeshoptDecoder);
}

function reportVehicleModelProgress(url: string, loaded: number, total: number) {
  const next = total > 0 ? THREE.MathUtils.clamp(loaded / total, 0, 0.99) : 0;
  vehicleModelProgress.set(url, Math.max(vehicleModelProgress.get(url) ?? 0, next));
  vehicleModelProgressListeners.forEach((listener) => listener());
}

function markVehicleModelLoaded(url: string) {
  vehicleModelProgress.set(url, 1);
  vehicleModelProgressListeners.forEach((listener) => listener());
}

type VehicleProfileSection = {
  z: number;
  width: number;
  bottom: number;
  shoulder: number;
  roof: number;
};

function createVehicleProfileGeometry(sections: VehicleProfileSection[]) {
  const positions: number[] = [];
  const indices: number[] = [];
  const ringSize = 8;

  for (const section of sections) {
    const { width, bottom, shoulder, roof, z } = section;
    const ring: [number, number][] = [
      [-width * 0.82, bottom],
      [width * 0.82, bottom],
      [width, shoulder],
      [width * 0.94, roof],
      [width * 0.68, roof + 0.035],
      [-width * 0.68, roof + 0.035],
      [-width * 0.94, roof],
      [-width, shoulder],
    ];
    for (const [x, y] of ring) positions.push(x, y, z);
  }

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

  for (let point = 1; point < ringSize - 1; point += 1) {
    indices.push(0, point + 1, point);
    const last = (sections.length - 1) * ringSize;
    indices.push(last, last + point, last + point + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const racerBodyGeometry = createVehicleProfileGeometry([
  { z: -2.03, width: 0.64, bottom: -0.26, shoulder: -0.14, roof: -0.04 },
  { z: -1.72, width: 0.82, bottom: -0.28, shoulder: 0.02, roof: 0.15 },
  { z: -1.1, width: 0.91, bottom: -0.29, shoulder: 0.12, roof: 0.2 },
  { z: 0.72, width: 0.91, bottom: -0.29, shoulder: 0.12, roof: 0.2 },
  { z: 1.48, width: 0.82, bottom: -0.27, shoulder: 0.04, roof: 0.14 },
  { z: 2.03, width: 0.66, bottom: -0.23, shoulder: -0.12, roof: -0.02 },
]);

const racerCabinGeometry = createVehicleProfileGeometry([
  { z: -0.88, width: 0.54, bottom: -0.2, shoulder: 0.02, roof: 0.25 },
  { z: -0.58, width: 0.6, bottom: -0.18, shoulder: 0.2, roof: 0.36 },
  { z: 0.47, width: 0.57, bottom: -0.18, shoulder: 0.18, roof: 0.34 },
  { z: 0.91, width: 0.45, bottom: -0.2, shoulder: 0.04, roof: 0.22 },
]);

type ScenicKind =
  | "city"
  | "house"
  | "villa"
  | "park"
  | "streetlight"
  | "tree"
  | "olive"
  | "rock"
  | "chimney"
  | "mountain"
  | "terrace"
  | "stone-town";

const SCENIC_TONES: Record<ScenicKind, readonly string[]> = {
  city: ["#273445", "#37404B", "#49454B", "#24333D"],
  house: ["#D6BE99", "#CFB49A", "#C8C2A5", "#B99778"],
  villa: ["#E7DDC9", "#D2C5AC", "#F0E9DB", "#C9D2CF"],
  park: ["#4F8053", "#648B58", "#567A4A", "#78965F"],
  streetlight: ["#65737A", "#8B9695", "#9B835B"],
  tree: ["#315A43", "#3B694A", "#526E45", "#294C3C"],
  olive: ["#526647", "#6A704A", "#768158", "#435940"],
  rock: ["#766A55", "#8E795E", "#6D7669", "#A18A6C"],
  chimney: ["#B9855C", "#A56D4F", "#D4A77B", "#946248"],
  mountain: ["#526B75", "#667C82", "#7B8986", "#415C69"],
  terrace: ["#E6E2D5", "#C8D5D3", "#F2EEE4", "#B7CBCB"],
  "stone-town": ["#A17F5A", "#B69369", "#8F7154", "#C0A17A"],
};
const ISTANBUL_CITY_TONES = ["#78858A", "#9B9587", "#B3A58F", "#71838B"];
const ISTANBUL_TREE_TONES = ["#4F825C", "#6F985E", "#93A85F", "#3C6C4A"];

type ScenicItem = {
  id: string;
  kind: ScenicKind;
  distance: number;
  x: number;
  elevation: number;
  z: number;
  scale: number;
  height: number;
  rotation: number;
  tone: string;
};

function createFacadeTexture(night: boolean) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = night ? "#394653" : "#89999D";
  context.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 8321;
  const columns = 12;
  const rows = 22;
  const cellWidth = canvas.width / columns;
  const cellHeight = canvas.height / rows;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const lit = (seed & 7) < 3;
      context.fillStyle = lit
        ? night
          ? (seed & 16) ? "rgba(241, 200, 124, 0.9)" : "rgba(161, 197, 209, 0.68)"
          : "rgba(218, 228, 220, 0.82)"
        : night
          ? "rgba(13, 22, 30, 0.48)"
          : "rgba(34, 48, 50, 0.46)";
      const inset = 12 + (seed % 8);
      context.fillRect(
        column * cellWidth + inset,
        row * cellHeight + 9,
        cellWidth - inset * 2,
        cellHeight - 18,
      );
    }
  }
  context.fillStyle = "rgba(180, 196, 199, 0.08)";
  for (let row = 0; row < rows; row += 1) {
    context.fillRect(0, row * cellHeight, canvas.width, 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const facadeTextureCache: { day?: THREE.CanvasTexture | null; night?: THREE.CanvasTexture | null } = {};

function getFacadeTexture(night: boolean) {
  const key = night ? "night" : "day";
  if (!(key in facadeTextureCache)) {
    facadeTextureCache[key] = createFacadeTexture(night);
  }
  return facadeTextureCache[key] ?? null;
}

function createTintableTerrainTexture(source: THREE.Texture, baseLuminance = 170) {
  const image = source.image as CanvasImageSource & { width: number; height: number };
  if (typeof document === "undefined" || !image.width || !image.height) return source;
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the high-resolution ground texture.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const luminance =
      pixels.data[index]! * 0.299 +
      pixels.data[index + 1]! * 0.587 +
      pixels.data[index + 2]! * 0.114;
    const value = Math.max(0, Math.min(255, Math.round(baseLuminance + (luminance - 128) * 0.34)));
    pixels.data[index] = value;
    pixels.data[index + 1] = value;
    pixels.data[index + 2] = value;
  }
  context.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function useNonBlockingTexture(url: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let active = true;
    const request = new THREE.TextureLoader().load(
      url,
      (loadedTexture) => {
        if (active) setTexture(loadedTexture);
        else loadedTexture.dispose();
      },
      undefined,
      (error) => console.error(`Could not load scene texture ${url}.`, error),
    );
    return () => {
      active = false;
      request.dispose();
    };
  }, [url]);
  return texture;
}

function createRibbonGeometry(
  track: DriveSceneProps["track"],
  innerOffset: number,
  outerOffset: number,
  height: number,
  striped = false,
) {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const red = new THREE.Color("#A93238");
  const ivory = new THREE.Color("#E7DCC5");
  for (let index = 0; index < track.samples.length; index += 1) {
    const point = track.samples[index];
    if (!point) continue;
    for (const [side, offset] of [innerOffset, outerOffset].entries()) {
      positions.push(
        point.x + point.normalX * offset,
        point.elevation + height,
        point.z + point.normalZ * offset,
      );
      uvs.push(side, point.distance / track.length);
      if (striped) {
        const color = Math.floor(index / 8) % 2 === 0 ? red : ivory;
        colors.push(color.r, color.g, color.b);
      }
    }
  }
  for (let index = 0; index < track.samples.length; index += 1) {
    const next = (index + 1) % track.samples.length;
    const a = index * 2;
    const b = next * 2;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  if (striped) geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createBarrierGeometry(track: DriveSceneProps["track"], side: -1 | 1) {
  const positions: number[] = [];
  const indices: number[] = [];
  const inner = side * (track.roadWidth / 2 + 3.05);
  const outer = side * (track.roadWidth / 2 + 3.5);
  for (const point of track.samples) {
    positions.push(
      point.x + point.normalX * inner, point.elevation + 0.025, point.z + point.normalZ * inner,
      point.x + point.normalX * outer, point.elevation + 0.025, point.z + point.normalZ * outer,
      point.x + point.normalX * inner, point.elevation + 1.025, point.z + point.normalZ * inner,
      point.x + point.normalX * outer, point.elevation + 1.025, point.z + point.normalZ * outer,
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
      a, b, a + 2, a + 2, b, b + 2,
      a + 1, a + 3, b + 1, a + 3, b + 3, b + 1,
      a + 2, b + 2, a + 3, a + 3, b + 2, b + 3,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createGuardrailGeometry(track: DriveSceneProps["track"], side: -1 | 1) {
  const positions: number[] = [];
  const indices: number[] = [];
  const centerOffset = side * (track.roadWidth / 2 + 3.28);
  const inner = centerOffset - side * 0.11;
  const outer = centerOffset + side * 0.11;
  for (const point of track.samples) {
    positions.push(
      point.x + point.normalX * inner, point.elevation + 1.12, point.z + point.normalZ * inner,
      point.x + point.normalX * outer, point.elevation + 1.12, point.z + point.normalZ * outer,
      point.x + point.normalX * inner, point.elevation + 1.34, point.z + point.normalZ * inner,
      point.x + point.normalX * outer, point.elevation + 1.34, point.z + point.normalZ * outer,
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
      a, b, a + 2, a + 2, b, b + 2,
      a + 1, a + 3, b + 1, a + 3, b + 3, b + 1,
      a + 2, b + 2, a + 3, a + 3, b + 2, b + 3,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createGuardrailPostMatrices(track: DriveSceneProps["track"]) {
  const geometry = new THREE.BoxGeometry(0.12, 0.55, 0.16);
  const matrices: THREE.Matrix4[] = [];
  const object = new THREE.Object3D();
  for (let index = 0; index < track.samples.length; index += 7) {
    const point = track.samples[index];
    if (!point) continue;
    for (const side of [-1, 1] as const) {
      if (isPitLaneMergeDistance(track, side, point.distance)) continue;
      const offset = side * (track.roadWidth / 2 + 3.28);
      object.position.set(
        point.x + point.normalX * offset,
        point.elevation + 1.14,
        point.z + point.normalZ * offset,
      );
      object.rotation.y = point.heading;
      object.updateMatrix();
      matrices.push(object.matrix.clone());
    }
  }
  return { geometry, matrices };
}

function createLaneDashMatrices(track: DriveSceneProps["track"]) {
  const geometry = new THREE.BoxGeometry(0.13, 0.024, 3.1);
  const material = new THREE.MeshStandardMaterial({
    color: "#D7D3C7",
    roughness: 0.82,
    emissive: "#27241D",
    emissiveIntensity: 0.16,
  });
  const matrices = track.samples
    .filter((_, index) => index % 13 === 0)
    .map((point) => {
      const object = new THREE.Object3D();
      object.position.set(point.x, point.elevation + 0.068, point.z);
      object.rotation.y = point.heading;
      object.updateMatrix();
      return object.matrix.clone();
    });
  return { geometry, material, matrices };
}

function createScenery(
  track: DriveSceneProps["track"],
  theme: string,
  quality: GraphicsQualityTier,
): ScenicItem[] {
  const items: ScenicItem[] = [];
  const cityTheme = theme === "istanbul" || theme === "ankara";
  const istanbulTheme = theme === "istanbul";
  const sampleStep = GRAPHICS_QUALITY_PRESETS[quality].scenerySampleStep;
  for (let index = 0; index < track.samples.length; index += sampleStep) {
    const point = track.samples[index];
    if (!point) continue;
    for (const side of [-1, 1] as const) {
      const seed = (index * 73 + (side > 0 ? 37 : 11)) % 997;
      const roadsideOffset = cityTheme
        ? istanbulTheme
          ? 7 + (seed % 9)
          : 30 + (seed % 20)
        : (seed % 15) + 8;
      let kind: ScenicKind;
      if (theme === "istanbul" || theme === "ankara") {
        kind = istanbulTheme
          ? seed % 23 === 0
            ? "streetlight"
            : seed % 17 === 0
              ? "park"
              : seed % 4 === 0
                ? "tree"
                : seed % 5 === 0
                  ? "villa"
                  : seed % 9 === 0
                    ? "house"
                    : "city"
          : seed % 5 === 0
            ? "tree"
            : "city";
      }
      else if (theme === "cappadocia") kind = "chimney";
      else if (theme === "pamukkale") kind = "terrace";
      else if (theme === "black-sea") kind = seed % 4 === 0 ? "mountain" : "tree";
      else if (theme === "eastern-mountains") kind = seed % 3 === 0 ? "tree" : "mountain";
      else if (theme === "southeast") kind = "stone-town";
      else kind = seed % 3 === 0 ? "olive" : "rock";
      const offset =
        kind === "park"
          ? 19 + (seed % 10)
          : kind === "villa"
            ? 9 + (seed % 5)
            : kind === "streetlight"
              ? 4 + (seed % 3)
              : roadsideOffset;
      const x = point.x + point.normalX * side * (track.roadWidth / 2 + offset);
      const z = point.z + point.normalZ * side * (track.roadWidth / 2 + offset);
      const tones = kind === "city"
        ? istanbulTheme ? ISTANBUL_CITY_TONES : SCENIC_TONES.city
        : kind === "tree" && istanbulTheme
          ? ISTANBUL_TREE_TONES
          : SCENIC_TONES[kind];
      const scale = kind === "city"
        ? istanbulTheme
          ? 0.68 + (seed % 5) * 0.09
          : 0.42 + (seed % 5) * 0.06
        : kind === "house"
          ? 0.78 + (seed % 4) * 0.08
          : kind === "villa"
            ? 0.92 + (seed % 5) * 0.1
          : kind === "park"
            ? 1.1 + (seed % 3) * 0.12
            : 0.72 + (seed % 8) * 0.12;
      const height = kind === "city"
        ? (istanbulTheme ? 8 : 6) + (seed % 16)
        : kind === "house"
          ? 5 + (seed % 5)
          : kind === "villa"
            ? 8 + (seed % 5)
            : kind === "streetlight"
              ? 10 + (seed % 2)
          : kind === "park"
            ? 16 + (seed % 5)
            : 6 + (seed % 20);
      const roadFacing = Math.atan2(side * point.normalX, side * point.normalZ);
      items.push({
        id: `${index}-${side}`,
        kind,
        distance: point.distance,
        x,
        elevation: point.elevation,
        z,
        scale,
        height,
        rotation:
          kind === "villa" || kind === "house"
            ? roadFacing + ((seed % 5) - 2) * 0.055
            : (seed % 628) / 100,
        tone: tones[seed % tones.length] ?? tones[0]!,
      });
    }
  }
  return items;
}

function ScenicProp({ item }: { item: ScenicItem }) {
  const { kind, height, scale, tone, rotation } = item;
  const buildingWidth = 8 + (height % 6);
  const buildingDepth = 7 + (height % 4);
  return (
    <group position={[item.x, item.elevation, item.z]} rotation={[0, rotation, 0]} scale={scale}>
      {kind === "city" && (
        <>
          <mesh
            position={[0, height / 2, 0]}
            scale={[buildingWidth, height, buildingDepth]}
            geometry={sceneryGeometry.box}
            castShadow
          >
            <meshStandardMaterial color={tone} roughness={0.82} metalness={0.18} />
          </mesh>
          <mesh position={[0, height + 0.22, 0]} scale={[buildingWidth * 0.82, 0.35, buildingDepth * 0.84]} geometry={sceneryGeometry.box}>
            <meshStandardMaterial color="#92784E" metalness={0.45} roughness={0.32} />
          </mesh>
          <mesh position={[0, height * 0.42, -buildingDepth / 2 - 0.025]} scale={[buildingWidth * 0.76, 0.035, 0.025]}>
            <boxGeometry />
            <meshBasicMaterial color="#C39C5B" />
          </mesh>
          <mesh position={[0, height * 0.67, -buildingDepth / 2 - 0.025]} scale={[buildingWidth * 0.76, 0.025, 0.025]}>
            <boxGeometry />
            <meshBasicMaterial color="#B8D0D1" />
          </mesh>
        </>
      )}
      {kind === "tree" && (
        <>
          <mesh position={[0, 2.7, 0]} scale={[0.48, 5.4, 0.48]} geometry={sceneryGeometry.cylinder} castShadow>
            <meshStandardMaterial color="#604B37" roughness={1} />
          </mesh>
          <mesh position={[0, 6.5, 0]} scale={[3.2, 5.6, 3.2]} geometry={sceneryGeometry.cone} castShadow>
            <meshStandardMaterial color={tone} roughness={0.92} />
          </mesh>
          <mesh position={[0, 9.1, 0]} scale={[2.1, 4.1, 2.1]} geometry={sceneryGeometry.cone} castShadow>
            <meshStandardMaterial color={tone} roughness={0.95} />
          </mesh>
        </>
      )}
      {kind === "olive" && (
        <>
          <mesh position={[0, 2, 0]} scale={[0.36, 4, 0.36]} geometry={sceneryGeometry.cylinder}>
            <meshStandardMaterial color="#65543A" roughness={1} />
          </mesh>
          <mesh position={[0, 5, 0]} scale={[3.8, 2.7, 3.2]} geometry={sceneryGeometry.sphere} castShadow>
            <meshStandardMaterial color={tone} roughness={0.95} />
          </mesh>
        </>
      )}
      {kind === "rock" && (
        <mesh position={[0, height / 2, 0]} scale={[height * 0.62, height, height * 0.55]} geometry={sceneryGeometry.rock} castShadow>
          <meshStandardMaterial color={tone} roughness={1} />
        </mesh>
      )}
      {kind === "chimney" && (
        <>
          <mesh position={[0, height / 2, 0]} scale={[height * 0.21, height, height * 0.2]} geometry={sceneryGeometry.cone} castShadow>
            <meshStandardMaterial color={tone} roughness={0.98} />
          </mesh>
          <mesh position={[0, height * 0.73, 0]} scale={[height * 0.27, height * 0.16, height * 0.25]} geometry={sceneryGeometry.sphere}>
            <meshStandardMaterial color="#754B3D" roughness={0.95} />
          </mesh>
        </>
      )}
      {kind === "mountain" && (
        <mesh position={[0, height / 2, 0]} scale={[height * 1.2, height, height * 0.82]} geometry={sceneryGeometry.cone} castShadow>
          <meshStandardMaterial color={tone} roughness={1} />
        </mesh>
      )}
      {kind === "terrace" && (
        <>
          {[0, 1, 2, 3].map((step) => (
            <mesh
              key={step}
              position={[0, step * 0.48 + 0.22, 0]}
              scale={[height * (0.7 + step * 0.24), 0.46, height * 0.72]}
              geometry={sceneryGeometry.box}
              receiveShadow
            >
              <meshStandardMaterial color={tone} roughness={0.22} metalness={0.06} />
            </mesh>
          ))}
        </>
      )}
      {kind === "stone-town" && (
        <>
          <mesh position={[0, height / 2, 0]} scale={[height * 0.85, height, height * 0.7]} geometry={sceneryGeometry.box} castShadow>
            <meshStandardMaterial color={tone} roughness={0.92} />
          </mesh>
          <mesh position={[0, height + 0.5, 0]} scale={[height * 0.66, 1, height * 0.55]} geometry={sceneryGeometry.box}>
            <meshStandardMaterial color="#5B4735" roughness={0.9} />
          </mesh>
        </>
      )}
    </group>
  );
}

type ScenicTransform = {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotation: number;
  color: string;
};

type ScenicLayerDefinition = {
  id: string;
  geometry: THREE.BufferGeometry;
  material: { roughness: number; metalness?: number; emissive?: string; emissiveIntensity?: number };
  items: ScenicTransform[];
};

function buildScenicLayers(items: ScenicItem[]): ScenicLayerDefinition[] {
  const layers = new Map<string, ScenicLayerDefinition>();
  const add = (
    id: string,
    geometry: THREE.BufferGeometry,
    material: ScenicLayerDefinition["material"],
    item: ScenicItem,
    transform: Omit<ScenicTransform, "color"> & Partial<Pick<ScenicTransform, "color">>,
  ) => {
    let layer = layers.get(id);
    if (!layer) {
      layer = { id, geometry, material, items: [] };
      layers.set(id, layer);
    }
    layer.items.push({
      ...transform,
      y: transform.y + item.elevation,
      color: transform.color ?? item.tone,
    });
  };
  const worldPosition = (item: ScenicItem, localX: number, localZ: number) => ({
    x: item.x + localX * Math.cos(item.rotation) + localZ * Math.sin(item.rotation),
    z: item.z - localX * Math.sin(item.rotation) + localZ * Math.cos(item.rotation),
  });
  for (const item of items) {
    const { x, z, height, scale, rotation } = item;
    if (item.kind === "streetlight") {
      add("streetlight-poles", sceneryGeometry.cylinder, { roughness: 0.42, metalness: 0.68 }, item, {
        x, y: height * 0.48, z, sx: 0.13 * scale, sy: height * 0.96, sz: 0.13 * scale, rotation,
      });
      add("streetlight-arms", sceneryGeometry.box, { roughness: 0.38, metalness: 0.64 }, item, {
        x, y: height * 0.91, z, sx: 2.35 * scale, sy: 0.14 * scale, sz: 0.15 * scale, rotation,
      });
      const lamp = worldPosition(item, 0.84 * scale, -0.22 * scale);
      add("streetlight-heads", sceneryGeometry.box, {
        roughness: 0.26,
        metalness: 0.36,
        emissive: "#FFE6A1",
        emissiveIntensity: 0.55,
      }, item, {
        ...lamp, y: height * 0.88, sx: 0.72 * scale, sy: 0.22 * scale, sz: 0.38 * scale,
        rotation, color: "#E7D6A8",
      });
    } else if (item.kind === "city") {
      const width = 8 + (height % 6);
      const depth = 7 + (height % 4);
      add("city", sceneryGeometry.box, { roughness: 0.82, metalness: 0.18 }, item, {
        x, y: height / 2, z, sx: width * scale, sy: height * scale, sz: depth * scale, rotation,
      });
    } else if (item.kind === "villa") {
      const width = 15 + (height % 4);
      const depth = 12 + (height % 3);
      add("villa-gardens", sceneryGeometry.box, { roughness: 0.98 }, item, {
        x, y: 0.07, z, sx: (width + 8) * scale, sy: 0.12, sz: (depth + 10) * scale,
        rotation, color: "#53734C",
      });
      add("villa-plinths", sceneryGeometry.box, { roughness: 0.78 }, item, {
        x, y: 0.42 * scale, z, sx: (width + 1.2) * scale, sy: 0.5 * scale, sz: (depth + 1) * scale,
        rotation, color: "#B8B4A6",
      });
      add("villas", sceneryGeometry.box, { roughness: 0.76 }, item, {
        x, y: height * 0.43 * scale, z, sx: width * scale, sy: height * 0.76 * scale, sz: depth * scale, rotation,
      });
      const upper = worldPosition(item, -width * 0.08 * scale, depth * 0.06 * scale);
      add("villa-upper-floors", sceneryGeometry.box, { roughness: 0.72 }, item, {
        ...upper, y: height * 0.72 * scale, sx: width * 0.72 * scale,
        sy: height * 0.42 * scale, sz: depth * 0.72 * scale, rotation, color: "#E9E4D6",
      });
      add("villa-roofs", sceneryGeometry.box, { roughness: 0.38, metalness: 0.28 }, item, {
        x, y: height * 0.84 * scale, z, sx: (width + 1.5) * scale,
        sy: 0.32 * scale, sz: (depth + 1.5) * scale, rotation, color: "#59656A",
      });
      for (const floor of [0.34, 0.67]) {
        for (const side of [-1, 1] as const) {
          const window = worldPosition(item, side * width * 0.29 * scale, -depth * 0.5 * scale - 0.07);
          add("villa-glass", sceneryGeometry.box, { roughness: 0.2, metalness: 0.22 }, item, {
            ...window, y: height * floor * scale, sx: width * 0.28 * scale,
            sy: height * 0.22 * scale, sz: 0.1, rotation, color: "#7FA8AC",
          });
          const windowWidth = width * 0.28 * scale;
          const windowHeight = height * 0.22 * scale;
          const windowZ = -depth * 0.5 * scale - 0.14;
          const windowCenterX = side * width * 0.29 * scale;
          const horizontalFrame = worldPosition(item, windowCenterX, windowZ);
          for (const frameY of [
            height * floor * scale - windowHeight * 0.52,
            height * floor * scale + windowHeight * 0.52,
          ]) {
            add("villa-window-horizontal-frames", sceneryGeometry.box, { roughness: 0.48, metalness: 0.14 }, item, {
              ...horizontalFrame, y: frameY, sx: windowWidth * 1.08,
              sy: 0.11 * scale, sz: 0.08, rotation, color: "#F2E8D3",
            });
          }
          for (const frameX of [
            windowCenterX - windowWidth * 0.52,
            windowCenterX + windowWidth * 0.52,
          ]) {
            const frame = worldPosition(item, frameX, windowZ);
            add("villa-window-vertical-frames", sceneryGeometry.box, { roughness: 0.48, metalness: 0.14 }, item, {
              ...frame, y: height * floor * scale, sx: 0.11 * scale,
              sy: windowHeight * 1.08, sz: 0.08, rotation, color: "#F2E8D3",
            });
          }
        }
      }
      const balcony = worldPosition(item, 0, -depth * 0.5 * scale - 0.52 * scale);
      add("villa-balconies", sceneryGeometry.box, { roughness: 0.48, metalness: 0.16 }, item, {
        ...balcony, y: height * 0.59 * scale, sx: width * 0.74 * scale,
        sy: 0.16 * scale, sz: 1.15 * scale, rotation, color: "#D5C7AB",
      });
      add("villa-railings", sceneryGeometry.box, { roughness: 0.32, metalness: 0.62 }, item, {
        ...balcony, y: height * 0.66 * scale, sx: width * 0.7 * scale,
        sy: 0.55 * scale, sz: 0.075 * scale, rotation, color: "#738185",
      });
      const garage = worldPosition(item, 0, -depth * 0.5 * scale - 0.08);
      add("villa-garage-doors", sceneryGeometry.box, { roughness: 0.42, metalness: 0.2 }, item, {
        ...garage, y: height * 0.2 * scale, sx: width * 0.28 * scale,
        sy: height * 0.28 * scale, sz: 0.12, rotation, color: "#53636A",
      });
      for (const side of [-1, 1] as const) {
        const column = worldPosition(item, side * width * 0.37 * scale, -depth * 0.5 * scale - 0.32 * scale);
        add("villa-columns", sceneryGeometry.cylinder, { roughness: 0.54 }, item, {
          ...column, y: height * 0.24 * scale, sx: 0.24 * scale,
          sy: height * 0.46 * scale, sz: 0.24 * scale, rotation, color: "#EEE6D6",
        });
        const hedge = worldPosition(item, side * width * 0.42 * scale, -depth * 0.5 * scale - 2.9 * scale);
        add("villa-hedges", sceneryGeometry.box, { roughness: 0.96 }, item, {
          ...hedge, y: 0.9 * scale, sx: width * 0.22 * scale,
          sy: 1.8 * scale, sz: 1.3 * scale, rotation, color: side < 0 ? "#4D744E" : "#64875A",
        });
      }
      const pool = worldPosition(item, width * 0.72 * scale, depth * 0.15 * scale);
      add("villa-pool-coping", sceneryGeometry.box, { roughness: 0.34 }, item, {
        ...pool, y: 0.12, sx: 6.3 * scale, sy: 0.2, sz: 9.2 * scale,
        rotation, color: "#E4DDCA",
      });
      add("villa-pools", sceneryGeometry.box, { roughness: 0.19, metalness: 0.14 }, item, {
        ...pool, y: 0.23, sx: 5.45 * scale, sy: 0.12, sz: 8.35 * scale,
        rotation, color: "#72B9BD",
      });
      const gate = worldPosition(item, 0, -depth * 0.5 * scale - 6.1 * scale);
      add("villa-gates", sceneryGeometry.box, { roughness: 0.38, metalness: 0.62 }, item, {
        ...gate, y: 1.0 * scale, sx: 5.2 * scale, sy: 2.0 * scale,
        sz: 0.12 * scale, rotation, color: "#59696C",
      });
      add("villa-driveways", sceneryGeometry.box, { roughness: 0.84 }, item, {
        ...worldPosition(item, 0, -depth * 0.5 * scale - 3.4 * scale),
        y: 0.11, sx: 4.8 * scale, sy: 0.08, sz: 5.2 * scale,
        rotation, color: "#B9B5A7",
      });
    } else if (item.kind === "house") {
      const width = 9 + (height % 3);
      const depth = 7 + (height % 2);
      add("houses", sceneryGeometry.box, { roughness: 0.92 }, item, {
        x, y: height * scale / 2, z,
        sx: width * scale, sy: height * scale, sz: depth * scale, rotation,
      });
      add("house-roofs", sceneryGeometry.houseRoof, { roughness: 0.9 }, item, {
        x, y: (height + 1.2) * scale, z,
        sx: (width + 0.7) * scale, sy: 2.4 * scale, sz: (depth + 0.7) * scale,
        rotation, color: "#9C5C45",
      });
      for (const windowX of [-1, 1]) {
        const window = worldPosition(item, windowX * width * 0.22 * scale, -depth * 0.5 * scale - 0.06);
        add("house-windows", sceneryGeometry.box, { roughness: 0.3, metalness: 0.08 }, item, {
          ...window, y: height * 0.62 * scale, sx: 1.05 * scale, sy: 1.15 * scale, sz: 0.08,
          rotation, color: "#BDD4D6",
        });
      }
      const door = worldPosition(item, 0, -depth * 0.5 * scale - 0.07);
      add("house-doors", sceneryGeometry.box, { roughness: 0.8 }, item, {
        ...door, y: height * 0.25 * scale, sx: 1.05 * scale, sy: 2.3 * scale, sz: 0.1,
        rotation, color: "#775642",
      });
    } else if (item.kind === "park") {
      add("park-lawns", sceneryGeometry.box, { roughness: 0.98 }, item, {
        x, y: 0.05, z, sx: 25 * scale, sy: 0.1, sz: 22 * scale, rotation,
      });
      const path = worldPosition(item, 0, 1.1 * scale);
      add("park-paths", sceneryGeometry.box, { roughness: 0.9 }, item, {
        ...path, y: 0.12, sx: 3.1 * scale, sy: 0.08, sz: 19 * scale,
        rotation, color: "#C2B99F",
      });
      for (const [index, localX, localZ] of [
        [0, -7, -6],
        [1, 7, -5],
        [2, -7, 7],
      ] as const) {
        const tree = worldPosition(item, localX * scale, localZ * scale);
        add("park-trunks", sceneryGeometry.cylinder, { roughness: 1 }, item, {
          ...tree, y: 2.05 * scale, sx: 0.28 * scale, sy: 4.1 * scale, sz: 0.28 * scale,
          rotation, color: "#604B37",
        });
        add("park-canopies", sceneryGeometry.sphere, { roughness: 0.94 }, item, {
          ...tree, y: 4.75 * scale, sx: 2.15 * scale, sy: 2.1 * scale, sz: 2.05 * scale,
          rotation, color: index % 2 ? "#497A4E" : "#5F8B55",
        });
      }
      const bench = worldPosition(item, 3.4 * scale, 1.1 * scale);
      add("park-benches", sceneryGeometry.box, { roughness: 0.76 }, item, {
        ...bench, y: 0.52 * scale, sx: 2.2 * scale, sy: 0.16 * scale, sz: 0.58 * scale,
        rotation, color: "#785C43",
      });
      add("park-bench-legs", sceneryGeometry.box, { roughness: 0.72, metalness: 0.16 }, item, {
        ...bench, y: 0.25 * scale, sx: 1.9 * scale, sy: 0.48 * scale, sz: 0.12 * scale,
        rotation, color: "#454B47",
      });
    } else if (item.kind === "tree" || item.kind === "olive") {
      const olive = item.kind === "olive";
      add("trunks", sceneryGeometry.cylinder, { roughness: 1 }, item, {
        x, y: (olive ? 2 : 2.7) * scale, z, sx: (olive ? 0.36 : 0.48) * scale, sy: (olive ? 4 : 5.4) * scale, sz: (olive ? 0.36 : 0.48) * scale, rotation,
      });
      add("crowns", sceneryGeometry.sphere, { roughness: 0.94 }, item, {
        x, y: (olive ? 5 : 6.3) * scale, z,
        sx: (olive ? 3.8 : 3.3) * scale, sy: (olive ? 2.7 : 2.8) * scale, sz: (olive ? 3.2 : 3.2) * scale,
        rotation,
      });
      if (!olive) {
        for (const [localX, localZ] of [[-1.65, 0.2], [1.55, -0.35]] as const) {
          const canopy = worldPosition(item, localX * scale, localZ * scale);
          add("canopy-lobes", sceneryGeometry.sphere, { roughness: 0.96 }, item, {
            ...canopy, y: 5.5 * scale, sx: 2.15 * scale, sy: 2.05 * scale, sz: 2.1 * scale,
            rotation, color: item.tone,
          });
        }
      }
    } else if (item.kind === "rock") {
      add("rocks", sceneryGeometry.rock, { roughness: 1 }, item, {
        x, y: (height / 2) * scale, z, sx: height * 0.62 * scale, sy: height * scale, sz: height * 0.55 * scale, rotation,
      });
    } else if (item.kind === "chimney") {
      add("chimneys", sceneryGeometry.cone, { roughness: 0.98 }, item, {
        x, y: (height / 2) * scale, z, sx: height * 0.21 * scale, sy: height * scale, sz: height * 0.2 * scale, rotation,
      });
      add("chimney-caps", sceneryGeometry.sphere, { roughness: 0.95 }, item, {
        x, y: height * 0.73 * scale, z, sx: height * 0.27 * scale, sy: height * 0.16 * scale, sz: height * 0.25 * scale, rotation,
      });
    } else if (item.kind === "mountain") {
      add("mountains", sceneryGeometry.cone, { roughness: 1 }, item, {
        x, y: (height / 2) * scale, z, sx: height * 1.2 * scale, sy: height * scale, sz: height * 0.82 * scale, rotation,
      });
    } else if (item.kind === "terrace") {
      add("terraces", sceneryGeometry.box, { roughness: 0.24, metalness: 0.06 }, item, {
        x, y: 0.38 * scale, z, sx: height * 1.22 * scale, sy: 0.76 * scale, sz: height * 0.72 * scale, rotation,
      });
    } else {
      add("stone-town", sceneryGeometry.box, { roughness: 0.92 }, item, {
        x, y: height * 0.5 * scale, z, sx: height * 0.85 * scale, sy: height * scale, sz: height * 0.7 * scale, rotation,
      });
    }
  }
  return [...layers.values()];
}

function ScenicLayer({ layer, night }: { layer: ScenicLayerDefinition; night: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const map = useMemo(
    () => layer.id === "city" ? getFacadeTexture(night) : null,
    [layer.id, night],
  );
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: "#FFFFFF",
      ...(map ? { map } : {}),
      ...(layer.id === "city" && map && night ? { emissiveMap: map } : {}),
      emissive: layer.id === "city" && night ? "#6B5531" : "#000000",
      emissiveIntensity: layer.id === "city" && night ? 0.16 : 0,
      roughness: layer.material.roughness,
      metalness: layer.material.metalness ?? 0,
      ...(layer.material.emissive ? { emissive: layer.material.emissive } : {}),
      ...(layer.material.emissiveIntensity !== undefined ? { emissiveIntensity: layer.material.emissiveIntensity } : {}),
    }),
    [layer, map, night],
  );
  useEffect(() => {
    if (!mesh.current) return;
    const object = new THREE.Object3D();
    layer.items.forEach((item, index) => {
      object.position.set(item.x, item.y, item.z);
      object.rotation.set(0, item.rotation, 0);
      object.scale.set(item.sx, item.sy, item.sz);
      object.updateMatrix();
      mesh.current?.setMatrixAt(index, object.matrix);
      mesh.current?.setColorAt(index, new THREE.Color(item.color));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    return () => {
      material.dispose();
    };
  }, [layer, map, material]);
  return (
    <instancedMesh
      ref={mesh}
      args={[layer.geometry, material, layer.items.length]}
      castShadow={false}
      receiveShadow={false}
    />
  );
}

function ScenicChunk({
  layers,
  center,
  maxDistance,
  night,
}: {
  layers: ScenicLayerDefinition[];
  center: { x: number; z: number };
  maxDistance: number;
  night: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const camera = useThree((state) => state.camera);
  const elapsed = useRef(0);
  const maxDistanceSquared = maxDistance * maxDistance;

  useFrame((_, delta) => {
    elapsed.current += delta;
    if (elapsed.current < 0.35 || !group.current) return;
    elapsed.current = 0;
    const dx = camera.position.x - center.x;
    const dz = camera.position.z - center.z;
    group.current.visible = dx * dx + dz * dz <= maxDistanceSquared;
  });

  return (
    <group ref={group}>
      {layers.map((layer) => (
        <ScenicLayer key={layer.id} layer={layer} night={night} />
      ))}
    </group>
  );
}

function RegionalScenery({
  track,
  region,
  conditions,
  quality,
  seaLevel,
}: Pick<DriveSceneProps, "track" | "region" | "conditions"> & {
  quality: GraphicsQualityTier;
  seaLevel: number;
}) {
  const items = useMemo(
    () => createScenery(track, region.theme, quality),
    [quality, region.theme, track],
  );
  const chunks = useMemo(() => {
    const chunkLength = 450;
    const grouped = new Map<number, ScenicItem[]>();
    for (const item of items) {
      const index = Math.floor(item.distance / chunkLength);
      const group = grouped.get(index) ?? [];
      group.push(item);
      grouped.set(index, group);
    }
    return [...grouped.entries()].map(([index, chunkItems]) => {
      const center = chunkItems.reduce(
        (result, item) => ({ x: result.x + item.x, z: result.z + item.z }),
        { x: 0, z: 0 },
      );
      center.x /= chunkItems.length;
      center.z /= chunkItems.length;
      return {
        id: index,
        center,
        layers: buildScenicLayers(chunkItems),
      };
    });
  }, [items]);
  const maxDistance = GRAPHICS_QUALITY_PRESETS[quality].sceneryDistance;
  const city = region.theme === "istanbul" || region.theme === "ankara";
  const waterPosition = region.theme === "istanbul" || region.theme === "aegean" ? -315 : 330;
  return (
    <group>
      {region.hasWater && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[waterPosition, seaLevel, 30]}>
            <planeGeometry args={[460, 1080]} />
            <meshPhysicalMaterial color={region.waterColor} metalness={0.36} roughness={0.23} clearcoat={0.85} clearcoatRoughness={0.2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[waterPosition + 52, seaLevel + 0.04, 30]} scale={[0.22, 0.8, 1]}>
            <planeGeometry args={[210, 1080]} />
            <meshBasicMaterial color={region.accentColor} transparent opacity={0.12} />
          </mesh>
        </>
      )}
      {chunks.map((chunk) => (
        <ScenicChunk
          key={chunk.id}
          layers={chunk.layers}
          center={chunk.center}
          maxDistance={maxDistance}
          night={conditions.timeOfDay === "night"}
        />
      ))}
      {city && (
        <group position={[0, 0, -110]}>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 10.5, 0, 0]}>
              <mesh position={[0, 8.2, 0]} castShadow>
                <boxGeometry args={[0.82, 16.4, 1.25]} />
                <meshStandardMaterial color="#697684" metalness={0.48} roughness={0.42} />
              </mesh>
              <mesh position={[0, 15.8, 0.03]}>
                <boxGeometry args={[1.0, 0.24, 1.45]} />
                <meshStandardMaterial color="#D6B36F" emissive="#A36922" emissiveIntensity={0.8} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 14.3, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 21, 10]} />
            <meshStandardMaterial color="#D4C49D" metalness={0.35} />
          </mesh>
          {[-23, 24].map((x) => (
            <mesh key={x} position={[x, 9, -18]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 48, 8]} />
              <meshStandardMaterial color="#8796A1" metalness={0.46} />
            </mesh>
          ))}
        </group>
      )}
      {region.theme === "istanbul" && (
        <BosphorusFerries waterPosition={waterPosition} seaLevel={seaLevel} />
      )}
      {region.theme === "cappadocia" && (
        <group>
          {[[-70, 92, "#C85240"], [52, 112, "#E7C455"], [126, 77, "#7796B1"], [-144, 124, "#BD7896"], [208, 103, "#E2E0D5"]].map(([x, y, color], index) => (
            <group key={index} position={[Number(x), Number(y), -165 - index * 35]}>
              <mesh scale={[3.1, 3.8, 3.1]}>
                <sphereGeometry args={[1, 20, 14]} />
                <meshStandardMaterial color={String(color)} roughness={0.84} />
              </mesh>
              <mesh position={[0, -4.2, 0]}>
                <boxGeometry args={[0.9, 0.8, 0.9]} />
                <meshStandardMaterial color="#5B4636" roughness={0.9} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

function BosphorusFerries({
  waterPosition,
  seaLevel,
}: {
  waterPosition: number;
  seaLevel: number;
}) {
  const ferries = useRef<Array<THREE.Group | null>>([]);
  useFrame((_, delta) => {
    ferries.current.forEach((ferry, index) => {
      if (!ferry) return;
      const direction = index % 2 === 0 ? 1 : -1;
      ferry.position.z += direction * delta * (2.4 + index * 0.4);
      if (ferry.position.z > 390) ferry.position.z = -390;
      if (ferry.position.z < -390) ferry.position.z = 390;
      ferry.position.y = Math.sin(ferry.position.z * 0.025 + index) * 0.12;
    });
  });
  return (
    <group position={[waterPosition + 130, seaLevel, 0]}>
      {[0, 1, 2].map((index) => (
        <group
          key={index}
          ref={(ferry) => { ferries.current[index] = ferry; }}
          position={[index % 2 === 0 ? 0 : 35, 0, -260 + index * 230]}
          rotation={[0, index % 2 === 0 ? 0 : Math.PI, 0]}
        >
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[5.2, 0.85, 15]} />
            <meshStandardMaterial color="#E6E1D6" roughness={0.68} />
          </mesh>
          <mesh position={[0, 1.45, -1.2]}>
            <boxGeometry args={[3.4, 1.35, 5.1]} />
            <meshPhysicalMaterial color="#F1EEE5" roughness={0.42} />
          </mesh>
          <mesh position={[0, 1.85, -1.25]}>
            <boxGeometry args={[3.5, 0.12, 5.2]} />
            <meshStandardMaterial color="#B8493E" />
          </mesh>
          <mesh position={[0, 0.88, -3.75]}>
            <boxGeometry args={[2.2, 0.38, 2.1]} />
            <meshStandardMaterial color="#D0A956" metalness={0.34} roughness={0.42} />
          </mesh>
        </group>
      ))}
      <mesh position={[90, -0.1, 20]}>
        <boxGeometry args={[6, 0.55, 64]} />
        <meshStandardMaterial color="#8B7D67" roughness={0.86} />
      </mesh>
      {[-8, 8].map((side) => (
        <mesh key={side} position={[90 + side * 0.32, 1.1, 20]}>
          <boxGeometry args={[0.22, 2.4, 62]} />
          <meshStandardMaterial color="#68787A" metalness={0.28} roughness={0.68} />
        </mesh>
      ))}
    </group>
  );
}

function FinishLine({ track }: Pick<DriveSceneProps, "track">) {
  const start = useMemo(() => sampleTrackAtDistance(track, 0), [track]);
  return (
    <group position={[start.x, start.elevation + 0.07, start.z]} rotation={[0, start.heading, 0]}>
      {Array.from({ length: 18 }, (_, index) => {
        const cellWidth = track.roadWidth / 18;
        return (
          <mesh
            key={index}
            position={[-track.roadWidth / 2 + cellWidth * (index + 0.5), 0, 0]}
          >
            <boxGeometry args={[cellWidth + 0.015, 0.02, 1.3]} />
            <meshBasicMaterial color={index % 2 ? "#1C2229" : "#F2EDE2"} />
          </mesh>
        );
      })}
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

function EventFlags({ props }: { props: DriveSceneProps }) {
  const { eventDecoration, track } = props;
  if (!eventDecoration) return null;
  return (
    <group>
      {track.checkpoints.map((checkpoint) => {
        const point = sampleTrackAtDistance(track, checkpoint.distance);
        return (
          <group
            key={checkpoint.label}
            position={[point.x, point.elevation, point.z]}
            rotation={[0, point.heading, 0]}
          >
            {[-1, 1].map((side) => (
              <group key={side} position={[side * (track.roadWidth / 2 + 3), 0, 0]}>
                <mesh position={[0, 2.2, 0]}>
                  <cylinderGeometry args={[0.035, 0.045, 4.4, 8]} />
                  <meshStandardMaterial color="#D9CBA9" metalness={0.28} />
                </mesh>
                <mesh position={[0.9, 3.55, 0]}>
                  <planeGeometry args={[1.8, 1.1]} />
                  <meshBasicMaterial
                    color={eventDecoration === "national" ? "#D52D3B" : "#B48A3B"}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                {eventDecoration === "national" && (
                  <>
                    <mesh position={[0.56, 3.55, 0.02]}>
                      <circleGeometry args={[0.22, 16]} />
                      <meshBasicMaterial color="#FFF1D5" />
                    </mesh>
                    <mesh position={[0.64, 3.58, 0.04]}>
                      <circleGeometry args={[0.17, 16]} />
                      <meshBasicMaterial color="#D52D3B" />
                    </mesh>
                  </>
                )}
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function TrackCourse(props: DriveSceneProps & { debugMode?: boolean }) {
  const { track, region, conditions } = props;
  const gl = useThree((state) => state.gl);
  const coastalLevels = useMemo(() => getCoastalSceneLevels(track), [track]);
  const terrainBaseElevation = region.hasWater
    ? coastalLevels.terrainBaseElevation
    : -14;
  const groundPlaneElevation = region.hasWater
    ? coastalLevels.groundPlaneElevation
    : -14.1;
  const asphaltSource = useNonBlockingTexture("/textures/racing-asphalt.jpg");
  const terrainSource = useNonBlockingTexture("/textures/mediterranean-terrain.jpg");
  const asphaltTexture = useMemo(
    () => asphaltSource ? createTintableTerrainTexture(asphaltSource, 198) : null,
    [asphaltSource],
  );
  const terrainTexture = useMemo(
    () => terrainSource ? createTintableTerrainTexture(terrainSource) : null,
    [terrainSource],
  );
  const road = useMemo(
    () => createRibbonGeometry(track, -track.roadWidth / 2, track.roadWidth / 2, 0.025),
    [track],
  );
  const terrain = useMemo(
    () => createTerrainHeightfieldGeometry(track, terrainBaseElevation),
    [terrainBaseElevation, track],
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
  const leftKerb = useMemo(
    () => createRibbonGeometry(track, -track.roadWidth / 2 - 1.45, -track.roadWidth / 2, 0.045, true),
    [track],
  );
  const rightKerb = useMemo(
    () => createRibbonGeometry(track, track.roadWidth / 2, track.roadWidth / 2 + 1.45, 0.045, true),
    [track],
  );
  const leftBarrier = useMemo(() => createBarrierGeometry(track, -1), [track]);
  const rightBarrier = useMemo(() => createBarrierGeometry(track, 1), [track]);
  const leftGuardrail = useMemo(() => createGuardrailGeometry(track, -1), [track]);
  const rightGuardrail = useMemo(() => createGuardrailGeometry(track, 1), [track]);
  const guardrailPosts = useMemo(() => createGuardrailPostMatrices(track), [track]);
  const lanes = useMemo(() => createLaneDashMatrices(track), [track]);
  const rampGeometries = useMemo(
    () => track.ramps.map((ramp) => createRampGeometry(ramp)),
    [track],
  );
  const laneMesh = useRef<THREE.InstancedMesh>(null);
  const guardrailPostMesh = useRef<THREE.InstancedMesh>(null);
  const guardrailPostMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: "#839099",
      metalness: 0.72,
      roughness: 0.36,
    }),
    [],
  );
  const terrainColor = useMemo(() => {
    const base = new THREE.Color(region.groundColor);
    if (conditions.timeOfDay === "day") return base.lerp(new THREE.Color("#76827B"), 0.62);
    if (conditions.timeOfDay === "sunset") return base.lerp(new THREE.Color("#78685C"), 0.36);
    return base;
  }, [conditions.timeOfDay, region.groundColor]);
  const roadColor = getWeather(conditions.weather).roadColor;

  useEffect(() => () => {
    road.dispose();
    terrain.dispose();
    leftRunoff.dispose();
    rightRunoff.dispose();
    pitLane?.dispose();
    pitLaneMarkings.forEach((geometry) => geometry?.dispose());
    leftKerb.dispose();
    rightKerb.dispose();
    rampGeometries.forEach((geometry) => geometry.dispose());
    leftBarrier.dispose();
    rightBarrier.dispose();
    leftGuardrail.dispose();
    rightGuardrail.dispose();
    lanes.geometry.dispose();
    lanes.material.dispose();
    guardrailPosts.geometry.dispose();
    guardrailPostMaterial.dispose();
  }, [
    guardrailPosts.geometry,
    guardrailPostMaterial,
    lanes.geometry,
    lanes.material,
    leftBarrier,
    leftGuardrail,
    leftKerb,
    rightBarrier,
    rightGuardrail,
    rampGeometries,
    road,
    terrain,
    leftRunoff,
    rightRunoff,
    pitLane,
    pitLaneMarkings,
  ]);
  useEffect(() => () => {
    asphaltTexture?.dispose();
    terrainTexture?.dispose();
  }, [asphaltTexture, terrainTexture]);
  useEffect(() => {
    if (!laneMesh.current) return;
    lanes.matrices.forEach((matrix, index) => laneMesh.current?.setMatrixAt(index, matrix));
    laneMesh.current.instanceMatrix.needsUpdate = true;
  }, [lanes.matrices]);
  useEffect(() => {
    if (!guardrailPostMesh.current) return;
    guardrailPosts.matrices.forEach((matrix, index) => {
      guardrailPostMesh.current?.setMatrixAt(index, matrix);
    });
    guardrailPostMesh.current.instanceMatrix.needsUpdate = true;
  }, [guardrailPosts.matrices]);
  useEffect(() => {
    for (const texture of [asphaltTexture, terrainTexture]) {
      if (!texture) continue;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
    }
    asphaltTexture?.repeat.set(1, Math.max(1, track.length / 42));
    terrainTexture?.repeat.set(24, 24);
  }, [asphaltTexture, gl, terrainTexture, track.length]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, groundPlaneElevation, -30]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial
          color={terrainColor}
          map={terrainTexture ?? undefined}
          roughness={0.96}
        />
      </mesh>
      <mesh geometry={terrain} receiveShadow>
        <meshStandardMaterial color={region.groundColor} roughness={0.98} />
      </mesh>
      {!props.debugMode && (
        <RegionalScenery
          track={track}
          region={region}
          conditions={conditions}
          quality={props.graphicsQualityTier}
          seaLevel={coastalLevels.waterLevel}
        />
      )}
      {!props.debugMode && (
        <TracksideDetails
          track={track}
          quality={props.graphicsQualityTier}
          coastal={region.hasWater}
          istanbul={region.theme === "istanbul"}
          showFreeAssets
          night={conditions.timeOfDay === "night"}
          accentColor={region.accentColor}
        />
      )}
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial
          color={roadColor}
          map={asphaltTexture ?? undefined}
          roughness={conditions.weather === "rain" ? 0.2 : 0.86}
          metalness={conditions.weather === "rain" ? 0.42 : 0.03}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={leftRunoff} receiveShadow>
        <meshStandardMaterial color="#B7AD98" roughness={0.98} />
      </mesh>
      <mesh geometry={rightRunoff} receiveShadow>
        <meshStandardMaterial color="#B7AD98" roughness={0.98} />
      </mesh>
      <mesh geometry={leftKerb}>
        <meshStandardMaterial vertexColors roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rightKerb}>
        <meshStandardMaterial vertexColors roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
      {pitLane && (
        <>
          <mesh geometry={pitLane} receiveShadow>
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
      <mesh geometry={leftBarrier} castShadow receiveShadow>
        <meshStandardMaterial color="#4A5662" metalness={0.42} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rightBarrier} castShadow receiveShadow>
        <meshStandardMaterial color="#4A5662" metalness={0.42} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={leftGuardrail} castShadow receiveShadow>
        <meshStandardMaterial color="#B6C0C5" metalness={0.78} roughness={0.28} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rightGuardrail} castShadow receiveShadow>
        <meshStandardMaterial color="#B6C0C5" metalness={0.78} roughness={0.28} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh
        ref={guardrailPostMesh}
        args={[guardrailPosts.geometry, guardrailPostMaterial, guardrailPosts.matrices.length]}
        castShadow
      />
      <instancedMesh
        ref={laneMesh}
        args={[lanes.geometry, lanes.material, lanes.matrices.length]}
        receiveShadow
      />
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
      <FinishLine track={track} />
      <StartGate track={track} />
      <EventFlags props={props} />
      {track.checkpoints.map((checkpoint) => {
        const point = sampleTrackAtDistance(track, checkpoint.distance);
        return (
          <group key={checkpoint.label} position={[point.x, point.elevation, point.z]} rotation={[0, point.heading, 0]}>
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * (track.roadWidth / 2 - 0.35), 1.8, 0]} castShadow>
                <boxGeometry args={[0.14, 3.6, 0.14]} />
                <meshStandardMaterial color={region.accentColor} emissive={region.accentColor} emissiveIntensity={0.16} metalness={0.55} />
              </mesh>
            ))}
            <mesh position={[0, 3.55, 0]} castShadow>
              <boxGeometry args={[track.roadWidth - 0.3, 0.14, 0.15]} />
              <meshStandardMaterial color={region.accentColor} metalness={0.72} roughness={0.28} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function SimulationLoop(props: DriveSceneProps) {
  const accumulator = useRef(0);
  useFrame((_, delta) => {
    if (!props.raceActive) {
      accumulator.current = 0;
      return;
    }
    accumulator.current += Math.min(delta, 0.12);
    while (accumulator.current >= VEHICLE_FIXED_STEP_SECONDS) {
      stepVehicleMotion(
        props.motionRef.current,
        props.controlsRef.current,
        VEHICLE_FIXED_STEP_SECONDS,
        props.track,
        props.conditions.weather,
      );
      stepRaceField(
        props.raceFieldRef.current,
        props.track,
        props.motionRef.current,
        VEHICLE_FIXED_STEP_SECONDS,
        props.controlsRef.current,
      );
      stepRaceMode(
        props.modeRuntimeRef.current,
        props.track,
        props.motionRef.current,
        props.raceFieldRef.current,
        VEHICLE_FIXED_STEP_SECONDS,
      );
      accumulator.current -= VEHICLE_FIXED_STEP_SECONDS;
    }
  });
  return null;
}

function cloneCarScene(scene: THREE.Group, color: string, ghost = false) {
  const clone = scene.clone(true);
  clone.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = true;
    object.receiveShadow = true;
    const update = (material: THREE.Material) => {
      let copy = material.clone();
      const isPaint = material.name.toLowerCase().includes("paint");
      if (
        isPaint &&
        copy instanceof THREE.MeshStandardMaterial &&
        !(copy instanceof THREE.MeshPhysicalMaterial)
      ) {
        const physical = createPhysicalPaintMaterial(copy);
        physical.name = copy.name;
        copy.dispose();
        copy = physical;
      }
      if (copy instanceof THREE.MeshStandardMaterial || copy instanceof THREE.MeshPhysicalMaterial) {
        if (isPaint) {
          copy.map = null;
          copy.color.set(color);
          copy.metalness = 0.84;
          copy.roughness = 0.22;
          copy.needsUpdate = true;
          copy.envMapIntensity = 0.32;
          if (copy instanceof THREE.MeshPhysicalMaterial) {
            copy.clearcoat = 0.94;
            copy.clearcoatRoughness = 0.18;
          }
        }
        if (material.name.toLowerCase().includes("brake")) {
          copy.emissiveIntensity = 0.18;
        }
        if (ghost) {
          copy.color.set("#8BDBE8");
          copy.transparent = true;
          copy.opacity = 0.32;
          copy.depthWrite = false;
          copy.emissive.set("#3AA8C6");
          copy.emissiveIntensity = 0.62;
        }
      }
      return copy;
    };
    object.material = Array.isArray(object.material)
      ? object.material.map(update)
      : update(object.material);
  });
  return clone;
}

type CarSource = "player" | "racer" | "traffic" | "ghost";

type TrackedCarPose = {
  x: number;
  z: number;
  y: number;
  heading: number;
  pitch: number;
  speed: number;
  visible: boolean;
  eliminated: boolean;
};

function readTrackedCarPose(
  props: DriveSceneProps,
  source: Exclude<CarSource, "player">,
  id?: string,
): TrackedCarPose {
  if (source === "racer") {
    const racer = props.raceFieldRef.current.racers.find((entry) => entry.id === id);
    if (!racer) {
      return { x: 0, y: 0, z: 0, heading: 0, pitch: 0, speed: 0, visible: false, eliminated: false };
    }
    const point = sampleTrackAtDistance(props.track, racer.distance);
    return {
      x: point.x + point.normalX * racer.lateralOffset,
      z: point.z + point.normalZ * racer.lateralOffset,
      y: point.elevation,
      heading: point.heading,
      pitch: point.slopeRadians,
      speed: racer.speedMps,
      visible: true,
      eliminated: racer.eliminated,
    };
  }
  if (source === "traffic") {
    const vehicle = props.raceFieldRef.current.traffic.find((entry) => entry.id === id);
    if (!vehicle) {
      return { x: 0, y: 0, z: 0, heading: 0, pitch: 0, speed: 0, visible: false, eliminated: false };
    }
    const point = sampleTrackAtDistance(props.track, vehicle.distance);
    return {
      x: point.x + point.normalX * vehicle.lateralOffset,
      z: point.z + point.normalZ * vehicle.lateralOffset,
      y: point.elevation,
      heading: point.heading,
      pitch: point.slopeRadians,
      speed: vehicle.speedMps,
      visible: true,
      eliminated: false,
    };
  }
  const ghost = props.modeRuntimeRef.current;
  if (ghost.ghostDistance === null || ghost.ghostLateralOffset === null) {
    return { x: 0, y: 0, z: 0, heading: 0, pitch: 0, speed: 0, visible: false, eliminated: false };
  }
  const point = sampleTrackAtDistance(props.track, ghost.ghostDistance);
  return {
    x: point.x + point.normalX * ghost.ghostLateralOffset,
    z: point.z + point.normalZ * ghost.ghostLateralOffset,
    y: point.elevation,
    heading: point.heading,
    pitch: point.slopeRadians,
    speed: 0,
    visible: true,
    eliminated: false,
  };
}

function SimpleRaceCar({
  props,
  source,
  id,
  color,
  scale = 1,
}: {
  props: DriveSceneProps;
  source: Exclude<CarSource, "player">;
  id?: string;
  color: string;
  scale?: number;
}) {
  const car = useRef<THREE.Group>(null);
  const wheels = useRef<THREE.Mesh[]>([]);
  const ghost = source === "ghost";
  const paint = ghost ? "#79DCEB" : color;
  useFrame((_, delta) => {
    if (!car.current) return;
    const pose = readTrackedCarPose(props, source, id);
    car.current.visible = pose.visible;
    if (!pose.visible) return;
    car.current.position.set(pose.x, pose.y + 0.02, pose.z);
    car.current.rotation.y = getVehicleModelYaw(pose.heading);
    car.current.rotation.x = pose.pitch;
    car.current.scale.setScalar(scale);
    for (const wheel of wheels.current) wheel.rotation.x -= (pose.speed * delta) / 0.34;
  });
  const tire = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#101319", roughness: 0.82 }),
    [],
  );
  const alloy = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#AEB9C2", metalness: 0.9, roughness: 0.24 }),
    [],
  );
  const glass = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#122F3B", metalness: 0.46, roughness: 0.14, clearcoat: 0.8 }),
    [],
  );
  const paintMaterial = useMemo(
    () => new THREE.MeshPhysicalMaterial({
      color: paint,
      metalness: 0.82,
      roughness: 0.22,
      clearcoat: 0.92,
      clearcoatRoughness: 0.18,
      transparent: ghost,
      opacity: ghost ? 0.28 : 1,
      emissive: ghost ? "#38AFC6" : "#000000",
      emissiveIntensity: ghost ? 0.72 : 0,
    }),
    [ghost, paint],
  );
  return (
    <group ref={car}>
      <mesh position={[0, 0.58, 0]} material={paintMaterial} castShadow>
        <boxGeometry args={[1.83, 0.56, 4.04, 2, 1, 5]} />
      </mesh>
      <mesh position={[0, 1.02, 0.12]} material={paintMaterial} castShadow>
        <boxGeometry args={[1.34, 0.55, 1.72, 2, 1, 3]} />
      </mesh>
      <mesh position={[0, 1.03, -0.62]} rotation={[0.42, 0, 0]} material={glass}>
        <boxGeometry args={[1.18, 0.42, 0.075]} />
      </mesh>
      <mesh position={[0, 1.03, 0.88]} rotation={[-0.36, 0, 0]} material={glass}>
        <boxGeometry args={[1.14, 0.36, 0.075]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.93, 0.48, -1.28]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.34, 0.34, 0.19, 20]} />
            <primitive object={tire} attach="material" />
          </mesh>
          <mesh
            ref={(node) => { if (node) wheels.current[side < 0 ? 0 : 1] = node; }}
            position={[side * 1.04, 0.48, -1.28]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.20, 0.20, 0.035, 18]} />
            <primitive object={alloy} attach="material" />
          </mesh>
          <mesh position={[side * 0.93, 0.48, 1.28]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.34, 0.34, 0.19, 20]} />
            <primitive object={tire} attach="material" />
          </mesh>
          <mesh
            ref={(node) => { if (node) wheels.current[side < 0 ? 2 : 3] = node; }}
            position={[side * 1.04, 0.48, 1.28]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.20, 0.20, 0.035, 18]} />
            <primitive object={alloy} attach="material" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.30, -2.07]} material={paintMaterial}>
        <boxGeometry args={[1.9, 0.13, 0.28]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.61, 0.70, -2.04]}>
            <boxGeometry args={[0.40, 0.09, 0.055]} />
            <meshBasicMaterial color="#FFF2CC" />
          </mesh>
          <mesh position={[side * 0.60, 0.70, 2.04]}>
            <boxGeometry args={[0.42, 0.09, 0.055]} />
            <meshBasicMaterial color="#F23C40" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.29, 1.52]} material={paintMaterial}>
        <boxGeometry args={[1.75, 0.07, 0.20]} />
      </mesh>
    </group>
  );
}

type FieldCarEntry = {
  source: Exclude<CarSource, "player">;
  id?: string;
  color: string;
  scale: number;
};

function InstancedRaceField(props: DriveSceneProps) {
  const entries = useMemo<FieldCarEntry[]>(() => [
    ...props.raceFieldRef.current.racers.map((racer) => ({
      source: "racer" as const,
      id: racer.id,
      color: racer.color,
      scale: 0.8,
    })),
    ...props.raceFieldRef.current.traffic.map((vehicle) => ({
      source: "traffic" as const,
      id: vehicle.id,
      color: vehicle.color,
      scale: vehicle.kind === "truck" ? 1.12 : vehicle.kind === "minibus" ? 1.02 : 0.9,
    })),
    { source: "ghost", color: "#79DCEB", scale: 1.01 },
  ], [props.raceFieldRef]);
  const body = useRef<THREE.InstancedMesh>(null);
  const cabin = useRef<THREE.InstancedMesh>(null);
  const frontGlass = useRef<THREE.InstancedMesh>(null);
  const rearGlass = useRef<THREE.InstancedMesh>(null);
  const tires = useRef<THREE.InstancedMesh>(null);
  const alloys = useRef<THREE.InstancedMesh>(null);
  const headlights = useRef<THREE.InstancedMesh>(null);
  const taillights = useRef<THREE.InstancedMesh>(null);
  const spoilers = useRef<THREE.InstancedMesh>(null);
  const bodyMaterial = useMemo(
    () => new THREE.MeshPhysicalMaterial({
      color: "#FFFFFF",
      metalness: 0.82,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.2,
      emissive: "#080A0C",
    }),
    [],
  );
  const glassMaterial = useMemo(
    () => new THREE.MeshPhysicalMaterial({
      color: "#173744",
      metalness: 0.42,
      roughness: 0.13,
      clearcoat: 0.85,
    }),
    [],
  );
  const tireMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#101319", roughness: 0.84 }),
    [],
  );
  const alloyMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#AEB9C2", metalness: 0.9, roughness: 0.25 }),
    [],
  );
  const headlightMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#FFF1D2" }),
    [],
  );
  const taillightMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#F23C40" }),
    [],
  );
  const wheelRotation = useRef<number[]>([]);
  const steerAngles = useRef(new Float32Array(entries.length)).current;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const localX = useMemo(() => new THREE.Vector3(1, 0, 0), []);
  const localWheel = useMemo(() => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2), []);
  const steerAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const steerQuat = useMemo(() => new THREE.Quaternion(), []);
  const position = useMemo(() => new THREE.Vector3(), []);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const localOffset = useMemo(() => new THREE.Vector3(), []);
  const rootRotation = useMemo(() => new THREE.Quaternion(), []);
  const rootEuler = useMemo(() => new THREE.Euler(), []);
  const partRotation = useMemo(() => new THREE.Quaternion(), []);
  const spinRotation = useMemo(() => new THREE.Quaternion(), []);

  useEffect(() => {
    entries.forEach((entry, index) => {
      const color = new THREE.Color(entry.color);
      body.current?.setColorAt(index, color);
      cabin.current?.setColorAt(index, color);
      spoilers.current?.setColorAt(index, color);
    });
    if (body.current?.instanceColor) body.current.instanceColor.needsUpdate = true;
    if (cabin.current?.instanceColor) cabin.current.instanceColor.needsUpdate = true;
    if (spoilers.current?.instanceColor) spoilers.current.instanceColor.needsUpdate = true;
  }, [entries]);

  useFrame((_, delta) => {
    if (!body.current || !cabin.current || !frontGlass.current || !rearGlass.current ||
      !tires.current || !alloys.current || !headlights.current || !taillights.current ||
      !spoilers.current) return;
    const apply = (
      mesh: THREE.InstancedMesh,
      index: number,
      origin: THREE.Vector3,
      rotation: THREE.Quaternion,
      local: THREE.Vector3,
      scale: number,
    ) => {
      position.copy(local).applyQuaternion(rotation).add(origin);
      dummy.position.copy(position);
      dummy.quaternion.copy(rotation);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    };
    entries.forEach((entry, index) => {
      const pose = readTrackedCarPose(props, entry.source, entry.id);
      let steer = 0;
      if (entry.source === "racer") {
        const racer = props.raceFieldRef.current.racers.find((e) => e.id === entry.id);
        if (racer && pose.visible && racer.speedMps > 3) {
          const point = sampleTrackAtDistance(props.track, racer.distance);
          const lookAhead = sampleTrackAtDistance(props.track, racer.distance + 8);
          let curvature = lookAhead.heading - point.heading;
          curvature = ((curvature + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
          steer = clamp(curvature * 0.9, -1, 1);
        }
      }
      steerAngles[index] = steer;
      const player = props.motionRef.current;
      const dx = pose.x - player.x;
      const dz = pose.z - player.z;
      const farRacer = entry.source === "racer" && dx * dx + dz * dz > 110 ** 2;
      const scale =
        pose.visible && !pose.eliminated && (entry.source !== "racer" || farRacer)
          ? entry.scale
          : 0;
      origin.set(pose.x, pose.y + 0.02, pose.z);
      rootRotation.setFromEuler(
        rootEuler.set(pose.pitch, getVehicleModelYaw(pose.heading), 0),
      );
      localOffset.set(0, 0.58, 0);
      apply(body.current!, index, origin, rootRotation, localOffset, scale);
      localOffset.set(0, 1.02, 0.12);
      apply(cabin.current!, index, origin, rootRotation, localOffset, scale);
      localOffset.set(0, 1.03, -0.62);
      apply(frontGlass.current!, index, origin, rootRotation, localOffset, scale);
      localOffset.set(0, 1.03, 0.88);
      apply(rearGlass.current!, index, origin, rootRotation, localOffset, scale);
      for (let wheelIndex = 0; wheelIndex < 4; wheelIndex += 1) {
        const side = wheelIndex % 2 === 0 ? -1 : 1;
        const z = wheelIndex < 2 ? -1.28 : 1.28;
        const angleIndex = index * 4 + wheelIndex;
        wheelRotation.current[angleIndex] = (wheelRotation.current[angleIndex] ?? 0) +
          (pose.visible ? pose.speed * delta / 0.34 : 0);
        spinRotation.setFromAxisAngle(localX, wheelRotation.current[angleIndex] ?? 0);
        if (wheelIndex < 2) {
          steerQuat.setFromAxisAngle(steerAxis, steerAngles[index]);
          partRotation.copy(rootRotation).multiply(steerQuat).multiply(localWheel).multiply(spinRotation);
        } else {
          partRotation.copy(rootRotation).multiply(localWheel).multiply(spinRotation);
        }
        localOffset.set(side * 0.93, 0.48, z);
        apply(tires.current!, angleIndex, origin, partRotation, localOffset, scale);
        localOffset.set(side * 1.04, 0.48, z);
        apply(alloys.current!, angleIndex, origin, partRotation, localOffset, scale);
      }
      for (const side of [-1, 1] as const) {
        const lightIndex = index * 2 + (side > 0 ? 1 : 0);
        localOffset.set(side * 0.61, 0.70, -2.04);
        apply(headlights.current!, lightIndex, origin, rootRotation, localOffset, scale);
        localOffset.set(side * 0.60, 0.70, 2.04);
        apply(taillights.current!, lightIndex, origin, rootRotation, localOffset, scale);
      }
      localOffset.set(0, 1.25, 1.73);
      apply(spoilers.current!, index, origin, rootRotation, localOffset, scale);
    });
    for (const mesh of [body.current, cabin.current, frontGlass.current, rearGlass.current, tires.current, alloys.current, headlights.current, taillights.current, spoilers.current]) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  });
  const count = entries.length;
  return (
    <group>
      <instancedMesh ref={body} args={[racerBodyGeometry, bodyMaterial, count]} castShadow frustumCulled={false} />
      <instancedMesh ref={cabin} args={[racerCabinGeometry, bodyMaterial, count]} castShadow frustumCulled={false} />
      <instancedMesh ref={frontGlass} args={[new THREE.BoxGeometry(1.18, 0.42, 0.075), glassMaterial, count]} frustumCulled={false} />
      <instancedMesh ref={rearGlass} args={[new THREE.BoxGeometry(1.14, 0.36, 0.075), glassMaterial, count]} frustumCulled={false} />
      <instancedMesh ref={tires} args={[new THREE.CylinderGeometry(0.34, 0.34, 0.19, 18), tireMaterial, count * 4]} frustumCulled={false} />
      <instancedMesh ref={alloys} args={[new THREE.CylinderGeometry(0.2, 0.2, 0.035, 16), alloyMaterial, count * 4]} frustumCulled={false} />
      <instancedMesh ref={headlights} args={[new THREE.BoxGeometry(0.40, 0.09, 0.055), headlightMaterial, count * 2]} frustumCulled={false} />
      <instancedMesh ref={taillights} args={[new THREE.BoxGeometry(0.42, 0.09, 0.055), taillightMaterial, count * 2]} frustumCulled={false} />
      <instancedMesh ref={spoilers} args={[new THREE.BoxGeometry(1.72, 0.075, 0.2), bodyMaterial, count]} castShadow frustumCulled={false} />
    </group>
  );
}

type DetailedRacerEntry = {
  id: string;
  color: string;
  modelId: import("../data/vehicleModels").VehicleModelId;
  number: number;
  scale: number;
};

type MergedVehiclePart = {
  id: string;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  paint: boolean;
};

function DetailedRacerModel({
  props,
  entry,
}: {
  props: DriveSceneProps;
  entry: DetailedRacerEntry;
}) {
  const modelUrl = getVehicleModelPath(entry.modelId);
  const onProgress = useMemo(
    () => (event: ProgressEvent<EventTarget>) =>
      reportVehicleModelProgress(modelUrl, event.loaded, event.total),
    [modelUrl],
  );
  const gltf = useLoader(GLTFLoader, modelUrl, configureVehicleGLTFLoader, onProgress);
  useEffect(() => markVehicleModelLoaded(modelUrl), [gltf.scene, modelUrl]);
  const parts = useMemo<MergedVehiclePart[]>(() => {
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const rootInverse = root.matrixWorld.clone().invert();
    const buckets = new Map<string, {
      sourceMaterial: THREE.Material;
      geometries: THREE.BufferGeometry[];
    }>();

    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const sourceMaterial = Array.isArray(object.material)
        ? object.material[0]
        : object.material;
      if (!sourceMaterial) return;
      const materialId = sourceMaterial.name || sourceMaterial.uuid;
      let bucket = buckets.get(materialId);
      if (!bucket) {
        bucket = { sourceMaterial, geometries: [] };
        buckets.set(materialId, bucket);
      }
      const geometry = object.geometry.clone();
      geometry.applyMatrix4(rootInverse.clone().multiply(object.matrixWorld));
      bucket.geometries.push(geometry);
    });

    return [...buckets.entries()].map(([id, bucket]) => {
      const geometry = mergeGeometries(bucket.geometries, false);
      bucket.geometries.forEach((item) => item.dispose());
      if (!geometry) {
        throw new Error(`Could not combine the ${bucket.sourceMaterial.name} vehicle parts.`);
      }
      const paint = bucket.sourceMaterial.name.toLowerCase().includes("paint");
      const material = bucket.sourceMaterial.clone();
      if (
        paint &&
        (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial)
      ) {
        material.color.set("#FFFFFF");
        material.map = null;
        material.metalness = 0.84;
        material.roughness = 0.22;
        material.needsUpdate = true;
      }
      return { id, geometry, material, paint };
    });
  }, [gltf.scene]);
  const meshes = useRef<Array<THREE.InstancedMesh | null>>([]);
  const numberCar = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const white = useMemo(() => new THREE.Color("#FFFFFF"), []);
  const eliminationElapsed = useRef(0);
  const numberGeometry = useMemo(
    () => createRaceNumberGeometry(entry.number),
    [entry.number],
  );

  useEffect(() => {
    parts.forEach((part, partIndex) => {
      const mesh = meshes.current[partIndex];
      if (!mesh) return;
      mesh.setColorAt(0, part.paint ? new THREE.Color(entry.color) : white);
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    });
  }, [entry.color, parts, white]);

  useEffect(() => () => {
    parts.forEach((part) => {
      part.geometry.dispose();
      part.material.dispose();
    });
  }, [parts]);
  useEffect(() => () => numberGeometry.dispose(), [numberGeometry]);

  useFrame((_, delta) => {
    const pose = readTrackedCarPose(props, "racer", entry.id);
    const player = props.motionRef.current;
    const dx = pose.x - player.x;
    const dz = pose.z - player.z;
    const nearForDetailedModel = dx * dx + dz * dz <= 110 ** 2;
    if (pose.eliminated) eliminationElapsed.current += Math.max(0, delta);
    else eliminationElapsed.current = 0;
    const fade = pose.eliminated
      ? Math.max(0, 1 - eliminationElapsed.current / 1.35)
      : 1;
    const shouldRender =
      pose.visible && (nearForDetailedModel || (pose.eliminated && fade > 0));
    dummy.position.set(pose.x, pose.y + 0.02, pose.z);
    dummy.rotation.set(pose.pitch, getVehicleModelYaw(pose.heading), 0);
    dummy.scale.setScalar(shouldRender ? entry.scale * fade : 0);
    dummy.updateMatrix();
    meshes.current.forEach((mesh) => {
      if (mesh) {
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) {
          if (pose.eliminated && !material.transparent) {
            material.transparent = true;
            material.depthWrite = false;
            material.needsUpdate = true;
          }
          if (pose.eliminated) material.opacity = fade;
        }
        mesh.setMatrixAt(0, dummy.matrix);
        mesh.instanceMatrix.needsUpdate = true;
      }
    });
    if (numberCar.current) {
      numberCar.current.visible = shouldRender;
      numberCar.current.position.set(pose.x, pose.y + 0.02, pose.z);
      numberCar.current.rotation.set(pose.pitch, getVehicleModelYaw(pose.heading), 0);
      numberCar.current.scale.setScalar(shouldRender ? entry.scale * fade : 0);
    }
  });

  return (
    <group>
      {parts.map((part, index) => (
        <instancedMesh
          key={part.id}
          ref={(mesh) => { meshes.current[index] = mesh; }}
          args={[part.geometry, part.material, 1]}
          castShadow
          receiveShadow
          frustumCulled={false}
        />
      ))}
      <group ref={numberCar}>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            geometry={numberGeometry}
            position={[side * 1.01, 0.64, 0.02]}
            rotation={[0, side * Math.PI / 2, 0]}
          >
            <meshBasicMaterial color="#FFF4D8" side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function DetailedRacerField(props: DriveSceneProps) {
  const entries = useMemo<DetailedRacerEntry[]>(
    () => props.raceFieldRef.current.racers.map((racer) => ({
      id: racer.id,
      color: racer.color,
      modelId: racer.modelId,
      number: racer.number,
      scale: 0.94,
    })),
    [props.raceFieldRef, props.raceFieldRef.current],
  );
  return (
    <group>
      {entries.map((entry) => (
        <DetailedRacerModel key={entry.id} entry={entry} props={props} />
      ))}
    </group>
  );
}

function RaceCar({
  props,
  source,
  id,
  color,
  scale = 1,
}: {
  props: DriveSceneProps;
  source: CarSource;
  id?: string;
  color: string;
  scale?: number;
}) {
  const modelId = source === "player" ? getVehicleModelId(props.vehicle) : "supercar";
  const modelUrl = getVehicleModelPath(modelId);
  const onProgress = useMemo(
    () => (event: ProgressEvent<EventTarget>) =>
      reportVehicleModelProgress(modelUrl, event.loaded, event.total),
    [modelUrl],
  );
  const gltf = useLoader(GLTFLoader, modelUrl, configureVehicleGLTFLoader, onProgress);
  useEffect(() => markVehicleModelLoaded(modelUrl), [gltf.scene, modelUrl]);
  const model = useMemo(() => cloneCarScene(gltf.scene, color, source === "ghost"), [color, gltf.scene, source]);
  const car = useRef<THREE.Group>(null);
  const nitroEffect = useRef<THREE.Group>(null);
  const nitroClock = useRef(0);
  const wheels = useMemo(() => {
    const nodes: { object: THREE.Object3D; isFront: boolean }[] = [];
    model.traverse((object) => {
      if (object.name.startsWith("Wheel_")) {
        const nameLower = object.name.toLowerCase();
        nodes.push({ object, isFront: nameLower.includes("front") });
      }
    });
    return nodes;
  }, [model]);
  const brakeLightMaterials = useMemo(() => {
    const materials: THREE.Material[] = [];
    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || !object.name.toLowerCase().includes("brake")) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        materials.push(material);
      }
    });
    return materials;
  }, [model]);
  useFrame((_, delta) => {
    if (!car.current) return;
    nitroClock.current += delta * 22;
    let x = 0;
    let z = 0;
    let heading = 0;
    let speed = 0;
    let y = 0.02;
    let pitch = 0;
    let visible = true;
    if (source === "player") {
      const motion = props.motionRef.current;
      const brakeLightsOn =
        props.controlsRef.current.brake && !props.controlsRef.current.throttle;
      for (const material of brakeLightMaterials) {
        if (
          material instanceof THREE.MeshStandardMaterial ||
          material instanceof THREE.MeshPhysicalMaterial
        ) {
          material.emissiveIntensity = brakeLightsOn ? 2.4 : 0.18;
        }
      }
      x = motion.x;
      z = motion.z;
      heading = motion.heading;
      speed = motion.speedMps;
      y += motion.trackElevation;
      pitch =
        motion.trackPitchRadians +
        (motion.airborne
          ? motion.bodyPitch + motion.verticalSpeed * 0.012
          : 0);
      const steer = getSteeringAngle(
        motion.speedMps,
        motion.steeringInput,
      );
      for (const wheel of wheels) {
        if (wheel.isFront) {
          wheel.object.rotation.y = steer;
        }
      }
      y += motion.height;
      car.current.rotation.z = motion.airborne
        ? -motion.steeringInput * 0.04 + motion.bodyRoll
        : 0;
      if (nitroEffect.current) {
        nitroEffect.current.visible = motion.nitroActive;
        if (motion.nitroActive) {
          const pulse = 1 + Math.sin(nitroClock.current) * 0.08;
          nitroEffect.current.scale.set(pulse, 0.94 + pulse * 0.08, pulse);
        }
      }
    } else if (source === "racer") {
      const racer = props.raceFieldRef.current.racers.find((entry) => entry.id === id);
      if (!racer || racer.eliminated) {
        visible = false;
      } else {
        const point = sampleTrackAtDistance(props.track, racer.distance);
        x = point.x + point.normalX * racer.lateralOffset;
        y = point.elevation + 0.02;
        z = point.z + point.normalZ * racer.lateralOffset;
        heading = point.heading;
        pitch = point.slopeRadians;
        speed = racer.speedMps;
      }
    } else if (source === "traffic") {
      const vehicle = props.raceFieldRef.current.traffic.find((entry) => entry.id === id);
      if (!vehicle) {
        visible = false;
      } else {
        const point = sampleTrackAtDistance(props.track, vehicle.distance);
        x = point.x + point.normalX * vehicle.lateralOffset;
        y = point.elevation + 0.02;
        z = point.z + point.normalZ * vehicle.lateralOffset;
        heading = point.heading;
        pitch = point.slopeRadians;
        speed = vehicle.speedMps;
      }
    } else {
      const ghost = props.modeRuntimeRef.current;
      if (ghost.ghostDistance === null || ghost.ghostLateralOffset === null) {
        visible = false;
      } else {
        const point = sampleTrackAtDistance(props.track, ghost.ghostDistance);
        x = point.x + point.normalX * ghost.ghostLateralOffset;
        y = point.elevation + 0.02;
        z = point.z + point.normalZ * ghost.ghostLateralOffset;
        heading = point.heading;
        pitch = point.slopeRadians;
      }
    }
    car.current.visible = visible;
    if (!visible) return;
    car.current.position.set(x, y, z);
    car.current.rotation.y = getVehicleModelYaw(heading);
    car.current.rotation.x = pitch;
    if (source !== "player") car.current.rotation.z = 0;
    car.current.scale.set(scale, scale, scale);
    const wheelDirection =
      source === "player" && props.motionRef.current.reverse ? -1 : 1;
    for (const wheel of wheels) {
      wheel.object.rotation.x -= (speed * wheelDirection * delta) / 0.34;
    }
  });
  return (
    <group ref={car}>
      <primitive object={model} />
      {source === "player" && (
        <group ref={nitroEffect} position={[0, 0.22, 1.55]} visible={false}>
          {[-0.43, 0.43].map((side) => (
            <group key={side} position={[side, 0, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.19, 1.7, 10]} />
                <meshBasicMaterial
                  color="#FF54D9"
                  transparent
                  opacity={0.42}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.095, 1.1, 10]} />
                <meshBasicMaterial
                  color="#BDF8FF"
                  transparent
                  opacity={0.96}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

type NitroTrailParticle = {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  lifetime: number;
};

function NitroTrail({ motionRef }: Pick<DriveSceneProps, "motionRef">) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const particleCount = 56;
  const particles = useMemo<NitroTrailParticle[]>(
    () => Array.from({ length: particleCount }, () => ({
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      life: 0,
      lifetime: 0.38,
    })),
    [],
  );
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 7, 5), []);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({
      color: "#FFFFFF",
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const magenta = useMemo(() => new THREE.Color("#FF4FCE"), []);
  const cyan = useMemo(() => new THREE.Color("#8CEBFF"), []);
  const cursor = useRef(0);
  const seed = useRef(17);
  const emitTimer = useRef(0);

  useEffect(() => {
    if (!mesh.current) return;
    for (let index = 0; index < particleCount; index += 1) {
      mesh.current.setColorAt(index, index % 2 === 0 ? magenta : cyan);
    }
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [cyan, geometry, magenta, material]);

  useFrame((_, delta) => {
    const trail = mesh.current;
    if (!trail) return;
    const motion = motionRef.current;
    const step = Math.min(delta, 0.06);
    const random = () => {
      seed.current += 1;
      const value = Math.sin(seed.current * 127.1) * 43758.5453;
      return value - Math.floor(value);
    };

    if (motion.nitroActive) {
      emitTimer.current += step;
      while (emitTimer.current >= 0.032) {
        emitTimer.current -= 0.032;
        const particle = particles[cursor.current];
        cursor.current = (cursor.current + 1) % particleCount;
        if (!particle) continue;
        const side = (random() - 0.5) * 0.9;
        const forward = getVehicleForwardVector(motion.heading);
        const right = getVehicleRightVector(motion.heading);
        const rearX = -forward.x;
        const rearZ = -forward.z;
        particle.position.set(
          motion.x + rearX * 1.72 + right.x * side,
          motion.trackElevation + motion.height + 0.32 + random() * 0.28,
          motion.z + rearZ * 1.72 + right.z * side,
        );
        const drift = (random() - 0.5) * 2.4;
        const tailSpeed = 9 + motion.speedMps * 0.12;
        particle.velocity.set(
          rearX * tailSpeed + right.x * drift,
          0.2 + random() * 0.8,
          rearZ * tailSpeed + right.z * drift,
        );
        particle.lifetime = 0.3 + random() * 0.18;
        particle.life = particle.lifetime;
      }
    } else {
      emitTimer.current = 0;
    }

    particles.forEach((particle, index) => {
      if (particle.life > 0) {
        particle.life = Math.max(0, particle.life - step);
        particle.position.addScaledVector(particle.velocity, step);
        particle.velocity.multiplyScalar(0.985);
      }
      const intensity = particle.life / particle.lifetime;
      dummy.position.copy(particle.position);
      dummy.scale.setScalar(particle.life > 0 ? 0.2 * intensity : 0);
      dummy.updateMatrix();
      trail.setMatrixAt(index, dummy.matrix);
    });
    trail.visible = motion.nitroActive || particles.some((particle) => particle.life > 0);
    trail.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, particleCount]}
      frustumCulled={false}
      renderOrder={2}
    />
  );
}

function AiRacerRoadEffects(props: DriveSceneProps) {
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
      const nearPlayer = dx * dx + dz * dz <= 110 ** 2;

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

function RaceFieldCars(props: DriveSceneProps) {
  return (
    <group>
      <DetailedRacerField {...props} />
      <InstancedRaceField {...props} />
      <AiRacerRoadEffects {...props} />
    </group>
  );
}

function FollowCamera(props: DriveSceneProps) {
  const { camera } = useThree();
  const viewport = useThree((state) => state.size);
  const desired = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const shakeOffset = useMemo(() => new THREE.Vector3(), []);
  const initialized = useRef(false);
  const shakeElapsed = useRef(0);
  const shakeIntensity = useRef(0);
  useFrame((_, delta) => {
    const motion = props.motionRef.current;
    const { x, z, heading } = motion;
    const forward = getVehicleForwardVector(heading);
    const right = getVehicleRightVector(heading);
    const speedRatio = THREE.MathUtils.clamp(
      motion.speedMps / Math.max(props.vehicle.maxSpeedMps, 1),
      0,
      1,
    );
    const isHood = props.cameraMode === "hood";
    const isCockpit = props.cameraMode === "cockpit";
    const portrait = viewport.height > viewport.width;
    const portraitScale = portrait ? 1.12 : 1;
    const distance =
      (props.cameraMode === "wide" ? 15.5 : props.cameraMode === "close" ? 6.7 : 10.4) *
      portraitScale /
      props.photoCamera.zoom;
    const height =
      (props.cameraMode === "wide" ? 7.8 : props.cameraMode === "close" ? 2.9 : 4.2) *
        portraitScale +
      props.photoCamera.height;
    const localZ = isHood ? -0.28 : isCockpit ? -0.44 : distance;
    const offsetX = -forward.x * localZ + right.x * props.photoCamera.side;
    const offsetZ = -forward.z * localZ + right.z * props.photoCamera.side;
    const cameraHeight = isHood ? 1.65 : isCockpit ? 1.18 : height;
    desired.set(
      x + offsetX,
      motion.trackElevation + cameraHeight + props.photoCamera.height,
      z + offsetZ,
    );
    const lookDistance = isHood ? 13 : isCockpit ? 20 : 4.8 + speedRatio * 1.6;
    desiredTarget.set(
      x + forward.x * lookDistance + right.x * props.photoCamera.side,
      motion.trackElevation + 0.72 + props.photoCamera.height,
      z + forward.z * lookDistance + right.z * props.photoCamera.side,
    );

    // Kamera sarsıntısı: çarpışma ve yüksek hızda
    if (motion.collisionCooldown > 0 || (motion.speedMps > 40 && motion.drifting)) {
      shakeElapsed.current = 0;
      shakeIntensity.current = Math.max(
        shakeIntensity.current,
        motion.collisionCooldown > 0 ? 0.15 : 0.06,
      );
    }
    if (shakeIntensity.current > 0.005) {
      shakeElapsed.current += delta;
      const decay = Math.exp(-shakeElapsed.current * 8);
      const shake = shakeIntensity.current * decay;
      shakeOffset.set(
        (Math.sin(shakeElapsed.current * 45) * shake) / 2,
        (Math.cos(shakeElapsed.current * 33) * shake) / 3,
        (Math.sin(shakeElapsed.current * 57) * shake) / 4,
      );
      shakeIntensity.current = shake;
    } else {
      shakeOffset.set(0, 0, 0);
      shakeIntensity.current = 0;
    }

    if (!initialized.current) {
      target.copy(desiredTarget);
      camera.position.copy(desired);
      initialized.current = true;
    } else {
      target.lerp(desiredTarget, 1 - Math.exp(-delta * 8));
      camera.position.lerp(desired, 1 - Math.exp(-delta * 6));
    }
    camera.position.add(shakeOffset);
    if (camera instanceof THREE.PerspectiveCamera) {
      const racingFov = portrait ? 76 : 68;
      camera.fov = THREE.MathUtils.clamp(
        racingFov / props.photoCamera.zoom +
          speedRatio * 6 +
          (motion.nitroActive ? 7 : 0),
        35,
        82,
      );
      camera.updateProjectionMatrix();
    }
    camera.lookAt(target);
    camera.rotation.z = THREE.MathUtils.damp(camera.rotation.z, 0, 4.2, delta);
  });
  return null;
}

function VehicleDirectionDebug({ motionRef }: Pick<DriveSceneProps, "motionRef">) {
  const forwardDirection = useMemo(() => new THREE.Vector3(), []);
  const velocityDirection = useMemo(() => new THREE.Vector3(), []);
  const forwardArrow = useMemo(
    () => new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(), 3, 0x45e7ff, 0.72, 0.42),
    [],
  );
  const velocityArrow = useMemo(
    () => new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(), 2, 0xffd15c, 0.58, 0.34),
    [],
  );

  useFrame(() => {
    const motion = motionRef.current;
    const forward = getVehicleForwardVector(motion.heading);
    const right = getVehicleRightVector(motion.heading);
    const velocity = getVehicleVelocityVector(motion);
    const velocityLength = Math.hypot(velocity.x, velocity.z);

    forwardArrow.position.set(motion.x, motion.height + 2.15, motion.z);
    forwardDirection.set(forward.x, 0, forward.z).normalize();
    forwardArrow.setDirection(forwardDirection);
    forwardArrow.setLength(3, 0.72, 0.42);

    velocityArrow.position.set(
      motion.x + right.x * 0.48,
      motion.height + 2.15,
      motion.z + right.z * 0.48,
    );
    velocityArrow.visible = velocityLength > 0.05;
    if (velocityLength > 0.05) {
      velocityDirection.set(velocity.x, 0, velocity.z).normalize();
      velocityArrow.setDirection(velocityDirection);
      velocityArrow.setLength(
        THREE.MathUtils.clamp(velocityLength * 0.22, 0.7, 4.5),
        0.58,
        0.34,
      );
    }
  });

  return (
    <>
      <primitive object={forwardArrow} />
      <primitive object={velocityArrow} />
    </>
  );
}

function TrackDebugCamera({ track }: Pick<DriveSceneProps, "track">) {
  const camera = useThree((state) => state.camera);
  const viewport = useThree((state) => state.size);
  const bounds = useMemo(() => {
    const minX = Math.min(...track.samples.map((point) => point.x));
    const maxX = Math.max(...track.samples.map((point) => point.x));
    const minZ = Math.min(...track.samples.map((point) => point.z));
    const maxZ = Math.max(...track.samples.map((point) => point.z));
    return {
      centerX: (minX + maxX) / 2,
      centerZ: (minZ + maxZ) / 2,
      width: maxX - minX + track.roadWidth + 80,
      depth: maxZ - minZ + track.roadWidth + 80,
    };
  }, [track]);
  useEffect(() => {
    camera.position.set(bounds.centerX, 900, bounds.centerZ);
    camera.up.set(0, 0, -1);
    camera.lookAt(bounds.centerX, 0, bounds.centerZ);
    if (camera instanceof THREE.OrthographicCamera) {
      camera.near = 0.3;
      camera.far = 1500;
      camera.zoom = Math.min(viewport.width / bounds.width, viewport.height / bounds.depth) * 0.9;
    } else if (camera instanceof THREE.PerspectiveCamera) {
      camera.near = 0.3;
      camera.far = 1500;
    }
    camera.updateProjectionMatrix();
  }, [bounds, camera, viewport.height, viewport.width]);
  return null;
}

const SKY_VERTEX_SHADER = `
  varying vec3 vSkyDirection;
  void main() {
    vSkyDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = `
  varying vec3 vSkyDirection;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uHaze;
  uniform float uNight;
  uniform vec3 uNightColor;
  void main() {
    float height = clamp(vSkyDirection.y, -0.2, 1.0);
    float skyBlend = smoothstep(-0.12, 0.88, height);
    float horizonGlow = exp(-pow((height - 0.02) * 5.2, 2.0));
    vec3 sky = mix(uHorizon, uZenith, skyBlend);
    sky = mix(sky, uHaze, horizonGlow * 0.42);
    vec3 nightSky = mix(uHorizon, uNightColor, skyBlend);
    sky = mix(sky, nightSky, uNight);
    gl_FragColor = vec4(sky, 1.0);
    #include <colorspace_fragment>
  }
`;

function SkyDome({ props }: { props: DriveSceneProps }) {
  const mesh = useRef<THREE.Mesh>(null);
  const camera = useThree((state) => state.camera);
  const uniforms = useMemo(() => {
    const base = new THREE.Color(
      getRegionSky(props.region, props.conditions.timeOfDay, props.conditions.weather),
    );
    const zenith = base.clone().lerp(new THREE.Color("#5CA3CF"), 0.2);
    const horizon = base.clone().lerp(new THREE.Color("#EDF5F3"), 0.44);
    const haze = getWeather(props.conditions.weather).fogDensity > 0.35
      ? new THREE.Color(getWeather(props.conditions.weather).skyTint)
      : horizon.clone();
    const night = props.conditions.timeOfDay === "night" ? 1 : 0;
    const nightColor = new THREE.Color("#081321");
    return {
      uZenith: { value: zenith },
      uHorizon: { value: horizon },
      uHaze: { value: haze },
      uNight: { value: night },
      uNightColor: { value: nightColor },
    };
  }, [
    props.conditions.timeOfDay,
    props.conditions.weather,
    props.region,
  ]);

  useFrame(() => {
    if (mesh.current) mesh.current.position.copy(camera.position);
  });

  return (
    <mesh
      ref={mesh}
      frustumCulled={false}
      renderOrder={-100}
    >
      <sphereGeometry args={[620, 32, 20]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={SKY_VERTEX_SHADER}
        fragmentShader={SKY_FRAGMENT_SHADER}
        side={THREE.BackSide}
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

function MovingSkyObjects({ props }: { props: DriveSceneProps }) {
  const layer = useRef<THREE.Group>(null);
  const cloudDrift = useRef<THREE.Group>(null);
  const camera = useThree((state) => state.camera);
  const night = props.conditions.timeOfDay === "night";
  useFrame((_, delta) => {
    if (!layer.current || !cloudDrift.current) return;
    layer.current.position.set(camera.position.x, 0, camera.position.z);
    cloudDrift.current.position.x =
      ((cloudDrift.current.position.x + delta * 0.48 + 135) % 270) - 135;
  });
  return (
    <group ref={layer} frustumCulled={false}>
      {!night && (
        <mesh position={[72, 104, -320]}>
          <sphereGeometry args={[8, 16, 12]} />
          <meshBasicMaterial color={props.conditions.timeOfDay === "sunset" ? "#FFD69B" : "#FFF0C6"} />
        </mesh>
      )}
      <group ref={cloudDrift}>
        {[
          [-82, 72, -260, 1.0],
          [-22, 84, -340, 0.72],
          [63, 69, -290, 0.9],
          [118, 91, -390, 0.66],
        ].map(([x, y, z, scale], index) => (
          <group key={index} position={[x!, y!, z!]} scale={scale!}>
            {[-1, 0, 1].map((offset) => (
              <mesh key={offset} position={[offset * 4.2, Math.abs(offset) === 1 ? 0.2 : 0, 0]}>
                <sphereGeometry args={[4.1 + (index % 2), 12, 8]} />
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

function WeatherParticles({
  condition,
  motionRef,
  quality,
}: {
  condition: DriveSceneProps["conditions"]["weather"];
  motionRef: DriveSceneProps["motionRef"];
  quality: GraphicsQualityTier;
}) {
  const particles = useRef<THREE.Points>(null);
  const count = condition === "clear" || condition === "fog" || condition === "wind"
    ? 0
    : GRAPHICS_QUALITY_PRESETS[quality].weatherParticles;
  const geometry = useMemo(() => {
    const values = new Float32Array(Math.max(1, count) * 3);
    let seed = 537;
    for (let index = 0; index < values.length; index += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      values[index] = (seed / 4294967296 - 0.5) * (index % 3 === 1 ? 28 : 74);
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.BufferAttribute(values, 3));
    return result;
  }, [count]);
  useFrame((_, delta) => {
    if (!particles.current || count === 0) return;
    const values = particles.current.geometry.getAttribute("position") as THREE.BufferAttribute;
    const speed = condition === "snow" ? 2.6 : condition === "dust" ? 9 : 30;
    for (let index = 0; index < count; index += 1) {
      let y = values.getY(index) - speed * delta;
      if (y < -14) y = 14;
      values.setY(index, y);
    }
    values.needsUpdate = true;
    const { x, z } = motionRef.current;
    particles.current.position.set(x, 3, z);
  });
  useEffect(() => () => geometry.dispose(), [geometry]);
  return count > 0 ? (
    <points ref={particles} geometry={geometry}>
      <pointsMaterial
        color={condition === "dust" ? "#D3A56E" : condition === "snow" ? "#E5F4FF" : "#B9DBEC"}
        size={condition === "snow" ? 0.16 : condition === "dust" ? 0.11 : 0.055}
        transparent
        opacity={condition === "rain" ? 0.68 : 0.8}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  ) : null;
}

function AdaptiveQuality({
  mode,
  tier,
  onTierChange,
}: {
  mode: DriveSceneProps["graphicsQualityMode"];
  tier: GraphicsQualityTier;
  onTierChange: (tier: GraphicsQualityTier) => void;
}) {
  const setDpr = useThree((state) => state.setDpr);
  const averageFrameSeconds = useRef(1 / 60);
  const elapsed = useRef(0);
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
    elapsed.current += delta;
    if (elapsed.current < 1) return;
    const sampleSeconds = elapsed.current;
    elapsed.current = 0;
    state.current = advanceAdaptiveQuality(
      state.current,
      1 / averageFrameSeconds.current,
      sampleSeconds,
    );
    if (state.current.tier !== tier) onTierChange(state.current.tier);
  });
  return null;
}

function VehicleStudioEnvironment() {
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

function SceneContents(props: DriveSceneProps & { debugMode?: boolean; driveDebug?: boolean }) {
  const sky = getRegionSky(props.region, props.conditions.timeOfDay, props.conditions.weather);
  const weather = getWeather(props.conditions.weather);
  const night = props.conditions.timeOfDay === "night";
  return (
    <>
      {!props.debugMode && (
        <AdaptiveQuality
          mode={props.graphicsQualityMode}
          tier={props.graphicsQualityTier}
          onTierChange={props.onGraphicsQualityChange}
        />
      )}
      {!props.debugMode && <SimulationLoop {...props} />}
      {!props.debugMode && <VehicleStudioEnvironment />}
      <color attach="background" args={[props.debugMode ? "#DCE7DE" : sky]} />
      {!props.debugMode && (
        <>
          <SkyDome props={props} />
          <MovingSkyObjects props={props} />
        </>
      )}
      {!props.debugMode && (
        <fog
          attach="fog"
          args={[
            weather.fogDensity > 0.12 ? weather.skyTint : sky,
            weather.fogDensity > 0.5
              ? 24
              : GRAPHICS_QUALITY_PRESETS[props.graphicsQualityTier].fogNear,
            weather.fogDensity > 0.5
              ? 145
              : GRAPHICS_QUALITY_PRESETS[props.graphicsQualityTier].fogFar,
          ]}
        />
      )}
      {props.debugMode && <ambientLight intensity={2} />}
      {!props.debugMode && (
        <>
          <hemisphereLight args={["#E4F3FC", props.region.groundColor, 1.65]} />
          <directionalLight
            color="#FFF0D3"
            intensity={2.7}
            position={[-75, 120, -90]}
            castShadow={props.graphicsQualityTier === "high"}
            shadow-mapSize-width={GRAPHICS_QUALITY_PRESETS[props.graphicsQualityTier].shadowMapSize}
            shadow-mapSize-height={GRAPHICS_QUALITY_PRESETS[props.graphicsQualityTier].shadowMapSize}
            shadow-camera-near={1}
            shadow-camera-far={420}
            shadow-camera-left={-110}
            shadow-camera-right={110}
            shadow-camera-top={110}
            shadow-camera-bottom={-110}
            shadow-bias={-0.0002}
          />
          {night && (
            <mesh position={[80, 88, -130]}>
              <sphereGeometry args={[8, 24, 18]} />
              <meshBasicMaterial color="#E2E9EC" />
            </mesh>
          )}
        </>
      )}
      <Suspense fallback={null}>
        <TrackCourse {...props} debugMode={props.debugMode} />
      </Suspense>
      {props.debugMode ? (
        <TrackDebugCamera track={props.track} />
      ) : (
        <>
          <Suspense fallback={null}>
            <RaceFieldCars {...props} />
          </Suspense>
          <Suspense fallback={null}>
            <RaceCar props={props} source="player" color={props.vehicle.color} scale={1} />
          </Suspense>
          {props.driveDebug && <VehicleDirectionDebug motionRef={props.motionRef} />}
          <NitroTrail motionRef={props.motionRef} />
          <SpeedLines motionRef={props.motionRef} />
          <WeatherParticles
            condition={props.conditions.weather}
            motionRef={props.motionRef}
            quality={props.graphicsQualityTier}
          />
          <FollowCamera {...props} />
        </>
      )}
    </>
  );
}

export function DriveScene(props: DriveSceneProps) {
  const [modelProgressRevision, setModelProgressRevision] = useState(0);
  useEffect(() => {
    const listener = () => setModelProgressRevision((revision) => revision + 1);
    vehicleModelProgressListeners.add(listener);
    return () => {
      vehicleModelProgressListeners.delete(listener);
    };
  }, []);
  const playerModelPath = getVehicleModelPath(getVehicleModelId(props.vehicle));
  const loadedRatio = vehicleModelProgress.get(playerModelPath) ?? 0;
  void modelProgressRevision;
  const debugMode =
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("debug") === "1";
  const driveDebug =
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("driveDebug") === "1";
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.scene]}>
      <Canvas
        orthographic={debugMode}
        camera={{ position: [0, debugMode ? 900 : 5, debugMode ? 0 : 10], fov: 57, near: 0.3, far: 1500 }}
        dpr={[0.5, 2]}
        shadows={!debugMode && props.graphicsQualityTier === "high"}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
        fallback={
          <View style={styles.webGlFallback}>
            <Text style={styles.webGlMessage}>Bu tarayıcı WebGL 2.0 desteği sunmuyor.</Text>
          </View>
        }
      >
        <SceneContents {...props} debugMode={debugMode} driveDebug={driveDebug} />
      </Canvas>
      {!debugMode && loadedRatio < 1 && (
        <View pointerEvents="none" style={styles.assetLoadingLayer}>
          <View style={styles.assetLoadingCard}>
            <Text style={styles.assetLoadingTitle}>ARAÇLAR HAZIRLANIYOR</Text>
            <View style={styles.assetLoadingTrack}>
              <View style={[styles.assetLoadingProgress, { width: `${Math.round(loadedRatio * 100)}%` }]} />
            </View>
            <Text style={styles.assetLoadingPercent}>{Math.round(loadedRatio * 100)}%</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    backgroundColor: "#D9EAF3",
    overflow: "hidden",
  },
  webGlFallback: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#F3F0E8",
    alignItems: "center",
    justifyContent: "center",
  },
  webGlMessage: {
    color: "#27313A",
    fontSize: 16,
    fontWeight: "600",
  },
  assetLoadingLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  assetLoadingCard: {
    width: 250,
    padding: 18,
    borderRadius: 14,
    backgroundColor: "rgba(18, 28, 37, 0.86)",
    borderWidth: 1,
    borderColor: "rgba(236, 216, 174, 0.35)",
  },
  assetLoadingTitle: {
    color: "#FFF4DB",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 12,
  },
  assetLoadingTrack: {
    height: 6,
    borderRadius: 4,
    overflow: "hidden",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  assetLoadingProgress: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: "#D8AA55",
  },
  assetLoadingPercent: {
    color: "#D6E2E8",
    fontSize: 11,
    marginTop: 8,
    textAlign: "right",
  },
});
