import type { SurfaceType } from "../../constants/vehiclePhysics";

export type TrackPoint = {
  x: number;
  z: number;
  elevation: number;
  distance: number;
  tangentX: number;
  tangentZ: number;
  normalX: number;
  normalZ: number;
  heading: number;
  slopeRadians: number;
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

export type TrackRamp = {
  id: string;
  distance: number;
  length: number;
  width: number;
  height: number;
  launchAngleRadians: number;
};

export type TrackPitLane = {
  startDistance: number;
  endDistance: number;
  side: -1 | 1;
  width: number;
  centerOffset: number;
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
  ramps: TrackRamp[];
  rampDistances: number[];
  shortcuts: TrackShortcut[];
  pitLane: TrackPitLane | null;
};

export type SplineTrackOptions = {
  id: string;
  name: string;
  subtitle: string;
  roadWidth: number;
  lapCount: number;
  controlPoints: Array<
    Pick<TrackPoint, "x" | "z"> & Partial<Pick<TrackPoint, "elevation">>
  >;
  targetLength?: number;
  samplesPerSegment?: number;
  checkpointLabels?: string[];
  wetSurfaceSections?: Array<{
    startFraction: number;
    endFraction: number;
    surface: SurfaceType;
  }>;
  rampFractions?: number[];
  pitLane?: {
    startFraction: number;
    endFraction: number;
    side: -1 | 1;
    width?: number;
  };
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

export type TrackGeometryValidation = {
  selfIntersections: Array<[number, number]>;
  minimumSeparationSegments: [number, number] | null;
  minimumSeparation: number;
  requiredSeparation: number;
  minimumTurnRadius: number;
  minimumTurnRadiusAt: number | null;
};

type Position = Pick<TrackPoint, "x" | "z"> & Partial<Pick<TrackPoint, "elevation">>;

function itemAt<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) {
    throw new Error(`Track sample ${index} is missing.`);
  }
  return item;
}

function catmullRomCentripetal(
  p0: Position,
  p1: Position,
  p2: Position,
  p3: Position,
  amount: number,
): Position {
  const knotStep = (left: Position, right: Position) =>
    Math.max(1e-4, Math.sqrt(Math.hypot(right.x - left.x, right.z - left.z)));
  const t0 = 0;
  const t1 = t0 + knotStep(p0, p1);
  const t2 = t1 + knotStep(p1, p2);
  const t3 = t2 + knotStep(p2, p3);
  const t = t1 + (t2 - t1) * amount;
  const blend = (left: Position, right: Position, from: number, to: number): Position => {
    const span = Math.max(1e-4, to - from);
    const leftWeight = (to - t) / span;
    const rightWeight = (t - from) / span;
    return {
      x: left.x * leftWeight + right.x * rightWeight,
      z: left.z * leftWeight + right.z * rightWeight,
      elevation:
        (left.elevation ?? 0) * leftWeight +
        (right.elevation ?? 0) * rightWeight,
    };
  };
  const a1 = blend(p0, p1, t0, t1);
  const a2 = blend(p1, p2, t1, t2);
  const a3 = blend(p2, p3, t2, t3);
  const b1 = blend(a1, a2, t0, t2);
  const b2 = blend(a2, a3, t1, t3);
  return blend(b1, b2, t1, t2);
}

function wrappedPoint(points: Position[], index: number): Position {
  return itemAt(points, (index + points.length) % points.length);
}

function cross2D(a: Position, b: Position, c: Position): number {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
}

function pointSegmentDistance(point: Position, start: Position, end: Position): number {
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const lengthSquared = dx * dx + dz * dz;
  const amount = lengthSquared > 1e-10
    ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.z - start.z) * dz) / lengthSquared))
    : 0;
  return Math.hypot(point.x - (start.x + dx * amount), point.z - (start.z + dz * amount));
}

function segmentsIntersect(a: Position, b: Position, c: Position, d: Position): boolean {
  const epsilon = 1e-7;
  const first = cross2D(a, b, c);
  const second = cross2D(a, b, d);
  const third = cross2D(c, d, a);
  const fourth = cross2D(c, d, b);
  if (
    ((first > epsilon && second < -epsilon) || (first < -epsilon && second > epsilon)) &&
    ((third > epsilon && fourth < -epsilon) || (third < -epsilon && fourth > epsilon))
  ) {
    return true;
  }
  const onSegment = (start: Position, end: Position, point: Position, cross: number) =>
    Math.abs(cross) <= epsilon &&
    point.x >= Math.min(start.x, end.x) - epsilon &&
    point.x <= Math.max(start.x, end.x) + epsilon &&
    point.z >= Math.min(start.z, end.z) - epsilon &&
    point.z <= Math.max(start.z, end.z) + epsilon;
  return (
    onSegment(a, b, c, first) ||
    onSegment(a, b, d, second) ||
    onSegment(c, d, a, third) ||
    onSegment(c, d, b, fourth)
  );
}

function segmentDistance(a: Position, b: Position, c: Position, d: Position): number {
  if (segmentsIntersect(a, b, c, d)) return 0;
  return Math.min(
    pointSegmentDistance(a, c, d),
    pointSegmentDistance(b, c, d),
    pointSegmentDistance(c, a, b),
    pointSegmentDistance(d, a, b),
  );
}

export function validateTrackGeometry(
  samples: readonly TrackPoint[],
  trackLength: number,
  roadWidth: number,
  barrierClearance = 6,
): TrackGeometryValidation {
  const requiredSeparation = 2 * (roadWidth / 2 + barrierClearance);
  const cellSize = requiredSeparation;
  const cells = new Map<string, number[]>();
  const segments = samples.map((start, index) => ({
    start,
    end: itemAt(samples, (index + 1) % samples.length),
    middleDistance:
      start.distance +
      Math.hypot(
        itemAt(samples, (index + 1) % samples.length).x - start.x,
        itemAt(samples, (index + 1) % samples.length).z - start.z,
      ) / 2,
  }));

  const cellKey = (x: number, z: number) => `${x},${z}`;
  segments.forEach(({ start, end }, index) => {
    const minCellX = Math.floor(Math.min(start.x, end.x) / cellSize);
    const maxCellX = Math.floor(Math.max(start.x, end.x) / cellSize);
    const minCellZ = Math.floor(Math.min(start.z, end.z) / cellSize);
    const maxCellZ = Math.floor(Math.max(start.z, end.z) / cellSize);
    for (let x = minCellX; x <= maxCellX; x += 1) {
      for (let z = minCellZ; z <= maxCellZ; z += 1) {
        const key = cellKey(x, z);
        const bucket = cells.get(key) ?? [];
        bucket.push(index);
        cells.set(key, bucket);
      }
    }
  });

  const selfIntersections: Array<[number, number]> = [];
  let minimumSeparation = Number.POSITIVE_INFINITY;
  let minimumSeparationSegments: [number, number] | null = null;
  for (let index = 0; index < segments.length; index += 1) {
    const segment = itemAt(segments, index);
    const minCellX = Math.floor((Math.min(segment.start.x, segment.end.x) - requiredSeparation) / cellSize);
    const maxCellX = Math.floor((Math.max(segment.start.x, segment.end.x) + requiredSeparation) / cellSize);
    const minCellZ = Math.floor((Math.min(segment.start.z, segment.end.z) - requiredSeparation) / cellSize);
    const maxCellZ = Math.floor((Math.max(segment.start.z, segment.end.z) + requiredSeparation) / cellSize);
    const candidates = new Set<number>();
    for (let x = minCellX; x <= maxCellX; x += 1) {
      for (let z = minCellZ; z <= maxCellZ; z += 1) {
        for (const candidate of cells.get(cellKey(x, z)) ?? []) {
          if (candidate > index) candidates.add(candidate);
        }
      }
    }
    for (const candidateIndex of candidates) {
      const candidate = itemAt(segments, candidateIndex);
      let routeGap = Math.abs(segment.middleDistance - candidate.middleDistance);
      routeGap = Math.min(routeGap, trackLength - routeGap);
      if (routeGap <= requiredSeparation * 2) continue;
      const distance = segmentDistance(
        segment.start,
        segment.end,
        candidate.start,
        candidate.end,
      );
      if (distance < minimumSeparation) {
        minimumSeparation = distance;
        minimumSeparationSegments = [index, candidateIndex];
      }
      if (distance <= 1e-6) selfIntersections.push([index, candidateIndex]);
    }
  }

  let minimumTurnRadius = Number.POSITIVE_INFINITY;
  let minimumTurnRadiusAt: number | null = null;
  for (let index = 0; index < samples.length; index += 1) {
    const previous = itemAt(samples, (index - 1 + samples.length) % samples.length);
    const current = itemAt(samples, index);
    const next = itemAt(samples, (index + 1) % samples.length);
    const a = Math.hypot(current.x - previous.x, current.z - previous.z);
    const b = Math.hypot(next.x - current.x, next.z - current.z);
    const c = Math.hypot(next.x - previous.x, next.z - previous.z);
    const twiceArea = Math.abs(cross2D(previous, current, next));
    if (twiceArea > 1e-6) {
      const radius = (a * b * c) / (2 * twiceArea);
      if (radius < minimumTurnRadius) {
        minimumTurnRadius = radius;
        minimumTurnRadiusAt = index;
      }
    }
  }

  return {
    selfIntersections,
    minimumSeparationSegments,
    minimumSeparation,
    requiredSeparation,
    minimumTurnRadius,
    minimumTurnRadiusAt,
  };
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
    options.targetLength !== undefined &&
    (!Number.isFinite(options.targetLength) ||
      options.targetLength < 2500 ||
      options.targetLength > 3500)
  ) {
    throw new Error("Target track length must be between 2,500 and 3,500 meters.");
  }
  if (
    options.controlPoints.some(
      (point) =>
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.z) ||
        (point.elevation !== undefined && !Number.isFinite(point.elevation)),
    )
  ) {
    throw new Error("Track control points must contain finite coordinates.");
  }
  for (let index = 0; index < options.controlPoints.length; index += 1) {
    const current = itemAt(options.controlPoints, index);
    const next = itemAt(options.controlPoints, (index + 1) % options.controlPoints.length);
    if (Math.hypot(next.x - current.x, next.z - current.z) < 1) {
      throw new Error("Track control points must be at least one meter apart.");
    }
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
  if (options.pitLane) {
    const lane = options.pitLane;
    if (
      !Number.isFinite(lane.startFraction) ||
      !Number.isFinite(lane.endFraction) ||
      lane.startFraction < 0 ||
      lane.endFraction > 1 ||
      lane.startFraction >= lane.endFraction ||
      (lane.side !== -1 && lane.side !== 1) ||
      (lane.width !== undefined &&
        (!Number.isFinite(lane.width) || lane.width < 4 || lane.width > 10))
    ) {
      throw new Error("Pit lane settings must use valid fractions, side, and width.");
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
        ...catmullRomCentripetal(p0, p1, p2, p3, t),
      });
    }
  }

  const measureLength = () => {
    const measuredDistances: number[] = [];
    let measuredLength = 0;
    for (let index = 0; index < positions.length; index += 1) {
      measuredDistances.push(measuredLength);
      const current = itemAt(positions, index);
      const next = itemAt(positions, (index + 1) % positions.length);
      measuredLength += Math.hypot(
        next.x - current.x,
        next.z - current.z,
        (next.elevation ?? 0) - (current.elevation ?? 0),
      );
    }
    return { distances: measuredDistances, length: measuredLength };
  };
  let { distances, length } = measureLength();
  if (!Number.isFinite(length) || length <= 0) {
    throw new Error("Track controls must produce a non-zero finite route.");
  }
  if (options.targetLength !== undefined) {
    const scale = options.targetLength / length;
    for (const position of positions) {
      position.x *= scale;
      position.z *= scale;
    }
    ({ distances, length } = measureLength());
  }

  const samples = positions.map((position, index): TrackPoint => {
    const previous = itemAt(positions, (index - 1 + positions.length) % positions.length);
    const next = itemAt(positions, (index + 1) % positions.length);
    const tangentX = next.x - previous.x;
    const tangentZ = next.z - previous.z;
    const horizontalLength = Math.hypot(tangentX, tangentZ) || 1;
    const normalizedTangentX = tangentX / horizontalLength;
    const normalizedTangentZ = tangentZ / horizontalLength;
    const elevation = position.elevation ?? 0;
    return {
      ...position,
      elevation,
      distance: itemAt(distances, index),
      tangentX: normalizedTangentX,
      tangentZ: normalizedTangentZ,
      normalX: -normalizedTangentZ,
      normalZ: normalizedTangentX,
      heading: Math.atan2(normalizedTangentX, -normalizedTangentZ),
      slopeRadians: Math.atan2(
        (next.elevation ?? 0) - (previous.elevation ?? 0),
        horizontalLength,
      ),
    };
  });
  const geometryValidation = validateTrackGeometry(samples, length, options.roadWidth);
  if (geometryValidation.selfIntersections.length > 0) {
    const [first, second] = geometryValidation.selfIntersections[0]!;
    throw new Error(
      `Track ${options.id} centerline intersects between sample segments ${first} and ${second}.`,
    );
  }
  if (geometryValidation.minimumSeparation < geometryValidation.requiredSeparation) {
    throw new Error(
      `Track ${options.id} sections are only ${geometryValidation.minimumSeparation.toFixed(1)}m apart; ` +
        `${geometryValidation.requiredSeparation.toFixed(1)}m is required ` +
        `(segments ${geometryValidation.minimumSeparationSegments?.join(", ") ?? "unknown"}).`,
    );
  }
  if (geometryValidation.minimumTurnRadius < 35) {
    const radiusSample = geometryValidation.minimumTurnRadiusAt === null
      ? null
      : itemAt(samples, geometryValidation.minimumTurnRadiusAt);
    throw new Error(
      `Track ${options.id} turn radius ${geometryValidation.minimumTurnRadius.toFixed(1)}m is below the 35m minimum ` +
        `(near sample ${geometryValidation.minimumTurnRadiusAt ?? "unknown"}, ` +
        `x=${radiusSample?.x.toFixed(1) ?? "?"}, z=${radiusSample?.z.toFixed(1) ?? "?"}).`,
    );
  }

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
    ramps: (options.rampFractions ?? []).map((fraction, index) => {
      const angleDegrees = 10 + (index % 3) * 4;
      const launchAngleRadians = (angleDegrees * Math.PI) / 180;
      const rampLength = 10;
      return {
        id: `${options.id}-ramp-${index + 1}`,
        distance: fraction * length,
        length: rampLength,
        width: options.roadWidth * 0.72,
        height: Math.tan(launchAngleRadians) * rampLength,
        launchAngleRadians,
      };
    }),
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
    pitLane: options.pitLane
      ? {
          startDistance: options.pitLane.startFraction * length,
          endDistance: options.pitLane.endFraction * length,
          side: options.pitLane.side,
          width: options.pitLane.width ?? 7,
          centerOffset: options.roadWidth / 2 + 10,
        }
      : null,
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
    elevation: start.elevation + (end.elevation - start.elevation) * amount,
    distance: wrappedDistance,
    tangentX: normalizedTangentX,
    tangentZ: normalizedTangentZ,
    normalX: -normalizedTangentZ,
    normalZ: normalizedTangentX,
    heading: Math.atan2(normalizedTangentX, -normalizedTangentZ),
    slopeRadians:
      start.slopeRadians + (end.slopeRadians - start.slopeRadians) * amount,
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

export function getTrackRunoffLimit(track: SplineTrack): number {
  return track.roadWidth / 2 + 3.5;
}

export function getTrackCenterlinePoint(track: SplineTrack, distance: number): TrackPoint {
  return sampleTrackAtDistance(track, distance);
}

export function getTrackSampleCount(track: SplineTrack): number {
  return track.samples.length;
}

export function getTrackTotalLength(track: SplineTrack): number {
  return track.length;
}

export function isPointOnTrack(
  track: SplineTrack,
  x: number,
  z: number,
  lateralOffset: number,
): boolean {
  let best: TrackPoint | undefined = undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const point of track.samples) {
    const dx = point.x - x;
    const dz = point.z - z;
    const dist = dx * dx + dz * dz;
    if (dist < bestDistance) {
      bestDistance = dist;
      best = point;
    }
  }
  if (!best) return false;
  const nearest = sampleTrackAtDistance(track, best.distance);
  const acrossTrack =
    (x - nearest.x) * nearest.normalX + (z - nearest.z) * nearest.normalZ;

  return Math.abs(acrossTrack) <= track.roadWidth / 2 + lateralOffset;
}
