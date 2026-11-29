import { Accelerometer } from "expo-sensors";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { FpsCounter } from "../components/FpsCounter";
import { palette } from "../constants/palette";
import { DriveScene } from "../game/DriveScene";
import type { DriveCameraMode } from "../game/vehicleMotion";
import {
  clamp,
  createDriveControls,
  createVehicleMotion,
  type DriveControls,
  type VehicleMotionState,
} from "../game/vehicleMotion";

type DriveButton = "left" | "right" | "throttle" | "brake";
type CameraOption = { mode: DriveCameraMode; label: string };

const CAMERA_OPTIONS: CameraOption[] = [
  { mode: "chase", label: "TAKİP" },
  { mode: "wide", label: "UZAK" },
  { mode: "hood", label: "KAPUT" },
];

export function DrivingScreen() {
  const router = useRouter();
  const motionRef = useRef<VehicleMotionState>(createVehicleMotion());
  const controlsRef = useRef<DriveControls>(createDriveControls());
  const neutralTilt = useRef<number | null>(null);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [cameraIndex, setCameraIndex] = useState(0);
  const currentCamera = CAMERA_OPTIONS[cameraIndex] ?? { mode: "chase" as const, label: "TAKİP" };
  const cameraMode = currentCamera.mode;

  useEffect(() => {
    const interval = setInterval(() => {
      setSpeedKmh(Math.round(motionRef.current.speedMps * 3.6));
    }, 100);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (Platform.OS === "web" || !tiltEnabled) {
      controlsRef.current.tilt = 0;
      neutralTilt.current = null;
      return;
    }

    let active = true;
    let subscription: ReturnType<typeof Accelerometer.addListener> | undefined;
    Accelerometer.setUpdateInterval(50);
    Accelerometer.isAvailableAsync()
      .then((available) => {
        if (!active || !available) return;
        subscription = Accelerometer.addListener(({ x }) => {
          if (neutralTilt.current === null) neutralTilt.current = x;
          controlsRef.current.tilt = clamp((x - neutralTilt.current) / 0.34, -1, 1);
        });
      })
      .catch(() => {
        controlsRef.current.tilt = 0;
      });

    return () => {
      active = false;
      controlsRef.current.tilt = 0;
      subscription?.remove();
    };
  }, [tiltEnabled]);

  useEffect(() => {
    if (Platform.OS !== "web") return;

    const setKey = (event: KeyboardEvent, pressed: boolean) => {
      const key = event.key.toLowerCase();
      const keyMap: Record<string, DriveButton> = {
        arrowleft: "left",
        a: "left",
        arrowright: "right",
        d: "right",
        arrowup: "throttle",
        w: "throttle",
        arrowdown: "brake",
        s: "brake",
        " ": "brake",
      };
      const control = keyMap[key];
      if (!control) return;
      event.preventDefault();
      controlsRef.current[control] = pressed;
    };
    const down = (event: KeyboardEvent) => setKey(event, true);
    const up = (event: KeyboardEvent) => setKey(event, false);
    const releaseAll = () => {
      controlsRef.current.left = false;
      controlsRef.current.right = false;
      controlsRef.current.throttle = false;
      controlsRef.current.brake = false;
    };

    document.addEventListener("keydown", down);
    document.addEventListener("keyup", up);
    window.addEventListener("blur", releaseAll);
    return () => {
      document.removeEventListener("keydown", down);
      document.removeEventListener("keyup", up);
      window.removeEventListener("blur", releaseAll);
      releaseAll();
    };
  }, []);

  const setButton = (button: DriveButton, pressed: boolean) => {
    controlsRef.current[button] = pressed;
  };

  const nextCamera = () => {
    setCameraIndex((current) => (current + 1) % CAMERA_OPTIONS.length);
  };

  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      <DriveScene motionRef={motionRef} controlsRef={controlsRef} cameraMode={cameraMode} />
      <View pointerEvents="box-none" style={styles.overlay}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Menüye dön"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}
          >
            <Text style={styles.backArrow}>‹</Text>
            <Text style={styles.menuButtonText}>MENÜ</Text>
          </Pressable>

          <View style={styles.trackChip}>
            <View style={styles.liveDot} />
            <View>
              <Text style={styles.trackTitle}>İSTANBUL · TEST PİSTİ</Text>
              <Text style={styles.trackSubtitle}>TULPAR PROTOTİP</Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kamera açısını değiştir"
            onPress={nextCamera}
            style={({ pressed }) => [styles.cameraButton, pressed && styles.pressed]}
          >
            <Text style={styles.cameraCaption}>KAMERA</Text>
            <Text style={styles.cameraName}>{currentCamera.label}</Text>
          </Pressable>
        </View>

        <View style={styles.speedPanel}>
          <Text style={styles.speedLabel}>HIZ</Text>
          <View style={styles.speedValueRow}>
            <Text style={styles.speedValue}>{String(speedKmh).padStart(3, "0")}</Text>
            <Text style={styles.speedUnit}>KM/S</Text>
          </View>
          <View style={styles.speedTrack}>
            <View style={[styles.speedFill, { width: `${Math.min(speedKmh / 1.58, 100)}%` }]} />
          </View>
        </View>

        <View style={styles.rightInfo}>
          {Platform.OS === "web" ? (
            <View style={styles.helpChip}>
              <Text style={styles.helpText}>W / ↑ GAZ · A / D DÖN · S / ↓ FREN</Text>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tiltEnabled ? "Eğimle direksiyonu kapat" : "Eğimle direksiyonu aç"}
              onPress={() => setTiltEnabled((enabled) => !enabled)}
              style={({ pressed }) => [
                styles.tiltButton,
                tiltEnabled && styles.tiltButtonActive,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.tiltCaption}>DİREKSİYON</Text>
              <Text style={styles.tiltValue}>{tiltEnabled ? "EĞİM AÇIK" : "TUŞLAR"}</Text>
            </Pressable>
          )}
          <FpsCounter />
        </View>

        <View pointerEvents="box-none" style={styles.controlRow}>
          <View style={styles.steeringGroup}>
            <ControlButton label="‹" accessibilityLabel="Sola dön" onChange={(pressed) => setButton("left", pressed)} />
            <ControlButton label="›" accessibilityLabel="Sağa dön" onChange={(pressed) => setButton("right", pressed)} />
          </View>
          <View style={styles.pedalGroup}>
            <ControlButton
              label="FREN"
              accessibilityLabel="Fren"
              onChange={(pressed) => setButton("brake", pressed)}
              secondary
            />
            <ControlButton
              label="GAZ"
              accessibilityLabel="Gaz"
              onChange={(pressed) => setButton("throttle", pressed)}
              primary
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function ControlButton({
  label,
  accessibilityLabel,
  onChange,
  primary = false,
  secondary = false,
}: {
  label: string;
  accessibilityLabel: string;
  onChange: (pressed: boolean) => void;
  primary?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => onChange(true)}
      onPressOut={() => onChange(false)}
      style={({ pressed }) => [
        styles.controlButton,
        primary && styles.gasButton,
        secondary && styles.brakeButton,
        pressed && styles.controlPressed,
      ]}
    >
      <Text style={[styles.controlText, primary && styles.gasText, secondary && styles.brakeText]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: palette.ink,
    flex: 1,
    overflow: "hidden",
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "space-between",
    paddingBottom: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  topBar: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  menuButton: {
    alignItems: "center",
    backgroundColor: "rgba(8, 13, 24, 0.76)",
    borderColor: "rgba(242, 210, 139, 0.25)",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    minHeight: 45,
    paddingHorizontal: 14,
  },
  backArrow: {
    color: palette.goldLight,
    fontSize: 25,
    lineHeight: 27,
  },
  menuButtonText: {
    color: palette.cream,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  trackChip: {
    alignItems: "center",
    backgroundColor: "rgba(8, 13, 24, 0.72)",
    borderColor: "rgba(242, 210, 139, 0.22)",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  liveDot: {
    backgroundColor: palette.red,
    borderRadius: 4,
    height: 7,
    width: 7,
  },
  trackTitle: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.3,
    textAlign: "center",
  },
  trackSubtitle: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.6,
    marginTop: 3,
    textAlign: "center",
  },
  cameraButton: {
    alignItems: "flex-end",
    backgroundColor: "rgba(8, 13, 24, 0.76)",
    borderColor: "rgba(242, 210, 139, 0.25)",
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 45,
    justifyContent: "center",
    paddingHorizontal: 13,
    minWidth: 78,
  },
  cameraCaption: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  cameraName: {
    color: palette.goldLight,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginTop: 3,
  },
  speedPanel: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(8, 13, 24, 0.72)",
    borderColor: "rgba(242, 210, 139, 0.25)",
    borderRadius: 15,
    borderWidth: 1,
    left: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    position: "absolute",
    top: 78,
    width: 134,
  },
  speedLabel: {
    color: palette.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 2,
  },
  speedValueRow: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: 6,
    marginTop: 1,
  },
  speedValue: {
    color: palette.cream,
    fontSize: 33,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
    letterSpacing: -1,
  },
  speedUnit: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },
  speedTrack: {
    backgroundColor: "rgba(255,255,255,0.11)",
    borderRadius: 3,
    height: 4,
    marginTop: 4,
    overflow: "hidden",
    width: "100%",
  },
  speedFill: {
    backgroundColor: palette.red,
    borderRadius: 3,
    height: "100%",
  },
  rightInfo: {
    alignItems: "flex-end",
    gap: 9,
    position: "absolute",
    right: 20,
    top: 78,
  },
  helpChip: {
    backgroundColor: "rgba(8, 13, 24, 0.72)",
    borderColor: "rgba(242, 210, 139, 0.2)",
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  helpText: {
    color: palette.cream,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  tiltButton: {
    alignItems: "flex-end",
    backgroundColor: "rgba(8, 13, 24, 0.72)",
    borderColor: "rgba(242, 210, 139, 0.22)",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tiltButtonActive: {
    borderColor: palette.gold,
  },
  tiltCaption: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  tiltValue: {
    color: palette.goldLight,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 3,
  },
  controlRow: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  steeringGroup: {
    flexDirection: "row",
    gap: 11,
  },
  pedalGroup: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 10,
  },
  controlButton: {
    alignItems: "center",
    backgroundColor: "rgba(8, 13, 24, 0.78)",
    borderColor: "rgba(242, 210, 139, 0.32)",
    borderRadius: 17,
    borderWidth: 1,
    height: 62,
    justifyContent: "center",
    minWidth: 68,
    paddingHorizontal: 14,
  },
  gasButton: {
    backgroundColor: "rgba(182, 42, 46, 0.88)",
    borderColor: "#E05D50",
    height: 76,
    minWidth: 88,
  },
  brakeButton: {
    backgroundColor: "rgba(20, 30, 43, 0.88)",
    height: 62,
    minWidth: 76,
  },
  controlPressed: {
    opacity: 0.68,
    transform: [{ scale: 0.96 }],
  },
  controlText: {
    color: palette.cream,
    fontSize: 21,
    fontWeight: "800",
  },
  gasText: {
    color: "#FFF3DC",
    fontSize: 12,
    letterSpacing: 1.4,
  },
  brakeText: {
    color: "#D5DCE5",
    fontSize: 10,
    letterSpacing: 1.2,
  },
  pressed: {
    opacity: 0.72,
  },
});
