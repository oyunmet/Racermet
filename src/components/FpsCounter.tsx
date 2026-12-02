import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { palette } from "../constants/palette";

export function FpsCounter({ compact = false }: { compact?: boolean }) {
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
    <View
      style={[styles.badge, compact && styles.badgeCompact]}
      accessibilityLabel={`Kare hızı: ${fps ?? "ölçülüyor"} FPS`}
    >
      <View style={styles.dot} />
      <Text style={[styles.label, compact && styles.labelCompact]}>FPS</Text>
      <Text style={[styles.value, compact && styles.valueCompact]}>{fps ?? "…"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderColor: "#E4D6B6",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  badgeCompact: {
    borderRadius: 9,
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 5,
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
  labelCompact: {
    fontSize: 7,
    letterSpacing: 0.8,
  },
  value: {
    color: palette.cream,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
    minWidth: 22,
  },
  valueCompact: {
    fontSize: 10,
    minWidth: 17,
  },
});
