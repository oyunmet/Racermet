import * as THREE from "three";
import { sampleTrackAtDistance, type SplineTrack, type TrackPoint } from "./splineTrack";

const PIT_LANE_MERGE_METERS = 48;
export const COASTAL_WATER_CLEARANCE_M = 1.5;
const TERRAIN_BELOW_WATER_M = 0.75;
type RibbonPoint = Pick<TrackPoint, "x" | "z" | "elevation" | "normalX" | "normalZ" | "distance">;

export function getCoastalSceneLevels(track: SplineTrack) {
  let lowestTrackElevation = Number.POSITIVE_INFINITY;
  for (const point of track.samples) {
    if (!Number.isFinite(point.elevation)) {
      throw new Error(`Track ${track.id} contains a non-finite elevation.`);
    }
    lowestTrackElevation = Math.min(lowestTrackElevation, point.elevation);
  }
  if (!Number.isFinite(lowestTrackElevation)) {
    throw new Error(`Track ${track.id} has no elevation samples.`);
  }

  const waterLevel = lowestTrackElevation - COASTAL_WATER_CLEARANCE_M;
  const terrainBaseElevation = Math.min(-14, waterLevel - TERRAIN_BELOW_WATER_M);
  return {
    waterLevel,
    terrainBaseElevation,
    groundPlaneElevation: terrainBaseElevation - 0.1,
  };
}

function smoothstep(value: number): number {
  const amount = THREE.MathUtils.clamp(value, 0, 1);
  return amount * amount * (3 - 2 * amount);
}

function createRibbon<Row extends RibbonPoint>(
  track: SplineTrack,
  rows: Row[],
  offsets: (rowIndex: number, row: Row) => [number, number],
  heightOffset: number,
  closed = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  rows.forEach((row, index) => {
    const [innerOffset, outerOffset] = offsets(index, row);
    for (const [side, offset] of [innerOffset, outerOffset].entries()) {
      positions.push(
        row.x + row.normalX * offset,
        row.elevation + heightOffset,
        row.z + row.normalZ * offset,
      );
      uvs.push(side, row.distance / 42);
    }
  });
  const segmentCount = closed ? rows.length : rows.length - 1;
  for (let index = 0; index < segmentCount; index += 1) {
    const start = index * 2;
    const next = ((index + 1) % rows.length) * 2;
    indices.push(start, next, start + 1, start + 1, next, next + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function isPitLaneMergeDistance(track: SplineTrack, side: -1 | 1, distance: number) {
  const lane = track.pitLane;
  if (!lane || lane.side !== side) return false;
  return (
    distance <= lane.startDistance + PIT_LANE_MERGE_METERS ||
    distance >= lane.endDistance - PIT_LANE_MERGE_METERS
  );
}

export function createTrackRunoffGeometry(
  track: SplineTrack,
  side: -1 | 1,
): THREE.BufferGeometry {
  return createRibbon(
    track,
    track.samples,
    () => [
      side * (track.roadWidth / 2 + 1.45),
      side * (track.roadWidth / 2 + 3.05),
    ],
    0.055,
    true,
  );
}

function createPitLaneRows(track: SplineTrack) {
  const lane = track.pitLane;
  if (!lane) return [];
  const segmentCount = Math.max(
    24,
    Math.ceil((lane.endDistance - lane.startDistance) / 4),
  );
  return Array.from({ length: segmentCount + 1 }, (_, index) => {
    const progress = index / segmentCount;
    const distance =
      lane.startDistance + (lane.endDistance - lane.startDistance) * progress;
    const point = sampleTrackAtDistance(track, distance);
    const edge = Math.min(progress / 0.16, (1 - progress) / 0.16);
    const blend = smoothstep(edge);
    const offset = lane.centerOffset * blend;
    const halfWidth = lane.width * blend * 0.5;
    return {
      ...point,
      innerOffset: lane.side * (offset - halfWidth),
      outerOffset: lane.side * (offset + halfWidth),
      blend,
    };
  });
}

export function createPitLaneGeometry(track: SplineTrack): THREE.BufferGeometry | null {
  if (!track.pitLane) return null;
  const rows = createPitLaneRows(track);
  return createRibbon(
    track,
    rows,
    (_, row) => [row.innerOffset, row.outerOffset],
    0.06,
  );
}

export function createPitLaneMarkingGeometry(
  track: SplineTrack,
  edge: -1 | 1,
): THREE.BufferGeometry | null {
  if (!track.pitLane) return null;
  const rows = createPitLaneRows(track);
  return createRibbon(
    track,
    rows,
    (_, row) => {
      const lane = track.pitLane!;
      const offset = lane.side *
        (lane.centerOffset + edge * Math.max(0, lane.width * 0.5 - 0.22)) *
        row.blend;
      return [offset - 0.075 * row.blend, offset + 0.075 * row.blend];
    },
    0.095,
  );
}

export function createTerrainHeightfieldGeometry(
  track: SplineTrack,
  baseElevation = -14,
  gridSegments = 96,
  falloffDistance = 112,
): THREE.BufferGeometry {
  const margin = falloffDistance + 24;
  const minX = Math.min(...track.samples.map((point) => point.x)) - margin;
  const maxX = Math.max(...track.samples.map((point) => point.x)) + margin;
  const minZ = Math.min(...track.samples.map((point) => point.z)) - margin;
  const maxZ = Math.max(...track.samples.map((point) => point.z)) + margin;
  const positions: number[] = [];
  const indices: number[] = [];
  const sourceStep = Math.max(1, Math.floor(track.samples.length / 220));
  const sourcePoints = track.samples.filter((_, index) => index % sourceStep === 0);

  for (let row = 0; row <= gridSegments; row += 1) {
    const z = minZ + ((maxZ - minZ) * row) / gridSegments;
    for (let column = 0; column <= gridSegments; column += 1) {
      const x = minX + ((maxX - minX) * column) / gridSegments;
      let nearest = sourcePoints[0]!;
      let nearestDistanceSquared = Number.POSITIVE_INFINITY;
      for (const point of sourcePoints) {
        const dx = point.x - x;
        const dz = point.z - z;
        const distanceSquared = dx * dx + dz * dz;
        if (distanceSquared < nearestDistanceSquared) {
          nearest = point;
          nearestDistanceSquared = distanceSquared;
        }
      }
      const distance = Math.sqrt(nearestDistanceSquared);
      const influence = 1 - smoothstep(distance / falloffDistance);
      const elevation = baseElevation +
        (nearest.elevation - baseElevation) * influence;
      positions.push(x, elevation, z);

      if (row < gridSegments && column < gridSegments) {
        const current = row * (gridSegments + 1) + column;
        const nextRow = current + gridSegments + 1;
        indices.push(
          current,
          nextRow,
          current + 1,
          current + 1,
          nextRow,
          nextRow + 1,
        );
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return geometry;
}
