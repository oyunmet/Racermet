import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette } from "../constants/palette";
import type { AudioMixSettings } from "../audio/RaceAudioEngine";

type VolumeKey = keyof AudioMixSettings;

const CHANNELS: { key: VolumeKey; label: string }[] = [
  { key: "master", label: "GENEL SES" },
  { key: "music", label: "MÜZİK" },
  { key: "effects", label: "MOTOR VE EFEKTLER" },
];

export function RaceAudioSettingsPanel({
  visible,
  values,
  muted,
  message,
  onChange,
  onToggleMute,
  onClose,
}: {
  visible: boolean;
  values: AudioMixSettings;
  muted: boolean;
  message: string | null;
  onChange: (key: VolumeKey, value: number) => void;
  onToggleMute: () => void;
  onClose: () => void;
}) {
  if (!visible) return null;

  return (
    <View style={styles.panel} accessibilityLabel="Ses ayarları">
      <View style={styles.header}>
        <Text style={styles.title}>SES AYARLARI</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Ses ayarlarını kapat" onPress={onClose}>
          <Text style={styles.close}>KAPAT</Text>
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={muted ? "Tüm yarış seslerini aç" : "Tüm yarış seslerini sessize al"}
        accessibilityState={{ checked: muted }}
        onPress={onToggleMute}
        style={styles.muteButton}
      >
        <Text style={styles.muteText}>{muted ? "TÜM SESLER KAPALI" : "TÜM SESLER AÇIK"}</Text>
      </Pressable>
      {CHANNELS.map(({ key, label }) => (
        <View key={key} style={styles.volumeRow}>
          <Text style={styles.channel}>{label}</Text>
          <View style={styles.stepper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${label} azalt`}
              onPress={() => onChange(key, values[key] - 0.1)}
              style={styles.stepButton}
            >
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <Text style={styles.value}>{Math.round(values[key] * 100)}%</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${label} artır`}
              onPress={() => onChange(key, values[key] + 0.1)}
              style={styles.stepButton}
            >
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
        </View>
      ))}
      {!!message && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignSelf: "center",
    backgroundColor: "rgba(8, 13, 24, 0.96)",
    borderColor: "rgba(242, 210, 139, 0.58)",
    borderRadius: 15,
    borderWidth: 1,
    maxWidth: 360,
    padding: 13,
    position: "absolute",
    top: "23%",
    width: "88%",
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: {
    color: palette.cream,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  close: {
    color: palette.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.7,
    padding: 4,
  },
  muteButton: {
    alignItems: "center",
    backgroundColor: "rgba(183, 42, 46, 0.45)",
    borderRadius: 8,
    marginBottom: 8,
    paddingVertical: 8,
  },
  muteText: {
    color: palette.cream,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  volumeRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 31,
  },
  channel: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  stepper: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
  },
  stepButton: {
    alignItems: "center",
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  stepText: {
    color: palette.goldLight,
    fontSize: 18,
    fontWeight: "700",
  },
  value: {
    color: palette.cream,
    fontSize: 9,
    fontVariant: ["tabular-nums"],
    fontWeight: "900",
    minWidth: 36,
    textAlign: "center",
  },
  message: {
    color: palette.goldLight,
    fontSize: 8,
    marginTop: 6,
  },
});
