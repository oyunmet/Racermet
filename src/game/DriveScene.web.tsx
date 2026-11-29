import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, Polygon } from "react-native-svg";
import { SURFACE_PROFILES } from "../constants/vehiclePhysics";
import type { DriveSceneProps } from "./driveSceneTypes";
import { stepVehicleMotion } from "./physics/arcadePhysics";
import { sampleTrackAtDistance } from "./track/splineTrack";
import { VEHICLE_FIXED_STEP_SECONDS } from "./vehicleMotion";

type SceneSnapshot = {
  x: number;
  z: number;
  heading: number;
  slipAngle: number;
  nitroActive: boolean;
  surface: keyof typeof SURFACE_PROFILES;
  lapsCompleted: number;
  trackDistance: number;
};

export function DriveScene({ motionRef, controlsRef, cameraMode, track }: DriveSceneProps) {
  const [snapshot, setSnapshot] = useState<SceneSnapshot>({
    x: 0,
    z: 0,
    heading: 0,
    slipAngle: 0,
    nitroActive: false,
    surface: "asphalt",
    lapsCompleted: 0,
    trackDistance: 0,
  });
  const path = useMemo(
    () =>
      `${track.samples.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.z}`).join(" ")} Z`,
    [track],
  );
  const startLine = useMemo(() => sampleTrackAtDistance(track, 0), [track]);

  useEffect(() => {
    let frame = 0;
    let previousTime = 0;
    let lastPaint = 0;
    let accumulator = 0;

    const tick = (time: number) => {
      if (previousTime > 0) {
        accumulator += Math.min((time - previousTime) / 1000, 0.1);
        while (accumulator >= VEHICLE_FIXED_STEP_SECONDS) {
          stepVehicleMotion(
            motionRef.current,
            controlsRef.current,
            VEHICLE_FIXED_STEP_SECONDS,
            track,
          );
          accumulator -= VEHICLE_FIXED_STEP_SECONDS;
        }
        if (time - lastPaint >= 50) {
          const { x, z, heading, slipAngle, nitroActive, surface, lapsCompleted, distanceAlongTrack } =
            motionRef.current;
          setSnapshot({
            x,
            z,
            heading,
            slipAngle,
            nitroActive,
            surface,
            lapsCompleted,
            trackDistance: distanceAlongTrack,
          });
          lastPaint = time;
        }
      }
      previousTime = time;
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [controlsRef, motionRef, track]);

  const mapSpan = cameraMode === "hood" ? 360 : cameraMode === "wide" ? 860 : 640;
  const viewBox = `${snapshot.x - mapSpan / 2} ${snapshot.z - mapSpan / 2} ${mapSpan} ${mapSpan}`;

  return (
    <View pointerEvents="none" style={styles.scene}>
      <View style={styles.waterGlow} />
      <View style={styles.cityLights} />
      <Svg style={styles.trackMap} viewBox={viewBox} preserveAspectRatio="xMidYMid meet">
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
          stroke={SURFACE_PROFILES[snapshot.surface].color}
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
        <Path
          d={`M${startLine.x - track.roadWidth / 2},${startLine.z} L${startLine.x + track.roadWidth / 2},${startLine.z}`}
          stroke="#FFF1D5"
          strokeWidth={2}
        />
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
        <Circle
          cx={snapshot.x}
          cy={snapshot.z}
          r={5}
          fill={snapshot.nitroActive ? "#FFB547" : "#D64040"}
          stroke="#FFF1D5"
          strokeWidth={1.4}
        />
        <Polygon
          points="0,-9 6,7 0,4 -6,7"
          transform={`translate(${snapshot.x} ${snapshot.z}) rotate(${(snapshot.heading + snapshot.slipAngle * 0.45) * (180 / Math.PI)})`}
          fill="#FFF1D5"
        />
      </Svg>
      <View style={styles.mapLabel}>
        <View style={styles.mapDot} />
        <View>
          <View style={styles.mapName}>
            <Text style={styles.mapTitle}>{track.name}</Text>
            <Text style={styles.mapSubtitle}>
              TUR {Math.min(snapshot.lapsCompleted + 1, track.lapCount)} / {track.lapCount}
            </Text>
          </View>
          <Text style={styles.mapSurface}>{SURFACE_PROFILES[snapshot.surface].label}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#101A28",
    overflow: "hidden",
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
  mapLabel: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "rgba(7, 13, 22, 0.74)",
    borderColor: "rgba(242, 210, 139, 0.22)",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 9,
    position: "absolute",
    top: "17%",
  },
  mapDot: {
    backgroundColor: "#C93235",
    borderRadius: 5,
    height: 8,
    width: 8,
  },
  mapName: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  mapTitle: {
    color: "#F4EBD7",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  mapSubtitle: {
    color: "#E1B75F",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.9,
  },
  mapSurface: {
    color: "#B8C2CB",
    fontSize: 7,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 3,
  },
});
