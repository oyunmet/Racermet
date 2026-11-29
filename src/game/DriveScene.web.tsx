import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SURFACE_PROFILES } from "../constants/vehiclePhysics";
import type { DriveSceneProps } from "./driveSceneTypes";
import { stepVehicleMotion } from "./physics/arcadePhysics";
import { VEHICLE_FIXED_STEP_SECONDS } from "./vehicleMotion";

type SceneSnapshot = {
  x: number;
  z: number;
  heading: number;
  slipAngle: number;
  nitroActive: boolean;
  surface: keyof typeof SURFACE_PROFILES;
};

export function DriveScene({ motionRef, controlsRef, cameraMode }: DriveSceneProps) {
  const [snapshot, setSnapshot] = useState<SceneSnapshot>({
    x: 0,
    z: 0,
    heading: 0,
    slipAngle: 0,
    nitroActive: false,
    surface: "asphalt",
  });

  useEffect(() => {
    let frame = 0;
    let previousTime = 0;
    let lastPaint = 0;
    let accumulator = 0;

    const tick = (time: number) => {
      if (previousTime > 0) {
        accumulator += Math.min((time - previousTime) / 1000, 0.1);
        while (accumulator >= VEHICLE_FIXED_STEP_SECONDS) {
          stepVehicleMotion(motionRef.current, controlsRef.current, VEHICLE_FIXED_STEP_SECONDS);
          accumulator -= VEHICLE_FIXED_STEP_SECONDS;
        }
        if (time - lastPaint >= 50) {
          const { x, z, heading, slipAngle, nitroActive, surface } = motionRef.current;
          setSnapshot({ x, z, heading, slipAngle, nitroActive, surface });
          lastPaint = time;
        }
      }
      previousTime = time;
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [controlsRef, motionRef]);

  const dashOffset = ((-snapshot.z * 0.72) % 18 + 18) % 18;
  const carBottom = cameraMode === "hood" ? "9%" : "13%";
  const carScale = cameraMode === "wide" ? 0.86 : 1;

  return (
    <View pointerEvents="none" style={styles.scene}>
      <View style={styles.sky} />
      <View style={styles.sun} />
      <View style={styles.horizon} />
      <View style={styles.ground} />
      <View style={styles.roadShoulder} />
      <View style={[styles.road, { backgroundColor: SURFACE_PROFILES[snapshot.surface].color }]}>
        {Array.from({ length: 8 }, (_, index) => (
          <View
            key={index}
            style={[
              styles.laneDash,
              { top: `${index * 18 + dashOffset - 18}%` as `${number}%` },
            ]}
          />
        ))}
      </View>
      {Array.from({ length: 10 }, (_, index) => {
        const offset = ((index * 18 + dashOffset * 0.55) % 118) - 12;
        const side = index % 2 === 0 ? "left" : "right";
        return (
          <View
            key={index}
            style={[
              styles.tree,
              {
                [side]: `${index % 3 === 0 ? 7 : 13}%`,
                bottom: `${offset}%` as `${number}%`,
                transform: [{ scale: 0.65 + ((offset + 12) / 118) * 0.65 }],
              },
            ]}
          >
            <View style={styles.treeTop} />
            <View style={styles.treeTrunk} />
          </View>
        );
      })}
      {cameraMode !== "hood" && (
        <View
          style={[
            styles.car,
            {
              bottom: carBottom,
              transform: [
                { translateX: (snapshot.x / 6.4) * 120 },
                  { rotate: `${-snapshot.heading * 16 - snapshot.slipAngle * 24}deg` },
                { scale: carScale },
              ],
            },
          ]}
        >
            {snapshot.nitroActive && <View style={styles.nitroFlame} />}
          <View style={styles.carRoof} />
          <View style={styles.carWindow} />
          <View style={styles.carBody}>
            <View style={styles.headlightLeft} />
            <View style={styles.headlightRight} />
          </View>
          <View style={styles.wheelLeft} />
          <View style={styles.wheelRight} />
          <View style={styles.carSpoiler} />
        </View>
      )}
      {cameraMode === "hood" && <View style={styles.hoodView} />}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { ...StyleSheet.absoluteFill, backgroundColor: "#111B2B", overflow: "hidden" },
  sky: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#172A43",
  },
  sun: {
    alignSelf: "center",
    backgroundColor: "rgba(228, 172, 93, 0.34)",
    borderColor: "rgba(255, 216, 150, 0.38)",
    borderRadius: 160,
    borderWidth: 1,
    height: 220,
    position: "absolute",
    top: "6%",
    width: 220,
  },
  horizon: {
    backgroundColor: "#394A45",
    height: "20%",
    left: 0,
    position: "absolute",
    right: 0,
    top: "44%",
  },
  ground: {
    backgroundColor: "#18251F",
    bottom: 0,
    height: "40%",
    left: 0,
    position: "absolute",
    right: 0,
  },
  roadShoulder: {
    alignSelf: "center",
    backgroundColor: "#6B6352",
    bottom: 0,
    height: "55%",
    position: "absolute",
    width: "74%",
    transform: [{ perspective: 400 }, { rotateX: "12deg" }],
  },
  road: {
    alignSelf: "center",
    backgroundColor: "#272D35",
    bottom: 0,
    height: "53%",
    overflow: "hidden",
    position: "absolute",
    width: "68%",
  },
  laneDash: {
    alignSelf: "center",
    backgroundColor: "rgba(239, 231, 209, 0.84)",
    height: "8%",
    position: "absolute",
    width: 5,
  },
  tree: {
    alignItems: "center",
    height: 92,
    position: "absolute",
    width: 58,
  },
  treeTop: {
    backgroundColor: "#315344",
    borderRadius: 26,
    height: 56,
    position: "absolute",
    top: 0,
    width: 56,
  },
  treeTrunk: {
    backgroundColor: "#5E4836",
    height: 42,
    position: "absolute",
    top: 40,
    width: 10,
  },
  car: {
    alignItems: "center",
    height: 116,
    left: "50%",
    marginLeft: -46,
    position: "absolute",
    width: 92,
  },
  carBody: {
    backgroundColor: "#C93235",
    borderColor: "#E19A69",
    borderRadius: 18,
    borderWidth: 1,
    bottom: 12,
    height: 72,
    position: "absolute",
    width: 84,
  },
  carRoof: {
    backgroundColor: "#9E292D",
    borderRadius: 15,
    bottom: 44,
    height: 48,
    position: "absolute",
    width: 56,
    zIndex: 2,
  },
  carWindow: {
    backgroundColor: "rgba(113, 171, 183, 0.9)",
    borderRadius: 8,
    bottom: 55,
    height: 25,
    position: "absolute",
    width: 44,
    zIndex: 3,
  },
  headlightLeft: {
    backgroundColor: "#FFE9AF",
    borderRadius: 3,
    height: 7,
    left: 5,
    position: "absolute",
    top: 5,
    width: 19,
  },
  headlightRight: {
    backgroundColor: "#FFE9AF",
    borderRadius: 3,
    height: 7,
    position: "absolute",
    right: 5,
    top: 5,
    width: 19,
  },
  wheelLeft: {
    backgroundColor: "#101419",
    borderRadius: 6,
    bottom: 24,
    height: 32,
    left: 1,
    position: "absolute",
    width: 12,
    zIndex: 1,
  },
  wheelRight: {
    backgroundColor: "#101419",
    borderRadius: 6,
    bottom: 24,
    height: 32,
    position: "absolute",
    right: 1,
    width: 12,
    zIndex: 1,
  },
  carSpoiler: {
    backgroundColor: "#D8AA55",
    bottom: 7,
    height: 5,
    position: "absolute",
    width: 55,
  },
  nitroFlame: {
    backgroundColor: "#FFB547",
    borderRadius: 8,
    bottom: -4,
    height: 18,
    position: "absolute",
    width: 22,
    zIndex: -1,
  },
  hoodView: {
    backgroundColor: "#9E282D",
    borderColor: "#D8AA55",
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    borderWidth: 1,
    bottom: -70,
    height: 160,
    left: "15%",
    position: "absolute",
    right: "15%",
  },
});
