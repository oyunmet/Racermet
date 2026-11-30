import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { PhotoCameraPose, PhotoFilter } from "../game/driveSceneTypes";
import type { PhotoModePanelProps } from "./PhotoModePanel.types";
import { palette } from "../constants/palette";

const FILTERS: { id: PhotoFilter; label: string }[] = [
  { id: "natural", label: "DOĞAL" },
  { id: "warm", label: "GÜN BATIMI" },
  { id: "cool", label: "SERİN" },
  { id: "noir", label: "GECE" },
];

const CAMERA_CONTROLS: {
  key: keyof PhotoCameraPose;
  label: string;
  amount: number;
}[] = [
  { key: "zoom", label: "YAKINLAŞTIR", amount: 0.1 },
  { key: "height", label: "YÜKSEKLİK", amount: 0.4 },
  { key: "side", label: "YANA KAYDIR", amount: 0.5 },
  { key: "lookAhead", label: "AÇI", amount: 1 },
];

export function PhotoModePanel({
  visible,
  camera,
  filter,
  captureReady,
  statusMessage,
  onAdjustCamera,
  onCycleFilter,
  onClose,
  onCapture,
}: PhotoModePanelProps) {
  const [capturing, setCapturing] = useState(false);
  if (!visible) return null;

  const selectedFilter = FILTERS.find((item) => item.id === filter) ?? FILTERS[0]!;

  const capture = async () => {
    if (capturing || !captureReady) return;
    setCapturing(true);
    try {
      await onCapture();
    } catch {
      // The parent reports platform-specific capture errors beside the controls.
    } finally {
      setCapturing(false);
    }
  };

  return (
    <View style={styles.panel} accessibilityLabel="Fotoğraf modu">
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>TULPAR KUPASI</Text>
          <Text style={styles.title}>FOTOĞRAF MODU</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Fotoğraf modunu kapat" onPress={onClose} style={styles.closeButton}>
          <Text style={styles.closeText}>KAPAT</Text>
        </Pressable>
      </View>

      <View style={styles.cameraRow}>
        {CAMERA_CONTROLS.map((control) => (
          <View key={control.key} style={styles.cameraControl}>
            <Text style={styles.controlLabel}>{control.label}</Text>
            <View style={styles.stepper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${control.label} azalt`}
                onPress={() => onAdjustCamera(control.key, -control.amount)}
                style={styles.stepButton}
              >
                <Text style={styles.stepText}>−</Text>
              </Pressable>
              <Text style={styles.controlValue}>
                {control.key === "zoom"
                  ? `${camera.zoom.toFixed(1)}×`
                  : control.key === "height"
                    ? camera.height.toFixed(1)
                    : control.key === "side"
                      ? camera.side.toFixed(1)
                      : camera.lookAhead.toFixed(0)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${control.label} artır`}
                onPress={() => onAdjustCamera(control.key, control.amount)}
                style={styles.stepButton}
              >
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Filtre: ${selectedFilter.label}`}
          onPress={onCycleFilter}
          style={styles.filterButton}
        >
          <Text style={styles.buttonCaption}>FİLTRE</Text>
          <Text style={styles.buttonValue}>{selectedFilter.label}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fotoğrafı kaydet"
          disabled={!captureReady || capturing}
          onPress={() => void capture()}
          style={[styles.captureButton, (!captureReady || capturing) && styles.disabled]}
        >
          <Text style={styles.captureText}>{capturing ? "KAYDEDİLİYOR…" : "FOTOĞRAFI KAYDET"}</Text>
        </Pressable>
      </View>
      {!!statusMessage && <Text accessibilityLiveRegion="polite" style={styles.status}>{statusMessage}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignSelf: "center",
    backgroundColor: "rgba(8, 13, 24, 0.94)",
    borderColor: "rgba(242, 210, 139, 0.58)",
    borderRadius: 16,
    borderWidth: 1,
    bottom: 94,
    maxWidth: 560,
    padding: 12,
    position: "absolute",
    width: "92%",
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  eyebrow: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.7,
  },
  title: {
    color: palette.cream,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.1,
    marginTop: 2,
  },
  closeButton: {
    borderColor: "rgba(242, 210, 139, 0.35)",
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  closeText: {
    color: palette.cream,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  cameraRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    justifyContent: "space-between",
  },
  cameraControl: {
    flexGrow: 1,
    minWidth: 112,
  },
  controlLabel: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  stepper: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.055)",
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stepButton: {
    alignItems: "center",
    height: 28,
    justifyContent: "center",
    width: 30,
  },
  stepText: {
    color: palette.goldLight,
    fontSize: 17,
    fontWeight: "700",
  },
  controlValue: {
    color: palette.cream,
    fontSize: 9,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
  },
  actions: {
    alignItems: "stretch",
    flexDirection: "row",
    gap: 8,
    marginTop: 9,
  },
  filterButton: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: 9,
    justifyContent: "center",
    minWidth: 104,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  buttonCaption: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  buttonValue: {
    color: palette.goldLight,
    fontSize: 9,
    fontWeight: "900",
    marginTop: 2,
  },
  captureButton: {
    alignItems: "center",
    backgroundColor: palette.red,
    borderRadius: 9,
    flex: 1,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 10,
  },
  captureText: {
    color: "#FFF3DC",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  disabled: {
    opacity: 0.56,
  },
  status: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "700",
    marginTop: 6,
  },
});
