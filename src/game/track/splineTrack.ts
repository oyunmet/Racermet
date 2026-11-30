import type { SurfaceType } from "../../constants/vehiclePhysics";

export type TrackPoint = {
  x: number;
  z: number;
  distance: number;
  tangentX: number;
  tangentZ: number;
  normalX: number;
  normalZ: number;
  heading: number;
};

export type TrackSurfaceZone = {
  startDistance: number;
  endDistance: number;
  surface: SurfaceType;
};

export type TrackCheckpoint = {
  distance: number;
  label: string;
};

export type TrackShortcut = {
  id: string;
  title: string;
  hint: string;
  entryDistance: number;
  exitDistance: number;
  side: -1 | 1;
  minimumLateralOffset: number;
  maximumLateralOffset: number;
  progressMultiplier: number;
  nitroReward: number;
};

export type SplineTrack = {
  id: string;
  name: string;
  subtitle: string;
  roadWidth: number;
  lapCount: number;
  length: number;
  samples: TrackPoint[];
  checkpoints: TrackCheckpoint[];
  surfaceZones: TrackSurfaceZone[];
  rampDistances: number[];
  shortcuts: TrackShortcut[];
};

export type SplineTrackOptions = {
  id: string;
  name: string;
  subtitle: string;
  roadWidth: number;
  lapCount: number;
  controlPoints: Array<Pick<TrackPoint, "x" | "z">>;
  samplesPerSegment?: number;
  checkpointLabels?: string[];
  wetSurfaceSections?: Array<{
    startFraction: number;
    endFraction: number;
    surface: SurfaceType;
  }>;
  rampFractions?: number[];
  shortcut?: {
    id: string;
    title: string;
    hint: string;
    entryFraction: number;
    exitFraction: number;
    side: -1 | 1;
    progressMultiplier?: number;
    nitroReward?: number;
  };
};

type Position = Pick<TrackPoint, "x" | "z">;

function itemAt<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) {
    throw new Error(`Track sample ${index} is missing.`);
  }
  return item;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function wrappedPoint(points: Position[], index: number): Position {
  return itemAt(points, (index + points.length) % points.length);
}

export function createSplineTrack(options: SplineTrackOptions): SplineTrack {
  if (options.controlPoints.length < 4) {
    throw new Error("A closed spline track needs at least four control points.");
  }
  if (!Number.isFinite(options.roadWidth) || options.roadWidth < 4) {
    throw new Error("Track road width must be a finite value of at least four meters.");
  }
  if (!Number.isInteger(options.lapCount) || options.lapCount < 1) {
    throw new Error("Track lap count must be a positive integer.");
  }
  if (
    options.controlPoints.some(
      (point) => !Number.isFinite(point.x) || !Number.isFinite(point.z),
    )
  ) {
    throw new Error("Track control points must contain finite coordinates.");
  }

  const samplesPerSegment = options.samplesPerSegment ?? 24;
  if (!Number.isInteger(samplesPerSegment) || samplesPerSegment < 1) {
    throw new Error("Spline sample density must be a positive integer.");
  }
  for (const section of options.wetSurfaceSections ?? []) {
    if (
      !Number.isFinite(section.startFraction) ||
      !Number.isFinite(section.endFraction) ||
      section.startFraction < 0 ||
      section.endFraction > 1 ||
      section.startFraction >= section.endFraction
    ) {
      throw new Error("Surface sections must use an increasing fraction within [0, 1].");
    }
  }
  for (const fraction of options.rampFractions ?? []) {
    if (!Number.isFinite(fraction) || fraction < 0 || fraction >= 1) {
      throw new Error("Ramp fractions must be within [0, 1).");
    }
  }
  if (options.shortcut) {
    const shortcut = options.shortcut;
    if (
      !shortcut.id.trim() ||
      !shortcut.title.trim() ||
      !shortcut.hint.trim() ||
      !Number.isFinite(shortcut.entryFraction) ||
      !Number.isFinite(shortcut.exitFraction) ||
      shortcut.entryFraction < 0 ||
      shortcut.exitFraction > 1 ||
      shortcut.entryFraction >= shortcut.exitFraction ||
      (shortcut.side !== -1 && shortcut.side !== 1) ||
      (shortcut.progressMultiplier !== undefined &&
        (!Number.isFinite(shortcut.progressMultiplier) ||
          shortcut.progressMultiplier < 1 ||
          shortcut.progressMultiplier > 2)) ||
      (shortcut.nitroReward !== undefined &&
        (!Number.isFinite(shortcut.nitroReward) ||
          shortcut.nitroReward < 0 ||
          shortcut.nitroReward > 1))
    ) {
      throw new Error("Shortcut settings must use valid ids, route fractions, and rewards.");
    }
  }
  const positions: Position[] = [];
  for (let segment = 0; segment < options.controlPoints.length; segment += 1) {
    const p0 = wrappedPoint(options.controlPoints, segment - 1);
    const p1 = wrappedPoint(options.controlPoints, segment);
    const p2 = wrappedPoint(options.controlPoints, segment + 1);
    const p3 = wrappedPoint(options.controlPoints, segment + 2);

    for (let sample = 0; sample < samplesPerSegment; sample += 1) {
      const t = sample / samplesPerSegment;
      positions.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        z: catmullRom(p0.z, p1.z, p2.z, p3.z, t),
      });
    }
  }

  const distances: number[] = [];
  let length = 0;
  for (let index = 0; index < positions.length; index += 1) {
    distances.push(length);
    const current = itemAt(positions, index);
    const next = itemAt(positions, (index + 1) % positions.length);
    length += Math.hypot(next.x - current.x, next.z - current.z);
  }
  if (!Number.isFinite(length) || length <= 0) {
    throw new Error("Track controls must produce a non-zero finite route.");
  }

  const samples = positions.map((position, index): TrackPoint => {
    const previous = itemAt(positions, (index - 1 + positions.length) % positions.length);
    const next = itemAt(positions, (index + 1) % positions.length);
    const tangentX = next.x - previous.x;
    const tangentZ = next.z - previous.z;
    const tangentLength = Math.hypot(tangentX, tangentZ) || 1;
    const normalizedTangentX = tangentX / tangentLength;
    const normalizedTangentZ = tangentZ / tangentLength;
    return {
      ...position,
      distance: itemAt(distances, index),
      tangentX: normalizedTangentX,
      tangentZ: normalizedTangentZ,
      normalX: -normalizedTangentZ,
      normalZ: normalizedTangentX,
      heading: Math.atan2(normalizedTangentX, -normalizedTangentZ),
    };
  });

  const checkpointLabels = options.checkpointLabels ?? ["KUZEY KULESİ", "KIYI YOLU", "ESKİ SURLAR"];
  const checkpoints = checkpointLabels.map((label, index) => ({
    distance: (length * (index + 1)) / (checkpointLabels.length + 1),
    label,
  }));

  return {
    id: options.id,
    name: options.name,
    subtitle: options.subtitle,
    roadWidth: options.roadWidth,
    lapCount: options.lapCount,
    length,
    samples,
    checkpoints,
    surfaceZones: (options.wetSurfaceSections ?? []).map((section) => ({
      startDistance: section.startFraction * length,
      endDistance: section.endFraction * length,
      surface: section.surface,
    })),
    rampDistances: (options.rampFractions ?? []).map((fraction) => fraction * length),
    shortcuts: options.shortcut
      ? [{
          id: options.shortcut.id,
          title: options.shortcut.title,
          hint: options.shortcut.hint,
          entryDistance: options.shortcut.entryFraction * length,
          exitDistance: options.shortcut.exitFraction * length,
          side: options.shortcut.side,
          minimumLateralOffset: options.roadWidth / 2 - 3.4,
          maximumLateralOffset: options.roadWidth / 2 - 1.2,
          progressMultiplier: options.shortcut.progressMultiplier ?? 1.22,
          nitroReward: options.shortcut.nitroReward ?? 0.18,
        }]
      : [],
  };
}

export function sampleTrackAtDistance(track: SplineTrack, distance: number): TrackPoint {
  const wrappedDistance = ((distance % track.length) + track.length) % track.length;
  let low = 0;
  let high = track.samples.length - 1;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (itemAt(track.samples, middle).distance <= wrappedDistance) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  const startIndex = Math.max(0, high);
  const endIndex = (startIndex + 1) % track.samples.length;
  const start = itemAt(track.samples, startIndex);
  const end = itemAt(track.samples, endIndex);
  const endDistance = endIndex === 0 ? track.length : end.distance;
  const segmentLength = Math.max(0.0001, endDistance - start.distance);
  const amount = Math.min(1, (wrappedDistance - start.distance) / segmentLength);
  const tangentX = start.tangentX + (end.tangentX - start.tangentX) * amount;
  const tangentZ = start.tangentZ + (end.tangentZ - start.tangentZ) * amount;
  const tangentLength = Math.hypot(tangentX, tangentZ) || 1;
  const normalizedTangentX = tangentX / tangentLength;
  const normalizedTangentZ = tangentZ / tangentLength;

  return {
    x: start.x + (end.x - start.x) * amount,
    z: start.z + (end.z - start.z) * amount,
    distance: wrappedDistance,
    tangentX: normalizedTangentX,
    tangentZ: normalizedTangentZ,
    normalX: -normalizedTangentZ,
    normalZ: normalizedTangentX,
    heading: Math.atan2(normalizedTangentX, -normalizedTangentZ),
  };
}

export function getTrackSurfaceAtDistance(track: SplineTrack, distance: number): SurfaceType {
  const wrappedDistance = ((distance % track.length) + track.length) % track.length;
  return (
    track.surfaceZones.find(
      (zone) => wrappedDistance >= zone.startDistance && wrappedDistance < zone.endDistance,
    )?.surface ?? "asphalt"
  );
}

export function getTrackBarrierLimit(track: SplineTrack): number {
  return track.roadWidth / 2 - 1.1;
}
