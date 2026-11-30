import { Fragment, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, Polygon, Rect } from "react-native-svg";
import { SURFACE_PROFILES } from "../constants/vehiclePhysics";
import { getRegionSky, getWeather } from "./track/environment";
import { stepRaceField } from "./ai/raceField";
import type { DriveSceneProps } from "./driveSceneTypes";
import { stepVehicleMotion } from "./physics/arcadePhysics";
import { stepRaceMode } from "./modes/raceModeEngine";
import { sampleTrackAtDistance } from "./track/splineTrack";
import { VEHICLE_FIXED_STEP_SECONDS } from "./vehicleMotion";

type SceneSnapshot = {
  x: number;
  z: number;
  heading: number;
  slipAngle: number;
  nitroActive: boolean;
  drifting: boolean;
  surface: keyof typeof SURFACE_PROFILES;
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
    kind: string;
  }>;
  ghostDistance: number | null;
  ghostLateralOffset: number | null;
};

export function DriveScene({
  motionRef,
  controlsRef,
  raceFieldRef,
  modeRuntimeRef,
  cameraMode,
  track,
  raceActive,
  vehicle,
  region,
  conditions,
  photoCamera,
  eventDecoration,
}: DriveSceneProps) {
  const [snapshot, setSnapshot] = useState<SceneSnapshot>({
    x: 0,
    z: 0,
    heading: 0,
    slipAngle: 0,
    nitroActive: false,
    drifting: false,
    surface: "asphalt",
    racers: [],
    traffic: [],
    ghostDistance: null,
    ghostLateralOffset: null,
  });
  const path = useMemo(
    () =>
      `${track.samples.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.z}`).join(" ")} Z`,
    [track],
  );
  const shortcutPaths = useMemo(
    () =>
      track.shortcuts.map((shortcut) => {
        const segments = Math.max(12, Math.ceil((shortcut.exitDistance - shortcut.entryDistance) / 5));
        return Array.from({ length: segments + 1 }, (_, index) => {
          const distance =
            shortcut.entryDistance +
            ((shortcut.exitDistance - shortcut.entryDistance) * index) / segments;
          const point = sampleTrackAtDistance(track, distance);
          const offset = shortcut.side * (track.roadWidth / 2 - 2.2);
          const x = point.x + point.normalX * offset;
          const z = point.z + point.normalZ * offset;
          return `${index === 0 ? "M" : "L"}${x},${z}`;
        }).join(" ");
      }),
    [track],
  );
  const startLine = useMemo(() => sampleTrackAtDistance(track, 0), [track]);
  const weather = getWeather(conditions.weather);
  const skyColor = getRegionSky(region, conditions.timeOfDay, conditions.weather);

  useEffect(() => {
    let frame = 0;
    let previousTime = 0;
    let lastPaint = 0;
    let accumulator = 0;

    const tick = (time: number) => {
      if (raceActive && previousTime > 0) {
        accumulator += Math.min((time - previousTime) / 1000, 0.1);
        while (accumulator >= VEHICLE_FIXED_STEP_SECONDS) {
          stepVehicleMotion(
            motionRef.current,
            controlsRef.current,
            VEHICLE_FIXED_STEP_SECONDS,
            track,
            conditions.weather,
          );
          stepRaceField(
            raceFieldRef.current,
            track,
            motionRef.current,
            VEHICLE_FIXED_STEP_SECONDS,
            controlsRef.current,
          );
          stepRaceMode(
            modeRuntimeRef.current,
            track,
            motionRef.current,
            raceFieldRef.current,
            VEHICLE_FIXED_STEP_SECONDS,
          );
          accumulator -= VEHICLE_FIXED_STEP_SECONDS;
        }
        if (time - lastPaint >= 50) {
          const { x, z, heading, slipAngle, nitroActive, drifting, surface } = motionRef.current;
          setSnapshot({
            x,
            z,
            heading,
            slipAngle,
            nitroActive,
            drifting,
            surface,
            racers: raceFieldRef.current.racers
              .filter((racer) => !racer.eliminated)
              .map(({ id, color, distance, lateralOffset }) => ({
              id,
              color,
              distance,
              lateralOffset,
            })),
            traffic: raceFieldRef.current.traffic.map(({ id, color, distance, lateralOffset, kind }) => ({
              id,
              color,
              distance,
              lateralOffset,
              kind,
            })),
            ghostDistance: modeRuntimeRef.current.ghostDistance,
            ghostLateralOffset: modeRuntimeRef.current.ghostLateralOffset,
          });
          lastPaint = time;
        }
      } else if (!raceActive) {
        accumulator = 0;
      }
      previousTime = time;
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [conditions.weather, controlsRef, modeRuntimeRef, motionRef, raceActive, raceFieldRef, track]);

  const mapSpan = (cameraMode === "hood" ? 360 : cameraMode === "wide" ? 860 : 640) / photoCamera.zoom;
  const cameraLookAhead = photoCamera.lookAhead + photoCamera.height * 2;
  const centerX =
    snapshot.x +
    Math.cos(snapshot.heading) * photoCamera.side -
    Math.sin(snapshot.heading) * cameraLookAhead;
  const centerZ =
    snapshot.z -
    Math.sin(snapshot.heading) * photoCamera.side -
    Math.cos(snapshot.heading) * cameraLookAhead;
  const viewBox = `${centerX - mapSpan / 2} ${centerZ - mapSpan / 2} ${mapSpan} ${mapSpan}`;

  return (
    <View pointerEvents="none" style={[styles.scene, { backgroundColor: skyColor }]}>
        <View
          style={[
            styles.waterGlow,
            { backgroundColor: region.waterColor, opacity: region.hasWater ? 0.48 : 0.08 },
          ]}
        />
        <View
          style={[
            styles.cityLights,
            {
              backgroundColor: region.accentColor,
              opacity: conditions.timeOfDay === "night" ? 0.2 : 0.1,
            },
          ]}
        />
        <View
          style={[
            styles.weatherWash,
            { backgroundColor: weather.skyTint, opacity: weather.fogDensity * 0.24 },
          ]}
        />
      <Svg style={styles.trackMap} viewBox={viewBox} preserveAspectRatio="xMidYMid meet">
        <Path
          d={path}
          fill="none"
          stroke="#59636D"
          strokeWidth={track.roadWidth + 16}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={path}
          fill="none"
          stroke="#B39A66"
          strokeWidth={track.roadWidth + 10}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={path}
          fill="none"
          stroke={
            conditions.weather === "clear"
              ? SURFACE_PROFILES[snapshot.surface].color
              : weather.roadColor
          }
          strokeWidth={track.roadWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={path}
          fill="none"
          stroke="#E4DCC7"
          strokeWidth={0.45}
          strokeDasharray="4 10"
          strokeLinecap="round"
        />
        {shortcutPaths.map((shortcutPath, index) => (
          <Path
            key={track.shortcuts[index]?.id ?? index}
            d={shortcutPath}
            fill="none"
            stroke="#E5C372"
            strokeWidth={1.1}
            strokeDasharray="1.5 3"
            opacity={0.55}
            strokeLinecap="round"
          />
        ))}
        <Path
          d={`M${startLine.x - track.roadWidth / 2},${startLine.z} L${startLine.x + track.roadWidth / 2},${startLine.z}`}
          stroke="#FFF1D5"
          strokeWidth={2}
        />
        {eventDecoration && track.checkpoints.flatMap((checkpoint) => {
          const point = sampleTrackAtDistance(track, checkpoint.distance);
          return [-1, 1].map((side) => {
            const x = point.x + point.normalX * side * (track.roadWidth / 2 + 4);
            const z = point.z + point.normalZ * side * (track.roadWidth / 2 + 4);
            return (
              <Fragment key={`event-${checkpoint.label}-${side}`}>
                <Path
                  d={`M${x},${z} L${x},${z - 4.2}`}
                  stroke="#D8CBA9"
                  strokeWidth={0.35}
                />
                <Rect
                  x={x}
                  y={z - 4}
                  width={2.5}
                  height={1.35}
                  fill={eventDecoration === "national" ? "#D52D3B" : "#B48A3B"}
                  stroke="#F3D58A"
                  strokeWidth={0.12}
                  transform={`rotate(${point.heading * (180 / Math.PI)} ${x} ${z - 3.3})`}
                />
                {eventDecoration === "national" && (
                  <>
                    <Circle cx={x + 0.78} cy={z - 3.32} r={0.26} fill="#FFF4E4" />
                    <Circle cx={x + 0.88} cy={z - 3.27} r={0.21} fill="#D52D3B" />
                    <Path
                      d={`M${x + 1.48},${z - 3.18} l0.11,-0.26 0.11,0.26 0.27,0.02 -0.21,0.16 0.08,0.26 -0.25,-0.15 -0.23,0.15 0.07,-0.26 -0.2,-0.16z`}
                      fill="#FFF4E4"
                    />
                  </>
                )}
              </Fragment>
            );
          });
        })}
        {track.checkpoints.map((checkpoint) => {
          const point = sampleTrackAtDistance(track, checkpoint.distance);
          return (
            <Circle
              key={checkpoint.label}
              cx={point.x}
              cy={point.z}
              r={2.5}
              fill="#E4B950"
              stroke="#101927"
              strokeWidth={1}
            />
          );
        })}
        {snapshot.traffic.map((vehicle) => {
          const point = sampleTrackAtDistance(track, vehicle.distance);
          const x = point.x + point.normalX * vehicle.lateralOffset;
          const z = point.z + point.normalZ * vehicle.lateralOffset;
          return (
            <Rect
              key={vehicle.id}
              x={x - (vehicle.kind === "truck" ? 4.2 : 3)}
              y={z - (vehicle.kind === "truck" ? 2.2 : 1.8)}
              width={vehicle.kind === "truck" ? 8.4 : 6}
              height={vehicle.kind === "truck" ? 4.4 : 3.6}
              rx={1}
              fill={vehicle.color}
              stroke="#101927"
              strokeWidth={0.8}
              transform={`rotate(${point.heading * (180 / Math.PI)} ${x} ${z})`}
            />
          );
        })}
        {snapshot.racers.map((racer) => {
          const point = sampleTrackAtDistance(track, racer.distance);
          const x = point.x + point.normalX * racer.lateralOffset;
          const z = point.z + point.normalZ * racer.lateralOffset;
          return (
            <Rect
              key={racer.id}
              x={x - 2.7}
              y={z - 1.7}
              width={5.4}
              height={3.4}
              rx={1}
              fill={racer.color}
              stroke="#FFF1D5"
              strokeWidth={0.9}
              transform={`rotate(${point.heading * (180 / Math.PI)} ${x} ${z})`}
            />
          );
        })}
        {snapshot.ghostDistance !== null && snapshot.ghostLateralOffset !== null && (() => {
          const point = sampleTrackAtDistance(track, snapshot.ghostDistance);
          const x = point.x + point.normalX * snapshot.ghostLateralOffset;
          const z = point.z + point.normalZ * snapshot.ghostLateralOffset;
          return (
            <Rect
              x={x - 2.7}
              y={z - 1.7}
              width={5.4}
              height={3.4}
              rx={1}
              fill="#73E5F0"
              opacity={0.75}
              stroke="#E8FCFF"
              strokeWidth={0.9}
              transform={`rotate(${point.heading * (180 / Math.PI)} ${x} ${z})`}
            />
          );
        })()}
        {snapshot.drifting && (() => {
          const rearX = snapshot.x + Math.sin(snapshot.heading) * 8;
          const rearZ = snapshot.z + Math.cos(snapshot.heading) * 8;
          const sideX = Math.cos(snapshot.heading) * 6;
          const sideZ = -Math.sin(snapshot.heading) * 6;
          return (
            <g>
              <Circle cx={rearX - sideX} cy={rearZ - sideZ} r={3.4} fill="#C4C9CD" opacity={0.44} />
              <Circle cx={rearX + sideX} cy={rearZ + sideZ} r={3.4} fill="#C4C9CD" opacity={0.44} />
            </g>
          );
        })()}
        {snapshot.nitroActive && (
          <Circle
            cx={snapshot.x + Math.sin(snapshot.heading) * 10}
            cy={snapshot.z + Math.cos(snapshot.heading) * 10}
            r={4.5}
            fill="#FF9B32"
            opacity={0.8}
          />
        )}
        <Circle
          cx={snapshot.x}
          cy={snapshot.z}
          r={5}
          fill={snapshot.nitroActive ? "#FFB547" : vehicle.color}
          stroke="#FFF1D5"
          strokeWidth={1.4}
        />
        <Polygon
          points="0,-9 6,7 0,4 -6,7"
          transform={`translate(${snapshot.x} ${snapshot.z}) rotate(${(snapshot.heading + snapshot.slipAngle * 0.45) * (180 / Math.PI)})`}
          fill="#FFF1D5"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#101A28",
    overflow: "hidden",
  },
  weatherWash: {
    ...StyleSheet.absoluteFill,
  },
  waterGlow: {
    backgroundColor: "rgba(19, 65, 83, 0.52)",
    borderRadius: 500,
    height: 520,
    position: "absolute",
    right: "-22%",
    top: "-18%",
    width: 520,
  },
  cityLights: {
    backgroundColor: "rgba(198, 145, 63, 0.12)",
    borderRadius: 320,
    bottom: "-34%",
    height: 470,
    left: "-18%",
    position: "absolute",
    width: 470,
  },
  trackMap: {
    ...StyleSheet.absoluteFill,
    height: "100%",
    width: "100%",
  },
});
