import { sampleTrackAtDistance, type SplineTrack } from "./splineTrack";

export type TracksideAnchor = {
  x: number;
  y: number;
  z: number;
  heading: number;
  side: -1 | 1;
  distance: number;
};

export type DistanceBoardAnchor = TracksideAnchor & {
  meters: 100 | 200 | 300;
};

export type SpectatorPlacement = TracksideAnchor & {
  height: number;
  colorIndex: number;
};

export function createTireBarrierAnchors(track: SplineTrack): TracksideAnchor[] {
  return track.checkpoints.map((checkpoint, index) =>
    getTracksideAnchor(
      track,
      checkpoint.distance - 18,
      index % 2 === 0 ? 1 : -1,
      track.roadWidth / 2 + 5.7,
      0.02,
    ),
  );
}

export function createTrafficSignAnchors(track: SplineTrack): TracksideAnchor[] {
  return track.checkpoints.map((checkpoint, index) =>
    getTracksideAnchor(
      track,
      checkpoint.distance - 46,
      index % 2 === 0 ? 1 : -1,
      track.roadWidth / 2 + 7.4,
      0,
    ),
  );
}

export function createGrandstandAnchors(track: SplineTrack): TracksideAnchor[] {
  return track.checkpoints.map((checkpoint, index) =>
    getTracksideAnchor(
      track,
      checkpoint.distance,
      index % 2 === 0 ? -1 : 1,
      track.roadWidth / 2 + 29,
      0,
    ),
  );
}

export function getTracksideAnchor(
  track: SplineTrack,
  distance: number,
  side: -1 | 1,
  lateralOffset: number,
  verticalOffset = 0,
): TracksideAnchor {
  const point = sampleTrackAtDistance(track, distance);
  return {
    x: point.x + point.normalX * side * lateralOffset,
    y: point.elevation + verticalOffset,
    z: point.z + point.normalZ * side * lateralOffset,
    heading: point.heading,
    side,
    distance: point.distance,
  };
}

export function createDistanceBoardAnchors(track: SplineTrack): DistanceBoardAnchor[] {
  const anchors: DistanceBoardAnchor[] = [];
  track.checkpoints.forEach((checkpoint, checkpointIndex) => {
    const side: -1 | 1 = checkpointIndex % 2 === 0 ? 1 : -1;
    for (const meters of [300, 200, 100] as const) {
      anchors.push({
        ...getTracksideAnchor(
          track,
          checkpoint.distance - meters,
          side,
          track.roadWidth / 2 + 4.4,
          0.08,
        ),
        meters,
      });
    }
  });
  return anchors;
}

export function createBillboardAnchors(track: SplineTrack): TracksideAnchor[] {
  return track.checkpoints.map((checkpoint, index) =>
    getTracksideAnchor(
      track,
      checkpoint.distance,
      index % 2 === 0 ? -1 : 1,
      track.roadWidth / 2 + 9,
      3.25,
    ),
  );
}

export function createSpectatorPlacements(
  track: SplineTrack,
  density: "low" | "medium" | "high",
): SpectatorPlacement[] {
  const columns = density === "low" ? 5 : density === "medium" ? 7 : 9;
  const rowCount = density === "low" ? 1 : 2;
  const placements: SpectatorPlacement[] = [];

  track.checkpoints.forEach((checkpoint, checkpointIndex) => {
    const side: -1 | 1 = checkpointIndex % 2 === 0 ? -1 : 1;
    for (let row = 0; row < rowCount; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const distance = checkpoint.distance + (column - (columns - 1) / 2) * 2.8;
        placements.push({
          ...getTracksideAnchor(
            track,
            distance,
            side,
            track.roadWidth / 2 + 19 + row * 2.2,
            0.58 + row * 0.43,
          ),
          height: 0.82 + ((checkpointIndex + row + column) % 3) * 0.08,
          colorIndex: (checkpointIndex * 7 + row * 3 + column) % 6,
        });
      }
    }
  });
  return placements;
}
