import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { palette } from "../constants/palette";

export function FpsCounter() {
  const frames = useRef(0);
  const lastSample = useRef(Date.now());
  const [fps, setFps] = useState<number | null>(null);

  useEffect(() => {
    let frameId = 0;

    const sample = () => {
      frames.current += 1;
      const now = Date.now();
      const elapsed = now - lastSample.current;

      if (elapsed >= 1000) {
        setFps(Math.round((frames.current * 1000) / elapsed));
        frames.current = 0;
        lastSample.current = now;
      }

      frameId = requestAnimationFrame(sample);
    };

    frameId = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return (
    <View style={styles.badge} accessibilityLabel={`Kare hızı: ${fps ?? "ölçülüyor"} FPS`}>
      <View style={styles.dot} />
      <Text style={styles.label}>FPS</Text>
      <Text style={styles.value}>{fps ?? "…"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    backgroundColor: "rgba(8, 13, 24, 0.82)",
    borderColor: "rgba(242, 210, 139, 0.3)",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dot: {
    backgroundColor: palette.green,
    borderRadius: 4,
    height: 7,
    width: 7,
  },
  label: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  value: {
    color: palette.cream,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
    minWidth: 22,
  },
});
