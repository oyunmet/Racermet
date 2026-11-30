import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Polygon, Rect } from "react-native-svg";
import { palette } from "../constants/palette";
import { sampleTrackAtDistance, type SplineTrack } from "../game/track/splineTrack";

type TrackMinimapProps = {
  track: SplineTrack;
  x: number;
  z: number;
  heading: number;
  racers: Array<{
    id: string;
    color: string;
    distance: number;
    lateralOffset: number;
  }>;
  traffic: Array<{
    id: string;
    color: string;
    distance: number;
    lateralOffset: number;
  }>;
  ghost?: {
    distance: number;
    lateralOffset: number;
  } | null;
};

export function TrackMinimap({
  track,
  x,
  z,
  heading,
  racers,
  traffic,
  ghost,
}: TrackMinimapProps) {
  const routePath = useMemo(
    () =>
      `${track.samples.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.z}`).join(" ")} Z`,
    [track],
  );
  const viewBox = useMemo(() => {
    const first = track.samples[0];
    if (!first) throw new Error("The minimap needs at least one track sample.");

    let minX = first.x;
    let maxX = first.x;
    let minZ = first.z;
    let maxZ = first.z;
    for (const point of track.samples) {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minZ = Math.min(minZ, point.z);
      maxZ = Math.max(maxZ, point.z);
    }
    const padding = track.roadWidth + 12;
    return `${minX - padding} ${minZ - padding} ${maxX - minX + padding * 2} ${maxZ - minZ + padding * 2}`;
  }, [track]);
  const startLine = useMemo(() => sampleTrackAtDistance(track, 0), [track]);

  return (
    <View pointerEvents="none" style={styles.frame}>
      <Text style={styles.label}>PİST HARİTASI</Text>
      <Svg style={styles.map} viewBox={viewBox} preserveAspectRatio="xMidYMid meet">
        <Rect x="-1000" y="-1000" width="3000" height="3000" fill="#101925" />
        <Path
          d={routePath}
          fill="none"
          stroke="#56616D"
          strokeWidth={track.roadWidth + 10}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={routePath}
          fill="none"
          stroke="#C6A55F"
          strokeWidth={track.roadWidth + 5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={routePath}
          fill="none"
          stroke="#29313B"
          strokeWidth={track.roadWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={routePath}
          fill="none"
          stroke="#E7DDC7"
          strokeWidth={0.3}
          strokeDasharray="4 8"
        />
        <Path
          d={`M${startLine.x - track.roadWidth / 2},${startLine.z} L${startLine.x + track.roadWidth / 2},${startLine.z}`}
          stroke="#FFF1D5"
          strokeWidth={1.3}
        />
        {track.checkpoints.map((checkpoint) => {
          const point = sampleTrackAtDistance(track, checkpoint.distance);
          return (
            <Circle
              key={checkpoint.label}
              cx={point.x}
              cy={point.z}
              r={track.roadWidth * 0.28}
              fill="#E4B950"
              stroke="#111925"
              strokeWidth={1.1}
            />
          );
        })}
        {traffic.map((vehicle) => {
          const point = sampleTrackAtDistance(track, vehicle.distance);
          return (
            <Circle
              key={vehicle.id}
              cx={point.x + point.normalX * vehicle.lateralOffset}
              cy={point.z + point.normalZ * vehicle.lateralOffset}
              r={track.roadWidth * 0.12}
              fill={vehicle.color}
              stroke="#101925"
              strokeWidth={0.7}
            />
          );
        })}
        {racers.map((racer) => {
          const point = sampleTrackAtDistance(track, racer.distance);
          return (
            <Circle
              key={racer.id}
              cx={point.x + point.normalX * racer.lateralOffset}
              cy={point.z + point.normalZ * racer.lateralOffset}
              r={track.roadWidth * 0.14}
              fill={racer.color}
              stroke="#FFF1D5"
              strokeWidth={0.75}
            />
          );
        })}
        {ghost && (() => {
          const point = sampleTrackAtDistance(track, ghost.distance);
          return (
            <Circle
              cx={point.x + point.normalX * ghost.lateralOffset}
              cy={point.z + point.normalZ * ghost.lateralOffset}
              r={track.roadWidth * 0.16}
              fill="#73E5F0"
              opacity={0.82}
              stroke="#E8FCFF"
              strokeWidth={0.7}
            />
          );
        })()}
        <Circle cx={x} cy={z} r={track.roadWidth * 0.32} fill="#D64040" stroke="#FFF1D5" strokeWidth={1} />
        <Polygon
          points="0,-8 5,5 0,3 -5,5"
          transform={`translate(${x} ${z}) rotate(${heading * (180 / Math.PI)})`}
          fill="#FFF1D5"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: "center",
    backgroundColor: "rgba(8, 13, 24, 0.84)",
    borderColor: "rgba(242, 210, 139, 0.38)",
    borderRadius: 11,
    borderWidth: 1,
    height: 112,
    left: "50%",
    padding: 5,
    position: "absolute",
    top: 72,
    transform: [{ translateX: -58 }],
    width: 116,
  },
  label: {
    color: palette.goldLight,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  map: {
    flex: 1,
    height: "100%",
    width: "100%",
  },
});
